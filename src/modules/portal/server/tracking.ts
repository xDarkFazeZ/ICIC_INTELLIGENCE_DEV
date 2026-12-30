import "server-only";
import { unstable_rethrow } from "next/navigation";
import { getPortalDatabase } from "@/lib/supabase/server";
import { readTrackingToken, trackingToken } from "../tracking-token";
import type { PaymentAccount, TrackingData } from "../types";

function secret() {
  const key = process.env.SUPABASE_SECRET_KEY;
  if (!key) throw new Error("TRACKING_NOT_CONFIGURED");
  return key;
}
export const trackingPath = (id: string) => "/mi-inscripcion/" + trackingToken(id, secret());
export const trackingId = (token: string) => readTrackingToken(token, secret());

export async function getTracking(id: string) {
  const db = await getPortalDatabase();
  const { data, error } = await db.rpc("icic_tracking", { p_id: id })
    .abortSignal(AbortSignal.timeout(15000));
  if (error) throw new Error("TRACKING_UNAVAILABLE");
  return data;
}

/** Portada, fechas y lugar del grupo. Es un complemento: si falla, el pago se muestra igual. */
export async function getTrackedCourse({ order_id, request_id }: TrackingData) {
  try {
    const db = await getPortalDatabase();
    const signal = AbortSignal.timeout(10000);
    const link = order_id
      ? await db.from("registration_orders").select("edition_id").eq("id", order_id).abortSignal(signal).maybeSingle()
      : request_id
        ? await db.from("portal_interest_requests").select("edition_id").eq("request_id", request_id).abortSignal(signal).maybeSingle()
        : null;
    if (!link?.data) return null;
    const id = link.data.edition_id;
    const [edition, sessions] = await Promise.all([
      db.from("course_editions")
        .select("course_id,modality,location,location_confirmed,facilitator_name,facilitator_status,facilitator_role")
        .eq("id", id).abortSignal(signal).maybeSingle(),
      db.from("edition_sessions").select("starts_at,ends_at").eq("edition_id", id)
        .order("starts_at").limit(200).abortSignal(signal),
    ]);
    if (!edition.data || sessions.error) return null;
    const course = await db.from("courses").select("slug,category,image_path,image_alt")
      .eq("id", edition.data.course_id).abortSignal(signal).maybeSingle();
    return course.data ? { ...edition.data, ...course.data, sessions: sessions.data } : null;
  } catch (error) {
    unstable_rethrow(error);
    return null;
  }
}

/** Estudiante y público, también con precio de afiliado, usan la cuenta de público. */
export async function getPaymentAccount(priceType: string | null): Promise<PaymentAccount | null> {
  const db = await getPortalDatabase();
  const { data } = await db.from("payment_accounts").select("bank,holder,clabe")
    .eq("audience", priceType === "afiliado" ? "afiliado" : "publico")
    .abortSignal(AbortSignal.timeout(10000)).maybeSingle();
  return data;
}
