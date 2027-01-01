# Malaysian Airspace Analytics

Merekod aktiviti pesawat di ruang udara Malaysia secara berkala (setiap 5 minit, kemudian 15 minit) ke PostgreSQL, kemudian memaparkannya sebagai dashboard analitik sejarah.

> Angka ialah **pesawat yang diperhatikan oleh feed ADS-B awam**, bukan jumlah rasmi penerbangan. Liputan feed bergantung pada penerima sukarelawan, jadi sesetengah kawasan mungkin kurang tepat.

**Dashboard:** https://airspace-dashboard.onrender.com
**API:** https://malaysian-airspace-analytics.onrender.com/api/health

> Kedua-dua perkhidmatan berjalan pada pelan percuma Render. Permintaan pertama selepas tempoh tidak aktif boleh lambat sehingga 50 saat.

## Seni bina

```
cron-job.org ──(POST tiap 15 min)──> Render: API (Node/Express) ──> Neon: PostgreSQL
cron-job.org ──(POST sekali sehari)──>        |  /api/maintenance
                                              ^
Render: Dashboard (React, laman statik) ──────┘  (GET /api/stats/*)
```

Penjadual luaran digunakan kerana pelan percuma Render tidur bila tiada permintaan. Panggilan berkala juga menjaga API sentiasa terjaga. Kadens asalnya 5 minit dan diturunkan kepada 15 minit (cron ditukar pada atau selepas 2 Dis 2026, 12:00 MYT) untuk menjimatkan jam pengiraan Neon (lihat Had yang diketahui). Satu job harian lagi memanggil `/api/maintenance` untuk ringkasan setiap jam dan retensi data.

## Ciri semasa

- **Dwibahasa**: Bahasa Malaysia dan English (butang EN/BM, atau pautan dengan `?lang=en`). Fail eksport kekal dalam Bahasa Malaysia
- **Pulih sendiri**: jika penjadual luaran berhenti, server mengumpul data sendiri selagi ia terjaga, dan dashboard menunjukkan dengan jelas bila data sudah lama
- **Collector**: mengambil snapshot pesawat dari tiga wilayah (Semenanjung, Sarawak, Sabah) dengan fallback antara beberapa feed
- **Ringkasan**: bilangan pesawat sekarang, syarikat penerbangan, pesawat tertinggi dan terlaju, trend 24 jam, status collector
- **Lapangan terbang**: ranking, carta setiap jam (jam tanpa data ditunjukkan sebagai garis terputus), dan grid corak mingguan (hari × jam) bagi setiap lapangan terbang
- **Syarikat**: ranking dan carta campuran syarikat mengikut masa
- **Peta**: kepadatan kedudukan pesawat (24 jam, 7 hari, 30 hari)
- **Rekod pesawat**: top 10 pesawat paling tinggi dan paling laju (7 hari, 30 hari, semua masa) pada halaman Ringkasan
- **Eksport**: satu menu "Muat turun" (Excel, CSV, PDF) untuk jadual jam dan ranking syarikat. CSV ialah data mentah, Excel bertema (`.xlsx` dengan ringkasan KPI, bar data dan penapis), PDF dibina dengan `pdfkit`
- **Ringkasan setiap jam dan retensi**: jadual `hourly_stats` menyimpan ringkasan kekal, manakala data mentah (`observations`) dipadam selepas 30 hari

Lihat [PROGRESS.md](PROGRESS.md) untuk status terkini dan perkara yang akan datang.

## Tangkapan skrin

![Ringkasan: kad KPI dan carta 24 jam](docs/screenshots/ringkasan.png)

![Lapangan terbang: carta mengikut jam (ruang kosong = jam tanpa data) dan menu Muat turun](docs/screenshots/lapangan-terbang-kul.png)

![Syarikat penerbangan](docs/screenshots/syarikat.png)

![Peta pesawat langsung](docs/screenshots/peta.png)

