import type { ComponentProps } from "react";
import { cn } from "@/lib/utils";
export function DataTable({
  label,
  children,
  className,
  ...props
}: ComponentProps<"table"> & { label: string }) {
  return (
    <div
      className="data-table-scroll"
      role="region"
      aria-label={label + ", tabla desplazable"}
      tabIndex={0}
    >
      <table {...props} className={cn("data-table", className)}>
        <caption className="sr-only">{label}</caption>
        {children}
      </table>
    </div>
  );
}
