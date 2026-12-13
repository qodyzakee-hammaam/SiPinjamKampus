# Changelog

## Fase 9 — Keamanan, kinerja dan rilis (kode selesai, deploy tertunda)

- Health check `GET /api/health` (200/503, `no-store`, tanpa detail koneksi) dan header keamanan `next.config.ts`: HSTS, `X-Frame-Options: DENY`, `nosniff`, Referrer-Policy, Permissions-Policy, serta CSP produksi yang mengizinkan gambar Vercel Blob. CSP hanya diterapkan di produksi agar HMR lokal tetap jalan.
- Rate limit Upstash sliding window: login 10 percobaan/menit per akun dan 60/menit per IP, unggah 20/menit per pengguna. Nonaktif bila environment Upstash kosong, sehingga pengembangan lokal tidak terhambat.
- `docs/API.md`, `docs/RUNBOOK.md` (deploy, cron, rollback, rotasi secret, backup/restore Neon + `pg_dump`, review indeks) dan panduan per peran di `README.md`.
- Review indeks dengan `EXPLAIN (ANALYZE, BUFFERS)`: kueri ketersediaan memakai `Loan_status_pickupAt_dueAt_idx` dan `LoanItem_itemId_idx`, tanpa sequential scan.
- Verifikasi lokal pada PostgreSQL 16 (cluster embedded, tanpa Docker): `npm run lint`, `npm run typecheck`, `npm run build`, 65 tes unit/integrasi dan 19 tes E2E lulus, termasuk dengan rate limit Upstash aktif. `GET /api/health` 200 dan semua header keamanan terpasang di build produksi.
- E2E menemukan dan memperbaiki satu cacat: limit login per-IP mengunci semua pengguna di balik satu IP (NAT kampus). Sekarang 10/menit per akun + 60/menit per IP.
- Tertunda (butuh kredensial/deploy): koneksi project Vercel + Neon untuk Production/Preview, smoke test pasca-deploy, promosi `v1.0.0` ke Production.

## Fase 8 — Laporan dan aksesibilitas
- Riwayat per barang dan unduhan CSV untuk petugas/admin, pesan pemulihan dan halaman 404 berbahasa Indonesia.
- Lint, typecheck, build, 61 tes unit/integrasi dan 19 tes browser lulus. Lighthouse Accessibility halaman awal: 100.
- Berikutnya: Fase 9 — keamanan dan operasi.

## Fase 7 — Pengingat dan keterlambatan
- Cron harian memproses pengingat WIB, keterlambatan, pembatalan no-show dan percobaan ulang email. Filter serta label memakai status efektif sebelum cron berjalan.
- Lint, typecheck, build, 56 tes unit/integrasi dan 14 E2E lulus lokal. Penerimaan email Resend tetap menunggu DNS.
- Berikutnya: Fase 8 — laporan dan aksesibilitas.

## Fase 6 — Serah terima dan pengembalian
- Petugas mencatat jumlah per kondisi, foto privat, dan insiden stok dalam satu transaksi. Peminjam dan petugas dapat mencetak bukti. Dashboard memakai tanggal WIB.
- Lint, typecheck, build, 53 tes unit/integrasi dan 14 E2E lulus lokal, termasuk alur pengembalian rusak.
- Berikutnya: Fase 7 — pengingat dan keterlambatan.

## Fase 5 — Persetujuan
- Antrean keputusan dengan alasan, audit, notifikasi, revisi dan pengajuan ulang dengan pemeriksaan stok baru. Keputusan bersamaan tidak menggandakan riwayat.
- Lint, typecheck, build, 48 tes unit/integrasi dan 12 tes E2E lulus, termasuk revisi → disetujui serta revisi → ditolak.
- Berikutnya: Fase 6 — Serah Terima & Pengembalian.

## Fase 4 — Pengajuan Peminjaman
- Keranjang, dokumen PDF privat, validasi aturan kategori, transaksi dengan penguncian stok, kode PJM, notifikasi email, riwayat dan pembatalan mandiri.
- PostgreSQL lokal: 39 tes unit/integrasi termasuk perebutan stok terakhir. Alur browser pengajuan, konflik dan pembatalan terverifikasi dengan Mailpit.
- Berikutnya: Fase 5 — Persetujuan.

