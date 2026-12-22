import type { Metadata } from "next";
import { Suspense } from "react";
import Link from "next/link";
import { ArrowLeft } from "lucide-react";
import {
  InterestDetailContent,
  InterestLoading,
} from "@/modules/interests/components/views";
export const metadata: Metadata = { title: "Detalle de interés" };
export default function Page({
  params,
  searchParams,
}: PageProps<"/admin/solicitudes/[id]">) {
  return (
    <>
      <Link href="/admin/solicitudes" className="back-link">
        <ArrowLeft aria-hidden="true" />
        Interesados
      </Link>
      <Suspense fallback={<InterestLoading />}>
        <InterestDetailContent params={params} searchParams={searchParams} />
      </Suspense>
    </>
  );
}
