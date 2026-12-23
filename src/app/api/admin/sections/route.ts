import { readEditorJson } from "../../../../site/lib/request-security";
import { revalidatePath } from "next/cache";
import { getCmsAccess } from "../../../../site/cms-access";
import { emptyCatalogue, readCatalogue } from "../../../../site/sections/catalogue";
import { readOverrides, writeOverrides } from "../../../../site/sections/overrides";
import { arrangedPlace } from "../../../../site/sections/page-blocks";
import { blockName, collectLeaves, diffAgainstDefaults, nameOf, placeOf, valueAtPath } from "../../../../site/sections/paths";
import { isSectionId, pageForPath, sectionRegistry } from "../../../../site/sections/registry";

export const dynamic = "force-dynamic";

function noAccess() {
  return Response.json({ error: "Нет доступа к CMS" }, { status: 403 });
}

/**
 * The entries of a section's editable list, as the editor's controls need them:
 * what is on the site now, and what ships in the repository but is switched off.
 */
function describeCollection(entry: (typeof sectionRegistry)[keyof typeof sectionRegistry], defaults: unknown, shipped: unknown, catalogue: Awaited<ReturnType<typeof readCatalogue>>) {
  if (!entry.collection) return null;
  const { page, prefix, noun, lists, card, fallbackImage } = entry.collection;
  const custom = new Map(catalogue.custom.map((item) => [item.slug, item] as const));
  const listOf = (root: unknown) => {
    const node = valueAtPath(root, prefix);
    return Array.isArray(node) ? node : [];
  };
  const slugOf = (item: unknown) => (item && typeof item === "object" ? String((item as Record<string, unknown>).slug ?? "") : "");

  const items = listOf(defaults).map((item, index) => {
    const slug = slugOf(item);
    const entryOf = custom.get(slug);
    const chosen = catalogue.images[slug];
    return {
      slug,
      name: nameOf(item) ?? slug,
      custom: Boolean(entryOf),
      lines: entryOf?.lines ?? null,
      // What the card shows, and whether it is the editor's own picture.
      image: chosen ?? fallbackImage(index),
      ownImage: Boolean(chosen),
    };
  });
  const hidden = listOf(shipped)
    .filter((item) => catalogue.hidden.includes(slugOf(item)))
    .map((item) => ({ slug: slugOf(item), name: nameOf(item) ?? slugOf(item) }));

  return { page, prefix, noun, lists, card, items, hidden };
}

/** The longest each text gets across the languages the section publishes. */
async function longestByPath(entry: (typeof sectionRegistry)[keyof typeof sectionRegistry]) {
  const dictionaries = await Promise.all(entry.locales.map((locale) => entry.defaults(locale)));
  const longest = new Map<string, number>();
  for (const dictionary of dictionaries) {
    for (const leaf of collectLeaves(dictionary)) {
      const known = longest.get(leaf.path) ?? 0;
      if (leaf.value.length > known) longest.set(leaf.path, leaf.value.length);
    }
  }
  return longest;
}

/**
 * The editable surface of a country section, in one language: every string in
 * its dictionary, tagged with the page it appears on and the block it sits in.
 */
