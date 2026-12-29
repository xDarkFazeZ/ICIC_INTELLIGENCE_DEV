"use client";

import { RadioGroup, RadioGroupItem } from "@/components/ui/radio-group";
import { periodLabel } from "@/lib/period";
import type { EditionChoice } from "../edition-choice";

/** Grupos programados del curso. Elegir uno define mes, fechas y horario. */
export function EditionChoiceField({
  editions,
  value,
  onChange,
}: {
  editions: EditionChoice[];
  value: string;
  onChange: (id: string) => void;
}) {
  const selected = editions.find((e) => e.id === value);
  return (
    <div className="space-y-3">
      <p id="edition-choice" className="text-sm font-medium">Fechas del curso</p>
      <RadioGroup
        aria-labelledby="edition-choice"
        value={value}
        onValueChange={onChange}
      >
        {editions.map((e) => (
          <label key={e.id} className="flex min-h-11 items-start gap-3 text-sm leading-6">
            <RadioGroupItem className="mt-1" value={e.id} />
            <span className="min-w-0">
              <span className="block font-medium">{e.dates || "Fechas por confirmar"}</span>
              <span className="block text-[13px] text-muted-foreground">
                {e.schedule || "Horario por confirmar"}
              </span>
              <span className="block text-[13px] text-muted-foreground">
                {e.label ?? periodLabel(e.month)}
              </span>
            </span>
          </label>
        ))}
        <label className="flex min-h-11 items-center gap-3 text-sm">
          <RadioGroupItem value="" />
          Prefiere otra fecha o todavía no sabe
        </label>
      </RadioGroup>
      {selected && (
        <>
          <input type="hidden" name="edition_id" value={selected.id} />
          <input type="hidden" name="period_month" value={selected.month} />
          <input type="hidden" name="preferred_schedule" value={selected.schedule} />
        </>
      )}
    </div>
  );
}
