import { useEffect, useMemo, useRef, useState } from "react";
import {
  COLORS,
  filterRows,
  formatNumber as fmt,
  type ResearchModel,
} from "../lib/research";
import type { Year } from "../types/research";
import { ClusterBadge } from "./ClusterBadge";
import { Icon } from "./Icon";
import { validateGeometry } from "../lib/geometry";
import { Button } from "./ui/button";
interface Props {
  model: ResearchModel;
  year: Year;
  geometry: string;
  province: string;
  cluster: string;
  onSelect: (code: string) => void;
  onReadyChange: (ready: boolean) => void;
}
type View = [number, number, number, number];
export function IndonesiaMap({
  model,
  year,
  geometry,
  province,
  cluster,
  onSelect,
  onReadyChange,
}: Props) {
  const mount = useRef<HTMLDivElement>(null),
    area = useRef<HTMLDivElement>(null),
    svg = useRef<SVGSVGElement | null>(null),
    paths = useRef<SVGPathElement[]>([]),
    view = useRef<View>([0, 0, 1000, 415]);
  const [error, setError] = useState<string | null>(null);
  const [tooltip, setTooltip] = useState<{
    code: string;
    x: number;
    y: number;
  } | null>(null);
  const rows = useMemo(() => model.rows(year), [model, year]);
  const visible = useMemo(
    () => new Set(filterRows(rows, { province, cluster }).map((r) => r.code)),
    [rows, province, cluster],
  );
  const latest = useRef({ year, visible, onSelect });
  latest.current = { year, visible, onSelect };
  function applyView() {
    svg.current?.setAttribute("viewBox", view.current.join(" "));
    const labels = svg.current?.querySelector<SVGGElement>("#island-labels");
    if (labels) labels.style.display = view.current[2] < 550 ? "none" : "";
  }
  function zoom(factor: number) {
    const [x, y, w, h] = view.current,
      nw = Math.max(70, Math.min(1000, w * factor)),
      nh = (nw * 415) / 1000;
    view.current = [x + (w - nw) / 2, y + (h - nh) / 2, nw, nh];
    applyView();
  }
  function fit(provinceName = "") {
    try {
      if (!provinceName) {
        view.current = [0, 0, 1000, 415];
        applyView();
        return;
      }
      const bounds = paths.current
        .filter(
          (p) =>
            model.regions.get(p.dataset.code ?? "")?.province === provinceName,
        )
        .map((p) => p.getBBox())
        .filter((b) => b.width > 0);
      if (!bounds.length) return;
      const x = Math.min(...bounds.map((b) => b.x)),
        y = Math.min(...bounds.map((b) => b.y)),
        r = Math.max(...bounds.map((b) => b.x + b.width)),
        b = Math.max(...bounds.map((b) => b.y + b.height));
      const w = Math.max(70, (r - x) * 1.22, ((b - y) * 1.22 * 1000) / 415),
        h = (w * 415) / 1000;
      view.current = [(x + r - w) / 2, (y + b - h) / 2, w, h];
      applyView();
    } catch (error) {
      svg.current?.remove();
      svg.current = null;
      paths.current = [];
      onReadyChange(false);
      setTooltip(null);
      setError(error instanceof Error ? error.message : "Peta belum dapat ditampilkan.");
    }
  }
  useEffect(() => {
    onReadyChange(false);
    setError(null);
    let element: SVGSVGElement;
    try {
      element = document.importNode(
        validateGeometry(geometry, model.regions.keys()),
        true,
      );
    } catch (error) {
      svg.current = null;
      paths.current = [];
      mount.current?.replaceChildren();
      setError(error instanceof Error ? error.message : "Peta belum dapat ditampilkan.");
      return;
    }
    try {
      svg.current = element;
      if (!mount.current) throw new Error("Area peta belum tersedia.");
      mount.current.replaceChildren(element);
      paths.current = [
        ...element.querySelectorAll<SVGPathElement>("path[data-code]"),
      ];
      const labels = document.createElementNS("http://www.w3.org/2000/svg", "g");
      labels.id = "island-labels";
      const islands: [string, number, number][] = [
        ["SUMATERA", 155, 130],
        ["JAWA", 332, 335],
        ["KALIMANTAN", 443, 135],
        ["SULAWESI", 610, 180],
        ["PAPUA", 880, 216],
        ["MALUKU", 742, 185],
        ["BALI & NUSA TENGGARA", 544, 370],
      ];
      for (const [name, x, y] of islands) {
        const t = document.createElementNS("http://www.w3.org/2000/svg", "text");
        t.textContent = name;
        t.setAttribute("x", String(x));
        t.setAttribute("y", String(y));
        t.setAttribute("class", "map-island-label");
        t.setAttribute("text-anchor", "middle");
        labels.append(t);
      }
      element.append(labels);
      let drag: {
        x: number;
        y: number;
        view: View;
        moved: boolean;
        code: string | null;
      } | null = null;
      const move = (event: PointerEvent) => {
        if (drag) {
          const scale = drag.view[2] / element.getBoundingClientRect().width,
            dx = event.clientX - drag.x,
            dy = event.clientY - drag.y;
          drag.moved = drag.moved || Math.hypot(dx, dy) > 4;
          view.current = [
            Math.max(-200, Math.min(1000, drag.view[0] - dx * scale)),
            Math.max(-200, Math.min(415, drag.view[1] - dy * scale)),
            drag.view[2],
            drag.view[3],
          ];
          applyView();
          return;
        }
        const path = (event.target as Element).closest<SVGPathElement>(
            "path[data-code]",
          ),
          code = path?.dataset.code;
        if (!code || !latest.current.visible.has(code)) {
          setTooltip(null);
          return;
        }
        const rect = area.current!.getBoundingClientRect();
        setTooltip({
          code,
          x: Math.max(
            7,
            Math.min(event.clientX - rect.left + 14, rect.width - 220),
          ),
          y: Math.max(
            7,
            Math.min(event.clientY - rect.top + 14, rect.height - 145),
          ),
        });
      };
      const down = (event: PointerEvent) => {
        if (event.button !== 0) return;
        const code = (event.target as Element).closest<SVGPathElement>(
          "path[data-code]",
        )?.dataset.code;
        drag = {
          x: event.clientX,
          y: event.clientY,
          view: [...view.current],
          moved: false,
          code: code && latest.current.visible.has(code) ? code : null,
        };
        element.setPointerCapture(event.pointerId);
        mount.current?.classList.add("dragging");
        setTooltip(null);
      };
      const end = (event: PointerEvent) => {
        const previous = drag;
        drag = null;
        mount.current?.classList.remove("dragging");
        if (element.hasPointerCapture(event.pointerId))
          element.releasePointerCapture(event.pointerId);
        if (
          previous &&
          !previous.moved &&
          previous.code &&
          event.type === "pointerup"
        ) {
          paths.current.forEach((p) =>
            p.classList.toggle("selected", p.dataset.code === previous.code),
          );
          latest.current.onSelect(previous.code);
        }
      };
      const leave = () => setTooltip(null);
      element.addEventListener("pointermove", move);
      element.addEventListener("pointerdown", down);
      element.addEventListener("pointerup", end);
      element.addEventListener("pointercancel", end);
      element.addEventListener("pointerleave", leave);
      applyView();
      onReadyChange(true);
      return () => {
        onReadyChange(false);
        svg.current = null;
        paths.current = [];
        element.removeEventListener("pointermove", move);
        element.removeEventListener("pointerdown", down);
        element.removeEventListener("pointerup", end);
        element.removeEventListener("pointercancel", end);
        element.removeEventListener("pointerleave", leave);
        element.remove();
      };
    } catch (error) {
      element.remove();
      svg.current = null;
      paths.current = [];
      onReadyChange(false);
      setError(error instanceof Error ? error.message : "Peta belum dapat ditampilkan.");
    }
  }, [geometry, model, onReadyChange]);
  useEffect(() => {
    setTooltip(null);
    for (const path of paths.current) {
      const code = path.dataset.code ?? "",
        row = model.row(year, code),
        active = visible.has(code);
      path.setAttribute(
        "fill",
        active ? COLORS[row.cluster ?? "none"] : "#203247",
      );
      path.style.opacity = active ? "0.94" : "0.17";
      path.setAttribute(
        "aria-label",
        `${row.displayName}, ${row.province}, ${row.cluster === null ? "tidak dianalisis" : "klaster " + row.cluster}`,
      );
    }
  }, [model, year, visible, geometry]);
  useEffect(() => {
    fit(province);
  }, [province, geometry]);
  const row = tooltip ? model.row(year, tooltip.code) : null;
  return (
    <div ref={area} className="map-area">
      {error && (
        <div className="load-state" style={{ position: "absolute", inset: 0, minHeight: 0, zIndex: 2 }} role="alert">
          <p>{error}</p>
          <Button variant="primary" onClick={() => window.location.reload()}>
            Coba lagi
          </Button>
        </div>
      )}
      <div className="map-grid" hidden={!!error} />
      <div className="map-mount" ref={mount} hidden={!!error} />
      <div className="map-controls" style={error ? { display: "none" } : undefined}>
        <button
          className="map-control"
          aria-label="Perbesar peta"
          onClick={() => zoom(0.7)}
        >
          <Icon name="plus" />
        </button>
        <button
          className="map-control"
          aria-label="Perkecil peta"
          onClick={() => zoom(1 / 0.7)}
        >
          <Icon name="minus" />
        </button>
        <button
          className="map-control"
          aria-label="Tampilkan seluruh Indonesia"
          onClick={() => fit()}
        >
          <Icon name="expand" />
        </button>
      </div>
      {tooltip && row && (
        <div
          className="map-tooltip"
          style={{ left: tooltip.x, top: tooltip.y }}
        >
          <strong>{row.displayName}</strong>
          <div className="tooltip-province">{row.province}</div>
          <ClusterBadge cluster={row.cluster} />
          <div className="tooltip-data">
            <span>Skor PPH</span>
            <span>{fmt(row.pph, 1)}</span>
          </div>
        </div>
      )}
      <span className="map-hint" style={error ? { display: "none" } : undefined}>
        Geser untuk menjelajah · klik wilayah untuk detail
      </span>
    </div>
  );
}
