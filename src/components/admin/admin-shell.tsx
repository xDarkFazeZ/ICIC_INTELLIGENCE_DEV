"use client";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { Suspense, useEffect, useRef, useState, type ReactNode } from "react";
import { ArrowUpRight, ChevronRight, Menu, X } from "lucide-react";
import {
  adminHref,
  adminModules,
  operationalModules,
} from "@/lib/admin/navigation";
import { cn } from "@/lib/utils";
import { Button } from "@/components/ui/button";
import { InstitutionalLogo } from "@/components/institutional-logo";
import { moduleIcons } from "./module-icons";

const workspaceGroups = [
  {
    title: "Espacio de trabajo",
    slugs: ["dashboard", "calendario", "solicitudes"],
  },
  {
    title: "Programación",
    slugs: ["cursos", "ediciones", "planeacion", "demanda"],
  },
  {
    title: "Gestión",
    slugs: ["clientes", "seguimiento", "inscripciones", "pagos", "asistencia"],
  },
  { title: "Herramientas", slugs: ["comunicaciones", "reportes"] },
];

function Navigation({
  pathname,
  onNavigate,
}: {
  pathname?: string;
  onNavigate?: () => void;
}) {
  return (
    <nav aria-label="Navegación principal" className="sidebar-nav">
      {workspaceGroups.map((group) => (
        <div key={group.title} className="sidebar-group">
          <p className="sidebar-group-label">{group.title}</p>
          <ul>
            {group.slugs
              .map((slug) => adminModules.find((item) => item.slug === slug)!)
              .map((item) => {
                const href = adminHref(item.slug),
                  active =
                    pathname === href || pathname?.startsWith(href + "/"),
                  Icon = moduleIcons[item.slug];
                return (
                  <li key={item.slug}>
                    <Link
                      href={href}
                      onClick={onNavigate}
                      aria-current={active ? "page" : undefined}
                      className={cn("sidebar-link", active && "is-active")}
                      title={
                        !operationalModules.has(item.slug)
                          ? "En preparación"
                          : undefined
                      }
                    >
                      <Icon aria-hidden="true" />
                      <span>{item.title}</span>
                      {!operationalModules.has(item.slug) && (
                        <>
                          <span className="nav-pending" aria-hidden="true" />
                          <span className="sr-only"> — En preparación</span>
                        </>
                      )}
                    </Link>
                  </li>
                );
              })}
          </ul>
        </div>
      ))}
    </nav>
  );
}
function CurrentNavigation({ onNavigate }: { onNavigate?: () => void }) {
  return <Navigation pathname={usePathname()} onNavigate={onNavigate} />;
}
function Sidebar({ onNavigate }: { onNavigate?: () => void }) {
  return (
    <>
      <Link
        href="/admin/dashboard"
        onClick={onNavigate}
        className="sidebar-brand"
      >
        <InstitutionalLogo className="logo-sidebar" alt="ICIC" />
        <span className="sidebar-product">
          <span>Intelligence</span>
          <span>Aguascalientes</span>
        </span>
      </Link>
      <Suspense fallback={<Navigation onNavigate={onNavigate} />}>
        <CurrentNavigation onNavigate={onNavigate} />
      </Suspense>
      <div className="sidebar-foot">
        <Link href="/cursos" onClick={onNavigate}>
          Portal del cliente
          <ArrowUpRight aria-hidden="true" />
        </Link>
        <p>
          <span className="nav-pending !ml-0" aria-hidden="true" />
          En preparación
        </p>
      </div>
    </>
  );
}
function CurrentBreadcrumb() {
  const pathname = usePathname();
  const item = adminModules.find(
    (item) =>
      pathname === adminHref(item.slug) ||
      pathname.startsWith(adminHref(item.slug) + "/"),
  );
  const base = item ? adminHref(item.slug) : "/admin/dashboard";
  const nested = !!item && pathname !== base;
  const tail = pathname.split("/").at(-1);
  const detail =
    tail === "nueva" || tail === "nuevo"
      ? "Nuevo registro"
      : tail === "editar"
        ? "Editar"
        : tail === "eliminar"
          ? "Eliminar"
          : tail === "portal"
            ? "Revisión del portal"
            : "Detalle";
  if (!nested)
    return (
      <span className="text-[13px] text-muted">
        Capacitación{" "}
        <span className="mx-2 text-border" aria-hidden="true">
          /
        </span>{" "}
        Aguascalientes
      </span>
    );
  return (
    <nav aria-label="Ruta de navegación" className="admin-breadcrumb">
      <ol>
        <li>
          <Link href="/admin/dashboard">Administración</Link>
        </li>
        <li>
          <ChevronRight aria-hidden="true" />
          {nested ? (
            <Link href={base}>{item?.title}</Link>
          ) : (
            <span aria-current="page">
              {item?.title ?? "Página no encontrada"}
            </span>
          )}
        </li>
        {nested && (
          <li>
            <ChevronRight aria-hidden="true" />
            <span aria-current="page">{detail}</span>
          </li>
        )}
      </ol>
    </nav>
  );
}
export function AdminShell({ children }: { children: ReactNode }) {
  const mobileNav = useRef<HTMLDialogElement>(null);
  const menuButton = useRef<HTMLButtonElement>(null);
  const scrollLock = useRef<string | null>(null);
  const [open, setOpen] = useState(false);
  const closeMenu = () => mobileNav.current?.close();
  useEffect(() => {
    const breakpoint = window.matchMedia("(min-width: 1024px)");
    const closeOnDesktop = () => {
      if (breakpoint.matches) mobileNav.current?.close();
    };
    breakpoint.addEventListener("change", closeOnDesktop);
    return () => {
      breakpoint.removeEventListener("change", closeOnDesktop);
      if (scrollLock.current !== null)
        document.body.style.overflow = scrollLock.current;
    };
  }, []);
  return (
    <div className="admin-shell">
      <a href="#contenido" className="skip-link">
        Saltar al contenido
      </a>
      <aside className="admin-sidebar">
        <Sidebar />
      </aside>
      <dialog
        ref={mobileNav}
        id="admin-mobile-nav"
        aria-label="Menú de navegación"
        className="mobile-dialog"
        onClose={() => {
          if (scrollLock.current !== null) {
            document.body.style.overflow = scrollLock.current;
            scrollLock.current = null;
          }
          setOpen(false);
          menuButton.current?.focus();
        }}
        onClick={(event) => {
          if (event.target === event.currentTarget) closeMenu();
        }}
      >
        <div className="mobile-nav-panel">
          <div className="mobile-menu-bar">
            <span>Navegación</span>
            <button type="button" onClick={closeMenu} aria-label="Cerrar menú">
              <X aria-hidden="true" />
            </button>
          </div>
          <Sidebar onNavigate={closeMenu} />
        </div>
      </dialog>
      <div className="admin-workspace">
        <header className="admin-header">
          <div className="header-identity">
            <Button
              ref={menuButton}
              variant="outline"
              size="icon"
              aria-label="Abrir menú de navegación"
              aria-haspopup="dialog"
              aria-expanded={open}
              aria-controls="admin-mobile-nav"
              className="lg:hidden"
              onClick={() => {
                mobileNav.current?.showModal();
                scrollLock.current = document.body.style.overflow;
                document.body.style.overflow = "hidden";
                setOpen(true);
              }}
            >
              <Menu aria-hidden="true" />
            </Button>
            <Link
              href="/admin/dashboard"
              aria-label="ICIC · Ir al dashboard"
              className="mobile-brand"
            >
              <InstitutionalLogo className="logo-compact" alt="ICIC" />
            </Link>
            <div className="desktop-breadcrumb">
              <Suspense fallback={<span>Administración</span>}>
                <CurrentBreadcrumb />
              </Suspense>
            </div>
          </div>
          <div className="header-actions">
            <Button
              asChild
              variant="ghost"
              size="sm"
              className="hidden sm:inline-flex"
            >
              <Link href="/cursos">
                Ver portal
                <ArrowUpRight aria-hidden="true" />
              </Link>
            </Button>
            <span className="environment-label">Local</span>
          </div>
          <div className="mobile-breadcrumb">
            <Suspense fallback={<span>Administración</span>}>
              <CurrentBreadcrumb />
            </Suspense>
          </div>
        </header>
        <main id="contenido" tabIndex={-1} className="admin-content">
          {children}
        </main>
        <footer className="admin-footer">
          <span>ICIC Intelligence · Aguascalientes</span>
          <span>Prototipo local de capacitación</span>
        </footer>
      </div>
    </div>
  );
}
