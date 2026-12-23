import type { Metadata } from "next";
import { SignInForm } from "./sign-in-form";
import { CmsNotice } from "../../../site/components/cms-notice";

export const metadata: Metadata = { title: "Вход в CMS — Seven Hills", robots: { index: false, follow: false } };

export default function SignInPage() {
  return (
    <CmsNotice>
      <h1>Вход для<br /><em>редакторов.</em></h1>
      <p>Введите рабочую почту, личный пароль и одноразовый код. Если телефон недоступен, обратитесь к администратору.</p>
      <SignInForm />
    </CmsNotice>
  );
}
