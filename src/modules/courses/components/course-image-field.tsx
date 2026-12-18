"use client";
import Image from "next/image";
import { useRef, useState, useEffect } from "react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { FormSection } from "@/components/ui/form-section";

async function crop(file: File) {
  if (
    !["image/jpeg", "image/png", "image/webp"].includes(file.type) ||
    file.size > 5 * 1024 * 1024
  )
    throw Error();
  const bitmap = await createImageBitmap(file);
  try {
    const canvas = document.createElement("canvas");
    canvas.width = 800;
    canvas.height = 450;
    const ctx = canvas.getContext("2d");
    if (!ctx) throw Error();
    const scale = Math.max(800 / bitmap.width, 450 / bitmap.height);
    const w = bitmap.width * scale,
      h = bitmap.height * scale;
    ctx.fillStyle = "#fff";
    ctx.fillRect(0, 0, 800, 450);
    ctx.drawImage(bitmap, (800 - w) / 2, (450 - h) / 2, w, h);
    return await new Promise<Blob>((resolve, reject) =>
      canvas.toBlob(
        (blob) =>
          blob?.type === "image/webp" && blob.size <= 700 * 1024
            ? resolve(blob)
            : reject(),
        "image/webp",
        0.96,
      ),
    );
  } finally {
    bitmap.close();
  }
}

export type InitialImage = { src?: string; alt: string };
export function CourseImageField({
  initial,
  fileRef,
  busy,
}: {
  initial?: InitialImage;
  fileRef: { current: Blob | null };
  busy: (v: boolean) => void;
}) {
  const picker = useRef<HTMLInputElement>(null);
  const [preview, setPreview] = useState("");
  const [removed, setRemoved] = useState(false);
  const [alt, setAlt] = useState(initial?.alt ?? "");
  const [error, setError] = useState(false);
  const [loading, setLoading] = useState(false);
  useEffect(
    () => () => {
      if (preview) URL.revokeObjectURL(preview);
    },
    [preview],
  );
  const src = preview || (removed ? undefined : initial?.src);
  const intent = preview
    ? "replace"
    : removed
      ? "remove"
      : initial?.src && alt !== initial.alt
        ? "describe"
        : "keep";
  function reset(remove: boolean) {
    fileRef.current = null;
    setPreview("");
    setRemoved(remove);
    setAlt(initial?.alt ?? "");
    setError(false);
  }
  return (
    <FormSection
      title="Portada del curso"
      description="Se comparte entre todas las ediciones. Usa solo fotografías con permiso para publicación. Cualquier persona con el enlace podrá verlas, incluso si el curso está inactivo."
    >
      <div className="form-field is-wide">
        <input type="hidden" name="image_action" value={intent} />
        {src && (
          <div className="relative aspect-video w-full max-w-sm overflow-hidden rounded-lg">
            <Image
              src={src}
              alt={alt || "Vista previa de la portada"}
              fill
              unoptimized
              className="object-cover"
            />
          </div>
        )}
        <input
          type="file"
          hidden
          aria-label="Archivo de portada"
          ref={picker}
          accept="image/jpeg,image/png,image/webp"
          onChange={async (e) => {
            const selected = e.target.files?.[0];
            e.target.value = "";
            if (!selected) return;
            busy(true);
            setLoading(true);
            setError(false);
            try {
              const blob = await crop(selected);
              fileRef.current = blob;
              setPreview(URL.createObjectURL(blob));
              setRemoved(false);
              setAlt("");
            } catch {
              setError(true);
            } finally {
              busy(false);
              setLoading(false);
            }
          }}
        />
        <div className="flex flex-wrap gap-2">
          <Button
            type="button"
            variant="outline"
            disabled={loading}
            onClick={() => picker.current?.click()}
          >
            {loading
              ? "Procesando…"
              : src
                ? "Reemplazar portada"
                : "Seleccionar portada"}
          </Button>
          {src && (
            <Button
              type="button"
              disabled={loading}
              variant="ghost"
              onClick={() => reset(!!initial?.src)}
            >
              Quitar portada
            </Button>
          )}
          {intent !== "keep" && initial?.src && (
            <Button
              type="button"
              disabled={loading}
              variant="ghost"
              onClick={() => reset(false)}
            >
              Deshacer
            </Button>
          )}
        </div>
        <p className="field-help" role="status">
          {removed
            ? "Al guardar se eliminará la portada y se usará la imagen de categoría."
            : "JPG, PNG o WebP de hasta 5 MB. Recorte central a 800 × 450 px."}
        </p>
        {error && (
          <p role="alert" className="field-error">
            No se pudo leer la fotografía. Revisa el formato y el tamaño.
          </p>
        )}
        {src && (
          <>
            <label htmlFor="course-image-alt">Texto alternativo *</label>
            <Input
              id="course-image-alt"
              name="image_alt"
              required
              maxLength={180}
              value={alt}
              onChange={(e) => setAlt(e.target.value)}
              placeholder="Describe brevemente lo que se ve en la foto"
            />
          </>
        )}
      </div>
    </FormSection>
  );
}
