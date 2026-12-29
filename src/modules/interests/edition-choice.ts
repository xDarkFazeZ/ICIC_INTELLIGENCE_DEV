import { addDays, dateKey, moveMonth } from "../calendar/model";

const timeZone = "America/Mexico_City";
const weekdays = ["lunes", "martes", "miércoles", "jueves", "viernes", "sábado", "domingo"];

export type EditionChoice = {
  id: string;
  course_id: string;
  label: string | null;
  month: string;
  dates: string;
  schedule: string;
};
type Session = { starts_at: string; ends_at: string };
type EditionDates = {
  id: string;
  course_id: string;
  label: string | null;
  period_month: string | null;
  start_date: string | null;
  end_date: string | null;
};

function dayRange(first: string, last: string) {
  return new Intl.DateTimeFormat("es-MX", {
    day: "numeric",
    month: "long",
    year: "numeric",
    timeZone: "UTC",
  }).formatRange(new Date(first + "T12:00:00Z"), new Date(last + "T12:00:00Z"));
}
function dayNames(days: number[]) {
  const names = days.map((d) => weekdays[d]);
  if (days.length > 2 && days.at(-1)! - days[0] === days.length - 1)
    return names[0] + " a " + names.at(-1);
  return new Intl.ListFormat("es-MX").format(names);
}

/** «lunes a viernes, 16:00 a 20:00»; agrupa los días que comparten horario. */
export function sessionSchedule(sessions: Session[]) {
  const time = new Intl.DateTimeFormat("es-MX", {
    hour: "2-digit",
    minute: "2-digit",
    hourCycle: "h23",
    timeZone,
  });
  const groups = new Map<string, Set<number>>();
  for (const s of sessions) {
    const hours = time.format(new Date(s.starts_at)) + " a " + time.format(new Date(s.ends_at));
    const day = (new Date(dateKey(s.starts_at) + "T12:00:00Z").getUTCDay() + 6) % 7;
    groups.set(hours, (groups.get(hours) ?? new Set()).add(day));
  }
  return [...groups]
    .map(([hours, days]) => dayNames([...days].sort((a, b) => a - b)) + ", " + hours)
    .join("; ")
    .slice(0, 300);
}

/** Grupos que todavía no terminan, del más próximo al más lejano. */
export function editionChoices(
  editions: EditionDates[],
  sessions: (Session & { edition_id: string })[],
  today: string,
): EditionChoice[] {
  return editions
    .flatMap((e) => {
      if (!e.period_month) return [];
      const own = sessions.filter((s) => s.edition_id === e.id);
      const days = own.map((s) => dateKey(s.starts_at)).sort();
      const month = e.period_month.slice(0, 7);
      const first = days[0] ?? e.start_date;
      const last = days.at(-1) ?? e.end_date ?? e.start_date;
      if ((last ?? addDays(moveMonth(month, 1) + "-01", -1)) < today) return [];
      return [{
        order: first ?? month + "-99",
        choice: {
          id: e.id,
          course_id: e.course_id,
          label: e.label,
          month,
          dates: first && last ? dayRange(first, last) : "",
          schedule: sessionSchedule(own),
        },
      }];
    })
    .sort((a, b) => a.order.localeCompare(b.order))
    .map((e) => e.choice);
}
