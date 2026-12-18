import {
  TableHeader,
  TableBody,
  TableRow,
  TableHead,
  TableCell,
} from "@/components/ui/table";
import { DataTable } from "@/components/ui/data-table";
import { StatusBadge } from "@/components/ui/status-badge";
import Link from "next/link";
import { Trash2 } from "lucide-react";
import { notFound, unstable_rethrow } from "next/navigation";
import { randomUUID } from "node:crypto";
import { z } from "zod";
import { Card } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Input, Select } from "@/components/ui/input";
import { isMonth, periodLabel } from "@/lib/period";
import { PrototypeAccessError } from "@/lib/prototype/data-policy";
import { interestListHref } from "@/modules/interests/list-query";
import { getInterestRepository } from "@/modules/interests/server/context";
import { getEditionRepository } from "../server/context";
import { EditionError } from "../service";
import { editionStatuses } from "../types";
import { EditionForm } from "./edition-form";
import { ProgramSummary } from "./program-summary";
const displayDate = (value: string | null) =>
  value
    ? new Intl.DateTimeFormat("es-MX", {
        dateStyle: "medium",
        timeZone: "UTC",
      }).format(new Date(value + "T12:00:00Z"))
    : "Por definir";
type Search = Record<string, string | string[] | undefined>;
const value = (v: string | string[] | undefined) =>
  typeof v === "string" ? v : "";
