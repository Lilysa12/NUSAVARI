import { readFileSync } from "node:fs";
import { describe, expect, it } from "vitest";
import { toCsv } from "../src/lib/csv";
import { createResearchModel, filterRows, validateResearch } from "../src/lib/research";

const data = validateResearch(JSON.parse(readFileSync(
  new URL("../public/data/research.json", import.meta.url), "utf8",
)));
const model = createResearchModel(data);

function lines(csv: string) {
  expect(csv.startsWith("\uFEFF")).toBe(true);
  expect(csv.endsWith("\r\n")).toBe(true);
  return csv.slice(1, -2).split("\r\n");
}

describe("Ekspor CSV", () => {
  it("mengekspor seluruh hasil filter beserta urutan fitur dan angka aslinya", () => {
    const rows = filterRows(model.rows(2025), { province: "Jawa Tengah", cluster: "1" });
    expect(rows.length).toBeGreaterThan(12);
    const records = lines(toCsv(rows, data.meta.features));
    expect(records).toHaveLength(rows.length + 1);
    expect(records[0].split(",")).toEqual([
      "Tahun", "Kode Wilayah", "Kabupaten / Kota", "Provinsi", "Klaster Aligned",
      "Klaster Asli", "Skor PPH", "Status Analisis", "Medoid",
      ...data.meta.features.map((feature) => feature + " (kg/kapita/tahun)"),
    ]);
    rows.forEach((row, index) => {
      expect(records[index + 1].split(",")).toEqual([
        row.year, row.code, row.displayName, row.province, row.cluster,
        row.rawCluster, row.pph, row.status, row.isMedoid ? "Ya" : "Tidak",
        ...row.values,
      ].map(String));
    });
  });

  it("menjaga kolom kosong pada wilayah yang tidak dianalisis", () => {
    const rows = filterRows(model.rows(2021), { query: "Lahat", cluster: "none" });
    const records = lines(toCsv(rows, data.meta.features));
    expect(records).toHaveLength(2);
    const cells = records[1].split(",");
    expect(cells).toHaveLength(17);
    expect(cells[2]).toBe("Kab. Lahat");
    expect(cells[7]).toBe("Tidak dianalisis");
    for (const column of [4, 5, 6, 9, 10, 11, 12, 13, 14, 15, 16]) {
      expect(cells[column]).toBe("");
    }
  });

  it("mengapit koma, kutip, dan baris baru serta mempertahankan angka nol", () => {
    const row = {
      ...model.rows(2025)[0], code: "0012", displayName: 'Kab. "A", B\r\nC',
      pph: 0, values: Array(8).fill(0),
    };
    const csv = toCsv([row], data.meta.features);
    expect(csv).toContain('2025,0012,"Kab. ""A"", B\r\nC",');
    expect(csv).toContain(",0," + row.status + ",");
    expect(csv.endsWith(",0,0,0,0,0,0,0,0\r\n")).toBe(true);
  });

  it("tetap menghasilkan header lengkap untuk hasil filter kosong", () => {
    const records = lines(toCsv([], data.meta.features));
    expect(records).toHaveLength(1);
    expect(records[0].split(",")).toHaveLength(17);
  });
});
