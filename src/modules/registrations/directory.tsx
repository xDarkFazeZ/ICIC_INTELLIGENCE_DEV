"use client";

import Link from "next/link";
import { useState } from "react";
import { Search } from "lucide-react";
import { Button } from "@/components/ui/button";
import { DataTable } from "@/components/ui/data-table";
import {
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import { Estado } from "@/components/icic/estado";
import { mxn } from "@/modules/editions/pricing";
import { normalizeSearch, priceTypeLabel } from "@/modules/portal/presentation";
import type { Summary } from "./types";

const filters = [
  ["", "Todos"], ["confirmada", "Inscritos"], ["preinscrita", "Preinscritos"], ["interesada", "Interesados"],
] as const;

function payment(row: Summary) {
  if (row.status === "interesada") return "sin_orden";
  if (row.grouped) return "grupal";
  if (row.quoted_total === null) return "pendiente";
  if (row.quoted_total === 0) return "sin_costo";
  if (row.quoted_total <= (row.paid ?? 0)) return "cubierto";
  return (row.paid ?? 0) > 0 ? "parcial" : "pendiente";
}

export function Directory({ rows, initialQuery, initialStatus }: {
  rows: Summary[]; initialQuery: string; initialStatus: string;
}) {
  const [query, setQuery] = useState(initialQuery);
  const [status, setStatus] = useState(filters.some(([k]) => k === initialStatus) ? initialStatus : "");
  const terms = normalizeSearch(query.trim()).split(/\s+/);
  const matches = rows.filter(row => {
    const text = normalizeSearch([row.full_name,row.course,row.edition,row.folio,row.period_month].join(" "));
    return terms.every(term => text.includes(term));
  });
  const visible = matches.filter(r => !status || r.status === status);
  const params = new URLSearchParams();
  if (query) params.set("q",query);
  if (status) params.set("filtro",status);
  const suffix = params.size ? "?" + params : "";
  return (
    <>
      <div className="view-tabs" role="group" aria-label="Estado de inscripción">
        {filters.map(([key,label]) => (
          <button key={key} type="button" aria-pressed={status===key} onClick={() => setStatus(key)}>
            {label}<span>{key ? matches.filter(r => r.status === key).length : matches.length}</span>
          </button>
        ))}
      </div>
      <label className="ui-input flex w-full items-center gap-2 px-3 focus-within:outline-2 focus-within:outline-offset-2 focus-within:outline-ring sm:w-80">
        <Search size={16} aria-hidden="true" className="shrink-0 text-muted-foreground" />
        <input type="search" value={query} onChange={e => setQuery(e.target.value)} maxLength={100}
          aria-label="Buscar alumno, curso o folio" placeholder="Alumno, curso o folio" className="min-w-0 flex-1 bg-transparent outline-none" />
      </label>
      {visible.length ? (
        <DataTable label="Inscripciones">
          <TableHeader>
            <TableRow>
              <TableHead>Alumno</TableHead>
              <TableHead className="max-md:hidden">Curso y grupo</TableHead>
              <TableHead>Inscripción</TableHead>
              <TableHead className="max-md:hidden">Pago</TableHead>
              <TableHead className="numeric max-md:hidden">Falta por pagar</TableHead>
            </TableRow>
          </TableHeader>
          <TableBody>
            {visible.map(row => {
              const balance = row.quoted_total === null || row.grouped ? null : row.quoted_total - (row.paid ?? 0);
              return (
                <TableRow key={row.id} id={row.order_id && !row.grouped ? "o-"+row.order_id : "r-"+row.id} className="scroll-mt-24">
                  <TableCell>
                    <Link href={"/admin/inscripciones/"+row.id+suffix} className="row-title is-cover">{row.full_name}</Link>
                    <span className="row-meta max-md:hidden">
                      {row.cmic_affiliated === null ? "Afiliación por definir" : row.cmic_affiliated ? "Afiliado CMIC" : "Sin afiliación"}
                    </span>
                    <span className="row-meta md:hidden">{row.course}</span>
                  </TableCell>
                  <TableCell className="max-md:hidden">
                    {row.course}
                    <span className="row-meta">{row.edition || row.period_month?.slice(0,7) || "Sin periodo"}</span>
                  </TableCell>
                  <TableCell>
                    <Estado dominio="inscripcion" valor={row.status} />
                    {row.folio && <span className="row-meta max-md:hidden">{row.folio}</span>}
                    {row.order_id && <span className="row-meta md:hidden"><Estado dominio="pago" valor={payment(row)} /></span>}
                  </TableCell>
                  <TableCell className="max-md:hidden">
                    <Estado dominio="pago" valor={payment(row)} />
                    {row.order_id && <span className="row-meta">{row.price_type ? priceTypeLabel(row.price_type) : "Tarifa por definir"}</span>}
                  </TableCell>
                  <TableCell className="numeric max-md:hidden">
                    {balance !== null && balance > 0 && mxn(balance)}
                    {!row.grouped && (row.paid ?? 0) > 0 && <span className="row-meta">Pagado {mxn(row.paid ?? 0)}</span>}
                  </TableCell>
                </TableRow>
              );
            })}
          </TableBody>
        </DataTable>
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
    </>
  );
}
