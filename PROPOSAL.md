# Cadangan Projek: Malaysian Airspace Analytics

> Dikemas kini pada 1 Disember 2026 berdasarkan `GUIDE.md`, `PROGRESS.md` dan keadaan sebenar projek. Jika ada proposal asal, selaraskan bahagian yang berbeza.

## Latar belakang

Data pergerakan pesawat dari penerima ADS-B awam tersedia secara langsung, tetapi tidak menyimpan sejarah. Tanpa sejarah, soalan seperti "bila KLIA paling sibuk pada hari bekerja?" tidak boleh dijawab. Projek ini merekod data itu secara berkala dan memaparkannya sebagai analitik sejarah untuk ruang udara Malaysia.

## Objektif

1. Merekod pesawat di ruang udara Malaysia secara automatik dan berterusan. Kadens asal 5 minit, diturunkan kepada 15 minit pada Disember 2026 kerana had jam pengiraan percuma Neon.
2. Menyimpan sejarah dalam pangkalan data yang boleh disoal.
3. Memaparkan corak trafik (mengikut jam, hari, lapangan terbang, syarikat penerbangan) melalui dashboard awam.
4. Menunjukkan amalan kejuruteraan: penjadualan, ujian, CI, deploy dan dokumentasi.

## Skop

**Dalam skop**
- Collector berbilang feed dengan fallback
- Skema Postgres, REST API, ujian
- Dashboard: Ringkasan, Lapangan terbang, Syarikat, peta kepadatan (petak grid, bukan heatmap)
- Jadual ringkasan dan retensi data 30 hari
- Eksport CSV, Excel dan PDF melalui satu menu "Muat turun"
- **Rekod top 10**: ketinggian dan kelajuan pesawat, kekal selepas data mentah dipadam
- Deploy awam dan dokumentasi

**Di luar skop**
- Penjejakan pesawat masa nyata (live map dengan laluan)
- Ramalan atau pembelajaran mesin
- Pengesahan pengguna
- Jumlah rasmi penerbangan (angka ialah apa yang diperhatikan feed awam)

## Pendekatan teknikal

| Komponen | Pilihan |
|---|---|
| Sumber data | adsb.lol (utama), airplanes.live, adsb.fi, OpenSky (fallback) |
| Penjadual | cron-job.org, POST setiap 5 minit (kemudian setiap 15 minit) |
| API | Node.js, Express, Zod |
| Pangkalan data | PostgreSQL di Neon |
| Dashboard | React, TypeScript, Vite, Recharts, Leaflet (peta) |
| Eksport | `exceljs` (Excel), `pdfkit` (PDF), CSV mengikut RFC 4180 |
| Hos | Render (API dan laman statik) |

Seni bina: penjadual memanggil API, API mengambil snapshot dan menyimpannya, dashboard membaca statistik daripada API.

## Fasa dan jadual

| Fasa | Kandungan | Sasaran asal | Status |
|---|---|---|---|
| 1 | Skema, collector | Minggu 1 | Siap |
| 2 | API dan ujian | Minggu 1 | Siap |
| 3 | Dashboard (Ringkasan, Lapangan terbang, Syarikat) | Minggu 2 | Siap |
| 4 | Peta kepadatan, `hourly_stats`, retensi | Minggu 3 | Siap |
| 5 | Eksport, CI penuh, dokumentasi | Minggu 4 | Siap dari segi fungsi (CSV, Excel, PDF, CI, tangkapan skrin, top 10). Baki: tukar cron ke 15 minit, semak kadar kejayaan, ukuran semula sekitar 10 Disember |

Collector didahulukan kerana data tidak boleh diambil semula.

## Kriteria kejayaan

