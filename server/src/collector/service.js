import { runCollection } from './collect.js';

const MINUTE = 60_000;

/**
 * Pengurus collector untuk satu proses:
 * - run(): satu larian pada satu masa. Panggilan serentak berkongsi larian yang sama. Tidak pernah melempar ralat.
 * - start(): pengawas. Jika tiada larian selama everyMs + graceMs (cth cron-job.org melumpuhkan job), collector
 *   berjalan sendiri selagi proses ini terjaga. Bila cron sihat, pengawas tidak pernah bertindak.
 */
export function createCollector({ pool, collect = (p) => runCollection(p), everyMs = 15 * MINUTE, graceMs = 3 * MINUTE, now = Date.now }) {
  let current = null;
  let lastAttempt = null; // null = belum tahu, baca daripada DB sekali sahaja supaya Neon boleh tidur

  function run() {
    if (current) return current;
    lastAttempt = now();
    current = (async () => {
      try {
        return await collect(pool);
      } catch (e) {
        console.error('Collector gagal:', e.message);
        return { ok: false, error: e.message };
      } finally {
        current = null;
      }
    })();
    return current;
  }

  async function tick() {
    if (current) return null;
    if (lastAttempt === null) {
      try {
        const { rows } = await pool.query('SELECT max(started_at) AS last FROM collector_runs');
        lastAttempt ??= rows[0].last ? rows[0].last.getTime() : 0;
      } catch (e) {
        lastAttempt ??= now(); // DB tidak tersedia: tunggu satu pusingan penuh sebelum mencuba lagi
        console.error('Pengawas collector tidak dapat membaca DB:', e.message);
        return null;
      }
    }
    return now() - lastAttempt > everyMs + graceMs ? run() : null;
  }

  return {
    run,
    tick,
    isRunning: () => current !== null,
    start() {
      tick();
      const id = setInterval(tick, MINUTE);
      return () => clearInterval(id);
    },
  };
}
