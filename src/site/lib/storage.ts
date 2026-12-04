import { DeleteObjectCommand, GetObjectCommand, PutObjectCommand, S3Client } from "@aws-sdk/client-s3";

/**
 * Media lives in S3-compatible object storage: MinIO on a self-hosted box,
 * or R2/S3 if the deployment moves. Only the four operations the CMS needs are
 * exposed so route handlers never touch the SDK directly.
 */

function bucket(): string {
  const name = process.env.MEDIA_BUCKET?.trim();
  if (!name) throw new Error("MEDIA_BUCKET is not set. Point it at the S3-compatible bucket that stores CMS uploads.");
  return name;
}

let client: S3Client | undefined;

function s3(): S3Client {
  const cache = globalThis as typeof globalThis & { __sevenHillsS3?: S3Client };
  if (cache.__sevenHillsS3) return cache.__sevenHillsS3;

  const endpoint = process.env.MEDIA_ENDPOINT?.trim();
  const accessKeyId = process.env.MEDIA_ACCESS_KEY_ID?.trim();
  const secretAccessKey = process.env.MEDIA_SECRET_ACCESS_KEY?.trim();
  if (!accessKeyId || !secretAccessKey) {
    throw new Error("MEDIA_ACCESS_KEY_ID and MEDIA_SECRET_ACCESS_KEY must be set for the media bucket.");
  }

  client = new S3Client({
    region: process.env.MEDIA_REGION?.trim() || "us-east-1",
    endpoint: endpoint || undefined,
    // MinIO and most self-hosted gateways need path-style addressing.
    forcePathStyle: process.env.MEDIA_FORCE_PATH_STYLE !== "false",
    credentials: { accessKeyId, secretAccessKey },
  });
  cache.__sevenHillsS3 = client;
  return client;
}

export function mediaStorageConfigured(): boolean {
  return Boolean(process.env.MEDIA_BUCKET?.trim() && process.env.MEDIA_ACCESS_KEY_ID?.trim() && process.env.MEDIA_SECRET_ACCESS_KEY?.trim());
}

export async function putMediaObject(key: string, body: Uint8Array, contentType: string): Promise<void> {
  await s3().send(new PutObjectCommand({ Bucket: bucket(), Key: key, Body: body, ContentType: contentType }));
}

export type MediaObject = { body: ReadableStream; contentType?: string; contentLength?: number };

export async function getMediaObject(key: string): Promise<MediaObject | null> {
  try {
    const result = await s3().send(new GetObjectCommand({ Bucket: bucket(), Key: key }));
    if (!result.Body) return null;
    return {
      body: result.Body.transformToWebStream(),
      contentType: result.ContentType,
      contentLength: result.ContentLength,
    };
  } catch (error) {
    if (isMissing(error)) return null;
    throw error;
  }
}

export async function deleteMediaObject(key: string): Promise<void> {
  await s3().send(new DeleteObjectCommand({ Bucket: bucket(), Key: key }));
}

function isMissing(error: unknown): boolean {
  const name = (error as { name?: string } | null)?.name;
  return name === "NoSuchKey" || name === "NotFound";
}
