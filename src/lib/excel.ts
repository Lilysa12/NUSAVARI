import ExcelJS from "exceljs";
import type { RegionRow } from "../types/research";

export async function toXlsx(rows: RegionRow[], features: string[]) {
  const workbook = new ExcelJS.Workbook();
  workbook.creator = "NUSAVARI";
  const sheet = workbook.addWorksheet("Data Wilayah", {
    properties: { defaultRowHeight: 22, tabColor: { argb: "FF0F766E" } },
    views: [{ state: "frozen", xSplit: 3, ySplit: 1, showGridLines: false }],
  });
  const headers = [
    "Tahun",
    "Kode Wilayah",
    "Kabupaten / Kota",
    "Provinsi",
    "Klaster Aligned",
    "Klaster Asli",
    "Skor PPH",
    "Status Analisis",
    "Medoid",
    ...features.map((feature) => `${feature} (kg/kapita/tahun)`),
  ];
  sheet.addTable({
    name: "DataWilayah",
    ref: "A1",
    headerRow: true,
    totalsRow: false,
    style: { theme: "TableStyleMedium2", showRowStripes: true },
    columns: headers.map((name) => ({ name, filterButton: true })),
    rows: rows.map((row) => [
      row.year,
      row.code,
      row.displayName,
      row.province,
      row.cluster,
      row.rawCluster,
      row.pph,
      row.status,
      row.isMedoid ? "Ya" : "Tidak",
      ...row.values,
    ]),
  });

  const widths = [10, 16, 32, 26, 16, 14, 14, 22, 12];
  sheet.columns.forEach((column, index) => {
    column.width = widths[index] ?? 24;
    column.font = { name: "Calibri", size: 11, color: { argb: "FF1E293B" } };
    column.alignment = {
      vertical: "middle",
      horizontal: index === 2 || index === 3 || index === 7 ? "left" : "center",
    };
    if (index === 1) column.numFmt = "@";
    if (index === 6 || index >= 9) {
      column.numFmt = "#,##0.00";
      column.alignment = { vertical: "middle", horizontal: "right" };
    }
  });
  const header = sheet.getRow(1);
  header.height = 48;
  header.eachCell((cell) => {
    cell.font = { name: "Calibri", size: 11, bold: true, color: { argb: "FFFFFFFF" } };
    cell.fill = { type: "pattern", pattern: "solid", fgColor: { argb: "FF0F766E" } };
    cell.alignment = { vertical: "middle", horizontal: "left", wrapText: true };
  });

  return new Uint8Array(await workbook.xlsx.writeBuffer());
}
