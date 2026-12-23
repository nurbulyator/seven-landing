import sharp from "sharp";
import { isImageType } from "./media-types.ts";

const MAX_BYTES = 12 * 1024 * 1024;
const MAX_PIXELS = 25_000_000;

/** Keep only decoded pixels. Never publish the original container, metadata or trailing data. */
export async function cleanImage(file: File) {
  if (!file.size || file.size > MAX_BYTES || !isImageType(file.type)) return null;
  const ext = file.name.split(".").at(-1)?.toLowerCase();
  const type = file.type.slice("image/".length);
  if (!file.name.includes(".") || (ext !== type && !(type === "jpeg" && ext === "jpg"))) return null;

  const bytes = Buffer.from(await file.arrayBuffer());
  // Do not pass arbitrary file types (including XML/SVG) to a decoder.
  const recognised =
    (type === "jpeg" && bytes.subarray(0, 3).equals(Buffer.from("ffd8ff", "hex"))) ||
    (type === "png" && bytes.subarray(0, 8).equals(Buffer.from("89504e470d0a1a0a", "hex"))) ||
    (type === "webp" && bytes.toString("latin1", 0, 4) === "RIFF" && bytes.toString("latin1", 8, 12) === "WEBP") ||
    (type === "avif" && bytes.toString("latin1", 4, 12) === "ftypavif");
  if (!recognised) return null;

  try {
    const image = sharp(bytes, { limitInputPixels: MAX_PIXELS, failOn: "warning" });
    const meta = await image.metadata();
    if (meta.format !== type && !(type === "avif" && meta.format === "heif" && meta.compression === "av1")) return null;
    if ((meta.pages ?? 1) > 1) return null;
    const output = await image.autoOrient().timeout({ seconds: 12 }).toBuffer();
    return output.length <= MAX_BYTES ? output : null;
  } catch {
    return null;
  }
}
