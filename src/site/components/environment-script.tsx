import { environmentScript } from "../lib/device";

/** The pre-paint document marks; see `environmentScript` in lib/device. */
export function EnvironmentScript({ nonce }: { nonce?: string }) {
  return <script nonce={nonce} suppressHydrationWarning dangerouslySetInnerHTML={{ __html: environmentScript() }} />;
}
