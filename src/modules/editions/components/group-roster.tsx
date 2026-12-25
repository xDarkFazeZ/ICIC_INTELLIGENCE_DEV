import Link from "next/link";
import { cache } from "react";
import { Card } from "@/components/ui/card";
import { getPrototypeDatabase } from "@/lib/supabase/server";
import { balanceOf } from "@/modules/registrations/payment-state";
import { mxn } from "../pricing";
import { RosterTable, type Member } from "./roster-table";

// La lista y las cuentas comparten una sola consulta por petición.
const groupMembers = cache(async (editionId: string): Promise<Member[] | null> => {
  const db = await getPrototypeDatabase();
  const members: Member[] = [];
  for (let offset = 0; ; offset += 500) {
    const { data, error } = await db.from("icic_directory")
      .select("id,full_name,folio,status,quoted_total,paid,grouped,price_type")
      .eq("edition_id", editionId)
      .in("status", ["confirmada", "preinscrita"])
      .order("status").order("full_name").order("id")
      .range(offset, offset + 499);
    if (error) return null;
    members.push(...data);
    if (data.length < 500) return members;
  }
});

export async function GroupRoster({ editionId }: { editionId: string }) {
  const members = await groupMembers(editionId);
  if (!members) return <Card id="alumnos" role="alert">No se pudo consultar la lista de alumnos del grupo.</Card>;
  // Primero quien todavía debe; dentro de cada parte se conserva el orden de la consulta.
  const owes = (m: Member) => (balanceOf(m) ?? 0) > 0;
  const rows = [...members.filter(owes), ...members.filter(m => !owes(m))];
  return (
    <section id="alumnos" className="collection-surface scroll-mt-24">
      <div className="section-head">
        <h2 className="section-title">Alumnos del grupo</h2>
        <p>{rows.length} {rows.length === 1 ? "alumno" : "alumnos"}</p>
      </div>
      {rows.length ? <RosterTable rows={rows} />
        : <div className="empty-state"><p>Todavía no hay alumnos preinscritos ni inscritos.</p></div>}
    </section>
  );
}

export async function GroupAccounts({ editionId }: { editionId: string }) {
  const members = await groupMembers(editionId);
  // La lista ya informa si la consulta falló.
  if (!members) return null;
  const own = members.filter(m => !m.grouped);
  const quoted = own.filter(m => m.quoted_total !== null);
  const unquoted = own.length - quoted.length;
  const grouped = members.length - own.length;
  const cents = (pick: (m: Member) => number) =>
    quoted.reduce((sum, m) => sum + Math.round(pick(m) * 100), 0) / 100;
  const due = cents(m => Math.max(0, balanceOf(m) ?? 0));
  const credit = cents(m => Math.max(0, -(balanceOf(m) ?? 0)));
  const lines = [
    ["Total de inscripciones", cents(m => m.quoted_total ?? 0)],
    ["Pagado", cents(m => m.paid ?? 0)],
    ...(credit > 0 ? [["Saldo a favor de alumnos", credit]] : []),
  ] as [string, number][];
  return (
    <section className="panel space-y-2">
      <h2>Cuentas del grupo</h2>
      {quoted.length > 0 && (
        <dl className="space-y-1.5 text-sm">
          {lines.map(([label, amount]) => (
            <div key={label} className="flex items-baseline justify-between gap-4">
              <dt className="text-muted-foreground">{label}</dt>
              <dd>{mxn(amount)}</dd>
            </div>
          ))}
          <div className="flex items-baseline justify-between gap-4 border-t border-border pt-2 font-semibold">
            <dt>Falta por cobrar</dt>
            <dd>{mxn(due)}</dd>
          </div>
        </dl>
      )}
      {!members.length && <p className="text-sm text-muted-foreground">Aparecerán con la primera preinscripción.</p>}
      {unquoted > 0 && (
        <p className="text-[13px] text-muted-foreground">
          {unquoted === 1 ? "No incluye a 1 alumno sin tarifa." : `No incluye a ${unquoted} alumnos sin tarifa.`}
        </p>
      )}
      {grouped > 0 && (
        <p className="text-[13px] text-muted-foreground">
          {grouped === 1 ? "No incluye a 1 alumno en orden grupal." : `No incluye a ${grouped} alumnos en orden grupal.`}{" "}
          <Link className="text-link" href="/admin/pagos">Ver en Pagos</Link>
        </p>
      )}
    </section>
  );
}
