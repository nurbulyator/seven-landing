/**
 * The picture formats the CMS media store takes, in one place: the upload
 * route checks a file against it, and every upload control in the panels
 * offers exactly these. Free of imports, for the client and the tests alike.
 *
 * No SVG: an SVG can carry a script that runs on this site's domain when the
 * file is opened, and the image optimiser behind the public pages refuses it,
 * so it would show there as a broken picture anyway.
 */
export const IMAGE_TYPES = ["image/jpeg", "image/png", "image/webp", "image/avif"] as const;

/** For a file input's `accept`. */
export const IMAGE_ACCEPT = IMAGE_TYPES.join(",");

export function isImageType(value: string): boolean {
  return (IMAGE_TYPES as readonly string[]).includes(value);
}
