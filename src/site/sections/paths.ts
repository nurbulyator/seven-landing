/**
 * Turning a section dictionary into a flat list of editable strings, and back.
 *
 * The country sections keep their copy in typed dictionaries under source
 * control. The CMS does not replace those — it stores a thin layer of overrides
 * addressed by path (`hero.lead`, `products.btag.name`) that is applied on top
 * when a page renders. The code stays the default, so an empty or unreachable
 * database simply shows what shipped.
 *
 * Items of an array are addressed by their `slug` where they have one, and by
 * their position otherwise. That matters for anything an editor can reorder or
 * delete: `products.2.name` means a different product the moment a card above
 * it is removed, while `products.btag.name` keeps pointing at bTag.
 */

export type Leaf = { path: string; value: string };

/**
 * Paths whose last segment is one of these are structural, not copy. A link's
 * address is structure too: it ends up in an `href`, and a typo in the CMS would
 * break it on every page, so it stays in the code with the page it points to.
 * The same goes for the file of a picture (`src`) and for the kind of a block
 * or a cover (`type`, `kind`): the renderer switches on them.
 */
const frozenSegments = new Set(["slug", "image", "href", "src", "type", "kind"]);

/** A slug is only usable as a path segment if it cannot be read as a position. */
function slugOf(item: unknown): string | undefined {
  if (!item || typeof item !== "object" || Array.isArray(item)) return undefined;
  const slug = (item as Record<string, unknown>).slug;
  if (typeof slug !== "string" || !/^[a-z][a-z0-9-]*$/i.test(slug)) return undefined;
  return slug;
}

/** How one element of an array is addressed: by its slug, else by its index. */
export function itemSegment(item: unknown, index: number): string {
  return slugOf(item) ?? String(index);
}

export function collectLeaves(value: unknown, prefix = ""): Leaf[] {
  if (typeof value === "string") {
    const last = prefix.split(".").at(-1) ?? "";
    return frozenSegments.has(last) ? [] : [{ path: prefix, value }];
  }
  if (Array.isArray(value)) return value.flatMap((item, index) => collectLeaves(item, `${prefix}.${itemSegment(item, index)}`));
  if (value && typeof value === "object") {
    return Object.entries(value).flatMap(([key, item]) => collectLeaves(item, prefix ? `${prefix}.${key}` : key));
  }
  return [];
}

/**
 * The element a segment points at. Numbers stay positions — overrides written
 * before slugs were used still resolve — and anything else is matched by slug.
 */
function elementAt(list: readonly unknown[], segment: string): unknown {
  if (/^\d+$/.test(segment)) return list[Number(segment)];
  return list.find((item) => slugOf(item) === segment);
}

function step(cursor: unknown, segment: string): unknown {
  if (Array.isArray(cursor)) return elementAt(cursor, segment);
  if (cursor && typeof cursor === "object") return (cursor as Record<string, unknown>)[segment];
  return undefined;
}

/** The value a path points at, or `undefined` if the path does not exist. */
export function valueAtPath(root: unknown, path: string): unknown {
  return path.split(".").reduce<unknown>((cursor, segment) => step(cursor, segment), root);
}

/**
 * Writes `value` at `path`, but only where the dictionary already holds a
 * string. An unknown or retyped path is ignored rather than reshaping the
 * content — the renderer must be able to trust the shape it was typed against.
 */
function setAtPath(root: unknown, path: string, value: string): boolean {
  const segments = path.split(".");
  const last = segments.pop();
  if (!last || frozenSegments.has(last)) return false;
  let cursor: unknown = root;
  for (const segment of segments) {
    cursor = step(cursor, segment);
    if (!cursor || typeof cursor !== "object") return false;
  }
  if (Array.isArray(cursor)) {
    const index = /^\d+$/.test(last) ? Number(last) : -1;
    if (index < 0 || typeof cursor[index] !== "string") return false;
    cursor[index] = value;
    return true;
  }
  const holder = cursor as Record<string, unknown>;
  if (typeof holder[last] !== "string") return false;
  holder[last] = value;
  return true;
}

export function applyOverrides<T>(content: T, overrides: Record<string, string>): T {
  const entries = Object.entries(overrides);
  if (!entries.length) return content;
  const draft = structuredClone(content);
  for (const [path, value] of entries) setAtPath(draft, path, value);
  return draft;
}

/** Keeps only the paths that exist in the dictionary and differ from it. */
export function diffAgainstDefaults(defaults: unknown, values: Record<string, unknown>): Record<string, string> {
  const known = new Map(collectLeaves(defaults).map((leaf) => [leaf.path, leaf.value]));
  const result: Record<string, string> = {};
  for (const [path, value] of Object.entries(values)) {
    if (typeof value !== "string") continue;
    const original = known.get(path);
    if (original === undefined) continue;
    const trimmed = value.slice(0, 4000);
    if (trimmed !== original) result[path] = trimmed;
  }
  return result;
}

/* --- how the editor arranges a page ------------------------------------- */

/** Names an editor recognises, in the order worth trying. */
const nameKeys = ["name", "title", "label", "question", "sector", "shortTitle", "listTitle", "eyebrow", "value", "slug"];

