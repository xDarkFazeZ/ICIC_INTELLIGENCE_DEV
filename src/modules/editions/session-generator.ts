import { addDays, isDateKey } from "../calendar/model";
import { isMonth } from "../../lib/period";
import type { SessionInput } from "./types";
export type SessionDraft = Omit<SessionInput, "id">;
export type SessionGeneration = {
  mode: "range" | "dates";
  period: string;
  from: string;
  to: string;
  weekdays: number[];
  dates: string[];
  startTime: string;
  endTime: string;
};
const time = /^([01]\d|2[0-3]):[0-5]\d$/;
function validLocal(value: string) {
  return (
    isDateKey(value.slice(0, 10)) &&
    value[10] === "T" &&
    time.test(value.slice(11)) &&
    value.length === 16
  );
}
export function generateSessionDrafts(
  input: SessionGeneration,
): SessionDraft[] {
  if (!isMonth(input.period))
    throw new Error("Selecciona primero el periodo de la edición.");
  if (
    !time.test(input.startTime) ||
    !time.test(input.endTime) ||
    input.endTime <= input.startTime
  )
    throw new Error(
      "La hora final debe ser posterior al inicio. Para sesiones que terminan otro día, utiliza la edición individual.",
    );
  let dates: string[];
  if (input.mode === "range") {
    if (!isDateKey(input.from) || !isDateKey(input.to) || input.to < input.from)
      throw new Error("Selecciona un rango de fechas válido.");
    if (
      !input.weekdays.length ||
      input.weekdays.some((d) => !Number.isInteger(d) || d < 0 || d > 6)
    )
      throw new Error("Elige al menos un día de la semana.");
    const span =
      (Date.parse(input.to + "T12:00:00Z") -
        Date.parse(input.from + "T12:00:00Z")) /
      86400000;
    if (span > 366) throw new Error("El rango no puede superar un año.");
    dates = Array.from({ length: span + 1 }, (_, i) =>
      addDays(input.from, i),
    ).filter((d) =>
      input.weekdays.includes(new Date(d + "T12:00:00Z").getUTCDay()),
    );
  } else {
    dates = [...new Set(input.dates)].sort();
  }
  if (!dates.length || dates.some((d) => !isDateKey(d)))
    throw new Error("Selecciona al menos una fecha válida.");
  if (dates[0].slice(0, 7) !== input.period)
    throw new Error(
      "La primera sesión debe pertenecer al periodo de la edición.",
    );
  if (dates.length > 100)
    throw new Error("Una edición admite como máximo 100 sesiones.");
  return dates.map((d) => ({
    starts_local: d + "T" + input.startTime,
    ends_local: d + "T" + input.endTime,
  }));
}
export function appendGeneratedSessions(
  existing: SessionInput[],
  drafts: SessionDraft[],
  createId: () => string,
) {
  if (!drafts.length) throw new Error("No hay sesiones para añadir.");
  if (
    existing.some(
      (s) =>
        !validLocal(s.starts_local) ||
        !validLocal(s.ends_local) ||
        s.ends_local <= s.starts_local,
    )
  )
    throw new Error(
      "Completa o quita las sesiones incompletas antes de generar otras.",
    );
  if (
    drafts.some(
      (s) =>
        !validLocal(s.starts_local) ||
        !validLocal(s.ends_local) ||
        s.ends_local <= s.starts_local,
    )
  )
    throw new Error("Las fechas y horas generadas no son válidas.");
  const key = (s: SessionDraft) => s.starts_local + "/" + s.ends_local;
  const known = new Set(existing.map(key));
  const additions = drafts.filter((s) => {
    if (known.has(key(s))) return false;
    known.add(key(s));
    return true;
  });
  if (existing.length + additions.length > 100)
    throw new Error("La edición superaría el máximo de 100 sesiones.");
  for (const [i, s] of additions.entries()) {
    if (
      [...existing, ...additions.slice(0, i)].some(
        (other) =>
          s.starts_local < other.ends_local &&
          s.ends_local > other.starts_local,
      )
    )
      throw new Error(
        "El horario generado se traslapa con otra sesión. Revisa las horas; no se añadió ninguna sesión.",
      );
  }
  return {
    sessions: [
      ...existing,
      ...additions.map((s) => ({ ...s, id: createId() })),
    ].sort((a, b) => a.starts_local.localeCompare(b.starts_local)),
    added: additions.length,
    skipped: drafts.length - additions.length,
  };
}
