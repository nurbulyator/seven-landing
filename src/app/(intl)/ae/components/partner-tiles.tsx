"use client";

import { X } from "lucide-react";
import { useRef, useState } from "react";
import { card } from "../../../../site/components/section/ui";
import type { Vendor } from "../content";
import { listedPartners, PartnerLinks, type Partner, type PartnerLabels } from "./partners";

/** The homepage tiles: a press opens a window with the places to go. */
export function PartnerTiles({ vendors, ui, className = "" }: { vendors: readonly Vendor[]; ui: PartnerLabels; className?: string }) {
  const dialogRef = useRef<HTMLDialogElement>(null);
  const [open, setOpen] = useState<Partner | null>(null);
  const tile = `${card} grid min-h-20 w-full place-items-center px-3 py-5 text-center text-[1.05rem] font-semibold tracking-[-0.02em] text-fg/80`;

  return (
    <>
      <ul className={`grid grid-cols-2 content-start gap-2 md:grid-cols-5 ${className}`}>
        {listedPartners(vendors).map((partner) => (
          <li key={partner.name} className="grid">
            {partner.site || partner.proof ? (
              <button
                type="button"
                aria-haspopup="dialog"
                className={`${tile} cursor-pointer transition-[color,transform] duration-300 hover:-translate-y-0.5 hover:text-accent-ink dark:hover:text-accent`}
                onClick={() => {
                  setOpen(partner);
                  dialogRef.current?.showModal();
                }}
              >
                {partner.name}
              </button>
            ) : (
              <span className={tile}>{partner.name}</span>
            )}
          </li>
        ))}
      </ul>

      {/* native <dialog>: Esc, the focus trap and the return of focus come from the browser */}
      <dialog
        ref={dialogRef}
        aria-labelledby="partner-title"
        onClick={(event) => event.target === event.currentTarget && event.currentTarget.close()}
        className="m-auto max-h-[calc(100svh-2rem)] w-[min(32rem,calc(100vw-2rem))] overflow-y-auto rounded-[1.75rem] border border-line bg-card p-0 text-fg shadow-[0_30px_80px_-30px_var(--shadow)] backdrop:bg-[#050708]/55 backdrop:backdrop-blur-sm"
      >
        {open && (
          <div className="relative p-7 sm:p-10">
            <button
              type="button"
              onClick={() => dialogRef.current?.close()}
              aria-label={ui.close}
              className="absolute end-5 top-5 grid size-10 cursor-pointer place-items-center rounded-full text-fg/60 transition-colors hover:bg-fg/5 hover:text-fg"
            >
              <X size={18} strokeWidth={1.8} aria-hidden="true" />
            </button>
            <h2 id="partner-title" className="pe-12 text-[clamp(1.8rem,4vw,2.4rem)] leading-[1.05] font-semibold tracking-[-0.04em]">{open.name}</h2>
            <p className="mt-4 mb-7 leading-relaxed text-fg/70">{open.text}</p>
            <PartnerLinks partner={open} ui={ui} prominent />
          </div>
        )}
      </dialog>
    </>
  );
}
