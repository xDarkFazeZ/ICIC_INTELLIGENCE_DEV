import type { Metadata } from "next";
import { Suspense } from "react";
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
    <Suspense fallback={<EditionLoading />}>
      <EditionDetail params={params} searchParams={searchParams} />
    </Suspense>
  );
}
