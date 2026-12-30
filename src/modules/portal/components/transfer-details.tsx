import { paymentConcept, paymentReference } from "../payment-concept";
import type { PaymentAccount } from "../types";
import { CopyButton } from "./copy-button";

export function TransferDetails({ account, name, course, folio, prominent = false }: {
  account: PaymentAccount | null; name: string; course: string; folio: string;
  /** En el seguimiento: datos grandes, con cada botón junto a lo que copia. */
  prominent?: boolean;
}) {
  const concept = paymentConcept(name, course);
  if (!account) return <p>El equipo te compartirá los datos de la cuenta. Conserva el comprobante cuando transfieras.</p>;
  if (prominent) {
    // Los grupos facilitan leer la CLABE; al seleccionarla se copia sin espacios.
    const groups = account.clabe.match(/^(\d{3})(\d{3})(\d{4})(\d{4})(\d{4})$/)?.slice(1) ?? [account.clabe];
    return (
      <dl className="bank-details">
        <div className="bank-copy">
          <dt>CLABE</dt>
          <dd className="bank-clabe">{groups.map((group, i) => <span key={i}>{group}</span>)}</dd>
          <dd><CopyButton value={account.clabe} label="Copiar CLABE" /></dd>
        </div>
        <div><dt>Banco</dt><dd>{account.bank}</dd></div>
        <div><dt>Titular</dt><dd>{account.holder}</dd></div>
        <div className="bank-copy">
          <dt>Concepto</dt>
          <dd>{concept}</dd>
          <dd><CopyButton value={concept} label="Copiar concepto" /></dd>
        </div>
        <div className="bank-copy">
          <dt>Referencia numérica, si tu banco la pide</dt>
          <dd className="tabular-nums">{paymentReference(folio)}</dd>
        </div>
      </dl>
    );
  }
  return (
    <>
      <dl className="registration-receipt">
        <div><dt>Banco</dt><dd>{account.bank}</dd></div>
        <div><dt>Titular</dt><dd>{account.holder}</dd></div>
        <div><dt>CLABE</dt><dd className="tabular-nums">{account.clabe}</dd></div>
        <div><dt>Concepto: participante y curso</dt><dd>{concept}</dd></div>
        <div><dt>Referencia numérica, si tu banco la pide</dt><dd className="tabular-nums">{paymentReference(folio)}</dd></div>
      </dl>
      <div className="flex flex-wrap gap-2">
        <CopyButton value={account.clabe} label="Copiar CLABE" />
        <CopyButton value={concept} label="Copiar concepto" />
      </div>
    </>
  );
}
export function FecapLetter() {
  return (
    <div className="space-y-2">
      <p>Descarga la carta, llénala con los datos de la empresa o persona física y fírmala. Después súbela en PDF o foto.</p>
      <a href="/documentos/carta-fecap.docx" download="Carta FECAP.docx" className="font-semibold underline">Descargar carta FECAP (Word)</a>
    </div>
  );
}
