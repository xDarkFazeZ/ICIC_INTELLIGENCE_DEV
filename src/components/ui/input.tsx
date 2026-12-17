import type { ComponentProps } from "react";
import { cn } from "@/lib/utils";

export const inputClasses =
  "ui-input w-full min-w-0 px-3 py-2 text-sm placeholder:text-muted aria-invalid:border-danger disabled:bg-surface-muted disabled:text-muted";
export function Input({ className, ...props }: ComponentProps<"input">) {
  return <input className={cn(inputClasses, className)} {...props} />;
}
export function Select({ className, ...props }: ComponentProps<"select">) {
  return <select className={cn(inputClasses, className)} {...props} />;
}
export function Textarea({ className, ...props }: ComponentProps<"textarea">) {
  return (
    <textarea
      className={cn(inputClasses, "min-h-24 resize-y", className)}
      {...props}
    />
  );
}
