/** Sumber data ADS-B. Mana-mana satu boleh membekalkan sesuatu snapshot (fallback dalam collector). */
export const FEEDS = [
  { name: 'adsb.lol', url: 'https://adsb.lol', note: 'Feed utama. Data berlesen ODbL 1.0.' },
  { name: 'airplanes.live', url: 'https://airplanes.live', note: 'API untuk kegunaan bukan komersial, tanpa jaminan uptime.' },
  { name: 'adsb.fi', url: 'https://adsb.fi', note: 'Data terbuka untuk kegunaan peribadi dan bukan komersial.' },
  { name: 'OpenSky Network', url: 'https://opensky-network.org', note: 'Untuk penyelidikan dan kegunaan bukan komersial.' },
] as const;
