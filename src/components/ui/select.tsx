"use client";

import { Children, isValidElement, useState, type ComponentProps } from "react";
import { Popover, Select as Primitive } from "radix-ui";
import { Check, ChevronDown, ChevronUp, Search } from "lucide-react";
import { cn } from "@/lib/utils";

type Props = Pick<ComponentProps<"button">,
  "id" | "name" | "disabled" | "children" | "className" | "aria-label" |
  "aria-labelledby" | "aria-invalid" | "aria-describedby"
> & {
  value?: string;
  defaultValue?: string;
  required?: boolean;
  onValueChange?: (value: string) => void;
};

// Keep the existing option markup, including options rendered by server components.
export function Select({ children, value, defaultValue, ...props }: Props) {
  const items = Children.toArray(children).flatMap(child => {
    if (!isValidElement<ComponentProps<"option">>(child)) return [];
    const label = Children.toArray(child.props.children).join("");
    return [{ label, value: String(child.props.value ?? label), disabled: child.props.disabled }];
  });
  const initial = defaultValue ?? items[0]?.value ?? "";
  return <SelectControl key={initial} {...props} value={value} defaultValue={initial} items={items} />;
}

function SelectControl({ items, value, defaultValue, name, onValueChange, required, disabled, className, ...props }: Props & {
  items: { value: string; label: string; disabled?: boolean }[];
}) {
  const [local, setLocal] = useState(defaultValue ?? "");
  const [open, setOpen] = useState(false);
  const [query, setQuery] = useState("");
  const selected = items.find(item => item.value === (value ?? local)) ?? items[0];
  const current = selected?.value ?? "";
  if (items.length >= 7 || /course|curso|edition_id/.test([name, props.id].join(" "))) {
    const words = normalize(query).split(/\s+/);
    const results = items.filter(item => words.every(word => normalize(item.label).includes(word)));
    const choose = (next: string) => {
      setLocal(next);
      setOpen(false);
      onValueChange?.(next);
    };
    return (
      <>
        {name && <input type="hidden" name={name} value={current} disabled={disabled} />}
        <Popover.Root open={open} onOpenChange={next => {
          setOpen(next);
          setQuery("");
        }}>
          <Popover.Trigger asChild>
            <button type="button" {...props} disabled={disabled} data-slot="select-trigger"
              className={cn("ui-input picker-trigger", className)}>
              <span className="truncate">{selected?.label ?? "Seleccionar"}</span>
              <ChevronDown size={16} />
            </button>
          </Popover.Trigger>
          <Popover.Portal>
            <Popover.Content sideOffset={5} collisionPadding={10} aria-label="Buscar opción"
              className="picker-panel search-options"
              onKeyDown={event => {
                if (!["ArrowDown", "ArrowUp", "Enter"].includes(event.key)) return;
                const buttons = Array.from(event.currentTarget.querySelectorAll<HTMLButtonElement>("button:enabled"));
                const i = buttons.findIndex(button => button === event.target);
                if (event.key === "Enter" && i >= 0) return;
                event.preventDefault();
                if (event.key === "Enter") buttons[0]?.click();
                else if (event.key === "ArrowDown") buttons[i+1]?.focus();
                else if (i > 0) buttons[i-1].focus();
                else event.currentTarget.querySelector("input")?.focus();
              }}>
              <label className="flex items-center gap-2 border-b border-border px-3 text-muted-foreground">
                <Search size={16} />
                <input type="search" aria-label="Buscar opción" placeholder="Buscar…" value={query}
                  className="h-11 w-full min-w-0 text-base text-foreground outline-none sm:text-sm"
                  onChange={event => setQuery(event.target.value)} />
              </label>
              <div className="min-h-0 overflow-y-auto p-1">
                {results.map(item => (
                  <button type="button" key={item.value} disabled={item.disabled}
                    className="picker-option w-full text-left hover:bg-surface-muted focus-visible:bg-surface-muted"
                    data-state={item.value === current ? "checked" : "unchecked"}
                    aria-pressed={item.value === current} onClick={() => choose(item.value)}>
                    {item.label}{item.value === current && <Check size={16} className="shrink-0" />}
                  </button>
                ))}
                {!results.length && <p role="status" className="p-3 text-muted-foreground">Sin coincidencias. Prueba otra palabra.</p>}
              </div>
            </Popover.Content>
          </Popover.Portal>
        </Popover.Root>
      </>
    );
  }
  return (
    <>
      {name && <input type="hidden" name={name} value={current} disabled={disabled} />}
      <Primitive.Root
        value={"v:" + current}
        disabled={disabled}
        onValueChange={encoded => {
          if (!encoded.startsWith("v:")) return;
          const next = encoded.slice(2);
          setLocal(next);
          onValueChange?.(next);
        }}
      >
        <Primitive.Trigger {...props} aria-required={required} data-slot="select-trigger"
          className={cn("ui-input picker-trigger", className)}>
          <span className="truncate">{selected?.label ?? "Seleccionar"}</span>
          <Primitive.Icon asChild><ChevronDown className="size-4 shrink-0 text-muted-foreground" /></Primitive.Icon>
        </Primitive.Trigger>
        <Primitive.Portal>
          <Primitive.Content position="popper" sideOffset={5} collisionPadding={10} className="picker-panel picker-options">
            <Primitive.ScrollUpButton className="grid place-items-center"><ChevronUp size={16} /></Primitive.ScrollUpButton>
            <Primitive.Viewport className="p-1">
              {items.map(item => (
                <Primitive.Item key={item.value} value={"v:" + item.value} disabled={item.disabled}
                  textValue={item.label} className="picker-option">
                  <Primitive.ItemText>{item.label}</Primitive.ItemText>
                  <Primitive.ItemIndicator><Check size={16} /></Primitive.ItemIndicator>
                </Primitive.Item>
              ))}
            </Primitive.Viewport>
            <Primitive.ScrollDownButton className="grid place-items-center"><ChevronDown size={16} /></Primitive.ScrollDownButton>
          </Primitive.Content>
        </Primitive.Portal>
      </Primitive.Root>
    </>
  );
}

function normalize(text: string) {
  return text.normalize("NFD").replace(/\p{M}/gu, "").toLowerCase().trim();
}
