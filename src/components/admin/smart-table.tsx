"use client";

import { useMemo, type ReactNode } from "react";
import {
  columnVisibilityFeature,
  createPaginatedRowModel,
  createSortedRowModel,
  rowPaginationFeature,
  rowSortingFeature,
  tableFeatures,
  useTable,
  type ColumnDef,
} from "@tanstack/react-table";
import { DropdownMenu } from "radix-ui";
import { ArrowDown, ArrowUp, ArrowUpDown, Check, ChevronLeft, ChevronRight, Columns3, Download } from "lucide-react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { DataTable } from "@/components/ui/data-table";
import { TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";

export type SmartColumn<T> = {
  id: string;
  header: string;
  /** Valor para ordenar y exportar. */
  value: (row: T) => string | number | null;
  cell: (row: T) => ReactNode;
  className?: string;
  fixed?: boolean;
};

const features = tableFeatures({
  rowSortingFeature,
  rowPaginationFeature,
  columnVisibilityFeature,
  sortedRowModel: createSortedRowModel(),
  paginatedRowModel: createPaginatedRowModel(),
});

const compare = (a: unknown, b: unknown) => {
  if (a === b) return 0;
  if (a === null || a === undefined) return -1;
  if (b === null || b === undefined) return 1;
  return typeof a === "number" && typeof b === "number"
    ? a - b
    : String(a).localeCompare(String(b), "es-MX", { numeric: true });
};

// Un texto que empieza con = + - @ se ejecutaría como fórmula al abrirlo en Excel.
const csvCell = (value: string | number | null) => {
  const text = value === null ? "" : String(value);
  const safe = typeof value === "string" && /^[=+\-@\t\r]/.test(text) ? "'" + text : text;
  return '"' + safe.replaceAll('"', '""') + '"';
};

export function SmartTable<T extends { id: string }>({ rows, columns, label, exportName, rowId, pageSize = 10 }: {
  rows: T[];
  columns: SmartColumn<T>[];
  label: string;
  exportName: string;
  rowId?: (row: T) => string;
  pageSize?: number;
}) {
  const definitions = useMemo<ColumnDef<typeof features, T>[]>(
    () => columns.map(column => ({
      id: column.id,
      accessorFn: (row: T) => column.value(row),
      enableHiding: !column.fixed,
      sortDescFirst: false,
      sortFn: (a, b, id) => compare(a.getValue(id), b.getValue(id)),
    })),
    [columns],
  );
  const table = useTable({
    features,
    data: rows,
    columns: definitions,
    getRowId: row => row.id,
    initialState: { pagination: { pageIndex: 0, pageSize } },
  });
  const byId = new Map(columns.map(column => [column.id, column]));
  const { pageIndex, pageSize: size } = table.state.pagination;
  const pages = Math.max(1, table.getPageCount());

  function exportCsv() {
    const shown = columns.filter(c => table.getColumn(c.id)?.getIsVisible());
    const lines = [
      shown.map(c => csvCell(c.header)).join(","),
      ...table.getSortedRowModel().rows.map(row => shown.map(c => csvCell(c.value(row.original))).join(",")),
    ];
    const url = URL.createObjectURL(new Blob(["\ufeff" + lines.join("\r\n")], { type: "text/csv;charset=utf-8" }));
    const link = document.createElement("a");
    link.href = url;
    link.download = exportName + ".csv";
    link.click();
    URL.revokeObjectURL(url);
    toast.success(rows.length === 1 ? "Se exportó 1 registro" : `Se exportaron ${rows.length} registros`);
  }

  return (
    <>
      <div className="table-tools">
        <DropdownMenu.Root>
          <DropdownMenu.Trigger asChild>
            <Button type="button" variant="outline" size="sm"><Columns3 aria-hidden="true" />Columnas</Button>
          </DropdownMenu.Trigger>
          <DropdownMenu.Portal>
            <DropdownMenu.Content align="end" sideOffset={6} className="admin-menu">
              {table.getAllLeafColumns().filter(c => c.getCanHide()).map(column => (
                <DropdownMenu.CheckboxItem key={column.id} className="admin-menu-item justify-between"
                  checked={column.getIsVisible()} onSelect={e => e.preventDefault()}
                  onCheckedChange={checked => column.toggleVisibility(checked === true)}>
                  {byId.get(column.id)?.header}
                  <DropdownMenu.ItemIndicator><Check aria-hidden="true" size={16} /></DropdownMenu.ItemIndicator>
                </DropdownMenu.CheckboxItem>
              ))}
            </DropdownMenu.Content>
          </DropdownMenu.Portal>
        </DropdownMenu.Root>
        <Button type="button" variant="outline" size="sm" onClick={exportCsv} disabled={!rows.length}>
          <Download aria-hidden="true" />Exportar
        </Button>
      </div>
      <DataTable label={label}>
        <TableHeader>
          {table.getHeaderGroups().map(group => (
            <TableRow key={group.id}>
              {group.headers.map(({ id, column }) => {
                const sorted = column.getIsSorted();
                const Icon = sorted === "asc" ? ArrowUp : sorted === "desc" ? ArrowDown : ArrowUpDown;
                return (
                  <TableHead key={id} className={byId.get(column.id)?.className}
                    aria-sort={sorted === "asc" ? "ascending" : sorted === "desc" ? "descending" : "none"}>
                    <button type="button" className="sort-button" onClick={column.getToggleSortingHandler()}>
                      {byId.get(column.id)?.header}
                      <Icon aria-hidden="true" data-active={!!sorted} />
                    </button>
                  </TableHead>
                );
              })}
            </TableRow>
          ))}
        </TableHeader>
        <TableBody>
          {table.getRowModel().rows.map(row => (
            <TableRow key={row.id} id={rowId?.(row.original)} className="scroll-mt-24">
              {row.getVisibleCells().map(cell => (
                <TableCell key={cell.id} className={byId.get(cell.column.id)?.className}>
                  {byId.get(cell.column.id)?.cell(row.original)}
                </TableCell>
              ))}
            </TableRow>
          ))}
        </TableBody>
      </DataTable>
      <div className="collection-pagination">
        <label className="flex items-center gap-2">
          Filas
          <select className="page-size" value={size} onChange={e => table.setPageSize(Number(e.target.value))}>
            {[...new Set([pageSize, 10, 25, 50, 100])].sort((a, b) => a - b).map(n => <option key={n}>{n}</option>)}
          </select>
        </label>
        <span role="status">
          {rows.length ? pageIndex * size + 1 : 0} a {Math.min(rows.length, (pageIndex + 1) * size)} de {rows.length}
        </span>
        <div className="flex gap-1">
          <Button type="button" variant="outline" size="icon" aria-label="Página anterior"
            disabled={pageIndex === 0} onClick={() => table.previousPage()}><ChevronLeft aria-hidden="true" /></Button>
          <Button type="button" variant="outline" size="icon" aria-label="Página siguiente"
            disabled={pageIndex + 1 >= pages} onClick={() => table.nextPage()}><ChevronRight aria-hidden="true" /></Button>
        </div>
      </div>
    </>
  );
}
