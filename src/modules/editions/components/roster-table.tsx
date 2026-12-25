"use client";

import Link from "next/link";
import { SmartTable, type SmartColumn } from "@/components/admin/smart-table";
import { Estado } from "@/components/icic/estado";
import { Iniciales } from "@/components/icic/iniciales";
import { priceTypeLabel } from "@/modules/portal/presentation";
import { balanceOf, paymentState } from "@/modules/registrations/payment-state";
import { statuses, type DirectoryRow } from "@/modules/registrations/types";
import { mxn } from "../pricing";

export type Member = Pick<DirectoryRow, "id" | "full_name" | "folio" | "status" | "quoted_total" | "paid" | "grouped" | "price_type">;

const columns: SmartColumn<Member>[] = [
  {
    id: "alumno", header: "Alumno", fixed: true, value: m => m.full_name,
    cell: member => (
      <div className="person-cell">
        <Iniciales nombre={member.full_name} className="max-md:hidden" />
        <div>
          <Link href={"/admin/inscripciones/" + member.id} className="row-title is-cover">{member.full_name}</Link>
          <span className="row-meta">
            {member.price_type ? priceTypeLabel(member.price_type) : "Tarifa por definir"}
            {member.quoted_total !== null && ", " + mxn(member.quoted_total)}
          </span>
          <span className="row-meta mt-1 md:hidden"><Estado dominio="inscripcion" valor={member.status} /></span>
        </div>
      </div>
    ),
  },
  {
    id: "folio", header: "Folio", className: "whitespace-nowrap max-md:hidden", value: m => m.folio,
    cell: member => member.folio,
  },
  {
    id: "inscripcion", header: "Inscripción", className: "max-md:hidden", value: m => statuses[m.status],
    cell: member => <Estado dominio="inscripcion" valor={member.status} />,
  },
  {
    id: "pagado", header: "Pagado", className: "numeric max-md:hidden", value: m => m.grouped ? null : m.paid,
    cell: member => member.grouped ? null : mxn(member.paid ?? 0),
  },
  {
    id: "saldo", header: "Falta por pagar", className: "numeric", value: balanceOf,
    cell: member => {
      const balance = balanceOf(member);
      if (balance !== null && balance > 0) return <strong className="font-semibold">{mxn(balance)}</strong>;
      return <>
        <Estado dominio="pago" valor={paymentState(member)} />
        {balance !== null && balance < 0 && <span className="row-meta">A favor {mxn(-balance)}</span>}
      </>;
    },
  },
];

export function RosterTable({ rows }: { rows: Member[] }) {
  return <SmartTable label="Alumnos del grupo" exportName="alumnos-del-grupo" rows={rows} columns={columns} pageSize={25} />;
}
