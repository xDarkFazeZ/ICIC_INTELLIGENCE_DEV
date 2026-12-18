import Link from "next/link";
import Image from "next/image";
import { ArrowUpRight } from "lucide-react";
import { Button } from "@/components/ui/button";
export default function Page() {
  return (
    <section className="portal-transaction">
      <div className="portal-transaction-intro">
        <p className="store-eyebrow">Seguimiento de tu solicitud</p>
        <h1>Seguimos en contacto.</h1>
        <p>
          El equipo dará seguimiento mediante el contacto que registraste. Por
          ahora, el portal permite solicitar información; las inscripciones se
          revisan con administración.
        </p>
        <p>Registrar interés no confirma un lugar ni genera un cobro.</p>
        <Button asChild variant="outline" className="mt-6">
          <Link href="/cursos">
            Explorar capacitaciones
            <ArrowUpRight aria-hidden="true" />
          </Link>
        </Button>
      </div>
      <div className="course-detail-image">
        <Image
          src="/portal/planos.webp"
          alt="Planos de arquitectura; imagen de referencia."
          fill
          loading="eager"
          sizes="(min-width: 1024px) 50vw, 100vw"
        />
      </div>
    </section>
  );
}
