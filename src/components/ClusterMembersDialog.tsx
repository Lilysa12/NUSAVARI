import * as Dialog from "@radix-ui/react-dialog";
import { useState, type ReactElement } from "react";import { filterRows, formatNumber as fmt } from "../lib/research";
import type { ClusterProfile, RegionRow } from "../types/research";
import { Icon } from "./Icon";

export function ClusterMembersDialog({
  profile,
  rows,
  children,
}: {
  profile: ClusterProfile;
  rows: RegionRow[];
  children: ReactElement;
}) {
  const [query, setQuery] = useState("");
  const { cluster, year } = profile;
  const members = rows.filter((row) => row.cluster === cluster);
  const visible = filterRows(members, { query });

  return (
    <Dialog.Root
      onOpenChange={(open) => {
        if (!open) setQuery("");
      }}
    >
      <Dialog.Trigger asChild>{children}</Dialog.Trigger>

      <Dialog.Portal>
        <Dialog.Overlay className="dialog-overlay" />
        <Dialog.Content className="region-dialog cluster-members-dialog">
          <div className="dialog-header">
            <span className="section-kicker">ANGGOTA KLASTER</span>
            <Dialog.Close asChild>
              <button
                type="button"
                className="icon-button"
                aria-label="Tutup daftar anggota"
              >
                <Icon name="close" />
              </button>
            </Dialog.Close>
          </div>

          <div className="detail-inner">
            <Dialog.Title asChild>
              <h2>Klaster {cluster}</h2>
            </Dialog.Title>
            <Dialog.Description className="detail-province">
              Tahun {year}
            </Dialog.Description>

            <label className="search-field">
              <Icon name="search" />
              <input
                type="search"
                aria-label="Cari anggota klaster"
                placeholder="Cari kabupaten/kota, provinsi, atau kode…"
                value={query}
                onChange={(event) => setQuery(event.target.value)}
              />
            </label>

            <p className="detail-province" role="status">
              {fmt(visible.length)} dari {fmt(members.length)} wilayah
            </p>

            {visible.length > 0 ? (
              <ul
                className="cluster-members-list"
                aria-label="Daftar anggota klaster"
                role="list"
                tabIndex={0}
              >
                {visible.map((row) => (
                  <li key={row.code}>
                    <strong>{row.displayName}</strong>
                    {row.isMedoid && <span className="medoid-tag">Medoid</span>}
                    <p className="detail-province">
                      {row.province} · {row.code}
                    </p>
                  </li>
                ))}
              </ul>
            ) : (
              <p className="muted small">
                Wilayah tidak ditemukan. Coba kata kunci lain.
              </p>
            )}
          </div>
        </Dialog.Content>
      </Dialog.Portal>
    </Dialog.Root>
  );
}