import { useState } from 'react';
import { useApi, type Records } from '../lib/api';
import {
  METRICS, PERIODS, barPercent, formatObserved, recordName, recordsPath, unitOf,
  type RecordMetric, type RecordPeriod,
} from '../lib/records';
import { useLang } from '../lib/i18n';
import '../topRecords.css';

/** 10 pesawat paling tinggi / paling laju: 7 hari, 30 hari atau semua masa (rekod kekal). Satu baris setiap pesawat. */
export default function TopRecords() {
  const { lang, t } = useLang();
  const [metric, setMetric] = useState<RecordMetric>('altitude');
  const [period, setPeriod] = useState<RecordPeriod>('all');
  const { data, error, loading } = useApi<Records>(recordsPath(metric, period), 300_000);

  const rows = data?.data ?? [];
  const max = rows.reduce((m, r) => Math.max(m, r.value), 0);
  const shown = data?.metric ?? metric; // unit mengikut data yang dipaparkan, bukan pilihan yang sedang dimuat
  const stale = loading || (data != null && (data.metric !== metric || data.period !== period));

  return (
    <section className="panel chartpanel toprec">
      <h2>{t('Pesawat paling tinggi dan paling laju', 'Highest and fastest aircraft')}</h2>
      <p className="label" style={{ margin: 0 }}>{t('10 teratas, satu baris bagi setiap pesawat', 'Top 10, one row per aircraft')}</p>

      <div className="toprec__bar">
        <div className="trseg" role="group" aria-label={t('Jenis rekod', 'Record type')}>
          {METRICS.map((m) => (
            <button key={m.value} type="button" aria-pressed={metric === m.value} onClick={() => setMetric(m.value)}>{t(m.label, m.en)}</button>
          ))}
        </div>
        <div className="trseg" role="group" aria-label={t('Tempoh', 'Period')}>
          {PERIODS.map((p) => (
            <button key={p.value} type="button" aria-pressed={period === p.value} onClick={() => setPeriod(p.value)}>{t(p.label, p.en)}</button>
          ))}
        </div>
      </div>

      {error && !data && <p className="msg error">{t('Tidak dapat memuatkan rekod', 'Could not load records')}: {error}.</p>}
      {loading && !data && !error && <p className="msg">{t('Memuatkan rekod...', 'Loading records...')}</p>}
      {data && (
        <ol className={`toprec__list${stale ? ' is-stale' : ''}`}>
          {rows.map((r) => (
            <li key={r.icao24} className="toprec__row">
              <span className="toprec__rank">{r.rank}</span>
              <span className="toprec__who">
                <b>{recordName(r)}</b>
                <small>{r.airline ?? t('Tidak dikenal pasti', 'Unidentified')}</small>
              </span>
              <span className="toprec__val">{r.value.toLocaleString()}<small>{unitOf(shown, lang)}</small></span>
              <span className="toprec__when">{formatObserved(r.observedMyt, lang)}</span>
              <span className="toprec__track" aria-hidden="true"><i style={{ width: `${barPercent(r.value, max)}%` }} /></span>
            </li>
          ))}
        </ol>
      )}
      {data && rows.length === 0 && !stale && <p className="note">{t('Belum ada rekod untuk tempoh ini.', 'No records for this period yet.')}</p>}

      <p className="caption">
        {t('7 hari dan 30 hari ialah tempoh terakhir, dikira daripada data mentah. Semua masa termasuk rekod yang disimpan walaupun data mentah dipadam selepas 30 hari, dan hanya merangkumi tempoh collector mengumpul data. Nilai ketinggian dan kelajuan yang mustahil ditapis, tetapi data ADS-B awam masih boleh mengandungi ralat.',
          '7 days and 30 days are the most recent periods, calculated from raw data. All time includes records kept after raw data is deleted at 30 days, and only covers the time the collector has been running. Impossible altitudes and speeds are filtered out, but public ADS-B data can still contain errors.')}
      </p>
    </section>
  );
}
