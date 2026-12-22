"use client";
import { Checkbox } from "@/components/ui/checkbox";
import { useActionState, useEffect, useRef, useState } from "react";
import Link from "next/link";
import { LoaderCircle, Trash2 } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import type { EditionDeletionState } from "../deletion";

export function EditionDeleteForm({
  action,
  editionId,
}: {
  action: (
    previous: EditionDeletionState,
    form: FormData,
  ) => Promise<EditionDeletionState>;
  editionId: string;
}) {
  const [state, formAction, pending] = useActionState(action, {});
  const [confirmation, setConfirmation] = useState("");
  const [acknowledged, setAcknowledged] = useState(false);
  const error = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (state.message) error.current?.focus();
  }, [state]);

  return (
    <form
      action={formAction}
      aria-label="Confirmar eliminación de edición"
      aria-busy={pending}
      className="space-y-5"
    >
      {state.message && (
        <div
          role="alert"
          ref={error}
          tabIndex={-1}
          className="notice notice-error"
        >
          {state.message}{" "}
          <Button
            type="button"
            variant="link"
            className="underline"
            onClick={() => window.location.reload()}
          >
            Volver a revisar
          </Button>
        </div>
      )}
      <fieldset disabled={pending} className="min-w-0 space-y-4">
        <legend className="sr-only">Confirmación de eliminación</legend>
        <div className="space-y-2">
          <label
            className="block text-sm font-medium"
            htmlFor="edition-delete-confirmation"
          >
            Escribe ELIMINAR para continuar
          </label>
          <Input
            id="edition-delete-confirmation"
            name="confirmation"
            value={confirmation}
            onChange={(event) => setConfirmation(event.target.value)}
            required
            pattern="ELIMINAR"
            maxLength={8}
            autoComplete="off"
            spellCheck={false}
            aria-describedby="edition-delete-consequence"
          />
        </div>
        <label className="flex min-h-11 items-start gap-3 text-sm leading-6">
          <Checkbox
            className="mt-1 size-4 shrink-0 accent-danger"
            name="acknowledged"
            required
            checked={acknowledged}
            onCheckedChange={(checked) => setAcknowledged(checked === true)}
          />
          Entiendo que se eliminarán definitivamente la edición y sus sesiones y
          tarifas; no podré recuperarlas desde el sistema.
        </label>
      </fieldset>
      <p
        id="edition-delete-consequence"
        className="text-xs leading-5 text-muted-foreground"
      >
        El servidor volverá a comprobar la edición, su versión y sus relaciones.
        No se eliminarán solicitudes, personas, órdenes ni otros registros
        vinculados. Se conservará una constancia técnica del borrado.
      </p>
      <div className="form-actions">
        <Button
          variant="destructive"
          type="submit"
          disabled={pending || confirmation !== "ELIMINAR" || !acknowledged}
        >
          {pending ? (
            <LoaderCircle aria-hidden="true" className="animate-spin" />
          ) : (
            <Trash2 aria-hidden="true" />
          )}
          {pending ? "Eliminando…" : "Eliminar edición definitivamente"}
        </Button>
        <Button asChild variant="outline">
          <Link href={"/admin/ediciones/" + editionId}>Cancelar y volver</Link>
        </Button>
      </div>
    </form>
  );
}
