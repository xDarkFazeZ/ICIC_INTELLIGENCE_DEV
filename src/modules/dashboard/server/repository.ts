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
  const courseIds = [...new Set(editions.map((e) => e.course_id))];
  const demand = await new InterestRepository(db).courseCounts(courseIds, month);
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
    sessions,
  };
}

/** Lo que falta atender del portal, de todos los meses. Lo ya resuelto no se incluye. */
export async function getPortalInbox() {
  const db = await getPrototypeDatabase();
  const signal = () => AbortSignal.timeout(15000);
  const [requests, payments, contacts] = await Promise.all([
    db.from("portal_interest_requests")
      .select("request_id,edition_id,payload,folio,created_at", { count: "exact" })
      .eq("state", "review").order("created_at").order("request_id").limit(5).abortSignal(signal()),
    db.from("payments").select("id,order_id,method,created_at", { count: "exact" })
      .in("status", ["pendiente", "por_validar"]).order("created_at").order("id").limit(5).abortSignal(signal()),
    db.rpc("icic_portal_new_contacts", {}).abortSignal(signal()),
  ]);
  if (requests.error || payments.error) throw new Error("PORTAL_INBOX_UNAVAILABLE");
  const [editions, people] = await Promise.all([
    db.from("course_editions").select("id,course_id")
      .in("id", [...new Set(requests.data.map(r => r.edition_id))]).abortSignal(signal()),
    db.from("icic_directory").select("order_id,full_name,course,folio")
      .in("order_id", payments.data.map(p => p.order_id)).abortSignal(signal()),
  ]);
  if (editions.error || people.error) throw new Error("PORTAL_INBOX_UNAVAILABLE");
  const courses = await db.from("courses").select("id,title")
    .in("id", [...new Set(editions.data.map(e => e.course_id))]).abortSignal(signal());
  if (courses.error) throw new Error("PORTAL_INBOX_UNAVAILABLE");
  const items = [
    ...requests.data.map(r => ({
      id: r.request_id, name: r.payload.full_name, folio: r.folio, created_at: r.created_at,
      course: courses.data.find(c => c.id === editions.data.find(e => e.id === r.edition_id)?.course_id)?.title,
      task: "Confirmar contacto", href: "/admin/solicitudes/portal",
    })),
    ...payments.data.map(p => {
      const person = people.data.find(row => row.order_id === p.order_id);
      return {
        id: p.id, name: person?.full_name ?? "Orden de pago", folio: person?.folio ?? null, created_at: p.created_at,
        course: person?.course, task: p.method === "fecap" ? "Revisar carta FECAP" : "Revisar comprobante",
        href: "/admin/pagos?orden=" + p.order_id + "#o-" + p.order_id,
      };
    }),
  ].sort((a, b) => a.created_at.localeCompare(b.created_at));
  return {
    review: requests.count ?? 0,
    payments: payments.count ?? 0,
    items,
    // Es un aviso aparte: si falla, los demás pendientes se muestran igual.
    contacts: contacts.error ? null : contacts.data,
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
