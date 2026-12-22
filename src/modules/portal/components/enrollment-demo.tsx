"use client";

import { useState } from "react";
import { CheckCircle2, FileText, Upload, RotateCcw } from "lucide-react";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { Input } from "@/components/ui/input";

export function EnrollmentDemo() {
  const [attendance, setAttendance] = useState<
    "por_confirmar" | "confirmada" | "no_asistira"
  >("por_confirmar");
  const [fileName, setFileName] = useState("");
  const [fileError, setFileError] = useState("");
  const attendanceLabel = {
    por_confirmar: "Asistencia por confirmar",
    confirmada: "Asistencia confirmada",
    no_asistira: "No podré asistir",
  }[attendance];
  return (
    <>
      <div className="flex flex-wrap items-center justify-between gap-3 text-sm text-muted-foreground">
        <p>Mi inscripción / DEMO-ICIC-2027-0001</p>
        <Badge>Expediente ficticio</Badge>
      </div>
      <div className="grid items-start gap-7 lg:grid-cols-[1.1fr_1fr]">
        <div className="space-y-6">
          <div>
            <Badge className="bg-[#e7f4ed] text-success">
              Inscripción confirmada
            </Badge>
            <h1 className="mt-4 text-3xl font-semibold tracking-tight sm:text-[40px]">
              AutoCAD básico
            </h1>
            <p className="mt-3 text-sm leading-7 text-muted-foreground">
              11–15 de enero de 2027 · 09:00–13:00 · Presencial
            </p>
            <p className="mt-2 text-sm text-muted-foreground">Participante de ejemplo</p>
          </div>
          <Card>
            <h2 className="text-xl font-semibold">Estado de tu inscripción</h2>
            <ol className="mt-6 space-y-5">
              {[
                "Preinscripción recibida",
                "Comprobante recibido",
                "Pago validado",
                "Inscripción confirmada",
              ].map((step) => (
                <li
                  key={step}
                  className="flex items-center gap-3 text-sm font-medium text-success"
                >
                  <CheckCircle2
                    className="size-4 shrink-0"
                    aria-hidden="true"
                  />
                  {step}
                </li>
              ))}
            </ol>
            <dl className="mt-6 space-y-3 border-t border-border pt-5 text-sm">
              <div className="flex justify-between gap-3">
                <dt className="text-muted-foreground">Pago</dt>
                <dd className="font-medium text-success">Validado · ejemplo</dd>
              </div>
              <div className="flex flex-wrap justify-between gap-3">
                <dt className="text-muted-foreground">Respuesta previa</dt>
                <dd>
                  <Badge
                    className={
                      attendance === "por_confirmar"
                        ? "bg-amber-50 text-amber-800"
                        : attendance === "confirmada"
                          ? "bg-[#e7f4ed] text-success"
                          : ""
                    }
                  >
                    {attendanceLabel}
                  </Badge>
                </dd>
              </div>
            </dl>
            <p className="mt-5 text-xs leading-6 text-muted-foreground">
              La respuesta previa es independiente de la asistencia real por
              sesión. Indicar que no asistirás no cancela automáticamente la
              inscripción ni genera una devolución.
            </p>
          </Card>
        </div>
        <Card className="space-y-5">
          <div>
            <h2 className="text-2xl font-semibold">¿Podrás asistir?</h2>
            <p className="mt-3 text-sm leading-7 text-muted-foreground">
              Prueba la respuesta previa del participante. Los cambios solo se
              muestran en esta pantalla.
            </p>
          </div>
          <div className="flex flex-col gap-3">
            <Button
              type="button"
              aria-pressed={attendance === "confirmada"}
              onClick={() => setAttendance("confirmada")}
            >
              Sí, confirmo mi asistencia
            </Button>
            <Button
              type="button"
              variant="outline"
              aria-pressed={attendance === "no_asistira"}
              onClick={() => setAttendance("no_asistira")}
            >
              No podré asistir
            </Button>
          </div>
          <p role="status" className="text-sm text-info">
            Respuesta de demostración:{" "}
            {attendanceLabel.toLocaleLowerCase("es-MX")}.
          </p>
          <div className="space-y-4 border-t border-border pt-5">
            <h3 className="flex items-center gap-2 font-semibold">
              <FileText className="size-4 text-info" aria-hidden="true" />
              Documentación de pago
            </h3>
            <Badge className="bg-[#e7f4ed] text-success">
              Comprobante de ejemplo recibido
            </Badge>
            <p className="text-xs leading-6 text-muted-foreground">
              En el sistema definitivo, la evidencia se resguardará de forma
              privada en Drive. Aquí no se cargan archivos a ningún servicio.
            </p>
            <label
              htmlFor="demo-file"
              className="flex items-center gap-2 text-sm font-medium"
            >
              <Upload className="size-4 text-muted-foreground" aria-hidden="true" />
              Seleccionar archivo de prueba
            </label>
            <Input
              id="demo-file"
              type="file"
              accept="application/pdf,image/jpeg,image/png"
              aria-invalid={!!fileError}
              aria-describedby={
                fileError ? "demo-file-error" : "demo-file-help"
              }
              onChange={(event) => {
                const file = event.target.files?.[0];
                setFileName("");
                setFileError("");
                if (!file) return;
                if (
                  !["application/pdf", "image/jpeg", "image/png"].includes(
                    file.type,
                  ) ||
                  file.size > 5 * 1024 * 1024 ||
                  file.size === 0
                ) {
                  setFileError(
                    "Selecciona un PDF, JPG o PNG válido de hasta 5 MB.",
                  );
                  event.target.value = "";
                  return;
                }
                setFileName(file.name);
              }}
            />
            <p id="demo-file-help" className="text-xs leading-6 text-muted-foreground">
              PDF, JPG o PNG · Máximo 5 MB. Solo se muestra el nombre; el
              archivo no se envía ni se almacena.
            </p>
            {fileError && (
              <p
                id="demo-file-error"
                role="alert"
                className="text-xs text-primary"
              >
                {fileError}
              </p>
            )}
            {fileName && (
              <p role="status" className="break-all text-sm text-info">
                Archivo seleccionado, sin cargar: {fileName}
              </p>
            )}
          </div>
          <Button
            type="button"
            variant="ghost"
            size="sm"
            onClick={() => {
              setAttendance("por_confirmar");
              setFileName("");
              setFileError("");
              const input = document.getElementById(
                "demo-file",
              ) as HTMLInputElement | null;
              if (input) input.value = "";
            }}
          >
            <RotateCcw aria-hidden="true" />
            Reiniciar ejemplo
          </Button>
        </Card>
      </div>
    </>
  );
}
