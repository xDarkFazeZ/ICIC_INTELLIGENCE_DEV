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
        title="Contactos del portal por revisar"
      />
      <Suspense fallback={<Card role="status">Consultando solicitudes…</Card>}>
        <PortalReviewInbox searchParams={searchParams} />
      </Suspense>
    </>
  );
}
