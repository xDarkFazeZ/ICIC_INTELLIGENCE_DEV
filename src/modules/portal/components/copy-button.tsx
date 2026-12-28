"use client";
import { useState } from "react";
import { Button } from "@/components/ui/button";

/** Copia un texto. Una ruta que empieza con "/" se copia como enlace completo. */
export function CopyButton({ value, label }: { value: string; label: string }) {
  const [result, setResult] = useState("");
  async function copy() {
    const text = value.startsWith("/") ? window.location.origin + value : value;
    try {
      await navigator.clipboard.writeText(text);
      setResult("Copiado");
    } catch {
      setResult("No se pudo copiar: " + text);
    }
  }
  return (
    <span className="inline-flex flex-wrap items-center gap-2">
      <Button type="button" variant="outline" size="sm" onClick={copy}>{label}</Button>
      <span role="status" className="text-[13px] wrap-anywhere">{result}</span>
    </span>
  );
}
