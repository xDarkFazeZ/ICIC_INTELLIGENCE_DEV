import { Suspense } from "react";
import { HoursChart } from "./hours-chart";
import {
  TableHeader,
  TableBody,
  TableRow,
  TableHead,
  TableCell,
} from "@/components/ui/table";
import Link from "next/link";
import { io } from "next/cache";
import { unstable_rethrow } from "next/navigation";
import { ChevronRight } from "lucide-react";
import { Card } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { PageHeading } from "@/components/ui/page-heading";
import { Input } from "@/components/ui/input";
import { DataTable } from "@/components/ui/data-table";
import { BarraCupo, LeyendaCupo } from "@/components/icic/barra-cupo";
import { Estado } from "@/components/icic/estado";
import { isMonth, periodLabel } from "@/lib/period";
import {
  CALENDAR_TIME_ZONE,
  DEFAULT_PLANNING_MONTH,
  dateKey,
  timeLabel,
} from "@/modules/calendar/model";
import { getAdministrativeCalendar } from "@/modules/calendar/server/repository";
import { getDashboardSnapshot } from "../server/repository";
import "./dashboard.css";

const shortDate = (date: string) =>
  new Intl.DateTimeFormat("es-MX", {
    day: "numeric",
    month: "short",
    timeZone: "UTC",
  }).format(new Date(date + "T12:00:00Z"));
const dateRange = (start: string | null, end: string | null) =>
  !start
    ? "Sin fechas"
    : end && end !== start
      ? shortDate(start) + " al " + shortDate(end)
      : shortDate(start);
const plural = (n: number, one: string, many: string) =>
  n + " " + (n === 1 ? one : many);

export function DashboardLoading() {
  return (
    <div role="status" className="space-y-3">
      <p className="text-muted-foreground">Cargando pendientes…</p>
      {Array.from({ length: 5 }, (_, i) => (
        <div key={i} aria-hidden="true" className="h-14 animate-pulse rounded-md bg-muted" />
      ))}
    </div>
  );
}

async function TodaySessions() {
  let sessions;
  try {
    await io();
    const today = dateKey(new Date());
    sessions = (
      await getAdministrativeCalendar(today.slice(0, 7))
    ).events.filter(
      (s) => dateKey(s.starts_at) === today && s.status !== "cancelada",
    );
  } catch (error) {
    unstable_rethrow(error);
    return <p role="alert" className="mt-3">No se pudieron consultar las sesiones de hoy.</p>;
  }
  if (!sessions.length)
    return <p className="mt-3 text-muted-foreground">Hoy no hay sesiones.</p>;
  return (
    <ul className="agenda-list">
      {sessions.map((s) => (
        <li key={s.id}>
          <time dateTime={s.starts_at}>
            {timeLabel(s.starts_at)}
            <small>{timeLabel(s.ends_at)}</small>
          </time>
          <span>
            <Link href={s.href} className="font-medium hover:underline">{s.title}</Link>
            <small>{s.location ?? "Sin ubicación"}</small>
          </span>
        </li>
      ))}
    </ul>
  );
}

