# Progress Projek

Dikemas kini: **1 Januari 2027**
Rujukan pantas untuk menyambung kerja pada bila-bila masa.

## Ringkasan

Collector, API dan dashboard (Ringkasan, Lapangan terbang, Syarikat, Peta kepadatan) **hidup di internet**. Data dikumpul sejak 10 November 2026. **Fasa 1 hingga 5 siap dari segi fungsi**: eksport Excel, CSV dan PDF melalui satu menu "Muat turun", carta jam dengan jurang, panel top 10 pesawat tertinggi/terlaju, tangkapan skrin README, dan CI hijau (#39). Git: `main` pada `33b46a2`, API dan dashboard di Render berstatus Live.

Tiga perkara besar sejak 20 Nov:
1. **Kuota pengiraan Neon (100 CU-jam sebulan) habis** sekitar 29 Nov malam. Pangkalan data, API dan collector terhenti kira-kira 35 jam (sehingga 1 Dis sekitar 10:15 pagi). Dibetulkan: API kini kekal hidup walaupun DB tidak tersedia (`20ed9cb`).
2. **Keputusan: kadens collector diturunkan daripada 5 minit kepada 15 minit** untuk menjimatkan jam pengiraan Neon. Kod jangkaan snapshot sudah sedia (`33b46a2`). **Cron di cron-job.org belum ditukar** (dijadualkan pada atau selepas 2 Dis 12:00 MYT).
3. Kadar kejayaan feed ADS-B awam turun kepada kira-kira 67% pada 1 Dis kerana had kadar (HTTP 429/403) dan timeout. Dipantau, bukan ralat kod.

**Baki:** tukar cron ke 15 minit, semak semula kadar kejayaan collector, kemas kini `PROPOSAL.md` dan README, dan ukuran semula sekitar 10 Disember.

## Status mengikut fasa

| Fasa | Kandungan | Status |
|---|---|---|
| 1 | Skema SQL, collector | Siap, hidup |
| 2 | REST API, ujian | Siap, hidup |
| 3 | Dashboard: Ringkasan, Lapangan terbang, Syarikat | Siap, hidup |
| 4 | Peta kepadatan (`/density`) | Siap, hidup |
| 4 | Jadual `hourly_stats` + spot-check | Siap, spot-check lulus |
| 4 | Retensi 30 hari (`/api/maintenance`) | Siap, hidup. Pemadaman pertama dijangka sekitar 10 Dis |
| 4 | `/hourly` membaca `hourly_stats` (hibrid) | Siap, hidup (`32e23e8`) |
| 4 | Maintenance pulih selepas gangguan lebih 48 jam | Siap (`88b04ba`) |
| 5 | Ujian dashboard (Vitest) + job `client` dalam CI | Siap (`ea33fdd`) |
| 5 | Eksport CSV, Excel bertema dan PDF (`export.csv`, `export.xlsx`, `export.pdf`) | Siap, hidup. PDF (`pdfkit`) disahkan dibuka dalam pelayar |
| 5 | Menu "Muat turun" (Excel, CSV, PDF) | Siap, hidup pada halaman Lapangan terbang dan Syarikat |
| 5 | Carta jam dengan jurang (jam tanpa data = garis terputus) | Siap, hidup (`f956f64`, `00ac3a2`) |
| 5 | Top 10 pesawat tertinggi/terlaju (jadual `records`, `/api/stats/records`, panel Ringkasan) | Siap, hidup (`93d65c8`, `b897147`) |
| 5 | Tangkapan skrin README (empat gambar dalam `docs/screenshots/`) | Siap (`38ee6b4`) |
| 5 | API kekal hidup bila DB tidak tersedia | Siap, hidup (`20ed9cb`) |
| 5 | Jangkaan snapshot sejam mengikut kadens (5 minit, kemudian 15 minit) | Siap (`33b46a2`), CI #39 hijau, Render Live |
| 5 | Warna tetap IndiGo | Siap |
| 5 | Rekod EXPLAIN ANALYZE `/hourly` | Siap (19 Nov): 5.96 ms lawan 1.92 ms. Ulang pada data 30 hari |
| 5 | Dokumentasi: `PROPOSAL.md`, README "Hasil ukuran dan pelajaran" | Siap setakat 20 Nov. **Kemas kini akhir belum** (lihat Terbuka) |
| – | Cron `airspace-collect` kepada 15 minit | **Belum** (pada atau selepas 2 Dis 12:00 MYT) |
| – | Workflow GitHub "Collect snapshot" | Dilumpuhkan. cron-job.org ialah penjadual sebenar |

## Infrastruktur (tanpa rahsia)

| Komponen | Perkhidmatan | Butiran |
|---|---|---|
| Kod | GitHub | `armehh/malaysian-airspace-analytics`, cabang `main` |
| Pangkalan data | Neon (pelan percuma) | Postgres, Singapore. Sambungan **langsung** (bukan `-pooler`). Had 100 CU-jam sebulan |
| API | Render Web Service (Free) | Root `server`, build `npm install`, start `npm start`, Singapore |
| Dashboard | Render Static Site | Root `client`, build `npm install && npm run build`, publish `dist`, env `VITE_API_URL` |
| Penjadual | cron-job.org | `airspace-collect`: `POST /api/collect` (kini setiap 5 minit, **akan jadi `*/15 * * * *`**). `airspace-maintenance`: `POST /api/maintenance` sekali sehari 04:00. Header `x-collector-secret`, zon Asia/Kuala_Lumpur |
| CI | GitHub Actions | `ci.yml`: job `server` (Postgres 16) dan `client`. `collect.yml` dilumpuhkan |

URL: dashboard `https://airspace-dashboard.onrender.com`, API `https://malaysian-airspace-analytics.onrender.com`.

Setiap `git push` ke `main` mencetus deploy semula perkhidmatan berkaitan (API bila folder `server` berubah, dashboard bila `client` berubah).

## Keputusan penting dan sebabnya

- **Penjadual luaran (cron-job.org)**: pelan percuma Render tidur. Panggilan berkala menjaganya terjaga.
- **Sambungan Neon langsung**: collector guna `pg_advisory_lock` yang bermasalah pada sambungan pooled.
- **Routing berasaskan `#`** (`#/airports`): tiada konfigurasi rewrite di hos statik.
- **Dashboard di Render, bukan Vercel**: satu akaun untuk semua, Static Site percuma dan tidak tidur.
- **Tema dashboard**: navy gelap, biru langit untuk data hari ini, kuning untuk paras biasa.
- **Jurang data kekal sebagai jurang**: larian yang gagal tidak mencipta snapshot dan jurang tidak diisi 0. Carta jam menyisipkan titik kosong (`fillHourGaps`) supaya garis terputus.
- **`hourly_stats` menyimpan jumlah, bukan purata**: `snapshots`, `aircraft_sum` dan `peak_aircraft` bagi setiap (jam, lapangan terbang). Purata = jumlah / snapshot. Baris `airport = '*'` bermaksud semua pesawat.
- **Ringkas dahulu, baru padam**: `/api/maintenance` meringkaskan 48 jam terakhir (idempotent), meringkaskan jam yang akan dipadam, kemudian memadam `observations` lebih 30 hari. Jadual `snapshots` tidak dipadam. Hanya jam penuh diringkaskan.
- **Pulih selepas gangguan panjang** (`88b04ba`): jika `max(hour)` dalam `hourly_stats` (`airport = '*'`) lebih lama daripada 48 jam, ringkasan bermula dari jam itu (dihadkan kepada 30 hari). Tanpa ini jam yang terlepas dipaparkan sebagai 0 pesawat (angka palsu).
- **`/hourly` hibrid**: jam penuh yang diringkaskan dibaca daripada `hourly_stats`. `observations` hanya diimbas di dua hujung julat.
- **Eksport**: CSV mengikut RFC 4180 dengan perlindungan formula injection. Excel (`exceljs`) bertema dengan helaian Ringkasan, Data dan Ranking. PDF dibina sendiri dengan `pdfkit` (menukar Excel kepada PDF memberi hasil kurang kemas). Ketiga-tiganya berkongsi query data (`hourlyData`, `airlinesData`) supaya angka sepadan. Satu menu "Muat turun" menggantikan butang berasingan.
- **Top 10 pesawat tertinggi/terlaju**: jadual `records` (metrik `altitude` atau `speed`, kunci utama (metrik, `icao24`)) diisi oleh maintenance, dibaca melalui `/api/stats/records` dan dipaparkan oleh `TopRecords.tsx`. Disimpan berasingan kerana `observations` dipadam selepas 30 hari.
- **Ketahanan terhadap gangguan DB (`20ed9cb`)**: server mula mendengar dahulu, kemudian cuba `migrate` setiap 60 saat sehingga berjaya (sebelum ini `migrate` yang gagal membuat seluruh servis tumbang). `pg.Pool` ada pendengar `error` (mengelak ranap pada ralat sambungan tidak aktif) dengan `connectionTimeoutMillis` 15 s. Bila DB tiada, `/api/health` memberi 503 tetapi proses kekal hidup.
- **Kadens collector 5 minit kepada 15 minit (keputusan 1 Dis)**: pada 5 minit, Neon sentiasa terjaga (tidak tidur selepas kira-kira 5 minit tanpa aktiviti), iaitu kira-kira 0.25 CU x 24 jam, kira-kira 6 CU-jam sehari, jadi kuota 100 CU-jam habis dalam kira-kira 17 hari. Pada 15 minit, masa aktif kira-kira 35%, iaitu kira-kira 64 CU-jam sebulan. Firebase dipertimbang dan ditolak (Firestore ialah NoSQL tanpa `date_trunc`, `DISTINCT ON` dan `EXPLAIN`, had tulis percuma kira-kira 20,000 sehari lawan kira-kira 13,300 baris sehari, dan ia mengubah tujuan projek). Jika perlu berpindah DB, Supabase Postgres ialah pilihan (hanya `DATABASE_URL` berubah).
- **Jangkaan snapshot sejam mengikut kadens** (`server/src/lib/cadence.js`, `client/src/lib/cadence.ts`): 12 sejam sebelum `2026-12-02T12:00` (MYT) dan 4 sejam selepasnya. Jam dianggap tidak lengkap jika snapshot kurang daripada separuh jangkaan. Label jam ialah string MYT `YYYY-MM-DDTHH:mm`. **Cron mesti ditukar pada masa yang sama dengan pemalar ini.** Jika ditukar pada masa lain, ubah entri `from` dalam kedua-dua fail.

## Keputusan pengukuran

- **Spot-check ringkasan: lulus.** 10 Nov 07:00 hingga 11 Nov 07:00 UTC: 24 jam, 267 snapshot, 13,259 jumlah pesawat, padanan tepat dengan data mentah.
- **Kadar pengumpulan**: 267 daripada 288 snapshot dijangka dalam 24 jam (92.7%) sebelum insiden. **Jangan guna 92.7% sebagai angka keseluruhan**, kerana dua jurang besar (lihat Isu diketahui) akan menurunkannya. Ukur semula pada julat tanpa jurang melalui `GET /api/stats/collector`. Pada 1 Dis (selepas 08:00 MYT): 9 larian, 6 berjaya, 3 gagal, iaitu 67%. Sasaran selepas beralih ke 15 minit ialah 90% atau lebih.
- **Purata**: kira-kira 50 pesawat setiap snapshot sepanjang 24 jam, 70 hingga 90 pada waktu siang. Pada 1 Dis 10:55: 74 pesawat, 28 syarikat, tertinggi 11,849 m (MAS289), terlaju 921 km/j (SIA7440).
- **Anggaran storan**: kira-kira 13,300 baris `observations` sehari (kira-kira 0.4 juta selepas 30 hari). Sahkan dengan `pg_size_pretty`.
- **EXPLAIN ANALYZE `/hourly`** (19 Nov, KUL, 7 hari, kira-kira 4.6 hari berdata): query lama **5.96 ms**, query baharu **1.92 ms**. Data sintetik 30 hari tempatan: 55 ms ke 5 ms. Dalam laporan, jangan tulis "3x lebih laju". Faedah sebenar: selepas hari ke-30 hanya query baharu mempunyai sejarah jam demi jam. Ulang pada data 30 hari.
- **Ujian**: server 69 lulus dengan Postgres (di komputer tanpa Postgres, ujian bergantung DB dilangkau dan dijalankan oleh CI), client 37 lulus, `tsc` dan `vite build` bersih. CI #39 (`33b46a2`) hijau.

## Isu diketahui dan hutang teknikal

- **Collector terhenti sejak kira-kira 7 Dis 2026 (kira-kira 25 hari data hilang).** Punca yang paling mungkin, belum disahkan dalam sejarah cron-job.org: pusingan feed kedua (`59dec84`) boleh memanjangkan `/api/collect` melebihi had masa 30 saat cron-job.org, dan kegagalan feed memberi 502, jadi job dilumpuhkan selepas kegagalan berulang. Dibetulkan: kegagalan memberi 200 dengan `ok:false`, larian melebihi 20 saat memberi 202 dan diteruskan di latar belakang, dan pengawas (`server/src/collector/service.js`) mengumpul sendiri jika tiada larian selama 18 minit selagi servis terjaga. **Job `airspace-collect` masih perlu didayakan semula secara manual**, kerana servis percuma Render tidur tanpa trafik. Oleh sebab kegagalan kini memberi 200, pantau kadar kejayaan melalui `/api/stats/collector`, bukan status cron.

- **Gangguan Neon 29 Nov hingga 1 Dis (kira-kira 35 jam data hilang).** Kuota pengiraan percuma habis (banner "Limit reached", set semula sekitar 1 Dis 07:50 MYT). `migrate()` melempar ralat 53000 semasa permulaan dan meruntuhkan servis Render, dan cron-job.org melumpuhkan `airspace-collect` selepas kegagalan berulang. Dibetulkan dengan `20ed9cb`, collector didayakan semula secara manual pada 1 Dis (Test Run 200). Data ADS-B awam tidak boleh diambil semula, jadi jurang kekal sebagai jurang. Maintenance 04:00 turut gagal semasa gangguan: dijangka pulih sendiri pada larian 2 Dis 04:00 (laluan pemulihan `88b04ba`), **sahkan 200 OK dan `max(hour)` bergerak maju**.
- **Kadar kejayaan feed rendah (kira-kira 67% pada 1 Dis).** Feed: adsb.lol, airplanes.live, adsb.fi, opensky. Kegagalan terakhir: 429 / 403 / 429 / timeout. `/api/collect` memberi 502 hanya bila keempat-empat gagal. Bukan ralat kod. Dijangka berkurang pada 15 minit. Jika masih rendah: jarakkan panggilan antara wilayah atau tambah feed ketiga.
- **Jurang collector 16 hingga 18 Nov (kira-kira 52 jam).** Jadual cron tersetkan sekali sehari, dibetulkan kepada setiap 5 minit.
- **Carta "Trafik 24 jam terakhir" pada Ringkasan** belum menggunakan `fillHourGaps` (pilihan). Pada 1 Dis ia hanya menunjukkan satu titik kerana collector baru bangkit, dan akan terisi sepanjang hari.
- **Fail tempatan yang bukan milik commit terkini:** `client/src/components/ExportButtons.tsx` (diubah, sebab tidak diketahui), `client/src/lib/exportUrl.test.ts` dan `patch-menu.mjs` (belum dijejak, sisa sesi lain). Semak `git diff` sebelum commit atau padam.
- Garis "Paras biasa" pada Ringkasan dikira daripada data lebih lama daripada 24 jam (muncul pada 1 Dis: 69.2).
- Bundle JS utama 628 kB (amaran Vite). Peta (Leaflet) sudah dipecahkan ke chunk berasingan.
- **Selepas 30 hari**, `/hourly` masih memberi sejarah lama, tetapi `/airports/compare`, `/airports/:code/weekly`, `/airlines`, `/airlines/timeseries` dan `/density` hanya merangkumi 30 hari terakhir.
- "Tidak dikenal pasti" ialah pemerhatian tanpa syarikat komersial: kira-kira separuh tanpa callsign dan separuh menggunakan nombor pendaftaran (penerbangan am, jet korporat). `airlines.js` tidak perlu diubah.
- **Pemantauan Neon:** semak jam pengiraan percuma (Usage / banner di konsol) dan saiz DB:
  ```sql
  SELECT pg_size_pretty(pg_database_size(current_database()));
  ```
- CI server memasang `@rolldown/binding-linux-x64-gnu` dalam `ci.yml` (`a4e6456`) kerana lockfile dijana di Windows. Penyelesaian sementara.

## Tugasan keselamatan

1. ~~Tukar kata laluan Neon~~ **Siap.**
2. ~~Tukar `CORS_ORIGIN`~~ **Siap.** Kini `https://airspace-dashboard.onrender.com`.
3. Jangan commit `.env` atau `.env.local`.
4. Jangan tampal `COLLECTOR_SECRET` dalam sembang atau dokumen. Nilai mesti sama di Render dan **kedua-dua** job cron-job.org.
5. Jangan guna Neon production sebagai `TEST_DATABASE_URL`: ujian menjalankan `DROP SCHEMA public CASCADE`. Guna Postgres tempatan atau branch ujian.

## Nota kerja

- **Folder repo: `$HOME\Downloads\airspace`.** Folder lama (`Downloads\malaysian-airspace-analytics latest`) masih ada, pastikan hanya satu yang aktif.
- Jangan guna `git add .`. Guna nama fail eksplisit dan `git --no-pager`.
- SQL dijalankan di **Neon SQL Editor**, bukan PowerShell.
- Tampalan `.mjs` berhenti tanpa menulis jika teks tak sepadan. Jalankan blok commit hanya selepas melihat "Siap". Jangan salin arahan yang mengandungi tempat letak seperti `<...>`.
- Dalam PowerShell, letak setiap `'@` penutup here-string pada baris sendiri.
- Penghantaran tampalan paling dipercayai sebagai teks (here-string), bukan fail muat turun.
- `PROGRESS.md` pernah terkunci oleh proses lain. Tutup editor yang membukanya sebelum menulis.

## Seterusnya (urutan cadangan)

**Sudah selesai:** CI dibetulkan, butang Excel, cron harian, EXPLAIN, warna IndiGo, README ukuran, PDF dan menu "Muat turun", carta jurang, tangkapan skrin README, top 10 pesawat, ketahanan API, kadens-aware (`33b46a2`).

**Terbuka:**

1. **2 Dis, 12:00 atau selepasnya:** tukar cron `airspace-collect` kepada `*/15 * * * *` (Asia/Kuala_Lumpur).
2. **2 Dis petang:** semak larian maintenance 04:00 (200 OK) dan kadar kejayaan collector:
   ```powershell
   curl.exe -s "https://malaysian-airspace-analytics.onrender.com/api/stats/collector?from=2026-12-02T04:00:00Z"
   ```
   Sasaran: 90% atau lebih.
3. **Kemas kini dokumen:** `PROPOSAL.md` (masih "setiap 5 minit" dan baris risiko Neon), README (kadens, had Neon, jurang, kadar feed, PDF, top 10).
4. **Semak fail tempatan** (`ExportButtons.tsx`, `exportUrl.test.ts`, `patch-menu.mjs`): commit atau padam.
5. **Sekitar 10 Disember:** ukur semula EXPLAIN pada data 30 hari, kadar pengumpulan tanpa jurang, saiz DB, jam pengiraan Neon, dan `deletedObservations` mesti bukan 0.
6. Pilihan: `fillHourGaps` pada carta 24 jam Ringkasan, ujian dashboard tambahan.

## Cara sambung semula

Folder repo: `$HOME\Downloads\airspace`. Server dan dashboard dijalankan dalam **dua tetingkap PowerShell berasingan**. Akar repo tiada `package.json`, jadi `npm run` mesti dijalankan dalam `server` atau `client`.

```powershell
# Tetingkap 1: server (perlu server\.env)
cd $HOME\Downloads\airspace\server
npm run dev                 # http://localhost:3000

# Tetingkap 2: dashboard
cd $HOME\Downloads\airspace\client
"VITE_API_URL=http://localhost:3000" | Out-File -Encoding ascii .env.local
npm run dev                 # http://localhost:5173

# Ujian
npm --prefix server test
npm --prefix client test

# Semak data terkini (cloud)
curl.exe https://malaysian-airspace-analytics.onrender.com/api/stats/overview
curl.exe https://malaysian-airspace-analytics.onrender.com/api/health
```

`server\.env` tiada di GitHub. Salin `server\.env.example` dan isi (satu baris setiap satu): `DATABASE_URL` (sambungan Neon langsung), `COLLECTOR_SECRET` dan `CORS_ORIGIN=http://localhost:5173`.

Windows: jika `npm --prefix server test` memberi "Cannot find native binding" (rolldown):
```powershell
$v = (Get-Content server\node_modules\rolldown\package.json | ConvertFrom-Json).version
npm --prefix server install --no-save "@rolldown/binding-win32-x64-msvc@$v"
```
`npm install` dalam `client` boleh mengubah `client/package-lock.json`. Jangan commit perubahan itu (`git checkout -- client/package-lock.json`).

Semak kesihatan collector dalam Neon SQL Editor:
```sql
SELECT count(*), max(taken_at) FROM snapshots;
SELECT ok, count(*) FROM collector_runs GROUP BY ok;
SELECT count(*) AS jam, sum(snapshots) AS snapshot, sum(aircraft_sum) AS jumlah
FROM hourly_stats WHERE airport = '*';
```

Jalankan penyelenggaraan secara manual (tempatan):
```powershell
$s = (Get-Content server\.env | Select-String '^COLLECTOR_SECRET=').Line.Split('=',2)[1]
curl.exe -s -X POST -H "x-collector-secret: $s" http://localhost:3000/api/maintenance
```
Jangan jalankan ini jika `DATABASE_URL` tempatan menunjuk ke Neon production, melainkan memang dimaksudkan.

## Log perubahan

- **10 Nov 2026**: collector diuji, skema dimigrasi ke Neon, API di-deploy ke Render, cron-job.org dikonfigurasi, dashboard Ringkasan dan Lapangan terbang di-deploy.
- **11 Nov 2026**: halaman Syarikat dan peta kepadatan (petak grid 0.1 darjah, Leaflet). Kata laluan Neon ditukar, `CORS_ORIGIN` dihadkan. Migrasi `002_hourly_stats.sql` dan `/api/maintenance` ditambah, spot-check lulus.
- **12 Nov 2026**: `/api/maintenance` disahkan di Render. `/hourly` membaca `hourly_stats` (`32e23e8`). Fasa 4 ditutup. `COLLECTOR_SECRET` ditukar. Vitest dan job `client` dalam CI (`ea33fdd`).
- **13 hingga 16 Nov 2026**: eksport CSV (`1cc255c`), butang CSV, eksport Excel (`ee41b31`), butang Excel (`d98842c`), disahkan di Render.
- **16 hingga 18 Nov 2026**: collector terhenti kira-kira 52 jam (cron tersilap), dibetulkan. CI server dibetulkan (`a4e6456`).
- **19 Nov 2026**: jadual maintenance dibetulkan kepada sekali sehari. `hourly_stats` dibaiki dan maintenance dibetulkan kekal (`88b04ba`). Warna IndiGo. EXPLAIN direkodkan.
- **20 Nov 2026**: maintenance 04:00 disahkan di production. Dokumen `PROPOSAL.md` dan README dikemas kini (`ad8251d`, `6a18eba`). Keputusan: PDF dengan `pdfkit` dan menu "Muat turun".
- **21 hingga 25 Nov 2026**: eksport PDF dan menu "Muat turun" hidup. Carta jam dengan jurang (`f956f64`, `00ac3a2`). Rekod top 10 dan panel Ringkasan (`93d65c8`, `b897147`). Tangkapan skrin README (`38ee6b4`).
- **29 Nov hingga 1 Dis 2026**: kuota pengiraan Neon habis, API tumbang dan collector terhenti kira-kira 35 jam. Pembetulan ketahanan API (`20ed9cb`, 30 Nov). Neon pulih 1 Dis, cron didayakan semula secara manual.
- **1 Dis 2026**: keputusan kadens 5 minit kepada 15 minit. Jangkaan snapshot mengikut kadens (`33b46a2`), CI #39 hijau dan Render Live. Kadar kejayaan feed kira-kira 67% (had kadar luar). Cron belum ditukar.
- **1 Jan 2027**: collector tahan gangguan (200/202 dan pengawas), Ringkasan memaparkan umur data dan trend terakhir bila data lama, paras biasa daripada 30 hari, dashboard dwibahasa (butang EN/BM atau `?lang=en`), menu telefon dikemaskan.
