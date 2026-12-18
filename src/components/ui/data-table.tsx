import type { ComponentProps } from "react";
import { cn } from "@/lib/utils";
import { Table, TableCaption } from "./table";
export function DataTable({
  label,
  children,
  className,
  ...props
}: ComponentProps<"table"> & { label: string }) {
  return (
    <Table
      {...props}
      className={cn("data-table", className)}
      containerProps={{
        role: "region",
        "aria-label": label + ", tabla desplazable",
        tabIndex: 0,
      }}
    >
      <TableCaption className="sr-only">{label}</TableCaption>
      {children}
    </Table>
  );
}
