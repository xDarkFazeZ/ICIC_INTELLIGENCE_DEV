"use client";
import { DropdownMenu } from "radix-ui";
import { logout } from "@/app/login/actions";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { Suspense, useEffect, useState, type ReactNode } from "react";
import {
  BookOpen, CalendarDays, ChevronDown, CreditCard, ExternalLink, GraduationCap,
  LayoutDashboard, LogOut, Menu, PanelLeft, Plus, Search, UserRound, Users, X,
  type LucideIcon,
} from "lucide-react";
import { MotionConfig, motion } from "motion/react";
import { Toaster } from "sonner";
import { operationalModules } from "@/lib/admin/navigation";
import { Button } from "@/components/ui/button";
import {
  Sheet,
  SheetTrigger,
  SheetContent,
  SheetTitle,
  SheetDescription,
  SheetClose,
} from "@/components/ui/sheet";
import { AdminTheme, ThemeSwitch, useDarkMode } from "./theme";
import { InstitutionalLogo } from "@/components/institutional-logo";
import "./admin.css";

type Item = { slug: string; label: string; icon: LucideIcon; children?: [string, string][] };
const groups: { title: string; items: Item[] }[] = [
  { title: "General", items: [{ slug: "dashboard", label: "Inicio", icon: LayoutDashboard }] },
  {
    title: "Atención",
    items: [
      {
        slug: "solicitudes", label: "Interesados", icon: Users,
        children: [["/admin/solicitudes", "Solicitudes"], ["/admin/solicitudes/portal", "Contactos del portal"]],
      },
      { slug: "inscripciones", label: "Inscripciones", icon: GraduationCap },
      { slug: "pagos", label: "Pagos", icon: CreditCard },
    ],
  },
  {
    title: "Programación",
    items: [
      { slug: "calendario", label: "Calendario", icon: CalendarDays },
      {
        slug: "cursos", label: "Cursos y ediciones", icon: BookOpen,
        children: [["/admin/cursos", "Catálogo"], ["/admin/ediciones", "Ediciones"]],
      },
    ],
  },
];

const createActions = [
  ["Registrar interés", "/admin/solicitudes/nueva"],
  ["Nueva preinscripción", "/admin/inscripciones/nueva"],
  ["Programar edición", "/admin/ediciones/nueva"],
  ["Crear curso", "/admin/cursos/nuevo"],
] as const;

const inside = (pathname: string, href: string) => pathname === href || pathname.startsWith(href + "/");
const activeChild = (pathname: string, children: [string, string][]) =>
  children.filter(([href]) => inside(pathname, href)).sort((a, b) => b[0].length - a[0].length)[0]?.[0];

function CreateMenu() {
  return (
    <DropdownMenu.Root>
      <DropdownMenu.Trigger asChild>
        <Button size="sm"><Plus aria-hidden="true" />Crear</Button>
      </DropdownMenu.Trigger>
      <DropdownMenu.Portal>
        <DropdownMenu.Content align="end" sideOffset={8} className="admin-menu">
          {createActions.map(([label, href]) => (
            <DropdownMenu.Item key={href} asChild>
              <Link href={href} className="admin-menu-item">{label}</Link>
            </DropdownMenu.Item>
          ))}
        </DropdownMenu.Content>
      </DropdownMenu.Portal>
    </DropdownMenu.Root>
  );
}

function NavItem({ item, pathname, name, onNavigate }: {
  item: Item; pathname: string; name: string; onNavigate?: () => void;
}) {
  const href = "/admin/" + item.slug;
  const child = item.children && activeChild(pathname, item.children);
  const active = item.children ? !!child : inside(pathname, href);
  const [toggled, setToggled] = useState<boolean | null>(null);
  const open = toggled ?? active;
  const Icon = item.icon;
  return (
    <li>
      <div className="side-row" data-active={active}>
        {active && <motion.span layoutId={name + "-active"} className="side-marker" aria-hidden="true" />}
        <Link href={href} title={item.label} onClick={onNavigate} className="side-link"
          aria-current={active && !item.children ? "page" : undefined}>
          <Icon aria-hidden="true" /><span>{item.label}</span>
        </Link>
        {item.children && (
          <button type="button" className="side-toggle" aria-expanded={open}
            aria-label={(open ? "Ocultar " : "Mostrar ") + "opciones de " + item.label}
            onClick={() => setToggled(!open)}>
            <ChevronDown aria-hidden="true" />
          </button>
        )}
      </div>
      {item.children && open && (
        <ul className="side-sub">
          {item.children.map(([childHref, label]) => (
            <li key={childHref}>
              <Link href={childHref} onClick={onNavigate} aria-current={child === childHref ? "page" : undefined}>{label}</Link>
            </li>
          ))}
        </ul>
      )}
    </li>
  );
}

function Navigation({ pathname = "", name, onNavigate }: {
  pathname?: string; name: string; onNavigate?: () => void;
}) {
  return (
    <nav aria-label="Navegación principal" className="side-nav">
      {groups.map(group => (
        <div key={group.title}>
          <p className="side-title">{group.title}</p>
          <ul>
            {group.items.filter(item => operationalModules.has(item.slug)).map(item => (
              <NavItem key={item.slug} item={item} pathname={pathname} name={name} onNavigate={onNavigate} />
            ))}
          </ul>
        </div>
      ))}
    </nav>
  );
}
function CurrentNavigation(props: { name: string; onNavigate?: () => void }) {
  return <Navigation pathname={usePathname()} {...props} />;
}

