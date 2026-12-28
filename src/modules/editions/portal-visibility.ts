import type { EditionItem } from "./types";

type PortalFields = Pick<EditionItem, "portal_interest_enabled" | "visibility" | "status" | "period_month" | "course_active" | "prices">;

/** Lo que impide que los clientes vean el grupo, o null si solo falta mostrarlo. */
export function portalBlock(edition: PortalFields) {
  if (edition.visibility === "privada") return "Es un grupo privado y no se publica en el portal.";
  if (!["borrador", "aprobada", "publicada"].includes(edition.status))
    return "Los grupos en curso, finalizados, cancelados o reprogramados no aparecen en el portal.";
  if (!edition.course_active) return "Activa el curso en el catálogo para poder mostrarlo.";
  if (!edition.period_month) return "Asigna el mes del grupo para poder mostrarlo.";
  if (!edition.prices.length) return "Agrega las tarifas del grupo para poder mostrarlo.";
  return null;
}

export type PortalState = "visible" | "programado" | "pasado" | "oculto";

/** `listed`: el grupo está en el catálogo público en este momento. */
export function portalState(edition: PortalFields, listed: boolean, currentMonth: string): PortalState {
  if (listed) return "visible";
  const missing = portalBlock(edition);
  if (!edition.portal_interest_enabled || missing) return "oculto";
  return edition.period_month!.slice(0, 7) < currentMonth ? "pasado" : "programado";
}

export const portalStateLabel: Record<PortalState, string> = {
  visible: "Visible en el portal",
  programado: "Se mostrará en su mes",
  pasado: "Ya pasó su mes en el portal",
  oculto: "Oculto en el portal",
};
