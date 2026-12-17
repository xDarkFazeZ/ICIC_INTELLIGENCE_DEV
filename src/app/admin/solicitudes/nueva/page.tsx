import type { Metadata } from "next";
import { Suspense } from "react";
import { PageHeading } from "@/components/ui/page-heading";
import {
  NewInterestContent,
  InterestLoading,
} from "@/modules/interests/components/views";
export const metadata: Metadata = { title: "Registrar interés" };
export default function Page({
  searchParams,
}: PageProps<"/admin/solicitudes/nueva">) {
  return (
    <>
      <PageHeading
        title="Registrar interés"
        description="Primero registra la consulta. El curso puede incorporarse al catálogo después de revisar el tema."
      />
      <Suspense fallback={<InterestLoading />}>
        <NewInterestContent searchParams={searchParams} />
      </Suspense>
    </>
  );
}
