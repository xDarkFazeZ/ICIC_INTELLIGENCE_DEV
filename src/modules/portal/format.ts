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
export const offeringHours = (o: PublicOffering) =>
  o.sessions.reduce(
    (n, s) => n + (Date.parse(s.ends_at) - Date.parse(s.starts_at)) / 3600000,
    0,
  );
