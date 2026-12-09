import type { Metadata } from "next";
import Link from "next/link";
import { ArrowRight, CalendarDays, Clock3 } from "lucide-react";
import { PageHeading } from "@/components/ui/page-heading";
import { Card } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import {
  publicEditions,
  findPublicCourse,
  formatEditionDates,
} from "@/modules/portal/data/demo";

export const metadata: Metadata = { title: "Calendario de capacitaciones" };
export default function CalendarPage() {
  const editions = publicEditions.filter(
    (edition) =>
      edition.status === "publicada" && edition.visibility === "publica",
  );
  return (
    <>
      <PageHeading
        title="Planea tu próxima capacitación"
        description="Calendario de enero de 2027 · Ediciones de demostración"
      />
      <div className="space-y-4">
        {editions.map((edition) => {
          const course = findPublicCourse(edition.courseSlug)!;
          return (
            <Card
              key={edition.id}
              className="flex flex-col gap-5 sm:flex-row sm:items-center"
            >
              <div className="flex size-14 shrink-0 items-center justify-center rounded-xl bg-background text-info">
                <CalendarDays className="size-6" aria-hidden="true" />
              </div>
              <div className="flex-1">
                <p className="text-xs font-medium text-primary">
                  {formatEditionDates(edition)}
                </p>
                <h2 className="mt-2 text-xl font-semibold">{course.title}</h2>
                <p className="mt-2 flex flex-wrap items-center gap-2 text-sm text-muted">
                  <Clock3 className="size-3.5" aria-hidden="true" />
                  {edition.schedule} · {edition.hours} horas ·{" "}
                  {edition.modality}
                </p>
              </div>
              <Button asChild variant="outline">
                <Link
                  href={"/cursos/" + course.slug}
                  aria-label={"Consultar edición de " + course.title}
                >
                  Ver edición
                  <ArrowRight aria-hidden="true" />
                </Link>
              </Button>
            </Card>
          );
        })}
      </div>
      <p className="text-xs leading-6 text-muted">
        Horarios de Aguascalientes (America/Mexico_City). Estas fechas no
        corresponden a una oferta real publicada.
      </p>
    </>
  );
}
