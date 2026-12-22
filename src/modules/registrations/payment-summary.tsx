import { mxn } from "@/modules/editions/pricing";

export function PaymentSummary({ total, paid }: { total: number; paid: number }) {
  const balance = (Math.round(total * 100) - Math.round(paid * 100)) / 100;
  return (
    <div className="max-w-sm space-y-2">
      <dl className="space-y-1">
        {[
          ["Total de la orden", mxn(total)],
          ["Pagado", mxn(paid)],
          [balance < 0 ? "Saldo a favor" : "Falta por pagar", mxn(Math.abs(balance))],
        ].map(([label, value], i) => (
          <div key={label} className={"flex items-baseline justify-between gap-4" + (i === 2 ? " font-semibold" : "")}>
            <dt className={i === 2 ? "" : "text-muted-foreground"}>{label}</dt>
            <dd className="tabular-nums">{value}</dd>
          </div>
        ))}
      </dl>
      {total > 0 && (
        <div role="progressbar" aria-label="Proporción pagada" aria-valuemin={0} aria-valuemax={total}
          aria-valuenow={Math.min(paid, total)} aria-valuetext={mxn(paid) + " de " + mxn(total)}
          className="h-1.5 bg-cupo-libre">
          <div className="h-full bg-cupo-confirmado" style={{ width: Math.min(100, (paid / total) * 100) + "%" }} />
        </div>
      )}
      <p className="text-[13px] text-muted-foreground">{!total ? "Sin costo" : balance <= 0 ? "Liquidado" : paid > 0 ? "Pago parcial" : "Pago pendiente"}</p>
    </div>
  );
}