1. Soalan "bila KUL paling sibuk pada hari bekerja?" dijawab dalam kurang 1 minit menggunakan dashboard.
2. Kadar kejayaan collector tinggi dan boleh diukur melalui `/api/stats/collector`. Diukur: 267 daripada 288 snapshot dijangka dalam satu tempoh 24 jam (92.7%). Collector terhenti kira-kira 52 jam pada 16 hingga 18 Nov kerana jadual cron tersilap, jadi ukur semula dengan julat lebih panjang. Pada 1 Dis (selepas 08:00 MYT) kadar ialah kira-kira 67% (9 larian, 6 berjaya, 3 gagal) kerana had kadar feed awam (HTTP 429/403) dan timeout. Sasaran selepas beralih ke 15 minit ialah 90% atau lebih.
3. Masa query pada data penuh diukur dengan `EXPLAIN ANALYZE`, dan dilaporkan sebelum dan selepas jadual ringkasan. Diukur pada data pendek (19 Nov, KUL, 7 hari dengan kira-kira 4.6 hari berdata, `EXPLAIN (ANALYZE, BUFFERS)` di Neon): query lama 5.96 ms, query baharu 1.92 ms. Kedua-duanya ringan pada data beberapa hari, jadi ukuran diulang apabila data mencapai 30 hari (sekitar 10 Disember). Data sintetik 30 hari (tempatan): 55 ms ke 5 ms.
4. Jadual ringkasan sepadan dengan query mentah (spot-check untuk satu hari). Dipenuhi: spot-check 24 jam (267 snapshot, 13,259 jumlah pesawat) memberi 0 percanggahan untuk semua pesawat dan KUL.
5. URL awam berfungsi dan CI hijau. Dipenuhi (CI hijau pada 18 Nov `a4e6456`, disahkan lagi pada 19 Nov `ff4acc0` dan 1 Dis `33b46a2`, CI #39).

## Risiko dan mitigasi

| Risiko | Mitigasi |
|---|---|
| Terma penggunaan penyedia feed menghalang kegunaan | Terma disemak 2 Dis 2026: semua penyedia mensyaratkan kegunaan bukan komersial atau penyelidikan (data adsb.lol: ODbL 1.0), jadi projek dilabel akademik dan sumber dikreditkan (lihat Kredit dan sumber data). Feed alternatif disediakan dalam `feeds.js` |
| Feed utama gagal atau berubah format | Fallback automatik ke feed lain dan OpenSky, kegagalan dilog dalam `collector_runs` |
| Had pengiraan percuma Neon (100 CU-jam sebulan) habis kerana cron kerap | **Berlaku** sekitar 29 Nov: DB, API dan collector terhenti kira-kira 35 jam. Kadens diturunkan kepada 15 minit (anggaran kira-kira 64 CU-jam sebulan, belum diukur) dan API dibetulkan supaya kekal hidup bila DB tiada (`20ed9cb`). Supabase kekal pilihan jika perlu berpindah |
| Storan membesar (diukur sekitar 13,300 baris sehari, kira-kira 0.4 juta baris selepas 30 hari) | Retensi 30 hari selepas diringkaskan, semak saiz selepas seminggu |
| `nearest_apt` disalah tafsir sebagai berlepas atau mendarat | Nota pada caption carta, definisi "dalam 60 km" |
| Pelan percuma Render tidur | Cron berkala menjaga API terjaga, dashboard berupa laman statik. Pada kadens 15 minit selang hampir dengan tempoh tidak aktif Render, jadi dipantau |
| Data hilang bila collector berhenti | Notifikasi emel kegagalan cron-job, jurang kekal sebagai jurang dalam data (bukan diisi 0). Berlaku sekali (16 hingga 18 Nov, kira-kira 52 jam) kerana jadual cron tersilap, dan jurang itu tidak boleh diambil semula |
| `hourly_stats` tertinggal selepas gangguan panjang (jam tidak diringkaskan, `/hourly` menunjukkan 0 palsu) | Berlaku 16 Nov. Maintenance kini meringkaskan dari jam terakhir dalam `hourly_stats` (dihadkan kepada retensi 30 hari), `88b04ba`. Jam yang terlepas dibetulkan dengan upsert sekali jalan |
| Kadar kejayaan feed awam rendah (had kadar 429/403, timeout) | Empat feed dengan fallback, kegagalan dilog dalam `collector_runs`, dipantau selepas beralih ke 15 minit. Pernah kira-kira 67% pada 1 Dis |
| Nilai ketinggian atau kelajuan yang luar biasa (ralat feed) merosakkan top 10 | Had nilai (ketinggian sehingga 15,500 m, kelajuan sehingga 1,200 km/j) dan syarat pemerhatian bersebelahan dengan nilai hampir sama. Beberapa pesawat Vietjet pada sekitar 14,300 m nampak seperti ralat sistematik dan belum ditapis |

## Penafian data

Angka mewakili pesawat yang diperhatikan oleh feed ADS-B awam. Liputan bergantung pada penerima sukarelawan dan bukan bilangan rasmi penerbangan.

**Kategori "Tidak dikenal pasti"**: kira-kira separuh pemerhatian tiada callsign, dan separuh lagi menggunakan nombor pendaftaran pesawat (9M-, N, T7-, VP-, VH-, HS-) sebagai callsign, iaitu penerbangan am dan jet korporat. Bukan syarikat penerbangan komersial yang tiada dalam pemetaan (semakan 19 Nov, 7 hari).

Rekod top 10 ialah nilai tertinggi yang dilaporkan feed, bukan ukuran rasmi, dan tertakluk kepada ralat feed.

## Kredit dan sumber data

Terma penyedia feed disemak pada 2 Disember 2026 (ringkasan, bukan nasihat undang-undang): adsb.lol menerbitkan datanya di bawah ODbL 1.0, manakala airplanes.live, adsb.fi dan OpenSky Network membenarkan kegunaan bukan komersial atau penyelidikan sahaja, dan OpenSky meminta petikan. Oleh itu projek ini dilabel projek akademik, dan kredit penuh dipaparkan pada footer dashboard, dalam README serta pada nota "Sumber" dalam eksport PDF dan Excel. Peta menggunakan petak OpenStreetMap dengan atribusi. KenalLangit (projek berkaitan) memaut ke dashboard ini dan memaparkan waktu paling sibuk daripada API projek ini.
