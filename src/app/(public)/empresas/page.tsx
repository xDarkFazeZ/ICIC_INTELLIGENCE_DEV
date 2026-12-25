import type { Metadata } from "next";
import Image from "next/image";
import Link from "next/link";
import { Button } from "@/components/ui/button";
export const metadata: Metadata = { title: "Capacitación para empresas" };
export default function CompaniesPage() {
  return (
    <>
      <header className="portal-intro">
        <h1>Capacitación para tu equipo</h1>
        <p>Elige según cuántas personas son y qué tan específico es el tema.</p>
      </header>
      <div className="company-options">
        <section className="company-option">
          <div className="company-option-image">
            <Image
              src="/portal/capacitacion.webp"
              alt="Asistentes a una conferencia profesional; imagen de referencia."
              fill
              loading="eager"
              sizes="(min-width: 1200px) 564px, (min-width: 640px) 50vw, 100vw"
            />
          </div>
          <h2>Lugares en cursos abiertos</h2>
          <p>
            Para algunas personas y un tema del catálogo. Cada participante
            registra su interés; el equipo revisa la disponibilidad y las
            condiciones antes de inscribirlo.
          </p>
          <Button asChild variant="outline">
            <Link href="/cursos">Ver cursos y charlas</Link>
          </Button>
        </section>
        <section className="company-option">
          <div className="company-option-image">
            <Image
              src="/portal/proyectos.webp"
              alt="Equipo revisando planos de un proyecto; imagen de referencia."
              fill
              loading="eager"
              sizes="(min-width: 1200px) 564px, (min-width: 640px) 50vw, 100vw"
            />
          </div>
          <h2>Un grupo solo para tu empresa</h2>
          <p>
            Para un equipo completo o un tema a la medida. Se revisa
            directamente con ICIC: elige la actividad más parecida y cuéntanos
            en los comentarios qué necesitan.
          </p>
          <Button asChild variant="outline">
            <Link href="/solicitudes">Pedir información</Link>
          </Button>
        </section>
      </div>
    </>
  );
}
