"use client";
import { useState } from "react";
import { CalendarDays } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input, Select } from "@/components/ui/input";
import { isMonth, periodLabel } from "@/lib/period";
import { dateKey, dayLabel } from "@/modules/calendar/model";
import { Calendar } from "@/components/ui/calendar";
import { Checkbox } from "@/components/ui/checkbox";
import { es } from "date-fns/locale";
import {
  appendGeneratedSessions,
  generateSessionDrafts,
  type SessionGeneration,
} from "../session-generator";
import type { SessionInput } from "../types";
const weekdays = [
  [1, "Lun"],
  [2, "Mar"],
  [3, "Mié"],
  [4, "Jue"],
  [5, "Vie"],
  [6, "Sáb"],
  [0, "Dom"],
] as const;
export function SessionGenerator({
  period,
  startDate,
  endDate,
  sessions,
  onGenerated,
}: {
  period: string;
  startDate: string;
  endDate: string;
  sessions: SessionInput[];
  onGenerated: (sessions: SessionInput[]) => void;
}) {
  const [mode, setMode] = useState<SessionGeneration["mode"]>("range");
  const [from, setFrom] = useState(startDate || period + "-01");
  const [to, setTo] = useState(endDate || startDate || period + "-01");
  const [days, setDays] = useState<number[]>([1, 2, 3, 4, 5, 6, 0]);
  const [dates, setDates] = useState<string[]>([]);
  const [startTime, setStartTime] = useState(
    sessions[0]?.starts_local.slice(11, 16) || "16:00",
  );
  const [endTime, setEndTime] = useState(
    sessions[0]?.ends_local.slice(11, 16) || "20:00",
  );
  const [notice, setNotice] = useState<{ error: boolean; text: string } | null>(
    null,
  );
  const [initialized, setInitialized] = useState(false);
  const input = {
    mode,
    period,
    from,
    to,
    weekdays: days,
    dates,
    startTime,
    endTime,
  };
  let count = 0;
  try {
    count = generateSessionDrafts(input).length;
  } catch {
    /* La validación se muestra al generar. */
  }
  function generate() {
    try {
      const result = appendGeneratedSessions(
        sessions,
        generateSessionDrafts(input),
        () => crypto.randomUUID(),
      );
      if (result.sessions[0].starts_local.slice(0, 7) !== period)
        throw new Error(
          "Revisa el periodo y las sesiones existentes antes de añadir otras.",
        );
      onGenerated(result.sessions);
      setNotice({
        error: false,
        text: result.added
          ? result.added +
            (result.added === 1
              ? " sesión añadida al formulario."
              : " sesiones añadidas al formulario.") +
            (result.skipped
              ? " " +
                result.skipped +
                (result.skipped === 1
                  ? " duplicada omitida."
                  : " duplicadas omitidas.")
              : "") +
            " Guarda la edición para conservarlas."
          : "Estas sesiones ya estaban capturadas. No se duplicó ninguna.",
      });
    } catch (error) {
      setNotice({
        error: true,
        text:
          error instanceof Error
            ? error.message
            : "Revisa las fechas y el horario.",
      });
    }
  }
  return (
    <details
      className="session-generator"
      onToggle={(event) => {
        if (event.currentTarget.open && !initialized) {
          setFrom(startDate || period + "-01");
          setTo(endDate || startDate || period + "-01");
          setInitialized(true);
        }
      }}
    >
      <summary>
        <CalendarDays aria-hidden="true" />
        Generar sesiones con horario común
      </summary>
      <div className="session-generator-body">
        {!isMonth(period) ? (
          <p className="text-sm text-muted-foreground">
            Selecciona primero el periodo de la edición para generar sus
            sesiones.
          </p>
        ) : (
          <>
            <p className="text-xs leading-5 text-muted-foreground">
              Elige las fechas y aplica un mismo horario. Se conservan las
              sesiones existentes; podrás ajustar cada fila antes de guardar.
            </p>
            <div className="space-y-2">
              <label htmlFor="session-generator-mode">
                Selección de fechas
              </label>
              <Select
                id="session-generator-mode"
                value={mode}
                onValueChange={(nextValue) => {
                  setMode(nextValue as SessionGeneration["mode"]);
                  setNotice(null);
                }}
              >
                <option value="range">Rango de fechas</option>
                <option value="dates">Días específicos</option>
              </Select>
            </div>
            {mode === "range" ? (
              <>
                <div className="session-generator-fields">
                  <div className="space-y-2">
                    <label htmlFor="session-generator-from">Desde</label>
                    <Input
                      id="session-generator-from"
                      type="date"
                      min={period + "-01"}
                      max="2099-12-31"
                      value={from}
                      onValueChange={(nextValue) => {
                        setFrom(nextValue);
                        setNotice(null);
                      }}
                    />
                  </div>
                  <div className="space-y-2">
                    <label htmlFor="session-generator-to">Hasta</label>
                    <Input
                      id="session-generator-to"
                      type="date"
                      min={from || period + "-01"}
                      max="2099-12-31"
                      value={to}
                      onValueChange={(nextValue) => {
                        setTo(nextValue);
                        setNotice(null);
                      }}
                    />
                  </div>
                </div>
                <fieldset className="min-w-0 space-y-3">
                  <legend className="text-xs font-medium">
                    Días de la semana incluidos
                  </legend>
                  <div className="session-weekdays">
                    {weekdays.map(([day, label]) => (
                      <label key={day}>
                        <Checkbox
                          checked={days.includes(day)}
                          onCheckedChange={(checked) => {
                            setDays((current) =>
                              checked === true
                                ? [...current, day]
                                : current.filter((d) => d !== day),
                            );
                            setNotice(null);
                          }}
                        />
                        {label}
                      </label>
                    ))}
                  </div>
                  <div className="flex flex-wrap gap-2">
                    <Button
                      type="button"
                      variant="ghost"
                      size="sm"
                      onClick={() => {
                        setDays([1, 2, 3, 4, 5]);
                        setNotice(null);
                      }}
                    >
                      Lunes a viernes
                    </Button>
                    <Button
                      type="button"
                      variant="ghost"
                      size="sm"
                      onClick={() => {
                        setDays([1, 2, 3, 4, 5, 6, 0]);
                        setNotice(null);
                      }}
                    >
                      Todos los días
                    </Button>
                  </div>
                </fieldset>
              </>
            ) : (
              <div className="session-date-picker">
                <Calendar
                  mode="multiple"
                  locale={es}
                  weekStartsOn={1}
                  timeZone="America/Mexico_City"
                  month={new Date(period + "-01T12:00:00Z")}
                  startMonth={new Date(period + "-01T12:00:00Z")}
                  endMonth={new Date(period + "-01T12:00:00Z")}
                  hideNavigation
                  showOutsideDays={false}
                  classNames={{
                    weekdays: "",
                    weekday: "",
                    week: "",
                    day: "p-0 text-center",
                  }}
                  labels={{
                    labelDayButton: (date, modifiers) =>
                      dayLabel(dateKey(date)) +
                      (modifiers.selected ? ", seleccionado" : ""),
                    labelGrid: () => "Días de " + periodLabel(period),
                  }}
                  selected={dates.map((day) => new Date(day + "T12:00:00Z"))}
                  onSelect={(selected) => {
                    setDates((selected ?? []).map(dateKey).sort());
                    setNotice(null);
                  }}
                  aria-label="Selecciona los días de las sesiones"
                />
                <p className="text-xs text-muted-foreground" role="status">
                  {dates.length}{" "}
                  {dates.length === 1
                    ? "día seleccionado"
                    : "días seleccionados"}
                </p>
              </div>
            )}
            <div className="session-generator-fields">
              <div className="space-y-2">
                <label htmlFor="session-generator-start-time">
                  Hora de inicio común
                </label>
                <Input
                  id="session-generator-start-time"
                  type="time"
                  value={startTime}
                  onValueChange={(nextValue) => {
                    setStartTime(nextValue);
                    setNotice(null);
                  }}
                />
              </div>
              <div className="space-y-2">
                <label htmlFor="session-generator-end-time">
                  Hora de fin común
                </label>
                <Input
                  id="session-generator-end-time"
                  type="time"
                  value={endTime}
                  onValueChange={(nextValue) => {
                    setEndTime(nextValue);
                    setNotice(null);
                  }}
                />
              </div>
            </div>
            <div className="flex flex-wrap items-center gap-3">
              <Button type="button" variant="outline" onClick={generate}>
                Generar sesiones
              </Button>
              <p className="text-xs text-muted-foreground" aria-live="polite">
                {count
                  ? count +
                    (count === 1 ? " fecha, " : " fechas, ") +
                    startTime +
                    "–" +
                    endTime +
                    " hrs"
                  : "Selecciona fechas y un horario válido."}
              </p>
            </div>
            {notice && (
              <p
                role={notice.error ? "alert" : "status"}
                className={
                  notice.error ? "text-sm text-danger" : "text-sm text-success"
                }
              >
                {notice.text}
              </p>
            )}
            <p className="text-xs leading-5 text-muted-foreground">
              Hora de Aguascalientes. Las fechas de inicio y fin de la edición
              se ampliarán si hace falta. Generar sesiones no guarda ni publica
              la edición.
            </p>
          </>
        )}
      </div>
    </details>
  );
}
