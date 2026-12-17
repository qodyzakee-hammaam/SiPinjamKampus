# SiPinjam Kampus

Layanan peminjaman barang fasilitas umum kampus berbasis Next.js 16 (App Router), Prisma 7, Neon Postgres + Object Storage, Auth.js v5, dan Upstash Redis. Pengguna masuk dengan akun kampus (`@paramadina.ac.id` atau subdomainnya) untuk melihat katalog, memeriksa kalender ketersediaan bulanan, mengajukan peminjaman, dan mengunduh bukti serah terima. Petugas memproses persetujuan, serah terima, pengembalian, dan inventaris; Admin juga mengelola kategori, aturan, akun pengguna, serta retensi log audit.

## Menjalankan lokal

Prasyarat: Node.js 24+, npm, dan PostgreSQL 16 (via Docker Compose atau Neon).

```bash
npm ci
test -f .env || (umask 077; node -e 'const fs=require("node:fs"),{randomBytes}=require("node:crypto");fs.writeFileSync(".env",fs.readFileSync(".env.example","utf8").replace(/^AUTH_SECRET=$/m,"AUTH_SECRET="+randomBytes(32).toString("hex")).replace(/^SEED_PASSWORD=$/m,"SEED_PASSWORD="+randomBytes(8).toString("hex")),{flag:"wx"})')
docker compose up -d --wait db mailpit
npm run db:setup
npm run dev
```

Buka http://localhost:3000. Kotak surat pengembangan: http://localhost:8025. Seed membuat lima akun `@paramadina.ac.id` (`admin`, `petugas`, `peminjam1–3`), empat kategori, dan 15 barang. Kata sandi akun lokal mengikuti `SEED_PASSWORD` di `.env` (8–16 karakter); seed ulang tidak meresetnya. Gunakan checkout lokal tanpa `.env.local` Production karena Prisma memprioritaskan `.env.local` saat memuat URL migrasi.

## Autentikasi, Token & Keamanan

- **Access Token + Rotating Refresh Token**: sesi Auth.js v5 menggunakan cookie JWT terenkripsi (`HttpOnly`, `AUTH_SECRET`) dengan *access token* berumur pendek dan *refresh token* sekali pakai yang dirotasi otomatis serta disimpan dalam bentuk hash SHA-256 pada tabel `RefreshToken` di PostgreSQL.
  - Deteksi penyalahgunaan (*reuse detection*) mencabut seluruh keluarga sesi bila token lama dipakai ulang di luar jendela toleransi paralel 10 detik.
  - Logout, penonaktifan akun oleh Admin, atau penggantian kata sandi langsung mencabut seluruh *refresh token* terkait; token kedaluwarsa dibersihkan otomatis saat cron harian.
- **Konfigurasi batas di `.env` / `.env.local`**:
  - `ACCESS_TOKEN_MAX_AGE_SECONDS` (default `900` = 15 menit)
  - `REFRESH_TOKEN_MAX_AGE_SECONDS` (default `604800` = 7 hari)
  - `LOGIN_MAX_ATTEMPTS_PER_EMAIL` (default `10`), `LOGIN_MAX_ATTEMPTS_PER_IP` (default `60`), dan `LOGIN_RATE_LIMIT_WINDOW` (default `"1 m"`)
- **Validasi & kekuatan kata sandi**: pendaftaran mandiri (`/daftar`) dan manajemen pengguna Admin mewajibkan kata sandi **8–16 karakter** dengan kombinasi huruf kecil, huruf besar, angka, dan simbol, disertai indikator kekuatan real-time (`Lemah`, `Cukup`, `Kuat`, `Sangat kuat`) serta validasi yang menyala saat tombol **Masuk** / **Daftar** diklik.

## Penyimpanan, Caching & Sinkronisasi Realtime

- **Basis data (Neon Postgres)**: koneksi di `src/lib/db.ts` otomatis menormalisasi parameter `sslmode` lama menjadi `sslmode=verify-full` agar verifikasi TLS tetap ketat tanpa peringatan deprecasi `pg`.
- **Penyimpanan berkas (Neon Object Storage)**: seluruh foto barang, foto serah terima, dan PDF dokumen pendukung (maks. 4 MB) diunggah melalui `POST /api/blob` langsung ke bucket `uploads` di Neon Object Storage (`neon.ts`, `files-sdk/neon`). Pada pengujian luring tanpa kredensial S3 (`AWS_*`), penyimpanan otomatis jatuh ke tabel `StoredFile` di PostgreSQL tanpa folder lokal `./uploads`.
- **Caching & Rate Limit (Upstash Redis)**: Upstash Redis menangani rate limit login/pendaftaran/unggah serta cache *read-through* (`src/lib/cache.ts`) dengan invalidasi otomatis saat mutasi; pengecekan stok transaksi tetap membaca PostgreSQL langsung.
- **Sinkronisasi realtime**: perubahan CRUD pada Admin, Petugas, maupun Peminjam otomatis memperbarui tampilan halaman lain tanpa *refresh* manual melalui `/api/sync` (Upstash Redis + fallback PostgreSQL) dan `BroadcastChannel` antar-tab.

## Antarmuka & Pengalaman Pengguna