export async function LiveDashboard({
  searchParams,
}: {
  searchParams: Promise<Record<string, string | string[] | undefined>>;
}) {
  let view;
  try {
    const q = await searchParams,
      month =
        typeof q.periodo === "string" ? q.periodo : DEFAULT_PLANNING_MONTH;
    if (!isMonth(month)) throw new Error("INVALID_PERIOD");
    view = { ...(await getDashboardSnapshot(month)), month };
    // The clock must be read per request, not while prefetching.
    await io();
  } catch (e) {
    unstable_rethrow(e);
    return (
      <Card role="alert" className="space-y-4">
        <h1 className="text-xl font-semibold">
          No pudimos consultar la operación
        </h1>
        <p className="text-sm text-muted-foreground">
          Revisa el periodo o vuelve a intentar la consulta.
        </p>
        <Button asChild variant="outline">
          <Link href="/admin/dashboard">Volver al inicio</Link>
        </Button>
      </Card>
    );
  }
  const { month, editions, demand, review, activity, sessions } = view;
  const now = new Date();
  const todayLabel = new Intl.DateTimeFormat("es-MX", {
    weekday: "long",
    day: "numeric",
    month: "long",
    timeZone: CALENDAR_TIME_ZONE,
  })
    .format(now)
    .replace(",", "");
  const query = "?periodo=" + month,
    editionHref = "/admin/ediciones" + query,
    period = periodLabel(month);
  const pending = demand.reduce((n, c) => n + Number(c.people_count), 0),
    confirmed = demand.reduce((n, c) => n + Number(c.confirmed_count), 0);
  const tasks = [
    {
      count: review,
      title: "Contactos del portal por revisar",
      detail: "Confirma a quién corresponde cada solicitud",
      href: "/admin/solicitudes/portal",
    },
    {
      count: editions.filter((e) => e.facilitator_status !== "confirmado")
        .length,
      title: "Ediciones sin responsable confirmado",
      detail: "Falta confirmar instructor o ponentes en " + period,
      href: editionHref,
    },
    {
      count: editions.filter((e) => !e.location_confirmed).length,
      title: "Ediciones sin ubicación confirmada",
      detail: "Falta confirmar aula o enlace en " + period,
      href: editionHref,
    },
    {
      count: pending,
      title: "Intereses sin inscripción",
      detail: "Pidieron un curso de " + period + " y todavía no se preinscriben",
      href: "/admin/solicitudes" + query,
    },
  ].filter((t) => t.count > 0);
  const upcoming = sessions
    .filter((s) => new Date(s.ends_at) >= now)
    .slice(0, 4);
  return (
    <>
      <PageHeading title={todayLabel} />
      <div className="detail-columns">
        <div className="space-y-10">
          <section aria-labelledby="tasks-title">
            <h2 id="tasks-title" className="section-title">Por atender</h2>
            {tasks.length ? (
              <ul className="task-list">
                {tasks.map((t) => (
                  <li key={t.title}>
                    <Link href={t.href}>
                      <strong>{t.count}</strong>
                      <span>
                        {t.title}
                        <small>{t.detail}</small>
                      </span>
                      <ChevronRight aria-hidden="true" />
                    </Link>
                  </li>
                ))}
              </ul>
            ) : (
              <p className="mt-2 text-muted-foreground">No hay pendientes.</p>
            )}
          </section>
          <section aria-labelledby="worklist-title">
            <div className="section-head items-end!">
              <div>
                <h2 id="worklist-title" className="section-title">
                  Ediciones de {period}
                </h2>
                <p className="text-[13px] text-muted-foreground">
                  {plural(editions.length, "edición", "ediciones")},{" "}
                  {plural(sessions.length, "sesión", "sesiones")},{" "}
                  <Link className="text-link" href={"/admin/inscripciones?filtro=confirmada&q=" + month}>
                    {plural(confirmed, "inscrito", "inscritos")}
                  </Link>
                </p>
              </div>
              <form
                action="/admin/dashboard"
                method="get"
                className="flex items-center gap-2"
              >
                <label htmlFor="dashboard-period" className="sr-only">Mes</label>
                <Input
                  id="dashboard-period"
                  name="periodo"
                  type="month"
                  defaultValue={month}
                  min="2000-01"
                  max="2099-12"
                  required
                  className="w-36"
                />
                <Button variant="outline" type="submit">Ver mes</Button>
              </form>
            </div>
            {editions.length ? (
              <>
                <div className="mt-3">
                  <DataTable label={"Ediciones de " + period}>
                    <TableHeader>
                      <TableRow>
                        <TableHead>Curso</TableHead>
                        <TableHead className="max-md:hidden">Fechas</TableHead>
                        <TableHead className="max-md:hidden">Responsable</TableHead>
                        <TableHead>Cupo</TableHead>
                      </TableRow>
                    </TableHeader>
                    <TableBody>
                      {editions.map((e) => (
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
                              <span className="md:hidden">, {dateRange(e.start_date, e.end_date)}</span>
                            </span>
                          </TableCell>
                          <TableCell className="whitespace-nowrap max-md:hidden">
                            {dateRange(e.start_date, e.end_date)}
                            <span className="row-meta">
                              {plural(e.sessions.length, "sesión", "sesiones")}
                            </span>
                          </TableCell>
                          <TableCell className="max-md:hidden">
                            {e.facilitator_name ?? (
                              <span className="text-muted-foreground">Falta asignar</span>
                            )}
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
                </div>
                <div className="section-head mt-3">
                  <LeyendaCupo />
                  <Link href={editionHref} className="text-link">Ver ediciones del mes</Link>
                </div>
              </>
            ) : (
              <div className="empty-state">
                <h3>Todavía no hay ediciones en {period}</h3>
                <p>Elige otro mes o programa un grupo de un curso del catálogo.</p>
                <Button asChild variant="outline">
                  <Link href={"/admin/ediciones/nueva?periodo=" + month}>Programar edición</Link>
                </Button>
              </div>
            )}
          </section>
          <section aria-labelledby="activity-heading">
            <div className="section-head">
              <h2 id="activity-heading" className="section-title">
                Últimas solicitudes del portal
              </h2>
              <Link href="/admin/solicitudes/portal" className="text-link">Revisar bandeja</Link>
            </div>
            {activity.length ? (
              <ul className="mt-2 divide-y divide-border border-y border-border">
                {activity.map((a) => (
                  <li key={a.request_id} className="flex flex-wrap items-center justify-between gap-x-4 gap-y-1 py-3">
                    <div className="min-w-0">
                      <Link
                        className="font-medium hover:underline"
                        href={
                          a.interest_id
                            ? "/admin/solicitudes/" + a.interest_id
                            : "/admin/solicitudes/portal"
                        }
                      >
                        {editions.find((e) => e.id === a.edition_id)
                          ?.course_title ?? "Solicitud de interés"}
                      </Link>
                      <time dateTime={a.created_at} className="row-meta block text-[13px] text-muted-foreground">
                        {new Intl.DateTimeFormat("es-MX", {
                          dateStyle: "medium",
                          timeStyle: "short",
                          timeZone: CALENDAR_TIME_ZONE,
                        }).format(new Date(a.created_at))}
                      </time>
                    </div>
                    <Estado dominio="portal" valor={a.state} />
                  </li>
                ))}
              </ul>
            ) : (
              <p className="mt-2 text-muted-foreground">
                El portal no ha enviado solicitudes para {period}.
              </p>
            )}
          </section>
        </div>
        <aside aria-label="Sesiones" className="space-y-10">
          <section aria-labelledby="today-title">
            <h2 id="today-title" className="section-title">Sesiones de hoy</h2>
            <Suspense fallback={<p role="status" className="mt-3 text-muted-foreground">Consultando…</p>}>
              <TodaySessions />
            </Suspense>
          </section>
          <section aria-labelledby="sessions-title">
            <h2 id="sessions-title" className="section-title">Próximas en {period}</h2>
            {upcoming.length ? (
              <ul className="agenda-list">
                {upcoming.map((s) => (
                  <li key={s.id}>
                    <time dateTime={s.starts_at}>
                      {shortDate(dateKey(s.starts_at))}
                      <small>{timeLabel(s.starts_at)}</small>
                    </time>
                    <span>
                      <Link className="font-medium hover:underline" href={"/admin/ediciones/" + s.edition_id}>
                        {s.title}
                      </Link>
                      <small>
                        {s.location
                          ? s.location + (s.location_confirmed ? "" : ", por confirmar")
                          : "Sin ubicación"}
                      </small>
                    </span>
                  </li>
                ))}
              </ul>
            ) : (
              <p className="mt-3 text-muted-foreground">No quedan sesiones en este mes.</p>
            )}
            <Link href={"/admin/calendario" + query} className="text-link mt-4 inline-block">
              Ver calendario del mes
            </Link>
          </section>
        </aside>
      </div>
      <Suspense fallback={<p role="status" className="text-muted-foreground">Calculando horas-hombre…</p>}>
        <HoursChart month={month} />
      </Suspense>
    </>
  );
}
