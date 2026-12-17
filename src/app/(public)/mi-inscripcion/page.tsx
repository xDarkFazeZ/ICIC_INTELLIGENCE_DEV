import Link from "next/link";
import { Card } from "@/components/ui/card";
export default function Page() {
  return (
    <Card className="space-y-4">
      <h1 className="text-2xl font-semibold">Seguimiento de tu solicitud</h1>
      <p className="text-sm leading-7 text-muted">
        El equipo dará seguimiento mediante el contacto que registraste. Por
        ahora, el portal permite solicitar información; las inscripciones se
        revisan con administración.
      </p>
      <Link href="/cursos" className="text-sm text-primary underline">
        Ver capacitaciones y registrar interés
      </Link>
    </Card>
  );
}
