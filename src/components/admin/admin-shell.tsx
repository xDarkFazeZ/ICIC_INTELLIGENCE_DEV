"use client";
import { DropdownMenu } from "radix-ui";
import { logout } from "@/app/login/actions";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { Suspense, useEffect, useState, type ReactNode } from "react";
import { ArrowUpRight, ChevronRight, LogOut, Menu, Plus, X } from "lucide-react";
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

const workspaceGroups = [
  { title: "Actividad", slugs: ["dashboard", "inscripciones", "pagos", "solicitudes"] },
  { title: "Programación", slugs: ["cursos", "calendario"] },
];

function CreateMenu() {
  return (
    <DropdownMenu.Root>
      <DropdownMenu.Trigger asChild>
        <Button size="sm" variant="outline"><Plus aria-hidden="true" />Crear</Button>
      </DropdownMenu.Trigger>
      <DropdownMenu.Portal>
        <DropdownMenu.Content align="end" sideOffset={8} className="z-50 min-w-52 rounded-xl border border-border bg-surface p-1.5 shadow-lg">
          {[
            ["Registrar interés", "/admin/solicitudes/nueva"],
            ["Nueva preinscripción", "/admin/inscripciones/nueva"],
            ["Crear curso", "/admin/cursos/nuevo"],
            ["Programar edición", "/admin/ediciones/nueva"],
          ].map(([label, href]) => (
            <DropdownMenu.Item key={href} asChild>
              <Link href={href} className="flex min-h-11 items-center rounded-lg px-3 text-sm data-[highlighted]:bg-surface-muted">{label}</Link>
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
        <div key={group.title} className="sidebar-group">
          <p className="sidebar-group-label">{group.title}</p>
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
          side="left"
          showCloseButton={false}
          className="admin-mobile-sheet gap-0 p-0"
        >
          <div className="mobile-nav-panel">
            <div className="mobile-menu-bar">
              <SheetTitle>Navegación</SheetTitle>
              <SheetClose asChild>
                <Button
                  type="button"
                  variant="ghost"
                  size="icon"
                  aria-label="Cerrar menú"
                >
                  <X aria-hidden="true" />
                </Button>
              </SheetClose>
            </div>
            <SheetDescription className="sr-only">
              Módulos de administración de ICIC Intelligence.
            </SheetDescription>
            <Sidebar onNavigate={closeMenu} />
          </div>
        </SheetContent>
        <div className="admin-workspace">
          <header className="admin-header">
            <div className="header-identity">
              <SheetTrigger asChild>
                <Button
                  variant="outline"
                  size="icon"
                  aria-label="Abrir menú de navegación"
                  aria-haspopup="dialog"
                  aria-expanded={open}
                  className="lg:hidden"
                >
                  <Menu aria-hidden="true" />
                </Button>
              </SheetTrigger>
              <Link
                href="/admin/dashboard"
                aria-label="ICIC · Ir al inicio"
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
              <CreateMenu />
              <form action={logout}>
                <Button type="submit" size="sm" variant="ghost" aria-label="Cerrar sesión" title="Cerrar sesión">
                  <LogOut aria-hidden="true" />
                  <span className="hidden sm:inline">Cerrar sesión</span>
                </Button>
              </form>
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

          </footer>
        </div>
      </div>
    </Sheet>
  );
}
