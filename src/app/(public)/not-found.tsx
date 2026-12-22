import Link from "next/link";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";

export default function PublicNotFound() {
  return (
    <Card className="my-8 py-16 text-center">
      <p className="text-sm text-primary">Contenido no disponible</p>
      <h1 className="mt-3 text-2xl font-semibold">
        No encontramos esta capacitación
      </h1>
      <p className="mt-3 text-sm text-muted-foreground">
        Puedes explorar el catálogo o solicitar el tema que te interesa.
      </p>
      <Button asChild className="mt-6">
        <Link href="/cursos">Volver al catálogo</Link>
      </Button>
    </Card>
  );
}
