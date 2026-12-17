"use client";
import Link from "next/link";
import { useState } from "react";
import { ArrowRight, CalendarDays, Clock3, Search } from "lucide-react";
import { Input, Select } from "@/components/ui/input";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { mxn } from "@/modules/editions/pricing";
import { offeringDates, offeringHours } from "../format";
import type { PublicOffering } from "../types";
const normalize = (v: string) =>
  v
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .toLowerCase();
export function CourseCatalog({ offerings }: { offerings: PublicOffering[] }) {
  const [query, setQuery] = useState("");
  const [category, setCategory] = useState("");
  const filtered = offerings.filter(
    (o) =>
      (!category || o.category === category) &&
      normalize(o.title + " " + (o.description ?? "")).includes(
        normalize(query),
      ),
  );
  return (
    <>
      <section className="border-b border-border pb-8 pt-2">
        <p className="text-xs font-medium text-muted">
          ICIC Aguascalientes · Oferta planeada
        </p>
        <h1 className="mt-3 text-3xl font-semibold tracking-tight">
          Cursos y charlas
        </h1>
        <p className="mt-3 max-w-2xl text-sm leading-6 text-muted">
          Conoce las actividades que estamos preparando y registra tu interés.
          El equipo dará seguimiento a tu solicitud.
        </p>
      </section>
      <section className="space-y-5" aria-labelledby="oferta-title">
        <div>
          <h2 id="oferta-title" className="text-2xl font-semibold">
            Próximas capacitaciones
          </h2>
          <p className="mt-2 text-sm text-muted">
            El registro de interés no confirma un lugar. La apertura está sujeta
            al grupo mínimo y a la confirmación de la actividad.
          </p>
        </div>
        <div className="grid gap-3 rounded-xl border border-border bg-white p-4 sm:grid-cols-[1fr_240px]">
          <div>
            <label
              htmlFor="buscar-curso"
              className="mb-2 flex items-center gap-2 text-sm"
            >
              <Search className="size-4" aria-hidden="true" />
              Buscar capacitación
            </label>
            <Input
              id="buscar-curso"
              type="search"
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder="Nombre del curso o charla"
            />
          </div>
          <div>
            <label htmlFor="categoria" className="mb-2 block text-sm">
              Categoría
            </label>
            <Select
              id="categoria"
              value={category}
              onChange={(e) => setCategory(e.target.value)}
            >
              <option value="">Todas las categorías</option>
              {[
                ...new Set(
                  offerings
                    .map((o) => o.category)
                    .filter((c): c is string => !!c),
                ),
              ].map((c) => (
                <option key={c}>{c}</option>
              ))}
            </Select>
          </div>
        </div>
        <p role="status" className="text-sm text-muted">
          {filtered.length}{" "}
          {filtered.length === 1
            ? "actividad disponible para registrar interés"
            : "actividades disponibles para registrar interés"}
        </p>
        <div className="grid gap-5 md:grid-cols-2 xl:grid-cols-3">
          {filtered.map((o) => (
            <article
              key={o.id}
              className="flex flex-col rounded-xl border border-border bg-card p-6"
            >
              <div className="mb-4 flex flex-wrap gap-2">
                <Badge>
                  {o.activity_type === "charla" ? "Charla" : "Curso"}
                </Badge>
                <Badge>En planeación · Registro de interés</Badge>
              </div>
              <h3 className="text-xl font-semibold">{o.title}</h3>
              <p className="mt-3 flex-1 text-sm leading-6 text-muted">
                {o.description}
              </p>
              <p className="mt-5 flex items-start gap-2 text-sm leading-6">
                <CalendarDays
                  className="mt-1 size-4 shrink-0"
                  aria-hidden="true"
                />
                {offeringDates(o)}
              </p>
              <p className="mt-3 flex items-center gap-2 text-sm text-muted">
                <Clock3 className="size-4" aria-hidden="true" />
                {offeringHours(o)} horas ·{" "}
                {o.modality ?? "Modalidad por confirmar"}
              </p>
              <p className="mt-4 font-semibold">
                {o.prices.length
                  ? Math.max(...o.prices.map((p) => Number(p.base_amount))) ===
                    0
                    ? "Sin costo"
                    : "Desde " +
                      mxn(
                        Math.min(...o.prices.map((p) => Number(p.base_amount))),
                      )
                  : "Tarifas por confirmar"}
              </p>
              <Button asChild className="mt-5 w-full">
                <Link
                  href={"/cursos/" + o.slug}
                  aria-label={"Ver detalles de " + o.title}
                >
                  Ver detalles
                  <ArrowRight aria-hidden="true" />
                </Link>
              </Button>
            </article>
          ))}
        </div>
        {!filtered.length && (
          <p className="rounded-xl border border-dashed border-border p-8 text-center text-muted">
            No encontramos actividades con esos filtros.
          </p>
        )}
      </section>
    </>
  );
}
