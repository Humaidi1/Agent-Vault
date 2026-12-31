"use client";

import { useMemo, useState, type ReactNode } from "react";
import { cn } from "@/lib/cn";
import {
  SortableTH,
  TableWrap,
  TBody,
  TD,
  TH,
  THead,
  TR,
} from "@/components/ui/Table";

export interface DataTableColumn<T> {
  key: string;
  header: ReactNode;
  render: (row: T) => ReactNode;
  align?: "left" | "right" | "center";
  sortValue?: (row: T) => string | number;
  className?: string;
  headerClassName?: string;
}

export interface DataTableProps<T> {
  rows: readonly T[];
  columns: readonly DataTableColumn<T>[];
  rowKey: (row: T) => string;
  ariaLabel: string;
  emptyMessage?: string;
  initialSort?: { key: string; direction: "asc" | "desc" };
  tableClassName?: string;
  scrollClassName?: string;
  className?: string;
}

type SortState = { key: string; direction: "asc" | "desc" };

/**
 * Typed data table built on the shared Table primitives. Columns with a
 * sortValue are sortable with a three-state cycle (asc, desc, default), and
 * headers expose aria-sort. Rows render arbitrary ReactNode cells.
 */
export function DataTable<T>({
  rows,
  columns,
  rowKey,
  ariaLabel,
  emptyMessage = "No rows to display.",
  initialSort,
  tableClassName,
  scrollClassName,
  className,
}: DataTableProps<T>) {
  const [sort, setSort] = useState<SortState | null>(initialSort ?? null);

  const toggleSort = (key: string) => {
    setSort((current) => {
      if (!current || current.key !== key) return { key, direction: "asc" };
      if (current.direction === "asc") return { key, direction: "desc" };
      return null;
    });
  };

  const sortedRows = useMemo(() => {
    if (!sort) return rows;
    const column = columns.find((entry) => entry.key === sort.key);
    const sortValue = column?.sortValue;
    if (!sortValue) return rows;
    const direction = sort.direction === "asc" ? 1 : -1;
    return [...rows].sort((a, b) => {
      const left = sortValue(a);
      const right = sortValue(b);
      if (typeof left === "number" && typeof right === "number") {
        return (left - right) * direction;
      }
      return String(left).localeCompare(String(right)) * direction;
    });
  }, [rows, columns, sort]);

  return (
    <TableWrap label={ariaLabel} className={className} tableClassName={tableClassName} scrollClassName={scrollClassName}>
      <THead>
        <tr>
          {columns.map((column) => {
            const align = column.align ?? "left";
            if (column.sortValue) {
              const active = sort?.key === column.key;
              const direction = active ? sort.direction : "asc";
              return (
                <SortableTH
                  key={column.key}
                  align={align}
                  active={active}
                  direction={direction}
                  onToggle={() => toggleSort(column.key)}
                  className={column.headerClassName}
                >
                  {column.header}
                </SortableTH>
              );
            }
            return (
              <TH key={column.key} align={align} className={column.headerClassName}>
                {column.header}
              </TH>
            );
          })}
        </tr>
      </THead>
      <TBody>
        {sortedRows.length === 0 ? (
          <TR>
            <TD colSpan={columns.length} className="py-6 text-center text-xs text-soft">
              {emptyMessage}
            </TD>
          </TR>
        ) : (
          sortedRows.map((row) => (
            <TR key={rowKey(row)}>
              {columns.map((column) => (
                <TD
                  key={column.key}
                  align={column.align ?? "left"}
                  className={cn(column.className)}
                >
                  {column.render(row)}
                </TD>
              ))}
            </TR>
          ))
        )}
      </TBody>
    </TableWrap>
  );
}
