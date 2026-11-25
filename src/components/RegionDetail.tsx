import * as Dialog from "@radix-ui/react-dialog";
import {
  YEARS,
  formatNumber as fmt,
  type ResearchModel,
} from "../lib/research";
import type { Year } from "../types/research";
import { ClusterBadge } from "./ClusterBadge";
import { Icon } from "./Icon";
export function RegionDetail({
  model,
  year,
  code,
  onClose,
  restoreFocus,
}: {
  model: ResearchModel;
  year: Year;
  code: string | null;
  onClose: () => void;
  restoreFocus: () => void;
}) {
  const row = code ? model.row(year, code) : null;
  return (
    <Dialog.Root
      open={!!row}
      onOpenChange={(open) => {
        if (!open) onClose();
      }}
    >
      <Dialog.Portal>
        <Dialog.Overlay className="dialog-overlay" />
        <Dialog.Content
          className="region-dialog"
          onCloseAutoFocus={(event) => {
            event.preventDefault();
            restoreFocus();
          }}
        >
          <div className="dialog-header">
            <span className="section-kicker">DETAIL WILAYAH</span>
            <Dialog.Close asChild>
              <button className="icon-button" aria-label="Tutup detail wilayah">
                <Icon name="close" />
              </button>
            </Dialog.Close>
          </div>
          {row && (
            <div className="detail-inner">
              <div className="detail-province">
                <Icon name="pin" />
                {row.province} · {row.code}
              </div>
              <Dialog.Title asChild>
                <h2>{row.displayName}</h2>
              </Dialog.Title>
              <div className="detail-status">
                <ClusterBadge cluster={row.cluster} />
                <span className="detail-year">Tahun {year}</span>
              </div>
              <Dialog.Description asChild>
                <p className="detail-description">
                  {row.cluster === null ? row.reason : row.profile}
                  {row.isMedoid && (
                    <>
                      <br />
                      <strong>Wilayah perwakilan (medoid) klaster ini.</strong>
                    </>
                  )}
                </p>
              </Dialog.Description>
              <div className="detail-heading">
                <h3>Konsumsi pangan</h3>
                <span>kg/kapita/tahun</span>
              </div>
              <div className="consumption-grid">
                {model.data.meta.features.map((name, i) => (
                  <div className="consumption-item" key={name}>
                    <span>{name}</span>
                    <strong>{fmt(row.values[i], 2)}</strong>
                  </div>
                ))}
              </div>
              <div className="detail-pph">
                <span>Skor Pola Pangan Harapan</span>
                <strong>
                  {fmt(row.pph, 1)}
                  <small>{row.pph === null ? "" : " / 100"}</small>
                </strong>
              </div>
              <div className="detail-heading">
                <h3>Riwayat keanggotaan klaster</h3>
                <span>2021–2025</span>
              </div>
              <div className="history-grid">
                {YEARS.map((y) => (
                  <div
                    key={y}
                    className={`history-item ${year === y ? "current" : ""}`}
                  >
                    <span>{y}</span>
                    <ClusterBadge
                      cluster={model.row(y, row.code).cluster}
                      short
                    />
                  </div>
                ))}
              </div>
              <p className="history-note">
                Perbandingan antartahun bersifat eksploratif. Perubahan label
                tidak otomatis menunjukkan perubahan kualitas konsumsi. “—”
                berarti tidak dianalisis.
              </p>
            </div>
          )}
        </Dialog.Content>
      </Dialog.Portal>
    </Dialog.Root>
  );
}
