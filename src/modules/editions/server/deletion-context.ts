import "server-only";
import { getPrototypeDatabase } from "@/lib/supabase/server";
import { EditionDeletionService } from "../deletion";
import { SupabaseEditionDeletionRepository } from "../deletion-repository";

export async function getEditionDeletionService(mutation = false) {
  return new EditionDeletionService(
    new SupabaseEditionDeletionRepository(
      await getPrototypeDatabase(mutation),
    ),
  );
}
