import "server-only";
import { getPrototypeDatabase } from "@/lib/supabase/server";
import { InterestRepository } from "../repository";
export async function getInterestRepository(mutation = false) {
  return new InterestRepository(await getPrototypeDatabase(mutation));
}
