import { readEditorJson } from "../../../../../site/lib/request-security";
import { revalidatePath } from "next/cache";
import { getCmsAccess } from "../../../../../site/cms-access";
import { CatalogueConflict, isMediaUrl, isValidSlug, MAX_BULLETS, readCatalogueForUpdate, slugify, writeCatalogue, type Catalogue } from "../../../../../site/sections/catalogue";
import { valueAtPath } from "../../../../../site/sections/paths";
import { isSectionId, sectionRegistry, type SectionId } from "../../../../../site/sections/registry";

/**
 * Structure of an editable list: adding a card, removing one, moving it, and
 * growing or shrinking its bullet lists.
 *
 * Kept apart from the text endpoint next door because it is a different kind of
 * change: text belongs to one language, structure belongs to the section as a
 * whole. A product has to exist in Czech, Russian and English at once, or the
 * language switcher on its page would lead to a 404.
 */

export const dynamic = "force-dynamic";

const MAX_CUSTOM = 48;

function fail(error: string, status = 400) {
  return Response.json({ error }, { status });
}

/**
 * The stored layout, or the response to send when it cannot be read. A failed
 * read must stop the change: the layout is written back whole.
 */
async function storedCatalogue(section: SectionId): Promise<Catalogue | Response> {
  try {
    return await readCatalogueForUpdate(section);
  } catch (error) {
    console.error(`sections: catalogue of ${section} not read, change refused`, error instanceof Error ? error.message : error);
    return fail("Не удалось прочитать раскладку раздела, изменение не сохранено. Повторите попытку", 503);
  }
}

/** A write that did not land: someone else's change got there first, or the database is down. */
function writeFailure(error: unknown) {
  if (error instanceof CatalogueConflict) return fail("Раздел только что изменил другой редактор. Обновите страницу и повторите изменение", 409);
  console.error("sections: catalogue not written", error instanceof Error ? error.message : error);
  return fail("База недоступна, изменение не сохранено", 503);
}

function slugsOf(root: unknown, prefix: string): string[] {
  const node = valueAtPath(root, prefix);
  if (!Array.isArray(node)) return [];
  return node.flatMap((item) => {
    const slug = item && typeof item === "object" ? (item as Record<string, unknown>).slug : undefined;
    return typeof slug === "string" ? [slug] : [];
  });
}

/**
 * A picture in place of a shipped one, outside the catalogue: the opening
 * screen, the photograph beside a block. Only the places the section declares
 * can take one, and only media this site serves.
 */
async function changePicture(section: SectionId, input: Record<string, unknown>, editorEmail: string) {
  const entry = sectionRegistry[section];
  const id = typeof input.picture === "string" ? input.picture : "";
  if (!entry.pictures.some((picture) => picture.id === id)) return fail("Неизвестное место для картинки");
  const url = typeof input.url === "string" ? input.url : "";
  // An empty url clears the picture, and the page shows the shipped one again.
  if (url && !isMediaUrl(url)) return fail("Изображение должно быть загружено через панель");

  const catalogue = await storedCatalogue(section);
  if (catalogue instanceof Response) return catalogue;
  const pictures = { ...catalogue.pictures };
  if (url) pictures[id] = url;
  else delete pictures[id];

  try {
    await writeCatalogue(section, { ...catalogue, pictures }, editorEmail, catalogue);
  } catch (error) {
    return writeFailure(error);
  }
  revalidatePath(entry.revalidate, entry.revalidateType);
  return Response.json({ ok: true });
}

