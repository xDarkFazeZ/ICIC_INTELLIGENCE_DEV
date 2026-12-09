import type { Metadata } from "next";
import Link from "next/link";
import { ArrowRight, Building2, UsersRound, ClipboardList } from "lucide-react";
import { PageHeading } from "@/components/ui/page-heading";
import { Card } from "@/components/ui/card";
import { Button } from "@/components/ui/button";

export const metadata: Metadata = { title: "Capacitación para empresas" };
export default function CompaniesPage() {
  return (
    <>
      <PageHeading
        title="Impulsa el talento de tu equipo"
        description="Capacitación para empresas afiliadas y no afiliadas de Aguascalientes."
      />
      <div className="grid gap-6 md:grid-cols-2">
        <Card className="flex flex-col">
          <UsersRound className="size-8 text-info" aria-hidden="true" />
          <h2 className="mt-5 text-2xl font-semibold">
            Lugares en cursos abiertos
          </h2>
          <p className="mt-4 flex-1 text-sm leading-7 text-muted">
            Encuentra una edición disponible para integrantes de tu equipo. Cada
            participante tendrá su propia inscripción y el pago podrá agruparse
            en una orden.
          </p>
          <Button asChild variant="outline" className="mt-6 self-start">
            <Link href="/cursos">
              Explorar capacitaciones
              <ArrowRight aria-hidden="true" />
            </Link>
          </Button>
        </Card>
        <Card className="flex flex-col">
          <Building2 className="size-8 text-primary" aria-hidden="true" />
          <h2 className="mt-5 text-2xl font-semibold">
            Un curso para tu empresa
          </h2>
          <p className="mt-4 flex-1 text-sm leading-7 text-muted">
            Solicita capacitación cerrada con el tema, nivel, participantes,
            duración e instalaciones que necesitas. La solicitud se revisará
            antes de programar una edición.
          </p>
          <Button asChild className="mt-6 self-start">
            <Link href="/solicitudes">
              Solicitar capacitación
              <ArrowRight aria-hidden="true" />
            </Link>
          </Button>
        </Card>
      </div>
      <Card>
        <div className="flex items-center gap-3">
          <ClipboardList className="size-5 text-info" aria-hidden="true" />
          <h2 className="text-xl font-semibold">Cuéntanos lo que necesitas</h2>
        </div>
        <p className="mt-4 max-w-3xl text-sm leading-7 text-muted">
          En el formulario selecciona tu tipo de empresa y si solicitas lugares
          en un curso abierto o una capacitación cerrada. En este prototipo
          puedes probar la captura con datos ficticios; no se generan
          cotizaciones ni se envían solicitudes reales.
        </p>
      </Card>
    </>
  );
}
