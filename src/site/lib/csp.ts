/** Public pages use ISR and contain Next's inline hydration scripts.
 * Only dynamic CMS documents use per-response nonces. */
export function contentPolicy(nonce?: string) {
  const analytics = nonce ? "" : " https://mc.yandex.ru https://mc.yandex.com";
  return [
    "default-src 'self'",
    "object-src 'none'",
    "base-uri 'none'",
    "form-action 'self'",
    "frame-ancestors 'self'",
    "frame-src 'self'",
    // Next 16 reads the first directive starting with script-src for the nonce.
    nonce ? `script-src 'self' 'nonce-${nonce}'` : `script-src 'self' 'unsafe-inline'${analytics}`,
    "script-src-attr 'none'",
    "style-src 'self' 'unsafe-inline'",
    `img-src 'self' data: blob:${analytics}`,
    `connect-src 'self'${analytics}`,
    "font-src 'self' data:",
    "media-src 'self' blob:",
  ].join("; ");
}
