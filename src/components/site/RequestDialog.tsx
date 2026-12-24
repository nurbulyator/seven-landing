"use client";

import { useSearchParams } from "next/navigation";
import { type FormEvent, type ReactNode, type RefObject, Suspense, useEffect, useId, useRef, useState } from "react";

import { useHomeContent } from "@/components/home/HomeContent";
import SpecularButton from "@/components/reactbits/SpecularButton";
import { useTheme } from "@/components/ThemeToggle";
import { EmailLink, PrivacyLink } from "@/site/components/site-contacts";
import { hasContact } from "@/site/lib/site-contacts";
import { withBasePath } from "@/site/site-origin";

export function Arrow({ className = "size-4" }: { className?: string }) {
  return (
    <svg viewBox="0 0 16 16" aria-hidden className={className} fill="none" stroke="currentColor" strokeWidth={1.8} strokeLinecap="round" strokeLinejoin="round">
      <path d="M4.5 11.5 11.5 4.5M5.5 4.5h6v6" />
    </svg>
  );
}

/**
 * Рамка заметная в обеих темах: по ней видно, где поле; ошибка — янтарная рамка.
 * Отступ прокрутки: поле с ошибкой и его подпись не прячутся под шапкой.
 */
const inputClass =
  "w-full scroll-mt-36 rounded-xl border border-fg/40 bg-bg px-4 py-3 text-[1.02rem] text-fg outline-none transition-colors placeholder:text-fg/60 focus:border-accent focus:ring-1 focus:ring-accent aria-invalid:border-[#c2410c] dark:aria-invalid:border-[#ff985a]";

const errorText = "text-[0.92rem] leading-snug font-medium text-[#a83a0a] dark:text-[#ffb27f]";

type Status = "idle" | "sending" | "sent" | "error";
const fieldNames = ["name", "contact", "task"] as const;
type FieldName = (typeof fieldNames)[number];
type Errors = Partial<Record<FieldName, string>>;

/** What is wrong with a field, in the visitor's words; nothing when it is fine. */
function problemOf(field: FieldName, value: string): string | undefined {
  if (field === "name") return value.trim() ? undefined : "Напишите, как к вам обращаться.";
  if (field === "task") return value.trim() ? undefined : "Опишите задачу хотя бы в двух словах.";
  if (!value.trim()) return "Укажите телефон или email, чтобы мы могли ответить.";
  return hasContact(value) ? undefined : "Проверьте контакт: нужен телефон с кодом (+7 700 000 00 00) или email (name@company.kz).";
}

/**
 * The draft of the form, shared by the homepage window and /request: kept in
 * this tab only, until the request is sent or the tab is closed. Storage may be
 * switched off; the form then works without a draft.
 */
const DRAFT_KEY = "7hills:request-draft";
const draft = {
  read(): Partial<Record<FieldName, unknown>> {
    try {
      const value: unknown = JSON.parse(sessionStorage.getItem(DRAFT_KEY) ?? "{}");
      return value && typeof value === "object" ? value : {};
    } catch {
      return {};
    }
  },
  save(form: HTMLFormElement) {
    try {
      const data = new FormData(form);
      sessionStorage.setItem(DRAFT_KEY, JSON.stringify(Object.fromEntries(fieldNames.map((field) => [field, data.get(field)]))));
    } catch {}
  },
  clear() {
    try {
      sessionStorage.removeItem(DRAFT_KEY);
    } catch {}
  },
};

export type RequestProduct = { slug: string; title: string; category: string };

function ProductSelect({ products, value, onChange }: { products: readonly RequestProduct[]; value: string; onChange?: (slug: string) => void }) {
  const id = useId();
  const categories = [...new Set(products.map((product) => product.category))];
  return (
    <div className="grid gap-1.5">
      <div className="flex min-h-7 items-center justify-between gap-4">
        <label htmlFor={id} className="text-[0.95rem] font-medium text-fg/85">
          Продукт или услуга
        </label>
        {value && (
          <button
            type="button"
            onClick={() => {
              onChange?.("");
              // кнопка исчезает — фокус остаётся в форме
              document.getElementById(id)?.focus();
            }}
            className="cursor-pointer rounded-full px-2 py-1 text-[0.92rem] text-accent-ink underline underline-offset-2 hover:no-underline"
          >
            Убрать<span className="sr-only"> продукт из заявки</span>
          </button>
        )}
      </div>
      <span className="relative block">
        <select
          id={id}
          name="product"
          value={value}
          onChange={(event) => onChange?.(event.target.value)}
          className={`${inputClass} cursor-pointer appearance-none truncate pr-11 ${value ? "border-accent font-medium" : ""}`}
        >
          <option value="">Не выбран — опишу в задаче</option>
          {categories.map((category) => (
            <optgroup key={category} label={category}>
              {products
                .filter((product) => product.category === category)
                .map((product) => (
                  <option key={product.slug} value={product.slug}>
                    {product.title}
                  </option>
                ))}
            </optgroup>
          ))}
        </select>
        <svg viewBox="0 0 16 16" aria-hidden className="pointer-events-none absolute top-1/2 right-4 size-4 -translate-y-1/2 text-fg/70" fill="none" stroke="currentColor" strokeWidth={1.8} strokeLinecap="round" strokeLinejoin="round">
          <path d="m4 6 4 4 4-4" />
        </svg>
      </span>
    </div>
  );
}

