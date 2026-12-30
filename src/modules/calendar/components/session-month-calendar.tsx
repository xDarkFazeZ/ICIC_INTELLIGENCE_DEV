"use client";

import {
  createContext,
  useContext,
  useMemo,
  type ComponentProps,
  type KeyboardEvent,
} from "react";
import { Day, type DayButton } from "react-day-picker";
import { es } from "date-fns/locale";
import { Calendar, CalendarDayButton } from "@/components/ui/calendar";
import { cn } from "@/lib/utils";
import { calendarBars, dateKey, dayLabel, timeLabel } from "../model";
import type { CalendarSession } from "../types";

type CalendarContextValue = {
  bars: ReturnType<typeof calendarBars>;
  byDay: Map<string, CalendarSession[]>;
  /** En el portal, tocar un día o un curso abre una ventana con su detalle. */
  dialog: boolean;
  selectDay: (day: string, edition?: string) => void;
  onDateKey: (event: KeyboardEvent<HTMLButtonElement>, day: string) => void;
  registerButton: (day: string, element: HTMLButtonElement | null) => void;
};
const CalendarContext = createContext<CalendarContextValue | null>(null);
function useSessions() {
  const context = useContext(CalendarContext);
  if (!context)
    throw new Error("El calendario requiere su contexto de sesiones.");
  return context;
}

function SessionDay({
  day,
  modifiers,
  children,
  className,
  ...props
}: ComponentProps<typeof Day>) {
  const { bars, selectDay } = useSessions();
  const key = dateKey(day.date);
  const sessions = bars.get(key) ?? [];
  return (
    <Day
      day={day}
      modifiers={modifiers}
      {...props}
      className={cn(
        className,
        modifiers.outside && "calendar-other-month",
        modifiers.selected && "calendar-selected-day",
        modifiers.today && "calendar-today",
      )}
    >
      {children}
      <div className="calendar-day-events">
        {sessions.map(({ event, days, row, sameTime }) => {
          const span = days.length;
          const time = sameTime
            ? timeLabel(event.starts_at) + " – " + timeLabel(event.ends_at)
            : "Horarios variables";
          const label = [event.title, event.edition_label, time, dayLabel(key),
            span > 1 && dayLabel(days[span - 1]), event.status].filter(Boolean).join(" · ");
          return (
            <button
              key={event.id}
              type="button"
              tabIndex={-1}
              title={label}
              data-span={span}
              data-status={event.status}
              aria-label={label}
              className={cn("calendar-event", event.status === "cancelada" && "is-cancelled")}
              style={{ gridRow: row, width: "calc(" + span * 100 + "% + " + (span - 1) + "px - 6px)" }}
              onClick={(e) => {
                const rect = e.currentTarget.getBoundingClientRect();
                const index = e.detail ? Math.floor((e.clientX - rect.left) * span / rect.width) : 0;
                selectDay(days[index] ?? key, event.edition_id);
              }}
            >
              <span className="calendar-event-title">{event.title}{span > 1 && event.edition_label && " · " + event.edition_label}</span>
              <span className="calendar-event-time">{span > 1 ? time : timeLabel(event.starts_at)}</span>
            </button>
          );
        })}
      </div>
    </Day>
  );
}

function SessionDayButton({
  day,
  modifiers,
  onKeyDown,
  ...props
}: ComponentProps<typeof DayButton>) {
  const { byDay, dialog, onDateKey, registerButton } = useSessions();
  const key = dateKey(day.date);
  const count = byDay.get(key)?.length ?? 0;
  return (
    <CalendarDayButton
      {...props}
      day={day}
      modifiers={modifiers}
      buttonRef={(element) => registerButton(key, element)}
      className="calendar-date-button"
      aria-controls={dialog ? undefined : "calendar-day-details"}
      aria-haspopup={dialog && count > 0 ? "dialog" : undefined}
      aria-label={
        dayLabel(key) +
        "; " +
        count +
        (count === 1 ? " sesión" : " sesiones") +
        (modifiers.outside ? "; cambiar a este mes" : "")
      }
      onKeyDown={(event) => {
        onDateKey(event, key);
        if (!event.defaultPrevented) onKeyDown?.(event);
      }}
    >
      <time dateTime={key}>{Number(key.slice(8))}</time>
      {count > 0 && (
        <span className="calendar-mobile-count" aria-hidden="true">
          <span />
          {count}
        </span>
      )}
    </CalendarDayButton>
  );
}

export function SessionMonthCalendar({
  month,
  today,
  selectedDay,
  ...context
}: Omit<CalendarContextValue, "bars"> & {
  month: string;
  today: string;
  selectedDay: string;
}) {
  const { byDay } = context;
  const bars = useMemo(() => calendarBars(month, byDay), [month, byDay]);
  return (
    <CalendarContext.Provider value={{ ...context, bars }}>
      <Calendar
        mode="single"
        required
        locale={es}
        weekStartsOn={1}
        timeZone="America/Mexico_City"
        month={new Date(month + "-01T12:00:00Z")}
        today={new Date(today + "T12:00:00Z")}
        selected={new Date(selectedDay + "T12:00:00Z")}
        onSelect={(date) => context.selectDay(dateKey(date))}
        hideNavigation
        className="session-month-calendar w-full bg-surface p-0"
        aria-labelledby="calendar-month"
        classNames={{
          months: "relative",
          month: "w-full",
          month_caption: "sr-only",
          month_grid: "calendar-grid",
          weekdays: "",
          weekday: "",
          week: "",
          day: "",
          today: "",
          outside: "",
          selected: "",
        }}
        components={{ Day: SessionDay, DayButton: SessionDayButton }}
      />
    </CalendarContext.Provider>
  );
}
