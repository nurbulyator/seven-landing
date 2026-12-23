"use client";

import { FormEvent, useState } from "react";
import { RequestFields, type ContactStrings } from "./chrome";
import { buttonClass, Dot, Eyebrow, headingEm } from "./ui";
import { withBasePath } from "../../site-origin";

/**
 * The request form of a country section's own page — the same fields as the
 * dialog in `chrome.tsx`, in the page layout the Kazakhstan request page uses.
 *
 * It posts to the shared `/api/requests`, marked with a `source` of its own.
 */
export function SectionRequestForm({ strings, consent, submit, sending, source, maxLength, fallbackEmail }: {
  strings: ContactStrings;
  consent: React.ReactNode;
  submit: string;
  sending: string;
  source: string;
  maxLength: number;
  fallbackEmail: string;
}) {
  const [sent, setSent] = useState(false);
  const [error, setError] = useState("");
  const [submitting, setSubmitting] = useState(false);

  const send = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault(); setSubmitting(true); setError("");
    const form = new FormData(event.currentTarget);
    try {
      const response = await fetch(withBasePath("/api/requests"), { method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify({ name: form.get("name"), contact: form.get("contact"), message: form.get("task"), source }) });
      if (!response.ok) throw new Error(); setSent(true);
    } catch { setError(`${strings.error} ${fallbackEmail}.`); }
    finally { setSubmitting(false); }
  };

  if (sent) {
    return (
      <div role="status">
        <Eyebrow>{strings.successEyebrow}</Eyebrow>
        <h2 className={`mt-4 text-[clamp(1.9rem,3.4vw,3rem)] leading-[1.02] font-semibold tracking-[-0.04em] ${headingEm}`}>{strings.successTitle[0]}<br /><em>{strings.successTitle[1]}</em></h2>
        <p className="mt-4 text-fg/70">{strings.successText}</p>
      </div>
    );
  }

  return (
    <form method="post" className="ym-disable-keys grid gap-4" onSubmit={send}>
      <RequestFields strings={strings} maxLength={maxLength} />
      <p className="text-[0.85rem] leading-snug text-muted [&_a]:underline">{consent}</p>
      <button className={buttonClass} type="submit" disabled={submitting}>{submitting ? sending : <>{submit}<Dot /></>}</button>
      {error && <p className="text-[0.95rem] text-red-600 dark:text-red-400" role="alert">{error}</p>}
    </form>
  );
}
