import { useEffect, useState } from "react";
import type { PageProps } from "../App";
import { Card } from "../components/ui/card";
import { Button } from "../components/ui/button";
import { Icon } from "../components/Icon";
import { ClusterBadge } from "../components/ClusterBadge";
import { filterRows, formatNumber as fmt } from "../lib/research";
const PAGE_SIZE = 12;
export function DataPage({ model, year, openRegion }: PageProps) {
  const [query, setQuery] = useState(""),
    [province, setProvince] = useState(""),
    [cluster, setCluster] = useState(""),
    [page, setPage] = useState(1),
    [notice, setNotice] = useState(""),
    [downloading, setDownloading] = useState<"xlsx" | "csv" | null>(null);
  const all = model.rows(year),
    profiles = model.profiles(year),
    hasMissing = all.some((r) => r.cluster === null);
  const activeCluster =
    cluster === "none"
      ? hasMissing
        ? "none"
        : ""
      : profiles.some((p) => String(p.cluster) === cluster)
        ? cluster
        : "";
  const rows = filterRows(all, { query, province, cluster: activeCluster }),
    pages = Math.max(1, Math.ceil(rows.length / PAGE_SIZE)),
    current = Math.min(page, pages),
    offset = (current - 1) * PAGE_SIZE,
    visible = rows.slice(offset, offset + PAGE_SIZE);
  useEffect(() => {
    setPage(1);
    setCluster("");
  }, [year]);
  useEffect(() => {
    if (!notice) return;
    const timer = setTimeout(() => setNotice(""), 3500);
    return () => clearTimeout(timer);
  }, [notice]);
  const reset = () => {
    setQuery("");
    setProvince("");
    setCluster("");
    setPage(1);
  };
  const download = async (format: "xlsx" | "csv") => {
    if (!rows.length || downloading) return;
    setDownloading(format);
    setNotice("");
    try {
      const blob = format === "xlsx"
        ? new Blob([await (await import("../lib/excel")).toXlsx(rows, model.data.meta.features)], {
            type: "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet",
          })
        : new Blob([(await import("../lib/csv")).toCsv(rows, model.data.meta.features)], {
            type: "text/csv;charset=utf-8",
          });
      const url = URL.createObjectURL(blob);
      const link = document.createElement("a");
      try {
        link.href = url;
        link.download = `NUSAVARI_data_wilayah_${year}.${format}`;
        document.body.appendChild(link);
        link.click();
      } finally {
        link.remove();
        setTimeout(() => URL.revokeObjectURL(url), 1000);
      }
      setNotice(`${fmt(rows.length)} baris data diunduh dalam ${format.toUpperCase()} sesuai filter.`);
    } catch {
      setNotice(`File ${format.toUpperCase()} gagal dibuat. Silakan coba lagi.`);
    } finally {
      setDownloading(null);
    }
  };
  return (
    <section aria-label="Data Wilayah">
      <Card className="data-panel">
        <div className="panel-heading">
          <div>
            <div className="section-kicker">DATA HASIL PENELITIAN</div>
            <h2>Temukan wilayahmu</h2>
            <p className="muted small">
              Cari kabupaten/kota dan lihat pola konsumsi pangannya.
            </p>
          </div>
          <div className="download-actions">
            <Button
              variant="primary"
              disabled={!rows.length || downloading !== null}
              aria-busy={downloading === "xlsx"}
              onClick={() => download("xlsx")}
            >
              <Icon name="download" />
              {downloading === "xlsx" ? "Menyiapkan…" : "Unduh XLSX"}
            </Button>
            <Button
              disabled={!rows.length || downloading !== null}
              aria-busy={downloading === "csv"}
              onClick={() => download("csv")}
            >
              <Icon name="download" />
              {downloading === "csv" ? "Menyiapkan…" : "Unduh CSV"}
            </Button>
          </div>
        </div>
        <div className="table-filters">
          <label className="search-field">
            <Icon name="search" />
            <input
              aria-label="Cari kabupaten atau kota"
              type="search"
              placeholder="Cari nama kabupaten/kota…"
              value={query}
              onChange={(e) => {
                setQuery(e.target.value);
                setPage(1);
              }}
            />
          </label>
          <label className="select-wrap">
            <select
              aria-label="Provinsi pada tabel"
              value={province}
              onChange={(e) => {
                setProvince(e.target.value);
                setPage(1);
              }}
            >
              <option value="">Semua provinsi</option>
              {model.provinces.map((p) => (
                <option key={p}>{p}</option>
              ))}
            </select>
          </label>
          <label className="select-wrap">
            <select
              aria-label="Klaster pada tabel"
              value={activeCluster}
              onChange={(e) => {
                setCluster(e.target.value);
                setPage(1);
              }}
            >
              <option value="">Semua klaster</option>
              {profiles.map((p) => (
                <option key={p.cluster} value={p.cluster}>
                  Klaster {p.cluster}
                </option>
              ))}
              {hasMissing && <option value="none">Tidak dianalisis</option>}
            </select>
          </label>
          <button className="text-button" onClick={reset}>
            Reset
          </button>
        </div>
        <div className="filter-note" role="status">
          {fmt(rows.length)} wilayah · tahun {year}
          {province && ` · ${province}`}
          {activeCluster &&
            ` · ${activeCluster === "none" ? "Tidak dianalisis" : "Klaster " + activeCluster}`}
        </div>
        <div className="table-scroll">
          <table>
            <thead>
              <tr>
                <th scope="col">Kabupaten / Kota</th>
                <th scope="col">Provinsi</th>
                <th scope="col">Klaster</th>
                <th scope="col">Skor PPH</th>
                <th scope="col">
                  <span className="sr-only">Detail wilayah</span>
                </th>
              </tr>
            </thead>
            <tbody>
              {visible.map((r) => (
                <tr key={r.code}>
                  <td>
                    {r.displayName}
                    {r.isMedoid && (
                      <span className="medoid-tag">
                        <Icon name="star" />
                        Medoid
                      </span>
                    )}
                    <span className="region-code">Kode wilayah {r.code}</span>
                  </td>
                  <td>{r.province}</td>
                  <td>
                    <ClusterBadge cluster={r.cluster} />
                  </td>
                  <td>{fmt(r.pph, 1)}</td>
                  <td>
                    <button
                      className="detail-link"
                      aria-label={`Lihat detail ${r.displayName}`}
                      onClick={() => openRegion(r.code)}
                    >
                      Lihat detail
                      <Icon name="arrow" />
                    </button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
        {!rows.length && (
          <div className="empty-state">
            <Icon name="search" />
            <h3>Wilayah tidak ditemukan</h3>
            <p>Coba kata kunci lain atau reset filter pencarian.</p>
            <Button onClick={reset}>Reset pencarian</Button>
          </div>
        )}
        <div className="table-pagination">
          <span>
            {rows.length
              ? `Menampilkan ${offset + 1}–${offset + visible.length} dari ${fmt(rows.length)} wilayah`
              : "0 wilayah"}
          </span>
          <div>
            <Button
              size="small"
              disabled={current === 1}
              onClick={() => setPage(current - 1)}
            >
              Sebelumnya
            </Button>
            <span className="page-number">
              {current} / {pages}
            </span>
            <Button
              size="small"
              disabled={current === pages}
              onClick={() => setPage(current + 1)}
            >
              Berikutnya
            </Button>
          </div>
        </div>
      </Card>
      <div className="small-info data-note">
        <Icon name="info" />
        <p>
          PPH merupakan indikator pendukung. Nilai yang tidak tersedia ditulis
          “—”; wilayah yang tidak dianalisis ditandai abu-abu.
        </p>
      </div>
      {notice && (
        <div className="toast" role="status">
          {notice}
        </div>
      )}
    </section>
  );
}
