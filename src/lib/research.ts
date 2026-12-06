import type {
  ResearchDataset,
  Year,
  RegionRow,
  Filters,
} from "../types/research";
export const RUN_ID = "20261206_184353_230325";
export const YEARS: Year[] = [2021, 2022, 2023, 2024, 2025];
export const COLORS: Record<string, string> = {
  1: "#0072B2",
  2: "#E69F00",
  3: "#009E73",
  4: "#CC79A7",
  none: "#64748B",
};
export const FEATURE_KEYS = [
  "padi_padian",
  "umbi_umbian",
  "pangan_hewani",
  "minyak_lemak",
  "buah_biji_berminyak",
  "kacang_kacangan",
  "gula",
  "sayur_buah",
] as const;
export const FEATURE_NAMES = [
  "Padi-padian",
  "Umbi-umbian",
  "Pangan hewani",
  "Minyak dan lemak",
  "Buah/biji berminyak",
  "Kacang-kacangan",
  "Gula",
  "Sayur dan buah",
] as const;
const finiteInRange = (
  value: unknown,
  min: number,
  max = Infinity,
): value is number =>
  typeof value === "number" &&
  Number.isFinite(value) &&
  value >= min &&
  value <= max;
const consumptionValues = (values: unknown): values is number[] =>
  Array.isArray(values) &&
  values.length === FEATURE_KEYS.length &&
  Array.from(values).every((value) => finiteInRange(value, 0));
const EXPECTED_N = [513, 513, 514, 514, 514];
const EXPECTED_LABELS = [
  [1, 2, 3, 4],
  [1, 2, 3, 4],
  [1, 3],
  [1, 3, 4],
  [1, 2, 3, 4],
];
const normalized = (value: unknown) =>
  String(value ?? "")
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .toLowerCase()
    .trim();
export const formatNumber = (value: number | null | undefined, digits = 0) =>
  value == null
    ? "—"
    : value.toLocaleString("id-ID", {
        minimumFractionDigits: digits,
        maximumFractionDigits: digits,
      });