function SideFooter({ onNavigate }: { onNavigate?: () => void }) {
  return (
    <div className="side-footer">
      <ThemeSwitch />
      <Link href="/cursos" title="Ver portal de cursos" onClick={onNavigate} className="side-link">
        <ExternalLink aria-hidden="true" /><span>Ver portal de cursos</span>
      </Link>
      <div className="side-account">
        <span className="avatar" aria-hidden="true"><UserRound /></span>
        <p>Administrador<small>ICIC Aguascalientes</small></p>
        <form action={logout}>
          <button type="submit" className="side-toggle" aria-label="Cerrar sesión" title="Cerrar sesión">
            <LogOut aria-hidden="true" />
          </button>
        </form>
      </div>
    </div>
  );
}

const leafLabels: Record<string, string> = {
  nueva: "Nuevo registro", nuevo: "Nuevo curso", editar: "Editar", eliminar: "Eliminar",
};
function Breadcrumb() {
  const pathname = usePathname();
  const item = groups.flatMap(g => g.items).find(i =>
    i.children ? activeChild(pathname, i.children) : inside(pathname, "/admin/" + i.slug));
  if (!item || item.slug === "dashboard") return <p className="crumbs"><span>Inicio</span></p>;
  const child = item.children && activeChild(pathname, item.children);
  const href = child ?? "/admin/" + item.slug;
  const label = item.children?.find(([h]) => h === child)?.[1] ?? item.label;
  const rest = pathname.slice(href.length).split("/").filter(Boolean);
  const leaf = rest.length ? (leafLabels[rest.at(-1)!] ?? "Detalle") : "";
  return (
    <nav aria-label="Ruta de navegación" className="crumbs">
      <Link href="/admin/dashboard">Inicio</Link>
      {leaf ? <><Link href={href}>{label}</Link><span aria-current="page">{leaf}</span></>
        : <span aria-current="page">{label}</span>}
    </nav>
  );
}

// Consulta el directorio existente. En Inscripciones ya hay un buscador propio.
function PersonSearch() {
  if (usePathname() === "/admin/inscripciones") return null;
  return (
    <>
      <form action="/admin/inscripciones" method="get" role="search">
        <label className="admin-search">
          <Search size={16} aria-hidden="true" />
          <input type="search" name="q" required maxLength={100}
            aria-label="Buscar alumno, curso o folio" placeholder="Buscar alumno, curso o folio" />
        </label>
      </form>
      <Button asChild variant="ghost" size="icon" className="admin-search-link">
        <Link href="/admin/inscripciones" aria-label="Buscar alumno"><Search aria-hidden="true" /></Link>
      </Button>
    </>
  );
}

export function AdminShell({ children }: { children: ReactNode }) {
  const [open, setOpen] = useState(false);
  const dark = useDarkMode();
  const [collapsed, setCollapsed] = useState(false);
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
    <MotionConfig reducedMotion="user">
      <AdminTheme />
      <Sheet open={open} onOpenChange={setOpen}>
        <div className="admin-shell" data-collapsed={collapsed}>
          <a href="#contenido" className="skip-link">
            Saltar al contenido
          </a>
          <SheetContent
            onOpenAutoFocus={(event) => {
              // Radix omite los enlaces y enfocaría «Cerrar sesión»
              event.preventDefault();
              (event.currentTarget as HTMLElement).querySelector("a")?.focus();
            }}
            side="left"
            showCloseButton={false}
            className="admin-sidebar admin-mobile-sheet"
          >
            <div className="side-brand">
              <InstitutionalLogo version="emblema" alt="ICIC" />
              <SheetTitle className="sr-only">Menú</SheetTitle>
              <SheetDescription className="sr-only">
                Secciones del panel de ICIC Intelligence.
              </SheetDescription>
              <SheetClose asChild>
                <button type="button" className="side-toggle ml-auto" aria-label="Cerrar menú"><X aria-hidden="true" /></button>
              </SheetClose>
            </div>
            <Suspense fallback={<Navigation name="mobile" onNavigate={closeMenu} />}>
              <CurrentNavigation name="mobile" onNavigate={closeMenu} />
            </Suspense>
            <SideFooter onNavigate={closeMenu} />
          </SheetContent>
          <aside className="admin-sidebar max-lg:hidden" aria-label="Menú">
            <Link href="/admin/dashboard" aria-label="ICIC Intelligence, ir al inicio" className="side-brand">
              <InstitutionalLogo version="emblema" alt="" />
              <span>Intelligence</span>
            </Link>
            <Suspense fallback={<Navigation name="desktop" />}>
              <CurrentNavigation name="desktop" />
            </Suspense>
            <SideFooter />
          </aside>
          <div className="admin-body">
            <header className="admin-header">
              <SheetTrigger asChild>
                <Button variant="ghost" size="icon" aria-label="Abrir menú" className="lg:hidden">
                  <Menu aria-hidden="true" />
                </Button>
              </SheetTrigger>
              <Button variant="ghost" size="icon" className="max-lg:hidden" aria-pressed={collapsed}
                aria-label="Contraer menú" onClick={() => setCollapsed(!collapsed)}>
                <PanelLeft aria-hidden="true" />
              </Button>
              <Suspense><Breadcrumb /></Suspense>
              <div className="admin-actions">
                <Suspense>
                  <PersonSearch />
                </Suspense>
                <CreateMenu />
              </div>
            </header>
            <main id="contenido" tabIndex={-1} className="admin-content">
              {children}
            </main>
          </div>
          <Toaster theme={dark ? "dark" : "light"} position="top-right" closeButton toastOptions={{ style: { fontFamily: "inherit" } }} />
        </div>
      </Sheet>
    </MotionConfig>
  );
}
