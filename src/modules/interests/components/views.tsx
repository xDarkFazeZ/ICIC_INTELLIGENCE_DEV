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
import { PageHeading } from "@/components/ui/page-heading";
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
const channelLabel = (value: string) =>
  value === "telefono" ? "teléfono" : value === "whatsapp" ? "WhatsApp" : value;

export function InterestLoading() {
  return (
    <div role="status" className="space-y-3">
      <p className="text-muted-foreground">Consultando interesados…</p>
      {Array.from({ length: 5 }, (_, i) => (
        <div key={i} aria-hidden="true" className="h-14 animate-pulse rounded-md bg-muted" />
      ))}
    </div>
  );
}
function Problem({ error }: { error: unknown }) {
  unstable_rethrow(error);
  return (
    <Card role="alert" className="space-y-4">
      <h2 className="section-title">
        No pudimos abrir las solicitudes
      </h2>
      <p className="text-sm leading-6 text-muted-foreground">
        {error instanceof InterestError || error instanceof PrototypeAccessError
          ? error.message
          : "Ocurrió un error de conexión. Vuelve a intentarlo."}
      </p>
      <Button asChild variant="outline">
        <Link href="/admin/solicitudes">Volver a interesados</Link>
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
      <p className="w-full text-xs leading-5 text-muted-foreground">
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
          <ul className="divide-y divide-border border-y border-border">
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
                    <p className="text-xs text-muted-foreground">
                      {course.active ? "Activo" : "Inactivo"}, {count}{" "}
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
          <p className="text-xs leading-5 text-muted-foreground">
            Para registrar o vincular un interés, elige el curso en el selector
            de abajo. El conteo corresponde a personas con solicitudes
            individuales abiertas.
          </p>
        </>
      )}
      {!courses.length && (
        <p className="text-sm leading-6 text-muted-foreground">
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
        <section className="space-y-2 border-y border-border py-4">
          <h2 className="section-title">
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
            <p className="text-sm text-muted-foreground">
              {selectedCourse.preinscribed_count} preinscritos y{" "}
              {selectedCourse.confirmed_count} inscritos en el periodo mostrado.
              Cada persona se cuenta una vez por curso y mes.
            </p>
          )}
          {query.topic && (
            <p className="text-sm text-muted-foreground">
              Personas que solicitaron este tema y todavía no tienen un curso
              vinculado.
            </p>
          )}
          <Button asChild variant="outline">
            <Link href={scopedHref({})}>Ver todas las solicitudes</Link>
          </Button>
        </section>
      )}
      <div className="detail-columns">
      <section className="collection-surface" aria-label="Solicitudes individuales">
        <nav aria-label="Vistas de solicitudes" className="view-tabs">
          <Link href={scopedHref({})} aria-current={outside || focused ? undefined : "page"}>
            Todas{!outside && !focused && <span>{result.total}</span>}
          </Link>
          <Link href={scopedHref({ outside: true, openOnly: true })} aria-current={outside && !focused ? "page" : undefined}>
            Abiertas fuera del catálogo{outside && !focused && <span>{result.total}</span>}
          </Link>
        </nav>
        {result.items.length ? (
          <DataTable
            label="Solicitudes individuales"
          >
            <TableHeader>
              <TableRow>
                <TableHead>Persona</TableHead>
                <TableHead>Curso o tema</TableHead>
                <TableHead className="max-md:hidden">Mes solicitado</TableHead>
                <TableHead className="max-md:hidden">Registro</TableHead>
                <TableHead className="max-md:hidden">Estado</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {result.items.map((i) => (
                <TableRow key={i.id}>
                  <TableCell>
                    <Link
                      className="row-title is-cover"
                      href={"/admin/solicitudes/" + i.id}
                      aria-label={
                        "Ver datos e historial de " +
                        i.person.full_name +
                        " para " +
                        (i.course?.title ?? i.requested_topic)
                      }
                    >
                      {i.person.full_name}
                    </Link>
                    <Link
                      className="row-meta relative z-1 w-fit hover:underline"
                      href={interestListHref({ personId: i.person_id })}
                    >
                      Ver sus solicitudes
                    </Link>
                  </TableCell>
                  <TableCell>
                    {i.course?.title ?? i.requested_topic}
                    {!i.course && <span className="row-meta">Fuera del catálogo</span>}
                    <span className="row-meta md:hidden">
                      {periodLabel(i.period_month)}, {(interestStatusLabels[i.status] ?? i.status).toLowerCase()}
                    </span>
                  </TableCell>
                  <TableCell className="whitespace-nowrap max-md:hidden">
                    {periodLabel(i.period_month)}
                  </TableCell>
                  <TableCell className="max-md:hidden">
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
                  <TableCell className="whitespace-nowrap max-md:hidden">
                    {interestStatusLabels[i.status] ?? i.status}
                  </TableCell>
                </TableRow>
              ))}
            </TableBody>
          </DataTable>
        ) : (
          <div className="empty-state">
            <h2>{focused || outside || query.period ? "Ninguna solicitud coincide" : "Todavía no hay solicitudes"}</h2>
            <p>
              {focused || outside || query.period
                ? "Consulta todos los periodos o quita los filtros."
                : "Registra a la primera persona interesada, aunque el curso aún no exista."}
            </p>
            {(focused || outside || query.period) && (
              <Button asChild variant="outline">
                <Link href="/admin/solicitudes">Quitar filtros</Link>
              </Button>
            )}
          </div>
        )}
        <nav
          aria-label="Páginas de solicitudes"
          className="collection-pagination"
        >
          <span>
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
      </section>
      {!focused && (
        <aside aria-label="Lo que más piden" className="space-y-8">
          <section>
            <h2 className="section-title">Lo que más piden</h2>
            <p className="text-[13px] text-muted-foreground">
              Personas con solicitud abierta, hasta 50 cursos
            </p>
            {courseGroups.length ? (
              <ul className="demand-list">
                {courseGroups.map((c) => (
                  <li key={c.course_id}>
                    <Link
                      href={scopedHref({
                        courseId: c.course_id,
                        openOnly: true,
                      })}
                    >
                      <span>{c.title}</span>
                      <strong>
                        {c.people_count}
                        <span className="sr-only">
                          {Number(c.people_count) === 1 ? " persona" : " personas"}
                        </span>
                      </strong>
                    </Link>
                  </li>
                ))}
              </ul>
            ) : (
              <p className="mt-2 text-muted-foreground">
                Todavía no hay solicitudes abiertas de cursos del catálogo.
              </p>
            )}
          </section>
          <section>
            <h2 className="section-title">Temas fuera del catálogo</h2>
            <p className="text-[13px] text-muted-foreground">
              Hasta 50 temas; revisa los nombres parecidos
            </p>
            {topics.length ? (
              <ul className="demand-list">
                {topics.map((t) => (
                  <li key={t.topic}>
                    <Link
                      href={scopedHref({
                        topic: t.topic,
                        outside: true,
                        openOnly: true,
                      })}
                    >
                      <span>{t.topic}</span>
                      <strong>
                        {t.people_count}
                        <span className="sr-only">
                          {Number(t.people_count) === 1 ? " persona" : " personas"}
                        </span>
                      </strong>
                    </Link>
                  </li>
                ))}
              </ul>
            ) : (
              <p className="mt-2 text-muted-foreground">
                Nadie ha pedido un tema fuera del catálogo.
              </p>
            )}
          </section>
        </aside>
      )}
      </div>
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
      <Card className="is-narrow space-y-5">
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
                  <p className="break-words text-muted-foreground">
                    {p.phone_e164} {p.email}
                  </p>
                </li>
              ))}
            </ul>
          ) : (
            <p className="text-sm text-muted-foreground">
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
      <PageHeading
        title={item.person.full_name}
        description={
          (item.course?.title ?? item.requested_topic ?? "Sin tema") +
          ", " +
          (interestStatusLabels[item.status] ?? item.status).toLowerCase()
        }
      />
      <div className="detail-columns is-even">
        <Card className="space-y-5">
          <h2>Datos de la solicitud</h2>
          <dl className="space-y-3">
            <div>
              <dt className="text-muted-foreground">Periodo solicitado</dt>
              <dd>{periodLabel(item.period_month)}</dd>
            </div>
            {item.edition_id && (
              <div>
                <dt className="text-muted-foreground">Edición vinculada</dt>
                <dd>
                  <Link
                    className="text-link"
                    href={"/admin/ediciones/" + item.edition_id}
                  >
                    {editions.find((e) => e.id === item.edition_id)?.label ??
                      "Consultar edición"}
                  </Link>
                </dd>
              </div>
            )}
            <div>
              <dt className="text-muted-foreground">Contacto</dt>
              <dd className="break-words">
                {item.person.phone_e164 ?? "Sin teléfono"}
                <br />
                {item.person.email ?? "Sin correo"}
              </dd>
            </div>
            <div>
              <dt className="text-muted-foreground">Tema original</dt>
              <dd>
                {item.requested_topic ?? "Curso seleccionado del catálogo"}
              </dd>
            </div>
            <div>
              <dt className="text-muted-foreground">Horario y nivel preferidos</dt>
              <dd>
                {item.preferred_schedule ?? "Sin horario indicado"},{" "}
                {item.preferred_level ?? "sin nivel indicado"}
              </dd>
            </div>
            <div>
              <dt className="text-muted-foreground">Primera consulta</dt>
              <dd>
                {date(item.created_at)}, {channelLabel(item.source)}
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
            <h2 className="section-title">
              Revisar y vincular a un curso
            </h2>
            <p className="text-sm leading-6 text-muted-foreground">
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
            <h2 className="section-title">Curso del catálogo</h2>
            <p className="text-sm leading-6 text-muted-foreground">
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
        <p className="text-xs text-muted-foreground">
          Hasta las 100 consultas y vinculaciones más recientes, de la más nueva
          a la más antigua.
        </p>
        <ol className="divide-y divide-border">
          {events.map((e) => (
            <li key={e.id} className="space-y-2 py-4">
              <p className="text-sm font-medium">
                {eventLabels[e.event_type] ?? e.event_type}
              </p>
              <p className="text-xs text-muted-foreground">
                {date(e.occurred_at)}
                {e.channel ? ", " + channelLabel(e.channel) : ""}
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