## Teknologi

| Lapisan | Pilihan |
|---|---|
| Pangkalan data | PostgreSQL (Neon, wilayah Singapore) |
| API | Node.js 20+, Express 5, Zod, `pg`, `exceljs` (eksport Excel), `pdfkit` (eksport PDF) |
| Dashboard | React, TypeScript, Vite, Recharts, Leaflet |
| Ujian | Vitest, Supertest |
| Hos | Render (API dan laman statik), cron-job.org (penjadual) |

## Struktur

```
server/   API, collector, penyelenggaraan, skema SQL, ujian
client/   Dashboard React + Vite
.github/  CI dan penjadual alternatif
GUIDE.md  Panduan pembinaan langkah demi langkah
PROGRESS.md  Status terkini dan log perubahan
PROPOSAL.md  Cadangan projek, kriteria kejayaan dan risiko
explain-hourly.sql  EXPLAIN ANALYZE sebelum dan selepas untuk /hourly
```

## Mula pantas (tempatan)

### Server
```bash
cd server
cp .env.example .env        # isi DATABASE_URL dan COLLECTOR_SECRET
npm install
npm run migrate
npm run dev
curl -X POST -H "x-collector-secret: <rahsia>" localhost:3000/api/collect
```

Migrasi (termasuk `002_hourly_stats.sql`) dijalankan semasa permulaan server.

### Dashboard
```bash
cd client
npm install
echo VITE_API_URL=http://localhost:3000 > .env.local
npm run dev                 # http://localhost:5173
```

Server tempatan memerlukan `server/.env` (salin `.env.example`; `CORS_ORIGIN=http://localhost:5173`). Server dan dashboard dijalankan dalam dua tetingkap berasingan. Dashboard tempatan tidak boleh membaca API di Render secara terus kerana `CORS_ORIGIN` di Render hanya membenarkan URL dashboard.

### Nota untuk Windows (PowerShell)
- Guna `curl.exe`, bukan `curl` (alias PowerShell berbeza).
- Jika `npm` disekat, jalankan sekali: `Set-ExecutionPolicy -Scope CurrentUser RemoteSigned`
- Dalam `.env`, letak `DATABASE_URL` sebagai **satu baris sahaja**. Jangan biarkan baris contoh lama kekal.
- Dalam folder `client`, cipta `.env.local` dengan `Set-Content .env.local "VITE_API_URL=http://localhost:3000" -Encoding ascii`. Dalam PowerShell 5.1, `echo ... > .env.local` menulis UTF-16, yang tidak dibaca dengan betul oleh Vite.
- Guna `git clone`, bukan muat turun ZIP (ZIP tiada `.git`, jadi tidak boleh commit atau push). `server/.env` dan `client/.env.local` tidak ada dalam git, jadi cipta semula pada setiap komputer. Jalankan `git pull` sebelum bekerja.

## Pemboleh ubah persekitaran

| Pemboleh ubah | Tempat | Fungsi |
|---|---|---|
| `DATABASE_URL` | server | Sambungan Postgres. Guna sambungan **langsung** (tanpa `-pooler`) kerana collector guna advisory lock |
| `COLLECTOR_SECRET` | server | Rahsia untuk header `x-collector-secret` pada `/api/collect` dan `/api/maintenance` |
| `CORS_ORIGIN` | server | Asal yang dibenarkan membaca API (URL dashboard) |
| `PORT` | server | Lalai 3000 (Render menetapkannya sendiri) |
| `CACHE_TTL_MS` | server | Cache respons statistik, lalai 60000 |
| `VITE_API_URL` | client | Alamat asas API, tanpa garis condong di hujung |

## Endpoint API

