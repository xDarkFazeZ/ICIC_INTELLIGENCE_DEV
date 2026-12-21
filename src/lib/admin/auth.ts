import "server-only";
import { cookies, headers } from "next/headers";
import { getPrototypeSettings } from "../prototype/data-policy";
import { authClient } from "./session";

export async function actionAuth() {
  const request = await headers();
  getPrototypeSettings(process.env, request, true);
  const jar = await cookies();
  jar.delete("icic_admin");
  return authClient(request, {
    getAll: () => jar.getAll(),
    setAll: changes => {
      for (const { name, value, options } of changes) jar.set(name, value, options);
    },
  });
}
