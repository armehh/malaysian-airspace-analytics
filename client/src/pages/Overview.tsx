import { useEffect, useState } from 'react';
import { Area, CartesianGrid, ComposedChart, Legend, Line, ResponsiveContainer, Tooltip, XAxis, YAxis } from 'recharts';
import { useApi, type Overview as Data } from '../lib/api';
import TopRecords from '../components/TopRecords';
import { minSnapshots } from '../lib/cadence';
import { fillGaps } from '../lib/timeGaps';
import { STALE_AFTER_MIN, formatAge } from '../lib/freshness';
import { useLang } from '../lib/i18n';

type Point = Omit<Data['trend'][number], 'avgAircraft'> & { avgAircraft: number | null };

// eslint-disable-next-line @typescript-eslint/no-explicit-any
function TodayDot(p: any) {
  const { cx, cy, payload, index } = p;
  if (cx == null || cy == null) return <g key={index} />;
  const partial = payload.snapshots < minSnapshots(payload.hourMyt);
  return <circle key={index} cx={cx} cy={cy} r={4.5} fill={partial ? '#0f2233' : '#5cc8ff'} stroke={partial ? '#f2b441' : '#0f2233'} strokeWidth={2} />;
}

export default function Overview() {
  const { t } = useLang();
  const [refreshMs, setRefreshMs] = useState(60_000);
  const { data, error } = useApi<Data>('/overview', refreshMs);
  const collecting = data?.collecting ?? false;
  useEffect(() => setRefreshMs(collecting ? 10_000 : 60_000), [collecting]); // semak lebih kerap semasa data baharu diambil
  if (error && !data) return <p className="msg error">{t(`Tidak dapat memuatkan data: ${error}. Server percuma Render mungkin sedang bangun, cuba semula sebentar lagi.`, `Could not load data: ${error}. The free Render server may be waking up, please try again shortly.`)}</p>;
  if (!data) return <p className="msg">{t('Memuatkan data…', 'Loading data…')}</p>;
  if (!data.latest) return <p className="msg">{collecting ? t('Mengambil data pertama…', 'Collecting the first data…') : t('Belum ada data.', 'No data yet.')}</p>;

  const { latest } = data;
  const trend = fillGaps<Point>(data.trend, (r) => r.hourMyt, (hourMyt) => ({ hourMyt, avgAircraft: null, snapshots: 0, usualAircraft: null }));
  const ageMin = Math.round((Date.now() - new Date(latest.takenAt).getTime()) / 60000);
  const late = ageMin > STALE_AFTER_MIN;
  const locale = t('ms-MY', 'en-GB');
  const MYT = { timeZone: 'Asia/Kuala_Lumpur', hour: '2-digit', minute: '2-digit' } as const;
  const asOf = new Date(latest.takenAt).toLocaleTimeString(locale, MYT);
  const asOfDate = new Date(latest.takenAt).toLocaleString(locale, { ...MYT, day: 'numeric', month: 'short', year: 'numeric' });
  const name = (c: { callsign: string | null; icao24: string }) => c.callsign ?? c.icao24;
  const hasUsual = trend.some((t) => t.usualAircraft != null);

  return (
    <>
      <div className={`pill statusrow ${late ? 'late' : ''}`}><i />{late
        ? t(`Data terakhir ${formatAge(ageMin, t)}`, `Last data ${formatAge(ageMin, t)}`)
        : t(`Collector aktif · ${asOf} masa Malaysia`, `Collector active · ${asOf} Malaysia time`)}</div>
      {late && (
        <p className="stalebox" role="status">
          {t(`Angka di bawah ialah snapshot terakhir pada ${asOfDate}, bukan keadaan semasa.`, `The figures below are from the last snapshot on ${asOfDate}, not the current situation.`)}{' '}
          {collecting && t('Data baharu sedang diambil, halaman ini akan dikemas kini sendiri.', 'New data is being collected and this page will update by itself.')}
        </p>
      )}
      <section className="grid">
        <div className="panel hero">
          <p className="label">{late ? t('Pesawat pada snapshot terakhir', 'Aircraft in the last snapshot') : t('Pesawat di udara sekarang', 'Aircraft in the air now')}</p>
          <div className="count">{latest.aircraft}</div>
          <p className="sub">{t('Diperhatikan di ruang udara Malaysia', 'Observed in Malaysian airspace')}</p>
        </div>
        <div className="panel"><p className="label">{t('Syarikat penerbangan', 'Airlines')}</p><p className="kpi">{latest.airlines}</p></div>
        {latest.highest && <div className="panel"><p className="label">{t('Paling tinggi', 'Highest')}</p><p className="kpi">{latest.highest.alt_m.toLocaleString()}<small>m</small></p><p className="who">{name(latest.highest)}</p></div>}
        {latest.fastest && <div className="panel"><p className="label">{t('Paling laju', 'Fastest')}</p><p className="kpi">{latest.fastest.speed_kmh.toLocaleString()}<small>{t('km/j', 'km/h')}</small></p><p className="who">{name(latest.fastest)}</p></div>}
      </section>

      <section className="panel chartpanel">
        <h2>{late ? t('Trafik 24 jam sebelum snapshot terakhir', 'Traffic in the 24 hours before the last snapshot') : t('Trafik 24 jam terakhir', 'Traffic in the last 24 hours')}</h2>
        <p className="label" style={{ margin: 0 }}>{t('Purata pesawat setiap jam, masa Malaysia', 'Average aircraft per hour, Malaysia time')}</p>
        <div className="chart">
          <ResponsiveContainer width="100%" height="100%">
            <ComposedChart data={trend} margin={{ top: 8, right: 12, left: -12, bottom: 0 }}>
              <defs><linearGradient id="fill" x1="0" y1="0" x2="0" y2="1"><stop offset="0%" stopColor="#5cc8ff" stopOpacity={0.45} /><stop offset="100%" stopColor="#5cc8ff" stopOpacity={0} /></linearGradient></defs>
              <CartesianGrid stroke="#1f3b53" vertical={false} />
              <XAxis dataKey="hourMyt" tickFormatter={(v: string) => v.slice(11, 16)} stroke="#8aa3b8" tickLine={false} />
              <YAxis stroke="#8aa3b8" tickLine={false} axisLine={false} domain={[0, 'auto']} />
              <Tooltip contentStyle={{ background: '#0f2233', border: '1px solid #1f3b53', borderRadius: 8, color: '#e6eef5' }} labelFormatter={(v) => String(v).replace('T', ' ')} formatter={(v) => (typeof v === 'number' ? v.toFixed(1) : v)} />
              <Legend />
              <Area dataKey="avgAircraft" name={late ? t('Data terakhir', 'Last data') : t('Hari ini', 'Today')} stroke="#5cc8ff" strokeWidth={2.5} fill="url(#fill)" dot={<TodayDot />} isAnimationActive={false} />
              <Line dataKey="usualAircraft" name={t('Paras biasa', 'Usual level')} stroke="#f2b441" strokeDasharray="5 4" dot={false} connectNulls isAnimationActive={false} />
            </ComposedChart>
          </ResponsiveContainer>
        </div>
        {!hasUsual && <p className="note">{t('Garis "Paras biasa" akan muncul selepas collector mengumpul data melebihi sehari.', 'The "Usual level" line appears once the collector has more than a day of data.')}</p>}
        {data.trend.length < 6 && <p className="note">{t(`Data masih sedikit (${data.trend.length} jam). Carta akan lebih bermakna selepas beberapa hari.`, `Only ${data.trend.length} h of data so far. The chart becomes more useful after a few days.`)}</p>}
        <p className="caption">{t('Purata pesawat yang diperhatikan feed ADS-B awam, bukan jumlah rasmi penerbangan. Titik berbulatan kosong ialah jam dengan data tidak lengkap (kurang separuh daripada snapshot yang dijangka).', 'Average aircraft observed by public ADS-B feeds, not official flight counts. Hollow dots are hours with incomplete data (less than half of the expected snapshots).')}</p>
      </section>

      <TopRecords />
    </>
  );
}
