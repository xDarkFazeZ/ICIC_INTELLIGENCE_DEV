"use client";

import {
  createContext,
  useContext,
  type ComponentProps,
  type KeyboardEvent,
} from "react";
import { Day, type DayButton } from "react-day-picker";
import { es } from "date-fns/locale";
import { Calendar, CalendarDayButton } from "@/components/ui/calendar";
import { cn } from "@/lib/utils";
import { dateKey, dayLabel, timeLabel } from "../model";
import type { CalendarSession } from "../types";

type CalendarContextValue = {
  byDay: Map<string, CalendarSession[]>;
  selectDay: (day: string) => void;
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
  const { byDay, selectDay } = useSessions();
  const key = dateKey(day.date);
  const sessions = byDay.get(key) ?? [];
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
        {sessions.slice(0, 2).map((event) => (
          <button
            key={event.id}
            type="button"
            tabIndex={-1}
            title={event.title}
            className={cn(
              "calendar-event",
              event.status === "cancelada" && "is-cancelled",
            )}
            aria-label={
              event.title +
              ", " +
              timeLabel(event.starts_at) +
              "; ver sesiones del día"
            }
            onClick={() => selectDay(key)}
          >
            <span className="calendar-event-time">
              {timeLabel(event.starts_at)}
            </span>
            <span className="calendar-event-title">{event.title}</span>
          </button>
        ))}
        {sessions.length > 2 && (
          <button
            type="button"
            tabIndex={-1}
            className="calendar-more"
            onClick={() => selectDay(key)}
          >
            +{sessions.length - 2}{" "}
            {sessions.length === 3 ? "sesión" : "sesiones"}
          </button>
        )}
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
  const { byDay, onDateKey, registerButton } = useSessions();
  const key = dateKey(day.date);
  const count = byDay.get(key)?.length ?? 0;
  return (
    <CalendarDayButton
      {...props}
      day={day}
      modifiers={modifiers}
      buttonRef={(element) => registerButton(key, element)}
      className="calendar-date-button"
      aria-controls="calendar-day-details"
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
}: CalendarContextValue & {
  month: string;
  today: string;
  selectedDay: string;
}) {
  return (
    <CalendarContext.Provider value={context}>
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
