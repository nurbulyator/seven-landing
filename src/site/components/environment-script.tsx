import { environmentScript } from "../lib/device";

/** The pre-paint document marks; see `environmentScript` in lib/device. */
export function EnvironmentScript() {
  return <script suppressHydrationWarning dangerouslySetInnerHTML={{ __html: environmentScript() }} />;
}
