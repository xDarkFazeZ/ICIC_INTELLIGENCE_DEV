import "server-only";
import { getPrototypeDatabase } from "@/lib/supabase/server";
import { monthUtcRange } from "../model";
import type { CalendarSession } from "../types";
export async function getAdministrativeCalendar(month: string) {
  const db = await getPrototypeDatabase(),
    range = monthUtcRange(month);
  const [sessions, courses] = await Promise.all([
    db
      .from("edition_sessions")
      .select("id,edition_id,starts_at,ends_at", { count: "exact" })
      .gte("starts_at", range.from)
      .lt("starts_at", range.to)
      .order("starts_at")
      .order("id")
      .limit(1000)
      .abortSignal(AbortSignal.timeout(15000)),
    db
      .from("courses")
      .select("id,title", { count: "exact" })
      .is("archived_at", null)
      .order("title")
      .limit(500)
      .abortSignal(AbortSignal.timeout(15000)),
  ]);
  if (
    sessions.error ||
    courses.error ||
    (sessions.count ?? 0) > 1000 ||
    (courses.count ?? 0) > 500
  )
    throw new Error("CALENDAR_UNAVAILABLE");
  if (!sessions.data?.length)
    return { events: [] as CalendarSession[], courses: courses.data ?? [] };
  const editions = await db
    .from("course_editions")
    .select(
      "id,course_id,label,status,location,location_confirmed,facilitator_name,facilitator_status",
    )
    .is("archived_at", null)
    .in("id", [...new Set(sessions.data.map((s) => s.edition_id))])
    .abortSignal(AbortSignal.timeout(15000));
  if (editions.error) throw new Error("CALENDAR_UNAVAILABLE");
  const events: CalendarSession[] = sessions.data.flatMap((s) => {
    const ed = editions.data?.find((e) => e.id === s.edition_id),
      c = courses.data?.find((c) => c.id === ed?.course_id);
    if (!ed || !c) return [];
    return [
      {
        ...s,
        course_id: c.id,
        title: c.title,
        edition_label: ed.label,
        status: ed.status,
        location: ed.location,
        location_confirmed: ed.location_confirmed,
        facilitator_name: ed.facilitator_name,
        facilitator_status: ed.facilitator_status,
        href: "/admin/ediciones/" + ed.id,
      },
    ];
  });
  return { events, courses: courses.data ?? [] };
}
