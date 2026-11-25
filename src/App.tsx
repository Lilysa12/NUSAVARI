import { useMemo, useRef, useState, useEffect, useCallback } from "react";
import {
  HashRouter,
  NavLink,
  Link,
  Route,
  Routes,
  useLocation,
} from "react-router-dom";
import { useResearch } from "./hooks/useResearch";
import {
  createResearchModel,
  assetUrl,
  YEARS,
  type ResearchModel,
} from "./lib/research";
import type { ResearchDataset, Year } from "./types/research";
import { Button } from "./components/ui/button";
import { Icon } from "./components/Icon";
import { RegionDetail } from "./components/RegionDetail";
import { DashboardPage } from "./pages/DashboardPage";
import { DataPage } from "./pages/DataPage";
import { AboutPage } from "./pages/AboutPage";

export interface PageProps {
  model: ResearchModel;
  year: Year;
  openRegion: (code: string) => void;
}

const nav = [
  { to: "/", label: "Dashboard", icon: "grid" },
  { to: "/data", label: "Data Wilayah", icon: "table" },
  { to: "/tentang", label: "Tentang Penelitian", icon: "info" },
] as const;

function Shell({
  data,
  geometry,
}: {
  data: ResearchDataset;
  geometry: string;
}) {
  const model = useMemo(() => createResearchModel(data), [data]);
  const [year, setYear] = useState<Year>(2025),
    [selected, setSelected] = useState<string | null>(null),
    [menu, setMenu] = useState(false);
  const focus = useRef<HTMLElement | null>(null),
    location = useLocation();

  const route =
    location.pathname === "/data"
      ? "data"
      : location.pathname === "/tentang"
        ? "tentang"
        : "dashboard";

  const copy = {
    dashboard: [
      "EKSPLORASI PANGAN NUSANTARA",
      "Pola konsumsi, dalam satu peta.",
      "Jelajahi kemiripan pola konsumsi pangan antarkabupaten/kota di Indonesia.",
    ],
    data: [
      "JELAJAHI HASIL PENELITIAN",
      "Setiap wilayah punya cerita.",
      "Telusuri data konsumsi, keanggotaan klaster, dan skor PPH wilayah pilihanmu.",
    ],
    tentang: [
      "TENTANG NUSAVARI",
      "Mengenal pola, memahami data.",
      "Latar belakang, metode, dan catatan untuk membaca hasil penelitian.",
    ],
  }[route];

  useEffect(() => {
    document.title = `${route === "dashboard" ? "Peta Klaster" : route === "data" ? "Data Wilayah" : "Tentang Penelitian"} — NUSAVARI`;
    window.scrollTo(0, 0);
  }, [route]);

  const openRegion = useCallback((code: string) => {
    focus.current = document.activeElement as HTMLElement | null;
    setSelected(code);
  }, []);

  const props = { model, year, openRegion };

  return (
    <>
      <a
        className="skip-link"
        href="#main-content"
        onClick={(event) => {
          event.preventDefault();
          document.getElementById("main-content")?.focus();
        }}
      >
        Langsung ke konten
      </a>
      <header className="site-header">
        <div className="header-inner">
          <Link to="/" className="brand" aria-label="NUSAVARI, beranda">
            <img
              src={assetUrl("assets/brand-logo.png")}
              alt="NUSAVARI — Memetakan Variasi Pangan Nusantara"
              width="210"
              height="45"
            />
          </Link>
          <nav
            id="main-nav"
            className={`main-nav ${menu ? "open" : ""}`}
            aria-label="Navigasi utama"
          >
            {nav.map((n) => (
              <NavLink
                key={n.to}
                to={n.to}
                end={n.to === "/"}
                className={({ isActive }) =>
                  `nav-item ${isActive ? "active" : ""}`
                }
                onClick={() => setMenu(false)}
              >
                <Icon name={n.icon} />
                {n.label}
              </NavLink>
            ))}
          </nav>
          <div className="header-right">
            <span className="public-label">
              <b />
              Akses publik
            </span>
            <button
              className="icon-button menu-toggle"
              aria-label={menu ? "Tutup navigasi" : "Buka navigasi"}
              aria-controls="main-nav"
              aria-expanded={menu}
              onClick={() => setMenu(!menu)}
            >
              <Icon name={menu ? "close" : "menu"} />
            </button>
          </div>
        </div>
      </header>
      <main id="main-content" tabIndex={-1} className="main-wrap">
        <div className="page-heading">
          <div>
            <div className="eyebrow">
              <b />
              {copy[0]}
            </div>
            <h1>{copy[1]}</h1>
            <p>{copy[2]}</p>
          </div>
          {route !== "tentang" && (
            <label className="year-control">
              <Icon name="calendar" />
              <span>
                Tahun analisis
                <select
                  aria-label="Tahun analisis"
                  value={year}
                  onChange={(e) => {
                    setYear(Number(e.target.value) as Year);
                    setSelected(null);
                  }}
                >
                  {[...YEARS].reverse().map((y) => (
                    <option key={y}>{y}</option>
                  ))}
                </select>
              </span>
            </label>
          )}
        </div>
        <Routes>
          <Route
            path="/"
            element={<DashboardPage {...props} geometry={geometry} />}
          />
          <Route path="/data" element={<DataPage {...props} />} />
          <Route path="/tentang" element={<AboutPage model={model} />} />
          <Route
            path="*"
            element={<DashboardPage {...props} geometry={geometry} />}
          />
        </Routes>
      </main>
      <footer className="site-footer">
        <div>
          <img
            src={assetUrl("assets/brand-icon.png")}
            width="30"
            height="30"
            alt=""
          />
          <span>
            <strong>NUSAVARI</strong>
            <small>Memetakan Variasi Pangan Nusantara</small>
          </span>
        </div>
        <p>Data 2021–2025 · Dashboard penelitian K-Medoids</p>
        <Link to="/tentang">
          Tentang data
          <Icon name="arrow" />
        </Link>
      </footer>
      <RegionDetail
        model={model}
        year={year}
        code={selected}
        onClose={() => setSelected(null)}
        restoreFocus={() => {
          if (focus.current?.isConnected) focus.current.focus();
          else document.getElementById("main-content")?.focus();
        }}
      />
    </>
  );
}

export default function App() {
  const { result, error, retry } = useResearch();

  if (!result)
    return (
      <main className="load-state">
        <img
          src={assetUrl("assets/brand-logo.png")}
          width="230"
          alt="NUSAVARI"
        />
        {error ? (
          <>
            <h1>Data belum dapat dimuat</h1>
            <p role="alert">
              {import.meta.env.DEV
                ? error
                : "Periksa koneksi, lalu coba muat ulang data penelitian."}
            </p>
            <Button variant="primary" onClick={retry}>
              Coba lagi
            </Button>
          </>
        ) : (
          <>
            <span className="spinner" />
            <h1>Menyiapkan peta pangan Nusantara</h1>
            <p role="status">Memuat hasil penelitian dan geometri wilayah…</p>
          </>
        )}
      </main>
    );

  return (
    <HashRouter>
      <Shell data={result.data} geometry={result.geometry} />
    </HashRouter>
  );
}