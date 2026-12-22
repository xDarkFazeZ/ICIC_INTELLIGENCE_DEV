import {
  Ban,
  CircleCheck,
  CircleDashed,
  Clock,
  Minus,
  Users,
  type LucideIcon,
} from "lucide-react";
import { cn } from "@/lib/utils";

/**
 * El color aparece solo cuando alguien del equipo tiene que hacer algo
 * (atencion). Lo demás queda en texto neutro para que, al recorrer la tabla,
 * resalte únicamente el trabajo pendiente.
 */
type Tono = "neutro" | "listo" | "atencion";
type Definicion = { texto: string; tono: Tono; icono: LucideIcon };

const ESTADOS: Record<string, Record<string, Definicion>> = {
  edicion: {
    planeada: { texto: "Planeada", tono: "neutro", icono: CircleDashed },
    borrador: { texto: "Recaudando alumnos", tono: "neutro", icono: CircleDashed },
    aprobada: { texto: "Activo", tono: "listo", icono: CircleCheck },
    publicada: { texto: "Publicada", tono: "listo", icono: CircleCheck },
    en_curso: { texto: "En curso", tono: "listo", icono: CircleCheck },
    finalizada: { texto: "Finalizada", tono: "neutro", icono: Minus },
    cancelada: { texto: "Cancelado", tono: "neutro", icono: Ban },
    reprogramada: { texto: "Reprogramada", tono: "neutro", icono: Clock },
  },
  inscripcion: {
    interesada: { texto: "Interesado", tono: "neutro", icono: Minus },
    preinscrita: { texto: "Preinscrito", tono: "neutro", icono: CircleDashed },
    confirmada: { texto: "Inscrito", tono: "listo", icono: CircleCheck },
  },
  pago: {
    sin_orden: { texto: "Sin orden", tono: "neutro", icono: Minus },
    grupal: { texto: "Orden grupal", tono: "neutro", icono: Users },
    pendiente: { texto: "Sin pago", tono: "neutro", icono: CircleDashed },
    parcial: { texto: "Pago parcial", tono: "neutro", icono: CircleDashed },
    revision: { texto: "En revisión", tono: "atencion", icono: Clock },
    cubierto: { texto: "Pagado", tono: "listo", icono: CircleCheck },
    sin_costo: { texto: "Sin costo", tono: "listo", icono: CircleCheck },
  },
  portal: {
    review: { texto: "Identidad por revisar", tono: "atencion", icono: Clock },
    registered: { texto: "Interés registrado", tono: "listo", icono: CircleCheck },
  },
  curso: {
    activo: { texto: "Activo", tono: "listo", icono: CircleCheck },
    inactivo: { texto: "Inactivo", tono: "neutro", icono: Minus },
  },
};

const TONOS: Record<Tono, string> = {
  neutro: "text-muted-foreground",
  listo: "text-foreground [&_svg]:text-success",
  atencion: "-mx-1.5 rounded-sm bg-warning-subtle px-1.5 font-medium text-warning",
};

export function Estado({
  dominio,
  valor,
  className,
}: {
  dominio: "edicion" | "inscripcion" | "pago" | "portal" | "curso";
  valor: string;
  className?: string;
}) {
  // Un valor nuevo del servidor se muestra tal cual, sin ocultarlo.
  const { texto, tono, icono: Icono } = ESTADOS[dominio][valor] ??
    { texto: valor, tono: "neutro", icono: Minus };
  return (
    <span className={cn("inline-flex w-fit items-center gap-1.5 whitespace-nowrap", TONOS[tono], className)}>
      <Icono aria-hidden="true" className="size-3.5 shrink-0" />
      {texto}
    </span>
  );
}
