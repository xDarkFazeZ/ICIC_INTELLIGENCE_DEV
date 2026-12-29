import {
  TableHeader,
  TableBody,
  TableRow,
  TableHead,
  TableCell,
} from "@/components/ui/table";
import { DataTable } from "@/components/ui/data-table";
import { PageHeading } from "@/components/ui/page-heading";
import { BarraCupo } from "@/components/icic/barra-cupo";
import { Flash } from "@/components/admin/flash";
import { Estado } from "@/components/icic/estado";
import Link from "next/link";
import { ArrowLeft, SlidersHorizontal, X } from "lucide-react";
import { notFound, unstable_rethrow } from "next/navigation";
import { randomUUID } from "node:crypto";
import { z } from "zod";
import { Card } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input, Select } from "@/components/ui/input";
import { isMonth, periodLabel } from "@/lib/period";
import { PrototypeAccessError } from "@/lib/prototype/data-policy";
import { interestListHref } from "@/modules/interests/list-query";
import { getEditionRepository } from "../server/context";
import { EditionError } from "../service";
import { editionStatuses } from "../types";
import { EditionForm } from "./edition-form";
import { GroupAccounts, GroupRoster } from "./group-roster";
import { GroupStatus } from "./group-status";
import { dateKey } from "@/modules/calendar/model";
import { getPublicOfferings } from "@/modules/portal/server/repository";
import { portalState, portalStateLabel } from "../portal-visibility";
import { PortalVisibility } from "./portal-visibility";
import { ProgramPrices, ProgramSummary } from "./program-summary";
const displayDate = (value: string | null) =>
  value
    ? new Intl.DateTimeFormat("es-MX", {
        dateStyle: "medium",
        timeZone: "UTC",
      }).format(new Date(value + "T12:00:00Z"))
    : "Por definir";
const dateRange = (start: string | null, end: string | null) =>
  !start && !end
    ? "Sin fechas"
    : end && end !== start
      ? displayDate(start) + " al " + displayDate(end)
      : displayDate(start);
type Search = Record<string, string | string[] | undefined>;
const value = (v: string | string[] | undefined) =>
  typeof v === "string" ? v : "";
