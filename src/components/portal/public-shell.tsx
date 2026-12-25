"use client";

import Form from "next/form";
import Link from "next/link";
import { usePathname, useSearchParams } from "next/navigation";
import { Menu, Search, X } from "lucide-react";
import { useEffect, useState, type ReactNode } from "react";
import { InstitutionalLogo } from "@/components/institutional-logo";
import { Button } from "@/components/ui/button";
import {
  Sheet,
  SheetTrigger,
  SheetContent,
  SheetTitle,
  SheetDescription,
  SheetHeader,
  SheetClose,
} from "@/components/ui/sheet";

const links = [
  { href: "/cursos", label: "Cursos" },
  { href: "/calendario", label: "Calendario" },
  { href: "/empresas", label: "Empresas" },
  { href: "/solicitudes", label: "Pedir información" },
];
function PortalNavigation({
  pathname,
  onNavigate,
}: {
  pathname: string;
  onNavigate?: () => void;
}) {
  return (
    <nav aria-label="Navegación del portal">
      <ul className="portal-navigation">
        {links.filter((link) => onNavigate || link.href !== "/solicitudes").map((link) => {
          const active =
            (pathname === "/" && link.href === "/cursos") ||
            pathname === link.href ||
            pathname.startsWith(link.href + "/");
          return (
            <li key={link.href}>
              <Button asChild variant="ghost" className="portal-nav-link">
                <Link
                  href={link.href}
                  aria-current={active ? "page" : undefined}
                  onClick={onNavigate}
                >
                  {link.label}
                </Link>
              </Button>
            </li>
          );
        })}
      </ul>
    </nav>
  );
}
/** Busca desde cualquier página. En el catálogo conserva los demás filtros. */
function PortalSearch({ pathname }: { pathname: string }) {
  const params = useSearchParams();
  const inCatalog = pathname === "/" || pathname === "/cursos";
  const query = inCatalog ? (params.get("q") ?? "") : "";
  return (
    <Form action="/cursos" role="search" className="portal-search">
      <Search aria-hidden="true" />
      <input key={query} type="search" name="q" maxLength={160} defaultValue={query} autoComplete="off"
        aria-label="Buscar un curso, tema o herramienta" placeholder="Busca cualquier curso o tema" />
      {inCatalog && ["categoria", "modalidad", "mes", "orden"].map((name) => {
        const value = params.get(name);
        return value ? <input key={name} type="hidden" name={name} value={value} /> : null;
      })}
      <button type="submit" className="sr-only">Buscar</button>
    </Form>
  );
}
export function PublicShell({ children }: { children: ReactNode }) {
  const pathname = usePathname();
  const [open, setOpen] = useState(false);
  useEffect(() => {
    const desktop = window.matchMedia("(min-width: 1024px)");
    const closeOnDesktop = () => {
      if (desktop.matches) setOpen(false);
    };
    desktop.addEventListener("change", closeOnDesktop);
    return () => desktop.removeEventListener("change", closeOnDesktop);
  }, []);
  return (
    <Sheet open={open} onOpenChange={setOpen}>
      <div className="public-portal flex min-h-screen flex-col">
        <a
          href="#contenido-publico"
          className="fixed top-3 left-3 z-50 -translate-y-24 rounded-md bg-white px-4 py-3 text-sm shadow-lg focus:translate-y-0"
        >
          Saltar al contenido
        </a>
        <header className="portal-top">
          <div className="portal-header">
            <Link
              href="/cursos"
              className="portal-brand"
              aria-label="ICIC · Portal de capacitación"
            >
              <InstitutionalLogo className="logo-portal" alt="ICIC" />
            </Link>
            <PortalSearch pathname={pathname} />
            <div className="hidden lg:block">
              <PortalNavigation pathname={pathname} />
            </div>
            <Button asChild className="max-lg:hidden">
              <Link href="/solicitudes">Pedir información</Link>
            </Button>
            <SheetTrigger asChild>
              <Button
                variant="outline"
                size="icon"
                className="lg:hidden"
                aria-label="Abrir menú del portal"
              >
                <Menu aria-hidden="true" />
              </Button>
            </SheetTrigger>
          </div>
        </header>
        <SheetContent
          className="portal-navigation-sheet gap-6 bg-surface p-6"
          side="right"
          showCloseButton={false}
        >
          <SheetHeader className="gap-2 p-0">
            <div className="flex items-center justify-between gap-3">
              <SheetTitle>Portal de capacitación</SheetTitle>
              <SheetClose asChild>
                <Button
                  variant="ghost"
                  size="icon"
                  aria-label="Cerrar menú del portal"
                >
                  <X aria-hidden="true" />
                </Button>
              </SheetClose>
            </div>
            <SheetDescription>
              Encuentra una actividad y registra tu interés.
            </SheetDescription>
          </SheetHeader>
          <PortalNavigation
            pathname={pathname}
            onNavigate={() => setOpen(false)}
          />
        </SheetContent>
        <main
          id="contenido-publico"
          tabIndex={-1}
          className="portal-main outline-none"
        >
          {children}
        </main>
        <footer className="portal-footer">
          <div className="portal-footer-inner">
            <div>
              <span className="footer-logo"><InstitutionalLogo alt="ICIC" /></span>
              <p>
                Capacitación para profesionales y empresas de la industria de la
                construcción.
              </p>
              <p>ICIC–CMIC Aguascalientes</p>
            </div>
            <div>
              <h2>Explora</h2>
              <ul>
                <li>
                  <Link href="/cursos">Cursos y charlas</Link>
                </li>
                <li>
                  <Link href="/calendario">Calendario de actividades</Link>
                </li>
                <li>
                  <Link href="/empresas">Capacitación para empresas</Link>
                </li>
              </ul>
            </div>
            <div>
              <h2>Tu siguiente paso</h2>
              <ul>
                <li>
                  <Link href="/solicitudes">Registrar interés</Link>
                </li>
                <li>
                  <Link href="/mi-inscripcion">Cómo dar seguimiento</Link>
                </li>
              </ul>
              <p>
                El registro de interés no confirma una inscripción ni reserva un
                lugar.
              </p>
            </div>
          </div>
        </footer>
      </div>
    </Sheet>
  );
}
