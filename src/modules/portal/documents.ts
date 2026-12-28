export const documentKinds = ["comprobante", "carta_fecap", "constancia"] as const;
export type DocumentKind = (typeof documentKinds)[number];
export const documentLabel: Record<DocumentKind, string> = {
  comprobante: "Comprobante de pago",
  carta_fecap: "Carta FECAP firmada",
  constancia: "Constancia de Situación Fiscal",
};
// Vercel limita cada petición a 4.5 MB.
export const maxDocumentBytes = 4 * 1024 * 1024;