| Kaedah | Laluan | Fungsi |
|---|---|---|
| POST | `/api/collect` | Ambil snapshot (perlu header `x-collector-secret`). 200 dengan `ok:false` jika feed atau DB gagal, 202 jika larian melebihi 20 saat |
| POST | `/api/maintenance` | Ringkas data ke `hourly_stats` dan padam `observations` lebih 30 hari (perlu header `x-collector-secret`) |
| GET | `/api/health` | Semak hidup + sambungan DB (503 jika DB tidak tersedia, proses kekal hidup) |
| GET | `/api/stats/overview` | Ringkasan terkini + trend 24 jam vs paras biasa |
| GET | `/api/stats/hourly?airport=KUL&from=&to=` | Purata pesawat setiap jam (masa Malaysia). Membaca `hourly_stats`, jadi sejarah kekal selepas 30 hari |
| GET | `/api/stats/airports` | Senarai lapangan terbang |
| GET | `/api/stats/airports/compare` | Banding lapangan terbang |
| GET | `/api/stats/airports/:code/weekly` | Grid hari × jam |
| GET | `/api/stats/airlines` | Ranking syarikat penerbangan |
| GET | `/api/stats/airlines/timeseries?bucket=day` | Siri masa syarikat |
| GET | `/api/stats/density?from=&to=&grid=0.1` | Kiraan kedudukan pesawat mengikut grid darjah (untuk peta) |
| GET | `/api/stats/export.csv?type=hourly&airport=KUL` | Muat turun CSV. `type` ialah `hourly` atau `airlines`; `airport`, `from`, `to`, `top` pilihan. Julat dan had sama seperti endpoint JSON |
| GET | `/api/stats/export.xlsx?type=hourly&airport=KUL` | Muat turun Excel bertema. Parameter dan had sama seperti `export.csv`. `type=hourly` memberi helaian Ringkasan dan Data, `type=airlines` memberi helaian Ranking |
| GET | `/api/stats/export.pdf?type=hourly&airport=KUL` | Muat turun PDF. Parameter sama seperti `export.csv`. Dibina dengan `pdfkit` daripada query data yang sama dengan CSV dan Excel |
| GET | `/api/stats/records?metric=altitude&period=all&limit=10` | Top pesawat paling tinggi atau paling laju. `metric`: `altitude` (meter) atau `speed` (km/j). `period`: `week`, `month` atau `all`. `limit`: 1 hingga 20, lalai 10. Parameter tidak sah memberi 400 |
| GET | `/api/stats/collector` | Kadar kejayaan collector |

`from` dan `to` ialah tarikh ISO. Lalai ialah 7 hari terakhir, maksimum 90 hari.

## Ringkasan setiap jam dan retensi

`POST /api/maintenance` dipanggil sekali sehari (cron-job.org, 04:00 Asia/Kuala_Lumpur) dan melakukan tiga perkara mengikut urutan:

1. Meringkaskan 48 jam terakhir ke `hourly_stats` (jam penuh sahaja). Jika jam terakhir dalam `hourly_stats` lebih lama daripada 48 jam (contohnya selepas gangguan panjang), ringkasan bermula dari jam itu, dihadkan kepada tempoh retensi 30 hari. Selamat dijalankan berulang kali.
2. Meringkaskan semua jam yang akan dipadam.
3. Memadam `observations` yang lebih 30 hari.

Sebelum pemadaman, maintenance juga mengemas kini jadual `records` (lihat bahagian Rekod pesawat paling tinggi dan paling laju).

`hourly_stats` mempunyai satu baris bagi setiap (jam, lapangan terbang): `snapshots`, `aircraft_sum` dan `peak_aircraft`. Baris dengan `airport = '*'` mewakili semua pesawat. Purata dikira sebagai `aircraft_sum / snapshots`, jadi snapshot tanpa pesawat dikira 0, sama seperti `/hourly`. Jadual `snapshots` tidak dipadam kerana kecil (288 baris sehari pada 5 minit, 96 pada 15 minit).

