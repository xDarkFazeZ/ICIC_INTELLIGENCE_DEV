"use client";
import Image from "next/image";
import Link from "next/link";
import { useEffect, useRef, useState, type FormEvent } from "react";
import { useSearchParams } from "next/navigation";
import {
  Search,
  X,
  SlidersHorizontal,
  ArrowRight,
  ArrowUpRight,
} from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input, Select } from "@/components/ui/input";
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
import { normalizeSearch, modalityLabel } from "../presentation";
import { CourseCard } from "./course-card";
import type { PublicOffering } from "../types";

export function CourseCatalog({ offerings }: { offerings: PublicOffering[] }) {
  const params = useSearchParams();
  const raw = readCatalogQuery(params);
  const searchInput = useRef<HTMLInputElement>(null);
  const appliedSearch = useRef(raw.q);
  useEffect(() => {
    if (appliedSearch.current !== raw.q && searchInput.current) {
      searchInput.current.value = raw.q;
      appliedSearch.current = raw.q;
    }
  }, [raw.q]);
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
    if (patch.q !== undefined && searchInput.current) {
      searchInput.current.value = next.q;
      appliedSearch.current = next.q;
    }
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
  function search(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const query = String(new FormData(event.currentTarget).get("q") ?? "")
      .trim()
      .slice(0, 160);
    update({ q: query }, true);
  }
  function controls(prefix: string) {
    return (
      <div className="store-filter-fields">
        <div>
          <label htmlFor={prefix + "category"}>Categoría</label>
          <Select
            id={prefix + "category"}
            value={filters.categoria}
            onChange={(event) => update({ categoria: event.target.value })}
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
            onChange={(event) => update({ modalidad: event.target.value })}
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
          <Select
            id={prefix + "month"}
            value={filters.mes}
            onChange={(event) => update({ mes: event.target.value })}
          >
            <option value="">Todos los meses</option>
            {months.map((item) => (
              <option key={item} value={item}>
                {periodLabel(item)}
              </option>
            ))}
          </Select>
        </div>
        <div>
          <label htmlFor={prefix + "order"}>Ordenar por</label>
          <Select
            id={prefix + "order"}
            value={filters.orden}
            onChange={(event) =>
              update({
                orden: event.target.value === "nombre" ? "nombre" : "fecha",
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
      <section className="store-hero" aria-labelledby="store-hero-title">
        <Image
          src="/portal/construccion.webp"
          alt=""
          fill
          preload
          sizes="(min-width: 1440px) 1360px, 100vw"
          className="store-hero-photo"
        />
        <div className="store-hero-content">
          <p className="store-eyebrow">ICIC Aguascalientes</p>
          <h1 id="store-hero-title">¿Qué quieres aprender?</h1>
          <p className="store-hero-description">
            Cursos y charlas para profesionales de la construcción.
          </p>
          <form
            className="store-search"
            role="search"
            aria-label="Buscar capacitaciones"
            action="/cursos"
            method="get"
            onSubmit={search}
          >
            <label htmlFor="store-search-input" className="sr-only">
              Busca un curso, tema o herramienta
            </label>
            <Search aria-hidden="true" />
            <Input
              ref={searchInput}
              id="store-search-input"
              type="search"
              name="q"
              maxLength={160}
              defaultValue={filters.q}
              placeholder="Busca un curso o tema…"
              autoComplete="off"
            />
            <Button type="submit">
              Buscar
              <ArrowRight aria-hidden="true" />
            </Button>
          </form>
        </div>
        <span className="store-photo-caption">
          Construcción · Imagen de referencia
        </span>
      </section>
      <nav className="store-categories" aria-label="Categorías de capacitación">
        <ul>
          {["", ...categories].map((item) => (
            <li key={item}>
              <Button
                type="button"
                variant="ghost"
                aria-pressed={filters.categoria === item}
                onClick={() => update({ categoria: item })}
              >
                {item || "Todas"}
              </Button>
            </li>
          ))}
        </ul>
      </nav>
      <section className="store-catalog" aria-labelledby="catalog-results">
        <div className="store-catalog-heading">
          <div>
            <h2 id="catalog-results" ref={results} tabIndex={-1}>
              {filters.q ? "Resultados de búsqueda" : "Cursos y charlas"}
            </h2>
          </div>
          <SheetTrigger asChild>
            <Button variant="outline" className="store-mobile-filters">
              <SlidersHorizontal aria-hidden="true" />
              Filtros{count ? " · " + count : ""}
            </Button>
          </SheetTrigger>
        </div>
        <div className="store-desktop-filters">{controls("desktop-")}</div>
        <div className="store-results-line">
          <p role="status">
            {filtered.length}{" "}
            {filtered.length === 1 ? "actividad" : "actividades"}
            {filters.q ? " para «" + filters.q + "»" : ""}
          </p>
          <span>Oferta planeada · Registro de interés</span>
        </div>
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
          El registro de interés no reserva un lugar. La apertura de cada
          actividad está sujeta a confirmación.
        </p>
      </section>
      <section className="store-business-banner">
        <div>
          <p className="store-eyebrow">Capacitación para empresas</p>
          <h2>El siguiente paso también puede ser en equipo.</h2>
          <p>Conoce las opciones de capacitación para tu empresa.</p>
        </div>
        <Button asChild variant="outline">
          <Link href="/empresas">
            Explorar opciones
            <ArrowUpRight aria-hidden="true" />
          </Link>
        </Button>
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
        {controls("mobile-")}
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
