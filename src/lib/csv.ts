import type { RegionRow } from "../types/research";
import { exportHeaders, exportValues } from "./exportRows";

function csvCell(value: string | number | null | undefined) {
  const text = value == null ? "" : String(value);
  return /[",\r\n]/.test(text) ? `"${text.replace(/"/g, '""')}"` : text;
}

export function toCsv(rows: RegionRow[], features: string[]) {
  const records = [exportHeaders(features), ...rows.map(exportValues)];
  // UTF-8 BOM keeps Indonesian text readable when opened directly in Excel.
  return "\uFEFF" + records.map((record) => record.map(csvCell).join(",")).join("\r\n") + "\r\n";
}
