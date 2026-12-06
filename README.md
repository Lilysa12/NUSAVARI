# NUSAVARI — React + TypeScript + Supabase

Template website TA dengan tiga halaman publik: **Dashboard**, **Data Wilayah**, dan **Tentang Penelitian**. Identitas visual menggunakan logo NUSAVARI dan tema gelap hijau–cyan–biru.

Data lokal dalam proyek ini merupakan hasil penelitian final, bukan data contoh. Run yang digunakan adalah `20261206_184353_230325`: 514 geometri wilayah, 2.568 observasi yang dianalisis, dan 17 profil klaster tahunan. Tidak ada proses training ulang di website.

## 1. Menjalankan pertama kali

Persiapan: instal Node.js versi **22.12 atau lebih baru** dan VS Code.

1. Ekstrak ZIP dan buka folder `NUSAVARI_React_Supabase` melalui **File → Open Folder** di VS Code.
2. Buka **Terminal → New Terminal**. Pastikan terminal berada di folder yang berisi `package.json`.
3. Jalankan:

```sh
npm ci
npm run dev
```

4. Buka alamat lokal yang muncul di terminal, biasanya **http://localhost:5173**.

Proyek langsung menggunakan data final dalam `public/data/research.json`. Koneksi Supabase belum diperlukan untuk mencoba seluruh fitur. File `package-lock.json` mengunci versi dependensi yang sudah diuji.

## 2. Fitur yang tersedia

| Halaman            | Fitur                                                                                                                                                     |
| ------------------ | --------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Dashboard          | Pilihan tahun, ringkasan wilayah/klaster, peta kabupaten/kota, filter provinsi dan klaster, zoom/pan, tooltip, profil konsumsi, medoid, dan rata-rata PPH |
| Data Wilayah       | Pencarian, filter, pagination, detail delapan kelompok pangan, riwayat keanggotaan, dan unduhan Excel (.xlsx) serta CSV sesuai filter dengan nilai kosong tetap terjaga          |
| Tentang Penelitian | Tujuan, sumber data, metode, ringkasan metrik, dan keterbatasan interpretasi                                                                              |

Detail wilayah memakai panel samping pada desktop dan panel bawah pada ponsel. Pengunjung dapat membaca data tanpa login. Komponen tombol mengikuti pola shadcn/ui; komponen dapat dikembangkan melalui alias `@/components/ui` dan konfigurasi `components.json`.

## 3. Mengaktifkan Supabase

Gunakan satu project Supabase untuk NUSAVARI. Template ini menyiapkan database dan konektor frontend; belum menghubungkan project Supabase milik Anda secara otomatis.

1. Buat atau buka project di dashboard Supabase.
2. Buka **SQL Editor**. Jalankan isi file berikut satu per satu secara berurutan sebagai pemilik project:

| Urutan | File                     | Fungsi                                                                 |
| ------ | ------------------------ | ---------------------------------------------------------------------- |
| 1      | `supabase/01_schema.sql` | Membuat tabel, relasi, indeks, dan aturan baca publik                  |
| 2      | `supabase/02_seed.sql`   | Mengimpor seluruh data final yang sudah disertakan                     |
| 3      | `supabase/03_verify.sql` | Memeriksa cakupan per tahun, label klaster, jumlah anggota, dan medoid |

3. Salin `.env.example` menjadi `.env` di folder utama. Di PowerShell Windows:

```powershell
Copy-Item .env.example .env
```

Pada macOS/Linux:

```sh
cp .env.example .env
```

Berkas contoh memakai `VITE_DATA_SOURCE=local` agar dapat langsung berjalan dengan data lokal.

4. Untuk mengaktifkan Supabase, ubah `VITE_DATA_SOURCE` menjadi `supabase`, lalu isi `.env` dengan **Project URL** dan **publishable key** dari dialog koneksi/API project Supabase:

