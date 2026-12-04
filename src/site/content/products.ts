import { catalogSolutions } from "../catalog-content.js";
import { productPages, type ProductBlock, type ProductImage, type ProductPage } from "../product-pages.ts";

/**
 * Страницы продуктов и услуг каталога как словарь CMS (раздел «Продукты и услуги»).
 *
 * Значения по умолчанию — код: карточка каталога (`catalog-content.js`) и полное описание
 * со старого sevenhills.kz (`product-pages.ts`). Редактор правит любой текст поверх них,
 * а картинки заменяет своими; категория, направление, адреса ссылок и PDF остаются в коде.
 *
 * У каждого раздела страницы есть `title` (пустой, если заголовка нет): по нему редактор
 * показывает раздел отдельным блоком, а не сливает все разделы в один.
 */

export type ProductSection = ProductBlock & { title: string };

export type ProductContent = Omit<ProductPage, "blocks"> & {
  title: string;
  lead: string;
  points: string[];
  blocks: ProductSection[];
};

export type ProductsContent = {
  pages: Record<string, ProductContent>;
  /** Картинки, которые редактор поставил вместо исходных, по `productPictureIds`. */
  pictures?: Record<string, string>;
};

type CatalogItem = { slug: string; title: string; lead: string; points: string[] };

/** Ключи — в порядке страницы: редактор показывает блоки в том же порядке, в каком их видит посетитель. */
function entryOf(item: CatalogItem): ProductContent {
  const page: ProductPage = productPages[item.slug] ?? { blocks: [] };
  return {
    title: item.title,
    lead: item.lead,
    points: [...item.points],
    ...(page.cover && { cover: page.cover }),
    blocks: page.blocks.map((block) => ({ ...block, title: block.title ?? "" }) as ProductSection),
    ...(page.contacts && { contacts: page.contacts }),
    ...(page.docs && { docs: page.docs }),
    ...(page.copyright && { copyright: page.copyright }),
  };
}

export const productsContent: ProductsContent = {
  pages: Object.fromEntries((catalogSolutions as CatalogItem[]).map((item) => [item.slug, entryOf(item)])),
};

/** Ключи картинок в строке раздела CMS: обложка, картинка раздела, фото модели, снимок экрана. */
export const productPictureIds = {
  cover: (slug: string) => `${slug}-cover`,
  block: (slug: string, block: number) => `${slug}-b${block}`,
  model: (slug: string, block: number, item: number) => `${slug}-b${block}-m${item}`,
  shot: (slug: string, block: number, item: number) => `${slug}-b${block}-s${item}`,
};

/** Место картинки на странице продукта: ключ, блок и запись редактора, исходный файл. */
export type ProductPictureSpot = { id: string; slug: string; block: string; group?: string; label: string; image: ProductImage };

/** Все места страниц, где редактор может заменить картинку, — в порядке страницы. */
export function productPictureSpots(content: ProductsContent = productsContent): ProductPictureSpot[] {
  return Object.entries(content.pages).flatMap(([slug, page]) => {
    const base = `pages.${slug}`;
    const spots: ProductPictureSpot[] = [];
    if (page.cover) {
      const label = page.cover.kind === "photo" ? "Фото продукта (и на карточке каталога)" : page.cover.kind === "logo" ? "Логотип" : "Снимок экрана";
      spots.push({ id: productPictureIds.cover(slug), slug, block: `${base}.cover`, label, image: page.cover });
    }
    page.blocks.forEach((section, index) => {
      const block = `${base}.blocks.${index}`;
      if ((section.type === "text" || section.type === "specs") && section.image) {
        spots.push({ id: productPictureIds.block(slug, index), slug, block, group: `${block}.image`, label: "Картинка раздела", image: section.image });
      }
      if (section.type === "lines") {
        section.models.forEach((model, item) => {
          spots.push({ id: productPictureIds.model(slug, index, item), slug, block, group: `${block}.models.${item}`, label: "Фото модели", image: model.image });
        });
      }
      if (section.type === "gallery") {
        section.images.forEach((image, item) => {
          spots.push({ id: productPictureIds.shot(slug, index, item), slug, block, group: `${block}.images.${item}`, label: "Снимок экрана", image });
        });
      }
    });
    return spots;
  });
}

const swap = (image: ProductImage, src: string | undefined): ProductImage => (src ? { ...image, src } : image);

/**
 * Страница продукта с картинками редактора на месте исходных. Размеры остаются исходными:
 * картинки выводятся по ширине блока с `h-auto`, пропорции берутся из самого файла.
 */
export function productWithPictures(slug: string, page: ProductContent, pictures: Record<string, string> = {}): ProductContent {
  if (!Object.keys(pictures).length) return page;
  return {
    ...page,
    cover: page.cover && { ...page.cover, ...swap(page.cover, pictures[productPictureIds.cover(slug)]) },
    blocks: page.blocks.map((section, index): ProductSection => {
      if ((section.type === "text" || section.type === "specs") && section.image) {
        return { ...section, image: swap(section.image, pictures[productPictureIds.block(slug, index)]) };
      }
      if (section.type === "lines") {
        return { ...section, models: section.models.map((model, item) => ({ ...model, image: swap(model.image, pictures[productPictureIds.model(slug, index, item)]) })) };
      }
      if (section.type === "gallery") {
        return { ...section, images: section.images.map((image, item) => swap(image, pictures[productPictureIds.shot(slug, index, item)])) };
      }
      return section;
    }),
  };
}

/** Фото для карточки каталога: только обложка-фотография, не логотип и не снимок экрана. */
export function productCardImage(page: ProductContent | undefined): ProductImage | undefined {
  return page?.cover?.kind === "photo" ? page.cover : undefined;
}
