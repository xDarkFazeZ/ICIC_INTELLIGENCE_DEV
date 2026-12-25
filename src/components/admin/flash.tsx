"use client";

import { useEffect } from "react";
import { toast } from "sonner";

/** Aviso de éxito al volver de guardar. El id evita que se repita. */
export function Flash({ message }: { message: string }) {
  useEffect(() => {
    // Un turno después, para que Toaster ya esté escuchando en la primera carga.
    const timer = setTimeout(() => toast.success(message, { id: message }), 0);
    return () => clearTimeout(timer);
  }, [message]);
  return null;
}
