import { readFileSync } from "node:fs";
import { describe, it, expect } from "vitest";
import ExcelJS from "exceljs";
import {
  createResearchModel,
  validateResearch,
  filterRows,
} from "../src/lib/research";
import { toXlsx } from "../src/lib/excel";
import { collectPages } from "../src/lib/pagination";
const data = validateResearch(
    JSON.parse(
      readFileSync(
        new URL("../public/data/research.json", import.meta.url),
        "utf8",
      ),
    ),
  ),
  model = createResearchModel(data);
describe("Hasil penelitian final", () => {
  it("menjaga label aligned dan jumlah klaster yang berubah per tahun", () => {
    expect(model.profiles(2023).map((p) => p.cluster)).toEqual([1, 3]);
    expect(model.profiles(2024).map((p) => p.cluster)).toEqual([1, 3, 4]);
  });
  it("menampilkan pengecualian sebagai null, tidak mengganti dengan nol", () => {
    const r = model.rows(2021).find((r) => r.name === "Lahat")!;
    expect(r.cluster).toBeNull();
    expect(r.pph).toBeNull();
    expect(r.values).toEqual(Array(8).fill(null));
    expect(
      filterRows(model.rows(2022), { cluster: "none" }).map((r) => r.name),
    ).toEqual(["Pegunungan Bintang"]);
  });
  it("membedakan kabupaten dan kota yang namanya serupa", () => {
    const rows = filterRows(model.rows(2025), {
      province: "Jawa Tengah",
      query: "MAGELANG",
    });
    expect(rows.map((r) => r.code).sort()).toEqual(["3308", "3371"]);
    expect(new Set(rows.map((r) => r.displayName)).size).toBe(2);
  });
  it("menolak data backend yang terpotong pada 1000 baris", () => {
    expect(() =>
      validateResearch({
        ...data,
        observations: data.observations.slice(0, 1000),
      }),
    ).toThrow();
  });
  it("menolak perubahan label atau nilai profil yang tidak sesuai anggota", () => {
    const copy = structuredClone(data);
    copy.profiles[0].values[0] += 1;
    expect(() => validateResearch(copy)).toThrow("rata-rata konsumsi");
  });
  it("mengekspor XLSX sesuai filter dan menjaga nilai kosong", async () => {
    const rows = filterRows(model.rows(2021), { cluster: "none" });
    const bytes = await toXlsx(rows, data.meta.features);
    const workbook = new ExcelJS.Workbook();
    await workbook.xlsx.load(bytes.buffer);
    const sheet = workbook.getWorksheet("Data Wilayah")!;
    expect(sheet.rowCount).toBe(2);
    expect(sheet.columnCount).toBe(17);
    expect(sheet.getCell("C2").value).toBe("Kab. Lahat");
    expect(sheet.getCell("H2").value).toBe("Tidak dianalisis");
    for (const column of [5, 6, 7, 10, 11, 12, 13, 14, 15, 16, 17]) {
      expect(sheet.getCell(2, column).value).toBeNull();
    }
  });
  it("menjaga tipe angka, kode wilayah, dan tabel Excel untuk seluruh hasil filter", async () => {
    const rows = filterRows(model.rows(2025), { province: "Jawa Tengah" });
    expect(rows.length).toBeGreaterThan(12);
    const bytes = await toXlsx(rows, data.meta.features);
    const workbook = new ExcelJS.Workbook();
    await workbook.xlsx.load(bytes.buffer);
    const sheet = workbook.getWorksheet("Data Wilayah")!;
    expect(sheet.rowCount).toBe(rows.length + 1);
    for (const [index, row] of rows.entries()) {
      expect(sheet.getRow(index + 2).values).toEqual([
        undefined, row.year, row.code, row.displayName, row.province,
        row.cluster, row.rawCluster, row.pph, row.status,
        row.isMedoid ? "Ya" : "Tidak", ...row.values,
      ]);
    }
    expect(sheet.getCell("B2").type).toBe(ExcelJS.ValueType.String);
    expect(sheet.getCell("G2").type).toBe(ExcelJS.ValueType.Number);
    expect(sheet.getCell("J2").numFmt).toBe("#,##0.00");
    expect(sheet.views[0]).toMatchObject({ state: "frozen", xSplit: 3, ySplit: 1 });
    expect(sheet.getTable("DataWilayah").headerRow).toBe(true);
  });
  it("menyimpan teks mirip rumus sebagai teks biasa dalam XLSX", async () => {
    const row = { ...model.rows(2025)[0], code: "0012", displayName: "=1+2" };
    const bytes = await toXlsx([row], data.meta.features);
    const workbook = new ExcelJS.Workbook();
    await workbook.xlsx.load(bytes.buffer);
    const sheet = workbook.getWorksheet("Data Wilayah")!;
    expect(sheet.getCell("B2").value).toBe("0012");
    expect(sheet.getCell("C2").value).toBe("=1+2");
    expect(sheet.getCell("C2").type).toBe(ExcelJS.ValueType.String);
  });
});
describe("Pagination Supabase", () => {
  it("mengambil seluruh data meskipun server membatasi respons di bawah ukuran halaman", async () => {
    const source = [1, 2, 3, 4, 5];
    let calls = 0;
    const result = await collectPages(async (offset) => {
      calls++;
      return { rows: source.slice(offset, offset + 2), count: source.length };
    }, 500);
    expect(result).toEqual(source);
    expect(calls).toBe(3);
  });
  it("menolak respons kosong sebelum jumlah total terpenuhi", async () => {
    await expect(
      collectPages(async () => ({ rows: [], count: 10 })),
    ).rejects.toThrow("terpotong");
  });
});
