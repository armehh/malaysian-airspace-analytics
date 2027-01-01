import { lazy, Suspense, useEffect, useState } from 'react';
import Overview from './pages/Overview';
import Airports from './pages/Airports';
import Airlines from './pages/Airlines';
import Credits from './components/Credits';
import { setLang, useLang } from './lib/i18n';
const Heatmap = lazy(() => import('./pages/Heatmap'));

const page = () => location.hash.replace(/^#\/?/, '');

export default function App() {
  const [p, setP] = useState(page());
  const { lang, t } = useLang();
  useEffect(() => {
    const on = () => setP(page());
    window.addEventListener('hashchange', on);
    return () => window.removeEventListener('hashchange', on);
  }, []);

  const link = (to: string, label: string) => (
    <a href={`#/${to}`} className={p === to ? 'on' : ''} aria-current={p === to ? 'page' : undefined}>{label}</a>
  );

  return (
    <div className="shell">
      <header>
        <div className="brand">Malaysian Airspace <span>Analytics</span></div>
        <div className="headright">
        <nav>
          {link('', t('Ringkasan', 'Overview'))}
          {link('airports', t('Lapangan terbang', 'Airports'))}
          {link('airlines', t('Syarikat', 'Airlines'))}
          {link('map', t('Peta', 'Map'))}
        </nav>
        <button type="button" className="langbtn" onClick={() => setLang(lang === 'ms' ? 'en' : 'ms')}
          aria-label={t('Switch to English', 'Tukar ke Bahasa Malaysia')}>{t('EN', 'BM')}</button>
        </div>
      </header>
      <Suspense fallback={<p className="msg">{t('Memuatkan peta...', 'Loading map...')}</p>}>
        {p === 'airports' ? <Airports /> : p === 'airlines' ? <Airlines /> : p === 'map' ? <Heatmap /> : <Overview />}
      </Suspense>
      <Credits />
    </div>
  );
}