- **Landing page & autentikasi**: logo kustom **SiPinjam Kampus** (`icon.svg`, `favicon.ico`, `apple-icon.png`, `BrandLogo`), navbar *condensing floating pill* dengan *scroll-spy*, *Dark Split CTA* + *Tag Marquee*, footer satu baris dengan *gliding link underline*, serta halaman `/login` dan `/daftar` bergaya kartu split terbingkai dengan *Orbital Trust Ring*.
- **Navigasi & kontrol konsisten**: seluruh dropdown di aplikasi menggunakan `<GlideSelect />` (`@hugeicons/react`) dengan palet biru kampus (`#166395`), navigasi seluler terpusat pada *fixed slide-over drawer* (langsung terbuka di posisi gulir mana pun), serta *loading skeleton* pada setiap rute.
- **Identitas visual Serah Terima & Bukti**: membedakan **Pengambilan (`CHECKOUT`)** dengan aksen biru kampus (`primary-*`) dan **Pengembalian (`RETURN`)** dengan aksen hijau emerald (`emerald-*`)—termasuk sorotan merah/amber untuk keterlambatan maupun insiden barang rusak/hilang—pada antrean `/petugas`, detail `/petugas/[id]`, detail peminjam, dan halaman bukti cetak/PDF.

## Pengujian & Pemeriksaan

Seluruh tes dikelompokkan rapi di direktori `tests/`:

```text
tests/
├─ unit/          # 13 file — tes unit murni (Vitest, tanpa database)
├─ integration/   # 13 file — tes integrasi service & PostgreSQL (Vitest)
└─ e2e/           # 11 file — tes browser end-to-end (Playwright)
```

Perintah verifikasi:

```bash
npm run lint
npm run typecheck
npm run test:unit        # cepat, tanpa database
npm run test:integration # butuh PostgreSQL uji (npm run db:setup)
npm test                 # seluruh tes Vitest (unit + integrasi)
npm run build
npm run test:e2e         # tes browser Playwright
```

Tes integrasi dan E2E memakai database uji yang sudah diisi dengan `npm run db:setup`. CI menyediakan PostgreSQL 16 dan Mailpit, serta menjalankan Playwright dengan Chromium. Di luar CI gunakan Google Chrome atau jalankan `npx playwright install chromium` lalu `CI=1 npm run test:e2e`.

## Production

1. **Neon Postgres & Object Storage**:
   - Salin URL **pooled** (`-pooler`) ke `DATABASE_URL` dan URL **direct** ke `DIRECT_URL` (disarankan `sslmode=verify-full`).
   - Provision bucket `uploads` lewat `neon deploy` (berdasarkan `neon.ts`) dan salin `AWS_ACCESS_KEY_ID`, `AWS_SECRET_ACCESS_KEY`, `AWS_ENDPOINT_URL_S3`, `AWS_REGION`, serta `NEON_STORAGE_BUCKET=uploads` ke Environment Variables platform deploy Anda.
2. **Deploy (Vercel atau host Node/serverless pilihan)**:
   - Skrip `npm run vercel-build` menerapkan migrasi Prisma sebelum build produksi.
   - Pastikan seluruh variabel penting di [.env.example](.env.example) terisi di pengaturan environment produksi (`AUTH_SECRET`, `ACCESS_TOKEN_MAX_AGE_SECONDS`, `REFRESH_TOKEN_MAX_AGE_SECONDS`, `LOGIN_MAX_ATTEMPTS_*`, `UPSTASH_REDIS_*`, `RESEND_API_KEY`, `CRON_SECRET`, dan `AWS_*`).
   - Siapkan akun admin pertama dan jalankan smoke test mengikuti [docs/RUNBOOK.md](docs/RUNBOOK.md).

## Panduan singkat per peran

| Peran | Yang bisa dilakukan |
|---|---|
| **Peminjam** | Lihat katalog, filter kalender ketersediaan per bulan/tahun, ajukan pinjaman (dokumen wajib untuk kategori tertentu), pantau status & unduh **Bukti pengambilan/pengembalian** di **Peminjaman Saya**, batalkan sebelum barang diambil |
| **Petugas** | Semua akses Peminjam, ditambah **Ringkasan Peminjaman**, **Persetujuan** (setujui, tolak beralasan, atau minta revisi), **Serah Terima** (catat pengambilan/pengembalian beserta foto kondisi & bukti cetak/PDF), **Kelola Barang** (CRUD barang, stok rusak, riwayat barang, ekspor CSV) |
| **Admin** | Semua akses Petugas, ditambah **Administrasi**: kategori & aturan peminjaman, manajemen akun pengguna, serta peninjauan & pembersihan retensi **Log Audit** |

Alur status: `PENDING → APPROVED → CHECKED_OUT → RETURNED`, dengan cabang `DRAFT` (perlu revisi), `REJECTED`, `CANCELLED`, dan `OVERDUE`. Setiap pengajuan dari peran **Peminjam** (`BORROWER`) selalu masuk status `PENDING` dan memerlukan persetujuan Petugas atau Admin.

## Dokumentasi dan operasi

- [docs/API.md](docs/API.md) — route handler, server action, bentuk galat.
- [docs/RUNBOOK.md](docs/RUNBOOK.md) — deploy, cron, smoke test, rollback, rotasi secret, backup/restore.
- [docs/DECISIONS.md](docs/DECISIONS.md) — keputusan teknis dan penyimpangan dari `PRD.md`.
- [AGENTS.md](AGENTS.md) — panduan arsitektur, rencana fase, invarian bisnis, standar kode.
- [CHANGELOG.md](CHANGELOG.md) — riwayat perubahan tiap pembaruan.

Health check untuk monitoring: `GET /api/health` mengembalikan `200` `{"status":"ok"}` bila database dapat dijangkau, atau `503` tanpa membocorkan detail koneksi.

## Lisensi

Proyek ini dilisensikan di bawah [MIT License](LICENSE).