`/api/stats/hourly` membaca `hourly_stats` untuk jam penuh yang sudah diringkaskan. Data mentah hanya diimbas di dua hujung julat yang belum diringkaskan (jam separa di permulaan dan jam terkini), kerana ringkasan dijalankan sekali sehari. Hasilnya sama dengan pengiraan penuh daripada data mentah, dan sejarah jam demi jam kekal selepas data mentah dipadam.

Ujian manual (tempatan):
```powershell
$s = (Get-Content server\.env | Select-String '^COLLECTOR_SECRET=').Line.Split('=',2)[1]
curl.exe -s -X POST -H "x-collector-secret: $s" http://localhost:3000/api/maintenance
```
Jangkaan: `{"ok":true,"summarizedRows":...,"deletedObservations":0,"recordsUpdated":...,...}`.

## Rekod pesawat paling tinggi dan paling laju

Panel "Top 10" pada halaman Ringkasan menunjukkan pesawat tertinggi (meter) dan terlaju (km/j) untuk 7 hari, 30 hari atau semua masa, satu baris bagi setiap pesawat. Ia dibaca melalui `GET /api/stats/records`.

- **Jadual `records`** (`server/sql/003_records.sql`): kunci utama `(metric, icao24)`, satu baris bagi setiap pesawat bagi setiap metrik. Disimpan berasingan kerana `observations` dipadam selepas 30 hari, sedangkan rekod "semua masa" mesti kekal.
- **Dikemas kini oleh maintenance** sebelum pemadaman, dan hanya menaikkan nilai (`WHERE EXCLUDED.value > records.value`). Jika `records` kosong, ia diisi daripada semua data sedia ada.
- **`period=week` dan `month`** dikira daripada `observations` (7 dan 30 hari). **`period=all`** menggabungkan `records` dengan data terkini selepas jam terakhir yang diringkaskan.
- **Tapis nilai luar biasa**: ketinggian dalam (0, 15,500] m dan kelajuan dalam (0, 1,200] km/j. Satu nilai hanya dikira jika pesawat yang sama mempunyai pemerhatian bersebelahan dalam tetingkap `NEIGHBOR_MINUTES` (mesti lebih besar daripada selang kadens collector) dengan nilai sekurang-kurangnya 80% daripadanya.
- **Had**: beberapa pesawat Vietjet muncul pada sekitar 14,300 m (kira-kira 47,000 kaki), yang nampak seperti ralat feed sistematik dan belum ditapis. Jet korporat pada ketinggian hampir sama dianggap munasabah.

## Keputusan reka bentuk

1. **Purata mengira snapshot tanpa pesawat sebagai 0** (`LEFT JOIN`). Jika tidak, jam yang sunyi akan nampak lebih sibuk daripada sebenar.
2. **Larian gagal tidak mencipta snapshot.** Jurang data kekal sebagai jurang, bukan 0. Setiap titik carta membawa bilangan `snapshots` (jangkaan 12 sejam pada kadens 5 minit, 4 sejam pada 15 minit, mengikut `cadence.js`) supaya jam tidak lengkap boleh ditandakan.
3. **Pesawat di darat dibuang**, supaya "ruang udara" bermaksud pesawat di udara.
4. **Semua masa dikumpul dalam Asia/Kuala_Lumpur di SQL**, bukan di pelayar.
5. **Penjadual luaran**, kerana pelan percuma Render tidur dan GitHub Actions cron boleh lewat beberapa minit.
6. **Ringkas dahulu, baru padam.** Data mentah hanya dipadam selepas jamnya diringkaskan ke `hourly_stats`, dan ringkasan disahkan terhadap data mentah dengan query padanan (spot-check).
7. **`/hourly` hibrid.** Ringkasan dibaca untuk jam penuh yang sudah diringkaskan, data mentah untuk selebihnya, supaya hasil sentiasa terkini dan sejarah lama kekal.
8. **Ringkasan mesti pulih sendiri selepas gangguan.** Tetingkap tetap 48 jam tidak cukup bila collector atau cron terhenti lebih lama, kerana jam yang terlepas jatuh di luar tetingkap dan `/hourly` menganggapnya sudah diringkaskan (dipaparkan sebagai 0 pesawat). Maintenance kini bermula dari jam terakhir yang diringkaskan.
9. **Kadens 15 minit.** Pada 5 minit Neon tidak sempat tidur (kira-kira 6 CU-jam sehari), jadi kuota 100 CU-jam sebulan habis dalam kira-kira 17 hari. Pada 15 minit dianggar kira-kira 64 CU-jam sebulan. Jangkaan snapshot sejam bergantung pada tarikh (`server/src/lib/cadence.js` dan `client/src/lib/cadence.ts`), jadi pemalar itu mesti sepadan dengan masa cron ditukar.
10. **API kekal hidup bila DB tiada.** Server mula mendengar dahulu, kemudian cuba `migrate` setiap 60 saat sehingga berjaya, dan `/api/health` memberi 503 sementara itu. Sebelum ini `migrate` yang gagal meruntuhkan seluruh servis.
11. **Top 10 dalam jadual berasingan**, bukan daripada `observations` sahaja, supaya rekod melepasi had retensi 30 hari.

