import type { Metadata } from "next";
import { Suspense } from "react";
import { PageHeading } from "@/components/ui/page-heading";
import {
  EditionDetail,
  EditionLoading,
} from "@/modules/editions/components/views";
export const metadata: Metadata = { title: "Detalle de edición" };
export default function Page({
  params,
  searchParams,
}: PageProps<"/admin/ediciones/[id]">) {
  return (
    <>
      <PageHeading
        title="Detalle de edición"
        description="Consulta el historial y los registros de su periodo sin duplicar el curso."
      />
      <Suspense fallback={<EditionLoading />}>
        <EditionDetail params={params} searchParams={searchParams} />
      </Suspense>
    </>
  );
}
