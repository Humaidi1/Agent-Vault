export type CsvValue = string | number | null | undefined;

export interface CsvColumn<T> {
  header: string;
  value: (row: T) => CsvValue;
  /** Text cells are protected against spreadsheet formula injection. */
  textual?: boolean;
}

function escapeCell(value: CsvValue, textual: boolean): string {
  if (value === null || value === undefined) return "";
  let text = String(value);
  if (textual && /^[=+\-@\t\r]/.test(text)) {
    text = `'${text}`;
  }
  if (/[",\r\n]/.test(text)) {
    return `"${text.replace(/"/g, '""')}"`;
  }
  return text;
}

/** RFC 4180 CSV built entirely client-side. */
export function buildCsv<T>(rows: T[], columns: Array<CsvColumn<T>>): string {
  const header = columns.map((column) => escapeCell(column.header, true)).join(",");
  const body = rows.map((row) =>
    columns.map((column) => escapeCell(column.value(row), column.textual ?? false)).join(","),
  );
  return [header, ...body].join("\r\n");
}
