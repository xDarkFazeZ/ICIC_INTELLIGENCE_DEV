"use client";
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
  LayoutGrid,
  List,
  X,
} from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input, Select } from "@/components/ui/input";
import { SessionMonthCalendar } from "./session-month-calendar";
import { Tabs, TabsList, TabsTrigger, TabsContent } from "@/components/ui/tabs";
import { DayDetails, SearchDialog } from "./calendar-dialogs";
import { SessionDetail } from "./session-detail";
import { periodLabel, isMonth } from "@/lib/period";
import {
  addDays,
  dateKey,
  dayLabel,
  monthDays,
  moveMonth,
} from "../model";
import type { CalendarCourse, CalendarSession } from "../types";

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
  const [view, setView] = useState<"month" | "agenda">(administrative ? initialView : "month");
  // Solo en el portal: el detalle se abre en una ventana al tocar un día o un curso.
  const [detail, setDetail] = useState<{ day: string; edition?: string } | null>(null);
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
    if (!isMonth(day.slice(0, 7))) return;
    if (!day.startsWith(month)) {
      navigate(href(day.slice(0, 7), day));
      return;
    }
    setSelectedDay(day);
    if (focus) buttons.current[day]?.focus();
  }
  function openDay(day: string, edition?: string) {
    selectDay(day);
    if (day.startsWith(month) && byDay.has(day)) setDetail({ day, edition });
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
    else if (event.key === "PageUp" || event.key === "PageDown") {
      event.preventDefault();
      const targetMonth = moveMonth(
        day.slice(0, 7),
        (event.key === "PageUp" ? -1 : 1) * (event.shiftKey ? 12 : 1),
      );
      if (isMonth(targetMonth)) {
        const targetDays = monthDays(targetMonth).filter((date) =>
          date.startsWith(targetMonth),
        );
        next =
          targetDays[Math.min(Number(day.slice(8)) - 1, targetDays.length - 1)];
      }
    }
    if (next) {
      event.preventDefault();
      selectDay(next, true);
    }
  }
  const monthGrid = (
    <SessionMonthCalendar
      month={month}
      today={today}
      selectedDay={selectedDay}
      byDay={byDay}
      dialog={!administrative}
      selectDay={administrative ? (day) => selectDay(day) : openDay}
      onDateKey={onDateKey}
      registerButton={(day, element) => {
        buttons.current[day] = element;
      }}
    />
  );
  const content = (
    <section
      className={administrative ? "session-calendar" : "session-calendar is-public"}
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
        {administrative ? <TabsList
          aria-label="Vista del calendario"
          className="calendar-mode-tabs"
        >
          <TabsTrigger value="month">
            <LayoutGrid aria-hidden="true" />
            Mes
          </TabsTrigger>
          <TabsTrigger value="agenda">
            <List aria-hidden="true" />
            Agenda
          </TabsTrigger>
        </TabsList> : (
          <SearchDialog month={month} courses={courses} pending={pending}
            onSearch={(period, courseId) => navigate(href(period, undefined, courseId))} />
        )}
      </div>
      {administrative && <div className="calendar-filters">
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
            onValueChange={(nextValue) => navigate(href(month, undefined, nextValue))}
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
      </div>}
      <div className="calendar-summary">
        <p role="status">
          {pending
            ? "Actualizando calendario…"
            : !administrative && !filtered.length
              ? "Aún no hay actividades publicadas " + (course ? "de este curso en " : "para ") + periodLabel(month)
              : filtered.length +
              " " +
              (filtered.length === 1 ? "sesión" : "sesiones") +
              (administrative ? ", " : " · ") +
              editionCount +
              (editionCount === 1 ? " edición" : " ediciones")}
        </p>
        <span>Hora de Aguascalientes</span>
        {!administrative && course && (
          <button type="button" className="calendar-course-chip" disabled={pending}
            onClick={() => navigate(href(month, undefined, ""))}>
            <span className="sr-only">Quitar filtro: </span>
            {courses.find((c) => c.id === course)?.title}
            <X aria-hidden="true" />
          </button>
        )}
      </div>
      {!administrative ? monthGrid : view === "month" ? (
        <TabsContent value="month" className="calendar-workspace">
          <div className="min-w-0">
            {monthGrid}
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
              <p className="mt-2 text-xs text-muted-foreground">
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
                    <Button
                      type="button"
                      variant="link"
                      onClick={() =>
                        selectDay(dateKey(filtered[0].starts_at), true)
                      }
                    >
                      Ir al primer día con sesiones
                    </Button>
                  )}
                </div>
              )}
            </div>
          </section>
        </TabsContent>
      ) : (
        <TabsContent value="agenda" className="calendar-agenda">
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
        </TabsContent>
      )}
      {administrative && (
        <p className="calendar-footnote">
          Los grupos que recaudan alumnos aún no tienen apertura confirmada.
        </p>
      )}
    </section>
  );
  if (!administrative) {
    return (
      <>
        {content}
        <DayDetails
          day={detail?.day}
          sessions={(byDay.get(detail?.day ?? "") ?? []).filter((e) => !detail?.edition || e.edition_id === detail.edition)}
          onClose={() => setDetail(null)}
          onReturnFocus={() => buttons.current[selectedDay]?.focus()}
        />
      </>
    );
  }
  return (
    <Tabs
      value={view}
      onValueChange={(value) => setView(value as "month" | "agenda")}
      className="gap-0"
    >
      {content}
    </Tabs>
  );
}