```dotenv
VITE_DATA_SOURCE=supabase
VITE_SUPABASE_URL=https://PROJECT-ANDA.supabase.co
VITE_SUPABASE_PUBLISHABLE_KEY=sb_publishable_GANTI_DENGAN_KEY_ANDA
```

Legacy anon key juga didukung. Secret key atau service_role tidak digunakan pada frontend. Semua variabel dengan awalan `VITE_` masuk ke aplikasi browser; aturan akses datanya ditegakkan oleh database.

5. Jika Data API pada project dinonaktifkan, aktifkan dan pastikan tabel `nusavari_*` pada schema `public` diekspos.
6. Hentikan server lokal dengan **Ctrl+C**, lalu jalankan kembali `npm run dev`.

Untuk kembali menggunakan ekspor lokal, ganti menjadi `VITE_DATA_SOURCE=local` dan restart server. Jika mode Supabase dipilih tetapi konfigurasi atau data salah, aplikasi menampilkan kondisi gagal memuat. Aplikasi tidak berpindah diam-diam ke sumber lokal.

### Tabel Supabase

| Tabel                   | Isi                                                                        |
| ----------------------- | -------------------------------------------------------------------------- |
| `nusavari_runs`         | Identitas dan metadata versi hasil penelitian                              |
| `nusavari_regions`      | 514 identitas kabupaten/kota                                               |
| `nusavari_profiles`     | Profil tahunan, jumlah anggota, dan kode wilayah medoid                    |
| `nusavari_observations` | Tahun, wilayah, klaster, PPH, indikator medoid, dan delapan nilai konsumsi |
| `nusavari_metrics`      | Evaluasi klaster per tahun                                                 |

Konektor mengambil data dengan pagination agar 2.568 observasi tidak terpotong oleh batas respons Data API. Seluruh payload divalidasi sebelum digunakan, termasuk nama dan urutan delapan fitur training, angka konsumsi/profil, rata-rata PPH, dan rentang metrik. SVG serta cakupan kode wilayah diperiksa sebelum peta ditampilkan; kegagalan memuat menyediakan pesan galat dan tombol **Coba lagi**. Geometri peta tetap berupa aset statis `public/data/regions.svg`, yang berasal dari GeoJSON hasil final. Tidak diperlukan API peta berbayar.

`01_schema.sql` mengaktifkan Row Level Security dan memberi peran `anon`/`authenticated` akses SELECT saja pada tabel NUSAVARI. Impor dan perubahan data dilakukan pemilik project melalui SQL Editor. Menjalankan ulang schema dan seed menjaga jumlah baris tetap sama.

## 4. Struktur kode

| Lokasi                            | Peran                                                          |
| --------------------------------- | -------------------------------------------------------------- |
| `src/App.tsx`                     | Navigasi, pilihan tahun, dan panel detail bersama              |
| `src/pages/`                      | Tiga halaman website                                           |
| `src/components/IndonesiaMap.tsx` | Interaksi peta dari geometri hasil final                       |
| `src/components/RegionDetail.tsx` | Panel detail yang memakai Radix Dialog                         |
| `src/components/ui/`              | Komponen UI yang dapat digunakan ulang                         |
| `src/lib/repository.ts`           | Pemilihan sumber data lokal/Supabase                           |
| `src/lib/research.ts`             | Validasi data, filter, dan format angka                        |
| `src/lib/excel.ts`                | Ekspor XLSX dengan tabel, filter, header tetap, dan format angka |
| `src/lib/csv.ts`                  | Ekspor CSV dengan header dan nilai yang sama seperti XLSX       |
| `src/lib/exportRows.ts`           | Kolom dan nilai bersama untuk kedua format ekspor               |
| `src/lib/geometry.ts`             | Validasi SVG dan cakupan kode wilayah sebelum tampilan          |
| `src/lib/pagination.ts`           | Pembacaan seluruh halaman Data API                             |
| `src/types/research.ts`           | Definisi tipe data TypeScript                                  |
| `src/styles.css`                  | Warna, tampilan, dan aturan responsif; Tailwind CSS juga aktif |
| `public/assets/`                  | Logo NUSAVARI                                                  |
| `supabase/`                       | Schema, impor, dan verifikasi database                         |

