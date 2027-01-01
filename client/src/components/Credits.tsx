import { FEEDS } from '../lib/feeds';
import { useLang } from '../lib/i18n';
import '../credits.css';

const OSM = { name: 'OpenStreetMap', url: 'https://www.openstreetmap.org/copyright' };
const KENALLANGIT = 'https://kenal-langit-2-0.onrender.com';
const REPO = 'https://github.com/armehh/malaysian-airspace-analytics';

const ext = { target: '_blank', rel: 'noopener noreferrer' } as const;

/** Kredit dan atribusi: satu baris sentiasa kelihatan, butiran dalam <details>. */
export default function Credits() {
  const { t } = useLang();
  return (
    <footer className="credits" aria-label={t('Kredit dan sumber data', 'Credits and data sources')}>
      <p className="credits__line">
        {t('Data pesawat', 'Aircraft data')}: {FEEDS.map((f, i) => (
          <span key={f.name}>{i > 0 ? ' \u00B7 ' : ''}<a href={f.url} {...ext}>{f.name}</a></span>
        ))}. {t('Peta', 'Map')} &copy; <a href={OSM.url} {...ext}>{t('penyumbang OpenStreetMap', 'OpenStreetMap contributors')}</a>. {t('Projek akademik, bukan data rasmi penerbangan.', 'Academic project, not official flight data.')}
      </p>
      <details className="credits__more">
        <summary>{t('Kredit dan sumber data', 'Credits and data sources')}</summary>
        <div className="credits__grid">
          <section className="credits__box">
            <h3>{t('Sumber data ADS-B', 'ADS-B data sources')}</h3>
            <p>{t('Collector mengambil snapshot daripada feed awam berikut dengan sandaran automatik, jadi mana-mana satu boleh menjadi sumber bagi sesuatu snapshot.', 'The collector takes snapshots from these public feeds with automatic fallback, so any one of them can be the source of a snapshot.')}</p>
            <ul>
              {FEEDS.map((f) => (
                <li key={f.name}><a href={f.url} {...ext}>{f.name}</a><small>{t(f.note, f.noteEn)}</small></li>
              ))}
            </ul>
            <p className="credits__small">{t('Syarat setiap penyedia boleh berubah. Semak terma asalnya sebelum sebarang kegunaan komersial.', 'Provider terms can change. Check the original terms before any commercial use.')}</p>
          </section>
          <section className="credits__box">
            <h3>{t('Peta dan teknologi', 'Map and technology')}</h3>
            <p>{t('Petak peta', 'Map tiles')} &copy; <a href={OSM.url} {...ext}>{t('penyumbang OpenStreetMap', 'OpenStreetMap contributors')}</a> (ODbL).</p>
            <p>{t('Dibina dengan React, Vite, Recharts, Leaflet, Express dan PostgreSQL (Neon). Dihos di Render, dijadualkan oleh cron-job.org.', 'Built with React, Vite, Recharts, Leaflet, Express and PostgreSQL (Neon). Hosted on Render, scheduled by cron-job.org.')}</p>
          </section>
          <section className="credits__box">
            <h3>{t('Penafian', 'Disclaimer')}</h3>
            <p>{t('Angka ialah pesawat yang diperhatikan oleh feed ADS-B awam, bukan jumlah rasmi penerbangan. Liputan bergantung pada penerima sukarelawan. Tidak sesuai untuk navigasi atau keputusan operasi.', 'Figures are aircraft observed by public ADS-B feeds, not official flight counts. Coverage depends on volunteer receivers. Not suitable for navigation or operational decisions.')}</p>
          </section>
          <section className="credits__box">
            <h3>{t('Pembina dan projek berkaitan', 'Author and related project')}</h3>
            <p>{t('Dibina oleh Armin Rafiqin, pelajar Kejuruteraan Perisian (Pembangunan Sistem Multimedia), UKM. Kod sumber di', 'Built by Armin Rafiqin, a Software Engineering (Multimedia System Development) student at UKM. Source code on')} <a href={REPO} {...ext}>GitHub</a>.</p>
            <p><a href={KENALLANGIT} {...ext}>KenalLangit</a>: {t('app pembelajaran kod lapangan terbang Malaysia. Ia memaparkan waktu paling sibuk lapangan terbang daripada data projek ini.', 'an app for learning Malaysian airport codes. It shows the busiest airport times using data from this project.')}</p>
          </section>
        </div>
      </details>
    </footer>
  );
}
