"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { useEffect, useRef, type ReactNode } from "react";
import { ChevronRight, FlaskConical, Menu, PanelLeftClose } from "lucide-react";
import {
  adminHref,
  adminModules,
  navigationGroups,
} from "@/lib/admin/navigation";
import { cn } from "@/lib/utils";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { moduleIcons } from "./module-icons";

function Navigation({
  pathname,
  onNavigate,
}: {
  pathname: string;
  onNavigate?: () => void;
}) {
  return (
    <nav
      aria-label="Navegación principal"
      className="flex-1 space-y-5 px-3 py-5"
    >
      {navigationGroups.map((group) => (
        <div key={group}>
          <p className="mb-2 px-3 text-[10px] font-semibold tracking-[0.14em] text-slate-400 uppercase">
            {group}
          </p>
          <ul className="space-y-1">
            {adminModules
              .filter((item) => item.group === group)
              .map((item) => {
                const href = adminHref(item.slug);
                const active =
                  pathname === href || pathname.startsWith(`${href}/`);
                const Icon = moduleIcons[item.slug];
                return (
                  <li key={item.slug}>
                    <Link
                      href={href}
                      onClick={onNavigate}
                      aria-current={active ? "page" : undefined}
                      className={cn(
                        "flex min-h-10 items-center gap-3 rounded-md px-3 py-2 text-[13px] transition-colors focus-visible:outline-white",
                        active
                          ? "bg-primary font-medium text-white"
                          : "text-[#bac7d6] hover:bg-white/7 hover:text-white",
                      )}
                    >
                      <Icon className="size-4 shrink-0" aria-hidden="true" />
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

function Sidebar({
  pathname,
  onNavigate,
}: {
  pathname: string;
  onNavigate?: () => void;
}) {
  return (
    <>
      <Link
        href="/admin/dashboard"
        onClick={onNavigate}
        className="block border-b border-white/10 px-6 py-6 text-white"
      >
        <p className="text-lg font-semibold tracking-tight">
          ICIC <span className="font-normal text-slate-400">/</span>{" "}
          intelligence
        </p>
        <p className="mt-1.5 text-[10px] tracking-[0.18em] text-slate-400">
          AGUASCALIENTES
        </p>
      </Link>
      <Navigation pathname={pathname} onNavigate={onNavigate} />
      <div className="mx-5 mb-5 border-t border-white/10 pt-4 text-xs leading-5 text-slate-400">
        <p className="font-medium text-slate-200">Prototipo local</p>
        <p>ICIC–CMIC · Capacitación</p>
      </div>
    </>
  );
}

export function AdminShell({ children }: { children: ReactNode }) {
  const pathname = usePathname();
  const mobileNav = useRef<HTMLDialogElement>(null);
  const menuButton = useRef<HTMLButtonElement>(null);
  const currentModule = adminModules.find(
    (item) =>
      pathname === adminHref(item.slug) ||
      pathname.startsWith(`${adminHref(item.slug)}/`),
  );
  const closeMenu = () => mobileNav.current?.close();

  useEffect(() => {
    const breakpoint = window.matchMedia("(min-width: 1024px)");
    const closeOnDesktop = () => {
      if (breakpoint.matches) mobileNav.current?.close();
    };
    breakpoint.addEventListener("change", closeOnDesktop);
    return () => breakpoint.removeEventListener("change", closeOnDesktop);
  }, []);

  return (
    <div className="min-h-screen">
      <a
        href="#contenido"
        className="fixed top-3 left-3 z-50 -translate-y-24 rounded-md bg-white px-4 py-3 text-sm font-medium text-foreground shadow-lg focus:translate-y-0"
      >
        Saltar al contenido
      </a>
      <aside className="fixed inset-y-0 left-0 z-30 hidden w-60 flex-col overflow-y-auto bg-sidebar lg:flex">
        <Sidebar pathname={pathname} />
      </aside>
      <dialog
        ref={mobileNav}
        aria-label="Menú de navegación"
        onClose={() => {
          document.body.style.overflow = "";
          menuButton.current?.focus();
        }}
        onClick={(event) => {
          if (event.target === event.currentTarget) closeMenu();
        }}
        className="fixed inset-0 m-0 h-dvh max-h-none w-full max-w-none border-0 bg-transparent p-0 backdrop:bg-slate-950/50"
      >
        <div className="flex h-full w-[min(20rem,85vw)] flex-col overflow-y-auto bg-sidebar">
          <button
            type="button"
            onClick={closeMenu}
            className="mx-4 mt-3 flex min-h-10 items-center justify-end gap-2 px-2 text-xs text-slate-200"
          >
            Cerrar menú <PanelLeftClose className="size-4" aria-hidden="true" />
          </button>
          <Sidebar pathname={pathname} onNavigate={closeMenu} />
        </div>
      </dialog>
      <div className="flex min-h-screen flex-col lg:pl-60">
        <header className="flex min-h-18 flex-wrap items-center justify-between gap-3 border-b border-border bg-card px-5 py-4 sm:px-8">
          <div className="flex items-center gap-3">
            <Button
              ref={menuButton}
              variant="outline"
              size="icon"
              aria-label="Abrir menú de navegación"
              aria-haspopup="dialog"
              className="lg:hidden"
              onClick={() => {
                mobileNav.current?.showModal();
                document.body.style.overflow = "hidden";
              }}
            >
              <Menu aria-hidden="true" />
            </Button>
            <div className="flex items-center gap-2 text-sm">
              <Link
                href="/admin/dashboard"
                className="text-muted hover:text-foreground"
              >
                Administración
              </Link>
              <ChevronRight
                className="size-3.5 text-muted"
                aria-hidden="true"
              />
              <span className="font-medium">
                {currentModule?.title ?? "Página no encontrada"}
              </span>
            </div>
          </div>
          <Badge className="bg-amber-50 text-amber-800">
            <FlaskConical className="size-3.5" aria-hidden="true" />
            Entorno de demostración
          </Badge>
        </header>
        <main
          id="contenido"
          tabIndex={-1}
          className="mx-auto w-full max-w-[1500px] flex-1 space-y-6 p-5 outline-none sm:p-8"
        >
          {children}
        </main>
        <footer className="mx-5 flex flex-wrap justify-between gap-2 border-t border-border py-5 text-xs text-muted sm:mx-8">
          <span>ICIC Intelligence · Aguascalientes</span>
          <span>Datos ficticios · Sin conexión a servicios externos</span>
        </footer>
      </div>
    </div>
  );
}