Untuk mengganti tampilan, mulai dari komponen halaman dan `styles.css`. Perubahan UI tidak memerlukan perubahan hasil training.

## 5. Pengujian dan build

```sh
npm test
npm run test:db
npm run build
npm run preview
```

- `npm test`: validasi label tahunan, urutan fitur, nilai profil/metrik, geometri peta, pengecualian, pencarian, ekspor XLSX/CSV, dan pagination.
- `npm run test:db`: menjalankan schema, seed, dan verifikasi dalam PostgreSQL lokal berbasis PGlite; juga memeriksa impor ulang dan larangan tulis untuk pengunjung publik. Pengujian ini tidak menghubungi project Supabase Anda.
- `npm run build`: memeriksa TypeScript dan menghasilkan folder `dist` untuk hosting.
- `npm run preview`: mencoba hasil build secara lokal.

Routing menggunakan hash (`/#/data`) sehingga hasil build dapat digunakan pada hosting statis tanpa aturan rewrite halaman khusus. Jika mode Supabase digunakan, isi variabel lingkungan sebelum build atau pada pengaturan build penyedia hosting. Uji ketiga halaman setelah deployment.

## 6. Menjaga kesesuaian dengan penelitian

Jumlah wilayah yang dianalisis 2021–2025: **513, 513, 514, 514, 514**. Jumlah klaster: **4, 4, 2, 3, 4**. Label aligned 2023 adalah **1 dan 3**; label 2024 adalah **1, 3, dan 4**.

Lahat 2021 dan Pegunungan Bintang 2022 tidak mempunyai observasi hasil analisis. Website tetap menampilkan wilayah tersebut dengan label “Tidak dianalisis”; angka yang tidak tersedia menjadi “—”, bukan nol. Nomor klaster bukan peringkat kualitas gizi. PPH merupakan indikator pendukung. Perbandingan antartahun bersifat eksploratif. Batas wilayah BIG September 2023 digunakan untuk seluruh tahun.

Validasi angka mewajibkan nilai numerik finite: konsumsi, DBI, CHI, dan cost ≥ 0; PPH 0–100; Silhouette −1–1; serta ARI −0,5–1 sesuai [dokumentasi scikit-learn](https://scikit-learn.org/stable/modules/generated/sklearn.metrics.adjusted_rand_score.html). Nilai hilang dan teks angka ditolak.

Identitas run `20261206_184353_230325` digunakan pada konstanta aplikasi, metadata JSON, seed Supabase, dan SQL verifikasi. Pembaruan identitas ini mempertahankan seluruh nilai hasil analisis.

Unduhan XLSX dan CSV mencakup seluruh hasil filter tahun, provinsi, klaster, dan pencarian, termasuk baris di luar halaman tabel yang sedang dibuka. Nilai yang tidak tersedia tetap berupa sel kosong pada kedua format.

Seed SQL dapat dihasilkan ulang dari ekspor lokal melalui `npm run seed:generate`. Jalankan ini hanya jika memang mengganti ekspor penelitian yang sudah diverifikasi. Template tidak membuat atau mengubah model clustering.

## Referensi teknis

- Vite: https://vite.dev/guide/
- React + Supabase: https://supabase.com/docs/guides/getting-started/quickstarts/reactjs
- Supabase SELECT/pagination: https://supabase.com/docs/reference/javascript/select
- Supabase Row Level Security: https://supabase.com/docs/guides/database/postgres/row-level-security
- Tailwind + Vite: https://tailwindcss.com/docs/installation/using-vite
- shadcn/ui: https://ui.shadcn.com/docs/components/button
- PGlite: https://pglite.dev/docs/

Logo digunakan sesuai identitas yang diberikan pemilik proyek. Data konsumsi dan PPH bersumber dari Badan Pangan Nasional; geometri berasal dari referensi BIG pada paket hasil penelitian final.
