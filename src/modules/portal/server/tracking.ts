import "server-only";
import { getPortalDatabase } from "@/lib/supabase/server";
import { readTrackingToken, trackingToken } from "../tracking-token";
import type { PaymentAccount } from "../types";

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

/** Estudiante y público, también con precio de afiliado, usan la cuenta de público. */
export async function getPaymentAccount(priceType: string | null): Promise<PaymentAccount | null> {
  const db = await getPortalDatabase();
  const { data } = await db.from("payment_accounts").select("bank,holder,clabe")
    .eq("audience", priceType === "afiliado" ? "afiliado" : "publico")
    .abortSignal(AbortSignal.timeout(10000)).maybeSingle();
  return data;
}
