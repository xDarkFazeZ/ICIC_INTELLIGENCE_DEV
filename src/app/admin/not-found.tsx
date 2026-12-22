import Link from "next/link";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";

export default function AdminNotFound() {
  return (
    <Card>
      <h1 className="text-2xl font-semibold tracking-tight">
        No encontramos esta página
      </h1>
      <p className="mt-1 text-sm text-muted-foreground">
        Puedes continuar desde el inicio o elegir un módulo en el menú.
      </p>
      <Button asChild variant="outline" className="mt-6">
        <Link href="/admin/dashboard">Ir al inicio</Link>
      </Button>
    </Card>
  );
}
