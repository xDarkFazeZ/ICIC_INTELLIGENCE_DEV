import { CALENDAR_TIME_ZONE, addDays, dateKey } from "../calendar/model";

type Session = { starts_at: string; ends_at: string };
const join = (items: string[]) => items.length < 2 ? items.join("") : items.slice(0, -1).join(", ") + " y " + items.at(-1);

/** «25 al 29 de enero de 2027» o, si hay días salteados, «13, 14, 18 y 19 de enero de 2027». */
export function sessionDates(sessions: Session[]) {
  const days = [...new Set(sessions.map((s) => dateKey(s.starts_at)))].sort();
  if (!days.length) return "Por confirmar";
  const month = (day: string) => new Intl.DateTimeFormat("es-MX", { month: "long", timeZone: "UTC" })
    .format(new Date(day + "T12:00:00Z"));
  const year = days.at(-1)!.slice(0, 4);
  const number = (day: string) => String(Number(day.slice(8)));
  const months = [...new Set(days.map((day) => day.slice(0, 7)))];
  const consecutive = days.length > 2 && days.every((day, i) => !i || addDays(days[i - 1], 1) === day);
  if (consecutive) {
    const [first, last] = [days[0], days.at(-1)!];
    return number(first) + (months.length > 1 ? " de " + month(first) : "") + " al " + number(last) + " de " + month(last) + " de " + year;
  }
  return join(months.map((key) => {
    const own = days.filter((day) => day.startsWith(key));
    return join(own.map(number)) + " de " + month(own[0]);
  })) + " de " + year;
}

export function sessionHours(sessions: Session[]) {
  const time = (value: string) => new Intl.DateTimeFormat("es-MX", {
    hour: "2-digit", minute: "2-digit", hour12: false, timeZone: CALENDAR_TIME_ZONE,
  }).format(new Date(value));
  const ranges = new Set(sessions.map((s) => time(s.starts_at) + " a " + time(s.ends_at) + " h"));
  return ranges.size === 0 ? "Por confirmar" : ranges.size === 1 ? [...ranges][0] : "Varía según el día";
}