export async function POST(request: Request) {
  const access = await getCmsAccess();
  if (!access.allowed) return fail("Нет доступа к CMS", 403);

  const input = await readEditorJson(request);
  if (input instanceof Response) return input;

  const section = typeof input.section === "string" ? input.section : "";
  if (!isSectionId(section)) return fail("Неизвестный раздел");
  if (input.action === "picture") return changePicture(section, input, access.email);
  const entry = sectionRegistry[section];
  if (!entry.collection) return fail("В этом разделе нечего добавлять");
  const { prefix } = entry.collection;

  const catalogue = await storedCatalogue(section);
  if (catalogue instanceof Response) return catalogue;
  // The layout is the same in every language, so any one of them describes it.
  const reference = entry.locales[0];
  const shipped = slugsOf(entry.shipped(reference), prefix);
  const current = slugsOf(await entry.defaults(reference), prefix);
  const custom = [...catalogue.custom];
  const images = { ...catalogue.images };

  const action = typeof input.action === "string" ? input.action : "";
  const slug = typeof input.slug === "string" ? input.slug : "";
  // The pictures of the page's blocks are not this list's business.
  let next: Omit<Catalogue, "pictures">;

  switch (action) {
    case "add": {
      const name = typeof input.name === "string" ? input.name.trim().slice(0, 200) : "";
      if (!name) return fail("Нужно название");
      if (custom.length >= MAX_CUSTOM) return fail(`Больше ${MAX_CUSTOM} добавленных записей не поддерживается`);
      const wanted = slug || slugify(name);
      if (!isValidSlug(wanted)) return fail("Адрес может состоять из латинских букв, цифр и дефисов и начинаться с буквы");
      if (shipped.includes(wanted) || custom.some((item) => item.slug === wanted)) return fail("Такой адрес уже занят");
      next = {
        order: [...current, wanted],
        hidden: catalogue.hidden,
        // Every list the section declares starts with room for three lines.
        custom: [...custom, { slug: wanted, name, lines: Object.fromEntries(entry.collection.lists.map((list) => [list.id, 3])) }],
        images,
      };
      break;
    }
    case "remove": {
      if (!current.includes(slug)) return fail("Запись не найдена", 404);
      const isCustom = custom.some((item) => item.slug === slug);
      // A hidden product keeps its picture, because it can be brought back.
      if (isCustom) delete images[slug];
      next = {
        order: current.filter((item) => item !== slug),
        // A product from the repository is switched off rather than deleted:
        // the code still ships it, so removal has to be something we can undo.
        hidden: isCustom ? catalogue.hidden : [...catalogue.hidden, slug],
        custom: custom.filter((item) => item.slug !== slug),
        images,
      };
      break;
    }
    case "restore": {
      if (!catalogue.hidden.includes(slug)) return fail("Запись не найдена среди скрытых", 404);
      next = { order: [...current, slug], hidden: catalogue.hidden.filter((item) => item !== slug), custom, images };
      break;
    }
    case "move": {
      const delta = input.delta === -1 || input.delta === 1 ? input.delta : 0;
      const from = current.indexOf(slug);
      if (!delta) return fail("Некорректное направление");
      if (from < 0) return fail("Запись не найдена", 404);
      const to = from + delta;
      if (to < 0 || to >= current.length) return fail("Двигать дальше некуда");
      const order = [...current];
      [order[from], order[to]] = [order[to], order[from]];
      next = { order, hidden: catalogue.hidden, custom, images };
      break;
    }
    case "bullets": {
      const list = entry.collection.lists.find((item) => item.id === input.list)?.id ?? "";
      const delta = input.delta === -1 || input.delta === 1 ? input.delta : 0;
      if (!list || !delta) return fail("Некорректный список");
      const target = custom.find((item) => item.slug === slug);
      // The lists of an entry that ships in the repository follow the code.
      if (!target) return fail("Число пунктов можно менять только у добавленных записей");
      const size = Math.min(Math.max((target.lines[list] ?? 3) + delta, 0), MAX_BULLETS);
      next = {
        order: current,
        hidden: catalogue.hidden,
        custom: custom.map((item) => (item.slug === slug ? { ...item, lines: { ...item.lines, [list]: size } } : item)),
        images,
      };
      break;
    }
    case "image": {
      if (!current.includes(slug)) return fail("Запись не найдена", 404);
      const url = typeof input.url === "string" ? input.url : "";
      // An empty url clears the picture and the card falls back to the shared
      // library the section has always used.
      if (url && !isMediaUrl(url)) return fail("Изображение должно быть загружено через панель");
      if (url) images[slug] = url;
      else delete images[slug];
      next = { order: current, hidden: catalogue.hidden, custom, images };
      break;
    }
    default:
      return fail("Неизвестное действие");
  }

  try {
    await writeCatalogue(section, { ...next, pictures: catalogue.pictures }, access.email, catalogue);
  } catch (error) {
    return writeFailure(error);
  }

  revalidatePath(entry.revalidate, entry.revalidateType);
  // The sitemap is a route of its own, and this is the kind of change that
  // alters the list of addresses it publishes.
  revalidatePath("/sitemap.xml");
  return Response.json({ ok: true });
}
