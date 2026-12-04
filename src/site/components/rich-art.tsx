import Image from "next/image";
import { Check, CodeXml, Cpu, Database, ShieldCheck, Workflow } from "lucide-react";
import type { IllustrationKind } from "../site-content";
import { withBasePath } from "../site-origin";

export const renderedArt: Partial<Record<IllustrationKind, string>> = {
  hero: "/images/illustrated-turquoise/hero.webp",
  automation: "/images/illustrated-turquoise/automation.webp",
  web: "/images/illustrated-turquoise/web.webp",
  ai: "/images/illustrated-turquoise/ai.webp",
  security: "/images/illustrated-turquoise/security.webp",
  infrastructure: "/images/illustrated-turquoise/infrastructure.webp",
  supply: "/images/illustrated-turquoise/supply.webp",
  expertise: "/images/kinetic/technology-campus.webp",
};

/** Detailed rendered objects plus independently moving, lightweight SVG details. */
export function RichArt({ kind, src, sizes, preload }: { kind: IllustrationKind; src: string; sizes: string; preload: boolean }) {
  const Icon = { hero: Cpu, automation: Workflow, web: CodeXml, ai: Cpu, security: ShieldCheck, infrastructure: Database, supply: Check, architecture: Cpu, expertise: Cpu, field: ShieldCheck }[kind];
  return <>
    <div className="rich-art-grid" aria-hidden="true" />
    <div className="rich-art-object"><Image src={withBasePath(src)} alt="" fill sizes={sizes} preload={preload} style={{ objectFit: "contain" }} /></div>
    <svg className="rich-art-signals" viewBox="0 0 600 440" aria-hidden="true" focusable="false">
      <path d="M44 340H96Q126 340 126 310V280M475 99H527Q551 99 551 123V169" className="art-wire" />
      <path d="M44 340H96Q126 340 126 310V280M475 99H527Q551 99 551 123V169" className="art-flow" pathLength="1" />
      <circle cx="44" cy="340" r="4" className="art-status art-accent-fill" />
      <circle cx="551" cy="169" r="4" className="art-status art-accent-fill" />
    </svg>
    <span className="rich-art-chip" aria-hidden="true"><Icon size={27} strokeWidth={1.7} /><i /></span>
    <span className="rich-art-telemetry" aria-hidden="true"><i /><svg viewBox="0 0 70 26"><path d="M1 18H14L21 8L28 21L37 12H47L54 5L62 14H69" /><circle cx="54" cy="5" r="3" /></svg></span>
  </>;
}
