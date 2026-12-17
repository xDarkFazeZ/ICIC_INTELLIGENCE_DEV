import { isMonth } from "../../lib/period";
export const CALENDAR_TIME_ZONE = "America/Mexico_City";
export const DEFAULT_PLANNING_MONTH = "2027-01";
export function dateKey(instant: string | Date) {
  const parts = new Intl.DateTimeFormat("en-CA", {
    timeZone: CALENDAR_TIME_ZONE,
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
  }).formatToParts(new Date(instant));
  const part = (type: string) => parts.find((p) => p.type === type)?.value;
  return part("year") + "-" + part("month") + "-" + part("day");
}
export function isDateKey(value: string) {
  return (
    /^20\d{2}-\d{2}-\d{2}$/.test(value) &&
    isMonth(value.slice(0, 7)) &&
    Number.isFinite(Date.parse(value + "T12:00:00Z")) &&
    new Date(value + "T12:00:00Z").toISOString().slice(0, 10) === value
  );
}
export function addDays(day: string, delta: number) {
  const d = new Date(day + "T12:00:00Z");
  d.setUTCDate(d.getUTCDate() + delta);
  return d.toISOString().slice(0, 10);
}
export function moveMonth(month: string, delta: number) {
  const d = new Date(month + "-01T12:00:00Z");
  d.setUTCMonth(d.getUTCMonth() + delta);
  return d.toISOString().slice(0, 7);
}
export function monthDays(month: string) {
  if (!isMonth(month)) throw new Error("Selecciona un mes válido.");
  const first = month + "-01",
    weekday = (new Date(first + "T12:00:00Z").getUTCDay() + 6) % 7;
  const count = Number(addDays(moveMonth(month, 1) + "-01", -1).slice(8));
  return Array.from({ length: Math.ceil((weekday + count) / 7) * 7 }, (_, i) =>
    addDays(first, i - weekday),
  );
}
function midnightUtc(day: string) {
  const wall = Date.parse(day + "T00:00:00Z");
  let utc = wall;
  for (let n = 0; n < 3; n++) {
    const p = new Intl.DateTimeFormat("en-CA", {
      timeZone: CALENDAR_TIME_ZONE,
      year: "numeric",
      month: "2-digit",
      day: "2-digit",
      hour: "2-digit",
      minute: "2-digit",
      second: "2-digit",
      hourCycle: "h23",
    }).formatToParts(new Date(utc));
    const number = (type: string) =>
      Number(p.find((x) => x.type === type)?.value);
    utc +=
      wall -
      Date.UTC(
        number("year"),
        number("month") - 1,
        number("day"),
        number("hour"),
        number("minute"),
        number("second"),
      );
  }
  return new Date(utc).toISOString();
}
export function monthUtcRange(month: string) {
  if (!isMonth(month)) throw new Error("Selecciona un mes válido.");
  return {
    from: midnightUtc(month + "-01"),
    to: midnightUtc(moveMonth(month, 1) + "-01"),
  };
}
export const dayLabel = (day: string) =>
  new Intl.DateTimeFormat("es-MX", {
    weekday: "long",
    day: "numeric",
    month: "long",
    year: "numeric",
    timeZone: "UTC",
  }).format(new Date(day + "T12:00:00Z"));
export const timeLabel = (instant: string) =>
  new Intl.DateTimeFormat("es-MX", {
    hour: "2-digit",
    minute: "2-digit",
    hour12: false,
    timeZone: CALENDAR_TIME_ZONE,
  }).format(new Date(instant));
