import type { Metadata } from "next";
import Image from "next/image";
import Link from "next/link";
import { ArrowUpRight } from "lucide-react";
import { Button } from "@/components/ui/button";
export const metadata: Metadata = { title: "Capacitación para empresas" };
export default function CompaniesPage() {
  return (
    <>
      <header className="company-intro">
        <p className="store-eyebrow">ICIC · Empresas</p>
        <h1>El conocimiento también se construye en equipo.</h1>
        <p>
          Explora las alternativas de capacitación para integrantes de tu
          empresa. Cada modalidad tiene condiciones que el equipo de ICIC
          revisará contigo.
        </p>
      </header>
      <div className="company-options">
        <section className="company-option">
          <div className="company-option-image">
            <Image
              src="/portal/capacitacion.webp"
              alt="Asistentes a una conferencia profesional; imagen de referencia."
              fill
              loading="eager"
              sizes="(min-width: 768px) 50vw, 100vw"
            />
          </div>
          <h2>Lugares en cursos abiertos</h2>
          <p>
            Consulta las actividades planeadas para integrantes de tu equipo.
            Cada participante puede registrar su interés; la disponibilidad y
            las condiciones se revisan antes de una inscripción.
          </p>
          <Button asChild variant="outline">
            <Link href="/cursos">
              Explorar capacitaciones
              <ArrowUpRight aria-hidden="true" />
            </Link>
          </Button>
        </section>
        <section className="company-option">
          <div className="company-option-image">
            <Image
              src="/portal/proyectos.webp"
              alt="Equipo revisando planos de un proyecto; imagen de referencia."
              fill
              loading="eager"
              sizes="(min-width: 768px) 50vw, 100vw"
            />
          </div>
          <h2>Capacitación para tu empresa</h2>
          <p>
            Un curso cerrado requiere revisión específica con el equipo de ICIC.
            La captura empresarial completa aún está en preparación; puedes
            consultar la oferta y comentar tus necesidades en una solicitud
            individual de interés.
          </p>
          <Button asChild variant="outline">
            <Link href="/solicitudes">
              Consultar actividades y solicitar información
              <ArrowUpRight aria-hidden="true" />
            </Link>
          </Button>
        </section>
      </div>
    </>
  );
}
