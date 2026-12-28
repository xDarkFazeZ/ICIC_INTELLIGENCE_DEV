import { readFile } from "node:fs/promises";
import path from "node:path";
import { unstable_rethrow } from "next/navigation";
import { z } from "zod";
import { getPrototypeDatabase } from "@/lib/supabase/server";
import { periodLabel } from "@/lib/period";
import { attendanceBlock } from "@/modules/editions/attendance";
import { attendanceFileName, attendanceSheet } from "@/modules/editions/attendance-sheet";
import { EditionRepository } from "@/modules/editions/repository";
import { modalityLabel } from "@/modules/portal/presentation";

const message = (text: string, status: number) =>
  new Response(text, { status, headers: { "Content-Type": "text/plain; charset=utf-8" } });

/** Descarga la lista de asistencia del grupo. Exige sesión de administrador. */
export async function GET(_request: Request, { params }: RouteContext<"/admin/ediciones/[id]/asistencia">) {
  const db = await getPrototypeDatabase();
  const id = z.uuid().safeParse((await params).id);
  if (!id.success) return message("No se encontró el grupo.", 404);
  try {
    const edition = await new EditionRepository(db).detail(id.data);
    if (!edition) return message("No se encontró el grupo.", 404);
    const block = attendanceBlock(edition);
    if (block) return message(block, 409);
    const names: string[] = [];
    for (let offset = 0; ; offset += 500) {
      const { data, error } = await db.from("icic_directory").select("id,full_name")
        .eq("edition_id", edition.id).eq("status", "confirmada")
        .order("id").range(offset, offset + 499).abortSignal(AbortSignal.timeout(15000));
      if (error) throw error;
      names.push(...data.map(row => row.full_name));
      if (data.length < 500) break;
    }
    // Una lista incompleta pasaría inadvertida para el instructor.
    if (names.length !== edition.confirmed) throw new Error("ROSTER_MISMATCH");
    const group = edition.label ?? (edition.period_month ? periodLabel(edition.period_month) : "Grupo");
    const file = await attendanceSheet({
      course: edition.course_title,
      group,
      facilitatorRole: edition.facilitator_role === "ponentes" ? "Ponentes" : "Instructor",
      facilitator: edition.facilitator_name ?? "por confirmar",
      modality: modalityLabel(edition.modality).replace("Modalidad por", "por"),
      location: edition.location ?? (edition.modality === "virtual" ? "en línea" : "por confirmar"),
      sessions: edition.sessions,
      names,
    }, await readFile(path.join(process.cwd(), "public", "ICIC.jpg")));
    return new Response(new Uint8Array(file), {
      headers: {
        "Content-Type": "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet",
        "Content-Disposition": 'attachment; filename="' + attendanceFileName(edition.course_title, group) + '"',
        "Cache-Control": "private, no-store",
      },
    });
  } catch (error) {
    unstable_rethrow(error);
    return message("No se pudo generar la lista. Vuelve a intentarlo.", 500);
  }
}
