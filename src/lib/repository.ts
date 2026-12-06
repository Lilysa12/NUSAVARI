import { createClient } from "@supabase/supabase-js";
import { assetUrl, FEATURE_KEYS, RUN_ID, validateResearch } from "./research";
import { validateGeometry } from "./geometry";
import { collectPages } from "./pagination";
import type { ResearchDataset, Year, ClusterId } from "../types/research";
type FeatureRow = Record<(typeof FEATURE_KEYS)[number], number>;
interface RegionDb {
  code: string;
  name: string;
  display_name: string;
  province: string;
}
interface ObservationDb extends FeatureRow {
  code: string;
  year: Year;
  cluster: ClusterId;
  raw_cluster: number;
  pph: number | null;
  is_medoid: boolean;
  silhouette: number;
}
interface ProfileDb extends FeatureRow {
  year: Year;
  cluster: ClusterId;
  member_count: number;
  description: string;
  medoid_code: string;
  pph_mean: number;
}
interface MetricDb {
  year: Year;
  n_obs: number;
  k: number;
  silhouette: number;
  ari_mean: number;
  dbi: number;
  chi: number;
  best_seed: number;
  best_cost: number;
  n_seeds: number;
}
const orderedTables = {
  nusavari_runs: ["run_id"],
  nusavari_regions: ["code"],
  nusavari_observations: ["year", "code"],
  nusavari_profiles: ["year", "cluster"],
  nusavari_metrics: ["year"],
} as const;
type Table = keyof typeof orderedTables;
async function loadSupabase(signal: AbortSignal): Promise<ResearchDataset> {
  const url = import.meta.env.VITE_SUPABASE_URL?.trim();
  const key = import.meta.env.VITE_SUPABASE_PUBLISHABLE_KEY?.trim();
  if (!url || !key)
    throw new Error(
      "Isi VITE_SUPABASE_URL dan VITE_SUPABASE_PUBLISHABLE_KEY pada .env, lalu restart Vite.",
    );
  if (key.startsWith("sb_secret_"))
    throw new Error(
      "Gunakan publishable key untuk frontend, bukan secret key.",
    );
  if (!key.startsWith("sb_publishable_")) {
    try {
      const payload = JSON.parse(
        atob(key.split(".")[1].replace(/-/g, "+").replace(/_/g, "/")),
      );
      if (payload.role !== "anon") throw new Error();
    } catch {
      throw new Error(
        "Gunakan publishable key atau legacy anon key yang valid.",
      );
    }
  }
  const client = createClient(url, key, {
    auth: {
      persistSession: false,
      autoRefreshToken: false,
      detectSessionInUrl: false,
    },
  });
  async function table<T>(name: Table): Promise<T[]> {
    return collectPages<T>(async (offset, limit) => {
      let query = client.from(name).select("*", { count: "exact" });
      if (name !== "nusavari_regions") query = query.eq("run_id", RUN_ID);
      for (const column of orderedTables[name])
        query = query.order(column, { ascending: true });
      const { data, error, count } = await query
        .range(offset, offset + limit - 1)
        .abortSignal(signal);
      if (error) throw new Error(`Gagal membaca ${name}: ${error.message}`);
      return { rows: (data ?? []) as T[], count };
    });
  }
  const [runs, regions, observations, profiles, metrics] = await Promise.all([
    table<{ meta: ResearchDataset["meta"] }>("nusavari_runs"),
    table<RegionDb>("nusavari_regions"),
    table<ObservationDb>("nusavari_observations"),
    table<ProfileDb>("nusavari_profiles"),
    table<MetricDb>("nusavari_metrics"),
  ]);
  if (runs.length !== 1)
    throw new Error(
      "Run final belum tersedia. Jalankan 02_seed.sql dan 03_verify.sql.",
    );
  const regionMap = new Map(regions.map((r) => [r.code, r]));
  return validateResearch({
    meta: runs[0].meta,
    regions: regions.map((r) => ({
      code: r.code,
      name: r.name,
      displayName: r.display_name,
      province: r.province,
    })),
    observations: observations.map((r) => ({
      code: r.code,
      year: r.year,
      cluster: r.cluster,
      rawCluster: r.raw_cluster,
      pph: r.pph,
      isMedoid: r.is_medoid,
      silhouette: r.silhouette,
      values: FEATURE_KEYS.map((k) => r[k]),
    })),
    profiles: profiles.map((r) => ({
      year: r.year,
      cluster: r.cluster,
      count: r.member_count,
      description: r.description,
      medoidCode: r.medoid_code,
      medoidName: regionMap.get(r.medoid_code)?.name ?? "",
      medoidProvince: regionMap.get(r.medoid_code)?.province ?? "",
      pphMean: r.pph_mean,
      values: FEATURE_KEYS.map((k) => r[k]),
    })),
    metrics: metrics.map((r) => ({
      Tahun: r.year,
      N: r.n_obs,
      K_Final: r.k,
      Silhouette: r.silhouette,
      ARI_Mean_50: r.ari_mean,
      DBI: r.dbi,
      CHI: r.chi,
      Best_Seed: r.best_seed,
      Best_Cost: r.best_cost,
      N_Seeds: r.n_seeds,
    })),
  });
}
export async function loadResearch(
  signal: AbortSignal,
): Promise<{ data: ResearchDataset; geometry: string }> {
  const mode = import.meta.env.VITE_DATA_SOURCE?.trim() || "local";
  if (!["local", "supabase"].includes(mode))
    throw new Error("VITE_DATA_SOURCE harus local atau supabase.");
  const dataPromise =
    mode === "supabase"
      ? loadSupabase(signal)
      : fetch(assetUrl("data/research.json"), { signal }).then(async (r) => {
          if (!r.ok) throw new Error("Data lokal tidak tersedia");
          return validateResearch(await r.json());
        });
  const geometryPromise = fetch(assetUrl("data/regions.svg"), { signal }).then(
    (r) => {
      if (!r.ok) throw new Error("Geometri peta tidak tersedia");
      return r.text();
    },
  );
  const [data, geometry] = await Promise.all([dataPromise, geometryPromise]);
  validateGeometry(geometry, data.regions.map((region) => region.code));
  return { data, geometry };
}
