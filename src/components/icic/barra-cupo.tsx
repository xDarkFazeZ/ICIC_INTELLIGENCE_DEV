import { cn } from "@/lib/utils";

/**
 * Un asiento por celda: inscritos, preinscritos y libres, con una marca en el
 * mínimo para abrir. Si la edición no tiene cupo capturado, la barra llega
 * hasta el mínimo y no dibuja lugares que nadie ha definido.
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
  // Con más de 40 lugares las celdas dejan de distinguirse: tramos continuos.
  const separacion = total <= 40 ? 0.22 : 0;
  const hastaPreinscritos = Math.min(total, confirmados + preinscritos);
  const personas = (n: number, uno: string, varios: string) =>
    `${n} ${n === 1 ? uno : varios}`;

  return (
    <div className={cn("w-40 max-w-full space-y-1", className)}>
      <div className="flex items-baseline justify-between gap-2 text-xs whitespace-nowrap tabular-nums">
        <span>
          <span className="text-sm font-medium">{confirmados}</span>
          <span className="text-muted-foreground">
            {cupo === null
              ? confirmados === 1 ? " inscrito" : " inscritos"
              : ` de ${cupo}`}
          </span>
        </span>
        <span className="text-muted-foreground">
          {cupo !== null && confirmados >= cupo
            ? "Lleno"
            : faltan > 0
              ? `${faltan} para abrir`
              : "Ya abre"}
        </span>
      </div>
      <svg
        role="img"
        aria-label={`${personas(confirmados, "inscrito", "inscritos")} y ${personas(preinscritos, "preinscrito", "preinscritos")}${cupo === null ? ", cupo sin definir" : ` de ${cupo} lugares`}. Mínimo para abrir: ${minimo}.`}
        viewBox={`0 0 ${total} 10`}
        preserveAspectRatio="none"
        className="block h-2.5 w-full"
      >
        {Array.from({ length: total }, (_, i) => (
          <rect
            key={i}
            x={i}
            y={0}
            width={1 - separacion}
            height={7}
            className={
              i < confirmados
                ? "fill-cupo-confirmado"
                : i < hastaPreinscritos
                  ? "fill-cupo-preinscrito"
                  : "fill-cupo-libre"
            }
          />
        ))}
        <rect
          x={Math.max(0, Math.min(minimo, total) - 1)}
          y={8.5}
          width={1 - separacion}
          height={1.5}
          className="fill-foreground"
        />
      </svg>
    </div>
  );
}

/** Explica los tonos una vez por pantalla. */
export function LeyendaCupo() {
  return (
    <p className="flex flex-wrap items-center gap-x-4 gap-y-1 text-xs text-muted-foreground">
      <span className="inline-flex items-center gap-1.5"><span aria-hidden="true" className="h-2 w-2.5 bg-cupo-confirmado" />Inscritos</span>
      <span className="inline-flex items-center gap-1.5"><span aria-hidden="true" className="h-2 w-2.5 bg-cupo-preinscrito" />Preinscritos</span>
      <span className="inline-flex items-center gap-1.5"><span aria-hidden="true" className="h-2 w-2.5 bg-cupo-libre" />Por llenar</span>
      <span className="inline-flex items-center gap-1.5"><span aria-hidden="true" className="h-0.5 w-2.5 bg-foreground" />Mínimo para abrir</span>
    </p>
  );
}
