# SiPinjam Kampus

Layanan peminjaman barang fasilitas umum kampus. Fase 0 menyediakan halaman awal, skema PostgreSQL, dan data contoh. Fitur login dan peminjaman menyusul sesuai urutan `AGENTS.md`.

## Menjalankan lokal

Prasyarat: Node.js 24+, npm, Docker Compose dengan dukungan `--wait`.

```bash
npm ci
cp -n .env.example .env
docker compose up -d --wait db mailpit
SEED_PASSWORD='pilih-password-lokal-anda' npm run db:setup
npm run dev
```

Buka http://localhost:3000. Kotak surat pengembangan: http://localhost:8025. Seed membuat enam akun `@kampus.ac.id` (admin, petugas, penyetuju, peminjam1–3), empat kategori dan 15 barang. Gunakan kata sandi lokal milik sendiri; seed ulang tidak meresetnya.

## Pemeriksaan

Jalankan `npm run lint`, `npm run typecheck`, `SEED_PASSWORD='password-seed-yang-sama' npm test`, lalu `npm run build`. Tes integrasi mengharapkan database uji bersih yang telah diisi dengan `npm run db:setup`. CI menyediakan PostgreSQL 16 terpisah dan menjalankan seed dua kali.

## Preview

Untuk Neon, pilih branch dan database di menu **Connect**. Salin URL dengan **Connection pooling** aktif (host `-pooler`) ke `DATABASE_URL` untuk aplikasi. Matikan pooling, lalu salin URL langsung dari database yang sama ke `DIRECT_URL` untuk migrasi Prisma. Pertahankan parameter TLS dari Neon. Untuk pengembangan dengan Neon, simpan kedua URL di `.env.local`; nilainya didahulukan dari `.env` lokal Docker.

Hubungkan repo ke Vercel dan Neon; atur `DATABASE_URL` dan `DIRECT_URL` terpisah untuk Preview dan Production. `npm run vercel-build` menerapkan migrasi sebelum build. Simpan rahasia di pengaturan environment Vercel; jangan menyalin kredensial pengembangan ke Production. Fase 0 baru lulus setelah CI hijau dan URL Preview terbukti dapat dibuka.
