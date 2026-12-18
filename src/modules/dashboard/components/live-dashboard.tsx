import {
  TableHeader,
  TableBody,
  TableRow,
  TableHead,
  TableCell,
} from "@/components/ui/table";
import Link from "next/link";
import { unstable_rethrow } from "next/navigation";
import { ArrowRight, Plus } from "lucide-react";
import { Card } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { PageHeading } from "@/components/ui/page-heading";
import { Input } from "@/components/ui/input";
import { StatusBadge } from "@/components/ui/status-badge";
import { DataTable } from "@/components/ui/data-table";
import { isMonth, periodLabel } from "@/lib/period";
import { DEFAULT_PLANNING_MONTH, timeLabel } from "@/modules/calendar/model";
import { getDashboardSnapshot } from "../server/repository";
import "./dashboard.css";

const shortDate = (date: string | null) =>
  date
    ? new Intl.DateTimeFormat("es-MX", {
        day: "numeric",
        month: "short",
        timeZone: "UTC",
      }).format(new Date(date + "T12:00:00Z"))
    : "Por definir";
export function DashboardLoading() {
  return (
    <div role="status" className="operations-loading">
      <p>Cargando operación…</p>
      <div className="loading-metrics" aria-hidden="true">
        {Array.from({ length: 4 }, (_, i) => (
          <span key={i} />
        ))}
      </div>
      <div className="loading-table" aria-hidden="true" />
    </div>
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
    view = {
      ...(await getDashboardSnapshot(month)),
      month,
      demandView: q.vista === "demanda",
    };
  } catch (e) {
    unstable_rethrow(e);
    return (
      <Card role="alert" className="space-y-4">
        <h1 className="text-xl font-semibold">
          No pudimos consultar la operación
        </h1>
        <p className="text-sm text-muted">
          Revisa el periodo o vuelve a intentar la consulta.
        </p>
        <Button asChild variant="outline">
          <Link href="/admin/dashboard">Volver al dashboard</Link>
        </Button>
      </Card>
    );
  }
  const {
    month,
    editions,
    demand,
    plan,
    review,
    activity,
    sessions,
    demandView,
  } = view;
  const query = "?periodo=" + month,
    editionHref = "/admin/ediciones" + query;
  const pending = demand.reduce((n, c) => n + Number(c.people_count), 0),
    confirmed = demand.reduce((n, c) => n + Number(c.confirmed_count), 0);
  const target = plan ? plan.institutional_target + plan.demand_target : null;
  const metrics = [
    {
      label: "Ediciones en el plan",
      value: editions.length,
      note: target ? "Meta mensual: " + target : "Periodo seleccionado",
      href: editionHref,
    },
    {
      label: "Intereses pendientes",
      value: pending,
      note: "Por curso y periodo",
      href: "/admin/solicitudes" + query,
    },
    {
      label: "Confirmaciones",
      value: confirmed,
      note: "Personas por curso y periodo",
      href: "/admin/solicitudes" + query,
    },
    {
      label: "Contactos por revisar",
      value: review,
      note: "Solicitudes del portal",
      href: "/admin/solicitudes/portal",
    },
  ];
  const priorities = [
    {
      label: "Responsables",
      count: editions.filter((e) => e.facilitator_status !== "confirmado")
        .length,
      detail: "Por confirmar",
    },
    {
      label: "Ubicaciones",
      count: editions.filter((e) => !e.location_confirmed).length,
      detail: "Por confirmar",
    },
    {
      label: "Cupos máximos",
      count: editions.filter((e) => e.capacity === null).length,
      detail: "Por definir",
    },
  ];
  return (
    <div className="operations">
      <PageHeading
        title="Operación"
        description={
          "Resumen de " +
          periodLabel(month) +
          ". Planeación y seguimiento de capacitación."
        }
        action={
          <div className="operations-tools">
            <form
              action="/admin/dashboard"
              method="get"
              className="period-control"
            >
              <label htmlFor="dashboard-period">Periodo</label>
              <Input
                id="dashboard-period"
                name="periodo"
                type="month"
                defaultValue={month}
                min="2000-01"
                max="2099-12"
                required
              />
              {demandView && (
                <input type="hidden" name="vista" value="demanda" />
              )}
              <Button
                variant="outline"
                size="icon"
                type="submit"
                aria-label="Aplicar periodo"
              >
                <ArrowRight aria-hidden="true" />
              </Button>
            </form>
            <Button asChild>
              <Link href="/admin/ediciones/nueva">
                <Plus aria-hidden="true" />
                Nueva edición
              </Link>
            </Button>
          </div>
        }
      />
      <div className="operations-metrics" aria-label="Resumen del periodo">
        {metrics.map((m) => (
          <Link key={m.label} href={m.href}>
            <span className="metric-label">{m.label}</span>
            <strong>{m.value}</strong>
            <span className="metric-context">{m.note}</span>
          </Link>
        ))}
      </div>
      <div className="operations-layout">
        <div className="operations-main">
          <section className="work-surface" aria-labelledby="worklist-title">
            <div className="work-surface-heading">
              <div>
                <h2 id="worklist-title">
                  {demandView ? "Demanda del plan" : "Ediciones del mes"}
                </h2>
                <span>
                  {demandView
                    ? demand.length + " cursos"
                    : editions.length +
                      " ediciones · " +
                      sessions.length +
                      " sesiones"}
                </span>
              </div>
              <Link
                href={demandView ? "/admin/solicitudes" + query : editionHref}
              >
                Ver todas
                <ArrowRight aria-hidden="true" />
              </Link>
            </div>
            <nav className="view-tabs" aria-label="Vistas del tablero">
              <Link
                href={"/admin/dashboard" + query}
                aria-current={!demandView ? "page" : undefined}
              >
                Programación
              </Link>
              <Link
                href={"/admin/dashboard" + query + "&vista=demanda"}
                aria-current={demandView ? "page" : undefined}
              >
                Demanda por curso
              </Link>
            </nav>
            {demandView ? (
              demand.length ? (
                <DataTable
                  label={"Demanda por curso de " + periodLabel(month)}
                  className="operations-demand-table"
                >
                  <TableHeader>
                    <TableRow>
                      <TableHead>Curso</TableHead>
                      <TableHead className="numeric">Interesados</TableHead>
                      <TableHead className="numeric">Preinscritos</TableHead>
                      <TableHead className="numeric">Confirmados</TableHead>
                    </TableRow>
                  </TableHeader>
                  <TableBody>
                    {demand.map((c) => (
                      <TableRow key={c.course_id}>
                        <TableCell>
                          <Link
                            className="row-title"
                            href={
                              "/admin/solicitudes?curso_id=" +
                              c.course_id +
                              "&periodo=" +
                              month
                            }
                          >
                            {c.title}
                          </Link>
                        </TableCell>
                        <TableCell className="numeric">
                          {Number(c.people_count)}
                        </TableCell>
                        <TableCell className="numeric">
                          {Number(c.preinscribed_count)}
                        </TableCell>
                        <TableCell className="numeric">
                          {Number(c.confirmed_count)}
                        </TableCell>
                      </TableRow>
                    ))}
                  </TableBody>
                </DataTable>
              ) : (
                <div className="empty-state">
                  <h3>Sin demanda en este plan</h3>
                  <p>
                    La demanda aparecerá al registrar intereses para los cursos
                    del periodo.
                  </p>
                </div>
              )
            ) : editions.length ? (
              <DataTable
                label={"Ediciones de " + periodLabel(month)}
                className="operations-editions-table"
              >
                <TableHeader>
                  <TableRow>
                    <TableHead>Capacitación</TableHead>
                    <TableHead>Programación</TableHead>
                    <TableHead>Estado</TableHead>
                    <TableHead className="numeric">Cupo</TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {editions.map((e) => (
                    <TableRow key={e.id}>
                      <TableCell>
                        <Link
                          className="row-title"
                          href={"/admin/ediciones/" + e.id}
                        >
                          {e.course_title}
                        </Link>
                        <span className="row-meta">
                          {e.activity_type === "charla" ? "Charla" : "Curso"} ·{" "}
                          {e.label ?? "Edición sin nombre"}
                        </span>
                      </TableCell>
                      <TableCell>
                        <span className="whitespace-nowrap">
                          {shortDate(e.start_date)}
                          {e.end_date && e.end_date !== e.start_date
                            ? " — " + shortDate(e.end_date)
                            : ""}
                        </span>
                        <span className="row-meta">
                          {e.sessions.length}{" "}
                          {e.sessions.length === 1 ? "sesión" : "sesiones"}
                        </span>
                      </TableCell>
                      <TableCell>
                        <StatusBadge status={e.status} />
                      </TableCell>
                      <TableCell className="numeric">
                        {e.capacity ?? "Por definir"}
                        <span className="row-meta">
                          Mínimo {e.min_participants}
                        </span>
                      </TableCell>
                    </TableRow>
                  ))}
                </TableBody>
              </DataTable>
            ) : (
              <div className="empty-state">
                <h3>Sin ediciones en este periodo</h3>
                <p>
                  Selecciona otro mes o prepara una edición de un curso
                  existente.
                </p>
                <Button asChild variant="outline">
                  <Link href="/admin/ediciones/nueva">Nueva edición</Link>
                </Button>
              </div>
            )}
            <div className="work-surface-footer">
              {demandView ? (
                <p>
                  Una persona cuenta una vez por curso y periodo. Interés,
                  preinscripción y confirmación son estados distintos.
                </p>
              ) : (
                <p>
                  Los borradores aún requieren revisión. Registrar interés no
                  confirma una inscripción.
                </p>
              )}
            </div>
          </section>
          <section
            className="work-surface activity-surface"
            aria-labelledby="activity-heading"
          >
            <div className="work-surface-heading">
              <div>
                <h2 id="activity-heading">Actividad del portal</h2>
                <span>Últimas solicitudes del periodo</span>
              </div>
              <Link href="/admin/solicitudes/portal">
                Revisar bandeja
                <ArrowRight aria-hidden="true" />
              </Link>
            </div>
            {activity.length ? (
              <ul className="activity-list">
                {activity.map((a) => (
                  <li key={a.request_id}>
                    <div>
                      <Link
                        href={
                          a.interest_id
                            ? "/admin/solicitudes/" + a.interest_id
                            : "/admin/solicitudes/portal"
                        }
                      >
                        {editions.find((e) => e.id === a.edition_id)
                          ?.course_title ?? "Solicitud de interés"}
                      </Link>
                      <time dateTime={a.created_at}>
                        {new Intl.DateTimeFormat("es-MX", {
                          dateStyle: "medium",
                          timeStyle: "short",
                          timeZone: "America/Mexico_City",
                        }).format(new Date(a.created_at))}
                      </time>
                    </div>
                    <StatusBadge status={a.state} />
                  </li>
                ))}
              </ul>
            ) : (
              <div className="activity-empty">
                <span className="activity-empty-mark" aria-hidden="true" />
                <div>
                  <h3>Aún no hay solicitudes</h3>
                  <p>
                    Los registros de interés recibidos desde el portal
                    aparecerán aquí.
                  </p>
                  <Link href="/admin/solicitudes/nueva">
                    Registrar interés desde administración
                  </Link>
                </div>
              </div>
            )}
          </section>
        </div>
        <aside className="operations-rail" aria-label="Planeación y pendientes">
          <section
            className="rail-section monthly-goal"
            aria-labelledby="monthly-goal-title"
          >
            <h2 id="monthly-goal-title">Meta del mes</h2>
            {target && target > 0 ? (
              <>
                <div className="goal-value">
                  <strong>{editions.length}</strong>
                  <span>/ {target} ediciones</span>
                </div>
                <progress
                  value={Math.min(editions.length, target)}
                  max={target}
                  aria-label="Ediciones preparadas respecto a la meta mensual"
                />
                <p>
                  {plan!.institutional_target} institucionales y{" "}
                  {plan!.demand_target} por demanda.
                </p>
                <span className="goal-note">
                  {Math.round((editions.length / target) * 100)}% de la meta de
                  programación
                </span>
              </>
            ) : (
              <p>No hay una meta configurada para este periodo.</p>
            )}
            <Link href={editionHref}>
              Consultar el plan
              <ArrowRight aria-hidden="true" />
            </Link>
          </section>
          <section className="rail-section" aria-labelledby="ready-title">
            <div className="rail-heading">
              <h2 id="ready-title">Antes de abrir un grupo</h2>
              <span>
                {editions.filter((e) => e.status === "borrador").length}{" "}
                borradores
              </span>
            </div>
            <ul className="readiness-list">
              {priorities.map((p) => (
                <li key={p.label}>
                  <Link href={editionHref}>
                    <span>
                      {p.label}
                      <small>{p.detail}</small>
                    </span>
                    <strong>{p.count}</strong>
                  </Link>
                </li>
              ))}
            </ul>
            <p className="rail-footnote">
              Una edición puede tener más de un dato pendiente.
            </p>
          </section>
          <section className="rail-section" aria-labelledby="sessions-title">
            <div className="rail-heading">
              <h2 id="sessions-title">Sesiones del periodo</h2>
              <Link
                aria-label="Ver calendario del periodo"
                href={"/admin/calendario" + query}
              >
                <ArrowRight aria-hidden="true" />
              </Link>
            </div>
            <ul className="session-preview">
              {sessions.slice(0, 3).map((s) => (
                <li key={s.id}>
                  <Link href={"/admin/ediciones/" + s.edition_id}>
                    <time dateTime={s.starts_at}>
                      {new Intl.DateTimeFormat("es-MX", {
                        day: "2-digit",
                        month: "short",
                        timeZone: "America/Mexico_City",
                      }).format(new Date(s.starts_at))}
                    </time>
                    <span>
                      {s.title}
                      <small>
                        {timeLabel(s.starts_at)}–{timeLabel(s.ends_at)} ·{" "}
                        {s.location ?? "Sede por confirmar"}
                        {s.location && !s.location_confirmed
                          ? " (por confirmar)"
                          : ""}
                      </small>
                    </span>
                  </Link>
                </li>
              ))}
            </ul>
            {!sessions.length && (
              <p className="rail-footnote">
                No hay sesiones registradas en este mes.
              </p>
            )}
          </section>
        </aside>
      </div>
    </div>
  );
}
