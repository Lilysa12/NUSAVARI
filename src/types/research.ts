export type Year = 2021 | 2022 | 2023 | 2024 | 2025;
export type ClusterId = 1 | 2 | 3 | 4;
export interface Region {
  code: string;
  name: string;
  displayName: string;
  province: string;
}
export interface Observation {
  code: string;
  year: Year;
  cluster: ClusterId;
  rawCluster: number;
  pph: number | null;
  isMedoid: boolean;
  silhouette: number;
  values: number[];
}
export interface ClusterProfile {
  year: Year;
  cluster: ClusterId;
  count: number;
  description: string;
  values: number[];
  medoidCode: string;
  medoidName: string;
  medoidProvince: string;
  pphMean: number;
}
export interface AnnualMetric {
  Tahun: Year;
  N: number;
  K_Final: number;
  Silhouette: number;
  ARI_Mean_50: number;
  ARI_Median_50?: number;
  ARI_Min_50?: number;
  DBI: number;
  CHI: number;
  Best_Seed: number;
  Best_Cost: number;
  N_Seeds: number;
}
export interface ResearchDataset {
  meta: {
    runId: string;
    years: Year[];
    features: string[];
    units: string;
    boundary: string;
    source: string;
    colors: Record<string, string>;
    sha256?: Record<string, string>;
  };
  regions: Region[];
  observations: Observation[];
  profiles: ClusterProfile[];
  metrics: AnnualMetric[];
}
export interface RegionRow extends Region {
  year: Year;
  cluster: ClusterId | null;
  rawCluster: number | null;
  pph: number | null;
  isMedoid: boolean;
  values: (number | null)[];
  status: string;
  profile: string;
  reason: string;
}
export interface Filters {
  province?: string;
  cluster?: string;
  query?: string;
}
