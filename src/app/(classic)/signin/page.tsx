import type { Metadata } from "next";
import { SignInForm } from "./sign-in-form";
import { CmsNotice } from "../../../site/components/cms-notice";

export const metadata: Metadata = { title: "Вход в CMS — Seven Hills", robots: { index: false, follow: false } };

export default function SignInPage() {
  return (
    <CmsNotice>
      <h1>Вход для<br /><em>редакторов.</em></h1>
      <p>Доступ к управлению сайтом открыт только адресам из списка редакторов.</p>
      <SignInForm />
    </CmsNotice>
  );
}
