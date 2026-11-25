import { readFileSync } from "node:fs";
import { describe, it, expect } from "vitest";
import {
  createResearchModel,
  validateResearch,
  filterRows,
  toCsv,
  csvCell,
} from "../src/lib/research";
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
  it("mengekspor data sesuai filter dan menjaga nilai kosong", () => {
    const rows = filterRows(model.rows(2021), { cluster: "none" }),
      csv = toCsv(rows, data.meta.features);
    expect(csv.startsWith("\uFEFF")).toBe(true);
    expect(csv).toContain("Kab. Lahat");
    expect(csv).not.toMatch(/null|undefined|NaN/);
    expect(csv.split("\r\n").length).toBe(3);
    expect(csvCell("=1+2")).toBe("'=1+2");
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
