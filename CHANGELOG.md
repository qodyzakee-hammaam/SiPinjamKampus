# Changelog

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
