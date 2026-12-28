"use client";
import { startTransition, useActionState, useId, useState, type FormEvent } from "react";
import { LoaderCircle } from "lucide-react";
import { Button } from "@/components/ui/button";
import { documentLabel, maxDocumentBytes, type DocumentKind } from "../documents";
import { uploadPortalDocument, type UploadState } from "../server/document-actions";

/** Las fotos del celular suelen pasar de 4 MB: se reducen antes de enviarlas. */
async function reduce(file: File) {
  if (!file.type.startsWith("image/") || file.size < 1024 * 1024) return file;
  try {
    const bitmap = await createImageBitmap(file, { imageOrientation: "from-image" });
    const scale = Math.min(1, 2000 / Math.max(bitmap.width, bitmap.height));
    const canvas = document.createElement("canvas");
    canvas.width = Math.round(bitmap.width * scale);
    canvas.height = Math.round(bitmap.height * scale);
    const context = canvas.getContext("2d")!;
    context.fillStyle = "#fff";
    context.fillRect(0, 0, canvas.width, canvas.height);
    context.drawImage(bitmap, 0, 0, canvas.width, canvas.height);
    bitmap.close();
    const blob = await new Promise<Blob | null>((done) => canvas.toBlob(done, "image/jpeg", 0.85));
    return blob ? new File([blob], file.name, { type: "image/jpeg" }) : file;
  } catch {
    return file;
  }
}

export function DocumentUpload({ token, kind }: { token: string; kind: DocumentKind }) {
  const [state, action, pending] = useActionState<UploadState, FormData>(
    uploadPortalDocument.bind(null, token, kind), {},
  );
  const [problem, setProblem] = useState("");
  const [preparing, setPreparing] = useState(false);
  const id = useId();
  const busy = pending || preparing;
  const error = problem || (busy ? "" : state.error);
  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const selected = new FormData(event.currentTarget).get("file");
    if (!(selected instanceof File) || !selected.size) return setProblem("Selecciona un archivo.");
    setProblem("");
    setPreparing(true);
    const file = await reduce(selected);
    setPreparing(false);
    if (file.size > maxDocumentBytes) return setProblem("El archivo pasa de 4 MB. Sube uno más ligero.");
    const data = new FormData();
    data.set("file", file);
    startTransition(() => action(data));
  }
  return (
    <form method="post" onSubmit={submit} className="space-y-3" aria-busy={busy}>
      <label htmlFor={id} className="block text-sm font-semibold">{documentLabel[kind]}</label>
      <input id={id} name="file" type="file" accept="application/pdf,image/jpeg,image/png" disabled={busy}
        onChange={() => setProblem("")} aria-invalid={!!error} aria-describedby={id + "-help" + (error ? " " + id + "-error" : "")}
        className="document-input" />
      <p id={id + "-help"} className="field-help">PDF, JPG o PNG de hasta 4 MB.</p>
      {error && <p id={id + "-error"} role="alert" className="field-error">{error}</p>}
      <Button type="submit" disabled={busy}>
        {busy && <LoaderCircle aria-hidden="true" className="animate-spin" />}
        {busy ? "Enviando archivo…" : "Enviar archivo"}
      </Button>
    </form>
  );
}
