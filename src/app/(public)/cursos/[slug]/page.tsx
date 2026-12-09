import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import {
  CalendarDays,
  Clock3,
  MapPin,
  UsersRound,
  ArrowRight,
  ChevronRight,
} from "lucide-react";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { EnrollmentForm } from "@/modules/portal/components/enrollment-form";
import {
  publicCourses,
  findPublicCourse,
  findPublicEdition,
  formatEditionDates,
  formatMXN,
} from "@/modules/portal/data/demo";

export function generateStaticParams() {
  return publicCourses.map((course) => ({ slug: course.slug }));
}
export async function generateMetadata({
  params,
}: PageProps<"/cursos/[slug]">): Promise<Metadata> {
  const course = findPublicCourse((await params).slug);
  return { title: course?.title ?? "Curso no disponible" };
}
export default async function CourseDetailPage({
  params,
}: PageProps<"/cursos/[slug]">) {
  const course = findPublicCourse((await params).slug);
  if (!course) notFound();
  const edition = findPublicEdition(course.slug);
  return (
    <>
      <nav
        aria-label="Ruta de navegación"
        className="flex flex-wrap items-center gap-2 text-sm text-muted"
      >
        <Link href="/cursos" className="hover:text-primary">
          Capacitaciones
        </Link>
        <ChevronRight className="size-3.5" aria-hidden="true" />
        <span aria-current="page">{course.title}</span>
      </nav>
      <div className="grid items-start gap-7 lg:grid-cols-[1.1fr_1fr] lg:gap-10">
        <div className="space-y-6">
          <div>
            <Badge className={edition ? "bg-[#e7f4ed] text-success" : ""}>
              {edition ? "Inscripciones abiertas · Demo" : "Por programar"}
            </Badge>
            <h1 className="mt-4 text-3xl leading-tight font-semibold tracking-tight sm:text-[42px]">
              {course.title}
            </h1>
            <p className="mt-4 text-lg leading-8 text-muted">
              {course.summary}
            </p>
          </div>
          <Card aria-labelledby="informacion-title">
            <h2 id="informacion-title" className="text-xl font-semibold">
              Información del curso
            </h2>
            <p className="mt-3 text-sm text-muted">
              {course.category} · Nivel{" "}
              {course.level.toLocaleLowerCase("es-MX")}
            </p>
            {edition ? (
              <>
                <dl className="mt-5 space-y-4 text-sm">
                  <div className="flex gap-3">
                    <CalendarDays
                      className="mt-0.5 size-4 shrink-0 text-info"
                      aria-hidden="true"
                    />
                    <div>
                      <dt className="sr-only">Fechas de la edición</dt>
                      <dd>{formatEditionDates(edition)}</dd>
                      <dd className="mt-1 text-xs text-muted">
                        {edition.schedule} · Hora de Aguascalientes
                      </dd>
                    </div>
                  </div>
                  <div className="flex gap-3">
                    <Clock3
                      className="size-4 shrink-0 text-info"
                      aria-hidden="true"
                    />
                    <div>
                      <dt className="sr-only">Duración y modalidad</dt>
                      <dd>
                        {edition.hours} horas · {edition.modality}
                      </dd>
                    </div>
                  </div>
                  <div className="flex gap-3">
                    <MapPin
                      className="mt-0.5 size-4 shrink-0 text-info"
                      aria-hidden="true"
                    />
                    <div>
                      <dt className="sr-only">Ubicación</dt>
                      <dd>{edition.location}</dd>
                    </div>
                  </div>
                  <div className="flex gap-3">
                    <UsersRound
                      className="size-4 shrink-0 text-info"
                      aria-hidden="true"
                    />
                    <div>
                      <dt className="sr-only">Cupo de demostración</dt>
                      <dd>
                        {edition.capacity - edition.confirmed} lugares
                        disponibles de {edition.capacity}
                      </dd>
                    </div>
                  </div>
                </dl>
                <div className="mt-6 grid gap-3 border-t border-border pt-5 sm:grid-cols-2">
                  {edition.prices.map((price) => (
                    <div
                      key={price.label}
                      className="rounded-lg bg-background p-4"
                    >
                      <p className="text-xs text-muted">{price.label}</p>
                      <p className="mt-1 text-lg font-semibold">
                        {formatMXN(price.total)}
                      </p>
                    </div>
                  ))}
                </div>
                <p className="mt-3 text-xs leading-6 text-muted">
                  Precios y cupos ilustrativos. No constituyen una cotización ni
                  una reserva.
                </p>
              </>
            ) : (
              <p className="mt-4 text-sm leading-7 text-muted">
                Este curso forma parte del catálogo. Aún no hay una edición
                abierta; puedes registrar tu interés para una futura
                programación.
              </p>
            )}
            <div className="mt-6 border-t border-border pt-5">
              <h3 className="font-semibold">Temario</h3>
              <ol className="mt-4 space-y-4">
                {course.syllabus.map((topic, index) => (
                  <li key={topic} className="flex gap-3 text-sm leading-6">
                    <span className="font-mono text-xs text-info">
                      {String(index + 1).padStart(2, "0")}
                    </span>
                    {topic}
                  </li>
                ))}
              </ol>
            </div>
          </Card>
          <p className="text-xs leading-6 text-muted">
            La información corresponde al escenario de demostración de enero de
            2027.
          </p>
        </div>
        {edition ? (
          <EnrollmentForm key={edition.id} edition={edition} />
        ) : (
          <Card>
            <h2 className="text-2xl font-semibold">¿Te interesa este curso?</h2>
            <p className="mt-3 text-sm leading-7 text-muted">
              Cuéntanos el tema y horario que necesitas. El registro de interés
              no es una inscripción ni obliga a pagar.
            </p>
            <Button asChild className="mt-6">
              <Link href="/solicitudes">
                Solicitar capacitación
                <ArrowRight aria-hidden="true" />
              </Link>
            </Button>
          </Card>
        )}
      </div>
    </>
  );
}
