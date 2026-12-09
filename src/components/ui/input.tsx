import type { ComponentProps } from "react";
import { cn } from "@/lib/utils";

export const inputClasses =
  "min-h-11 w-full min-w-0 rounded-md border border-border bg-white px-3 py-2 text-sm text-foreground placeholder:text-muted/70 aria-invalid:border-primary disabled:bg-background disabled:text-muted";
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
