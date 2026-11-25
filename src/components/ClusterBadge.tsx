import type { CSSProperties } from "react";
import { COLORS } from "../lib/research";
export const clusterStyle = (cluster: number | null): CSSProperties =>
  ({ "--cluster-color": COLORS[cluster ?? "none"] }) as CSSProperties;
export function ClusterBadge({
  cluster,
  short = false,
}: {
  cluster: number | null;
  short?: boolean;
}) {
  return (
    <span className="badge" style={clusterStyle(cluster)}>
      <span className="legend-dot" />
      {cluster === null
        ? short
          ? "—"
          : "Tidak dianalisis"
        : short
          ? `K${cluster}`
          : `Klaster ${cluster}`}
    </span>
  );
}
