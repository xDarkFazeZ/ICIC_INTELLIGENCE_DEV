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
  const [demand, review, activity] = await Promise.all([
    new InterestRepository(db).courseCounts(courseIds, month),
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
    review: review.count ?? 0,
    activity: activity.data ?? [],
    sessions,
  };
}

export async function annualGroups(year: string) {
  const db = await getPrototypeDatabase();
  const groups = [];
  // The enrollment-count function accepts at most 100 editions per call.
  for (let offset = 0; ; offset += 100) {
    const { data, error } = await db.from("course_editions")
      .select("id,period_month")
      .is("archived_at", null)
      .neq("status", "cancelada")
      .gte("period_month", year + "-01-01")
      .lte("period_month", year + "-12-31")
      .order("id").range(offset, offset + 99)
      .abortSignal(AbortSignal.timeout(15000));
    if (error || !data) throw new Error("PERIOD_UNAVAILABLE");
    if (!data.length) break;
    const counts = await db.rpc("icic_edition_enrollment_counts", {
      p_edition_ids: data.map(group => group.id),
    }).abortSignal(AbortSignal.timeout(15000));
    if (counts.error || counts.data?.length !== data.length) throw new Error("COUNTS_UNAVAILABLE");
    const enrolled = counts.data.filter(row => Number(row.confirmed_count) > 0);
    const sessions = [];
    if (enrolled.length) {
      for (let start = 0; ; start += 500) {
        const page = await db.from("edition_sessions")
          .select("edition_id,starts_at,ends_at")
          .in("edition_id", enrolled.map(row => row.edition_id))
          .order("id").range(start, start + 499)
          .abortSignal(AbortSignal.timeout(15000));
        if (page.error || !page.data) throw new Error("SESSIONS_UNAVAILABLE");
        sessions.push(...page.data);
        if (page.data.length < 500) break;
      }
    }
    for (const row of enrolled) {
      const period = data.find(group => group.id === row.edition_id)?.period_month;
      if (!period) throw new Error("MISSING_PERIOD");
      groups.push({
        period,
        confirmed: Number(row.confirmed_count),
        sessions: sessions.filter(session => session.edition_id === row.edition_id),
      });
    }
    if (data.length < 100) break;
  }
  return groups;
}
