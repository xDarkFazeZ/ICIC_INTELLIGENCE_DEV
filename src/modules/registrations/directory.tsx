"use client";

import Link from "next/link";
import { useState } from "react";
import { ChevronRight, Search } from "lucide-react";
import { Card } from "@/components/ui/card";
import { mxn } from "@/modules/editions/pricing";
import { normalizeSearch, priceTypeLabel } from "@/modules/portal/presentation";
import { statuses, type Summary } from "./types";

const filters = [
  ["", "Todos"], ["confirmada", "Inscritos"], ["preinscrita", "Preinscritos"], ["interesada", "Interesados"],
] as const;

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
  const grid = "grid gap-3 md:grid-cols-[1.3fr_1.35fr_1fr_1fr_20px] md:items-center";
  return (
    <Card className="space-y-5">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div className="flex flex-wrap gap-1" role="group" aria-label="Estado de inscripción">
          {filters.map(([key,label]) => (
            <button key={key} type="button" aria-pressed={status===key} onClick={() => setStatus(key)}
              className="min-h-11 cursor-pointer rounded-lg px-3 text-sm font-medium aria-pressed:bg-primary-soft aria-pressed:text-primary hover:underline">
              {label} <span className="ml-1 tabular-nums">{key ? matches.filter(r => r.status === key).length : matches.length}</span>
            </button>
          ))}
        </div>
        <label className="flex min-h-11 w-full items-center gap-2 rounded-lg border border-border px-3 focus-within:ring-2 md:w-72">
          <Search size={16} aria-hidden="true" />
          <input type="search" value={query} onChange={e => setQuery(e.target.value)} maxLength={100}
            aria-label="Buscar alumno, curso o folio" placeholder="Alumno, curso o folio" className="min-w-0 flex-1 text-sm outline-none" />
        </label>
      </div>
      <div className="divide-y divide-border">
        <div className={grid+" hidden! pb-3 text-xs font-medium text-muted md:grid!"} aria-hidden="true">
          <span>Alumno</span><span>Curso y grupo</span><span>Estado</span><span>Pago</span>
        </div>
        {visible.map(row => (
          <div key={row.id} id={row.order_id && !row.grouped ? "o-"+row.order_id : "r-"+row.id} className={grid+" relative scroll-mt-24 py-4 text-sm hover:bg-background target:bg-primary-soft"}>
            <div className="min-w-0 pr-6 wrap-anywhere md:pr-0">
              <Link href={"/admin/inscripciones/"+row.id+suffix}
                className="font-semibold text-primary underline-offset-4 after:absolute after:inset-0 hover:underline">
                {row.full_name}
              </Link>
              <p className="mt-1 text-xs text-muted">{row.cmic_affiliated === null ? "Afiliación por definir" : row.cmic_affiliated ? "Afiliado CMIC" : "Sin afiliación"}</p>
            </div>
            <div className="min-w-0 wrap-anywhere">
              <p className="font-medium">{row.course}</p>
              <p className="mt-1 text-xs text-muted">{row.edition || row.period_month?.slice(0,7) || "Sin periodo"}</p>
            </div>
            <div>
              <span className={"inline-block rounded-md px-2 py-1 text-xs font-semibold "+(row.status==="confirmada" ? "bg-[var(--success-soft)] text-[var(--success)]" : row.status==="preinscrita" ? "bg-[var(--warning-soft)] text-[var(--warning)]" : "bg-[var(--info-soft)] text-[var(--info)]")}>
                {statuses[row.status]}
              </span>
              {row.folio && <p className="mt-1 text-xs text-muted">{row.folio}</p>}
            </div>
            <div>
              {row.status==="interesada" ? "Sin orden" : row.grouped ? "Orden grupal" : row.quoted_total===null ? "Pago pendiente" :
                row.quoted_total===0 ? "Sin costo" : row.quoted_total <= (row.paid ?? 0) ? "Pagado" : "Pendiente "+mxn(row.quoted_total-(row.paid ?? 0))}
              {!row.grouped && (row.paid ?? 0) > 0 && <p className="mt-1 text-xs text-muted">Pagado {mxn(row.paid ?? 0)}</p>}
              {row.order_id && <p className="mt-1 text-xs text-muted">{row.price_type ? priceTypeLabel(row.price_type) : "Tarifa por definir"}</p>}
            </div>
            <ChevronRight size={18} aria-hidden="true" className="absolute right-1 top-4 text-muted md:static" />
          </div>
        ))}
        {!visible.length && <p className="py-6 text-sm text-muted" role="status">{rows.length ? "No hay coincidencias con esta búsqueda y estado." : "Aún no hay registros activos."}</p>}
      </div>
    </Card>
  );
}
