"use client";
import { useActionState, useState } from "react";
import { Button } from "@/components/ui/button";
import { referenceHint } from "./payment-reference";

const field = "ui-input mt-1 block w-full px-3 py-2 text-sm font-normal";
type Action = (previous: string, data: FormData) => Promise<string>;

export function ReviewPaymentForm({ balance, method, approveAction, rejectAction }: {
  balance: number; method: string; approveAction: Action; rejectAction: Action;
}) {
  const [approveError, approve, approving] = useActionState(approveAction, "");
  const [rejectError, reject, rejecting] = useActionState(rejectAction, "");
  const [amount, setAmount] = useState(balance.toFixed(2));
  const [reference, setReference] = useState("");
  const [reason, setReason] = useState("");
  const fecap = method === "fecap";
  const hint = referenceHint(method);
  const busy = approving || rejecting;
  return (
    <div className="order-form space-y-6">
      <form action={approve} className="space-y-5">
        <h3 className="text-[17px] font-semibold">{fecap ? "Revisar carta FECAP" : "Revisar comprobante"}</h3>
        <p className="text-muted-foreground">{fecap
          ? "Consulta el saldo en la plataforma de ICIC antes de aprobar."
          : "Comprueba el depósito en el banco antes de aprobar."}</p>
        <label className="block">{fecap ? "Importe autorizado (MXN)" : "Importe recibido (MXN)"}
          <input className={field} name="amount" type="number" inputMode="decimal" step="0.01" min="0.01" max={balance}
            required value={amount} onChange={e => setAmount(e.target.value)} />
        </label>
        <label className="block">{hint.label}
          <input className={field} name="reference" maxLength={120} required value={reference} onChange={e => setReference(e.target.value)} />
          <span className="mt-1 block text-[13px] text-muted-foreground">{hint.help}</span>
        </label>
        <p className="text-[13px] text-muted-foreground">Tu nombre se guarda automáticamente como quien aprobó.</p>
        {approveError && <p role="alert" className="text-destructive">{approveError}</p>}
        <Button type="submit" className="w-full" disabled={busy || !reference.trim() || !amount}>
          {approving ? "Guardando…" : "Aprobar pago"}
        </Button>
      </form>
      <details open={rejectError ? true : undefined}>
        <summary className="w-fit cursor-pointer py-2">Rechazar</summary>
        <form action={reject} className="mt-2 space-y-4">
          <label className="block">Motivo, lo verá el cliente
            <textarea className={field} name="reason" rows={3} maxLength={300} required value={reason} onChange={e => setReason(e.target.value)} />
          </label>
          {rejectError && <p role="alert" className="text-destructive">{rejectError}</p>}
          <Button type="submit" variant="outline" disabled={busy || !reason.trim()}>{rejecting ? "Guardando…" : "Rechazar archivo"}</Button>
        </form>
      </details>
    </div>
  );
}
