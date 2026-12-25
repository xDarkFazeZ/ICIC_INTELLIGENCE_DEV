"use client";

import Link from "next/link";
import { useMemo, useState } from "react";
import { Search } from "lucide-react";
import { Button } from "@/components/ui/button";
import { SmartTable, type SmartColumn } from "@/components/admin/smart-table";
import { Iniciales } from "@/components/icic/iniciales";
import { Estado } from "@/components/icic/estado";
import { mxn } from "@/modules/editions/pricing";
import { normalizeSearch } from "@/modules/portal/presentation";
import { balanceOf, paymentState } from "./payment-state";
import { statuses, type Summary } from "./types";

const filters = [
  ["", "Todos"], ["confirmada", "Inscritos"], ["preinscrita", "Preinscritos"], ["interesada", "Interesados"],
] as const;

const paymentLabels: Record<string, string> = {
  sin_orden: "Sin orden", grupal: "Orden grupal", pendiente: "Sin pago", parcial: "Pago parcial",
  cubierto: "Pagado", sin_costo: "Sin costo",
};

export function Directory({ rows, initialQuery, initialStatus }: {
  rows: Summary[]; initialQuery: string; initialStatus: string;
}) {
  const [query, setQuery] = useState(initialQuery);
  const [status, setStatus] = useState(filters.some(([k]) => k === initialStatus) ? initialStatus : "");
  const matches = useMemo(() => {
    const terms = normalizeSearch(query.trim()).split(/\s+/);
    return rows.filter(row => {
      const text = normalizeSearch([row.full_name,row.course,row.edition,row.folio,row.period_month].join(" "));
      return terms.every(term => text.includes(term));
    });
  }, [rows, query]);
  const visible = useMemo(() => matches.filter(r => !status || r.status === status), [matches, status]);
  const params = new URLSearchParams();
  if (query) params.set("q",query);
  if (status) params.set("filtro",status);
  const suffix = params.size ? "?" + params : "";
  const columns = useMemo<SmartColumn<Summary>[]>(() => [
    {
      id: "alumno", header: "Alumno", fixed: true, value: r => r.full_name,
      cell: row => (
        <div className="person-cell">
          <Iniciales nombre={row.full_name} className="max-md:hidden" />
          <div>
            <Link href={"/admin/inscripciones/"+row.id+suffix} className="row-title is-cover">{row.full_name}</Link>
            {row.folio && <span className="row-meta max-md:hidden">{row.folio}</span>}
            <span className="row-meta md:hidden">{row.course}</span>
          </div>
        </div>
      ),
    },
    {
      id: "curso", header: "Curso", className: "max-md:hidden", value: r => r.course,
      cell: row => <>{row.course}<span className="row-meta">{row.edition || row.period_month?.slice(0,7) || "Sin periodo"}</span></>,
    },
    {
      id: "inscripcion", header: "Inscripción", value: r => statuses[r.status],
      cell: row => <>
        <Estado dominio="inscripcion" valor={row.status} />
        {row.order_id && <span className="row-meta mt-1 md:hidden"><Estado dominio="pago" valor={paymentState(row)} /></span>}
      </>,
    },
    {
      id: "pago", header: "Pago", className: "max-md:hidden", value: r => paymentLabels[paymentState(r)] ?? "",
      cell: row => <>
        <Estado dominio="pago" valor={paymentState(row)} />
        {row.order_id && row.quoted_total === null && <span className="row-meta">Tarifa por definir</span>}
      </>,
    },
    {
      id: "saldo", header: "Falta por pagar", className: "numeric max-md:hidden", value: balanceOf,
      cell: row => { const balance = balanceOf(row); return balance !== null && balance > 0 ? mxn(balance) : null; },
    },
  ], [suffix]);
  return (
    <section className="collection-surface" aria-label="Directorio de inscripciones">
      <div className="list-bar">
      <div className="view-tabs" role="group" aria-label="Estado de inscripción">
        {filters.map(([key,label]) => (
          <button key={key} type="button" aria-pressed={status===key} onClick={() => setStatus(key)}>
            {label}<span>{key ? matches.filter(r => r.status === key).length : matches.length}</span>
          </button>
        ))}
      </div>
      <label className="search-box sm:w-80">
        <Search aria-hidden="true" />
        <input type="search" value={query} onChange={e => setQuery(e.target.value)} maxLength={100}
          aria-label="Buscar alumno, curso o folio" placeholder="Alumno, curso o folio" />
      </label>
      </div>
      {visible.length ? (
        <SmartTable label="Inscripciones" exportName="inscripciones" rows={visible} columns={columns}
          rowId={row => row.order_id && !row.grouped ? "o-"+row.order_id : "r-"+row.id} />
      ) : (
        <div className="empty-state" role="status">
          {rows.length ? <>
            <h2>Ningún alumno coincide</h2>
            <p>Revisa la búsqueda o consulta todos los estados.</p>
            <Button type="button" variant="outline" onClick={() => { setQuery(""); setStatus(""); }}>Quitar filtros</Button>
          </> : <>
            <h2>Todavía no hay inscripciones</h2>
            <p>Crea la primera preinscripción para verla aquí.</p>
          </>}
        </div>
      )}
    </section>
  );
}
