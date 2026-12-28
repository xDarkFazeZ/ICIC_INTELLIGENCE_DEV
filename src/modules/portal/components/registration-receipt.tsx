import type { RefObject } from "react";
import Link from "next/link";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader } from "@/components/ui/card";
import { mxn } from "@/modules/editions/pricing";
import type { RegistrationState } from "../types";
import { CopyButton } from "./copy-button";
import { FecapLetter, TransferDetails } from "./transfer-details";

export function RegistrationReceipt({ anchorId, heading, course, title, receipt }: {
  anchorId: string;
  heading: RefObject<HTMLHeadingElement | null>;
  course: string;
  title: string;
  receipt: NonNullable<RegistrationState["receipt"]>;
}) {
  const { folio, name, trackingPath, total, method, invoice, account } = receipt;
  return (
    <Card id={anchorId} tabIndex={-1} className="portal-interest-card">
      <CardHeader>
        <h2 ref={heading} tabIndex={-1} className="text-xl font-semibold outline-none">
          {total > 0 ? "Recibimos tu inscripción" : "Tu inscripción está registrada"}
        </h2>
        <p className="text-sm leading-6 text-muted-foreground">
          {total > 0
            ? "Tu lugar aún no está confirmado. Se confirma cuando validamos tu pago."
            : "No necesitas pagar nada. Te avisamos si cambia algo del grupo."}
        </p>
      </CardHeader>
      <CardContent className="space-y-5">
        <dl className="registration-receipt">
          <div><dt>Folio</dt><dd className="registration-folio">{folio}</dd></div>
          <div><dt>Curso</dt><dd>{title}</dd></div>
          <div><dt>Total</dt><dd>{total > 0 ? mxn(total) + " MXN" + (invoice ? ", con factura" : "") : "Sin costo"}</dd></div>
        </dl>
        <div className="space-y-3 text-sm leading-6">
          <p>Guarda este enlace. {total > 0 ? "Con él puedes volver para pagar, subir archivos y ver tu avance." : "Con él puedes consultar tu inscripción."} No lo compartas.</p>
          <div className="flex flex-wrap items-center gap-2">
            <Button asChild><Link href={trackingPath} prefetch={false}>{total > 0 && method !== "efectivo" ? "Subir mis archivos" : "Ver mi seguimiento"}</Link></Button>
            <CopyButton value={trackingPath} label="Copiar enlace" />
          </div>
        </div>
        {method && (
          <section className="space-y-3 text-sm leading-6">
            <h3 className="font-semibold">Cómo pagar</h3>
            {method === "transferencia" && (
              <>
                <TransferDetails account={account} name={name} course={course} folio={folio} />
                <p>Transfiere ahora o después. Luego sube tu comprobante en el seguimiento.</p>
              </>
            )}
            {method === "efectivo" && (
              <p>Paga en las oficinas de ICIC–CMIC Aguascalientes y menciona tu folio.</p>
            )}
            {method === "fecap" && (
              <>
                <FecapLetter />
                <p>Revisamos el saldo al recibir la carta. Si no cubre el curso, podrás pagar de otra forma.</p>
              </>
            )}
            {invoice && <p>Para la factura, sube también tu Constancia de Situación Fiscal en el seguimiento.</p>}
            <p className="text-muted-foreground">Si no se registra el pago antes de que inicie el curso, la inscripción se retira.</p>
          </section>
        )}
        <Button asChild variant="outline"><Link href="/cursos">Volver al catálogo</Link></Button>
      </CardContent>
    </Card>
  );
}
