# SiPinjam Kampus

Layanan peminjaman barang fasilitas umum kampus. Masuk dengan akun kampus (`@paramadina.ac.id` atau subdomainnya) untuk melihat katalog, memeriksa ketersediaan kalender bulanan, mengajukan pinjaman, dan memantau riwayat serta bukti serah terima. Petugas memproses persetujuan, serah terima, pengembalian, dan inventaris; Admin juga mengatur kategori, aturan, akun pengguna, dan retensi log audit.

## Menjalankan lokal

Prasyarat: Node.js 24+, npm, dan PostgreSQL 16 (via Docker Compose atau Neon).

```bash
npm ci
test -f .env || (umask 077; node -e 'const fs=require("node:fs"),{randomBytes}=require("node:crypto");fs.writeFileSync(".env",fs.readFileSync(".env.example","utf8").replace(/^AUTH_SECRET=$/m,"AUTH_SECRET="+randomBytes(32).toString("hex")).replace(/^SEED_PASSWORD=$/m,"SEED_PASSWORD="+randomBytes(16).toString("hex")),{flag:"wx"})')
docker compose up -d --wait db mailpit
npm run db:setup
npm run dev
```

Buka http://localhost:3000. Kotak surat pengembangan: http://localhost:8025. Seed membuat lima akun `@paramadina.ac.id` (`admin`, `petugas`, `peminjam1–3`), empat kategori, dan 15 barang. Kata sandi akun lokal adalah `SEED_PASSWORD` di `.env`; seed ulang tidak meresetnya. Gunakan checkout lokal tanpa `.env.local` Production karena Prisma memprioritaskan `.env.local` saat memuat URL migrasi.

## Penyimpanan, Caching & Sinkronisasi Realtime

- **Penyimpanan berkas (Neon Object Storage)**: seluruh foto barang, foto serah terima, dan PDF dokumen pendukung (maks. 4 MB) diunggah melalui `POST /api/blob` langsung ke bucket `uploads` di Neon Object Storage (`neon.ts`, `files-sdk/neon`). Pada pengujian luring tanpa kredensial S3 (`AWS_*`), penyimpanan otomatis jatuh ke tabel `StoredFile` di PostgreSQL tanpa folder lokal `./uploads`.
- **Caching & Rate Limit (Upstash Redis)**: Upstash Redis menangani rate limit login/pendaftaran/unggah serta cache *read-through* (`src/lib/cache.ts`) dengan invalidasi otomatis saat mutasi; pengecekan stok transaksi tetap membaca PostgreSQL langsung.
- **Sinkronisasi realtime**: perubahan CRUD pada Admin, Petugas, maupun Peminjam otomatis memperbarui tampilan halaman lain tanpa *refresh* manual melalui `/api/sync` (Upstash Redis + fallback PostgreSQL) dan `BroadcastChannel` antar-tab.

## Pemeriksaan

Jalankan `npm run lint`, `npm run typecheck`, `npm test`, `npm run build`, lalu `npm run test:e2e`. Tes integrasi dan E2E memakai database uji yang sudah diisi dengan `npm run db:setup`; keduanya membuat data uji. CI menyediakan PostgreSQL 16 dan Mailpit, serta menjalankan Playwright dengan Chromium. Di luar CI gunakan Google Chrome atau jalankan `npx playwright install chromium` dan gunakan `CI=1 npm run test:e2e`.

## Production

1. **Neon Postgres & Object Storage**:
   - Salin URL **pooled** (`-pooler`) ke `DATABASE_URL` dan URL **direct** ke `DIRECT_URL` (untuk migrasi Prisma).
   - Provision bucket `uploads` lewat `neon deploy` (berdasarkan `neon.ts`) dan salin `AWS_ACCESS_KEY_ID`, `AWS_SECRET_ACCESS_KEY`, `AWS_ENDPOINT_URL_S3`, `AWS_REGION`, serta `NEON_STORAGE_BUCKET=uploads` ke Environment Variables Vercel.
2. **Vercel Production**:
   - Push ke `main` memicu deploy Production. `npm run vercel-build` menerapkan migrasi sebelum build.
   - Simpan semua rahasia di pengaturan environment Vercel; jangan menyalin kredensial pengembangan ke Production.
   - Siapkan admin pertama dan jalankan smoke test mengikuti [runbook](docs/RUNBOOK.md).

## Panduan singkat per peran

| Peran | Yang bisa dilakukan |
|---|---|
| **Peminjam** | Lihat katalog, filter kalender ketersediaan per bulan/tahun, ajukan pinjaman (dokumen wajib untuk kategori tertentu), pantau status & unduh **Bukti pengambilan/pengembalian** di **Peminjaman Saya**, batalkan sebelum barang diambil |
| **Petugas** | Semua akses Peminjam, ditambah **Ringkasan Peminjaman**, **Persetujuan** (setujui, tolak beralasan, atau minta revisi), **Serah Terima** (catat pengambilan/pengembalian beserta foto kondisi & bukti PDF), **Kelola Barang** (CRUD barang, stok rusak, riwayat barang, ekspor CSV) |
| **Admin** | Semua akses Petugas, ditambah **Administrasi**: kategori & aturan peminjaman, manajemen akun pengguna, serta peninjauan & pembersihan retensi **Log Audit** |

Alur status: `PENDING → APPROVED → CHECKED_OUT → RETURNED`, dengan cabang `DRAFT` (perlu revisi), `REJECTED`, `CANCELLED`, dan `OVERDUE`. Setiap pengajuan dari peran **Peminjam** (`BORROWER`) selalu masuk status `PENDING` dan memerlukan persetujuan Petugas atau Admin.

## Dokumentasi dan operasi

- [docs/API.md](docs/API.md) — route handler, server action, bentuk galat.
- [docs/RUNBOOK.md](docs/RUNBOOK.md) — deploy, cron, smoke test, rollback, rotasi secret, backup/restore.
- [docs/DECISIONS.md](docs/DECISIONS.md) — keputusan teknis dan penyimpangan dari `PRD.md`.
- [AGENTS.md](AGENTS.md) — panduan arsitektur, rencana fase, invarian bisnis, standar kode.
- [CHANGELOG.md](CHANGELOG.md) — riwayat perubahan tiap pembaruan.

Health check untuk monitoring: `GET /api/health` mengembalikan `200` `{"status":"ok"}` bila database dapat dijangkau, atau `503` tanpa membocorkan detail koneksi.
