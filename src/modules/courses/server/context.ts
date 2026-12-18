import "server-only";
import { getPrototypeDatabase } from "@/lib/supabase/server";
import { CourseService } from "../services/course-service";
import { SupabaseCourseRepository } from "../repositories/supabase-course-repository";

// Sustituir este contexto local por sesión/permisos antes de exponer el módulo.
export async function getCourseService(mutation = false, form?: FormData) {
  const db = await getPrototypeDatabase(mutation);
  return new CourseService(
    new SupabaseCourseRepository(db, mutation ? form : undefined),
  );
}
