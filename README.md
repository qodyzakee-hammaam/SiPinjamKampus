# SiPinjam Kampus

Layanan peminjaman barang fasilitas umum kampus. Masuk dengan akun kampus untuk melihat katalog, memeriksa ketersediaan, mengajukan pinjaman, dan membuka riwayat peminjaman sendiri. Petugas mengelola inventaris; admin juga mengatur kategori, aturan dan akun.

## Menjalankan lokal

Prasyarat: Node.js 24+, npm, Docker Compose dengan dukungan `--wait`.

```bash
npm ci
test -f .env || (umask 077; node -e 'const fs=require("node:fs"),{randomBytes}=require("node:crypto");fs.writeFileSync(".env",fs.readFileSync(".env.example","utf8").replace(/^AUTH_SECRET=$/m,"AUTH_SECRET="+randomBytes(32).toString("hex")).replace(/^SEED_PASSWORD=$/m,"SEED_PASSWORD="+randomBytes(16).toString("hex")),{flag:"wx"})')
docker compose up -d --wait db mailpit
npm run db:setup
npm run dev
```

Buka http://localhost:3000. Kotak surat pengembangan: http://localhost:8025. Seed membuat enam akun `@kampus.ac.id` (admin, petugas, penyetuju, peminjam1–3), empat kategori dan 15 barang. Kata sandi akun lokal adalah `SEED_PASSWORD` di `.env`; seed ulang tidak meresetnya. Gunakan checkout lokal tanpa `.env.local` Production karena Prisma memprioritaskan `.env.local` saat memuat URL migrasi.

## Pemeriksaan

Jalankan `npm run lint`, `npm run typecheck`, `npm test`, `npm run build`, lalu `npm run test:e2e`. Tes integrasi dan E2E memakai database uji yang sudah diisi dengan `npm run db:setup`; keduanya membuat data. CI menyediakan PostgreSQL 16 dan Mailpit, serta menjalankan Playwright dengan Chromium. Di luar CI gunakan Google Chrome atau jalankan `npx playwright install chromium` dan gunakan `CI=1 npm run test:e2e`.

## Preview

Untuk Neon, pilih branch dan database di menu **Connect**. Salin URL dengan **Connection pooling** aktif (host `-pooler`) ke `DATABASE_URL` untuk aplikasi. Matikan pooling, lalu salin URL langsung dari database yang sama ke `DIRECT_URL` untuk migrasi Prisma. Pertahankan parameter TLS dari Neon. Untuk pengembangan dengan Neon, simpan kedua URL di `.env.local`; nilainya didahulukan dari `.env` lokal Docker.

Hubungkan repo ke Vercel dan Neon; atur `DATABASE_URL` dan `DIRECT_URL` terpisah untuk Preview dan Production. `npm run vercel-build` menerapkan migrasi sebelum build. Simpan rahasia di pengaturan environment Vercel; jangan menyalin kredensial pengembangan ke Production. Fase 0 baru lulus setelah CI hijau dan URL Preview terbukti dapat dibuka.
