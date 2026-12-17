import type { Metadata } from "next";
import { Suspense } from "react";
import Link from "next/link";
import { Button } from "@/components/ui/button";
import { PageHeading } from "@/components/ui/page-heading";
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
      <PageHeading
        title="Detalle de interés"
        description="Consulta a la persona, el tema solicitado y su historial."
        action={
          <Button asChild variant="outline">
            <Link href="/admin/solicitudes">Volver a solicitudes</Link>
          </Button>
        }
      />
      <Suspense fallback={<InterestLoading />}>
        <InterestDetailContent params={params} searchParams={searchParams} />
      </Suspense>
    </>
  );
}
