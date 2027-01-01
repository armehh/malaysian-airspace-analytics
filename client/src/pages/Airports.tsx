import { useState } from 'react';
import { Area, AreaChart, CartesianGrid, ResponsiveContainer, Tooltip, XAxis, YAxis } from 'recharts';
import { useApi, type AirportList, type Compare, type Hourly, type Weekly } from '../lib/api';
import '../airports.css';
import ExportButtons from '../components/ExportButtons';
import { fillHourGaps } from '../lib/hourGaps';
import { useLang } from '../lib/i18n';

const DAYS = ['Ahad', 'Isnin', 'Selasa', 'Rabu', 'Khamis', 'Jumaat', 'Sabtu'];
const DAYS_EN = ['Sunday', 'Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday'];
const ORDER = [1, 2, 3, 4, 5, 6, 0]; // Isnin dahulu

export default function Airports() {
  const { lang, t } = useLang();
  const dayNames = lang === 'en' ? DAYS_EN : DAYS;
  const list = useApi<AirportList>('/airports');
  const cmp = useApi<Compare>('/airports/compare');
  const [picked, setPicked] = useState<string>();

  const ranked = cmp.data?.data ?? [];
  const code = picked ?? ranked[0]?.airport;
  const names = Object.fromEntries((list.data?.airports ?? []).map((a) => [a.code, a.name]));
  const hourly = useApi<Hourly>(code ? `/hourly?airport=${code}` : null);
  const weekly = useApi<Weekly>(code ? `/airports/${code}/weekly` : null);

  if (cmp.error && !cmp.data) return <p className="msg error">{t('Tidak dapat memuatkan data', 'Could not load data')}: {cmp.error}</p>;
  if (!cmp.data) return <p className="msg">{t('Memuatkan data…', 'Loading data…')}</p>;
  if (!ranked.length) return <p className="msg">{t('Belum ada pesawat dikesan berhampiran mana-mana lapangan terbang dalam 7 hari terakhir.', 'No aircraft detected near any airport in the last 7 days.')}</p>;

  const max = ranked[0].avgAircraft;
  const cells = new Map((weekly.data?.data ?? []).map((c) => [`${c.dow}-${c.hour}`, c]));
  const peakVal = Math.max(0, ...(weekly.data?.data ?? []).map((c) => c.avgAircraft));
  const peak = (weekly.data?.data ?? []).find((c) => c.avgAircraft === peakVal && peakVal > 0);
  const days = (hourly.data?.data ?? []).filter((h) => h.snapshots > 0).length / 24; // jam berdata / 24, tidak bergantung pada kadens
  const chartData = fillHourGaps(hourly.data?.data ?? []); // jam tanpa data menjadi titik kosong, supaya garis terputus
  const hasGap = chartData.some((p) => p.avgAircraft === null);

  return (
    <div className="split">
      <section className="panel">
        <h2>{t('Lapangan terbang tersibuk', 'Busiest airports')}</h2>
        <p className="label" style={{ margin: 0 }}>{t('Purata pesawat berdekatan, 7 hari terakhir', 'Average nearby aircraft, last 7 days')}</p>
        <div className="rank">
          {ranked.map((r) => (
            <button key={r.airport} className={r.airport === code ? 'on' : ''} onClick={() => setPicked(r.airport)} title={names[r.airport]}>
              <b>{r.airport}</b>
              <span className="bar"><i style={{ width: `${(r.avgAircraft / max) * 100}%` }} /></span>
              <span className="v">{r.avgAircraft.toFixed(1)}</span>
            </button>
          ))}
        </div>
        <p className="caption">{t('"Berdekatan" bermaksud dalam lingkungan 60 km, bukan semestinya berlepas atau mendarat.', '"Nearby" means within 60 km, not necessarily departing or landing.')}</p>
      </section>

      <div>
        <section className="panel">
          <div className="picked"><h2>{code}</h2><span className="label" style={{ margin: 0 }}>{names[code ?? '']}</span>
            <ExportButtons type="hourly" airport={code} />
          </div>
          {peak && days >= 2 && <p className="busy">{t('Paling sibuk', 'Busiest')}: {dayNames[peak.dow]}, {String(peak.hour).padStart(2, '0')}:00 ({t(`purata ${peak.avgAircraft.toFixed(1)} pesawat, data ≈ ${days.toFixed(1)} hari`, `average ${peak.avgAircraft.toFixed(1)} aircraft, ≈ ${days.toFixed(1)} days of data`)})</p>}
          {peak && days < 2 && <p className="note">{t(`Data baru ≈ ${days.toFixed(1)} hari. Ayat "paling sibuk" muncul selepas 2 hari.`, `Only ≈ ${days.toFixed(1)} days of data. The busiest time appears after 2 days.`)}</p>}
          <div className="chart">
            <ResponsiveContainer width="100%" height="100%">
              <AreaChart data={chartData} margin={{ top: 8, right: 12, left: -12, bottom: 0 }}>
                <defs><linearGradient id="fillA" x1="0" y1="0" x2="0" y2="1"><stop offset="0%" stopColor="#5cc8ff" stopOpacity={0.4} /><stop offset="100%" stopColor="#5cc8ff" stopOpacity={0} /></linearGradient></defs>
                <CartesianGrid stroke="#1f3b53" vertical={false} />
                <XAxis dataKey="hourMyt" tickFormatter={(v: string) => v.slice(5, 16).replace('T', ' ')} stroke="#8aa3b8" tickLine={false} minTickGap={72} />
                <YAxis stroke="#8aa3b8" tickLine={false} axisLine={false} allowDecimals={false} />
                <Tooltip contentStyle={{ background: '#0f2233', border: '1px solid #1f3b53', borderRadius: 8, color: '#e6eef5' }} labelFormatter={(v) => String(v).replace('T', ' ')} formatter={(v) => (typeof v === 'number' ? v.toFixed(1) : v)} />
                <Area dataKey="avgAircraft" name={t('Purata pesawat', 'Average aircraft')} stroke="#5cc8ff" strokeWidth={2} fill="url(#fillA)" dot={false} isAnimationActive={false} />
              </AreaChart>
            </ResponsiveContainer>
          </div>
          <p className="caption">{t('Purata pesawat berdekatan setiap jam, masa Malaysia.', 'Average nearby aircraft per hour, Malaysia time.')}{hasGap && t(' Ruang kosong ialah jam tanpa data (collector terhenti), bukan 0 pesawat.', ' Gaps are hours without data (collector stopped), not 0 aircraft.')}</p>
        </section>

        <section className="panel" style={{ marginTop: 16 }}>
          <h2>{t('Corak mingguan', 'Weekly pattern')}</h2>
          <p className="label" style={{ margin: 0 }}>{t('Purata pesawat ikut hari dan jam. Warna lebih terang = lebih sibuk.', 'Average aircraft by day and hour. Brighter = busier.')}</p>
          <div className="scroll">
            <div className="heat">
              <span />
              {Array.from({ length: 24 }, (_, h) => <span key={h} className="hh">{h % 3 === 0 ? h : ''}</span>)}
              {ORDER.map((d) => (
                <div key={d} style={{ display: 'contents' }}>
                  <span>{dayNames[d].slice(0, 3)}</span>
                  {Array.from({ length: 24 }, (_, h) => {
                    const c = cells.get(`${d}-${h}`);
                    const a = c && peakVal ? 0.12 + 0.88 * (c.avgAircraft / peakVal) : 0;
                    return <span key={h} className="cell" style={c ? { background: `rgba(92,200,255,${a})` } : undefined}
                      title={`${dayNames[d]} ${String(h).padStart(2, '0')}:00 · ${c ? `${t('purata', 'average')} ${c.avgAircraft.toFixed(1)} (${c.snapshots} snapshot)` : t('belum ada data', 'no data yet')}`} />;
                  })}
                </div>
              ))}
            </div>
          </div>
          <p className="caption">{t('Sel kosong bermakna belum ada data pada hari dan jam itu. Corak ini menjadi bermakna selepas beberapa minggu pengumpulan.', 'Empty cells have no data for that day and hour yet. The pattern becomes meaningful after a few weeks of collection.')}</p>
        </section>
      </div>
    </div>
  );
}
