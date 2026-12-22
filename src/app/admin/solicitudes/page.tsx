import type { Metadata } from "next";
import { Suspense } from "react";
import Link from "next/link";
import { PageHeading } from "@/components/ui/page-heading";
import { Button } from "@/components/ui/button";
import {
  InterestListContent,
  InterestLoading,
} from "@/modules/interests/components/views";

export const metadata: Metadata = { title: "Interesados" };

export default function Page({
  searchParams,
}: PageProps<"/admin/solicitudes">) {
  return (
    <>
      <PageHeading
        title="Interesados"
        action={
          <>
            <Button asChild variant="outline">
              <Link href="/admin/solicitudes/portal">Revisar contactos del portal</Link>
            </Button>
            <Button asChild>
              <Link href="/admin/solicitudes/nueva">Registrar interés</Link>
            </Button>
          </>
        }
      />
      <Suspense fallback={<InterestLoading />}>
        <InterestListContent searchParams={searchParams} />
      </Suspense>
    </>
  );
}