export async function GET(request: Request) {
  const access = await getCmsAccess();
  if (!access.allowed) return noAccess();

  const url = new URL(request.url);
  const section = url.searchParams.get("section") ?? "";
  if (!isSectionId(section)) {
    return Response.json({
      sections: Object.entries(sectionRegistry).map(([id, entry]) => ({ id, label: entry.label, locales: entry.locales })),
    });
  }

  const entry = sectionRegistry[section];
  const locale = url.searchParams.get("locale") ?? entry.locales[0];
  if (!entry.locales.includes(locale)) return Response.json({ error: "Неизвестный язык" }, { status: 400 });

  const [defaults, overrides, catalogue, longest] = await Promise.all([
    entry.defaults(locale),
    readOverrides(section, locale),
    // The layout row also holds the pictures of the page's blocks.
    entry.collection || entry.pictures.length ? readCatalogue(section) : Promise.resolve(emptyCatalogue),
    longestByPath(entry),
  ]);

  const placed = collectLeaves(defaults).map((leaf, position) => {
    const match = pageForPath(entry.pages, leaf.path);
    const prefix = match?.prefix ?? leaf.path.split(".")[0];
    const place = placeOf(defaults, leaf.path, prefix, entry.collection?.prefix);
    // A page laid out by place gathers its blocks from several branches.
    const arranged = match?.page.blocks ? arrangedPlace(match.page.blocks, leaf.path) : undefined;
    const block = arranged?.block ?? place.block;
    const blockIndex = arranged ? -1 : place.blockIndex;
    const field = {
      path: leaf.path,
      original: leaf.value,
      value: overrides[leaf.path] ?? leaf.value,
      edited: leaf.path in overrides,
      /**
       * How long this text gets in the language where it is longest. The form
       * decides the shape of a field from this rather than from the text on
       * screen, so switching language never rearranges it.
       */
      longest: longest.get(leaf.path) ?? leaf.value.length,
      page: match?.page.id ?? "common",
      block,
      blockLabel: blockIndex < 0 ? "" : blockName(defaults, block),
      // Position of the entry in its list, or −1 for a part of the page.
      blockIndex,
      // The entry or panel inside the block, or "" for the block's own texts.
      group: place.group,
      groupLabel: place.groupIndex < 0 ? "" : blockName(defaults, place.group),
      groupIndex: place.groupIndex,
      // The prefix is the branch the page owns; the form prints the rest.
      prefix,
    };
    const page = match ? entry.pages.indexOf(match.page) : entry.pages.length;
    // A text no block names comes after the ones it does.
    return { field, page, rank: arranged?.rank ?? Number.MAX_SAFE_INTEGER, position };
  });
  // The editor lists blocks in the order their texts come: page by page, a
  // page laid out by place in that order, the rest in the dictionary's.
  const fields = placed
    .sort((a, b) => a.page - b.page || a.rank - b.rank || a.position - b.position)
    .map((item) => item.field);

  return Response.json({
    section,
    locale,
    locales: entry.locales,
    pages: entry.pages.map((page) => ({ id: page.id, label: page.label, href: page.href(locale) })),
    collection: describeCollection(entry, defaults, entry.shipped(locale), catalogue),
    // Where a block shows a picture: the shipped one, and the editor's if any.
    pictures: entry.pictures.map((picture) => ({ ...picture, group: picture.group ?? "", url: catalogue.pictures[picture.id] ?? "" })),
    fields,
  });
}

export async function PUT(request: Request) {
  const access = await getCmsAccess();
  if (!access.allowed) return noAccess();

  const input = await readEditorJson(request);
  if (input instanceof Response) return input;

  const section = typeof input.section === "string" ? input.section : "";
  const locale = typeof input.locale === "string" ? input.locale : "";
  if (!isSectionId(section)) return Response.json({ error: "Неизвестный раздел" }, { status: 400 });
  const entry = sectionRegistry[section];
  if (!entry.locales.includes(locale)) return Response.json({ error: "Неизвестный язык" }, { status: 400 });
  if (!input.values || typeof input.values !== "object") return Response.json({ error: "Нет текстов для сохранения" }, { status: 400 });

  // Only paths the dictionary already has, and only those that actually differ:
  // an override that repeats the default would freeze the text against future
  // edits in the code.
  const values = diffAgainstDefaults(await entry.defaults(locale), input.values as Record<string, unknown>);

  try {
    await writeOverrides(section, locale, values, access.email);
  } catch {
    return Response.json({ error: "База недоступна, тексты не сохранены" }, { status: 503 });
  }

  // The section is statically generated, so the saved text only appears once
  // its pages are rebuilt.
  revalidatePath(entry.revalidate, entry.revalidateType);
  return Response.json({ ok: true, changed: Object.keys(values).length });
}
