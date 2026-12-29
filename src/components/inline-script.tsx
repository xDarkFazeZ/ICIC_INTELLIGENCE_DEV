"use client";

/**
 * Script que corre antes de pintar, solo con el HTML del servidor. En el navegador
 * se marca como texto para que React no avise que no lo va a ejecutar.
 */
export function InlineScript({ html }: { html: string }) {
  return (
    <script
      type={typeof window === "undefined" ? "text/javascript" : "text/plain"}
      suppressHydrationWarning
      dangerouslySetInnerHTML={{ __html: html }}
    />
  );
}
