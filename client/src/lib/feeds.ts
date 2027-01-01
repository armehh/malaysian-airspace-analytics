/** Sumber data ADS-B. Mana-mana satu boleh membekalkan sesuatu snapshot (fallback dalam collector). */
export const FEEDS = [
  { name: 'adsb.lol', url: 'https://adsb.lol', note: 'Feed utama. Data berlesen ODbL 1.0.', noteEn: 'Primary feed. Data licensed under ODbL 1.0.' },
  { name: 'airplanes.live', url: 'https://airplanes.live', note: 'API untuk kegunaan bukan komersial, tanpa jaminan uptime.', noteEn: 'API for non-commercial use, with no uptime guarantee.' },
  { name: 'adsb.fi', url: 'https://adsb.fi', note: 'Data terbuka untuk kegunaan peribadi dan bukan komersial.', noteEn: 'Open data for personal, non-commercial use.' },
  { name: 'OpenSky Network', url: 'https://opensky-network.org', note: 'Untuk penyelidikan dan kegunaan bukan komersial.', noteEn: 'For research and non-commercial use.' },
] as const;
