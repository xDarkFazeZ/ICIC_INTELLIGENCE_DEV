"use client";
import Link from "next/link";
import {
  useMemo,
  useRef,
  useState,
  useTransition,
  type KeyboardEvent,
} from "react";
import { useRouter } from "next/navigation";
import {
  CalendarDays,
  ChevronLeft,
  ChevronRight,
  Clock3,
  LayoutGrid,
  List,
  MapPin,
  ArrowRight,
} from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input, Select } from "@/components/ui/input";
import { StatusBadge } from "@/components/ui/status-badge";
import { periodLabel, isMonth } from "@/lib/period";
import { cn } from "@/lib/utils";
import {
  addDays,
  dateKey,
  dayLabel,
  monthDays,
  moveMonth,
  timeLabel,
} from "../model";
import type { CalendarCourse, CalendarSession } from "../types";

function SessionDetail({
  event,
  administrative,
}: {
  event: CalendarSession;
  administrative: boolean;
}) {
  return (
    <article className="calendar-session-detail">
      <StatusBadge status={event.status} />
      <h4 className="mt-3 text-sm font-semibold leading-6">{event.title}</h4>
      <p className="mt-1 text-xs text-muted">{event.edition_label}</p>
      <p className="mt-3 flex items-start gap-2 text-sm">
        <Clock3 aria-hidden="true" className="mt-0.5 size-4 shrink-0" />
        {timeLabel(event.starts_at)} a {timeLabel(event.ends_at)} hrs
        {dateKey(event.ends_at) !== dateKey(event.starts_at)
          ? " · Finaliza el " + dayLabel(dateKey(event.ends_at))
          : ""}
      </p>
      <p className="mt-2 flex items-start gap-2 text-sm leading-6">
        <MapPin aria-hidden="true" className="mt-1 size-4 shrink-0" />
        <span>
          {event.location ?? "Ubicación por confirmar"}
          {event.location && !event.location_confirmed
            ? " · Por confirmar"
            : ""}
        </span>
      </p>
      <p className="mt-2 text-sm leading-6 text-muted">
        {event.facilitator_name ?? "Responsable por confirmar"}
        {event.facilitator_name && event.facilitator_status !== "confirmado"
          ? " · Por confirmar"
          : ""}
      </p>
      <Link
        href={event.href}
        className="mt-4 inline-flex min-h-control items-center gap-2 text-sm font-medium text-primary hover:underline"
      >
        {administrative ? "Ver edición" : "Ver actividad"}
        <ArrowRight aria-hidden="true" className="size-4" />
      </Link>
    </article>
  );
}
export function SessionCalendar({
  events,
  courses,
  month,
  course,
  today,
  initialDay,
  initialView = "month",
  base,
  administrative,
}: {
  events: CalendarSession[];
  courses: CalendarCourse[];
  month: string;
  course: string;
  today: string;
  initialDay: string;
  initialView?: "month" | "agenda";
  base: string;
  administrative: boolean;
}) {
  const router = useRouter();
  const [pending, startTransition] = useTransition();
  const [selectedDay, setSelectedDay] = useState(initialDay);
  const [view, setView] = useState<"month" | "agenda">(initialView);
  const buttons = useRef<Record<string, HTMLButtonElement | null>>({});
  const filtered = useMemo(
    () =>
      events
        .filter((e) => !course || e.course_id === course)
        .sort(
          (a, b) =>
            a.starts_at.localeCompare(b.starts_at) ||
            a.title.localeCompare(b.title),
        ),
    [events, course],
  );
  const byDay = useMemo(() => {
    const grouped = new Map<string, CalendarSession[]>();
    for (const e of filtered) {
      const day = dateKey(e.starts_at);
      grouped.set(day, [...(grouped.get(day) ?? []), e]);
    }
    return grouped;
  }, [filtered]);
  const days = monthDays(month),
    selected = byDay.get(selectedDay) ?? [];
  const editionCount = new Set(filtered.map((e) => e.edition_id)).size;
  const href = (period: string, day?: string, courseId = course, mode = view) =>
    base +
    "?" +
    new URLSearchParams({
      periodo: period,
      ...(courseId ? { curso: courseId } : {}),
      ...(day ? { dia: day } : {}),
      ...(mode === "agenda" ? { vista: "agenda" } : {}),
    });
  const navigate = (url: string) =>
    startTransition(() => router.push(url, { scroll: false }));
  function selectDay(day: string, focus = false) {
    if (!day.startsWith(month)) {
      navigate(href(day.slice(0, 7), day));
      return;
    }
    setSelectedDay(day);
    if (focus) buttons.current[day]?.focus();
  }
  function onDateKey(event: KeyboardEvent<HTMLButtonElement>, day: string) {
    if (event.altKey || event.ctrlKey || event.metaKey) return;
    const delta: Record<string, number> = {
      ArrowLeft: -1,
      ArrowRight: 1,
      ArrowUp: -7,
      ArrowDown: 7,
    };
    let next;
    if (event.key in delta) next = addDays(day, delta[event.key]);
    else if (event.key === "Home")
      next = days[Math.floor(days.indexOf(day) / 7) * 7];
    else if (event.key === "End")
      next = days[Math.floor(days.indexOf(day) / 7) * 7 + 6];
    if (next) {
      event.preventDefault();
      selectDay(next, true);
    }
  }
  const weekdays = [
    ["Lun", "Lunes"],
    ["Mar", "Martes"],
    ["Mié", "Miércoles"],
    ["Jue", "Jueves"],
    ["Vie", "Viernes"],
    ["Sáb", "Sábado"],
    ["Dom", "Domingo"],
  ];
  return (
    <section
      className="session-calendar"
      aria-label="Calendario de sesiones"
      aria-busy={pending}
    >
      <div className="calendar-toolbar">
        <div className="calendar-month-nav">
          <div className="flex gap-1">
            <Button
              type="button"
              variant="outline"
              size="icon"
              aria-label="Mes anterior"
              disabled={!isMonth(moveMonth(month, -1)) || pending}
              onClick={() => navigate(href(moveMonth(month, -1)))}
            >
              <ChevronLeft aria-hidden="true" />
            </Button>
            <Button
              type="button"
              variant="outline"
              size="icon"
              aria-label="Mes siguiente"
              disabled={!isMonth(moveMonth(month, 1)) || pending}
              onClick={() => navigate(href(moveMonth(month, 1)))}
            >
              <ChevronRight aria-hidden="true" />
            </Button>
          </div>
          <h2 id="calendar-month" className="calendar-month-title">
            {periodLabel(month)}
          </h2>
          <Button
            type="button"
            variant="ghost"
            size="sm"
            onClick={() => {
              setView("month");
              if (today.startsWith(month)) selectDay(today);
              else navigate(href(today.slice(0, 7), today, course, "month"));
            }}
            disabled={pending}
          >
            Hoy
          </Button>
        </div>
        <div
          className="calendar-view-switch"
          role="group"
          aria-label="Vista del calendario"
        >
          <button
            type="button"
            aria-pressed={view === "month"}
            onClick={() => setView("month")}
          >
            <LayoutGrid aria-hidden="true" />
            Mes
          </button>
          <button
            type="button"
            aria-pressed={view === "agenda"}
            onClick={() => setView("agenda")}
          >
            <List aria-hidden="true" />
            Agenda
          </button>
        </div>
      </div>
      <div className="calendar-filters">
        <form action={base} method="get" className="calendar-month-form">
          <div>
            <label htmlFor="calendar-period">Ir al mes</label>
            <Input
              id="calendar-period"
              type="month"
              name="periodo"
              defaultValue={month}
              min="2000-01"
              max="2099-12"
              required
            />
          </div>
          {course && <input type="hidden" name="curso" value={course} />}
          <input type="hidden" name="vista" value={view} />
          <Button variant="outline" type="submit" disabled={pending}>
            Ver mes
          </Button>
        </form>
        <div className="calendar-course-filter">
          <label htmlFor="calendar-course">Capacitación</label>
          <Select
            id="calendar-course"
            value={course}
            onChange={(e) => navigate(href(month, undefined, e.target.value))}
            disabled={pending}
          >
            <option value="">Todas las capacitaciones</option>
            {courses.map((c) => (
              <option key={c.id} value={c.id}>
                {c.title}
              </option>
            ))}
          </Select>
        </div>
      </div>
      <div className="calendar-summary">
        <p role="status">
          {pending
            ? "Actualizando calendario…"
            : filtered.length +
              " " +
              (filtered.length === 1 ? "sesión" : "sesiones") +
              " · " +
              editionCount +
              (editionCount === 1 ? " edición" : " ediciones")}
        </p>
        <span>Hora de Aguascalientes</span>
      </div>
      {view === "month" ? (
        <div className="calendar-workspace">
          <div className="min-w-0">
            <table className="calendar-grid" aria-labelledby="calendar-month">
              <caption className="sr-only">
                Calendario mensual. Selecciona un día para consultar sus
                sesiones. Usa las flechas para cambiar de día.
              </caption>
              <thead>
                <tr>
                  {weekdays.map(([short, full]) => (
                    <th key={full} scope="col">
                      <abbr title={full}>{short}</abbr>
                    </th>
                  ))}
                </tr>
              </thead>
              <tbody>
                {Array.from({ length: days.length / 7 }, (_, week) => (
                  <tr key={week}>
                    {days.slice(week * 7, week * 7 + 7).map((day) => {
                      const sessions = byDay.get(day) ?? [],
                        inMonth = day.startsWith(month);
                      return (
                        <td
                          key={day}
                          className={cn(
                            !inMonth && "calendar-other-month",
                            selectedDay === day && "calendar-selected-day",
                            day === today && "calendar-today",
                          )}
                        >
                          <button
                            type="button"
                            ref={(el) => {
                              buttons.current[day] = el;
                            }}
                            className="calendar-date-button"
                            tabIndex={selectedDay === day ? 0 : -1}
                            aria-pressed={selectedDay === day}
                            aria-controls="calendar-day-details"
                            aria-current={day === today ? "date" : undefined}
                            aria-label={
                              dayLabel(day) +
                              "; " +
                              sessions.length +
                              (sessions.length === 1
                                ? " sesión"
                                : " sesiones") +
                              (!inMonth ? "; cambiar a este mes" : "")
                            }
                            onClick={() => selectDay(day)}
                            onKeyDown={(e) => onDateKey(e, day)}
                          >
                            <time dateTime={day}>{Number(day.slice(8))}</time>
                            {sessions.length > 0 && (
                              <span
                                className="calendar-mobile-count"
                                aria-hidden="true"
                              >
                                <span />
                                {sessions.length}
                              </span>
                            )}
                          </button>
                          <div className="calendar-day-events">
                            {sessions.slice(0, 2).map((e) => (
                              <button
                                key={e.id}
                                type="button"
                                tabIndex={-1}
                                title={e.title}
                                className={cn(
                                  "calendar-event",
                                  e.status === "cancelada" && "is-cancelled",
                                )}
                                aria-label={
                                  e.title +
                                  ", " +
                                  timeLabel(e.starts_at) +
                                  "; ver sesiones del día"
                                }
                                onClick={() => selectDay(day)}
                              >
                                <span className="calendar-event-time">
                                  {timeLabel(e.starts_at)}
                                </span>
                                <span className="calendar-event-title">
                                  {e.title}
                                </span>
                              </button>
                            ))}
                            {sessions.length > 2 && (
                              <button
                                type="button"
                                tabIndex={-1}
                                className="calendar-more"
                                onClick={() => selectDay(day)}
                              >
                                +{sessions.length - 2}{" "}
                                {sessions.length === 3 ? "sesión" : "sesiones"}
                              </button>
                            )}
                          </div>
                        </td>
                      );
                    })}
                  </tr>
                ))}
              </tbody>
            </table>
            <p className="calendar-keyboard-help">
              Selecciona una fecha para consultar el detalle. Con teclado:
              flechas para cambiar de día; Inicio y Fin para recorrer la semana.
            </p>
          </div>
          <section
            className="calendar-day-panel"
            id="calendar-day-details"
            aria-labelledby="selected-day-title"
          >
            <div className="calendar-day-heading">
              <p className="section-eyebrow">Detalle del día</p>
              <h3 id="selected-day-title" aria-live="polite">
                {dayLabel(selectedDay)}
              </h3>
              <p className="mt-2 text-xs text-muted">
                {selected.length}{" "}
                {selected.length === 1 ? "sesión" : "sesiones"}
              </p>
            </div>
            <div className="calendar-day-content">
              {selected.map((e) => (
                <SessionDetail
                  key={e.id}
                  event={e}
                  administrative={administrative}
                />
              ))}
              {!selected.length && (
                <div className="calendar-day-empty">
                  <CalendarDays aria-hidden="true" />
                  <p>No hay sesiones este día.</p>
                  {filtered.length > 0 && (
                    <button
                      type="button"
                      onClick={() =>
                        selectDay(dateKey(filtered[0].starts_at), true)
                      }
                    >
                      Ir al primer día con sesiones
                    </button>
                  )}
                </div>
              )}
            </div>
          </section>
        </div>
      ) : (
        <div className="calendar-agenda">
          {[...byDay].map(([day, items]) => (
            <section key={day} className="calendar-agenda-day">
              <h3>{dayLabel(day)}</h3>
              <div>
                {items.map((e) => (
                  <SessionDetail
                    key={e.id}
                    event={e}
                    administrative={administrative}
                  />
                ))}
              </div>
            </section>
          ))}
          {!filtered.length && (
            <div className="calendar-day-empty">
              <CalendarDays aria-hidden="true" />
              <p>No hay sesiones registradas para este mes y filtro.</p>
            </div>
          )}
        </div>
      )}
      <p className="calendar-footnote">
        {administrative
          ? "Los borradores son planeación; no representan actividades aprobadas ni inscripciones confirmadas."
          : "Las actividades están sujetas a confirmación. Registra tu interés desde el detalle; no se reserva un lugar."}
      </p>
    </section>
  );
}
