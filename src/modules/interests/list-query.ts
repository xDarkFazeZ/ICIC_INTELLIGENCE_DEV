import { z } from "zod";
import { InterestError } from "./service";
import { isMonth } from "../../lib/period";
export type InterestSearch = Record<string, string | string[] | undefined>;
export type InterestListQuery = {
  page: number;
  outside: boolean;
  openOnly: boolean;
  courseId?: string;
  personId?: string;
  topic?: string;
  period?: string;
  editionId?: string;
};
export const firstValue = (value: string | string[] | undefined) =>
  typeof value === "string" ? value : "";
export function parseInterestQuery(params: InterestSearch): InterestListQuery {
  const period = firstValue(params.periodo) || undefined;
  const editionId = firstValue(params.edicion) || undefined;
  if (
    (period && period !== "sin-periodo" && !isMonth(period)) ||
    (editionId && !z.uuid().safeParse(editionId).success)
  )
    throw new InterestError("El filtro de periodo o edición no es válido.");
  const courseId = firstValue(params.curso_id) || undefined;
  const personId = firstValue(params.persona) || undefined;
  if (
    (courseId && !z.uuid().safeParse(courseId).success) ||
    (personId && !z.uuid().safeParse(personId).success)
  )
    throw new InterestError(
      "El filtro de curso o persona no es válido. Vuelve a todas las solicitudes.",
    );
  const topic = firstValue(params.tema).trim().slice(0, 180) || undefined;
  const outside = firstValue(params.filtro) === "fuera" || !!topic;
  if (courseId && outside)
    throw new InterestError(
      "Selecciona un curso del catálogo o un tema fuera del catálogo.",
    );
  return {
    ...(period ? { period } : {}),
    ...(editionId ? { editionId } : {}),
    page: Math.min(
      100000,
      Math.max(1, Math.floor(Number(firstValue(params.pagina)) || 1)),
    ),
    outside,
    openOnly: outside || firstValue(params.abiertas) === "1",
    courseId,
    personId,
    topic,
  };
}
export function interestListHref(query: Partial<InterestListQuery>, page = 1) {
  const params = new URLSearchParams();
  if (query.period) params.set("periodo", query.period);
  if (query.editionId) params.set("edicion", query.editionId);
  if (query.courseId) params.set("curso_id", query.courseId);
  if (query.personId) params.set("persona", query.personId);
  if (query.topic) params.set("tema", query.topic);
  if (query.outside) params.set("filtro", "fuera");
  if (query.openOnly) params.set("abiertas", "1");
  if (page > 1) params.set("pagina", String(page));
  return "/admin/solicitudes" + (params.size ? "?" + params.toString() : "");
}