export function EditionLoading() {
  return (
    <div role="status" className="space-y-3">
      <p className="text-muted-foreground">Consultando ediciones…</p>
      {Array.from({ length: 6 }, (_, i) => (
        <div key={i} aria-hidden="true" className="h-14 animate-pulse rounded-md bg-muted" />
      ))}
    </div>
  );
}
function Problem({ error }: { error: unknown }) {
  unstable_rethrow(error);
  return (
    <Card role="alert" className="space-y-4">
      <h2 className="text-lg font-semibold">No pudimos abrir las ediciones</h2>
      <p className="text-sm leading-6 text-muted-foreground">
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
    const [result, courses] = await Promise.all([
      repo.list({ page, courseId, period, status }),
      repo.courseOptions(courseId),
    ]);
    data = { result, courses, portal: await portalNow() };
  } catch (error) {
    return <Problem error={error} />;
  }
  const { result, courses, portal } = data;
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
        <Flash message="Edición eliminada" />
      )}
      <section className="collection-surface" aria-label="Ediciones de cursos">
        <div className="collection-toolbar">
          <form
            key={JSON.stringify([courseId, period, status])}
            method="get"
            aria-label="Filtrar ediciones"
          >
            <div className="filter-main">
              <label htmlFor="editions-course" className="sr-only">Curso</label>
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
            <Button variant="outline" type="submit">Ver</Button>
            <details className="filters">
              <summary><SlidersHorizontal aria-hidden="true" />Filtros</summary>
              <div className="filter-fields">
            <div>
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
            <div>
              <label htmlFor="editions-status">Estado</label>
              <Select id="editions-status" name="estado" defaultValue={status}>
                <option value="">Todos</option>
                {Object.entries(editionStatuses).filter(([key]) => ["borrador","aprobada","cancelada","finalizada",status].includes(key)).map(([key, label]) => (
                  <option key={key} value={key}>
                    {label}
                  </option>
                ))}
              </Select>
            </div>
            <Button type="submit">Aplicar</Button>
              </div>
            </details>
          </form>
          {(courseId || period || status) && (
            <div className="filter-chips">
              <Link className="filter-chip" href="/admin/ediciones">
                Quitar filtros
                <X aria-hidden="true" />
              </Link>
            </div>
          )}
        </div>
        {result.items.length ? (
          <DataTable
            label="Ediciones de cursos"
          >
            <TableHeader>
              <TableRow>
                <TableHead>Curso</TableHead>
                <TableHead className="max-md:hidden">Fechas</TableHead>
                <TableHead className="max-md:hidden">Estado</TableHead>
                <TableHead>Inscritos</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {result.items.map((e) => (
                <TableRow key={e.id}>
                  <TableCell>
                    <Link
                      className="row-title is-cover"
                      href={"/admin/ediciones/" + e.id}
                    >
                      {e.course_title}
                    </Link>
                    <span className="row-meta">
                      {e.label ?? "Grupo sin nombre"}
                      {e.course_active === false && ", curso inactivo en el catálogo"}
                      {e.course_active === null && ", curso no disponible"}
                    </span>
                    {portal && ["borrador", "aprobada", "publicada"].includes(e.status) && !portal.listed.has(e.id) && (
                      <span className="row-meta">{portalStateLabel[portalState(e, false, portal.month)]}</span>
                    )}
                    <span className="row-meta md:hidden">
                      {periodLabel(e.period_month)}, <Estado dominio="edicion" valor={e.status} />
                    </span>
                  </TableCell>
                  <TableCell className="whitespace-nowrap max-md:hidden">
                    <span className="block first-letter:uppercase">{periodLabel(e.period_month)}</span>
                    <span className="row-meta">
                      {dateRange(e.start_date, e.end_date)}
                    </span>
                  </TableCell>
                  <TableCell className="max-md:hidden">
                    <Estado dominio="edicion" valor={e.status} />
                  </TableCell>
                  <TableCell className="w-44">
                    <BarraCupo
                      confirmados={e.confirmed}
                      preinscritos={e.preinscribed}
                      minimo={e.min_participants}
                      cupo={e.capacity}
                      className="max-md:w-32"
                    />
                  </TableCell>
                </TableRow>
              ))}
            </TableBody>
          </DataTable>
        ) : (
          <div className="empty-state">
            <h3>{courseId || period || status ? "Ninguna edición coincide" : "Todavía no hay ediciones"}</h3>
            <p>
              {courseId || period || status
                ? "Prueba con otro curso, periodo o estado."
                : "Programa el primer grupo de un curso del catálogo."}
            </p>
            {(courseId || period || status) && (
              <Button asChild variant="outline">
                <Link href="/admin/ediciones">Quitar filtros</Link>
              </Button>
            )}
          </div>
        )}
        <nav
          className="collection-pagination"
          aria-label="Páginas de ediciones"
        >
          <span>
            {result.total} {result.total === 1 ? "edición" : "ediciones"}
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
/** Lo que el portal muestra ahora. Si falla, el panel sigue disponible sin ese dato. */
async function portalNow() {
  try {
    const listed = new Set((await getPublicOfferings()).map((o) => o.id));
    return { listed, month: dateKey(new Date()).slice(0, 7) };
  } catch (error) {
    unstable_rethrow(error);
    return null;
  }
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
    ).courseOptions(courseId);
  } catch (error) {
    return <Problem error={error} />;
  }
  return (
    <>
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
    const [courses, portal] = await Promise.all([repo.courseOptions(edition.course_id), portalNow()]);
    data = { edition, courses, portal };
  } catch (error) {
    return <Problem error={error} />;
  }
  const { edition, courses, portal } = data;
  const period = edition.period_month?.slice(0, 7) ?? "sin-periodo";
  return (
    <>
      {value(query.resultado) === "guardado" && (
        <Flash message="Edición guardada" />
      )}
      {value(query.resultado) === "portal-visible" && <Flash message="El grupo se mostrará en el portal en su mes" />}
      {value(query.resultado) === "portal-oculto" && <Flash message="El grupo ya no se muestra en el portal" />}
      <Link className="back-link" href="/admin/ediciones">
        <ArrowLeft aria-hidden="true" />
        Ediciones
      </Link>
      <PageHeading
        title={edition.course_title}
        description={
          (edition.label ?? "Grupo sin nombre") +
          ", " +
          periodLabel(edition.period_month)
        }
        action={
          <>
            <Estado dominio="edicion" valor={edition.status} />
            <Button asChild variant="outline">
              <Link
                href={
                  "/admin/solicitudes/nueva?" +
                  new URLSearchParams({
                    curso_id: edition.course_id,
                    edicion: edition.id,
                    periodo: period === "sin-periodo" ? "" : period,
                  })
                }
              >
                Registrar interés
              </Link>
            </Button>
          </>
        }
      />
      <div className="detail-columns">
        <div className="stack">
          <GroupStatus edition={edition} />
          <GroupRoster editionId={edition.id} />
          <ProgramPrices edition={edition} />
        </div>
        <aside aria-label="Cuentas y operación del grupo" className="stack">
          {portal && <PortalVisibility edition={edition} state={portalState(edition, portal.listed.has(edition.id), portal.month)} failed={value(query.resultado) === "portal-error"} />}
          <GroupAccounts editionId={edition.id} />
          <ProgramSummary edition={edition} />
          <section className="panel space-y-2">
            <h2>Relacionado</h2>
            <ul className="space-y-2">
              <li>
                <Link className="text-link" href={interestListHref({ editionId: id })}>
                  {edition.linked_interests}{" "}
                  {edition.linked_interests === 1
                    ? "solicitud vinculada"
                    : "solicitudes vinculadas"}
                </Link>
              </li>
              <li>
                <Link
                  className="text-link"
                  href={interestListHref({
                    courseId: edition.course_id,
                    period,
                    openOnly: true,
                  })}
                >
                  Ver interesados del mes
                </Link>
              </li>
              <li>
                <Link
                  className="text-link"
                  href={"/admin/cursos/" + edition.course_id + "/editar"}
                >
                  {edition.course_active === null
                    ? "Curso no disponible en catálogo"
                    : edition.course_active
                      ? "Curso activo en catálogo"
                      : "Curso inactivo en catálogo"}
                </Link>
              </li>
              <li>
                <Link
                  className="text-link"
                  href={"/admin/ediciones/nueva?curso_id=" + edition.course_id}
                >
                  Programar otro grupo
                </Link>
              </li>
            </ul>
            {edition.status === "borrador" && (
              <Button asChild variant="ghost" className="is-danger -ml-3">
                <Link href={"/admin/ediciones/" + edition.id + "/eliminar"}>
                  Eliminar edición
                </Link>
              </Button>
            )}
          </section>
        </aside>
      </div>
      {["borrador", "aprobada", "finalizada", "cancelada"].includes(edition.status) ? (
        <details className="more">
          <summary>Editar datos de la edición</summary>
          <EditionForm id={id} courses={courses} edition={edition} />
        </details>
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
