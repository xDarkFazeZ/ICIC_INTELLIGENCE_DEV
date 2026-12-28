import { mxn, priceQuote } from "@/modules/editions/pricing";
import type { PublicOffering } from "./types";

export const normalizeSearch = (value: string) =>
  value
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .toLowerCase();
export const modalityLabel = (value: string | null) =>
  (
    ({
      presencial: "Presencial",
      virtual: "En línea",
      hibrida: "Híbrida",
    }) as Record<string, string>
  )[value ?? ""] ?? "Modalidad por confirmar";
export const priceTypeLabel = (value: string) =>
  (
    ({
      afiliado: "Afiliado",
        publico_afiliado: "Público general con precio de afiliado",
      publico: "Público general",
      estudiante: "Estudiante",
      empresarial: "Empresarial",
      otro: "Otra tarifa",
    }) as Record<string, string>
  )[value] ?? value;

export const methodLabel = (value: string) =>
  ({ transferencia: "transferencia", efectivo: "efectivo", fecap: "FECAP" })[value] ?? value;

export function offeringPrice(offering: PublicOffering) {
  if (!offering.prices.length)
    return {
      label: "Tarifas por confirmar",
      detail: "Consulta las condiciones de la edición.",
    };
  const prices = offering.prices
    .map((price) => ({
      price,
      amount: priceQuote(
        {
          ...price,
          base_amount: String(price.base_amount),
          tax_amount: String(price.tax_amount),
          invoice_tax_rate: String(price.invoice_tax_rate),
        },
        false,
      ).total,
    }))
    .sort((a, b) => a.amount - b.amount);
  if (prices.every((item) => item.amount === 0))
    return {
      label: "Sin costo",
      detail: "Actividad sin costo de participación.",
    };
  const lowest = prices[0];
  return {
    label: (prices.length > 1 ? "Desde " : "") + mxn(lowest.amount) + " MXN",
    detail:
      "Tarifa " +
      priceTypeLabel(lowest.price.price_type).toLocaleLowerCase("es-MX") +
      (lowest.price.tax_mode === "invoice_optional" ? " sin factura." : "."),
  };
}

export function offeringDateRange(offering: PublicOffering) {
  if (!offering.sessions.length) return "Fechas por confirmar";
  const dates = offering.sessions.map((session) => session.starts_at).sort();
  const format = new Intl.DateTimeFormat("es-MX", {
    day: "numeric",
    month: "short",
    year: "numeric",
    timeZone: "America/Mexico_City",
  });
  return format.formatRange(
    new Date(dates[0]),
    new Date(dates[dates.length - 1]),
  );
}

export function coursePhoto(category: string | null, slug = "") {
  const subject = normalizeSearch((category ?? "") + " " + slug);
  if (/tablaroca|acabados|construccion/.test(subject))
    return {
      src: "/portal/oficios.webp",
      alt: "Herramientas y planos de un taller de oficios; imagen de referencia.",
    };
  if (/seguridad|normas|auditor/.test(subject))
    return {
      src: "/portal/construccion.webp",
      alt: "Estructura de un edificio en construcción; imagen de referencia.",
    };
  if (/fiscal|charla|emprendimiento/.test(subject))
    return {
      src: "/portal/capacitacion.webp",
      alt: "Asistentes a una conferencia profesional; imagen de referencia.",
    };
  if (/bim|software|autocad|civil/.test(subject))
    return {
      src: "/portal/planos.webp",
      alt: "Planos arquitectónicos e instrumentos de dibujo; imagen de referencia.",
    };
  if (/valuacion/.test(subject))
    return {
      src: "/portal/hero.webp",
      alt: "Fachada de arquitectura contemporánea; imagen de referencia.",
    };
  return {
    src: "/portal/proyectos.webp",
    alt: "Profesionales revisando planos y presupuestos; imagen de referencia.",
  };
}
