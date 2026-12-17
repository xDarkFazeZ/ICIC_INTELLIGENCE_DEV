"use client";

import Link from "next/link";
import { AlertCircle, RotateCcw } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";

export function CourseProblem({ message }: { message: string }) {
  return (
    <Card role="alert" className="space-y-4">
      <AlertCircle className="size-7 text-primary" aria-hidden="true" />
      <h2 className="text-xl font-semibold">No pudimos abrir los cursos</h2>
      <p className="max-w-2xl text-sm leading-7 text-muted">{message}</p>
      <div className="flex flex-wrap gap-3">
        <Button
          type="button"
          variant="outline"
          onClick={() => window.location.reload()}
        >
          <RotateCcw aria-hidden="true" />
          Reintentar
        </Button>
        <Button asChild variant="ghost">
          <Link href="/admin/dashboard">Volver al dashboard</Link>
        </Button>
      </div>
    </Card>
  );
}
