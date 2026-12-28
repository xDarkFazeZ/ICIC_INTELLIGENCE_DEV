/** Qué escribir como referencia según el método. Quien aprueba se guarda aparte y solo. */
export function referenceHint(method: string) {
  if (method === "transferencia")
    return { label: "Clave de rastreo o referencia bancaria", help: "Aparece en el comprobante y en el estado de cuenta." };
  if (method === "efectivo")
    return { label: "Número de recibo", help: "El del recibo que entregas al cliente." };
  if (method === "fecap")
    return { label: "Folio de la autorización FECAP", help: "El que da la plataforma. Si no da uno, escribe la fecha en que consultaste el saldo." };
  return { label: "Referencia o recibo", help: "Elige el método para saber qué escribir." };
}
