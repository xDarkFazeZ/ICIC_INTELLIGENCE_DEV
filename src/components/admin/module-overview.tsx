import Link from "next/link";
import {
  adminHref,
  getAdminModule,
  type AdminSlug,
} from "@/lib/admin/navigation";
import { PageHeading } from "@/components/ui/page-heading";
import { Button } from "@/components/ui/button";

export function ModuleOverview({ slug }: { slug: AdminSlug }) {
  const item = getAdminModule(slug)!;
  return (
    <>
      <PageHeading title={item.title} />
      <div className="empty-state py-0!">
        <h2>Este módulo está en preparación</h2>
        <p>Todavía no permite capturar ni consultar información. {item.scope}</p>
        <Button asChild variant="outline">
          <Link href={adminHref("dashboard")}>Volver al inicio</Link>
        </Button>
      </div>
    </>
  );
}
