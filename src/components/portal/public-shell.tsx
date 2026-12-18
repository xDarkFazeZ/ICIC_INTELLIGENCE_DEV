"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { FlaskConical, Menu, X } from "lucide-react";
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
  { href: "/solicitudes", label: "Solicitar capacitación" },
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
        {links.map((link) => {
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
        <div className="portal-notice">
          <FlaskConical className="mr-1.5 inline size-3.5" aria-hidden="true" />
          Prototipo local · Oferta planeada y registro de interés
        </div>
        <header className="border-b border-border bg-card">
          <div className="portal-header">
            <Link
              href="/cursos"
              className="portal-brand"
              aria-label="ICIC · Portal de capacitación"
            >
              <InstitutionalLogo className="logo-portal" alt="ICIC" />
              <span className="portal-brand-caption">
                Capacitación
                <span className="mt-1 block text-xs font-normal text-muted">
                  Aguascalientes
                </span>
              </span>
            </Link>
            <div className="hidden lg:block">
              <PortalNavigation pathname={pathname} />
            </div>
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
              <InstitutionalLogo alt="ICIC" />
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
          <details className="portal-photo-credits">
            <summary>Fotografías de referencia · Créditos</summary>
            <p>
              Las imágenes de banco no corresponden a instalaciones,
              instructores o actividades reales de ICIC. Licencia Unsplash.
            </p>
            <ul>
              <li>
                <a
                  href="https://unsplash.com/photos/concrete-building-wxYumuhIDU8"
                  target="_blank"
                  rel="noreferrer"
                >
                  Adam Birkett · Arquitectura
                </a>
              </li>
              <li>
                <a
                  href="https://unsplash.com/photos/architectural-blueprints-with-drafting-tools-Yn8D5B8C-eY"
                  target="_blank"
                  rel="noreferrer"
                >
                  Lucas Kepner · Planos
                </a>
              </li>
              <li>
                <a
                  href="https://unsplash.com/photos/people-reviewing-architectural-blueprints-on-desk-3QzMBrvCeyQ"
                  target="_blank"
                  rel="noreferrer"
                >
                  Pedro Miranda · Proyectos
                </a>
              </li>
              <li>
                <a
                  href="https://unsplash.com/photos/woodworking-tools-and-blueprints-organized-on-a-dark-workshop-wall-HpWW5FDwq5M"
                  target="_blank"
                  rel="noreferrer"
                >
                  Minh Đức · Oficios
                </a>
              </li>
              <li>
                <a
                  href="https://unsplash.com/photos/a-construction-site-with-cranes-and-a-building-under-construction-jmWFNK7ZvbY"
                  target="_blank"
                  rel="noreferrer"
                >
                  Steffen Lemmerzahl · Construcción
                </a>
              </li>
              <li>
                <a
                  href="https://unsplash.com/photos/crowd-of-people-sitting-on-chairs-inside-room-F2KRf_QfCqw"
                  target="_blank"
                  rel="noreferrer"
                >
                  Headway · Capacitación
                </a>
              </li>
            </ul>
          </details>
        </footer>
      </div>
    </Sheet>
  );
}
