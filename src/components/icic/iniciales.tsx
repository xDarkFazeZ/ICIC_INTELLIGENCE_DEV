import { cn } from "@/lib/utils";

/** Iniciales de la persona. Decorativo: el nombre siempre va escrito al lado. */
export function Iniciales({ nombre, className }: { nombre: string; className?: string }) {
  const palabras = nombre.trim().split(/\s+/);
  const iniciales = ((palabras[0]?.[0] ?? "") + (palabras[1]?.[0] ?? "")).toLocaleUpperCase("es-MX");
  return <span aria-hidden="true" className={cn("avatar", className)}>{iniciales}</span>;
}
