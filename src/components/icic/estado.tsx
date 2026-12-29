import { cn } from "@/lib/utils";

/**
 * Etiqueta de estado con los tonos institucionales: gris claro para lo que
 * sigue su curso, gris oscuro para lo resuelto y rojo solo para lo que espera
 * una acción del equipo.
 */
type Tono = "neutro" | "listo" | "atencion";
type Definicion = { texto: string; tono: Tono };

const ESTADOS: Record<string, Record<string, Definicion>> = {
  edicion: {
    planeada: { texto: "Planeada", tono: "neutro" },
    borrador: { texto: "Recaudando alumnos", tono: "neutro" },
    aprobada: { texto: "Activo", tono: "listo" },
    publicada: { texto: "Publicada", tono: "listo" },
    en_curso: { texto: "En curso", tono: "listo" },
    finalizada: { texto: "Finalizada", tono: "neutro" },
    cancelada: { texto: "Cancelado", tono: "neutro" },
    reprogramada: { texto: "Reprogramada", tono: "neutro" },
  },
  inscripcion: {
    interesada: { texto: "Interesado", tono: "neutro" },
    preinscrita: { texto: "Preinscrito", tono: "neutro" },
    confirmada: { texto: "Inscrito", tono: "listo" },
  },
  pago: {
    sin_orden: { texto: "Sin orden", tono: "neutro" },
    grupal: { texto: "Orden grupal", tono: "neutro" },
    pendiente: { texto: "Sin pago", tono: "neutro" },
    parcial: { texto: "Pago parcial", tono: "neutro" },
    revision: { texto: "En revisión", tono: "atencion" },
    cubierto: { texto: "Pagado", tono: "listo" },
    sin_costo: { texto: "Sin costo", tono: "listo" },
  },
  portal: {
    review: { texto: "Identidad por revisar", tono: "atencion" },
    registered: { texto: "Interés registrado", tono: "listo" },
  },
  curso: {
    activo: { texto: "Activo", tono: "listo" },
    inactivo: { texto: "Inactivo", tono: "neutro" },
  },
};

const TONOS: Record<Tono, string> = {
  neutro: "bg-secondary text-foreground",
  listo: "bg-strong text-strong-foreground",
  atencion: "bg-primary text-white",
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
  const { texto, tono } = ESTADOS[dominio][valor] ??
    { texto: valor, tono: "neutro" as const };
  return (
    <span className={cn("inline-flex w-fit items-center rounded-[4px] px-2 py-0.5 text-xs leading-[18px] font-medium whitespace-nowrap", TONOS[tono], className)}>
      {texto}
    </span>
  );
}