function shorten(value: string) {
  return value.length > 60 ? `${value.slice(0, 57)}…` : value;
}

export function nameOf(node: unknown): string | undefined {
  // A tuple of strings names itself by its first slot that is not a bare
  // number: `["04", "Respect", "…"]` is Respect, `["HUAWEI", "…"]` is HUAWEI.
  if (Array.isArray(node)) {
    const candidate = node.find((item) => typeof item === "string" && item.trim() && !/^\d+$/.test(item.trim())) ?? node[0];
    return typeof candidate === "string" && candidate.trim() ? shorten(candidate) : undefined;
  }
  if (node && typeof node === "object") {
    for (const key of nameKeys) {
      const candidate = (node as Record<string, unknown>)[key];
      if (typeof candidate === "string" && candidate.trim()) return shorten(candidate);
    }
  }
  return undefined;
}

/** The entry's own name; the form numbers the entry itself. */
export function blockName(defaults: unknown, block: string): string {
  return nameOf(valueAtPath(defaults, block)) ?? "";
}

const isRecord = (value: unknown): value is Record<string, unknown> =>
  Boolean(value) && typeof value === "object" && !Array.isArray(value);
/** A list of entries — objects or tuples — rather than a list of lines. */
const isEntryList = (value: unknown): value is unknown[] =>
  Array.isArray(value) && value.some((item) => Boolean(item) && typeof item === "object");

/** Position of an entry addressed by index or by slug. */
function entryIndex(list: readonly unknown[], segment: string) {
  return /^\d+$/.test(segment) ? Number(segment) : list.findIndex((item) => isRecord(item) && item.slug === segment);
}

/**
 * Keys of an inner page that hold only strings but are a part of the page on
 * their own — a strip of figures, a checklist — together with the caption
 * that belongs to them rather than to the page's heading.
 */
const standaloneKeys: Record<string, string> = {
  figures: "figures",
  helpful: "helpful",
  helpfulTitle: "helpful",
  benefitsLabel: "benefits",
  questionsTitle: "items",
};

/**
 * Where a text sits on its page: the block it belongs to and, inside the block,
 * the entry or panel it is part of.
 *
 * A block is one part of the page as a visitor reads it — the opening screen,
 * the principles, one section of an inner page, the questions — and opens as a
 * whole in the editor. The entries of a list inside it (one principle, one
 * question, one metric) are groups of that block rather than blocks of their
 * own, so a page reads as a handful of parts instead of a column of fields.
 *
 * A card of the page's catalogue stays a block of its own: it opens in the card
 * dialog, with its picture.
 *
 * Lists are found by walking the dictionary rather than by looking for a number
 * in the path: entries are addressed by slug where they have one.
 */
export function placeOf(defaults: unknown, path: string, prefix: string, catalogue: string | undefined) {
  if (catalogue && path.startsWith(`${catalogue}.`)) {
    const segment = path.slice(catalogue.length + 1).split(".")[0];
    const list = valueAtPath(defaults, catalogue);
    const key = `${catalogue}.${segment}`;
    return { block: key, blockIndex: Array.isArray(list) ? entryIndex(list, segment) : -1, group: "", groupIndex: -1 };
  }

  // The homepage and the chrome name their blocks by prefix. An inner page has
  // one prefix, so its blocks are the branches under it.
  let block = prefix;
  let blockIndex = -1;
  const rest = path.slice(prefix.length).split(".").filter(Boolean);
  if (prefix.startsWith("pages.") && rest.length) {
    const [first, second] = rest;
    const child = valueAtPath(defaults, `${prefix}.${first}`);
    if (first in standaloneKeys) block = `${prefix}.${standaloneKeys[first]}`;
    else if (isRecord(child)) block = `${prefix}.${first}`;
    // Sections of an inner page, each with its own heading: a block apiece.
    else if (Array.isArray(child) && second !== undefined && child.every((item) => isRecord(item) && "title" in item)) {
      block = `${prefix}.${first}.${second}`;
      blockIndex = entryIndex(child, second);
    } else if (isEntryList(child)) block = `${prefix}.${first}`;
  }

  // Inside the block: one entry of a list, or a nested panel, is a group.
  const inner = path.startsWith(`${block}.`) ? path.slice(block.length + 1).split(".") : [];
  const node = valueAtPath(defaults, block);
  if (isEntryList(node) && inner.length >= 2) {
    return { block, blockIndex, group: `${block}.${inner[0]}`, groupIndex: entryIndex(node, inner[0]) };
  }
  if (isRecord(node) && inner.length >= 2) {
    const child = valueAtPath(defaults, `${block}.${inner[0]}`);
    if (isEntryList(child) && inner.length >= 3) {
      return { block, blockIndex, group: `${block}.${inner[0]}.${inner[1]}`, groupIndex: entryIndex(child, inner[1]) };
    }
    if (isRecord(child)) return { block, blockIndex, group: `${block}.${inner[0]}`, groupIndex: -1 };
  }
  return { block, blockIndex, group: "", groupIndex: -1 };
}
