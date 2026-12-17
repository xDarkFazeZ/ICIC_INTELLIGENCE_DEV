import "server-only";
import { getPrototypeDatabase } from "@/lib/supabase/server";
import { CourseDeletionService } from "../deletion";
import { SupabaseCourseDeletionRepository } from "../repositories/supabase-course-deletion-repository";
export async function getCourseDeletionService(mutation = false) {
  return new CourseDeletionService(
    new SupabaseCourseDeletionRepository(await getPrototypeDatabase(mutation)),
  );
}
