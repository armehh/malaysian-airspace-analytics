// Jangkaan bilangan snapshot setiap jam, mengikut kadens collector pada jam itu.
// Kadens bergantung pada selang job airspace-collect di cron-job.org. Setiap kali selang ditukar, tambah satu baris
// di sini (dengan jam bermula selang baharu) dan kekalkan senarai yang sama dalam client/src/lib/cadence.ts.
// Label jam ialah masa Malaysia 'YYYY-MM-DDTHH:mm', jadi boleh dibandingkan sebagai teks.
export const CADENCE = [
  { from: '0000-01-01T00:00', perHour: 12 }, // setiap 5 minit (10 Nov hingga 2 Dis 2026)
  { from: '2026-12-02T12:00', perHour: 4 }, // setiap 15 minit (had percuma pengiraan Neon)
];

export function expectedPerHour(hourMyt) {
  let n = CADENCE[0].perHour;
  for (const c of CADENCE) if (hourMyt >= c.from) n = c.perHour;
  return n;
}

/** Jam dengan snapshot kurang daripada separuh jangkaan dianggap tidak lengkap. */
export const minSnapshots = (hourMyt) => Math.ceil(expectedPerHour(hourMyt) / 2);
