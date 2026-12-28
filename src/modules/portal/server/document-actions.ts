"use server";
import { revalidatePath } from "next/cache";
import { unstable_rethrow } from "next/navigation";
import { getPortalDatabase } from "@/lib/supabase/server";
import { documentKinds, type DocumentKind } from "../documents";
import { readDocument } from "./documents";
import { getTracking, trackingId } from "./tracking";

export type UploadState = { error?: string; done?: boolean };
const problems: Record<string, string> = {
  ICIC_LINK_INVALID: "Este enlace ya no está disponible. Pide uno nuevo al equipo.",
  ICIC_CLOSED: "Esta inscripción ya no recibe archivos. Contacta al equipo.",
  ICIC_IN_REVIEW: "Ya hay un pago en revisión. Te avisaremos cuando lo validemos.",
  ICIC_NOT_EXPECTED: "Esta inscripción no necesita ese archivo. Recarga la página.",
  ICIC_TOO_MANY_FILES: "Llegaste al máximo de archivos. Contacta al equipo.",
};

export async function uploadPortalDocument(
  token: string, kind: DocumentKind, _previous: UploadState, form: FormData,
): Promise<UploadState> {
  const id = trackingId(token);
  if (!id || !documentKinds.includes(kind)) return { error: problems.ICIC_LINK_INVALID };
  const file = form.get("file");
  if (!(file instanceof File) || !file.size) return { error: "Selecciona un archivo." };
  try {
    const current = await getTracking(id);
    if (!current) return { error: problems.ICIC_LINK_INVALID };
    if (kind !== "constancia" && current.reviewing) return { error: problems.ICIC_IN_REVIEW };
    const document = await readDocument(file);
    if (!document) return { error: "Sube un PDF o una foto en JPG o PNG de hasta 4 MB." };
    const db = await getPortalDatabase(true);
    const path = id + "/" + crypto.randomUUID() + "." + document.extension;
    const upload = await db.storage.from("comprobantes")
      .upload(path, document.bytes, { contentType: document.mime, upsert: false });
    if (upload.error) return { error: "No pudimos guardar el archivo. Vuelve a intentarlo." };
    const { error } = await db.rpc("icic_attach_document", {
      p_id: id, p_kind: kind, p_path: path, p_mime: document.mime, p_size: document.bytes.length,
      p_name: file.name.replace(/[\u0000-\u001f\u007f]/g, "").slice(-160) || "archivo",
    }).abortSignal(AbortSignal.timeout(15000));
    if (error) {
      // Solo se borra ante un rechazo definitivo: una respuesta perdida puede ocultar un guardado.
      if (problems[error.message]) await db.storage.from("comprobantes").remove([path]);
      else console.warn("Archivo por conciliar en comprobantes", path);
      return { error: problems[error.message] ?? "No pudimos comprobar el guardado. Recarga la página antes de reintentar." };
    }
    revalidatePath("/admin", "layout");
    revalidatePath("/mi-inscripcion/[token]", "page");
    return { done: true };
  } catch (error) {
    unstable_rethrow(error);
    return { error: "No pudimos comprobar el guardado. Recarga la página antes de reintentar." };
  }
}
