import {
  TableHeader,
  TableBody,
  TableRow,
  TableHead,
  TableCell,
} from "@/components/ui/table";
import { unstable_rethrow } from "next/navigation";
import Link from "next/link";
import {
  Search,
  Trash2,
  X,
  ChevronLeft,
  ChevronRight,
} from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input, Select } from "@/components/ui/input";
import { DataTable } from "@/components/ui/data-table";
import { getCourseService } from "../server/context";
import { CourseError } from "../errors";
import { PrototypeAccessError } from "@/lib/prototype/data-policy";
import {
  courseListQuery,
  courseListHref,
  firstSearchValue,
  type CourseSearchParams,
} from "../services/list-query";
import { CourseProblem } from "./course-problem";
import { Estado } from "@/components/icic/estado";
import { getInterestRepository } from "@/modules/interests/server/context";
import { interestListHref } from "@/modules/interests/list-query";
import { InterestError } from "@/modules/interests/service";
import { periodLabel } from "@/lib/period";
export async function CourseListContent({
  searchParams,
}: {
  searchParams: Promise<CourseSearchParams>;
}) {
  const params = await searchParams,
    query = courseListQuery(params);
  let result, counts;
  try {
    result = await (await getCourseService()).list(query);
    counts = await (
      await getInterestRepository()
    ).courseCounts(
      result.records.map((c) => c.id),
      query.period,
    );
  } catch (error) {
    unstable_rethrow(error);
    return (
      <CourseProblem
        message={
          error instanceof CourseError ||
          error instanceof InterestError ||
          error instanceof PrototypeAccessError
            ? error.message
            : "No se pudo consultar el catálogo. Inténtalo de nuevo."
        }
      />
    );
  }
  const notice = firstSearchValue(params.resultado),
    peopleCounts = new Map(
      counts.map((c) => [c.course_id, Number(c.people_count)]),
    );
  const pages = Math.max(1, Math.ceil(result.total / result.pageSize)),
    start = result.records.length ? (result.page - 1) * result.pageSize + 1 : 0,
    end = result.records.length ? start + result.records.length - 1 : 0;
  const filtered = !!(query.q || query.status !== "all" || query.period);
  return (
    <>
      {(notice === "creado" ||
        notice === "actualizado" ||
        notice === "eliminado") && (
        <div role="status" className="notice notice-success">
          {notice === "creado"
            ? "Curso creado correctamente."
            : notice === "eliminado"
              ? "Curso eliminado definitivamente."
              : "Cambios guardados correctamente."}
        </div>
      )}
      <section className="collection-surface" aria-label="Catálogo de cursos">
        <div className="collection-toolbar">
          <form
            key={JSON.stringify([
              query.q,
              query.status,
              query.period,
              query.page,
            ])}
            method="get"
            action="/admin/cursos"
            aria-label="Buscar y filtrar cursos"
          >
            <div className="space-y-2">
              <label htmlFor="course-search">Buscar curso</label>
              <Input
                id="course-search"
                name="q"
                type="search"
                placeholder="Nombre del curso"
                defaultValue={query.q}
                maxLength={80}
              />
            </div>
            <div className="space-y-2">
              <label htmlFor="course-status">Estado</label>
              <Select
                id="course-status"
                name="estado"
                defaultValue={query.status}
              >
                <option value="all">Todos</option>
                <option value="active">Activos</option>
                <option value="inactive">Inactivos</option>
              </Select>
            </div>
            <div className="space-y-2">
              <label htmlFor="course-interest-month">Mes de interesados</label>
              <Input
                id="course-interest-month"
                type="month"
                name="periodo"
                min="2000-01"
                max="2099-12"
                defaultValue={
                  query.period && query.period !== "sin-periodo"
                    ? query.period
                    : ""
                }
              />
            </div>
            <Button type="submit" variant="outline">
              <Search aria-hidden="true" />
              Buscar
            </Button>
          </form>
          {filtered && (
            <div className="filter-chips" aria-label="Filtros activos">
              {query.q && (
                <Link
                  className="filter-chip"
                  href={courseListHref({ ...query, q: "" }, 1)}
                >
                  Nombre: {query.q}
                  <X aria-label="Quitar filtro de nombre" />
                </Link>
              )}
              {query.status !== "all" && (
                <Link
                  className="filter-chip"
                  href={courseListHref({ ...query, status: "all" }, 1)}
                >
                  {query.status === "active" ? "Activos" : "Inactivos"}
                  <X aria-label="Quitar filtro de estado" />
                </Link>
              )}
              {query.period && (
                <Link
                  className="filter-chip"
                  href={courseListHref({ ...query, period: undefined }, 1)}
                >
                  {periodLabel(
                    query.period === "sin-periodo" ? null : query.period,
                  )}
                  <X aria-label="Quitar filtro de periodo" />
                </Link>
              )}
            </div>
          )}
        </div>
        {result.records.length ? (
          <DataTable
            label="Catálogo de cursos"
          >
            <TableHeader>
              <TableRow>
                <TableHead>Curso</TableHead>
                <TableHead className="max-md:hidden">Categoría</TableHead>
                <TableHead className="max-md:hidden">Estado</TableHead>
                <TableHead className="numeric">
                  Interesados
                  {query.period && query.period !== "sin-periodo" && (
                    <span className="max-md:hidden"> en {periodLabel(query.period)}</span>
                  )}
                </TableHead>
                <TableHead className="max-md:hidden"><span className="sr-only">Acciones</span></TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {result.records.map((course) => (
                <TableRow key={course.id}>
                  <TableCell>
                    <Link
                      className="row-title is-cover"
                      href={"/admin/cursos/" + course.id + "/editar"}
                    >
                      {course.title}
                    </Link>
                    <span className="row-meta">
                      {course.level || "Sin nivel"}
                      {!course.active && <span className="md:hidden">, inactivo</span>}
                    </span>
                  </TableCell>
                  <TableCell className="max-md:hidden">
                    {course.category || <span className="text-muted-foreground">Sin categoría</span>}
                  </TableCell>
                  <TableCell className="max-md:hidden">
                    <Estado dominio="curso" valor={course.active ? "activo" : "inactivo"} />
                  </TableCell>
                  <TableCell className="numeric">
                    <Link
                      className="count-link"
                      href={interestListHref({
                        courseId: course.id,
                        openOnly: true,
                        period: query.period,
                      })}
                      aria-label={
                        "Ver interesados en " +
                        course.title +
                        ": " +
                        (peopleCounts.get(course.id) ?? 0)
                      }
                    >
                      {peopleCounts.get(course.id) ?? 0}
                    </Link>
                  </TableCell>
                  <TableCell className="max-md:hidden">
                    <div className="row-actions">
                      <Button asChild variant="outline" size="sm">
                        <Link
                          href={"/admin/ediciones?curso_id=" + course.id}
                          aria-label={"Ver ediciones de " + course.title}
                        >
                          Ediciones
                        </Link>
                      </Button>
                      <Button
                        asChild
                        variant="ghost"
                        size="icon"
                        
                      >
                        <Link
                          href={"/admin/cursos/" + course.id + "/eliminar"}
                          aria-label={"Revisar eliminación de " + course.title}
                          title="Revisar eliminación"
                        >
                          <Trash2 aria-hidden="true" />
                        </Link>
                      </Button>
                    </div>
                  </TableCell>
                </TableRow>
              ))}
            </TableBody>
          </DataTable>
        ) : (
          <div className="empty-state">
            <h3>
              {filtered
                ? "Ningún curso coincide"
                : query.page > 1
                  ? "No hay cursos en esta página"
                  : "Todavía no hay cursos"}
            </h3>
            <p>
              {filtered
                ? "Prueba otro nombre o elimina los filtros para consultar el catálogo."
                : "Crea un curso y programa sus grupos desde Ediciones."}
            </p>
            <div className="flex flex-wrap gap-3">
              {filtered && (
                <Button asChild variant="outline">
                  <Link href="/admin/cursos">Quitar filtros</Link>
                </Button>
              )}
            </div>
          </div>
        )}
        <nav
          className="collection-pagination"
          aria-label="Paginación de cursos"
        >
          <span>
            {start} a {end} de {result.total} cursos, página {result.page} de {pages}
          </span>
          <div className="flex gap-2">
            {result.page > 1 && (
              <Button asChild variant="outline" size="sm">
                <Link href={courseListHref(query, result.page - 1)}>
                  <ChevronLeft aria-hidden="true" />
                  Anterior
                </Link>
              </Button>
            )}
            {result.page < pages && (
              <Button asChild variant="outline" size="sm">
                <Link href={courseListHref(query, result.page + 1)}>
                  Siguiente
                  <ChevronRight aria-hidden="true" />
                </Link>
              </Button>
            )}
          </div>
        </nav>
      </section>
    </>
  );
}
