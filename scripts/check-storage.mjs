// Signed end-to-end probe with the web user's key. No ListBucket, ACL or root
// permissions required. Only delete the disposable object this run created.
import { randomBytes, randomUUID } from "node:crypto";
import { deleteMediaObject, getMediaObject, mediaStorageConfigured, putMediaObject } from "../src/site/lib/storage.ts";

const key = `cms/check-${randomUUID()}`;
const value = randomBytes(32);
try {
  if (!mediaStorageConfigured()) throw new Error();
  await putMediaObject(key, value, "application/octet-stream");
  try {
    const stored = await getMediaObject(key);
    if (stored?.contentLength !== value.length || !value.equals(Buffer.from(await new Response(stored.body).arrayBuffer()))) {
      throw new Error();
    }
  } finally {
    await deleteMediaObject(key);
  }
  console.log("S3 проверено. Запись, чтение и удаление доступны.");
} catch {
  console.error("Проверка S3 не прошла. Проверьте настройки бакета и права приложения.");
  process.exitCode = 1;
}
