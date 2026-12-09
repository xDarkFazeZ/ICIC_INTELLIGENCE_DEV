import Link from "next/link";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";

export default function AdminNotFound() {
  return (
    <Card className="py-16 text-center">
      <p className="text-sm font-medium text-primary">404</p>
      <h1 className="mt-3 text-2xl font-semibold">
        No encontramos esta página
      </h1>
      <p className="mt-3 text-sm text-muted">
        Puedes continuar desde el dashboard o elegir un módulo en el menú.
      </p>
      <Button asChild className="mt-6">
        <Link href="/admin/dashboard">Ir al dashboard</Link>
      </Button>
    </Card>
  );
}
