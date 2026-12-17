import type { Metadata } from "next";
import { Suspense } from "react";
import { PageHeading } from "@/components/ui/page-heading";
import {
  NewEdition,
  EditionLoading,
} from "@/modules/editions/components/views";
export const metadata: Metadata = { title: "Nueva edición" };
export default function Page({
  searchParams,
}: PageProps<"/admin/ediciones/nueva">) {
  return (
    <>
      <PageHeading
        title="Nueva edición"
        description="Selecciona el curso existente y registra el grupo, mes y condiciones de esta ocasión."
      />
      <Suspense fallback={<EditionLoading />}>
        <NewEdition searchParams={searchParams} />
      </Suspense>
    </>
  );
}
