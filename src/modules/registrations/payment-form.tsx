"use client";

import { useActionState, useState } from "react";
import { Button } from "@/components/ui/button";
import { referenceHint } from "./payment-reference";
import { mxn } from "@/modules/editions/pricing";

const field = "ui-input mt-1 block w-full px-3 py-2 text-sm font-normal";

export function PaymentForm({ balance, requestedMethod = "", recordAction }: {
  balance: number;
  requestedMethod?: string;
  recordAction: (previous: string, data: FormData) => Promise<string>;
}) {
  const [error, action, pending] = useActionState(recordAction, "");
  const [amount, setAmount] = useState("");
  const [method, setMethod] = useState(requestedMethod);
  const [reference, setReference] = useState("");
  const hint = referenceHint(method);
  const cents = Math.round(balance * 100);
  const received = Math.round(Number(amount) * 100);
  const valid = /^\d+(\.\d{1,2})?$/.test(amount) && received > 0 && received <= cents;
  const final = valid && received === cents;
  return (
      <form action={action} className="order-form space-y-5">
        <h3 className="text-[17px] font-semibold">Registrar pago</h3>
        <div className="grid gap-5 *:block">
          <label>Importe recibido (MXN)
            <input className={field} name="amount" type="number" inputMode="decimal" step="0.01"
              min="0.01" max={balance} required value={amount} onChange={e => setAmount(e.target.value)} />
            <button type="button" className="text-link mt-2 cursor-pointer"
              onClick={() => setAmount(balance.toFixed(2))}>Usar saldo completo</button>
          </label>
          <label>Método de pago
            <select className={field} name="method" required value={method} onChange={e => setMethod(e.target.value)}>
              <option value="">Selecciona el método</option>
              <option value="transferencia">Transferencia</option>
              <option value="efectivo">Efectivo</option>
              <option value="fecap">FECAP</option>
            </select>
          </label>
          <label>{hint.label}
            <input className={field} name="reference" maxLength={120} required value={reference}
              onChange={e => setReference(e.target.value)} />
            <span className="mt-1 block text-[13px] text-muted-foreground">{hint.help}</span>
          </label>
        </div>
        <p aria-live="polite" className="text-muted-foreground">
          {final ? "Saldo restante $0.00. Al validar se inscribirán los preinscritos de esta orden en su grupo."
            : valid ? "Saldo restante " + mxn((cents - received) / 100) + ". La preinscripción se mantiene hasta liquidar."
            : amount ? "Ingresa un importe entre $0.01 y " + mxn(balance) + " con un máximo de dos decimales."
            : "Puede ser un abono o el saldo completo. Usa una referencia distinta para cada pago."}
        </p>
        {error && <p role="alert" className="text-destructive">{error}</p>}
        <Button type="submit" className="w-full" disabled={pending || !valid || !reference.trim() || !method}>
          {pending ? "Guardando…" : final ? "Validar pago e inscribir" : "Validar abono"}
        </Button>
      </form>
  );
}
