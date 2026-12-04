import { permanentRedirect } from "next/navigation";
import { aePath } from "./content";

/** `/ae` has no language of its own (a permanent redirect: search engines index the language page); English is the section's source language. */
export default function AeIndex() {
  permanentRedirect(aePath("en"));
}