## Hasil ukuran dan pelajaran

Diukur pada data sekitar 9 hari (termasuk jurang 52 jam), 19 November 2026. Ukuran diulang apabila data mencapai 30 hari (sekitar 10 Disember).

| Perkara | Hasil |
|---|---|
| Kadar pengumpulan | 267 daripada 288 snapshot dijangka (92.7%) dalam satu tempoh 24 jam. Belum diukur semula dengan mengambil kira jurang 52 jam |
| Ringkasan lawan data mentah | Spot-check 24 jam (267 snapshot, 13,259 jumlah pesawat): 0 percanggahan untuk semua pesawat dan untuk KUL |
| Masa query `/hourly` (KUL, 7 hari, kira-kira 4.6 hari berdata) | Query lama 5.96 ms, query baharu 1.92 ms (Execution Time terendah daripada larian berulang, `EXPLAIN (ANALYZE, BUFFERS)` di Neon). Skrip: `explain-hourly.sql` |
| Masa query pada data sintetik 30 hari (tempatan, kira-kira 408,000 baris) | 7 hari: 17 ms ke 3 ms. 30 hari: 55 ms ke 5 ms. Hasil sama pada 32 kombinasi julat dan lapangan terbang |
| Anggaran storan | Kira-kira 13,300 baris `observations` sehari, kira-kira 0.4 juta selepas 30 hari (pada kadens 5 minit) |
| Kadar kejayaan collector, 1 Dis (selepas 08:00 MYT) | 9 larian, 6 berjaya, 3 gagal (kira-kira 67%). Kegagalan: 429, 403 dan timeout daripada feed awam |
| Jam pengiraan Neon | Pada 5 minit kira-kira 6 CU-jam sehari (kuota 100 CU-jam habis dalam kira-kira 17 hari, sepadan dengan kejadian 29 Nov). Pada 15 minit dianggar kira-kira 64 CU-jam sebulan, belum diukur |

Pada data beberapa hari kedua-dua query ringan. Faedah sebenar jadual ringkasan ialah sejarah jam demi jam yang kekal selepas data mentah dipadam.

### Tiga kejadian sebenar

