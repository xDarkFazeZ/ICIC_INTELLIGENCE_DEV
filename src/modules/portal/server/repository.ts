import "server-only";
import { getPortalDatabase } from "@/lib/supabase/server";
import { portalMonth } from "../portal-month";
import type { PublicOffering } from "../types";

/** Catálogo del portal: solo los grupos del mes que toca, para que cambie solo al terminar cada mes. */
export async function getPublicOfferings(): Promise<PublicOffering[]> {
  const db = await getPortalDatabase();
  const today = new Intl.DateTimeFormat("en-CA", {
    timeZone: "America/Mexico_City",
  }).format(new Date());
  const editions = await db
    .from("course_editions")
    .select(
      "id,course_id,label,period_month,start_date,activity_type,modality,location,location_confirmed,facilitator_name,facilitator_status,facilitator_role,min_participants,capacity,syllabus_delivery",
    )
    .is("archived_at", null)
    .eq("visibility", "publica")
    .eq("portal_interest_enabled", true)
    .in("status", ["borrador", "aprobada", "publicada"])
    .gte("period_month", today.slice(0, 7) + "-01")
    .order("period_month")
    .order("start_date")
    .order("id")
    .limit(100)
    .abortSignal(AbortSignal.timeout(15000));
  if (editions.error) throw new Error("CATALOG_UNAVAILABLE");
  if (!editions.data?.length) return [];
  const ids = editions.data.map((e) => e.id);
  const [courses, prices, sessions] = await Promise.all([
    db
      .from("courses")
      .select("*")
      .is("archived_at", null)
      .eq("active", true)
      .in(
        "id",
        editions.data.map((e) => e.course_id),
      )
      .abortSignal(AbortSignal.timeout(15000)),
    db
      .from("edition_prices")
      .select(
        "id,edition_id,price_type,base_amount,tax_amount,currency,tax_mode,invoice_tax_rate",
      )
      .in("edition_id", ids)
      .abortSignal(AbortSignal.timeout(15000)),
    db
      .from("edition_sessions")
      .select("id,edition_id,room_id,starts_at,ends_at")
      .in("edition_id", ids)
      .order("starts_at")
      .limit(5000)
      .abortSignal(AbortSignal.timeout(15000)),
  ]);
  if (courses.error || prices.error || sessions.error)
    throw new Error("CATALOG_UNAVAILABLE");
  const offerings = editions.data.flatMap(({ start_date, ...e }) => {
    const c = courses.data?.find((c) => c.id === e.course_id);
    if (!c || !e.period_month) return [];
    return [
      {
        ...e,
        period_month: e.period_month,
        slug: c.slug,
        title: c.title,
        image_path: c.image_path,
        image_alt: c.image_alt,
        category: c.category,
        description: c.description,
        accepts_registration: !start_date || start_date >= today,
        prices: prices.data?.filter((p) => p.edition_id === e.id) ?? [],
        sessions: sessions.data?.filter((s) => s.edition_id === e.id) ?? [],
      },
    ];
  });
  const month = portalMonth(offerings.map((o) => o.period_month), today.slice(0, 7));
  return offerings.filter((o) => o.period_month.slice(0, 7) === month);
}
