/** SPEI admite 40 caracteres en el concepto y varios bancos rechazan acentos y símbolos. */
const LIMIT = 40;
const clean = (value: string) =>
  value
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .replace(/[^A-Za-z0-9 ]+/g, " ")
    .replace(/\s+/g, " ")
    .trim()
    .toUpperCase();
function shorten(value: string, limit: number) {
  if (value.length <= limit) return value;
  const cut = value.slice(0, limit + 1);
  const space = cut.lastIndexOf(" ");
  return (space > limit / 2 ? cut.slice(0, space) : value.slice(0, limit)).trim();
}
/** Nombre del participante y curso, recortados por palabras para que quepan los dos. */
export function paymentConcept(name: string, course: string) {
  const who = clean(name);
  const what = clean(course);
  if (who.length + what.length < LIMIT) return who + " " + what;
  const person = shorten(who, Math.max(22, LIMIT - 1 - what.length));
  return person + " " + shorten(what, LIMIT - 1 - person.length);
}
/** Referencia numérica de SPEI, de 7 dígitos: el final del folio. */
export const paymentReference = (folio: string) => folio.replace(/\D/g, "").slice(-7);
