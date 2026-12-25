import { Suspense } from "react";
import { DashboardMetrics, MetricsLoading } from "./metrics";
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
import { BarraCupo } from "@/components/icic/barra-cupo";
import { Estado } from "@/components/icic/estado";
import { interestListHref } from "@/modules/interests/list-query";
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
const number = new Intl.NumberFormat("es-MX", { maximumFractionDigits: 1 });

export function DashboardLoading() {
  return <MetricsLoading />;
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
    return <p role="alert">No se pudieron consultar las sesiones de hoy.</p>;
  }
  if (!sessions.length)
    return <p className="text-muted-foreground">Hoy no hay sesiones.</p>;
  return (
    <ul className="timeline">
      {sessions.map((s) => (
        <li key={s.id}>
          <Link href={s.href}>{s.title}</Link>
          <small>{timeLabel(s.starts_at)} a {timeLabel(s.ends_at)}, {s.location ?? "sin ubicación"}</small>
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
  const pending = demand.reduce((n, c) => n + Number(c.people_count), 0);
  const tasks = [
    {
      count: review,
      title: "Contactos del portal por revisar",
      href: "/admin/solicitudes/portal",
    },
    {
      count: editions.filter((e) => e.facilitator_status !== "confirmado")
        .length,
      title: "Ediciones sin responsable confirmado",
      href: editionHref,
    },
    {
      count: editions.filter((e) => !e.location_confirmed).length,
      title: "Ediciones sin ubicación confirmada",
      href: editionHref,
    },
    {
      count: pending,
      title: "Intereses sin inscripción",
      href: "/admin/solicitudes" + query,
    },
  ].filter((t) => t.count > 0);
  const upcoming = sessions
    .filter((s) => new Date(s.ends_at) >= now)
    .slice(0, 4);
  const wanted = demand
    .filter((c) => Number(c.people_count) > 0)
    .sort((a, b) => Number(b.people_count) - Number(a.people_count))
    .slice(0, 6);
  const most = Number(wanted[0]?.people_count ?? 1);
  const hoursOf = (list: { starts_at: string; ends_at: string }[]) =>
    list.reduce((n, x) => n + (Date.parse(x.ends_at) - Date.parse(x.starts_at)) / 3600000, 0);
  return (
    <>
      <PageHeading
        title="Inicio"
        description={todayLabel.replace(/^./, (c) => c.toUpperCase())}
        action={
          <form action="/admin/dashboard" method="get" className="flex items-center gap-2">
            <label htmlFor="dashboard-period" className="sr-only">Mes de los grupos</label>
            <Input
              id="dashboard-period"
              name="periodo"
              type="month"
              defaultValue={month}
              min="2000-01"
              max="2099-12"
              required
              className="w-44 bg-card"
            />
            <Button type="submit">Ver mes</Button>
          </form>
        }
      />
      <Suspense key={month} fallback={<MetricsLoading />}>
        <DashboardMetrics month={month} />
      </Suspense>
      <div className="dash-main">
        <section className="collection-surface" aria-labelledby="worklist-title">
          <div className="section-head">
            <h2 id="worklist-title" className="section-title">Grupos de {period}</h2>
            <Link href={editionHref} className="text-link">Ver ediciones</Link>
          </div>
          {editions.length ? (
            <DataTable label={"Grupos de " + period}>
              <TableHeader>
                <TableRow>
                  <TableHead>Curso</TableHead>
                  <TableHead className="max-md:hidden">Fechas</TableHead>
                  <TableHead>Inscritos</TableHead>
                  <TableHead className="numeric max-md:hidden">Horas</TableHead>
                  <TableHead className="numeric max-md:hidden">Horas-hombre</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {editions.map((e) => {
                  const hours = hoursOf(e.sessions);
                  return (
                    <TableRow key={e.id}>
                      <TableCell>
                        <Link className="row-title is-cover" href={"/admin/ediciones/" + e.id}>
                          {e.course_title}
                        </Link>
                        <span className="row-meta">
                          {e.label ?? "Grupo sin nombre"},{" "}
                          {e.facilitator_name ?? "falta asignar responsable"}
                        </span>
                        <span className="row-meta md:hidden">{dateRange(e.start_date, e.end_date)}</span>
                      </TableCell>
                      <TableCell className="whitespace-nowrap max-md:hidden">
                        {dateRange(e.start_date, e.end_date)}
                      </TableCell>
                      <TableCell className="w-40">
                        <BarraCupo
                          confirmados={e.confirmed}
                          preinscritos={e.preinscribed}
                          minimo={e.min_participants}
                          cupo={e.capacity}
                          className="w-36 max-md:w-32"
                        />
                      </TableCell>
                      <TableCell className="numeric max-md:hidden">
                        {hours ? number.format(hours) : <span className="text-muted-foreground">Sin horario</span>}
                      </TableCell>
                      <TableCell className="numeric font-semibold max-md:hidden">
                        {hours ? number.format(hours * e.confirmed) : ""}
                      </TableCell>
                    </TableRow>
                  );
                })}
              </TableBody>
            </DataTable>
          ) : (
            <div className="empty-state">
              <h3>Todavía no hay grupos en {period}</h3>
              <p>Elige otro mes o programa el primero.</p>
              <Button asChild variant="outline">
                <Link href={"/admin/ediciones/nueva?periodo=" + month}>Programar edición</Link>
              </Button>
            </div>
          )}
        </section>
        <section className="panel" aria-labelledby="tasks-title">
          <h2 id="tasks-title">Por atender</h2>
          {tasks.length ? (
            <ul className="task-list">
              {tasks.map((t) => (
                <li key={t.title}>
                  <Link href={t.href}>
                    <strong>{t.count}</strong>
                    <span>{t.title}</span>
                    <ChevronRight aria-hidden="true" />
                  </Link>
                </li>
              ))}
            </ul>
          ) : (
            <p className="text-muted-foreground">Todo está al día.</p>
          )}
        </section>
      </div>
      <div className="grid items-start gap-5 md:grid-cols-2 xl:grid-cols-3">
        <section className="panel" aria-labelledby="wanted-title">
          <h2 id="wanted-title">Interés por curso en {period}</h2>
          {wanted.length ? (
            <ul className="meter-list">
              {wanted.map((c) => (
                <li key={c.course_id}>
                  <Link href={interestListHref({ courseId: c.course_id, openOnly: true, period: month })}>
                    <span>{c.title}</span>
                    <strong>{c.people_count}<span className="sr-only"> personas</span></strong>
                  </Link>
                  <div className="meter" aria-hidden="true"><span style={{ width: Number(c.people_count) * 100 / most + "%" }} /></div>
                </li>
              ))}
            </ul>
          ) : <p className="text-muted-foreground">Nadie tiene un interés pendiente en estos cursos.</p>}
        </section>
        <section className="panel" aria-labelledby="sessions-title">
          <div className="section-head">
            <h2 id="sessions-title" className="section-title">Sesiones</h2>
            <Link href={"/admin/calendario" + query} className="text-link">Ver calendario</Link>
          </div>
          <h3 className="mb-3 font-semibold">Hoy</h3>
          <Suspense fallback={<p role="status" className="text-muted-foreground">Consultando…</p>}>
            <TodaySessions />
          </Suspense>
          {upcoming.length > 0 && (
            <>
              <h3 className="mt-6 mb-3 font-semibold">Próximas</h3>
              <ul className="timeline">
                {upcoming.map((s) => (
                  <li key={s.id}>
                    <Link href={"/admin/ediciones/" + s.edition_id}>{s.title}</Link>
                    <small>
                      {shortDate(dateKey(s.starts_at))}, {timeLabel(s.starts_at)}.{" "}
                      {s.location ? s.location + (s.location_confirmed ? "" : ", por confirmar") : "Sin ubicación"}
                    </small>
                  </li>
                ))}
              </ul>
            </>
          )}
        </section>
        <section className="panel" aria-labelledby="activity-title">
          <div className="section-head">
            <h2 id="activity-title" className="section-title">Solicitudes del portal</h2>
            <Link href="/admin/solicitudes/portal" className="text-link">Revisar bandeja</Link>
          </div>
          {activity.length ? (
            <ul className="timeline">
              {activity.map((a) => (
                <li key={a.request_id}>
                  <Link href={a.interest_id ? "/admin/solicitudes/" + a.interest_id : "/admin/solicitudes/portal"}>
                    {editions.find((e) => e.id === a.edition_id)?.course_title ?? "Solicitud de interés"}
                  </Link>
                  <small>
                    <time dateTime={a.created_at}>
                      {new Intl.DateTimeFormat("es-MX", {
                        dateStyle: "medium",
                        timeStyle: "short",
                        timeZone: CALENDAR_TIME_ZONE,
                      }).format(new Date(a.created_at))}
                    </time>
                  </small>
                  <Estado dominio="portal" valor={a.state} className="mt-1" />
                </li>
              ))}
            </ul>
          ) : (
            <p className="text-muted-foreground">El portal no ha enviado solicitudes para {period}.</p>
          )}
        </section>
      </div>
    </>
  );
}
