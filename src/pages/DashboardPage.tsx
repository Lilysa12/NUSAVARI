import { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import type { PageProps } from "../App";
import { Card } from "../components/ui/card";
import { Icon } from "../components/Icon";
import { ClusterBadge, clusterStyle } from "../components/ClusterBadge";
import { IndonesiaMap } from "../components/IndonesiaMap";
import { filterRows, formatNumber as fmt } from "../lib/research";
import { ClusterMembersDialog } from "../components/ClusterMembersDialog";
export function DashboardPage({
  model,
  year,
  openRegion,
  geometry,
}: PageProps & { geometry: string }) {
  const profiles = model.profiles(year),
    rows = model.rows(year);
  const [province, setProvince] = useState(""),
    [cluster, setCluster] = useState(""),
    [profileId, setProfileId] = useState(1),
    [mapReady, setMapReady] = useState(false);
  const hasMissing = rows.some((r) => r.cluster === null);
  const activeCluster =
    cluster === "none"
      ? hasMissing
        ? "none"
        : ""
      : profiles.some((p) => String(p.cluster) === cluster)
        ? cluster
        : "";
  const p = profiles.find((p) => p.cluster === profileId) ?? profiles[0];
  useEffect(() => {
    setCluster("");
  }, [year]);
  const visible = filterRows(rows, { province, cluster: activeCluster }),
    max = Math.ceil(Math.max(...profiles.flatMap((p) => p.values)) / 25) * 25;
  const reset = () => {
    setProvince("");
    setCluster("");
  };
  return (
    <section aria-label="Dashboard">
      <div className="stats-grid">
        <article className="stat-card">
          <div className="stat-top">
            <span>Wilayah dianalisis</span>
            <span className="stat-icon teal">
              <Icon name="pin" />
            </span>
          </div>
          <div className="stat-value">
            <strong>
              {fmt(rows.filter((r) => r.cluster !== null).length)}
            </strong>
            <span>kabupaten/kota</span>
          </div>
          <p>Dari 514 wilayah · cakupan nasional {year}</p>
        </article>
        <article className="stat-card">
          <div className="stat-top">
            <span>Klaster terbentuk</span>
            <span className="stat-icon blue">
              <Icon name="layers" />
            </span>
          </div>
          <div className="stat-value">
            <strong>{profiles.length}</strong>
            <span>kelompok wilayah</span>
          </div>
          <p>K-Medoids · pengelompokan per tahun</p>
        </article>
        <article className="stat-card">
          <div className="stat-top">
            <span>Kelompok pangan</span>
            <span className="stat-icon green">
              <Icon name="leaf" />
            </span>
          </div>
          <div className="stat-value">
            <strong>8</strong>
            <span>variabel konsumsi</span>
          </div>
          <p>Data konsumsi dalam kg/kapita/tahun</p>
        </article>
      </div>
      <div className="explore-grid">
        <Card className="map-panel">
          <div className="panel-heading">
            <div>
              <div className="section-kicker">PERSEBARAN WILAYAH</div>
              <h2>Peta klaster Indonesia</h2>
            </div>
            <span className="small-tag">{year}</span>
          </div>
          <div className="map-filter-row">
            <label className="select-wrap">
              <select
                aria-label="Provinsi pada peta"
                value={province}
                onChange={(e) => setProvince(e.target.value)}
              >
                <option value="">Semua provinsi</option>
                {model.provinces.map((name) => (
                  <option key={name}>{name}</option>
                ))}
              </select>
            </label>
            <label className="select-wrap">
              <select
                aria-label="Klaster pada peta"
                value={activeCluster}
                onChange={(e) => setCluster(e.target.value)}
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
              Reset filter
            </button>
          </div>
          <IndonesiaMap
            model={model}
            year={year}
            geometry={geometry}
            province={province}
            cluster={activeCluster}
            onSelect={openRegion}
            onReadyChange={setMapReady}
          />
          <div className="map-legend" aria-label="Legenda klaster">
            {profiles.map((p) => (
              <button
                key={p.cluster}
                className={`legend-button ${String(p.cluster) === activeCluster ? "active" : ""}`}
                aria-pressed={String(p.cluster) === activeCluster}
                style={clusterStyle(p.cluster)}
                onClick={() =>
                  setCluster(
                    activeCluster === String(p.cluster)
                      ? ""
                      : String(p.cluster),
                  )
                }
              >
                <span className="legend-dot" />
                Klaster {p.cluster}
              </button>
            ))}
            {hasMissing && (
              <button
                className="legend-button"
                style={clusterStyle(null)}
                onClick={() =>
                  setCluster(activeCluster === "none" ? "" : "none")
                }
              >
                <span className="legend-dot" />
                Tidak dianalisis
              </button>
            )}
          </div>
          <div className="map-bottom">
            <span role="status">
              {mapReady ? <>{fmt(visible.length)} wilayah ditampilkan{province && ` · ${province}`}</> : "Peta belum tersedia"}
            </span>
            <span>Batas wilayah: BIG · Sep 2023</span>
          </div>
        </Card>
        <Card className="cluster-panel">
          <div className="panel-heading">
            <div>
              <div className="section-kicker">KENALI POLANYA</div>
              <h2>Ringkasan klaster</h2>
            </div>
            <Icon name="layers" />
          </div>
          <p className="panel-intro">Wilayah berbeda, pola konsumsi serupa.</p>
          <div className="cluster-list">
            {profiles.map((profile) => (
              <article
                key={`${year}-${profile.cluster}`}
                className={`cluster-item ${
                  profile.cluster === p.cluster ? "active" : ""
                }`}
                style={clusterStyle(profile.cluster)}
              >
                <button
                  type="button"
                  className="cluster-select-trigger"
                  aria-label={`Pilih Klaster ${profile.cluster}`}
                  aria-pressed={profile.cluster === p.cluster}
                  onClick={() => setProfileId(profile.cluster)}
                >
                  <span className="cluster-row">
                    <ClusterBadge cluster={profile.cluster} />
                  </span>
                  <span className="cluster-medoid">
                    <Icon name="pin" />
                    {profile.medoidName}
                  </span>
                  <span
                    className="cluster-description"
                    style={{ fontSize: "10px" }}
                  >
                    {profile.description
                      .split(";")[0]
                      .replace("Relatif tinggi:", "Relatif tinggi:")}
                  </span>
                </button>
                <ClusterMembersDialog profile={profile} rows={rows}>
                  <button
                    type="button"
                    className="cluster-members-trigger"
                    aria-label={`Lihat ${fmt(profile.count)} wilayah anggota Klaster ${profile.cluster}`}
                    onClick={(event) => event.stopPropagation()}
                  >
                    <span className="cluster-count">
                      {fmt(profile.count)} wilayah
                    </span>
                    <Icon name="arrow" />
                  </button>
                </ClusterMembersDialog>
              </article>
            ))}
          </div>
          <div className="small-info">
            <Icon name="info" />
            <p>
              Nomor klaster adalah identitas kelompok, bukan peringkat kualitas
              gizi.
            </p>
          </div>
        </Card>
      </div>
      <Card className="profile-panel">
        <div className="panel-heading">
          <div>
            <div className="section-kicker">KARAKTERISTIK KONSUMSI</div>
            <h2>Lebih dekat dengan profil klaster</h2>
            <p className="muted small">
              Rata-rata seluruh anggota klaster secara nasional pada tahun
              terpilih.
            </p>
          </div>
          <label className="select-wrap profile-select">
            <select
              aria-label="Pilih profil klaster"
              value={p.cluster}
              onChange={(e) => setProfileId(Number(e.target.value))}
            >
              {profiles.map((p) => (
                <option key={p.cluster} value={p.cluster}>
                  Klaster {p.cluster}
                </option>
              ))}
            </select>
          </label>
        </div>
        <div className="profile-body">
          <div className="profile-chart">
            <div className="chart-caption">
              <span>Rata-rata konsumsi per kelompok pangan</span>
              <span>kg/kapita/tahun</span>
            </div>
            <div className="bar-chart" role="list">
              {model.data.meta.features.map((name, i) => (
                <div
                  key={name}
                  className="bar-row"
                  role="listitem"
                  aria-label={`${name}: ${fmt(p.values[i], 2)} kg per kapita per tahun`}
                >
                  <span className="bar-label">{name}</span>
                  <div className="bar-track" aria-hidden="true">
                    <div
                      className="bar-fill"
                      style={{
                        ...clusterStyle(p.cluster),
                        width: `${(p.values[i] / max) * 100}%`,
                      }}
                      title={`${fmt(p.values[i], 2)} kg/kapita/tahun`}
                    />
                  </div>
                  <span className="bar-value">{fmt(p.values[i], 2)}</span>
                </div>
              ))}
            </div>
            <div className="chart-axis" aria-hidden="true">
              <span>0</span>
              <span>{fmt(max / 2)}</span>
              <span>{fmt(max)}</span>
            </div>
          </div>
          <div className="profile-summary">
            <ClusterBadge cluster={p.cluster} />
            <p className="profile-description">{p.description}.</p>
            <dl className="profile-facts">
              <div>
                <dt>Wilayah perwakilan (medoid)</dt>
                <dd>
                  {p.medoidName}
                  <small>{p.medoidProvince}</small>
                </dd>
              </div>
              <div>
                <dt>Anggota klaster</dt>
                <dd>
                  {fmt(p.count)} wilayah<small>Cakupan nasional · {year}</small>
                </dd>
              </div>
            </dl>
            <div className="pph-box">
              <div className="pph-top">
                <span>Rata-rata skor PPH</span>
                <strong>
                  {fmt(p.pphMean, 1)}
                  <small> / 100</small>
                </strong>
              </div>
              <div className="pph-track">
                <span
                  style={{ width: `${Math.min(100, Math.max(0, p.pphMean))}%` }}
                />
              </div>
              <div className="pph-note">
                Indikator pendukung interpretasi klaster.
              </div>
            </div>
          </div>
        </div>
      </Card>
      <div className="bottom-callout">
        <div>
          <Icon name="table" />
          <span>Ingin melihat data wilayah tertentu?</span>
        </div>
        <Link className="text-link" to="/data">
          Jelajahi data wilayah
          <Icon name="arrow" />
        </Link>
      </div>
    </section>
  );
}
