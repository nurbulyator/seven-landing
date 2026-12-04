/**
 * Calls from the CMS to its own API. One place turns a failed response into an
 * Error carrying the server's message, so every view reports failures the same
 * way and none of them reads a body it did not check.
 */
import { withBasePath } from "../../../site/site-origin";

export class ApiError extends Error {
  constructor(message: string, readonly status: number) {
    super(message);
  }
}

export async function api<T = Record<string, unknown>>(url: string, init?: RequestInit & { json?: unknown }, fallback = "Не удалось выполнить действие"): Promise<T> {
  const { json, ...rest } = init ?? {};
  let response: Response;
  try {
    response = await fetch(withBasePath(url), json === undefined ? rest : { ...rest, headers: { "content-type": "application/json", ...rest.headers }, body: JSON.stringify(json) });
  } catch {
    throw new ApiError("Нет связи с сервером. Проверьте подключение и повторите.", 0);
  }
  const data = await response.json().catch(() => ({})) as T & { error?: string };
  if (!response.ok) {
    if (response.status === 403) throw new ApiError("Сессия истекла — войдите в CMS заново", 403);
    throw new ApiError(typeof data.error === "string" && data.error ? data.error : fallback, response.status);
  }
  return data;
}

export const errorText = (error: unknown, fallback: string) => (error instanceof Error && error.message ? error.message : fallback);

/** Into the media library; the answer carries the address pages use. */
export async function uploadMedia(file: File, alt = ""): Promise<{ id: number; url: string }> {
  const form = new FormData();
  form.append("file", file);
  form.append("alt", alt);
  return api<{ id: number; url: string }>("/api/admin/media", { method: "POST", body: form }, "Не удалось загрузить изображение");
}
