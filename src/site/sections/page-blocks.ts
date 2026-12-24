/**
 * Blocks of a page that the dictionary does not draw on its own.
 *
 * The site-wide texts of the UAE and Czech sections are kept by kind — `nav`,
 * `ui`, `legal` — while a visitor reads them by place: the header, the footer,
 * the request form. Laid out by branch, the editor showed «Подписи кнопок и
 * меню» as twenty captions from four corners of the site. A page listed here
 * is laid out by place instead, in the order the page shows them, the way the
 * Kazakhstan homepage reads from its header to its footer.
 *
 * Only the arrangement in the editor changes: a text keeps its path, so the
 * overrides already saved stay where they were.
 *
 * Free of imports, so the layout can be checked against the dictionaries on
 * its own.
 */

export type PageBlock = {
  /** Key of the block in the editor; the editor names it (`branchLabel`). */
  id: string;
  /** Branches of the dictionary the block gathers, in the order it shows them. */
  paths: readonly string[];
};

/** The header and its menu, as the header lays them out. */
const headerCaptions = ["ui.home", "ui.mainNav", "ui.language", "ui.switchTheme", "ui.lightTheme", "ui.darkTheme", "ui.openMenu", "ui.closeMenu"];
/** The panel the request buttons open. */
const formCaptions = ["ui.close", "ui.closeForm", "ui.sending", "ui.backToSite"];

export const aeCommonBlocks: readonly PageBlock[] = [
  { id: "header", paths: ["nav", "ui.sendRequest", ...headerCaptions] },
  { id: "footer", paths: ["footerTagline", "ui.navigation", "ui.contacts", "site.address", "site.copyright", "legal"] },
  { id: "contact", paths: ["contact", ...formCaptions] },
  { id: "captions", paths: ["ui.keyFigures", "ui.readMore", "ui.openPlatform", "ui.vendor", "ui.officialSite", "ui.partnerPage", "site.legalName"] },
  { id: "meta", paths: ["meta"] },
];

export const czCommonBlocks: readonly PageBlock[] = [
  { id: "header", paths: ["nav", "ui.requestDemo", ...headerCaptions] },
  { id: "footer", paths: ["footerTagline", "ui.navigation", "ui.contacts", "company"] },
  { id: "contact", paths: ["contact", ...formCaptions] },
  { id: "captions", paths: ["ui.keyFigures", "ui.learnMore", "ui.allProducts", "ui.backAll", "ui.overview", "ui.keyFeatures", "ui.useCases"] },
  { id: "meta", paths: ["meta"] },
];

/**
 * The block a text falls in, and its place on the page: the position of the
 * branch that matched, counted across the blocks in order. The longest branch
 * wins, so `ui.sendRequest` is not swallowed by a block that took all of `ui`.
 * `undefined` for a text no block names.
 */
export function arrangedPlace(blocks: readonly PageBlock[], path: string): { block: string; rank: number } | undefined {
  let best: { block: string; rank: number; length: number } | undefined;
  let rank = 0;
  for (const block of blocks) {
    for (const branch of block.paths) {
      if ((path === branch || path.startsWith(`${branch}.`)) && (!best || branch.length > best.length)) {
        best = { block: block.id, rank, length: branch.length };
      }
      rank += 1;
    }
  }
  return best && { block: best.block, rank: best.rank };
}