export function EditionLoading() {
  return <Card role="status">Consultando ediciones…</Card>;
}
function Problem({ error }: { error: unknown }) {
  unstable_rethrow(error);
  return (
    <Card role="alert" className="space-y-4">
      <h2 className="text-lg font-semibold">No pudimos abrir las ediciones</h2>
      <p className="text-sm leading-6 text-muted">
        {error instanceof EditionError || error instanceof PrototypeAccessError
          ? error.message
          : "No se pudo consultar la información. Vuelve a intentarlo."}
      </p>
      <Button asChild variant="outline">
        <Link href="/admin/ediciones">Volver a ediciones</Link>
      </Button>
    </Card>
  );
}
export async function EditionList({
  searchParams,
}: {
  searchParams: Promise<Search>;
}) {
  const params = await searchParams;
  const courseId = value(params.curso_id),
    period = value(params.periodo),
    status = value(params.estado);
  const page = Math.min(
    100000,
    Math.max(1, Math.floor(Number(value(params.pagina)) || 1)),
  );
  let data;
  try {
    if (
      (courseId && !z.uuid().safeParse(courseId).success) ||
      (period && !isMonth(period)) ||
      (status && !editionStatuses[status])
    )
      throw new EditionError("Revisa los filtros de curso, periodo y estado.");
    const repo = await getEditionRepository();
    const [result, courses, plan] = await Promise.all([
      repo.list({ page, courseId, period, status }),
      repo.courseOptions("", courseId),
      period ? repo.planningSummary(period) : Promise.resolve(null),
    ]);
    data = { result, courses, plan };
  } catch (error) {
    return <Problem error={error} />;
  }
  const { result, courses, plan } = data;
  const notice = value(params.resultado);
  const href = (p: number) =>
    "/admin/ediciones?" +
    new URLSearchParams({
      curso_id: courseId,
      periodo: period,
      estado: status,
      pagina: String(p),
    });
  return (
    <>
      {notice === "eliminada" && (
        <p role="status" className="notice notice-success">
          Edición eliminada correctamente.
        </p>
      )}
      {plan && (
        <div className="collection-plan-summary">
          <strong>Plan de {periodLabel(plan.month)}</strong>
          <span>
            {plan.programmed} / {plan.institutional_target + plan.demand_target}{" "}
            ediciones
          </span>
          <span>
            {plan.institutional_target} institucionales · {plan.demand_target}{" "}
            por demanda
          </span>
        </div>
      )}
      <section className="collection-surface" aria-label="Ediciones de cursos">
        <div className="collection-toolbar">
          <form
            key={JSON.stringify([courseId, period, status])}
            method="get"
            aria-label="Filtrar ediciones"
          >
            <div className="space-y-2">
              <label htmlFor="editions-course">Curso</label>
              <Select
                id="editions-course"
                name="curso_id"
                defaultValue={courseId}
              >
                <option value="">Todos los cursos</option>
                {courses.map((c) => (
                  <option key={c.id} value={c.id}>
                    {c.title}
                    {c.active ? "" : " (inactivo)"}
                  </option>
                ))}
              </Select>
            </div>
            <div className="space-y-2">
              <label htmlFor="editions-period">Periodo</label>
              <Input
                id="editions-period"
                type="month"
                name="periodo"
                defaultValue={period}
                min="2000-01"
                max="2099-12"
              />
            </div>
            <div className="space-y-2">
              <label htmlFor="editions-status">Estado</label>
              <Select id="editions-status" name="estado" defaultValue={status}>
                <option value="">Todos</option>
                {Object.entries(editionStatuses).map(([key, label]) => (
                  <option key={key} value={key}>
                    {label}
                  </option>
                ))}
              </Select>
            </div>
            <Button variant="outline" type="submit">
              Filtrar
            </Button>
          </form>
          {(courseId || period || status) && (
            <div className="filter-chips">
              <Link className="filter-chip" href="/admin/ediciones">
                Quitar filtros ×
              </Link>
            </div>
          )}
        </div>
        <div className="collection-caption">
          <h2>
            Ediciones{" "}
            <span className="ml-1 font-normal text-muted">{result.total}</span>
          </h2>
          <span>Grupos y condiciones por periodo</span>
        </div>
        {result.items.length ? (
          <DataTable
            label="Ediciones de cursos"
            className="editions-catalog-table"
          >
            <TableHeader>
              <TableRow>
                <TableHead>Curso y edición</TableHead>
                <TableHead>Periodo y fechas</TableHead>
                <TableHead>
                  Estado de
                  <br />
                  edición
                </TableHead>
                <TableHead className="numeric">Intereses</TableHead>
                <TableHead className="numeric">Preinscritos</TableHead>
                <TableHead className="numeric">Confirmados</TableHead>
                <TableHead className="numeric">Acciones</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {result.items.map((e) => (
                <TableRow key={e.id}>
                  <TableCell>
                    <Link
                      className="row-title"
                      href={"/admin/ediciones/" + e.id}
                    >
                      {e.course_title}
                    </Link>
                    <span className="row-meta">
                      Catálogo:{" "}
                      {e.course_active === null
                        ? "No disponible"
                        : e.course_active
                          ? "Activo"
                          : "Inactivo"}{" "}
                      · {e.label ?? "Edición sin nombre"} · Cupo{" "}
                      {e.capacity ?? "por confirmar"} · Mínimo{" "}
                      {e.min_participants}
                    </span>
                  </TableCell>
                  <TableCell>
                    <span className="whitespace-nowrap">
                      {periodLabel(e.period_month)}
                    </span>
                    <span className="row-meta whitespace-nowrap">
                      {displayDate(e.start_date)}
                      <br />
                      {displayDate(e.end_date)}
                    </span>
                  </TableCell>
                  <TableCell>
                    <StatusBadge status={e.status} />
                  </TableCell>
                  <TableCell className="numeric">
                    {e.linked_interests}
                  </TableCell>
                  <TableCell className="numeric">{e.preinscribed}</TableCell>
                  <TableCell className="numeric">{e.confirmed}</TableCell>
                  <TableCell>
                    <div className="row-actions">
                      <Button asChild variant="ghost" size="sm">
                        <Link
                          href={interestListHref({
                            courseId: e.course_id,
                            period: e.period_month
                              ? e.period_month.slice(0, 7)
                              : "sin-periodo",
                            openOnly: true,
                          })}
                        >
                          Demanda
                        </Link>
                      </Button>
                      <Button asChild variant="outline" size="sm">
                        <Link
                          href={"/admin/ediciones/" + e.id}
                          aria-label={"Abrir edición de " + e.course_title}
                        >
                          Abrir
                        </Link>
                      </Button>
                      {e.status === "borrador" && (
                        <Button asChild variant="ghost" size="icon">
                          <Link
                            href={"/admin/ediciones/" + e.id + "/eliminar"}
                            aria-label={
                              "Revisar eliminación de " +
                              e.course_title +
                              ", " +
                              (e.label ?? "edición sin nombre")
                            }
                            title="Revisar eliminación"
                          >
                            <Trash2 aria-hidden="true" />
                          </Link>
                        </Button>
                      )}
                    </div>
                  </TableCell>
                </TableRow>
              ))}
            </TableBody>
          </DataTable>
        ) : (
          <div className="empty-state">
            <h3>No hay ediciones con estos filtros</h3>
            <p>
              Consulta otro periodo o prepara una edición de un curso del
              catálogo.
            </p>
            <Button asChild variant="outline">
              <Link href="/admin/ediciones/nueva">Nueva edición</Link>
            </Button>
          </div>
        )}
        <nav
          className="collection-pagination"
          aria-label="Páginas de ediciones"
        >
          <span>
            Página {page} de {Math.max(1, Math.ceil(result.total / 10))} ·{" "}
            {result.total} ediciones
          </span>
          <div className="flex gap-2">
            {page > 1 && (
              <Button asChild variant="outline" size="sm">
                <Link href={href(page - 1)}>Anterior</Link>
              </Button>
            )}
            {page * 10 < result.total && (
              <Button asChild variant="outline" size="sm">
                <Link href={href(page + 1)}>Siguiente</Link>
              </Button>
            )}
          </div>
        </nav>
      </section>
    </>
  );
}
export async function NewEdition({
  searchParams,
}: {
  searchParams: Promise<Search>;
}) {
  const params = await searchParams;
  const courseId = value(params.curso_id);
  const period = value(params.periodo);
  let courses;
  try {
    if (
      (courseId && !z.uuid().safeParse(courseId).success) ||
      (period && !isMonth(period))
    )
      throw new EditionError("El curso o el periodo no es válido.");
    courses = await (
      await getEditionRepository()
    ).courseOptions(value(params.q).slice(0, 80), courseId);
  } catch (error) {
    return <Problem error={error} />;
  }
  return (
    <>
      <Card>
        <form
          method="get"
          aria-label="Buscar curso para la edición"
          className="flex flex-wrap items-end gap-3"
        >
          <div className="min-w-0 flex-1 space-y-2">
            <label htmlFor="new-edition-search" className="text-sm font-medium">
              Buscar curso del catálogo
            </label>
            <Input
              id="new-edition-search"
              name="q"
              defaultValue={value(params.q)}
              maxLength={80}
            />
          </div>
          <Button variant="outline" type="submit">
            Buscar curso
          </Button>
          <p className="w-full text-xs text-muted">
            Hasta 25 coincidencias. Busca antes de iniciar la captura; se
            reutiliza el curso, sin duplicarlo.
          </p>
        </form>
      </Card>
      <EditionForm
        key={courseId + period}
        id={randomUUID()}
        courses={courses}
        courseId={courseId}
        period={period}
      />
    </>
  );
}
export async function EditionDetail({
  params,
  searchParams,
}: {
  params: Promise<{ id: string }>;
  searchParams: Promise<Search>;
}) {
  const [{ id }, query] = await Promise.all([params, searchParams]);
  if (!z.uuid().safeParse(id).success) notFound();
  let data;
  try {
    const repo = await getEditionRepository();
    const edition = await repo.detail(id);
    if (!edition) notFound();
    const [courses, demand] = await Promise.all([
      repo.courseOptions("", edition.course_id),
      (await getInterestRepository()).courseCounts(
        [edition.course_id],
        edition.period_month?.slice(0, 7) ?? "sin-periodo",
      ),
    ]);
    data = { edition, courses, demand: demand[0] };
  } catch (error) {
    return <Problem error={error} />;
  }
  const { edition, courses, demand } = data;
  const period = edition.period_month?.slice(0, 7) ?? "sin-periodo";
  return (
    <>
      {value(query.resultado) === "guardado" && (
        <p
          role="status"
          className="rounded-lg bg-[#e7f4ed] p-4 text-sm text-success"
        >
          Edición guardada en Supabase DEV.
        </p>
      )}
      <Card className="space-y-4">
        <div className="flex flex-wrap justify-between gap-3">
          <h2 className="text-xl font-semibold">
            {edition.course_title} · {edition.label ?? "Edición sin nombre"}
          </h2>
          <Badge>
            Edición: {editionStatuses[edition.status] ?? edition.status}
          </Badge>
        </div>
        <p className="text-sm text-muted">
          {periodLabel(edition.period_month)} ·{" "}
          {edition.origin === "institucional"
            ? "Iniciativa institucional / gerencia"
            : "Por demanda"}
        </p>
        <p className="text-sm text-muted">
          Curso en catálogo:{" "}
          <strong>
            {edition.course_active === null
              ? "No disponible"
              : edition.course_active
                ? "Activo"
                : "Inactivo"}
          </strong>
          .{" "}
          <Link
            className="underline"
            href={"/admin/cursos/" + edition.course_id + "/editar"}
          >
            Editar estado del catálogo
          </Link>
        </p>
        <div className="grid gap-3 sm:grid-cols-3">
          <p className="rounded-lg bg-background p-4 text-sm">
            <strong>{edition.linked_interests}</strong> solicitudes vinculadas a
            esta edición
          </p>
          <p className="rounded-lg bg-background p-4 text-sm">
            <strong>{edition.preinscribed}</strong> preinscritos de esta edición
          </p>
          <p className="rounded-lg bg-background p-4 text-sm">
            <strong>{edition.confirmed}</strong> confirmados de esta edición
          </p>
        </div>
        <p className="text-sm leading-6">
          Demanda del curso en {periodLabel(edition.period_month)}:{" "}
          {demand?.people_count ?? 0} interesados pendientes,{" "}
          {demand?.preinscribed_count ?? 0} preinscritos y{" "}
          {demand?.confirmed_count ?? 0} confirmados. La asignación de una
          solicitud no reserva un lugar ni confirma una inscripción.
        </p>
        <div className="flex flex-wrap gap-3">
          {edition.status === "borrador" && (
            <Button asChild variant="outline">
              <Link href={"/admin/ediciones/" + edition.id + "/eliminar"}>
                <Trash2 aria-hidden="true" />
                Revisar eliminación
              </Link>
            </Button>
          )}
          <Button asChild variant="outline">
            <Link
              href={interestListHref({
                courseId: edition.course_id,
                period,
                openOnly: true,
              })}
            >
              Ver interesados del periodo
            </Link>
          </Button>
          <Button asChild variant="outline">
            <Link href={interestListHref({ editionId: id })}>
              Ver solicitudes vinculadas
            </Link>
          </Button>
          <Button asChild variant="outline">
            <Link
              href={
                "/admin/solicitudes/nueva?" +
                new URLSearchParams({
                  curso_id: edition.course_id,
                  periodo: period === "sin-periodo" ? "" : period,
                })
              }
            >
              Registrar interés en este periodo
            </Link>
          </Button>
          <Button asChild variant="outline">
            <Link href={"/admin/ediciones/nueva?curso_id=" + edition.course_id}>
              Crear otra edición del mismo curso
            </Link>
          </Button>
        </div>
      </Card>
      <ProgramSummary edition={edition} />
      {["borrador", "finalizada", "cancelada"].includes(edition.status) ? (
        <EditionForm id={id} courses={courses} edition={edition} />
      ) : (
        <Card>
          <p className="text-sm leading-6">
            Esta edición utiliza el flujo de aprobación/publicación. Su consulta
            está disponible y sus datos se conservan.
          </p>
        </Card>
      )}
    </>
  );
}
