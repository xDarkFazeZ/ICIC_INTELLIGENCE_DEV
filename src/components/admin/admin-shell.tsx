"use client";
import { DropdownMenu } from "radix-ui";
import { logout } from "@/app/login/actions";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { Suspense, useEffect, useState, type ReactNode } from "react";
import { ArrowUpRight, ChevronDown, LogOut, Menu, Search, X } from "lucide-react";
import {
  adminHref,
  adminModules,
  operationalModules,
} from "@/lib/admin/navigation";
import { cn } from "@/lib/utils";
import { Button } from "@/components/ui/button";
import {
  Sheet,
  SheetTrigger,
  SheetContent,
  SheetTitle,
  SheetDescription,
  SheetClose,
} from "@/components/ui/sheet";
import { InstitutionalLogo } from "@/components/institutional-logo";
import { moduleIcons } from "./module-icons";
import "./admin.css";

const workspaceGroups = [
  { title: null, slugs: ["dashboard"] },
  { title: "Atención", slugs: ["solicitudes", "inscripciones", "pagos"] },
  { title: "Programación", slugs: ["calendario", "cursos"] },
];

const createActions = [
  ["Registrar interés", "/admin/solicitudes/nueva"],
  ["Nueva preinscripción", "/admin/inscripciones/nueva"],
  ["Programar edición", "/admin/ediciones/nueva"],
  ["Crear curso", "/admin/cursos/nuevo"],
] as const;

function CreateMenu() {
  return (
    <DropdownMenu.Root>
      <DropdownMenu.Trigger asChild>
        <Button size="sm" variant="outline">Crear<ChevronDown aria-hidden="true" /></Button>
      </DropdownMenu.Trigger>
      <DropdownMenu.Portal>
        <DropdownMenu.Content align="end" sideOffset={6} className="z-50 min-w-52 rounded-lg border border-border bg-popover p-1 shadow-lg">
          {createActions.map(([label, href]) => (
            <DropdownMenu.Item key={href} asChild>
              <Link href={href} className="flex min-h-9 items-center rounded-md px-3 text-sm outline-none data-[highlighted]:bg-accent max-md:min-h-11">{label}</Link>
            </DropdownMenu.Item>
          ))}
        </DropdownMenu.Content>
      </DropdownMenu.Portal>
    </DropdownMenu.Root>
  );
}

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
        <div key={group.title ?? "inicio"} className="sidebar-group">
          {group.title && <p className="sidebar-group-label">{group.title}</p>}
          <ul>
            {group.slugs
              .filter((slug) => operationalModules.has(slug))
              .map((slug) => adminModules.find((item) => item.slug === slug)!)
              .map((item) => {
                const href = adminHref(item.slug),
                  active =
                    pathname === href || pathname?.startsWith(href + "/") || (item.slug === "cursos" && pathname?.startsWith("/admin/ediciones")),
                  Icon = moduleIcons[item.slug];
                return (
                  <li key={item.slug}>
                    <Link
                      href={href}
                      onClick={onNavigate}
                      aria-current={active ? "page" : undefined}
                      className={cn("sidebar-link", active && "is-active")}
                    >
                      <Icon aria-hidden="true" />
                      <span>{item.title}</span>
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
        aria-label="ICIC, ir al inicio"
      >
        <InstitutionalLogo className="logo-sidebar" alt="ICIC" />
      </Link>
      <Suspense fallback={<Navigation onNavigate={onNavigate} />}>
        <CurrentNavigation onNavigate={onNavigate} />
      </Suspense>
      <div className="sidebar-foot">
        <Link href="/cursos" onClick={onNavigate} className="sidebar-link">
          <ArrowUpRight aria-hidden="true" />
          Portal del cliente
        </Link>
        <form action={logout}>
          <button type="submit" className="sidebar-link">
            <LogOut aria-hidden="true" />
            Cerrar sesión
          </button>
        </form>
      </div>
    </>
  );
}

// Consulta el directorio existente. En Inscripciones ya hay un buscador propio.
function PersonSearch() {
  if (usePathname() === "/admin/inscripciones") return null;
  return (
    <form action="/admin/inscripciones" method="get" role="search">
      <label className="admin-search">
        <Search size={16} aria-hidden="true" />
        <input type="search" name="q" required maxLength={100}
          aria-label="Buscar alumno, curso o folio" placeholder="Buscar alumno, curso o folio" />
      </label>
    </form>
  );
}

export function AdminShell({ children }: { children: ReactNode }) {
  const [open, setOpen] = useState(false);
  const closeMenu = () => setOpen(false);
  useEffect(() => {
    const breakpoint = window.matchMedia("(min-width: 1024px)");
    const closeOnDesktop = () => {
      if (breakpoint.matches) setOpen(false);
    };
    breakpoint.addEventListener("change", closeOnDesktop);
    return () => {
      breakpoint.removeEventListener("change", closeOnDesktop);
    };
  }, []);
  return (
    <Sheet open={open} onOpenChange={setOpen}>
      <div className="admin-shell">
        <a href="#contenido" className="skip-link">
          Saltar al contenido
        </a>
        <aside className="admin-sidebar">
          <Sidebar />
        </aside>
        <SheetContent
          onOpenAutoFocus={(event) => {
            // Radix omite los enlaces y enfocaría «Cerrar sesión»
            event.preventDefault();
            (event.currentTarget as HTMLElement).querySelector("a")?.focus();
          }}
          side="left"
          showCloseButton={false}
          className="admin-mobile-sheet gap-0 border-border p-0"
        >
          <div className="mobile-nav-panel">
            <SheetTitle className="sr-only">Menú</SheetTitle>
            <SheetDescription className="sr-only">
              Secciones del panel de ICIC Intelligence.
            </SheetDescription>
            <Sidebar onNavigate={closeMenu} />
            <SheetClose asChild>
              <Button
                type="button"
                variant="ghost"
                size="icon"
                aria-label="Cerrar menú"
                className="mobile-nav-close"
              >
                <X aria-hidden="true" />
              </Button>
            </SheetClose>
          </div>
        </SheetContent>
        <div className="admin-workspace">
          <header className="admin-header">
            <SheetTrigger asChild>
              <Button
                variant="ghost"
                size="icon"
                aria-label="Abrir menú"
                className="-ml-2 lg:hidden"
              >
                <Menu aria-hidden="true" />
              </Button>
            </SheetTrigger>
            <Link
              href="/admin/dashboard"
              aria-label="ICIC, ir al inicio"
              className="mobile-brand"
            >
              <InstitutionalLogo className="logo-compact w-20!" alt="ICIC" />
            </Link>
            <Suspense>
              <PersonSearch />
            </Suspense>
            <div className="ml-auto">
              <CreateMenu />
            </div>
          </header>
          <main id="contenido" tabIndex={-1} className="admin-content">
            {children}
          </main>
        </div>
      </div>
    </Sheet>
  );
}
