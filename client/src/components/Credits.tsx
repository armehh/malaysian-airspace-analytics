import { FEEDS } from '../lib/feeds';
import '../credits.css';

const OSM = { name: 'OpenStreetMap', url: 'https://www.openstreetmap.org/copyright' };
const KENALLANGIT = 'https://kenal-langit-2-0.onrender.com';
const REPO = 'https://github.com/armehh/malaysian-airspace-analytics';

const ext = { target: '_blank', rel: 'noopener noreferrer' } as const;

/** Kredit dan atribusi: satu baris sentiasa kelihatan, butiran dalam <details>. */
export default function Credits() {
  return (
    <footer className="credits" aria-label="Kredit dan sumber data">
      <p className="credits__line">
        Data pesawat: {FEEDS.map((f, i) => (
          <span key={f.name}>{i > 0 ? ' \u00B7 ' : ''}<a href={f.url} {...ext}>{f.name}</a></span>
        ))}. Peta &copy; <a href={OSM.url} {...ext}>penyumbang OpenStreetMap</a>. Projek akademik, bukan data rasmi penerbangan.
      </p>
      <details className="credits__more">
        <summary>Kredit dan sumber data</summary>
        <div className="credits__grid">
          <section className="credits__box">
            <h3>Sumber data ADS-B</h3>
            <p>Collector mengambil snapshot daripada feed awam berikut dengan sandaran automatik, jadi mana-mana satu boleh menjadi sumber bagi sesuatu snapshot.</p>
            <ul>
              {FEEDS.map((f) => (
                <li key={f.name}><a href={f.url} {...ext}>{f.name}</a><small>{f.note}</small></li>
              ))}
            </ul>
            <p className="credits__small">Syarat setiap penyedia boleh berubah. Semak terma asalnya sebelum sebarang kegunaan komersial.</p>
          </section>
          <section className="credits__box">
            <h3>Peta dan teknologi</h3>
            <p>Petak peta &copy; <a href={OSM.url} {...ext}>penyumbang OpenStreetMap</a> (ODbL).</p>
            <p>Dibina dengan React, Vite, Recharts, Leaflet, Express dan PostgreSQL (Neon). Dihos di Render, dijadualkan oleh cron-job.org.</p>
          </section>
          <section className="credits__box">
            <h3>Penafian</h3>
            <p>Angka ialah pesawat yang diperhatikan oleh feed ADS-B awam, bukan jumlah rasmi penerbangan. Liputan bergantung pada penerima sukarelawan. Tidak sesuai untuk navigasi atau keputusan operasi.</p>
          </section>
          <section className="credits__box">
            <h3>Pembina dan projek berkaitan</h3>
            <p>Dibina oleh Armin Rafiqin, pelajar Kejuruteraan Perisian (Pembangunan Sistem Multimedia), UKM. Kod sumber di <a href={REPO} {...ext}>GitHub</a>.</p>
            <p><a href={KENALLANGIT} {...ext}>KenalLangit</a>: app pembelajaran kod lapangan terbang Malaysia. Ia memaparkan waktu paling sibuk lapangan terbang daripada data projek ini.</p>
          </section>
        </div>
      </details>
    </footer>
  );
}
