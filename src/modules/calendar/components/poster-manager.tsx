"use client";

import Image from "next/image";
import { useRef, useState, useTransition } from "react";
import { ImageUp, LoaderCircle } from "lucide-react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { periodLabel } from "@/lib/period";
import { reduceImage } from "@/lib/reduce-image";
import type { Poster } from "../poster";
import { removePoster, uploadPoster, type PosterState } from "../server/poster-actions";

export function PosterManager({ month, poster }: { month: string; poster?: Poster | null }) {
  const picker = useRef<HTMLInputElement>(null);
  const [pending, startTransition] = useTransition();
  const [error, setError] = useState("");
  const [confirming, setConfirming] = useState(false);
  const label = periodLabel(month);

  function run(task: () => Promise<PosterState>, success: string) {
    setError("");
    startTransition(async () => {
      const result = await task().catch((): PosterState => ({
        error: "No se pudo conectar. Recarga la página antes de reintentar.",
      }));
      if (result.error) return setError(result.error);
      setConfirming(false);
      toast.success(success);
    });
  }
  function upload(selected: File) {
    run(async () => {
      const file = await reduceImage(selected);
      if (file.size > 4 * 1024 * 1024) return { error: "La imagen pasa de 4 MB. Sube una más ligera." };
      const data = new FormData();
      data.set("file", file);
      return uploadPoster(month, data);
    }, "Imagen de " + label + " publicada");
  }

  return (
    <section className="poster-manager" aria-labelledby="poster-title" aria-busy={pending}>
      {poster && (
        <a href={poster.url} target="_blank" rel="noopener noreferrer">
          <Image src={poster.url} width={128} height={160} alt={"Ver la imagen de " + label + " en otra pestaña"} />
        </a>
      )}
      <div className="poster-manager-text">
        <h2 id="poster-title">Imagen de {label} para el portal</h2>
        <p>
          {poster ? "Los clientes la ven en el calendario de ese mes."
            : poster === null ? "Falta subirla. JPG, PNG o WebP."
              : "No se pudo consultar si ya hay una imagen. Recarga la página."}
        </p>
        {error && <p role="alert" className="field-error">{error}</p>}
      </div>
      <input ref={picker} type="file" hidden accept="image/jpeg,image/png,image/webp"
        aria-label={"Imagen del calendario de " + label}
        onChange={(event) => {
          const file = event.target.files?.[0];
          event.target.value = "";
          if (file) upload(file);
        }} />
      <div className="poster-manager-actions">
        {confirming ? (
          <>
            <Button type="button" variant="ghost" disabled={pending} onClick={() => setConfirming(false)}>Conservar</Button>
            <Button type="button" variant="outline" className="is-danger" disabled={pending}
              onClick={() => run(() => removePoster(month), "Imagen de " + label + " quitada")}>
              {pending ? "Quitando…" : "Sí, quitar del portal"}
            </Button>
          </>
        ) : (
          <>
            {poster && (
              <Button type="button" variant="ghost" className="is-danger" disabled={pending}
                onClick={() => setConfirming(true)}>Quitar</Button>
            )}
            <Button type="button" variant="outline" disabled={pending} onClick={() => picker.current?.click()}>
              {pending ? <LoaderCircle aria-hidden="true" className="animate-spin" /> : <ImageUp aria-hidden="true" />}
              {pending ? "Subiendo…" : poster ? "Reemplazar imagen" : "Subir imagen"}
            </Button>
          </>
        )}
      </div>
    </section>
  );
}
