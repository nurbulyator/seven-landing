import { ArrowIcon, buttonClass, textLinkClass } from "../../../../site/components/section/ui";
import { isWebAddress } from "../../../../site/lib/site-contacts";
import type { Content, Vendor } from "../content";

export type Partner = { name: string; text: string; site: string | null; proof: string | null };
export type PartnerLabels = Pick<Content["ui"], "officialSite" | "partnerPage" | "close">;

/**
 * The partners as the site shows them. The addresses come from the CMS, so
 * anything that is not an https address is treated as no address at all.
 */
export function listedPartners(vendors: readonly Vendor[]): Partner[] {
  const address = (value: string) => (isWebAddress(value.trim()) ? value.trim() : null);
  return vendors
    .filter(([name]) => name.trim())
    .map(([name, text, site, proof]) => ({ name, text, site: address(site), proof: address(proof) }));
}

/** Where a partner can be looked up: its own website, and the page that confirms the partnership where there is one. */
export function PartnerLinks({ partner, ui, prominent = false }: { partner: Partner; ui: PartnerLabels; prominent?: boolean }) {
  const links = [
    { href: partner.site, label: ui.officialSite },
    { href: partner.proof, label: ui.partnerPage },
  ].filter((link) => link.href);
  if (!links.length) return null;
  return (
    <div className={`flex flex-wrap ${prominent ? "gap-3" : "gap-x-6 gap-y-2"}`}>
      {links.map((link) => (
        <a key={link.label} className={prominent ? buttonClass : textLinkClass} href={link.href!} target="_blank" rel="noopener noreferrer">
          {link.label}
          {!prominent && <span className="sr-only"> — {partner.name}</span>}
          <ArrowIcon />
        </a>
      ))}
    </div>
  );
}
