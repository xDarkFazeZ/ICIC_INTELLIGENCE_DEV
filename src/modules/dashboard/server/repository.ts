import "server-only";
import { getPrototypeDatabase } from "@/lib/supabase/server";
import { EditionRepository } from "@/modules/editions/repository";
import { InterestRepository } from "@/modules/interests/repository";
export async function getDashboardSnapshot(month: string) {
  const db = await getPrototypeDatabase(),
    repo = new EditionRepository(db);
  const editions = (await repo.forPeriod(month)).filter(
    (e) => e.status !== "cancelada",
  );
  const ids = editions.map((e) => e.id),
    courseIds = [...new Set(editions.map((e) => e.course_id))];
  const [demand, plan, review, activity] = await Promise.all([
    new InterestRepository(db).courseCounts(courseIds, month),
    repo.planningSummary(month),
    ids.length
      ? db
          .from("portal_interest_requests")
          .select("request_id", { count: "exact", head: true })
          .eq("state", "review")
          .in("edition_id", ids)
          .abortSignal(AbortSignal.timeout(15000))
      : Promise.resolve({ count: 0, error: null }),
    ids.length
      ? db
          .from("portal_interest_requests")
          .select("request_id,edition_id,state,interest_id,created_at")
          .in("state", ["registered", "review"])
          .in("edition_id", ids)
          .order("created_at", { ascending: false })
          .order("request_id")
          .limit(5)
          .abortSignal(AbortSignal.timeout(15000))
      : Promise.resolve({ data: [], error: null }),
  ]);
  if (review.error || activity.error) throw new Error("DASHBOARD_UNAVAILABLE");
  const sessions = editions
    .flatMap((e) =>
      e.sessions.map((s) => ({
        ...s,
        title: e.course_title,
        location: e.location,
        location_confirmed: e.location_confirmed,
      })),
    )
    .sort(
      (a, b) =>
        a.starts_at.localeCompare(b.starts_at) || a.id.localeCompare(b.id),
    );
  return {
    editions,
    demand,
    plan,
    review: review.count ?? 0,
    activity: activity.data ?? [],
    sessions,
  };
}
