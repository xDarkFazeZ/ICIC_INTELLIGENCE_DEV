import type { PublicOffering } from "./types";
export const localDate = (v: string) =>
  new Intl.DateTimeFormat("es-MX", {
    dateStyle: "long",
    timeZone: "America/Mexico_City",
  }).format(new Date(v));
export const localTime = (v: string) =>
  new Intl.DateTimeFormat("es-MX", {
    hour: "2-digit",
    minute: "2-digit",
    hour12: false,
    timeZone: "America/Mexico_City",
  }).format(new Date(v));
export function offeringDates(o: PublicOffering) {
  if (!o.sessions.length) return "Fechas por confirmar";
  return [
    ...new Set(
      o.sessions.map((s) =>
        new Intl.DateTimeFormat("es-MX", {
          day: "numeric",
          month: "short",
          year: "numeric",
          timeZone: "America/Mexico_City",
        }).format(new Date(s.starts_at)),
      ),
    ),
  ].join(" · ");
}
export const offeringHours = (o: PublicOffering) =>
  o.sessions.reduce(
    (n, s) => n + (Date.parse(s.ends_at) - Date.parse(s.starts_at)) / 3600000,
    0,
  );
