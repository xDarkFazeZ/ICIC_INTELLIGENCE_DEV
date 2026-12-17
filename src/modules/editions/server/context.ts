import "server-only";
import { getPrototypeDatabase } from "@/lib/supabase/server";
import { EditionRepository } from "../repository";
export async function getEditionRepository(mutation = false) {
  return new EditionRepository(await getPrototypeDatabase(mutation));
}
