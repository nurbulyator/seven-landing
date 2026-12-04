import Image from "next/image";
import Link from "next/link";
import { CmsThemeScope } from "../../app/(classic)/admin/cms-theme";
import { visuals } from "../site-content";
import { BackgroundAtmosphere } from "./cinematic";
import { BrandMark, ThemeToggle } from "./theme";
import { withBasePath } from "../site-origin";

/**
 * Full-screen frame for the CMS sign-in and access notices.
 *
 * It borrows the home hero's composition — office photograph behind a left
 * scrim, cyan kicker, two-tone headline — so editors land on the same brand
 * they are about to edit rather than on a bare dark page.
 *
 * These screens belong to the CMS, so they wear its theme, not the site's.
 */
export function CmsNotice({ children }: { children: React.ReactNode }) {
  return (
    <main className="cms-notice">
      <CmsThemeScope />
      <div className="cms-notice__plate" aria-hidden="true">
        <Image src={withBasePath(visuals.hero.src)} alt="" fill preload sizes="(max-width: 800px) 100vw, 60vw" style={{ objectPosition: visuals.hero.position }} />
      </div>
      <div className="cms-notice__scrim" aria-hidden="true" />
      <BackgroundAtmosphere variant="hero" />
      <header className="cms-notice__bar">
        <Link href="/" className="brand" aria-label="Seven Hills — на сайт"><BrandMark /></Link>
        <ThemeToggle cms />
      </header>
      <div className="cms-notice__copy">
        <p className="eyebrow cms-notice__kicker"><span>Seven Hills CMS</span><span>Только для редакторов</span></p>
        {children}
      </div>
      <div className="cms-notice__caption"><span className="live-dot" />Защищённый доступ</div>
    </main>
  );
}
