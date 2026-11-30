import { loadConfig } from './lib/config.js';
import { createPool } from './lib/db.js';
import { migrate } from './migrate.js';
import { createApp } from './app.js';

const config = loadConfig();
const pool = createPool(config.databaseUrl);

// Mula mendengar dahulu supaya servis tidak mati jika DB tidak tersedia (cth had pengiraan percuma Neon habis).
// /api/health memulangkan 503 selagi DB tidak dapat dicapai, dan migrasi diulang setiap 60 saat sehingga berjaya.
createApp({ pool, config }).listen(config.port, () => console.log(`API sedia di port ${config.port}`));

const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
for (;;) {
  try {
    const applied = await migrate(pool); // pastikan skema sentiasa terkini semasa permulaan
    if (applied.length) console.log(`Migrasi dijalankan: ${applied.join(', ')}`);
    break;
  } catch (e) {
    console.error(`Migrasi gagal (${e.message}). Cuba semula dalam 60 saat.`);
    await sleep(60_000);
  }
}
