import type { Metadata } from "next";
import { Suspense } from "react";
import Link from "next/link";
import { Plus } from "lucide-react";
import { PageHeading } from "@/components/ui/page-heading";
import { Button } from "@/components/ui/button";
import {
  InterestListContent,
  InterestLoading,
} from "@/modules/interests/components/views";

export const metadata: Metadata = { title: "Solicitudes" };

export default function Page({
  searchParams,
}: PageProps<"/admin/solicitudes">) {
  return (
    <>
      <PageHeading
        title="Solicitudes de interés"
        description="Registra personas interesadas, incluso cuando el curso todavía no existe."
        action={
          <div className="flex flex-wrap gap-2">
          <Button asChild variant="outline">
            <Link href="/admin/solicitudes/nueva">
              <Plus aria-hidden="true" />
              Registrar interés
            </Link>
          </Button>
          <Button asChild><Link href="/admin/inscripciones/nueva"><Plus aria-hidden="true" />Nueva preinscripción</Link></Button>
          </div>
        }
      />
      <Link
        href="/admin/solicitudes/portal"
        className="text-sm text-primary underline"
      >
        Revisar coincidencias de contacto del portal
      </Link>
      <Suspense fallback={<InterestLoading />}>
        <InterestListContent searchParams={searchParams} />
      </Suspense>
    </>
  );
}
