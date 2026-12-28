import type { Metadata } from "next";
import Link from "next/link";
import { Button } from "@/components/ui/button";
export const metadata: Metadata = { title: "Seguimiento de tu solicitud" };
export default function Page() {
  return (
    <section className="portal-follow">
      <header className="portal-intro">
        <h1>Qué sigue después de registrarte</h1>
        <p>El equipo de ICIC te contacta por el correo o teléfono que dejaste. Si te inscribiste, abre el enlace que guardaste para pagar o subir tu comprobante.</p>
      </header>
      <ol className="portal-steps">
        <li>
          <h2>Revisamos tu solicitud</h2>
          <p>Pedir información no reserva un lugar. En las actividades sin costo quedas inscrito al enviar tus datos.</p>
        </li>
        <li>
          <h2>Te contactamos</h2>
          <p>Resolvemos tus dudas y vemos contigo las fechas y la tarifa que te corresponde.</p>
        </li>
        <li>
          <h2>Confirmamos tu inscripción</h2>
          <p>Validamos tu pago y te avisamos cuando tu lugar esté confirmado.</p>
        </li>
      </ol>
      <Button asChild variant="outline">
        <Link href="/cursos">Ver cursos y charlas</Link>
      </Button>
    </section>
  );
}