/** The chosen product lives in the address (`?product=`): a reload and «back» keep it, a removed one stays removed. */
function ProductFromAddress({ products }: { products: readonly RequestProduct[] }) {
  const wanted = useSearchParams().get("product") ?? "";
  // The router reports a new address a moment later, so the choice itself is kept here:
  // a request sent right after «Убрать» must not carry the removed product.
  const [seen, setSeen] = useState(wanted);
  const [picked, setPicked] = useState(wanted);
  if (seen !== wanted) {
    setSeen(wanted);
    setPicked(wanted);
  }
  const value = products.some((product) => product.slug === picked) ? picked : "";
  return (
    <ProductSelect
      products={products}
      value={value}
      onChange={(slug) => {
        setPicked(slug);
        const url = new URL(window.location.href);
        if (slug) url.searchParams.set("product", slug);
        else url.searchParams.delete("product");
        window.history.replaceState(null, "", url);
      }}
    />
  );
}

function Field({ label, hint, error, children }: { label: string; hint?: string; error?: string; children: (props: { id: string; "aria-invalid": true | undefined; "aria-describedby": string | undefined }) => ReactNode }) {
  const id = useId();
  const describedBy = [hint && `${id}-hint`, error && `${id}-error`].filter(Boolean).join(" ");
  return (
    <div className="grid gap-1.5">
      <label htmlFor={id} className="text-[0.95rem] font-medium text-fg/85">
        {label}
        <span aria-hidden className="ml-1 text-[#a83a0a] dark:text-[#ffb27f]">
          *
        </span>
      </label>
      {children({ id, "aria-invalid": error ? true : undefined, "aria-describedby": describedBy || undefined })}
      {hint && (
        <p id={`${id}-hint`} className="text-[0.9rem] leading-snug text-fg/70">
          {hint}
        </p>
      )}
      {error && (
        <p id={`${id}-error`} className={errorText}>
          {error}
        </p>
      )}
    </div>
  );
}

/**
 * The request form: stored in the CMS by `/api/requests`, which then notifies
 * the team (Telegram, mail). `source` tells the CMS which form it came from;
 * `products` adds the choice of a product, prefilled from the address.
 */
export function RequestForm({ source, products, onDone }: { source: string; products?: readonly RequestProduct[]; onDone?: () => void }) {
  const { contact: form } = useHomeContent();
  const dark = useTheme() === "dark";
  const formRef = useRef<HTMLFormElement>(null);
  const [status, setStatus] = useState<Status>("idle");
  const [error, setError] = useState("");
  const [errors, setErrors] = useState<Errors>({});

  // The draft comes back after a visit to another page; what is already typed wins.
  useEffect(() => {
    const saved = draft.read();
    for (const field of fieldNames) {
      const input = formRef.current?.elements.namedItem(field) as HTMLInputElement | HTMLTextAreaElement | null;
      const value = saved[field];
      if (input && !input.value && typeof value === "string") input.value = value;
    }
  }, []);

  const onInput = (event: FormEvent<HTMLFormElement>) => {
    draft.save(event.currentTarget);
    // A message goes away as soon as the field is right; a new one appears only on sending.
    const { name, value } = event.target as HTMLInputElement;
    const field = fieldNames.find((item) => item === name);
    if (field && errors[field] && !problemOf(field, value)) setErrors((current) => ({ ...current, [field]: undefined }));
  };

  const onSubmit = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    if (status === "sending") return;
    const element = event.currentTarget;
    const data = new FormData(element);
    const found: Errors = {};
    for (const field of fieldNames) {
      const problem = problemOf(field, String(data.get(field) ?? ""));
      if (problem) found[field] = problem;
    }
    setErrors(found);
    const first = fieldNames.find((field) => found[field]);
    if (first) {
      setStatus("idle");
      (element.elements.namedItem(first) as HTMLElement | null)?.focus();
      return;
    }
    setStatus("sending");
    setError("");
    try {
      const response = await fetch(withBasePath("/api/requests"), {
        method: "POST",
        headers: { "content-type": "application/json" },
        body: JSON.stringify({ name: data.get("name"), contact: data.get("contact"), message: data.get("task"), source, product: data.get("product") ?? "" }),
      });
      if (!response.ok) {
        const body = (await response.json().catch(() => null)) as { error?: string } | null;
        // The server's own words for a rate limit or an empty field; anything else is the general error.
        setError(response.status === 400 || response.status === 429 ? (body?.error ?? "") : "");
        setStatus("error");
        return;
      }
      draft.clear();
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
    <form ref={formRef} method="post" noValidate onSubmit={onSubmit} onInput={onInput} className="ym-disable-keys mt-8 grid gap-5">
      <p className="text-[0.92rem] text-fg/75">{form.requiredNote}</p>
      {products && (
        <Suspense fallback={<ProductSelect products={products} value="" />}>
          <ProductFromAddress products={products} />
        </Suspense>
      )}
      <Field label={form.nameLabel} error={errors.name}>
        {(field) => <input {...field} name="name" required maxLength={160} autoComplete="name" placeholder={form.namePlaceholder} className={inputClass} />}
      </Field>
      <Field label={form.contactLabel} hint={form.contactHint} error={errors.contact}>
        {(field) => <input {...field} name="contact" required maxLength={240} autoComplete="tel" placeholder={form.contactPlaceholder} className={inputClass} />}
      </Field>
      <Field label={form.messageLabel} error={errors.task}>
        {(field) => <textarea {...field} name="task" rows={4} required maxLength={4000} placeholder={form.messagePlaceholder} className={`${inputClass} resize-y`} />}
      </Field>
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
        <p className="text-[0.92rem] leading-snug text-fg/75">
          {form.consent[0]}{" "}
          <PrivacyLink newTab className="underline underline-offset-2 transition-colors hover:text-accent-ink">
            {form.consent[1]}
            <span className="sr-only"> (откроется в новой вкладке)</span>
          </PrivacyLink>
          .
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
