"use client";
import Link from "next/link";
import Image from "next/image";
import { useEffect, useRef, useState } from "react";
import { useSearchParams } from "next/navigation";
import {
  ArrowRight,
  CalendarDays,
  Search,
  SlidersHorizontal,
  Users,
  X,
} from "lucide-react";
import { Button } from "@/components/ui/button";
import { DatePicker } from "@/components/ui/date-picker";
import { Select } from "@/components/ui/input";
import {
  Sheet,
  SheetTrigger,
  SheetContent,
  SheetHeader,
  SheetTitle,
  SheetDescription,
  SheetClose,
} from "@/components/ui/sheet";
import { periodLabel } from "@/lib/period";
import {
  catalogParams,
  readCatalogQuery,
  emptyCatalogQuery,
  type CatalogQuery,
} from "../catalog-query";
import { coursePhoto, normalizeSearch, modalityLabel } from "../presentation";
import { CourseCard } from "./course-card";
import type { PublicOffering } from "../types";

export function CourseCatalog({ offerings }: { offerings: PublicOffering[] }) {
  const params = useSearchParams();
  const raw = readCatalogQuery(params);
  const appliedSearch = useRef(raw.q);
  const categories = [
    ...new Set(
      offerings
        .map((item) => item.category)
        .filter((item): item is string => !!item),
    ),
  ].sort((a, b) => a.localeCompare(b, "es-MX"));
  const modalities = [
    ...new Set(
      offerings
        .map((item) => item.modality)
        .filter((item): item is string => !!item),
    ),
  ];
  const months = [
    ...new Set(offerings.map((item) => item.period_month.slice(0, 7))),
  ].sort();
  const filters: CatalogQuery = {
    ...raw,
    categoria: categories.includes(raw.categoria) ? raw.categoria : "",
    modalidad: modalities.includes(raw.modalidad) ? raw.modalidad : "",
    mes: months.includes(raw.mes) ? raw.mes : "",
  };
  const [filtersOpen, setFiltersOpen] = useState(false);
  const results = useRef<HTMLHeadingElement>(null);
  // El buscador vive en la cabecera: al buscar, el foco pasa a los resultados.
  useEffect(() => {
    if (appliedSearch.current === raw.q) return;
    appliedSearch.current = raw.q;
    if (raw.q) results.current?.focus();
  }, [raw.q]);
  const filtered = offerings
    .filter(
      (item) =>
        (!filters.categoria || item.category === filters.categoria) &&
        (!filters.modalidad || item.modality === filters.modalidad) &&
        (!filters.mes || item.period_month.slice(0, 7) === filters.mes) &&
        normalizeSearch(
          item.title +
            " " +
            (item.description ?? "") +
            " " +
            (item.category ?? ""),
        ).includes(normalizeSearch(filters.q)),
    )
    .sort((a, b) =>
      filters.orden === "nombre"
        ? a.title.localeCompare(b.title, "es-MX")
        : (a.sessions[0]?.starts_at ?? a.period_month).localeCompare(
            b.sessions[0]?.starts_at ?? b.period_month,
          ) || a.title.localeCompare(b.title, "es-MX"),
    );
  const count = [filters.categoria, filters.modalidad, filters.mes].filter(
    Boolean,
  ).length;
  const currentQuery = catalogParams(filters).toString();
  function update(patch: Partial<CatalogQuery>, focus = false) {
    // History updates synchronously; router hooks can still reflect the previous event.
    const next = {
      ...readCatalogQuery(new URLSearchParams(window.location.search)),
      ...patch,
    };
    if (patch.q !== undefined) appliedSearch.current = next.q;
    const query = catalogParams(next).toString();
    window.history.pushState(
      null,
      "",
      window.location.pathname + (query ? "?" + query : ""),
    );
    if (focus) {
      results.current?.focus();
      results.current?.scrollIntoView({ block: "start", behavior: "instant" });
    }
  }
  // Al buscar no hay portada: los resultados son el título de la página.
  const ResultsHeading = filters.q ? "h1" : "h2";
  function controls(prefix: string) {
    return (
      <div className="store-filter-fields">
        <div>
          <label htmlFor={prefix + "category"}>Categoría</label>
          <Select
            id={prefix + "category"}
            value={filters.categoria}
            onValueChange={(nextValue) => update({ categoria: nextValue })}
          >
            <option value="">Todas las categorías</option>
            {categories.map((item) => (
              <option key={item}>{item}</option>
            ))}
          </Select>
        </div>
        <div>
          <label htmlFor={prefix + "modality"}>Modalidad</label>
          <Select
            id={prefix + "modality"}
            value={filters.modalidad}
            onValueChange={(nextValue) => update({ modalidad: nextValue })}
          >
            <option value="">Todas las modalidades</option>
            {modalities.map((item) => (
              <option key={item} value={item}>
                {modalityLabel(item)}
              </option>
            ))}
          </Select>
        </div>
        <div>
          <label htmlFor={prefix + "month"}>Mes</label>
          <DatePicker
            id={prefix + "month"}
            type="month"
            placeholder="Todos los meses"
            availableMonths={months}
            min={months[0]}
            max={months.at(-1)}
            disabled={!months.length}
            value={filters.mes}
            onValueChange={(mes) => update({ mes })}
          />
        </div>
        <div>
          <label htmlFor={prefix + "order"}>Ordenar por</label>
          <Select
            id={prefix + "order"}
            value={filters.orden}
            onValueChange={(nextValue) =>
              update({
                orden: nextValue === "nombre" ? "nombre" : "fecha",
              })
            }
          >
            <option value="fecha">Fecha próxima</option>
            <option value="nombre">Nombre del curso</option>
          </Select>
        </div>
      </div>
    );
  }
  return (
    <Sheet open={filtersOpen} onOpenChange={setFiltersOpen}>
      {!filters.q && (
        <>
          <section className="store-hero" aria-labelledby="store-hero-title">
            <Image src="/portal/construccion.webp" alt="" fill loading="eager"
              sizes="(min-width: 1300px) 1280px, 100vw" />
            <div className="store-hero-content">
              <h1 id="store-hero-title">Aprende lo que tu próxima obra necesita</h1>
              <p>
                Cursos y charlas del ICIC para quienes construyen: oficios,
                software, costos y administración.
              </p>
              <Button type="button" onClick={() => { results.current?.focus(); results.current?.scrollIntoView({ block: "start" }); }}>
                Ver los cursos
              </Button>
            </div>
          </section>
          {categories.length > 1 && (
            <section className="store-topics" aria-labelledby="topics-title">
              <div>
                <h2 id="topics-title">Elige por dónde empezar</h2>
                <p>Cada tema reúne cursos y charlas en los que ya puedes inscribirte o pedir información.</p>
              </div>
              <ul>
                {categories.slice(0, 3).map((item) => {
                  const total = offerings.filter((o) => o.category === item).length;
                  return (
                    <li key={item}>
                      <button type="button" onClick={() => update({ categoria: item }, true)}>
                        <Image src={coursePhoto(item).src} alt="" fill
                          sizes="(min-width: 1024px) 290px, 80vw" />
                        <span>
                          <span><strong>{item}</strong>{total} {total === 1 ? "actividad" : "actividades"}</span>
                          <ArrowRight aria-hidden="true" />
                        </span>
                      </button>
                    </li>
                  );
                })}
              </ul>
            </section>
          )}
        </>
      )}
      <section className="store-catalog" aria-labelledby="catalog-results">
        <div className="store-catalog-heading">
          <div>
            <ResultsHeading id="catalog-results" ref={results} tabIndex={-1}>
              {filters.q ? "Resultados de «" + filters.q + "»" : "Cursos y charlas disponibles"}
            </ResultsHeading>
          </div>
          <SheetTrigger asChild>
            <Button variant="outline" className="store-filters">
              <SlidersHorizontal aria-hidden="true" />
              Filtros{count ? " (" + count + ")" : ""}
            </Button>
          </SheetTrigger>
        </div>
        <nav className="store-categories" aria-label="Categorías de capacitación">
          <ul>
            {["", ...categories].map((item) => (
              <li key={item}>
                <button
                  type="button"
                  aria-pressed={filters.categoria === item}
                  onClick={() => update({ categoria: item })}
                >
                  {item || "Todas"}
                </button>
              </li>
            ))}
          </ul>
        </nav>
        <p className="store-results-line" role="status">
          {filtered.length}{" "}
          {filtered.length === 1 ? "actividad" : "actividades"}
        </p>
        {(filters.q || count > 0) && (
          <div className="store-active-filters" aria-label="Filtros activos">
            {(
              [
                ["q", filters.q],
                ["categoria", filters.categoria],
                [
                  "modalidad",
                  filters.modalidad ? modalityLabel(filters.modalidad) : "",
                ],
                ["mes", filters.mes ? periodLabel(filters.mes) : ""],
              ] as const
            )
              .filter(([, value]) => value)
              .map(([key, value]) => (
                <Button
                  key={key}
                  type="button"
                  variant="outline"
                  size="sm"
                  onClick={() => update({ [key]: "" })}
                  aria-label={"Quitar filtro: " + value}
                >
                  {value}
                  <X aria-hidden="true" />
                </Button>
              ))}
            <Button
              type="button"
              variant="ghost"
              size="sm"
              onClick={() => update(emptyCatalogQuery)}
            >
              Limpiar filtros
            </Button>
          </div>
        )}
        <div className="store-course-grid">
          {filtered.map((item, index) => (
            <CourseCard
              key={item.id}
              offering={item}
              eager={index === 0}
              href={
                "/cursos/" +
                item.slug +
                (currentQuery ? "?" + currentQuery : "") +
                (offerings.some(
                  (other) => other.slug === item.slug && other.id !== item.id,
                )
                  ? "#edicion-" + item.id
                  : "")
              }
            />
          ))}
        </div>
        {!filtered.length && (
          <div className="store-empty">
            <Search aria-hidden="true" />
            <h3>
              {offerings.length
                ? "No encontramos esa capacitación"
                : "Estamos preparando la próxima oferta"}
            </h3>
            <p>
              {offerings.length
                ? "Prueba con otra palabra o ajusta los filtros para explorar las actividades disponibles."
                : "Vuelve más adelante para conocer las actividades que podrás consultar."}
            </p>
            {offerings.length > 0 && (
              <Button
                type="button"
                variant="outline"
                onClick={() => update(emptyCatalogQuery, true)}
              >
                Limpiar filtros
              </Button>
            )}
          </div>
        )}
        <p className="store-catalog-note">
          En los cursos con costo, tu lugar se confirma al validar el pago. La apertura de cada
          actividad está sujeta a confirmación.
        </p>
      </section>
      <section className="store-business-banner" aria-labelledby="business-title">
        <div>
          <h2 id="business-title">Capacita a todo tu equipo</h2>
          <p>Consulta lugares en un curso abierto o pide un grupo solo para tu empresa.</p>
          <ul>
            <li><Users aria-hidden="true" />Un grupo solo para tu equipo</li>
            <li><CalendarDays aria-hidden="true" />Cursos abiertos del catálogo</li>
          </ul>
          <Button asChild>
            <Link href="/empresas">Ver opciones para empresas</Link>
          </Button>
        </div>
        <div className="store-business-photo" aria-hidden="true">
          <Image src="/portal/capacitacion.webp" alt="" fill sizes="(min-width: 768px) 520px, 100vw" />
        </div>
      </section>
      <SheetContent
        className="portal-filter-sheet"
        side="right"
        showCloseButton={false}
      >
        <SheetHeader className="p-0">
          <div className="flex items-center justify-between gap-3">
            <SheetTitle>Filtrar capacitaciones</SheetTitle>
            <SheetClose asChild>
              <Button variant="ghost" size="icon" aria-label="Cerrar filtros">
                <X aria-hidden="true" />
              </Button>
            </SheetClose>
          </div>
          <SheetDescription>
            Encuentra una actividad para tu próximo paso.
          </SheetDescription>
        </SheetHeader>
        {controls("filter-")}
        <div className="store-filter-actions">
          <Button
            type="button"
            variant="ghost"
            onClick={() => update(emptyCatalogQuery)}
          >
            Limpiar filtros
          </Button>
          <SheetClose asChild>
            <Button type="button">
              Ver {filtered.length}{" "}
              {filtered.length === 1 ? "actividad" : "actividades"}
            </Button>
          </SheetClose>
        </div>
      </SheetContent>
    </Sheet>
  );
}
