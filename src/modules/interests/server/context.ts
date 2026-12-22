import "server-only";
import { getPrototypeDatabase } from "@/lib/supabase/server";
import { InterestRepository } from "../repository";
export async function getInterestRepository(mutation = false, registration?: ConstructorParameters<typeof InterestRepository>[1]) {
  return new InterestRepository(await getPrototypeDatabase(mutation), registration);
}
