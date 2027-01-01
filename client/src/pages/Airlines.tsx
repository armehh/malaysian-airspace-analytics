import { useMemo, useState } from 'react';
import { Area, AreaChart, CartesianGrid, Legend, ResponsiveContainer, Tooltip, XAxis, YAxis } from 'recharts';
import { useApi, type AirlineSeries, type Airlines as AirlinesData } from '../lib/api';
import { airlineColor } from '../lib/airlineColors';
import ExportButtons from '../components/ExportButtons';
import { airlineLabel, useLang } from '../lib/i18n';
import '../airports.css';
import '../airlines.css';

type Bucket = 'hour' | 'day';

export default function Airlines() {
  const { t } = useLang();
  const [bucket, setBucket] = useState<Bucket>('hour');
  const [share, setShare] = useState(false);
  const rank = useApi<AirlinesData>('/airlines?top=10');
  const series = useApi<AirlineSeries>(`/airlines/timeseries?bucket=${bucket}&top=6`);

  // Tukar baris panjang (masa, syarikat) kepada baris lebar (satu baris setiap masa).
  const { rows, keys } = useMemo(() => {
    const list = series.data?.data ?? [];
    const total = new Map<string, number>();
    const byTime = new Map<string, Record<string, number | string>>();
    for (const d of list) {
      total.set(d.airline, (total.get(d.airline) ?? 0) + d.avgAircraft);
      const row = byTime.get(d.bucketMyt) ?? { t: d.bucketMyt };
      row[d.airline] = d.avgAircraft;
      byTime.set(d.bucketMyt, row);
    }
    const ordered = [...total.entries()].sort((a, b) => b[1] - a[1]).map(([k]) => k);
    const k = [...ordered.filter((x) => x !== 'Lain-lain'), ...ordered.filter((x) => x === 'Lain-lain')];
    const r = [...byTime.values()].map((row) => {
      for (const key of k) row[key] ??= 0;
      return row;
    });
    return { rows: r, keys: k };
  }, [series.data]);

  if (rank.error && !rank.data) return <p className="msg error">{t(`Tidak dapat memuatkan data: ${rank.error}. Server percuma Render mungkin sedang bangun, cuba semula sebentar lagi.`, `Could not load data: ${rank.error}. The free Render server may be waking up, please try again shortly.`)}</p>;
  if (!rank.data) return <p className="msg">{t('Memuatkan data...', 'Loading data...')}</p>;
  const ranked = rank.data.data;
  if (!ranked.length) return <p className="msg">{t('Belum ada data syarikat penerbangan dalam 7 hari terakhir.', 'No airline data in the last 7 days.')}</p>;

  const max = ranked[0].avgAircraft;
  const tick = (v: string) => (bucket === 'day' ? v.slice(5, 10) : `${v.slice(5, 10)} ${v.slice(11, 16)}`);

  return (
    <div className="split">
      <section className="panel">
        <h2>{t('Syarikat tersibuk', 'Busiest airlines')}</h2>
        <p className="label" style={{ margin: 0 }}>{t('Purata pesawat diperhatikan, 7 hari terakhir', 'Average aircraft observed, last 7 days')}</p>
        <ExportButtons type="airlines" top={10} />
        <div className="rank">
          {ranked.map((r) => (
            <div className="arow" key={r.airline} title={`${r.observations.toLocaleString()} ${t('pemerhatian', 'observations')}`}>
              <i className="dot" style={{ background: airlineColor(r.airline) }} />
              <span className="nm">{airlineLabel(r.airline, t)}</span>
              <span className="v">{r.avgAircraft.toFixed(1)} &middot; {(r.share * 100).toFixed(1)}%</span>
              <span className="bar"><i style={{ width: `${(r.avgAircraft / max) * 100}%`, background: airlineColor(r.airline) }} /></span>
            </div>
          ))}
        </div>
        <p className="caption">{t('Dikenal pasti daripada awalan callsign. "Lain-lain" ialah awalan yang belum ada dalam senarai, dan "Tidak dikenal pasti" ialah pesawat tanpa callsign komersial.', 'Identified from the callsign prefix. "Others" are prefixes not in the list yet, and "Unidentified" are aircraft without a commercial callsign.')}</p>
      </section>

      <section className="panel">
        <h2>{t('Campuran syarikat mengikut masa', 'Airline mix over time')}</h2>
        <p className="label" style={{ margin: 0 }}>{share ? t('Peratus daripada pesawat bersyarikat', 'Share of airline aircraft') : t('Purata pesawat', 'Average aircraft')}, {t('6 syarikat teratas, masa Malaysia', 'top 6 airlines, Malaysia time')}</p>
        <div className="toolbar">
          <div className="seg">
            <button className={bucket === 'hour' ? 'on' : ''} onClick={() => setBucket('hour')}>{t('Jam', 'Hour')}</button>
            <button className={bucket === 'day' ? 'on' : ''} onClick={() => setBucket('day')}>{t('Hari', 'Day')}</button>
          </div>
          <div className="seg">
            <button className={!share ? 'on' : ''} onClick={() => setShare(false)}>{t('Bilangan', 'Count')}</button>
            <button className={share ? 'on' : ''} onClick={() => setShare(true)}>{t('Peratus', 'Percent')}</button>
          </div>
        </div>
        <div className="chart">
          {series.error && !series.data ? <p className="msg error">{t('Carta gagal dimuatkan', 'Could not load the chart')}: {series.error}</p> : (
            <ResponsiveContainer width="100%" height="100%">
              <AreaChart data={rows} stackOffset={share ? 'expand' : 'none'} margin={{ top: 8, right: 12, left: -12, bottom: 0 }}>
                <CartesianGrid stroke="#1f3b53" vertical={false} />
                <XAxis dataKey="t" tickFormatter={tick} stroke="#8aa3b8" tickLine={false} minTickGap={48} />
                <YAxis stroke="#8aa3b8" tickLine={false} axisLine={false} tickFormatter={share ? (v: number) => `${Math.round(v * 100)}%` : undefined} />
                <Tooltip contentStyle={{ background: '#0f2233', border: '1px solid #1f3b53', borderRadius: 8, color: '#e6eef5' }}
                  labelFormatter={(v) => String(v).replace('T', ' ')} formatter={(v) => (typeof v === 'number' ? v.toFixed(1) : v)} />
                <Legend />
                {keys.map((k) => (
                  <Area key={k} type="monotone" dataKey={k} name={airlineLabel(k, t)} stackId="a" stroke={airlineColor(k)} fill={airlineColor(k)} fillOpacity={0.75} isAnimationActive={false} />
                ))}
              </AreaChart>
            </ResponsiveContainer>
          )}
        </div>
        {rows.length < 6 && <p className="note">{t(`Data masih sedikit (${rows.length} titik). Carta akan lebih bermakna selepas beberapa hari.`, `Only ${rows.length} data points so far. The chart becomes more useful after a few days.`)}</p>}
        <p className="caption">{t('Purata pesawat yang diperhatikan feed ADS-B awam, bukan jumlah rasmi penerbangan. Pesawat tanpa callsign komersial tidak termasuk dalam carta ini.', 'Average aircraft observed by public ADS-B feeds, not official flight counts. Aircraft without a commercial callsign are not included in this chart.')}</p>
      </section>
    </div>
  );
}