1. **Collector terhenti kira-kira 52 jam (16 hingga 18 Nov).** Jadual `airspace-collect` di cron-job.org tersilap ditetapkan sekali sehari. Data ADS-B awam tidak boleh diambil semula, jadi jurang itu kekal sebagai jurang dalam data, bukan diisi dengan 0. Pelajaran: selepas mengubah jadual cron, sahkan "Next execution" dan larian berjaya yang pertama.
2. **Jam sifar palsu pada `/hourly`.** `hourly_stats` berhenti pada 16 Nov 03:00 MYT, jadi jam 04:00 hingga 11:00 tidak pernah diringkaskan dan carta KUL menunjukkan 0 pesawat, angka palsu dan bukan trafik sebenar. Punca (yakin separa): maintenance hanya meringkaskan 48 jam terakhir, jadi jam yang terlepas semasa gangguan jatuh di luar tetingkap itu, dan query hibrid menganggap jam di tengah julat sudah diringkaskan. Data dibetulkan dengan upsert sekali jalan dan disahkan terhadap `observations`, kemudian maintenance dibetulkan supaya bermula dari jam terakhir yang diringkaskan. Pembetulan kekal diuji dengan pool tiruan dan CI. Larian harian sebenar pertama selepas pembetulan (20 Nov 04:00 MYT) berjaya dan `max(hour)` sepadan dengan jangkaan. Laluan pemulihan gangguan lebih 48 jam sendiri hanya diuji dengan pool tiruan, kerana belum ada gangguan baharu. Pelajaran: ringkasan yang idempotent mesti boleh pulih daripada gangguan yang lebih panjang daripada tetingkapnya, dan sentiasa sahkan ringkasan terhadap data mentah.
3. **Kuota pengiraan Neon habis (29 Nov hingga 1 Dis).** Neon pelan percuma mengehadkan 100 CU-jam sebulan dan kuota habis sekitar 29 Nov malam. DB, API dan collector terhenti kira-kira 35 jam sehingga kuota ditetapkan semula (1 Dis). Semasa permulaan, `migrate()` melempar ralat dan meruntuhkan servis Render, dan cron-job.org melumpuhkan job collector selepas kegagalan berulang. Data yang tidak dikumpul tidak boleh diambil semula, jadi jurang kekal. Dibetulkan dengan `20ed9cb` (server kekal hidup tanpa DB), collector didayakan semula secara manual, dan kadens diturunkan kepada 15 minit. Pelajaran: permulaan servis tidak patut bergantung pada DB, dan kos kadens mesti dikira terhadap kuota percuma sebelum dipilih.

## Had yang diketahui

