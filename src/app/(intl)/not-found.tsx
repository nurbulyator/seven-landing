import Link from "next/link";

import { buttonClass, canvasClass, Dot, Eyebrow, SevenBackdrop } from "@/site/components/section/ui";

/** A missing page of a country site: the opening canvas and a way back, in English — the language all of them share. */
export default function IntlNotFound() {
  return (
    <main className="px-2.5 py-4 sm:px-4">
      <div className={canvasClass}>
        <SevenBackdrop />
        <div className="flex min-h-[calc(100svh-2rem)] flex-col justify-end p-6 sm:p-10 lg:p-14">
          <Eyebrow>404</Eyebrow>
          <h1 className="mt-4 max-w-[14ch] text-[clamp(2.3rem,6.2vw,6rem)] leading-[0.97] font-semibold tracking-[-0.045em]">
            Page not found<span className="text-fg/45">.</span>
          </h1>
          <Link href="/" className={`${buttonClass} mt-10`}>Seven Hills<Dot /></Link>
        </div>
      </div>
    </main>
  );
}
