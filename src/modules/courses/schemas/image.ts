import { z } from "zod";

export const imageAltSchema = z
  .string()
  .trim()
  .min(1)
  .max(180)
  .regex(/^[^\p{Cc}]+$/u);
export function ownsImage(id: string, path?: string | null): path is string {
  if (!path || !z.uuid().safeParse(id).success || !path.startsWith(id + "/"))
    return false;
  return (
    /^[a-f0-9-]{36}\.webp$/.test(path.slice(37)) &&
    z.uuidv4().safeParse(path.slice(37, -5)).success
  );
}
export function imageUrl(id: string, path?: string | null) {
  const base = process.env.NEXT_PUBLIC_SUPABASE_URL;
  return base && ownsImage(id, path)
    ? new URL("/storage/v1/object/public/course-images/" + path, base).href
    : undefined;
}
