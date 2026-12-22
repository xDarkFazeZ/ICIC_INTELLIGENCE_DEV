"use client";
import { Checkbox } from "@/components/ui/checkbox";
import { useActionState, useEffect, useRef, useState } from "react";
import Link from "next/link";
import { Trash2, LoaderCircle } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import type { CourseDeletionState } from "../deletion";

export function CourseDeleteForm({
  action,
  courseId,
}: {
  action: (
    previous: CourseDeletionState,
    form: FormData,
  ) => Promise<CourseDeletionState>;
  courseId: string;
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
      aria-label="Confirmar borrado definitivo"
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
        <legend className="sr-only">Confirmación de borrado</legend>
        <div className="space-y-2">
          <label
            className="block text-sm font-medium"
            htmlFor="delete-confirmation"
          >
            Escribe ELIMINAR para continuar
          </label>
          <Input
            id="delete-confirmation"
            name="confirmation"
            value={confirmation}
            onChange={(e) => setConfirmation(e.target.value)}
            required
            pattern="ELIMINAR"
            maxLength={8}
            autoComplete="off"
            spellCheck={false}
            aria-describedby="delete-consequence"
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
          Entiendo que se eliminará definitivamente el curso mostrado y que no
          podré recuperarlo desde el sistema.
        </label>
      </fieldset>
      <p id="delete-consequence" className="text-xs leading-5 text-muted-foreground">
        Al confirmar, el servidor vuelve a comprobar el curso y sus relaciones.
        No se eliminarán personas, ediciones ni otros registros vinculados. Se
        conserva una constancia técnica del borrado.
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
          {pending ? "Eliminando…" : "Eliminar definitivamente"}
        </Button>
        <Button asChild variant="outline">
          <Link href={"/admin/cursos/" + courseId + "/editar"}>
            Cancelar y volver
          </Link>
        </Button>
      </div>
    </form>
  );
}
