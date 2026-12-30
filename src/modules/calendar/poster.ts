import { isMonth } from "../../lib/period";

export const POSTER_BUCKET = "calendarios";
export type Poster = { name: string; url: string };
const NAME = /^[0-9a-f]{8}-[0-9a-f]{4}-4[0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}\.webp$/;

/** Dirección pública de la imagen, o nada si el mes o el nombre no son los que genera el servidor. */
export function posterUrl(month: string, name: string, base = process.env.NEXT_PUBLIC_SUPABASE_URL) {
  return base && isMonth(month) && NAME.test(name)
    ? new URL("/storage/v1/object/public/" + POSTER_BUCKET + "/" + month + "/" + name, base).href
    : undefined;
}
