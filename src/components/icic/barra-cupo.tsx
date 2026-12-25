import { cn } from "@/lib/utils";

/**
 * Inscritos en tinta, preinscritos en gris y una marca en el mínimo para abrir.
 * Sin cupo capturado, la barra llega hasta el mínimo.
 */
export function BarraCupo({
  confirmados,
  preinscritos,
  minimo,
  cupo,
  className,
}: {
  confirmados: number;
  preinscritos: number;
  minimo: number;
  cupo: number | null;
  className?: string;
}) {
  const faltan = Math.max(0, minimo - confirmados);
  const total = Math.max(1, cupo ?? Math.max(minimo, confirmados + preinscritos));
  const porcentaje = (n: number) => Math.min(100, (n / total) * 100) + "%";
  const personas = (n: number, uno: string, varios: string) =>
    `${n} ${n === 1 ? uno : varios}`;

  return (
    <div className={cn("w-44 max-w-full", className)}>
      <div className="flex items-baseline justify-between gap-2 text-sm whitespace-nowrap tabular-nums">
        <span>
          {cupo === null
            ? personas(confirmados, "inscrito", "inscritos")
            : `${confirmados} de ${cupo}`}
        </span>
        <span className="text-muted-foreground">
          {cupo !== null && confirmados >= cupo
            ? "Lleno"
            : faltan > 0
              ? `${faltan} para abrir`
              : "Ya abre"}
        </span>
      </div>
      <div
        role="img"
        aria-label={`${personas(confirmados, "inscrito", "inscritos")} y ${personas(preinscritos, "preinscrito", "preinscritos")}${cupo === null ? ", cupo sin definir" : ` de ${cupo} lugares`}. Mínimo para abrir: ${minimo}.`}
        className="relative mt-2 h-1.5 rounded-full bg-cupo-libre"
      >
        <span className="absolute inset-y-0 left-0 rounded-full bg-cupo-preinscrito" style={{ width: porcentaje(confirmados + preinscritos) }} />
        <span className="absolute inset-y-0 left-0 rounded-full bg-cupo-confirmado" style={{ width: porcentaje(confirmados) }} />
        {faltan > 0 && minimo < total && (
          <span className="absolute -inset-y-0.5 w-0.5 bg-foreground" style={{ left: porcentaje(minimo) }} />
        )}
      </div>
    </div>
  );
}
