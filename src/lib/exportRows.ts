import type { RegionRow } from "../types/research";

export const exportHeaders = (features: string[]) => [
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

export const exportValues = (row: RegionRow) => [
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
];
