import { permanentRedirect } from "next/navigation";
import { czPath } from "./content";

/** `/cz` has no language of its own (a permanent redirect: search engines index the language page); Czech is the section's source language. */
export default function CzIndex() {
  permanentRedirect(czPath("cs"));
}
