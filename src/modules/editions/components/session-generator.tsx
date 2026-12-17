"use client";
import { useState } from "react";
import { CalendarDays } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input, Select } from "@/components/ui/input";
import { isMonth, periodLabel } from "@/lib/period";
import { dayLabel, monthDays } from "@/modules/calendar/model";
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
  const calendar = isMonth(period) ? monthDays(period) : [];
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
          <p className="text-sm text-muted">
            Selecciona primero el periodo de la edición para generar sus
            sesiones.
          </p>
        ) : (
          <>
            <p className="text-xs leading-5 text-muted">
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
                onChange={(e) => {
                  setMode(e.target.value as SessionGeneration["mode"]);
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
                      onChange={(e) => {
                        setFrom(e.target.value);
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
                      onChange={(e) => {
                        setTo(e.target.value);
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
                        <input
                          type="checkbox"
                          checked={days.includes(day)}
                          onChange={(e) => {
                            setDays((current) =>
                              e.target.checked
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
                <table>
                  <caption>{periodLabel(period)} · selecciona los días</caption>
                  <thead>
                    <tr>
                      {weekdays.map(([day, label]) => (
                        <th scope="col" key={day}>
                          {label}
                        </th>
                      ))}
                    </tr>
                  </thead>
                  <tbody>
                    {Array.from({ length: calendar.length / 7 }, (_, week) => (
                      <tr key={week}>
                        {calendar.slice(week * 7, week * 7 + 7).map((day) => (
                          <td key={day}>
                            {day.startsWith(period) ? (
                              <button
                                type="button"
                                aria-label={dayLabel(day)}
                                aria-pressed={dates.includes(day)}
                                onClick={() => {
                                  setDates((current) =>
                                    current.includes(day)
                                      ? current.filter((d) => d !== day)
                                      : [...current, day].sort(),
                                  );
                                  setNotice(null);
                                }}
                              >
                                {Number(day.slice(8))}
                              </button>
                            ) : (
                              <span aria-hidden="true" />
                            )}
                          </td>
                        ))}
                      </tr>
                    ))}
                  </tbody>
                </table>
                <p className="text-xs text-muted" role="status">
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
                  onChange={(e) => {
                    setStartTime(e.target.value);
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
                  onChange={(e) => {
                    setEndTime(e.target.value);
                    setNotice(null);
                  }}
                />
              </div>
            </div>
            <div className="flex flex-wrap items-center gap-3">
              <Button type="button" variant="outline" onClick={generate}>
                Generar sesiones
              </Button>
              <p className="text-xs text-muted" aria-live="polite">
                {count
                  ? count +
                    (count === 1 ? " fecha · " : " fechas · ") +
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
            <p className="text-xs leading-5 text-muted">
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
