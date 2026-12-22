import Link from "next/link";
import { Card } from "@/components/ui/card";
import { getPrototypeDatabase } from "@/lib/supabase/server";
import { statuses, type DirectoryRow } from "@/modules/registrations/types";

type Member = Pick<DirectoryRow, "id" | "full_name" | "folio" | "status">;

export async function GroupRoster({ editionId }: { editionId: string }) {
  const db = await getPrototypeDatabase();
  const members: Member[] = [];
  for (let offset = 0; ; offset += 500) {
    const { data, error } = await db.from("icic_directory")
      .select("id,full_name,folio,status")
      .eq("edition_id", editionId)
      .in("status", ["confirmada", "preinscrita"])
      .order("status").order("full_name").order("id")
      .range(offset, offset + 499);
    if (error) return <Card role="alert">No se pudo consultar la lista de alumnos del grupo.</Card>;
    members.push(...data);
    if (data.length < 500) break;
  }
  return (
    <Card id="alumnos" className="scroll-mt-24 space-y-3">
      <h2 className="text-lg font-semibold">Alumnos del grupo</h2>
      {members.length ? (
        <ul className="divide-y divide-border">
          {members.map(member => (
            <li key={member.id} className="flex flex-wrap items-center justify-between gap-3 py-3 text-sm">
              <div className="min-w-0 wrap-anywhere">
                <Link href={"/admin/inscripciones/" + member.id} className="font-semibold text-primary hover:underline">
                  {member.full_name}
                </Link>
                <p className="mt-1 text-xs text-muted">{member.folio}</p>
              </div>
              <span className={"rounded-md px-2 py-1 text-xs font-semibold " +
                (member.status === "confirmada" ? "bg-success-soft text-success" : "bg-warning-soft text-warning")}>
                {statuses[member.status]}
              </span>
            </li>
          ))}
        </ul>
      ) : <p className="text-sm text-muted">Aún no hay alumnos preinscritos ni inscritos.</p>}
    </Card>
  );
}
