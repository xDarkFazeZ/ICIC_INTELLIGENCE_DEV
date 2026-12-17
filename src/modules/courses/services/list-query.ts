import type { CourseListQuery } from "../types";
import { isMonth } from "../../../lib/period";

export type CourseSearchParams = Record<string, string | string[] | undefined>;
export function firstSearchValue(value: string | string[] | undefined) {
  return Array.isArray(value) ? (value[0] ?? "") : (value ?? "");
}
export function courseListQuery(params: CourseSearchParams): CourseListQuery {
  const page = Number(firstSearchValue(params.page));
  const status = firstSearchValue(params.estado);
  const period = firstSearchValue(params.periodo);
  return {
    ...(period === "sin-periodo" || isMonth(period) ? { period } : {}),
    q: firstSearchValue(params.q).trim().slice(0, 80),
    status: status === "active" || status === "inactive" ? status : "all",
    page: Number.isSafeInteger(page) && page > 0 ? Math.min(page, 100000) : 1,
    pageSize: 10,
  };
}
export function courseListHref(query: CourseListQuery, page: number) {
  const params = new URLSearchParams();
  if (query.q) params.set("q", query.q);
  if (query.period) params.set("periodo", query.period);
  if (query.status !== "all") params.set("estado", query.status);
  if (page > 1) params.set("page", String(page));
  return "/admin/cursos" + (params.size ? "?" + params.toString() : "");
}
