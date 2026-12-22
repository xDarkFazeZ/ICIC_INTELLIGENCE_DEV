import type { Metadata } from "next";
import { Suspense } from "react";
import { PageHeading } from "@/components/ui/page-heading";
import {
  NewEdition,
  EditionLoading,
} from "@/modules/editions/components/views";
export const metadata: Metadata = { title: "Programar edición" };
export default function Page({
  searchParams,
}: PageProps<"/admin/ediciones/nueva">) {
  return (
    <>
      <PageHeading
        title="Programar edición"
      />
      <Suspense fallback={<EditionLoading />}>
        <NewEdition searchParams={searchParams} />
      </Suspense>
    </>
  );
}
