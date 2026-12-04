import { cookies } from "next/headers";
import { allowedEditors, readSessionToken, SESSION_COOKIE } from "./lib/auth";

export type CmsAccess =
  | { allowed: true; email: string; displayName: string }
  | { allowed: false; reason: "signed_out" | "not_configured" | "forbidden" };

/**
 * CMS access comes from a signed session cookie only. The previous
 * implementation trusted an `oai-authenticated-user-email` request header,
 * which was safe behind the platform proxy that set it but is spoofable by any
 * client once the app is self-hosted.
 */
export async function getCmsAccess(): Promise<CmsAccess> {
  if (!allowedEditors().length) return { allowed: false, reason: "not_configured" };

  const store = await cookies();
  const session = readSessionToken(store.get(SESSION_COOKIE)?.value);
  if (!session) return { allowed: false, reason: "signed_out" };

  return { allowed: true, email: session.email, displayName: session.email };
}
