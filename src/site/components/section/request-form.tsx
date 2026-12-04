"use client";

import { ArrowUpRight } from "lucide-react";
import { FormEvent, useState } from "react";
import type { ContactStrings } from "./chrome";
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
      <div className="request-success">
        <p className="eyebrow">{strings.successEyebrow}</p>
        <h2>{strings.successTitle[0]}<br /><em>{strings.successTitle[1]}</em></h2>
        <p>{strings.successText}</p>
      </div>
    );
  }

  return (
    <form className="request-form" onSubmit={send}>
      <label><span>{strings.nameLabel}</span><input required name="name" placeholder={strings.namePlaceholder} /></label>
      <label><span>{strings.contactLabel}</span><input required name="contact" placeholder={strings.contactPlaceholder} /></label>
      <label><span>{strings.messageLabel}</span><textarea required name="task" maxLength={maxLength} placeholder={strings.messagePlaceholder} /></label>
      <p>{consent}</p>
      <button className="btn btn--lime" type="submit" disabled={submitting}>{submitting ? sending : <>{submit} <span><ArrowUpRight size={16} strokeWidth={2} /></span></>}</button>
      {error && <p className="form-error" role="alert">{error}</p>}
    </form>
  );
}
