"use client";

import type { ComponentProps } from "react";
import { X } from "lucide-react";
import { Dialog as Primitive } from "radix-ui";
import { cn } from "@/lib/utils";

export const Dialog = Primitive.Root;
export const DialogTrigger = Primitive.Trigger;

/** Ventana centrada con título, botón de cierre y desplazamiento propio. */
export function DialogContent({ title, className, children, ...props }: Omit<ComponentProps<typeof Primitive.Content>, "title"> & {
  title: string;
}) {
  return (
    <Primitive.Portal>
      <Primitive.Overlay className="fixed inset-0 z-50 bg-black/45" />
      <Primitive.Content aria-describedby={undefined} {...props} className={cn("ui-dialog", className)}>
        <div className="ui-dialog-header">
          <Primitive.Title className="ui-dialog-title">{title}</Primitive.Title>
          <Primitive.Close className="ui-dialog-close" aria-label="Cerrar"><X aria-hidden="true" /></Primitive.Close>
        </div>
        {children}
      </Primitive.Content>
    </Primitive.Portal>
  );
}
