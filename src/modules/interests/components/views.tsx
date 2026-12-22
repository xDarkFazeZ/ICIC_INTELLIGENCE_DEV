import { getEditionRepository } from "@/modules/editions/server/context";
import {
  TableHeader,
  TableBody,
  TableRow,
  TableHead,
  TableCell,
} from "@/components/ui/table";
import { DataTable } from "@/components/ui/data-table";
import Link from "next/link";
import { PreRegister } from "@/modules/billing";
import type { RegistrationEdition } from "./registration-fields";
import { notFound, unstable_rethrow } from "next/navigation";
import { randomUUID } from "node:crypto";
import { z } from "zod";
import { Card } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Badge } from "@/components/ui/badge";
import { PrototypeAccessError } from "@/lib/prototype/data-policy";
import { InterestError } from "../service";
import { getInterestRepository } from "../server/context";
import { interestStatusLabels, openInterestStatuses } from "../types";
import {
  CaptureInterestForm,
  LinkInterestForm,
  InterestPeriodForm,
} from "./forms";
import { PeriodFilter } from "./period-filter";
import { isMonth, periodLabel } from "@/lib/period";
import { parseInterestQuery, interestListHref } from "../list-query";
import type { CourseOption } from "../types";

export type InterestSearch = Record<string, string | string[] | undefined>;
const value = (v: string | string[] | undefined) =>
  typeof v === "string" ? v : "";
const date = (v: string) =>
  new Intl.DateTimeFormat("es-MX", {
    dateStyle: "medium",
    timeStyle: "short",
    timeZone: "America/Mexico_City",
  }).format(new Date(v));
