"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { BookOpen, FlaskConical, ArrowUpRight } from "lucide-react";
import type { ReactNode } from "react";
import { cn } from "@/lib/utils";
import { InstitutionalLogo } from "@/components/institutional-logo";

const links = [
  { href: "/cursos", label: "Capacitaciones" },
  { href: "/calendario", label: "Calendario" },
  { href: "/empresas", label: "Empresas" },
  { href: "/solicitudes", label: "Registrar interés" },
];
export function PublicShell({ children }: { children: ReactNode }) {
  const pathname = usePathname();
  return (
    <div className="flex min-h-screen flex-col">
      <a
        href="#contenido-publico"
        className="fixed top-3 left-3 z-50 -translate-y-24 rounded-md bg-white px-4 py-3 text-sm shadow-lg focus:translate-y-0"
      >
        Saltar al contenido
      </a>
      <div className="border-b border-amber-200/60 bg-amber-50 px-5 py-2 text-center text-xs leading-5 text-amber-900">
        <FlaskConical className="mr-1.5 inline size-3.5" aria-hidden="true" />
        Prototipo local · Oferta planeada y registro de interés
      </div>
      <header className="border-b border-border bg-card">
        <div className="mx-auto flex w-full max-w-7xl flex-col justify-between gap-5 px-5 py-5 sm:px-8 lg:flex-row lg:items-center">
          <Link href="/cursos" className="flex w-fit items-center gap-4">
            <InstitutionalLogo className="logo-portal" alt="ICIC" />
            <span className="border-l border-border pl-4 text-sm font-semibold text-foreground">
              Capacitación
              <span className="mt-1 block text-xs font-normal text-muted">
                Aguascalientes
              </span>
            </span>
          </Link>
          <nav aria-label="Navegación del portal">
            <ul className="flex flex-wrap gap-x-5 gap-y-3 text-sm">
              {links.map((link) => {
                const active =
                  (pathname === "/" && link.href === "/cursos") ||
                  pathname === link.href ||
                  pathname.startsWith(link.href + "/");
                return (
                  <li key={link.href}>
                    <Link
                      href={link.href}
                      aria-current={active ? "page" : undefined}
                      className={cn(
                        "border-b-2 pb-1.5 transition-colors hover:text-primary",
                        active
                          ? "border-primary font-medium text-primary"
                          : "border-transparent text-foreground",
                      )}
                    >
                      {link.label}
                    </Link>
                  </li>
                );
              })}
            </ul>
          </nav>
        </div>
      </header>
      <main
        id="contenido-publico"
        tabIndex={-1}
        className="mx-auto w-full max-w-7xl flex-1 space-y-7 px-5 pt-7 pb-14 outline-none sm:px-8"
      >
        {children}
      </main>
      <footer className="border-t border-border bg-white">
        <div className="mx-auto grid max-w-7xl gap-8 px-5 py-9 sm:grid-cols-2 sm:px-8">
          <div>
            <p className="flex items-center gap-2 text-sm font-semibold">
              <BookOpen className="size-4 text-primary" aria-hidden="true" />
              ICIC–CMIC Aguascalientes
            </p>
            <p className="mt-3 max-w-sm text-sm leading-6 text-muted">
              Capacitación especializada para impulsar tu desarrollo en el
              sector de la construcción.
            </p>
          </div>
          <div className="sm:justify-self-end">
            <p className="text-sm font-semibold">
              ¿Qué capacitación necesitas?
            </p>
            <Link
              href="/solicitudes"
              className="mt-3 inline-flex items-center gap-1.5 text-sm text-primary hover:underline"
            >
              Solicitar una capacitación
              <ArrowUpRight className="size-4" aria-hidden="true" />
            </Link>
            <p className="mt-3 text-xs text-muted">
              Las solicitudes de interés se guardan para su seguimiento.
            </p>
          </div>
        </div>
      </footer>
    </div>
  );
}
