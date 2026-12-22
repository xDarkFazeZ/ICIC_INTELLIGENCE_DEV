"use client";

import { useId, useState, type ComponentProps } from "react";
import { Popover } from "radix-ui";
import { CalendarDays, ChevronLeft, ChevronRight, Clock3 } from "lucide-react";
import { format, parseISO, isValid } from "date-fns";
import { es } from "date-fns/locale";
import { Calendar } from "./calendar";
import { Select } from "./select";
import { Button } from "./button";
import { cn } from "@/lib/utils";

type Props = ComponentProps<"input"> & { availableMonths?: string[]; onValueChange?: (value: string) => void };
const months = Array.from({length: 12}, (_, i) => es.localize.month(i as Parameters<typeof es.localize.month>[0]));
const pad = (n: number) => String(n).padStart(2, "0");

export function DatePicker(props: Props) {
  return <DateControl key={String(props.defaultValue ?? "")} {...props} />;
}

function DateControl({ availableMonths, type, name, value, defaultValue, onValueChange, id, min, max, required, disabled, className, ...props }: Props) {
  const panelId = useId();
  const [local, setLocal] = useState(String(defaultValue ?? ""));
  const [open, setOpen] = useState(false);
  const [cursor, setCursor] = useState<Date>();
  const [draft, setDraft] = useState("");
  const current = String(value ?? local);
  const monthOnly = type === "month";
  const timeOnly = type === "time";
  const withTime = type === "datetime-local" || timeOnly;
  const lower = typeof min === "string" && /^\d{4}-\d{2}/.test(min) ? min : "2000-01-01";
  const upper = typeof max === "string" ? max : "2099-12-31";
  const first = Number(lower.slice(0,4));
  const last = Number(upper.slice(0,4));
  const date = parseISO(current);
  const selected = isValid(date) ? date : undefined;
  const view = cursor ?? selected ?? new Date(first,0,1);
  const year = view.getFullYear();
  const day = draft.slice(0,10);
  const time = timeOnly ? draft : draft.slice(11,16);
  const caption = timeOnly ? current : selected
    ? format(selected, monthOnly ? "MMM yyyy" : withTime ? "dd MMM yyyy · HH:mm" : "dd MMM yyyy", { locale: es })
    : "";
  const prompt = props.placeholder || (timeOnly ? "Elegir hora" : monthOnly ? "Elegir mes" : "Elegir fecha");

  function commit(next: string) {
    setLocal(next);
    onValueChange?.(next);
    setOpen(false);
  }

  function changeTime(next: string) {
    setDraft(timeOnly ? next : day + "T" + next);
  }

  return (
    <>
      {name && <input type="hidden" name={name} value={current} disabled={disabled} />}
      <Popover.Root open={open} onOpenChange={next => {
        if (next) {
          const today = format(new Date(), "yyyy-MM-dd");
          const start = selected ? current : availableMonths?.[0] ?? (today < lower ? lower : today > upper ? upper : today);
          setCursor(parseISO(start));
          setDraft(current || (timeOnly ? "09:00" : start.slice(0,10) + "T09:00"));
        }
        setOpen(next);
      }}>
        <Popover.Trigger asChild>
          <button type="button" role="combobox" aria-controls={panelId} aria-expanded={open} aria-haspopup="dialog" id={id} disabled={disabled} data-picker={type}
            aria-label={props["aria-label"]} aria-labelledby={props["aria-labelledby"]}
            aria-describedby={props["aria-describedby"]} aria-invalid={props["aria-invalid"]}
            aria-required={required} className={cn("ui-input picker-trigger", className)}>
            <span className={cn("truncate", !current && "text-muted-foreground")}>{caption || prompt}</span>
            {timeOnly ? <Clock3 size={16} /> : <CalendarDays size={16} />}
          </button>
        </Popover.Trigger>
        <Popover.Portal>
          <Popover.Content id={panelId} className="picker-panel date-panel" sideOffset={5} collisionPadding={8} aria-label={prompt}>
            {!timeOnly && (
              <div className="flex items-center gap-2">
                <Button type="button" variant="ghost" size="icon-sm" aria-label="Año anterior"
                  disabled={year <= first} onClick={() => setCursor(new Date(year-1, view.getMonth(), 1))}><ChevronLeft /></Button>
                <Select aria-label="Año" value={String(year)} onValueChange={y => setCursor(new Date(Number(y), view.getMonth(), 1))}>
                  {Array.from({length: last-first+1}, (_, i) => <option key={i} value={first+i}>{first+i}</option>)}
                </Select>
                <Button type="button" variant="ghost" size="icon-sm" aria-label="Año siguiente"
                  disabled={year >= last} onClick={() => setCursor(new Date(year+1, view.getMonth(), 1))}><ChevronRight /></Button>
              </div>
            )}
            {monthOnly ? (
              <div className="grid grid-cols-3 gap-1">
                {months.map((month,i) => {
                  const key = year + "-" + pad(i+1);
                  return <Button type="button" key={key} variant={current === key ? "default" : "ghost"}
                    aria-pressed={current === key} aria-label={month} disabled={key < lower.slice(0,7) || key > upper.slice(0,7) || (!!availableMonths && !availableMonths.includes(key))}
                    onClick={() => commit(key)}>{month.slice(0,3)}</Button>;
                })}
              </div>
            ) : !timeOnly && (
              <Calendar labels={{ labelNext: () => "Mes siguiente", labelPrevious: () => "Mes anterior", labelNav: () => "Navegación mensual" }} mode="single" locale={es} weekStartsOn={1} month={view} onMonthChange={setCursor}
                startMonth={parseISO(lower)} endMonth={parseISO(upper)}
                disabled={[{before: parseISO(lower)}, {after: parseISO(upper)}]}
                selected={withTime ? parseISO(day) : selected}
                onSelect={d => {
                  if (!d) return;
                  const next = format(d, "yyyy-MM-dd");
                  if (withTime) setDraft(next + "T" + time);
                  else commit(next);
                }}
                className="w-full bg-surface p-0" />
            )}
            {withTime && (
              <div className="flex items-center gap-2">
                <Clock3 className="shrink-0" size={16}/>
                <Select aria-label="Hora" value={time.slice(0,2)} onValueChange={h => changeTime(h + time.slice(2))}>
                  {Array.from({length:24},(_,i) => <option key={i} value={pad(i)}>{pad(i)}</option>)}
                </Select>
                <span>:</span>
                <Select aria-label="Minutos" value={time.slice(3)} onValueChange={m => changeTime(time.slice(0,3) + m)}>
                  {Array.from({length:60},(_,i) => <option key={i} value={pad(i)}>{pad(i)}</option>)}
                </Select>
              </div>
            )}
            <div className="flex items-center justify-end gap-2">
              {!required && current && <Button type="button" variant="ghost" size="sm" onClick={() => commit("")}>Limpiar</Button>}
              {withTime && <Button type="button" size="sm" onClick={() => commit(draft)}>Aplicar</Button>}
              {!withTime && <Popover.Close asChild><Button type="button" variant="outline" size="sm">Cerrar</Button></Popover.Close>}
            </div>
          </Popover.Content>
        </Popover.Portal>
      </Popover.Root>
    </>
  );
}
