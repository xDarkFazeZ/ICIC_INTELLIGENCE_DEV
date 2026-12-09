"use client";

import Link from "next/link";
import { useState } from "react";
import {
  ArrowRight,
  CalendarDays,
  Clock3,
  MapPin,
  Search,
  SearchX,
} from "lucide-react";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Input, Select } from "@/components/ui/input";
import {
  publicCourses,
  findPublicEdition,
  formatEditionDates,
  formatMXN,
} from "../data/demo";

function normalize(value: string) {
  return value
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .toLocaleLowerCase("es-MX");
}
export function CourseCatalog() {
  const [query, setQuery] = useState("");
  const [category, setCategory] = useState("Todas");
  const [availability, setAvailability] = useState("Todos");
  const courses = publicCourses.filter(
    (course) =>
      (category === "Todas" || course.category === category) &&
      (availability === "Todos" ||
        (availability === "Abiertas"
          ? !!findPublicEdition(course.slug)
          : !findPublicEdition(course.slug))) &&
      normalize(course.title + " " + course.summary).includes(normalize(query)),
  );
  return (
    <>
      <section
        className="rounded-2xl bg-sidebar px-6 py-9 text-white sm:p-10 lg:py-12"
        aria-labelledby="hero-title"
      >
        <p className="text-xs font-semibold tracking-[0.13em] text-[#f3b8be] uppercase">
          Capacitación profesional / Enero 2027
        </p>
        <h1
          id="hero-title"
          className="mt-4 max-w-3xl text-3xl leading-tight font-semibold tracking-tight sm:text-[42px]"
        >
          Construye tu futuro profesional
        </h1>
        <p className="mt-4 max-w-2xl text-base leading-7 text-slate-300 sm:text-lg">
          Cursos especializados para el sector de la construcción.
        </p>
        <Button
          asChild
          variant="outline"
          className="mt-6 border-white/20 bg-white text-sidebar hover:bg-slate-100"
        >
          <a href="#oferta">
            Explorar capacitaciones
            <ArrowRight aria-hidden="true" />
          </a>
        </Button>
      </section>
      <section id="oferta" aria-labelledby="oferta-title" className="space-y-5">
        <div className="flex flex-wrap items-end justify-between gap-3">
          <div>
            <h2
              id="oferta-title"
              className="text-2xl font-semibold tracking-tight"
            >
              Encuentra tu próxima capacitación
            </h2>
            <p className="mt-2 text-sm text-muted">
              Ediciones abiertas y temas para registrar tu interés.
            </p>
          </div>
          <p role="status" className="text-sm text-muted">
            {courses.length} {courses.length === 1 ? "curso" : "cursos"}
          </p>
        </div>
        <div className="grid gap-3 rounded-xl border border-border bg-white p-4 sm:grid-cols-2 lg:grid-cols-[1fr_200px_220px]">
          <div className="relative">
            <label htmlFor="buscar-curso" className="sr-only">
              Buscar capacitación
            </label>
            <Search
              className="pointer-events-none absolute top-3.5 left-3 size-4 text-muted"
              aria-hidden="true"
            />
            <Input
              id="buscar-curso"
              type="search"
              value={query}
              onChange={(event) => setQuery(event.target.value)}
              placeholder="Buscar curso o tema"
              className="pl-10"
            />
          </div>
          <div>
            <label htmlFor="categoria" className="sr-only">
              Categoría
            </label>
            <Select
              id="categoria"
              value={category}
              onChange={(event) => setCategory(event.target.value)}
            >
              <option value="Todas">Todas las categorías</option>
              <option>Software</option>
              <option>Administración</option>
            </Select>
          </div>
          <div>
            <label htmlFor="disponibilidad" className="sr-only">
              Disponibilidad
            </label>
            <Select
              id="disponibilidad"
              value={availability}
              onChange={(event) => setAvailability(event.target.value)}
            >
              <option value="Todos">Toda la oferta</option>
              <option value="Abiertas">Inscripciones abiertas</option>
              <option value="Interés">Por programar</option>
            </Select>
          </div>
        </div>
        {courses.length > 0 ? (
          <div className="grid gap-5 md:grid-cols-2 xl:grid-cols-3">
            {courses.map((course) => {
              const edition = findPublicEdition(course.slug);
              return (
                <article
                  key={course.slug}
                  className="flex flex-col rounded-xl border border-border bg-card p-5"
                >
                  <div className="mb-5 rounded-lg bg-sidebar p-5 text-white">
                    <p className="text-[11px] font-medium tracking-wider uppercase">
                      {course.category}
                    </p>
                    <p className="mt-3 text-lg font-semibold">
                      Capacitación especializada
                    </p>
                  </div>
                  <div className="mb-3">
                    <Badge
                      className={edition ? "bg-[#e7f4ed] text-success" : ""}
                    >
                      {edition ? "Inscripciones abiertas" : "Por programar"}
                    </Badge>
                  </div>
                  <h3 className="text-xl font-semibold tracking-tight">
                    {course.title}
                  </h3>
                  <p className="mt-2 flex-1 text-sm leading-6 text-muted">
                    {course.summary}
                  </p>
                  <div className="mt-5 space-y-2.5 text-xs leading-5 text-muted">
                    <p className="flex items-start gap-2">
                      <CalendarDays
                        className="mt-0.5 size-4 shrink-0"
                        aria-hidden="true"
                      />
                      {edition
                        ? formatEditionDates(edition)
                        : "Sin edición abierta por el momento"}
                    </p>
                    {edition && (
                      <>
                        <p className="flex items-center gap-2">
                          <Clock3
                            className="size-4 shrink-0"
                            aria-hidden="true"
                          />
                          {edition.hours} horas · {edition.schedule}
                        </p>
                        <p className="flex items-center gap-2">
                          <MapPin
                            className="size-4 shrink-0"
                            aria-hidden="true"
                          />
                          {edition.modality} · Aguascalientes
                        </p>
                      </>
                    )}
                  </div>
                  <p className="mt-5 text-base font-semibold">
                    {edition
                      ? "Desde " +
                        formatMXN(
                          Math.min(
                            ...edition.prices.map((price) => price.total),
                          ),
                        )
                      : "Sé parte de la próxima edición"}
                  </p>
                  <Button asChild className="mt-4 w-full">
                    <Link
                      href={"/cursos/" + course.slug}
                      aria-label={"Ver curso: " + course.title}
                    >
                      Ver curso
                      <ArrowRight aria-hidden="true" />
                    </Link>
                  </Button>
                </article>
              );
            })}
          </div>
        ) : (
          <div className="rounded-xl border border-dashed border-border bg-white px-5 py-12 text-center">
            <SearchX className="mx-auto size-8 text-muted" aria-hidden="true" />
            <h3 className="mt-4 text-lg font-semibold">
              No encontramos cursos con esos filtros
            </h3>
            <p className="mt-2 text-sm text-muted">
              Prueba otro término o cuéntanos qué necesitas.
            </p>
            <Button
              type="button"
              variant="outline"
              className="mt-5"
              onClick={() => {
                setQuery("");
                setCategory("Todas");
                setAvailability("Todos");
              }}
            >
              Limpiar filtros
            </Button>
          </div>
        )}
      </section>
      <section className="flex flex-col justify-between gap-5 rounded-xl border border-border bg-white p-6 sm:flex-row sm:items-center sm:p-8">
        <div>
          <h2 className="text-lg font-semibold">¿No encuentras tu curso?</h2>
          <p className="mt-2 text-sm leading-6 text-muted">
            Solicita una capacitación para ti o para tu empresa.
          </p>
        </div>
        <Button variant="outline" asChild>
          <Link href="/solicitudes">
            Solicitar capacitación
            <ArrowRight aria-hidden="true" />
          </Link>
        </Button>
      </section>
    </>
  );
}
