import { Badge } from "./badge";
import { cn } from "@/lib/utils";
const states: Record<string, { label: string; tone: string }> = {
  planeada: { label: "Planeada", tone: "bg-background text-muted-foreground" },
  borrador: { label: "Recaudando alumnos", tone: "bg-info-soft text-info" },
  aprobada: { label: "Activo", tone: "bg-success-soft text-success" },
  publicada: { label: "Publicada", tone: "bg-success-soft text-success" },
  en_curso: { label: "En curso", tone: "bg-info-soft text-info" },
  finalizada: { label: "Finalizada", tone: "bg-background text-muted-foreground" },
  cancelada: { label: "Cancelado", tone: "bg-primary-soft text-primary" },
  reprogramada: { label: "Reprogramada", tone: "bg-warning-soft text-warning" },
  review: {
    label: "Identidad por revisar",
    tone: "bg-warning-soft text-warning",
  },
  registered: { label: "Interés registrado", tone: "bg-info-soft text-info" },
};
export function StatusBadge({
  status,
  className,
}: {
  status: string;
  className?: string;
}) {
  const state = states[status];
  return (
    <Badge className={cn(state?.tone, className)}>
      {state?.label ?? status}
    </Badge>
  );
}
