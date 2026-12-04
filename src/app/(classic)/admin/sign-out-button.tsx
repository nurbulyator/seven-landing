"use client";

import { LogOut } from "lucide-react";
import { useRouter } from "next/navigation";
import { useState } from "react";
import { withBasePath } from "../../../site/site-origin";

/** Ends the editor's session: the server clears the cookie, then back to sign-in. */
export function SignOutButton({ withLabel = false }: { withLabel?: boolean }) {
  const router = useRouter();
  const [busy, setBusy] = useState(false);

  const signOut = async () => {
    setBusy(true);
    try {
      const response = await fetch(withBasePath("/api/auth"), { method: "DELETE" });
      if (!response.ok) throw new Error(`HTTP ${response.status}`);
      router.push("/signin");
      router.refresh();
    } catch (error) {
      // The session is still open, so stay here rather than pretend otherwise.
      console.error("[cms] выход не выполнен", error);
      setBusy(false);
    }
  };

  return (
    <button type="button" className={withLabel ? "cms-menu__item" : "cms-icon-button cms-sign-out"} role={withLabel ? "menuitem" : undefined} onClick={() => void signOut()} disabled={busy} aria-label="Выйти" title="Выйти">
      <LogOut size={16} strokeWidth={2} />{withLabel && (busy ? "Выходим…" : "Выйти")}
    </button>
  );
}
