import type { Person } from "./types";

export type PersonHints = { name: string; email: string; phone: string };

const variants: Record<string, string> = {
  a: "aáàäâ", e: "eéèëê", i: "iíìïî", o: "oóòöô", u: "uúùüû", n: "nñ",
};
const plain = (text: string) =>
  text.normalize("NFD").replace(/\p{M}/gu, "").toLowerCase();

/** Una expresión por palabra: sin importar acentos, mayúsculas ni el orden. */
export function namePatterns(name: string) {
  return (plain(name).match(/[\p{L}\p{N}]+/gu) ?? []).slice(0, 8).map((word) =>
    [...word].map((c) => {
      const set = variants[c];
      return set ? "[" + set + set.toUpperCase() + "]" : c;
    }).join(""),
  );
}

/** Deja en blanco lo que aún es muy corto para buscar. */
export function personHints(input: PersonHints): PersonHints {
  const name = input.name.trim().slice(0, 160);
  const email = input.email.trim().toLowerCase().slice(0, 254);
  const phone = input.phone.replace(/\D/g, "").slice(0, 15);
  return {
    name: plain(name).replace(/[^\p{L}\p{N}]/gu, "").length >= 3 ? name : "",
    email: email.length >= 4 ? email : "",
    phone: phone.length >= 6 ? phone : "",
  };
}

/** Primero quien coincide en más datos. */
export function rankPeople(groups: Person[][], limit = 5) {
  const found = new Map<string, { person: Person; hits: number }>();
  for (const person of groups.flat()) {
    const entry = found.get(person.id);
    if (entry) entry.hits++;
    else found.set(person.id, { person, hits: 1 });
  }
  return [...found.values()]
    .sort((a, b) => b.hits - a.hits)
    .slice(0, limit)
    .map((e) => e.person);
}
