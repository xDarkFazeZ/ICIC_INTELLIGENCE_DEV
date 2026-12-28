import { createHmac, timingSafeEqual } from "node:crypto";

// El enlace lleva el id firmado: el folio es consecutivo y no sirve como credencial.
const sign = (id: string, secret: string) =>
  createHmac("sha256", secret).update("icic-seguimiento:" + id).digest("base64url");

export const trackingToken = (id: string, secret: string) =>
  id.replaceAll("-", "") + sign(id, secret);

/** Devuelve el id de la solicitud u orden, o null si la firma no corresponde. */
export function readTrackingToken(token: string, secret: string) {
  if (!/^[0-9a-f]{32}[\w-]{43}$/.test(token)) return null;
  const id = token.slice(0, 32).replace(/^(.{8})(.{4})(.{4})(.{4})(.{12})$/, "$1-$2-$3-$4-$5");
  return timingSafeEqual(Buffer.from(token.slice(32)), Buffer.from(sign(id, secret))) ? id : null;
}
