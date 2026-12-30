import Image from "next/image";
import { Download, ZoomIn } from "lucide-react";
import { Button } from "@/components/ui/button";
import { periodLabel } from "@/lib/period";
import type { Poster } from "../poster";

export function MonthPoster({ month, poster }: { month: string; poster: Poster }) {
  const label = periodLabel(month);
  return (
    <section className="month-poster" aria-labelledby="month-poster-title">
      <a href={poster.url} target="_blank" rel="noopener noreferrer" className="month-poster-image">
        <Image src={poster.url} width={1280} height={1600} loading="eager"
          sizes="(max-width: 767px) 92vw, (max-width: 1023px) 300px, 540px"
          alt={"Calendario de capacitación de " + label + ", ver en tamaño completo"} />
      </a>
      <div>
        <h2 id="month-poster-title">Programa de {label}</h2>
        <p>Fechas, horarios e inversión de todos los cursos y charlas del mes en una sola imagen.</p>
        <div className="month-poster-actions">
          <Button asChild>
            <a href={poster.url} target="_blank" rel="noopener noreferrer">
              <ZoomIn aria-hidden="true" /> Ver en grande
              <span className="sr-only"> (abre en otra pestaña)</span>
            </a>
          </Button>
          <Button asChild variant="outline">
            <a href={poster.url + "?download=calendario-icic-" + month + ".webp"}>
              <Download aria-hidden="true" /> Descargar
            </a>
          </Button>
        </div>
      </div>
    </section>
  );
}
