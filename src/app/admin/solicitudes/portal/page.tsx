import { Suspense } from "react";
import { PageHeading } from "@/components/ui/page-heading";
import { Card } from "@/components/ui/card";
import { PortalReviewInbox } from "@/modules/portal/components/review-inbox";
export default function Page({
  searchParams,
}: PageProps<"/admin/solicitudes/portal">) {
  return (
    <>
      <PageHeading
        title="Solicitudes del portal por revisar"
        description="Verifica las coincidencias de contacto antes de asociar una solicitud a una persona existente."
      />
      <Suspense fallback={<Card role="status">Consultando solicitudes…</Card>}>
        <PortalReviewInbox searchParams={searchParams} />
      </Suspense>
    </>
  );
}
