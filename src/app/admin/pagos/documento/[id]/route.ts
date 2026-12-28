import { NextResponse } from "next/server";
import { z } from "zod";
import { getPrototypeDatabase } from "@/lib/supabase/server";

/** Abre un archivo privado con un enlace de un minuto. Exige sesión de administrador. */
export async function GET(_request: Request, { params }: RouteContext<"/admin/pagos/documento/[id]">) {
  const db = await getPrototypeDatabase();
  const id = z.uuid().safeParse((await params).id);
  const missing = () => new NextResponse("No se encontró el archivo.", {
    status: 404, headers: { "Content-Type": "text/plain; charset=utf-8" },
  });
  if (!id.success) return missing();
  const { data } = await db.from("portal_documents").select("path").eq("id", id.data).maybeSingle();
  if (!data) return missing();
  const signed = await db.storage.from("comprobantes").createSignedUrl(data.path, 60);
  if (signed.error) return missing();
  return NextResponse.redirect(signed.data.signedUrl, { status: 303, headers: { "Referrer-Policy": "no-referrer" } });
}