export function InterestLoading() {
  return <Card role="status">Consultando solicitudes…</Card>;
}
function Problem({ error }: { error: unknown }) {
  unstable_rethrow(error);
  return (
    <Card role="alert" className="space-y-4">
      <h2 className="text-lg font-semibold">
        No pudimos abrir las solicitudes
      </h2>
      <p className="text-sm leading-6 text-muted">
        {error instanceof InterestError || error instanceof PrototypeAccessError
          ? error.message
          : "Ocurrió un error de conexión. Vuelve a intentarlo."}
      </p>
      <Button asChild variant="outline">
        <Link href="/admin/solicitudes">Volver a solicitudes</Link>
      </Button>
    </Card>
  );
}
function CourseSearch({
  query,
  personId,
}: {
  query: string;
  personId?: string;
}) {
  return (
    <form
      method="get"
      className="flex flex-wrap items-end gap-3"
      aria-label="Buscar cursos para seleccionar"
    >
      {personId && <input type="hidden" name="persona" value={personId} />}
      <div className="min-w-0 flex-1 space-y-2">
        <label className="text-sm font-medium" htmlFor="course-options">
          Buscar curso en el catálogo
        </label>
        <Input
          id="course-options"
          name="curso"
          maxLength={80}
          defaultValue={query}
          placeholder="Nombre del curso"
        />
      </div>
      <Button variant="outline" type="submit">
        Buscar cursos
      </Button>
      <p className="w-full text-xs leading-5 text-muted">
        Consulta los intereses de hasta 25 coincidencias. El selector incluye el catálogo completo.
      </p>
    </form>
  );
}
function CourseResults({
  query,
  courses,
  counts,
}: {
  query: string;
  courses: CourseOption[];
  counts: { course_id: string; people_count: number }[];
}) {
  if (!query) return null;
  return (
    <section
      aria-label="Resultados de búsqueda de cursos"
      className="space-y-3"
    >
      <p role="status" className="text-sm font-medium">
        {courses.length
          ? `${courses.length} ${courses.length === 1 ? "curso encontrado" : "cursos encontrados"}`
          : "No se encontraron cursos con ese nombre."}
      </p>
      {courses.length > 0 && (
        <>
          <ul className="divide-y divide-border rounded-lg border border-border px-4">
            {courses.map((course) => {
              const count = Number(
                counts.find((c) => c.course_id === course.id)?.people_count ??
                  0,
              );
              return (
                <li
                  key={course.id}
                  className="flex flex-wrap items-center justify-between gap-3 py-4"
                >
                  <div className="min-w-0 space-y-1">
                    <p className="break-words text-sm font-semibold">
                      {course.title}
                    </p>
                    <p className="text-xs text-muted">
                      {course.active ? "Activo" : "Inactivo"} · {count}{" "}
                      {count === 1
                        ? "persona interesada"
                        : "personas interesadas"}
                    </p>
                  </div>
                  <Button asChild variant="outline" size="sm">
                    <Link
                      href={interestListHref({
                        courseId: course.id,
                        openOnly: true,
                      })}
                      aria-label={"Ver personas interesadas en " + course.title}
                    >
                      Ver personas interesadas
                    </Link>
                  </Button>
                </li>
              );
            })}
          </ul>
          <p className="text-xs leading-5 text-muted">
            Para registrar o vincular un interés, elige el curso en el selector
            de abajo. El conteo corresponde a personas con solicitudes
            individuales abiertas.
          </p>
        </>
      )}
      {!courses.length && (
        <p className="text-sm leading-6 text-muted">
          Si el curso aún no existe, puedes conservar la solicitud como tema
          fuera del catálogo.
        </p>
      )}
    </section>
  );
}
export async function InterestListContent({
  searchParams,
}: {
  searchParams: Promise<InterestSearch>;
}) {
  const params = await searchParams;
  let data;
  try {
    const query = parseInterestQuery(params);
    const repo = await getInterestRepository();
    const [result, topics, courseGroups, person] = await Promise.all([
      repo.list(query),
      repo.topics(query.period),
      repo.courseCounts(
        query.courseId ? [query.courseId] : undefined,
        query.period,
      ),
      query.personId ? repo.person(query.personId) : Promise.resolve(null),
    ]);
    data = { query, result, topics, courseGroups, person };
  } catch (error) {
    return <Problem error={error} />;
  }
  const { query, result, topics, courseGroups, person } = data;
  const { page, outside } = query;
  const focused = !!(query.courseId || query.topic || query.personId);
  const selectedCourse = courseGroups.find(
    (c) => c.course_id === query.courseId,
  );
  const href = (p: number) => interestListHref(query, p);
  const scopedHref = (filter: Parameters<typeof interestListHref>[0]) =>
    interestListHref({ ...filter, period: query.period });
  return (
    <>
      <PeriodFilter query={query} />
      {focused && (
        <Card className="space-y-3">
          <h2 className="text-lg font-semibold">
            {selectedCourse
              ? selectedCourse.title
              : (query.topic ??
                (person
                  ? "Solicitudes de " + person.full_name
                  : "Solicitudes filtradas"))}
          </h2>
          {selectedCourse && (
            <p className="text-sm leading-6">
              {selectedCourse.people_count}{" "}
              {Number(selectedCourse.people_count) === 1
                ? "persona interesada"
                : "personas interesadas"}{" "}
              con solicitudes individuales abiertas.
            </p>
          )}
          {selectedCourse && (
            <p className="text-sm text-muted">
              {selectedCourse.preinscribed_count} preinscritos ·{" "}
              {selectedCourse.confirmed_count} confirmados en el periodo
              mostrado. Por curso y mes, una persona se clasifica primero como
              confirmada, luego preinscrita y después interesada pendiente.
            </p>
          )}
          {query.topic && (
            <p className="text-sm text-muted">
              Personas que solicitaron este tema y todavía no tienen un curso
              vinculado.
            </p>
          )}
          <Button asChild variant="outline">
            <Link href={scopedHref({})}>Ver todas las solicitudes</Link>
          </Button>
        </Card>
      )}
      {!focused && (
        <div className="demand-summary collection-surface">
          <section className="demand-summary-section">
            <h2 className="font-semibold">
              Cursos del catálogo con interesados
            </h2>
            <p className="text-sm leading-6 text-muted">
              Personas únicas con solicitudes individuales abiertas. Selecciona
              un curso para ver sus personas e historial. Se muestran hasta 50
              cursos.
            </p>
            {courseGroups.length ? (
              <ul className="demand-summary-list">
                {courseGroups.map((c) => (
                  <li key={c.course_id}>
                    <Link
                      href={scopedHref({
                        courseId: c.course_id,
                        openOnly: true,
                      })}
                      className="demand-summary-link"
                    >
                      <span className="break-words font-medium text-primary">
                        {c.title}
                      </span>
                      <span className="text-sm text-muted">
                        {c.people_count}{" "}
                        {Number(c.people_count) === 1
                          ? "persona interesada"
                          : "personas interesadas"}{" "}
                        · Ver personas
                      </span>
                    </Link>
                  </li>
                ))}
              </ul>
            ) : (
              <p className="text-sm text-muted">
                Todavía no hay solicitudes abiertas vinculadas a cursos del
                catálogo.
              </p>
            )}
          </section>
          <section className="demand-summary-section">
            <div className="flex flex-wrap items-center justify-between gap-3">
              <h2 className="font-semibold">Temas fuera del catálogo</h2>
            </div>
            <p className="text-sm leading-6 text-muted">
              Personas únicas por tema entre solicitudes individuales abiertas.
              Se muestran hasta 50 temas; los nombres parecidos requieren
              revisión. Este conteo no incluye inscripciones.
            </p>
            {topics.length ? (
              <ul className="demand-summary-list">
                {topics.map((t) => (
                  <li key={t.topic} className="min-w-0">
                    <Link
                      href={scopedHref({
                        topic: t.topic,
                        outside: true,
                        openOnly: true,
                      })}
                      className="demand-summary-link"
                      aria-label={
                        "Ver personas interesadas en el tema " +
                        t.topic +
                        ": " +
                        t.people_count +
                        (Number(t.people_count) === 1
                          ? " persona"
                          : " personas")
                      }
                    >
                      <span className="break-words font-medium">{t.topic}</span>
                      <span className="shrink-0 text-sm text-muted">
                        {t.people_count}{" "}
                        {Number(t.people_count) === 1 ? "persona" : "personas"}
                      </span>
                    </Link>
                  </li>
                ))}
              </ul>
            ) : (
              <p className="text-sm text-muted">
                Aún no hay intereses abiertos fuera del catálogo. Registra el
                primer interés para empezar.
              </p>
            )}
          </section>
        </div>
      )}
      <Card className="collection-surface !p-0 !space-y-0">
        <div className="collection-caption">
          <h2 className="font-semibold">
            Solicitudes individuales ({result.total})
          </h2>
          <div className="flex flex-wrap gap-2">
            <Button asChild variant={outside || focused ? "ghost" : "outline"}>
              <Link href={scopedHref({})}>Todas</Link>
            </Button>
            <Button asChild variant={outside ? "outline" : "ghost"}>
              <Link href={scopedHref({ outside: true, openOnly: true })}>
                Abiertas fuera del catálogo
              </Link>
            </Button>
          </div>
        </div>
        {result.items.length ? (
          <DataTable
            label="Solicitudes individuales"
            className="interests-table"
          >
            <TableHeader>
              <TableRow>
                <TableHead>Persona</TableHead>
                <TableHead>Curso o tema</TableHead>
                <TableHead>Periodo</TableHead>
                <TableHead>Canal y registro</TableHead>
                <TableHead>Estado</TableHead>
                <TableHead>Acciones</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {result.items.map((i) => (
                <TableRow key={i.id}>
                  <TableCell>
                    <Link
                      className="row-title"
                      href={interestListHref({ personId: i.person_id })}
                    >
                      {i.person.full_name}
                    </Link>
                  </TableCell>
                  <TableCell>
                    <Link
                      className="row-title"
                      href={"/admin/solicitudes/" + i.id}
                    >
                      {i.course?.title ?? i.requested_topic}
                    </Link>
                    <span className="row-meta">
                      {i.course ? "En catálogo" : "Fuera del catálogo"}
                    </span>
                  </TableCell>
                  <TableCell className="whitespace-nowrap">
                    {periodLabel(i.period_month)}
                  </TableCell>
                  <TableCell>
                    <span>
                      {(
                        {
                          portal: "Portal",
                          whatsapp: "WhatsApp",
                          telefono: "Teléfono",
                          presencial: "Presencial",
                          otro: "Otro",
                        } as Record<string, string>
                      )[i.source] ?? i.source}
                    </span>
                    <span className="row-meta">{date(i.created_at)}</span>
                  </TableCell>
                  <TableCell>
                    <Badge>{interestStatusLabels[i.status] ?? i.status}</Badge>
                  </TableCell>
                  <TableCell>
                    <Button asChild variant="ghost" size="sm">
                      <Link
                        href={"/admin/solicitudes/" + i.id}
                        aria-label={
                          "Ver datos e historial de " +
                          i.person.full_name +
                          " para " +
                          (i.course?.title ?? i.requested_topic)
                        }
                      >
                        Historial
                      </Link>
                    </Button>
                  </TableCell>
                </TableRow>
              ))}
            </TableBody>
          </DataTable>
        ) : (
          <p className="empty-state">
            No hay solicitudes en esta página. Registra el primer interés o
            revisa el filtro.
          </p>
        )}
        <nav
          aria-label="Páginas de solicitudes"
          className="collection-pagination"
        >
          <span className="text-sm text-muted">
            Página {page} de {Math.max(1, Math.ceil(result.total / 20))}
          </span>
          <div className="flex gap-2">
            {page > 1 && (
              <Button asChild variant="outline">
                <Link href={href(page - 1)}>Anterior</Link>
              </Button>
            )}
            {page * 20 < result.total && (
              <Button asChild variant="outline">
                <Link href={href(page + 1)}>Siguiente</Link>
              </Button>
            )}
          </div>
        </nav>
      </Card>
    </>
  );
}
export async function NewInterestContent({
  searchParams,
  registrationEditions,
}: {
  searchParams: Promise<InterestSearch>;
  registrationEditions?: RegistrationEdition[];
}) {
  const params = await searchParams;
  const query = value(params.persona_q).trim().slice(0, 80);
  const personId = value(params.persona);
  const courseQuery = value(params.curso).trim().slice(0, 80);
  const initialCourseId = z.uuid().safeParse(params.curso_id).success
    ? value(params.curso_id)
    : "";
  const initialPeriod = isMonth(value(params.periodo))
    ? value(params.periodo)
    : "";
  let data;
  let counts;
  try {
    const repo = await getInterestRepository();
    data = await Promise.all([
      z.uuid().safeParse(personId).success
        ? repo.person(personId)
        : Promise.resolve(null),
      query.length >= 2 ? repo.searchPeople(query) : Promise.resolve([]),
      courseQuery ? repo.courses(courseQuery) : Promise.resolve([]),
      (await getEditionRepository()).courseOptions(initialCourseId),
    ]);
    if (personId && !data[0])
      throw new InterestError(
        "No encontramos a la persona seleccionada. Vuelve a buscarla.",
      );
    counts = await repo.courseCounts(
      data[2].map((c) => c.id),
      initialPeriod || undefined,
    );
  } catch (error) {
    return <Problem error={error} />;
  }
  const [person, people, courses, options] = data;
  return (
    <>
      <Card className="space-y-5">
        <h2 className="font-semibold">¿La persona ya está registrada?</h2>
        <form
          method="get"
          className="flex flex-wrap items-end gap-3"
          aria-label="Buscar persona existente"
        >
          <div className="min-w-0 flex-1 space-y-2">
            <label htmlFor="person-search" className="text-sm font-medium">
              Buscar por nombre
            </label>
            <Input
              id="person-search"
              name="persona_q"
              defaultValue={query}
              minLength={2}
              maxLength={80}
              placeholder="Mínimo 2 caracteres"
            />
          </div>
          <Button type="submit" variant="outline">
            Buscar persona
          </Button>
        </form>
        {query.length >= 2 &&
          (people.length ? (
            <ul className="divide-y divide-border">
              {people.map((p) => (
                <li key={p.id} className="py-3 text-sm leading-6">
                  <Link
                    className="font-medium text-primary underline"
                    href={
                      (registrationEditions ? "/admin/inscripciones/nueva?" : "/admin/solicitudes/nueva?") +
                      new URLSearchParams({ persona: p.id, curso: courseQuery })
                    }
                  >
                    {p.full_name}
                  </Link>
                  <p className="break-words text-muted">
                    {p.phone_e164} {p.email}
                  </p>
                </li>
              ))}
            </ul>
          ) : (
            <p className="text-sm text-muted">
              Sin coincidencias por nombre. Puedes registrar una persona nueva
              abajo.
            </p>
          ))}
        {!registrationEditions && <>
          <CourseSearch query={courseQuery} personId={person?.id} />
          <CourseResults query={courseQuery} courses={courses} counts={counts} />
        </>}
      </Card>
      <CaptureInterestForm
        registrationEditions={registrationEditions}
        key={(person?.id ?? "new") + initialCourseId + initialPeriod}
        requestId={randomUUID()}
        person={person}
        courses={options}
        initialCourseId={initialCourseId}
        initialPeriod={initialPeriod}
      />
    </>
  );
}
export async function InterestDetailContent({
  params,
  searchParams,
}: {
  params: Promise<{ id: string }>;
  searchParams: Promise<InterestSearch>;
}) {
  const [{ id }, query] = await Promise.all([params, searchParams]);
  if (!z.uuid().safeParse(id).success) notFound();
  const courseQuery = value(query.curso).trim().slice(0, 80);
  let data;
  try {
    const repo = await getInterestRepository();
    const result = await repo.detail(id);
    if (!result) notFound();
    const { item, events } = result;
    const canLink =
      !item.course_id && openInterestStatuses.some((s) => s === item.status);
    const courses = canLink && courseQuery ? await repo.courses(courseQuery) : [];
    const options = canLink ? await (await getEditionRepository()).courseOptions() : [];
    const counts = await repo.courseCounts(
      item.course_id ? [item.course_id] : courses.map((c) => c.id),
      item.period_month?.slice(0, 7) ?? "sin-periodo",
    );
    const editions = item.course_id
      ? await repo.editionOptions(item.course_id)
      : [];
    data = {
      item,
      events,
      canLink,
      options,
      courses,
      counts,
      editions,
      isPending: result.isPending,
    };
  } catch (error) {
    return <Problem error={error} />;
  }
  const { item, events, canLink, courses, options, counts, editions, isPending } = data;
  const notice: Record<string, string> = {
    creado: "Persona e interés guardados.",
    consulta:
      "Consulta añadida al historial de la misma persona. No se creó otro interés.",
    vinculado:
      "Curso vinculado. Se conservaron el tema original y el historial.",
    curso_creado:
      "Curso creado. Revisa la selección y pulsa «Vincular curso» para asociarlo a esta solicitud.",
    periodo:
      "Periodo y edición guardados. El historial de consultas se conserva.",
  };
  const eventLabels: Record<string, string> = {
    interes_registrado: "Interés registrado",
    consulta_repetida: "Nueva consulta de la misma persona",
    preinscripcion: "Preinscripción",
    inscripcion_por_pago: "Inscripción por pago validado",
    curso_vinculado: "Curso vinculado",
    periodo_actualizado: "Periodo o edición actualizado",
  };
  return (
    <>
      {notice[value(query.resultado)] && (
        <div
          role="status"
          className="notice notice-success"
        >
          {notice[value(query.resultado)]}
        </div>
      )}
      <div className="grid gap-6 lg:grid-cols-2">
        <Card className="space-y-5">
          <div className="flex flex-wrap items-start justify-between gap-3">
            <h2 className="text-xl font-semibold">
              {item.course?.title ?? item.requested_topic}
            </h2>
            <Badge>{interestStatusLabels[item.status] ?? item.status}</Badge>
          </div>
          <dl className="space-y-4 text-sm leading-6">
            <div>
              <dt className="text-muted">Periodo solicitado</dt>
              <dd>{periodLabel(item.period_month)}</dd>
            </div>
            {item.edition_id && (
              <div>
                <dt className="text-muted">Edición vinculada</dt>
                <dd>
                  <Link
                    className="text-primary underline"
                    href={"/admin/ediciones/" + item.edition_id}
                  >
                    {editions.find((e) => e.id === item.edition_id)?.label ??
                      "Consultar edición"}
                  </Link>
                </dd>
              </div>
            )}
            <div>
              <dt className="text-muted">Persona interesada</dt>
              <dd className="font-medium">{item.person.full_name}</dd>
            </div>
            <div>
              <dt className="text-muted">Contacto</dt>
              <dd className="break-words">
                {item.person.phone_e164 ?? "Sin teléfono"}
                <br />
                {item.person.email ?? "Sin correo"}
              </dd>
            </div>
            <div>
              <dt className="text-muted">Tema original</dt>
              <dd>
                {item.requested_topic ?? "Curso seleccionado del catálogo"}
              </dd>
            </div>
            <div>
              <dt className="text-muted">Horario / nivel preferido</dt>
              <dd>
                {item.preferred_schedule ?? "Sin horario indicado"} ·{" "}
                {item.preferred_level ?? "Sin nivel indicado"}
              </dd>
            </div>
            <div>
              <dt className="text-muted">Primera consulta</dt>
              <dd>
                {date(item.created_at)} · {item.source}
              </dd>
            </div>
          </dl>
          <Button asChild variant="outline">
            <Link href={"/admin/solicitudes/nueva?persona=" + item.person_id}>
              Registrar otra consulta de esta persona
            </Link>
          </Button>
        </Card>
        {canLink ? (
          <Card className="space-y-5">
            <h2 className="text-lg font-semibold">
              Revisar y vincular a un curso
            </h2>
            <p className="text-sm leading-6 text-muted">
              Este tema aún no tiene curso. Cuando decidas incorporarlo al
              catálogo, crea el curso y vuelve aquí para vincularlo. El interés
              y su historial se conservan.
            </p>
            <Button asChild variant="outline">
              <Link href={"/admin/cursos/nuevo?solicitud=" + id}>
                Crear curso en el catálogo
              </Link>
            </Button>
            <CourseSearch query={courseQuery} />
            <CourseResults
              query={courseQuery}
              courses={courses}
              counts={counts}
            />
            <LinkInterestForm
              key={value(query.seleccionar)}
              interestId={id}
              courses={options}
              selectedCourse={
                options.some((c) => c.id === value(query.seleccionar))
                  ? value(query.seleccionar)
                  : ""
              }
            />
          </Card>
        ) : (
          <Card className="space-y-4">
            <h2 className="text-lg font-semibold">Curso del catálogo</h2>
            <p className="text-sm leading-6 text-muted">
              {item.course
                ? "La solicitud está vinculada al catálogo. Puedes consultar sus ediciones y asignar una del mes solicitado. La asignación conserva el interés; la preinscripción corresponde al flujo de inscripciones."
                : "Esta solicitud ya no está abierta para vinculación."}
            </p>
            {item.course && (
              <div className="space-y-3">
                <p className="text-sm">
                  {counts[0]?.people_count ?? 0}{" "}
                  {Number(counts[0]?.people_count ?? 0) === 1
                    ? "persona interesada"
                    : "personas interesadas"}{" "}
                  con solicitudes individuales abiertas.
                </p>
                <Button asChild variant="outline">
                  <Link
                    href={interestListHref({
                      courseId: item.course.id,
                      openOnly: true,
                      period: item.period_month?.slice(0, 7) ?? "sin-periodo",
                    })}
                  >
                    Ver personas interesadas
                  </Link>
                </Button>
              </div>
            )}
            {item.course && (
              <Button asChild variant="outline">
                <Link href={"/admin/cursos/" + item.course.id + "/editar"}>
                  Consultar curso
                </Link>
              </Button>
            )}
          </Card>
        )}
      </div>
      {isPending && openInterestStatuses.some((s) => s === item.status) && (
        <InterestPeriodForm
          key={item.period_month + ":" + item.edition_id}
          interestId={id}
          period={item.period_month}
          editionId={item.edition_id}
          editions={editions}
        />
      )}
      {isPending && item.course && (
        <Card className="space-y-3">
          <h2 className="font-semibold">Preinscripción individual</h2>
          <p>El interés sigue pendiente hasta que haya una preinscripción o confirmación en este curso y mes. Capturar los datos de contacto no genera un cobro.</p>
          {item.edition_id ? <PreRegister interest={id} edition={item.edition_id} /> : <p>Selecciona y guarda una edición para elegir la tarifa.</p>}
        </Card>
      )}
      {!isPending && openInterestStatuses.some((s) => s === item.status) && (
        <Card>
          <p className="text-sm leading-6">
            Esta persona ya tiene una preinscripción o confirmación para este
            curso y periodo. La consulta se conserva como historial y no suma a
            los intereses pendientes. <Link className="underline" href="/admin/pagos">Consultar pagos</Link>
          </p>
        </Card>
      )}
      <Card className="space-y-5">
        <h2 className="font-semibold">Historial de consultas y vinculación</h2>
        <p className="text-xs text-muted">
          Hasta las 100 consultas y vinculaciones más recientes, de la más nueva
          a la más antigua.
        </p>
        <ol className="divide-y divide-border">
          {events.map((e) => (
            <li key={e.id} className="space-y-2 py-4">
              <p className="text-sm font-semibold">
                {eventLabels[e.event_type] ?? e.event_type}
              </p>
              <p className="text-xs text-muted">
                {date(e.occurred_at)}
                {e.channel ? " · " + e.channel : ""}
              </p>
              {e.notes && (
                <p className="whitespace-pre-wrap break-words text-sm leading-6">
                  {e.notes}
                </p>
              )}
            </li>
          ))}
        </ol>
      </Card>
    </>
  );
}
