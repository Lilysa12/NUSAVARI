import type { ResearchModel } from "../lib/research";
import { formatNumber as fmt } from "../lib/research";
import { Card } from "../components/ui/card";
import { Icon } from "../components/Icon";
export function AboutPage({ model }: { model: ResearchModel }) {
  return (
    <section aria-label="Tentang Penelitian">
      <div className="about-grid">
        <Card className="about-main">
          <div className="section-kicker">DARI DATA MENJADI PEMAHAMAN</div>
          <h2>Memahami keragaman pangan antardaerah.</h2>
          <p>
            Konsumsi pangan Indonesia beragam. NUSAVARI membantu melihat wilayah
            yang memiliki kemiripan pola konsumsi melalui pengelompokan delapan
            kelompok pangan, sekaligus memetakan persebarannya pada tingkat
            kabupaten/kota.
          </p>
          <p>
            Dashboard ini menyajikan hasil penelitian{" "}
            <strong>
              Analisis Disparitas dan Pemetaan Pola Konsumsi Pangan Antardaerah
              di Indonesia Menggunakan K-Medoids Clustering
            </strong>
            , dengan periode pengamatan 2021–2025.
          </p>
          <div className="method-steps">
            <div>
              <span>01</span>
              <div>
                <h3>Data konsumsi</h3>
                <p>Delapan kelompok pangan, dengan satuan kg/kapita/tahun.</p>
              </div>
            </div>
            <div>
              <span>02</span>
              <div>
                <h3>Pengelompokan K-Medoids</h3>
                <p>
                  Wilayah dikelompokkan per tahun berdasarkan kemiripan konsumsi
                  yang dinormalisasi menggunakan Min-Max.
                </p>
              </div>
            </div>
            <div>
              <span>03</span>
              <div>
                <h3>Interpretasi dan pemetaan</h3>
                <p>
                  Profil klaster, wilayah perwakilan, dan PPH membantu membaca
                  karakteristik kelompok.
                </p>
              </div>
            </div>
          </div>
        </Card>
        <Card className="source-panel">
          <div className="section-kicker">MENGENAL DATANYA</div>
          <h2>Sumber & cakupan</h2>
          <dl>
            <div>
              <dt>Sumber konsumsi & PPH</dt>
              <dd>Badan Pangan Nasional</dd>
            </div>
            <div>
              <dt>Periode pengamatan</dt>
              <dd>2021–2025</dd>
            </div>
            <div>
              <dt>Unit analisis</dt>
              <dd>Kabupaten/kota per tahun</dd>
            </div>
            <div>
              <dt>Total observasi dianalisis</dt>
              <dd>{fmt(model.data.observations.length)} observasi</dd>
            </div>
            <div>
              <dt>Referensi batas wilayah</dt>
              <dd>BIG · September 2023</dd>
            </div>
          </dl>
          <a
            className="text-link"
            href="https://data.badanpangan.go.id/"
            target="_blank"
            rel="noopener noreferrer"
          >
            Portal Badan Pangan Nasional
            <Icon name="arrow" />
          </a>
        </Card>
      </div>
      <Card className="glossary-panel">
        <div className="panel-heading">
          <div>
            <div className="section-kicker">ISTILAH SINGKAT</div>
            <h2>Membaca hasil dengan lebih mudah</h2>
          </div>
        </div>
        <div className="glossary-grid">
          <article>
            <span className="stat-icon blue">
              <Icon name="layers" />
            </span>
            <h3>Klaster</h3>
            <p>
              Kelompok wilayah dengan pola konsumsi serupa. Nomornya merupakan
              identitas, bukan peringkat kualitas gizi.
            </p>
          </article>
          <article>
            <span className="stat-icon teal">
              <Icon name="pin" />
            </span>
            <h3>Medoid</h3>
            <p>
              Wilayah aktual yang menjadi perwakilan pola konsumsi anggota
              klasternya.
            </p>
          </article>
          <article>
            <span className="stat-icon green">
              <Icon name="leaf" />
            </span>
            <h3>Skor PPH</h3>
            <p>
              Skor Pola Pangan Harapan digunakan sebagai indikator pendukung
              interpretasi. PPH tidak membentuk klaster.
            </p>
          </article>
        </div>
      </Card>
      <Card className="evaluation-panel">
        <div className="panel-heading">
          <div>
            <div className="section-kicker">RINGKASAN HASIL</div>
            <h2>Pengelompokan per tahun</h2>
          </div>
          <span className="small-tag">Hasil eksploratif</span>
        </div>
        <div className="table-scroll">
          <table>
            <thead>
              <tr>
                <th scope="col">Tahun</th>
                <th scope="col">Wilayah dianalisis</th>
                <th scope="col">Jumlah klaster</th>
                <th scope="col">Silhouette</th>
                <th scope="col">Stabilitas ARI rata-rata</th>
              </tr>
            </thead>
            <tbody>
              {model.data.metrics.map((m) => (
                <tr key={m.Tahun}>
                  <td>{m.Tahun}</td>
                  <td>{fmt(m.N)}</td>
                  <td>{m.K_Final}</td>
                  <td>{fmt(m.Silhouette, 3)}</td>
                  <td>{fmt(m.ARI_Mean_50, 3)}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
        <div className="method-notes">
          <h3>Catatan interpretasi</h3>
          <ul>
            <li>
              Silhouette sekitar 0,154–0,223 menunjukkan pemisahan yang relatif
              lemah. Silhouette dan ARI tidak merupakan persentase akurasi.
            </li>
            <li>
              Hasil sensitif terhadap pilihan normalisasi. Stabilitas antarseed
              tidak membuktikan bahwa kelompok terpisah kuat.
            </li>
            <li>
              Jumlah klaster dan normalisasi ditetapkan per tahun. Perubahan
              label antartahun bersifat eksploratif, bukan bukti perbaikan atau
              penurunan kualitas konsumsi.
            </li>
            <li>
              Lahat 2021 dan Pegunungan Bintang 2022 dikeluarkan dari analisis.
              Sebagian koreksi dan rekonstruksi identitas merupakan keputusan
              analitis yang terdokumentasi, bukan konfirmasi produsen data.
            </li>
            <li>
              Peta menggunakan satu referensi batas BIG September 2023 untuk
              seluruh tahun, bukan rekonstruksi batas historis tahunan.
            </li>
          </ul>
        </div>
      </Card>
    </section>
  );
}
