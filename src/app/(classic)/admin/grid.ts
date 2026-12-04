/**
 * How much of the last row of a card grid is still free.
 *
 * The panel puts its "add" tile at the end of the grid, and letting that tile
 * take the rest of the row is what keeps the grid from ending on a gap. A full
 * last row means the tile starts one of its own, so it gets the whole width.
 */
export function freeColumns(count: number, columns = 3): number {
  if (!Number.isFinite(count) || count < 0 || columns < 1) return columns;
  const used = count % columns;
  return used === 0 ? columns : columns - used;
}

/** A field as the two-column form sees it: its path, and whether it needs a box. */
export type FormField = { path: string; long: boolean };

/** The path of the thing a field is part of: `…title.0` and `…title.1` are one title. */
const familyOf = (path: string) => path.replace(/\.\d+$/, "");

/**
 * Which fields take the whole row of a two-column form.
 *
 * Short texts pair up, but the parts of one thing — the two halves of a
 * heading, the lines of a list — are laid out together, never split across
 * rows. A field that would be left alone in a row takes the width instead, so
 * the form never ends a row on a gap.
 */
export function fullWidthFields(fields: readonly FormField[]): boolean[] {
  const wide = fields.map(() => false);
  let index = 0;
  while (index < fields.length) {
    const field = fields[index];
    if (field.long) {
      wide[index] = true;
      index += 1;
      continue;
    }
    // How many consecutive short fields belong to the same thing.
    let end = index + 1;
    while (end < fields.length && !fields[end].long && familyOf(fields[end].path) === familyOf(field.path)) end += 1;
    const family = end - index;
    if (family >= 2) {
      if (family % 2 === 1) wide[end - 1] = true;
      index = end;
      continue;
    }
    // On its own: it may share a row with the next field, but only if that one
    // is on its own too — pulling the first line out of a list would split it.
    const next = fields[index + 1];
    const after = fields[index + 2];
    const nextIsAlone = Boolean(next) && !next.long
      && !(after && !after.long && familyOf(after.path) === familyOf(next.path));
    if (nextIsAlone) {
      index += 2;
      continue;
    }
    wide[index] = true;
    index += 1;
  }
  return wide;
}
