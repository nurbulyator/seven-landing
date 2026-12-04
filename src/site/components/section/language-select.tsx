"use client";

import { ChevronDown } from "lucide-react";
import { useRouter } from "next/navigation";
import type { LanguageOption } from "./locale";

/**
 * Language select for a section header.
 *
 * A native `<select>`: it needs no focus or outside-click handling of its own,
 * and on a phone it opens the platform picker instead of a list squeezed into
 * the header. Crawlers are served by the `hreflang` set every page emits from
 * its metadata, so nothing is lost by not rendering three plain links.
 *
 * The options arrive already built — a serialisable array rather than a
 * callback — so the component works whichever side of the boundary it is used.
 */
export function LanguageSelect({ options, current, label }: { options: readonly LanguageOption[]; current: string; label: string }) {
  const router = useRouter();
  const go = (value: string) => {
    const target = options.find((option) => option.value === value);
    if (target) router.push(target.href);
  };

  return (
    <div className="lang-select">
      <select
        className="lang-select__control"
        aria-label={label}
        value={current}
        onChange={(event) => go(event.target.value)}
      >
        {options.map((option) => (
          // Short codes: the control shows whichever option is selected, and
          // the header has no room for a full language name set in its caps.
          <option key={option.value} value={option.value} lang={option.tag} title={option.name}>{option.label}</option>
        ))}
      </select>
      <ChevronDown className="lang-select__chevron" size={13} strokeWidth={2} aria-hidden="true" />
    </div>
  );
}