- `nearest_apt` bermaksud pesawat berada dalam lingkungan **60 km** dari lapangan terbang, bukan bukti berlepas atau mendarat.
- Data ADS-B awam tidak boleh diambil semula. Setiap hari collector tidak berjalan, data hari itu hilang. Dalam satu tempoh 24 jam yang diukur, 267 daripada 288 snapshot dijangka berjaya dikumpul (kira-kira 92.7%). Collector juga terhenti kira-kira 52 jam pada 16 hingga 18 Nov 2026 kerana jadual cron tersilap, dan data itu tidak boleh diambil semula.
- Corak mingguan hanya bermakna selepas beberapa minggu pengumpulan.
- **"Tidak dikenal pasti"**: kira-kira separuh pemerhatian tiada callsign, dan separuh lagi menggunakan nombor pendaftaran pesawat (9M-, N, T7-, VP-, VH-, HS-) sebagai callsign, iaitu penerbangan am dan jet korporat. Bukan syarikat penerbangan komersial yang tiada dalam pemetaan. Syarikat disimpan semasa pengumpulan, jadi perubahan pemetaan hanya terpakai pada data masa depan.
- Selepas 30 hari, data mentah (`observations`) dipadam. `/hourly` terus memberi sejarah jam demi jam daripada `hourly_stats`, tetapi endpoint yang masih membaca `observations` (`/airports/compare`, `/airports/:code/weekly`, `/airlines`, `/airlines/timeseries`, `/density`) hanya merangkumi 30 hari terakhir.
- Kadar kejayaan feed awam turun kepada kira-kira 67% pada 1 Dis kerana had kadar (HTTP 429/403) dan timeout. Ini bukan ralat kod. Dijangka berkurang pada kadens 15 minit.
- Pelan percuma Neon (100 CU-jam sebulan) pernah habis (29 Nov hingga 1 Dis, kira-kira 35 jam data hilang). Pada kadens 15 minit resolusi data separuh daripada 5 minit.
- Nilai top 10 ialah apa yang dilaporkan feed. Had nilai dikenakan, tetapi ralat sistematik (contohnya beberapa pesawat Vietjet pada sekitar 14,300 m) belum ditapis.
- Semua sumber data mensyaratkan kegunaan bukan komersial atau penyelidikan (lihat [Kredit dan sumber data](#kredit-dan-sumber-data)). Projek ini ialah projek akademik. Semak terma asal setiap penyedia sebelum sebarang kegunaan komersial.

## Ujian

```bash
cd server
npm test                    # ujian unit sahaja jika tiada pangkalan data ujian
TEST_DATABASE_URL=postgres://user:pass@localhost/airspace_test npm test   # termasuk ujian API
```

**Amaran:** ujian API menjalankan `DROP SCHEMA public CASCADE` pada pangkalan data yang ditetapkan oleh `TEST_DATABASE_URL`. Jangan sekali-kali guna pangkalan data production (Neon). Guna pangkalan data tempatan atau branch ujian berasingan.

Dashboard:
```bash
cd client
npm test                    # Vitest
npm run build
```

CI (`.github/workflows/ci.yml`) menjalankan dua job: `server` (ujian dengan Postgres 16) dan `client` (`npm ci`, `npm test`, `npm run build`).

Keputusan terakhir (1 Jan 2027): server 81 ujian lulus dengan Postgres (tanpa Postgres, ujian bergantung DB dilangkau dan dijalankan oleh CI), client 41 lulus. Tiada ujian server khusus untuk `records.js` dalam repo lagi.

## Kredit dan sumber data

Data pesawat dikumpul daripada feed ADS-B awam berikut. Collector menggunakan sandaran automatik, jadi mana-mana satu boleh menjadi sumber bagi sesuatu snapshot.

| Sumber | Nota syarat (ringkasan, disemak 2 Dis 2026) |
|---|---|
| [adsb.lol](https://adsb.lol) | Feed utama. Data berlesen ODbL 1.0 (atribusi diperlukan) |
| [airplanes.live](https://airplanes.live) | API untuk kegunaan bukan komersial, tanpa SLA atau jaminan uptime |
| [adsb.fi](https://adsb.fi) | Data terbuka untuk kegunaan peribadi dan bukan komersial |
| [OpenSky Network](https://opensky-network.org) | Penyelidikan dan kegunaan bukan komersial. Penerbitan yang menggunakan datanya (termasuk laman web) patut memetik "The OpenSky Network, https://opensky-network.org" |

- Peta: petak &copy; [penyumbang OpenStreetMap](https://www.openstreetmap.org/copyright) (ODbL).
- Pustaka: React, Vite, Recharts, Leaflet, Express, `pg`, `exceljs`, `pdfkit`. Pangkalan data di Neon, hos di Render, penjadual cron-job.org.
- Semua sumber data di atas mensyaratkan kegunaan bukan komersial atau penyelidikan. Projek ini ialah projek akademik dan dilabel sedemikian dalam dashboard. Syarat penyedia boleh berubah, jadi semak terma asal sebelum sebarang kegunaan komersial.
- Atribusi turut dipaparkan pada footer dashboard dan pada nota "Sumber" dalam eksport PDF dan Excel.

### Projek berkaitan

[KenalLangit](https://kenal-langit-2-0.onrender.com) ([kod](https://github.com/armehh/kenal-langit-2.0)) ialah app pembelajaran kod lapangan terbang Malaysia (peta, kuiz, kad belajar). Ia memaparkan waktu paling sibuk setiap lapangan terbang daripada API projek ini (`/api/stats/hourly`) dan memaut kembali ke dashboard ini.
