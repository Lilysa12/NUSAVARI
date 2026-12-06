import { readFileSync } from "node:fs";
import { describe, expect, it } from "vitest";
import { FEATURE_NAMES, RUN_ID, validateResearch } from "../src/lib/research";
const data = JSON.parse(readFileSync(new URL("../public/data/research.json", import.meta.url), "utf8"));
const invalidNumbers = [null, undefined, "0", "", NaN, Infinity, -Infinity];

describe("Validasi fitur training", () => {
  it("menerima hanya versi dan urutan fitur final", () => {
    expect(validateResearch(data).meta.runId).toBe(RUN_ID);
    expect(data.meta.features).toEqual([...FEATURE_NAMES]);
    const copy = structuredClone(data);
    copy.meta.runId = "run-lain";
    expect(() => validateResearch(copy)).toThrow("run berbeda");
  });
  it.each(FEATURE_NAMES.map((_, index) => index))("menolak pertukaran fitur pada posisi %i", (index) => {
    const copy = structuredClone(data);
    const other = (index + 1) % FEATURE_NAMES.length;
    [copy.meta.features[index], copy.meta.features[other]] = [copy.meta.features[other], copy.meta.features[index]];
    expect(() => validateResearch(copy)).toThrow("nama/urutan fitur");
  });
  it.each([null, undefined, [], [...FEATURE_NAMES.slice(1)], [...FEATURE_NAMES.slice(0, 7), "Nama lain"]])("menolak nama fitur hilang atau tidak dikenal: %j", (features) => {
    const copy = structuredClone(data);
    copy.meta.features = features;
    expect(() => validateResearch(copy)).toThrow("nama/urutan fitur");
  });
});

describe("Validasi angka profil dan observasi", () => {
  it.each([...invalidNumbers, -1])("menolak konsumsi profil tidak valid: %s", (value) => {
    const copy = structuredClone(data);
    copy.profiles[0].values[0] = value;
    expect(() => validateResearch(copy)).toThrow("angka profil");
  });
  it("menolak elemen konsumsi yang hilang meskipun panjang array tetap delapan", () => {
    const copy = structuredClone(data);
    delete copy.profiles[0].values[0];
    expect(() => validateResearch(copy)).toThrow("angka profil");
  });
  it.each([...invalidNumbers, -1, 100.01])("menolak rata-rata PPH tidak valid: %s", (value) => {
    const copy = structuredClone(data);
    copy.profiles[0].pphMean = value;
    expect(() => validateResearch(copy)).toThrow("angka profil");
  });
  it.each([...invalidNumbers, -1])("menolak konsumsi observasi tidak valid: %s", (value) => {
    const copy = structuredClone(data);
    copy.observations[0].values[0] = value;
    expect(() => validateResearch(copy)).toThrow("nilai/duplikasi observasi");
  });
});

describe("Validasi metrik tahunan", () => {
  for (const field of ["Silhouette", "ARI_Mean_50", "DBI", "CHI", "Best_Cost"]) {
    it.each(invalidNumbers)("menolak " + field + " yang hilang/bukan angka: %s", (value) => {
      const copy = structuredClone(data);
      copy.metrics[0][field] = value;
      expect(() => validateResearch(copy)).toThrow("angka metrik");
    });
  }
  it.each(["Silhouette", "ARI_Mean_50", "ARI_Median_50", "ARI_Min_50"])("menolak %s di luar rentang", (field) => {
    for (const value of [field === "Silhouette" ? -1.01 : -0.5001, 1.01, 999]) {
      const copy = structuredClone(data);
      copy.metrics[0][field] = value;
      expect(() => validateResearch(copy)).toThrow("angka metrik");
    }
  });
  it.each(["DBI", "CHI", "Best_Cost"])("menolak %s negatif", (field) => {
    const copy = structuredClone(data);
    copy.metrics[0][field] = -0.01;
    expect(() => validateResearch(copy)).toThrow("angka metrik");
  });
  it("menerima batas metrik yang sah tanpa membatasi CHI/cost ke satu", () => {
    const copy = structuredClone(data);
    copy.metrics[0].Silhouette = -1;
    copy.metrics[0].ARI_Mean_50 = -0.5;
    copy.metrics[0].ARI_Min_50 = -0.5;
    copy.metrics[0].ARI_Median_50 = 1;
    copy.metrics[0].DBI = 0;
    copy.metrics[0].CHI = 999;
    copy.metrics[0].Best_Cost = 999;
    expect(validateResearch(copy)).toBe(copy);
  });
  it("menolak tahun metrik ganda", () => {
    const copy = structuredClone(data);
    copy.metrics[1] = structuredClone(copy.metrics[0]);
    expect(() => validateResearch(copy)).toThrow("metrik tahunan");
  });
});
