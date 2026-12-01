// Salinan server/src/lib/cadence.js. Kekalkan kedua-duanya sama.
// Label jam ialah masa Malaysia 'YYYY-MM-DDTHH:mm', jadi boleh dibandingkan sebagai teks.
export const CADENCE = [
  { from: '0000-01-01T00:00', perHour: 12 }, // setiap 5 minit (10 Nov hingga 2 Dis 2026)
  { from: '2026-12-02T12:00', perHour: 4 }, // setiap 15 minit (had percuma pengiraan Neon)
];

export function expectedPerHour(hourMyt: string): number {
  let n = CADENCE[0].perHour;
  for (const c of CADENCE) if (hourMyt >= c.from) n = c.perHour;
  return n;
}

/** Jam dengan snapshot kurang daripada separuh jangkaan dianggap tidak lengkap. */
export const minSnapshots = (hourMyt: string): number => Math.ceil(expectedPerHour(hourMyt) / 2);

/** Bilangan snapshot sehari pada kadens semasa. */
export const SNAPSHOTS_PER_DAY_NOW = CADENCE[CADENCE.length - 1].perHour * 24;
