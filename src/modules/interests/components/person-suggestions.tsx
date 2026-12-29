"use client";

import { useEffect, useState } from "react";
import { Button } from "@/components/ui/button";
import { personHints } from "../person-search";
import { suggestPeopleAction } from "../server/actions";
import type { Person } from "../types";

/** Personas ya registradas que se parecen a lo que se está escribiendo. */
export function PersonSuggestions({
  name,
  email,
  phone,
  onPick,
}: {
  name: string;
  email: string;
  phone: string;
  onPick: (person: Person) => void;
}) {
  const [people, setPeople] = useState<Person[]>([]);
  const hints = personHints({ name, email, phone });
  const ready = !!(hints.name || hints.email || hints.phone);

  useEffect(() => {
    if (!ready) return;
    let current = true;
    const timer = setTimeout(async () => {
      // Es una ayuda: si falla, la captura sigue y el guardado vuelve a revisar el contacto.
      const found = await suggestPeopleAction({
        name: hints.name,
        email: hints.email,
        phone: hints.phone,
      }).catch(() => []);
      if (current) setPeople(found);
    }, 350);
    return () => {
      current = false;
      clearTimeout(timer);
    };
  }, [ready, hints.name, hints.email, hints.phone]);

  const visible = ready ? people : [];
  return (
    <div className="md:col-span-2">
      <p role="status" className={visible.length ? "text-sm font-medium" : "sr-only"}>
        {visible.length > 0 &&
          (visible.length === 1
            ? "Ya hay una persona registrada con datos parecidos"
            : `Ya hay ${visible.length} personas registradas con datos parecidos`)}
      </p>
      {visible.length > 0 && (
        <>
          <ul className="mt-2 divide-y divide-border border-y border-border">
            {visible.map((p) => (
              <li key={p.id} className="flex flex-wrap items-center justify-between gap-3 py-3">
                <div className="min-w-0 text-sm">
                  <p className="font-medium break-words">{p.full_name}</p>
                  <p className="text-[13px] break-words text-muted-foreground">
                    {[p.phone_e164, p.email].filter(Boolean).join(", ") || "Sin contacto"}
                  </p>
                </div>
                <Button
                  type="button"
                  variant="outline"
                  size="sm"
                  aria-label={"Usar los datos de " + p.full_name}
                  onClick={() => onPick(p)}
                >
                  Usar estos datos
                </Button>
              </li>
            ))}
          </ul>
          <p className="mt-2 text-xs leading-5 text-muted-foreground">
            Si es alguien distinto, sigue con la captura.
          </p>
        </>
      )}
    </div>
  );
}
