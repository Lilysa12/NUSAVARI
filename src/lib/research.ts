import type {
  ResearchDataset,
  Year,
  RegionRow,
  Filters,
} from "../types/research";
export const RUN_ID = "20261106_133059_388237";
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
    d.metrics.length !== 5 ||
    d.meta.features?.length !== 8
  )
    fail("jumlah baris tidak sesuai hasil final");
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
      !Number.isInteger(r.rawCluster) ||
      typeof r.isMedoid !== "boolean" ||
      r.values?.length !== 8 ||
      r.values.some((v) => !Number.isFinite(v) || v < 0) ||
      r.pph === null ||
      !Number.isFinite(r.pph) ||
      r.pph < 0 ||
      r.pph > 100 ||
      !Number.isFinite(r.silhouette) ||
      r.silhouette < -1 ||
      r.silhouette > 1
    )
      fail("nilai/duplikasi observasi");
    keys.add(key);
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
export function csvCell(value: unknown) {
  if (value === null || value === undefined) return "";
  let s = String(value);
  if (typeof value === "string" && /^[=+\-@\t\r]/.test(s)) s = "'" + s;
  return /[",\r\n]/.test(s) ? '"' + s.replace(/"/g, '""') + '"' : s;
}
export function toCsv(rows: RegionRow[], features: string[]) {
  const header = [
    "Tahun",
    "Kode_Wilayah",
    "Kabupaten_Kota",
    "Provinsi",
    "Klaster_Aligned",
    "Klaster_Asli",
    "Skor_PPH",
    "Status_Analisis",
    "Medoid",
    ...features.map((f) => `${f} (kg/kapita/tahun)`),
  ];
  return (
    "\uFEFF" +
    [
      header,
      ...rows.map((r) => [
        r.year,
        r.code,
        r.displayName,
        r.province,
        r.cluster,
        r.rawCluster,
        r.pph,
        r.status,
        r.isMedoid ? "Ya" : "Tidak",
        ...r.values,
      ]),
    ]
      .map((r) => r.map(csvCell).join(","))
      .join("\r\n") +
    "\r\n"
  );
}
