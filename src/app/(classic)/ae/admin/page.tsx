import { SectionAdminPage } from "../../../../site/sections/admin-page";

export const dynamic = "force-dynamic";
export const metadata = { title: "Редактор 7Hills Trading", robots: { index: false, follow: false } };

export default function AeAdmin() {
  return <SectionAdminPage section="ae" />;
}