export const assetUrl = (path: string) => `${import.meta.env.BASE_URL}${path}`;
export function validateResearch(input: unknown): ResearchDataset {
  const d = input as ResearchDataset;
  const fail = (message: string): never => {
    throw new Error(`Data penelitian tidak valid: ${message}`);
  };
  if (!d || d.meta?.runId !== RUN_ID) fail("run berbeda dari hasil final");
  if (
    !Array.isArray(d.regions) ||
    d.regions.length !== 514 ||
    !Array.isArray(d.observations) ||
    d.observations.length !== 2568 ||
    !Array.isArray(d.profiles) ||
    d.profiles.length !== 17 ||
    !Array.isArray(d.metrics) ||
    d.metrics.length !== 5
  )
    fail("jumlah baris tidak sesuai hasil final");
  if (
    !Array.isArray(d.meta.features) ||
    d.meta.features.length !== FEATURE_NAMES.length ||
    FEATURE_NAMES.some((name, index) => d.meta.features[index] !== name)
  )
    fail("nama/urutan fitur pangan berbeda dari data training");
  const regions = new Map(d.regions.map((r) => [r.code, r]));
  if (
    regions.size !== 514 ||
    d.regions.some(
      (r) =>
        !/^\d{4}$/.test(r.code) || !r.name || !r.province || !r.displayName,
    )
  )
    fail("identitas wilayah");
  const keys = new Set<string>();
  for (const r of d.observations) {
    const key = `${r.year}:${r.code}`;
    if (
      keys.has(key) ||
      !regions.has(r.code) ||
      !YEARS.includes(r.year) ||
      !Number.isInteger(r.cluster) ||
      r.cluster < 1 ||
      r.cluster > 4 ||
      !Number.isInteger(r.rawCluster) ||
      r.rawCluster < 1 ||
      r.rawCluster > 8 ||
      typeof r.isMedoid !== "boolean" ||
      !consumptionValues(r.values) ||
      !finiteInRange(r.pph, 0, 100) ||
      !finiteInRange(r.silhouette, -1, 1)
    )
      fail("nilai/duplikasi observasi");
    keys.add(key);
  }
  for (const p of d.profiles) {
    if (
      !YEARS.includes(p.year) ||
      !Number.isInteger(p.cluster) ||
      !Number.isSafeInteger(p.count) ||
      p.count <= 0 ||
      !consumptionValues(p.values) ||
      !finiteInRange(p.pphMean, 0, 100)
    )
      fail("angka profil konsumsi/PPH");
  }
  for (const m of d.metrics) {
    if (
      !YEARS.includes(m.Tahun) ||
      !Number.isSafeInteger(m.N) ||
      m.N <= 0 ||
      !Number.isSafeInteger(m.K_Final) ||
      m.K_Final < 2 ||
      m.K_Final > 8 ||
      !finiteInRange(m.Silhouette, -1, 1) ||
      !finiteInRange(m.ARI_Mean_50, -0.5, 1) ||
      !finiteInRange(m.DBI, 0) ||
      !finiteInRange(m.CHI, 0) ||
      !finiteInRange(m.Best_Cost, 0) ||
      !Number.isSafeInteger(m.Best_Seed) ||
      m.Best_Seed < 0 ||
      !Number.isSafeInteger(m.N_Seeds) ||
      m.N_Seeds <= 0 ||
      ("ARI_Median_50" in m && !finiteInRange(m.ARI_Median_50, -0.5, 1)) ||
      ("ARI_Min_50" in m && !finiteInRange(m.ARI_Min_50, -0.5, 1))
    )
      fail("angka metrik tahunan");
  }
  for (const [i, year] of YEARS.entries()) {
    const observations = d.observations.filter((r) => r.year === year),
      profiles = d.profiles.filter((r) => r.year === year);
    if (
      observations.length !== EXPECTED_N[i] ||
      JSON.stringify(profiles.map((p) => p.cluster).sort()) !==
        JSON.stringify(EXPECTED_LABELS[i])
    )
      fail(`cakupan/label tahun ${year}`);
    const metric = d.metrics.find((m) => m.Tahun === year);
    if (
      d.metrics.filter((m) => m.Tahun === year).length !== 1 ||
      !metric ||
      metric.N !== EXPECTED_N[i] ||
      metric.K_Final !== profiles.length
    )
      fail("metrik tahunan");
    for (const p of profiles) {
      const members = observations.filter((r) => r.cluster === p.cluster),
        medoids = members.filter((r) => r.isMedoid);
      if (
        members.length !== p.count ||
        medoids.length !== 1 ||
        medoids[0].code !== p.medoidCode ||
        p.values?.length !== 8 ||
        !p.description
      )
        fail("anggota/profil/medoid");
      for (let j = 0; j < 8; j++)
        if (
          Math.abs(
            members.reduce((s, r) => s + r.values[j], 0) / p.count -
              p.values[j],
          ) > 1e-6
        )
          fail("rata-rata konsumsi profil");
      if (
        Math.abs(
          members.reduce((s, r) => s + (r.pph ?? 0), 0) / p.count - p.pphMean,
        ) > 1e-6
      )
        fail("rata-rata PPH");
    }
  }
  const missing = YEARS.flatMap((year) =>
    d.regions
      .filter((r) => !keys.has(`${year}:${r.code}`))
      .map((r) => `${year}:${r.name}`),
  );
  if (
    JSON.stringify(missing.sort()) !==
    JSON.stringify(["2021:Lahat", "2022:Pegunungan Bintang"])
  )
    fail("wilayah dikecualikan");
  return d;
}
export function createResearchModel(data: ResearchDataset) {
  const observations = new Map(
    data.observations.map((r) => [`${r.year}:${r.code}`, r]),
  );
  const regions = new Map(data.regions.map((r) => [r.code, r]));
  const profileMap = new Map(
    data.profiles.map((p) => [`${p.year}:${p.cluster}`, p]),
  );
  const profiles = (year: Year) =>
    data.profiles
      .filter((p) => p.year === year)
      .sort((a, b) => a.cluster - b.cluster);
  const row = (year: Year, code: string): RegionRow => {
    const region = regions.get(code);
    if (!region) throw new Error("Wilayah tidak ditemukan");
    const observation = observations.get(`${year}:${code}`);
    return {
      ...region,
      year,
      cluster: null,
      rawCluster: null,
      pph: null,
      isMedoid: false,
      values: data.meta.features.map(() => null),
      ...observation,
      status: observation ? "Dianalisis" : "Tidak dianalisis",
      profile: observation
        ? (profileMap.get(`${year}:${observation.cluster}`)?.description ?? "")
        : "",
      reason: observation
        ? ""
        : region.name === "Lahat"
          ? "Data tahun ini tidak disertakan karena tiga kelompok pangan tidak tersedia."
          : "Data tahun ini tidak disertakan karena skala konsumsi belum dapat dipastikan.",
    };
  };
  return {
    data,
    regions,
    profiles,
    row,
    rows: (year: Year) => data.regions.map((r) => row(year, r.code)),
    provinces: [...new Set(data.regions.map((r) => r.province))].sort((a, b) =>
      a.localeCompare(b, "id"),
    ),
  };
}
export type ResearchModel = ReturnType<typeof createResearchModel>;
export function filterRows(
  rows: RegionRow[],
  { province = "", cluster = "", query = "" }: Filters = {},
) {
  const term = normalized(query);
  return rows.filter(
    (r) =>
      (!province || r.province === province) &&
      (!cluster ||
        (cluster === "none"
          ? r.cluster === null
          : r.cluster === Number(cluster))) &&
      (!term ||
        normalized(`${r.displayName} ${r.province} ${r.code}`).includes(term)),
  );
}