## Fase 3 — Katalog & Ketersediaan
- Semua peran dapat mencari barang aktif, memfilter kategori, jadwal WIB dan ketersediaan, serta membuka kalender stok harian per barang.
- Stok minimum memakai puncak peminjaman bersamaan dalam rentang `[mulai, selesai)`. Unit rusak dan pinjaman terlambat yang belum kembali mengurangi ketersediaan, termasuk sebelum cron menandai keterlambatan.
- Lint, typecheck, build, 30 tes unit/integrasi PostgreSQL dan 8 E2E Chromium lulus. Cakupan baris service ketersediaan 94,11%.
- Berikutnya: Fase 4 — Pengajuan Peminjaman.

## Fase 2 — Master Data
- Admin mengelola kategori, aturan dan pengguna di `/admin`. Petugas dan admin mengelola barang, foto, status dan penyesuaian stok beralasan di `/barang`. Perubahan data dan audit disimpan dalam satu transaksi. Barang dengan riwayat dinonaktifkan saat dihapus.
- Tes: 25 unit/integrasi pada PostgreSQL 16 dan tujuh E2E Chromium lulus; cakupan baris service bisnis 93%. Lint, typecheck dan build lulus.
- Penyimpanan: lihat `docs/DECISIONS.md`. Tes unggah otomatis memakai penyimpanan lokal.
- Berikutnya: Fase 3 — Katalog & Ketersediaan.

## Fase 1 — Autentikasi & RBAC
- Selesai: login/logout berbasis Auth.js Credentials (`bcryptjs`), proxy proteksi rute (`src/proxy.ts`), helper `requireRole` & `requireApiRole` (`src/lib/auth/session.ts`) dengan `io()` untuk kompatibilitas Cache Components, serta shell navigasi responsif sesuai peran (`src/components/app-shell.tsx`).
- Tes: 17 tes unit/integrasi Vitest (`rbac.test.ts`, `auth-credentials.test.ts`, `seed.test.ts`) dan 5 skenario E2E Playwright (`e2e/auth-rbac.spec.ts`) untuk alur penolakan akses, login/logout, dan menu per peran; seluruhnya lulus.
- Keputusan penting: augmentasi tipe JWT Auth.js v5 pada `@auth/core/jwt`, serta penambahan rute `/pengajuan` pada menu bersama seluruh peran agar alur peminjaman dapat diakses langsung dari navigasi utama.
- Masalah diketahui: database Neon terpisah untuk Preview dan variabel lingkungan produksi tambahan (`AUTH_SECRET`, Blob, Resend, Upstash) belum diisi di Vercel Dashboard.
- Langkah berikutnya: Fase 2 — Master Data.

## 11 Desember 2026 — Prisma 7.10.1

- CLI, client, dan adapter PostgreSQL menggunakan versi stabil yang sama. Konfigurasi migrasi dan seed berpindah ke `prisma.config.ts`; pin editor Prisma 6 dihapus.
- `prisma migrate diff` terhadap database PostgreSQL 16 yang sudah terisi tidak menemukan perbedaan. Dua tes integrasi lulus sebelum dan setelah seed ulang.
- `npm audit` masih melaporkan advisori `effect` dalam rantai dependensi CLI Prisma (tiga entri berkeparahan tinggi).

## Fase 0 — Fondasi proyek (menunggu verifikasi lingkungan)

- Selesai: halaman awal berbahasa Indonesia, konfigurasi shadcn/ui, migrasi Prisma, seed transaksional, Docker Compose, workflow CI dan konfigurasi Vercel.
- Tes: dua tes integrasi pada PostgreSQL 16 memeriksa enam akun, aturan empat kategori dan 15 barang setelah seed dijalankan dua kali. Belum ada service bisnis untuk diukur cakupannya.
- Keputusan: pertahankan proyek Next.js yang sudah ada dan pisahkan database Preview dari Production; lihat `docs/DECISIONS.md`.
- Masalah diketahui: Docker/Mailpit dan Vercel Preview belum terverifikasi di lingkungan pengembangan ini. `npm audit` melaporkan advisori pada dependensi CLI Prisma 6 (`deepmerge-ts` dan `effect`).
- Berikutnya: verifikasi Compose dan Preview sebelum Fase 1 (login dan RBAC).
