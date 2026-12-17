import { z } from "zod";

export const courseInputSchema = z
  .object({
    title: z
      .string()
      .trim()
      .min(3, "Escribe un título de al menos 3 caracteres.")
      .max(160, "Usa hasta 160 caracteres."),
    slug: z
      .string()
      .trim()
      .toLowerCase()
      .min(3, "Escribe un identificador de al menos 3 caracteres.")
      .max(180, "Usa hasta 180 caracteres.")
      .regex(
        /^[a-z0-9]+(?:-[a-z0-9]+)*$/,
        "Usa letras sin acentos, números y guiones entre palabras.",
      ),
    category: z.string().trim().max(80, "Usa hasta 80 caracteres.").default(""),
    level: z.string().trim().max(60, "Usa hasta 60 caracteres.").default(""),
    description: z
      .string()
      .trim()
      .max(3000, "Usa hasta 3,000 caracteres.")
      .default(""),
    syllabus: z
      .string()
      .trim()
      .max(12000, "Usa hasta 12,000 caracteres.")
      .default(""),
    active: z.boolean(),
  })
  .strict();
export const courseIdSchema = z.uuid();
export const courseRevisionSchema = z.string().regex(/^[a-f0-9]{64}$/);
export function suggestCourseSlug(title: string) {
  return title
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "")
    .slice(0, 180)
    .replace(/-+$/g, "");
}
