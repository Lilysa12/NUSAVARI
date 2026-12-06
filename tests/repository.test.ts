import { readFileSync } from "node:fs";
import { afterEach, describe, expect, it, vi } from "vitest";
import { FEATURE_KEYS, RUN_ID } from "../src/lib/research";
import { loadResearch } from "../src/lib/repository";
const { createClient } = vi.hoisted(() => ({ createClient: vi.fn() }));
vi.mock("@supabase/supabase-js", () => ({ createClient }));
vi.mock("../src/lib/geometry", () => ({ validateGeometry: vi.fn() }));
const data = JSON.parse(readFileSync(new URL("../public/data/research.json", import.meta.url), "utf8"));
const features = (values: number[]) => Object.fromEntries(FEATURE_KEYS.map((key, index) => [key, values[index]]));
function tables(): Record<string, Record<string, unknown>[]> {
  return {
    nusavari_runs: [{ run_id: RUN_ID, meta: data.meta }],
    nusavari_regions: data.regions.map((r: any) => ({ code: r.code, name: r.name, display_name: r.displayName, province: r.province })),
    nusavari_observations: data.observations.map((r: any) => ({ code: r.code, year: r.year, cluster: r.cluster, raw_cluster: r.rawCluster, pph: r.pph, is_medoid: r.isMedoid, silhouette: r.silhouette, ...features(r.values) })),
    nusavari_profiles: data.profiles.map((p: any) => ({ year: p.year, cluster: p.cluster, member_count: p.count, description: p.description, medoid_code: p.medoidCode, pph_mean: p.pphMean, ...features(p.values) })),
    nusavari_metrics: data.metrics.map((m: any) => ({ year: m.Tahun, n_obs: m.N, k: m.K_Final, silhouette: m.Silhouette, ari_mean: m.ARI_Mean_50, dbi: m.DBI, chi: m.CHI, best_seed: m.Best_Seed, best_cost: m.Best_Cost, n_seeds: m.N_Seeds })),
  };
}
function mockSupabase(rows: ReturnType<typeof tables>) {
  vi.stubEnv("VITE_DATA_SOURCE", "supabase");
  vi.stubEnv("VITE_SUPABASE_URL", "https://example.supabase.co");
  vi.stubEnv("VITE_SUPABASE_PUBLISHABLE_KEY", "sb_publishable_example");
  vi.stubGlobal("fetch", vi.fn().mockResolvedValue({ ok: true, text: async () => "<svg />" }));
  createClient.mockReturnValue({ from: (name: string) => {
    let start = 0, end = 499;
    const query = {
      select: () => query,
      eq: (_column: string, run: string) => { expect(run).toBe(RUN_ID); return query; },
      order: () => query,
      range: (a: number, b: number) => { start = a; end = b; return query; },
      abortSignal: async () => ({ data: rows[name].slice(start, end + 1), error: null, count: rows[name].length }),
    };
    return query;
  } });
}
afterEach(() => { vi.unstubAllEnvs(); vi.unstubAllGlobals(); vi.clearAllMocks(); });
describe("Integrasi angka Supabase", () => {
  it("memuat run final dan seluruh halaman tanpa mengubah angka", async () => {
    mockSupabase(tables());
    const result = await loadResearch(new AbortController().signal);
    expect(result.data.observations).toEqual(data.observations);
    expect(result.data.profiles).toEqual(data.profiles);
    expect(result.data.meta.runId).toBe(RUN_ID);
  });
  it.each([
    ["nusavari_observations", "padi_padian"],
    ["nusavari_profiles", "padi_padian"],
    ["nusavari_profiles", "pph_mean"],
    ["nusavari_metrics", "silhouette"],
    ["nusavari_metrics", "ari_mean"],
    ["nusavari_metrics", "dbi"],
    ["nusavari_metrics", "chi"],
    ["nusavari_metrics", "best_cost"],
  ])("menolak %s.%s kosong sebelum dikonversi menjadi nol", async (table, field) => {
    for (const value of [null, undefined, "", "0", NaN]) {
      const rows = tables();
      rows[table][0][field] = value;
      mockSupabase(rows);
      await expect(loadResearch(new AbortController().signal)).rejects.toThrow("Data penelitian tidak valid");
    }
  });
});
