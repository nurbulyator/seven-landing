"use client";

import { type FormEvent, type RefObject, useState } from "react";

import { useHomeContent } from "@/components/home/HomeContent";
import SpecularButton from "@/components/reactbits/SpecularButton";
import { useTheme } from "@/components/ThemeToggle";
import { EmailLink, PrivacyLink } from "@/site/components/site-contacts";
import { withBasePath } from "@/site/site-origin";

export function Arrow({ className = "size-4" }: { className?: string }) {
  return (
    <svg viewBox="0 0 16 16" aria-hidden className={className} fill="none" stroke="currentColor" strokeWidth={1.8} strokeLinecap="round" strokeLinejoin="round">
      <path d="M4.5 11.5 11.5 4.5M5.5 4.5h6v6" />
    </svg>
  );
}

export const inputClass =
  "w-full rounded-xl border border-line bg-bg px-4 py-3 text-[1.02rem] text-fg outline-none transition-colors placeholder:text-fg/35 focus:border-accent";

type Status = "idle" | "sending" | "sent" | "error";

/**
 * The request form: stored in the CMS by `/api/requests`, which then notifies
 * the team (Telegram, mail). `source` tells the CMS which form it came from.
 */
export function RequestForm({ source, onDone }: { source: string; onDone?: () => void }) {
  const { contact: form } = useHomeContent();
  const dark = useTheme() === "dark";
  const [status, setStatus] = useState<Status>("idle");
  const [error, setError] = useState("");

  const onSubmit = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    const element = event.currentTarget;
    const data = new FormData(element);
    setStatus("sending");
    setError("");
    try {
      const response = await fetch(withBasePath("/api/requests"), {
        method: "POST",
        headers: { "content-type": "application/json" },
        body: JSON.stringify({ name: data.get("name"), contact: data.get("contact"), message: data.get("task"), source }),
      });
      if (!response.ok) {
        const body = (await response.json().catch(() => null)) as { error?: string } | null;
        // The server's own words for a rate limit or an empty field; anything else is the general error.
        setError(response.status === 400 || response.status === 429 ? (body?.error ?? "") : "");
        setStatus("error");
        return;
      }
      element.reset();
      setStatus("sent");
    } catch {
      setStatus("error");
    }
  };

  if (status === "sent") {
    return (
      <div role="status" className="mt-8 grid gap-4">
        <p className="text-[0.95rem] font-semibold text-accent-ink dark:text-accent">{form.successEyebrow}</p>
        <p className="text-[clamp(1.6rem,3vw,2.2rem)] leading-[1.05] font-semibold tracking-[-0.035em]">{form.successTitle}</p>
        <p className="leading-relaxed text-fg/70">{form.successText}</p>
        {onDone && (
          <button type="button" onClick={onDone} className="mt-2 w-fit cursor-pointer rounded-full border border-line px-5 py-2.5 text-[0.95rem] transition-colors hover:border-accent hover:text-accent-ink">
            {form.backToSite}
          </button>
        )}
      </div>
    );
  }

  return (
    <form method="post" onSubmit={onSubmit} className="ym-disable-keys mt-8 grid gap-5">
      <label className="grid gap-1.5 text-[0.85rem] text-muted">
        {form.nameLabel}
        <input name="name" required maxLength={160} autoComplete="name" placeholder={form.namePlaceholder} className={inputClass} />
      </label>
      <label className="grid gap-1.5 text-[0.85rem] text-muted">
        {form.contactLabel}
        <input name="contact" required maxLength={240} autoComplete="tel" placeholder={form.contactPlaceholder} className={inputClass} />
      </label>
      <label className="grid gap-1.5 text-[0.85rem] text-muted">
        {form.messageLabel}
        <textarea name="task" rows={4} required maxLength={4000} placeholder={form.messagePlaceholder} className={`${inputClass} resize-y`} />
      </label>
      {status === "error" && (
        <p role="alert" className="rounded-xl border border-[#ff985a]/40 bg-[#ff985a]/10 px-4 py-3 text-[0.92rem] leading-snug text-fg/85">
          {error || (
            <>
              {form.error} <EmailLink className="font-medium text-accent-ink underline underline-offset-2" />
            </>
          )}
        </p>
      )}
      <div className="mt-2 grid gap-4 sm:flex sm:items-center sm:justify-between sm:gap-6">
        <p className="text-[0.85rem] leading-snug text-muted">
          {form.consent[0]}{" "}
          <PrivacyLink className="underline underline-offset-2 transition-colors hover:text-accent-ink">{form.consent[1]}</PrivacyLink>.
        </p>
        <SpecularButton
          type="submit"
          size="md"
          radius={999}
          glow={0}
          tint={dark ? "#f3f5f5" : "#111618"}
          tintOpacity={1}
          textColor={dark ? "#050708" : "#fbfbfa"}
          lineColor={dark ? "#00bbc4" : "#ffffff"}
          baseColor={dark ? "#c9d3d4" : "#3a4446"}
          className="shrink-0"
          disabled={status === "sending"}
        >
          {status === "sending" ? form.sending : form.submit}
          <Arrow />
        </SpecularButton>
      </div>
    </form>
  );
}

/** The form in a window: native <dialog> — Esc and the focus trap come from the browser. */
export function RequestDialog({ dialogRef, source }: { dialogRef: RefObject<HTMLDialogElement | null>; source: string }) {
  const { contact: form } = useHomeContent();
  // A fresh form every time the window opens, so a sent request does not greet the next one.
  const [round, setRound] = useState(0);
  const close = () => dialogRef.current?.close();

  return (
    <dialog
      ref={dialogRef}
      aria-labelledby="request-title"
      onClose={() => setRound((r) => r + 1)}
      // клик по затемнению вокруг окна закрывает его
      onClick={(e) => {
        if (e.target === e.currentTarget) e.currentTarget.close();
      }}
      className="m-auto max-h-[calc(100svh-2rem)] w-[min(36rem,calc(100vw-2rem))] overflow-y-auto rounded-[1.75rem] border border-line bg-card p-0 text-fg shadow-[0_30px_80px_-30px_var(--shadow)] backdrop:bg-[#050708]/55 backdrop:backdrop-blur-sm"
    >
      <div className="relative p-7 sm:p-10">
        <button
          type="button"
          onClick={close}
          aria-label="Закрыть"
          className="absolute top-5 right-5 grid size-10 cursor-pointer place-items-center rounded-full text-fg/60 transition-colors hover:bg-fg/5 hover:text-fg"
        >
          <svg viewBox="0 0 16 16" aria-hidden className="size-4" fill="none" stroke="currentColor" strokeWidth={1.8} strokeLinecap="round">
            <path d="M4 4l8 8M12 4l-8 8" />
          </svg>
        </button>
        <p className="text-[0.95rem] font-semibold text-accent-ink">{form.eyebrow}</p>
        <h2 id="request-title" className="mt-4 text-[clamp(2rem,4vw,2.8rem)] leading-[1.02] font-semibold tracking-[-0.04em]">
          {form.title}
        </h2>
        <p className="mt-4 leading-relaxed text-fg/70">{form.intro}</p>
        <RequestForm key={round} source={source} onDone={close} />
      </div>
    </dialog>
  );
}
