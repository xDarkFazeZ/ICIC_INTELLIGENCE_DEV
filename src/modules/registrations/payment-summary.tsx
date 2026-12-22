import { mxn } from "@/modules/editions/pricing";

export function PaymentSummary({ total, paid }: { total: number; paid: number }) {
  const balance = (Math.round(total * 100) - Math.round(paid * 100)) / 100;
  return (
    <div className="space-y-3 rounded-lg bg-background p-4">
      <dl className="grid gap-3 sm:grid-cols-3">
        {[
          ["Total", mxn(total)],
          ["Pagado", mxn(paid)],
          [balance < 0 ? "Saldo a favor" : "Falta por pagar", mxn(Math.abs(balance))],
        ].map(([label, value]) => (
          <div key={label} className="flex flex-wrap items-baseline justify-between gap-1 sm:block">
            <dt className="text-sm text-muted">{label}</dt>
            <dd className="text-lg font-semibold tabular-nums">{value}</dd>
          </div>
        ))}
      </dl>
      {total > 0 && <progress aria-label="Proporción pagada" className="block h-2 w-full accent-[var(--success)]"
        value={Math.min(paid,total)} max={total} />}
      <p className="text-sm font-medium">{!total ? "Sin costo" : balance <= 0 ? "Liquidado" : paid > 0 ? "Pago parcial" : "Pago pendiente"}</p>
    </div>
  );
}
