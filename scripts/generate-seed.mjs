import { readFile, writeFile } from "node:fs/promises";
const root = new URL("../", import.meta.url);
const d = JSON.parse(
  await readFile(new URL("public/data/research.json", root), "utf8"),
);
const run = d.meta.runId;
const features = [
  "padi_padian",
  "umbi_umbian",
  "pangan_hewani",
  "minyak_lemak",
  "buah_biji_berminyak",
  "kacang_kacangan",
  "gula",
  "sayur_buah",
];
function sql(v) {
  if (v === null || v === undefined) return "null";
  if (typeof v === "boolean") return v ? "true" : "false";
  if (typeof v === "number") {
    if (!Number.isFinite(v)) throw new Error("Nilai tidak finite");
    return String(v);
  }
  return "'" + String(v).replace(/'/g, "''") + "'";
}
function insert(table, cols, rows, keys) {
  let text = "";
  for (let start = 0; start < rows.length; start += 250) {
    const batch = rows.slice(start, start + 250);
    text +=
      `insert into public.${table} (${cols.join(",")}) values\n` +
      batch.map((row) => "(" + row.map(sql).join(",") + ")").join(",\n") +
      `\non conflict (${keys.join(",")}) do update set ` +
      cols
        .filter((c) => !keys.includes(c))
        .map((c) => `${c}=excluded.${c}`)
        .join(",") +
      ";\n\n";
  }
  return text;
}
let output =
  "-- Data hasil training final. Dihasilkan oleh npm run seed:generate.\n-- Jalankan sebagai pemilik project, sesudah 01_schema.sql.\nbegin;\n\n";
output += insert(
  "nusavari_runs",
  ["run_id", "meta"],
  [[run, JSON.stringify(d.meta)]],
  ["run_id"],
);
output += insert(
  "nusavari_regions",
  ["code", "name", "display_name", "province"],
  d.regions.map((r) => [r.code, r.name, r.displayName, r.province]),
  ["code"],
);
output += insert(
  "nusavari_profiles",
  [
    "run_id",
    "year",
    "cluster",
    "member_count",
    "description",
    "medoid_code",
    "pph_mean",
    ...features,
  ],
  d.profiles.map((p) => [
    run,
    p.year,
    p.cluster,
    p.count,
    p.description,
    p.medoidCode,
    p.pphMean,
    ...p.values,
  ]),
  ["run_id", "year", "cluster"],
);
output += insert(
  "nusavari_observations",
  [
    "run_id",
    "year",
    "code",
    "cluster",
    "raw_cluster",
    "pph",
    "is_medoid",
    "silhouette",
    ...features,
  ],
  d.observations.map((r) => [
    run,
    r.year,
    r.code,
    r.cluster,
    r.rawCluster,
    r.pph,
    r.isMedoid,
    r.silhouette,
    ...r.values,
  ]),
  ["run_id", "year", "code"],
);
output += insert(
  "nusavari_metrics",
  [
    "run_id",
    "year",
    "n_obs",
    "k",
    "silhouette",
    "ari_mean",
    "dbi",
    "chi",
    "best_seed",
    "best_cost",
    "n_seeds",
  ],
  d.metrics.map((m) => [
    run,
    m.Tahun,
    m.N,
    m.K_Final,
    m.Silhouette,
    m.ARI_Mean_50,
    m.DBI,
    m.CHI,
    m.Best_Seed,
    m.Best_Cost,
    m.N_Seeds,
  ]),
  ["run_id", "year"],
);
output += "commit;\n";
await writeFile(new URL("supabase/02_seed.sql", root), output);
console.log(
  `Seed siap: ${d.regions.length} wilayah, ${d.observations.length} observasi, ${d.profiles.length} profil, ${d.metrics.length} metrik tahunan.`,
);
