import { SectionAdminPage } from "../../../../site/sections/admin-page";

export const dynamic = "force-dynamic";
export const metadata = { title: "Редактор 7Hills Prague", robots: { index: false, follow: false } };

export default function CzAdmin() {
  return <SectionAdminPage section="cz" />;
}
