import type { Metadata } from "next";
import Link from "next/link";
import { Mail, ArrowRight } from "lucide-react";
import { Card } from "@/components/ui/card";
import { Button } from "@/components/ui/button";

export const metadata: Metadata = { title: "Mi inscripción" };
export default function EnrollmentEntryPage() {
  return (
    <div className="mx-auto max-w-2xl py-6 sm:py-10">
      <Card className="text-center sm:p-10">
        <div className="mx-auto mb-6 w-fit rounded-xl bg-background p-4">
          <Mail className="size-8 text-info" aria-hidden="true" />
        </div>
        <h1 className="text-3xl font-semibold tracking-tight">
          Mi inscripción
        </h1>
        <p className="mt-4 text-sm leading-7 text-muted">
          En la versión conectada podrás consultar tu inscripción desde el
          enlace individual que recibirás por correo. No necesitarás crear una
          cuenta.
        </p>
        <p className="mt-4 text-sm leading-7 text-muted">
          Por ahora puedes explorar un expediente de demostración. El folio por
          sí solo no permite consultar una inscripción.
        </p>
        <Button asChild className="mt-7">
          <Link href="/mi-inscripcion/demo">
            Ver inscripción de ejemplo
            <ArrowRight aria-hidden="true" />
          </Link>
        </Button>
        <Link
          href="/cursos"
          className="mt-5 block text-sm text-info hover:underline"
        >
          Volver al catálogo
        </Link>
      </Card>
    </div>
  );
}
