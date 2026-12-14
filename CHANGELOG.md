# Changelog

## Penggabungan peran Petugas, Neon Object Storage, Redis cache, realtime & pembaruan UI

- **Penyederhanaan peran (`APPROVER` → `OFFICER`)**: peran `Penyetuju` (`APPROVER`) dihapus dari `enum Role` melalui migrasi `20261214000300_merge_approver_into_officer`; seluruh fitur persetujuan (`/persetujuan`, `decideLoanAction`) digabungkan ke grup **Petugas** (`OFFICER`) bersama `ADMIN`. Pengajuan dari pengguna biasa (`BORROWER`) selalu masuk status `PENDING` dan kategori baru default `requiresApproval = true`.
- **Neon Object Storage (`uploads` bucket)**: menggantikan Vercel Blob (`@vercel/blob` dihapus) dan folder lokal `./uploads`. Bucket `uploads` dideklarasikan di `neon.ts` dan diakses lewat `files-sdk` (`files-sdk/neon`) pada `POST /api/blob` (maks. 4 MB) dan `GET /api/uploads/[...key]`, dengan fallback tabel `StoredFile` (migrasi `20261214000200_neon_stored_file_bucket`) untuk tes luring. Rute usang `/api/blob/local`, `/api/blob/document`, dan `/api/blob/handover-photo` dihapus; CSP diketatkan ke `'self'`.
- **Caching Upstash Redis & sinkronisasi *realtime***: menambahkan cache *read-through* dengan invalidasi otomatis (`src/lib/cache.ts`) untuk daftar kategori, barang, dan ringkasan harian, serta sinkronisasi otomatis lintas browser/tab (`/api/sync`, `RealtimeSync`, `BroadcastChannel`) agar perubahan CRUD langsung terlihat tanpa *refresh* manual.
- **Pembersihan retensi Log Audit**: Admin dapat menghapus `AuditLog` lebih lama dari N hari atau pada rentang tanggal WIB tertentu melalui tab *Log Audit Terbaru* di `/admin` (`pruneAuditLogsAction`), dengan pencatatan meta `AUDIT_LOGS_PRUNED`.
- **Pembaruan antarmuka & aksesibilitas**:
  - Auth: toggle tampilkan/sembunyikan sandi (`PasswordInput`) dan tombol kapsul `BackLink` pada halaman masuk, daftar, dan detail.
  - Skeleton loading (`Skeleton`, `page-skeletons.tsx`) dipasang pada seluruh route publik, `(app)`, dan fallback `AppShell`.
  - Kelola Barang & Admin: formulir ubah/penyesuaian stok tampil *inline* tepat di bawah baris yang dipilih (`InlineEditRow`), grup tombol aksi ringkas (`RowActions`), serta perapian layout tabel kategori dan pengguna tanpa overflow horizontal di desktop.
  - Katalog & Detail Barang: kartu barang responsif lintas perangkat dengan tombol judul interaktif, navigasi bulan sebelumnya/berikutnya beranimasi, serta filter lompat bulan & tahun (`CatalogMonthFilter`).
  - Pengajuan, Ringkasan Peminjaman, Serah Terima & Peminjaman Saya: tombol hapus barang keranjang yang jelas, kartu aksi interaktif di Ringkasan Peminjaman, tombol kode peminjaman interaktif, input unggah foto serah terima kustom berbahasa Indonesia dengan pratinjau, galeri foto kondisi langsung pada Serah Terima & Bukti, serta tombol **Bukti pengambilan/pengembalian** langsung di daftar Peminjaman Saya.
- **Verifikasi**: `npm run lint`, `npm run typecheck`, `npm run build`, **23** berkas (**84** tes unit/integrasi Vitest), dan **20** tes E2E Playwright (termasuk uji sinkronisasi *realtime* dua browser) lulus seluruhnya.

## Domain email Paramadina dan penyegaran antarmuka

- Login dan pendaftaran kini hanya menerima email `@paramadina.ac.id` beserta subdomainnya (mis. `@students.paramadina.ac.id`). Satu helper `src/lib/auth/email-domain.ts` dipakai oleh Auth.js dan pembuatan pengguna admin, sehingga aturan tidak lagi terduplikasi. Domain mirip seperti `paramadina.ac.id.evil.com` ditolak. `ALLOWED_EMAIL_DOMAINS` di `.env.example` dan Production menjadi `paramadina.ac.id`.
- Data Production: akun lama `admin@kampus.ac.id` dan `qody@kampus.ac.id` diubah ke `@paramadina.ac.id` agar riwayat pinjaman, persetujuan, dan notifikasi tetap utuh. Akun seed `@kampus.ac.id` tanpa riwayat dihapus; seed, fixture, dan E2E memakai domain baru. Pemeriksaan domain tetap dapat dimatikan dengan `ALLOWED_EMAIL_DOMAINS` kosong untuk pengembangan.
- Beranda publik ditulis ulang: hero satu layar dengan cuplikan katalog, alur “Ajukan → Disetujui → Ambil dan kembalikan”, CTA Daftar/Masuk, serta animasi masuk yang menghormati `prefers-reduced-motion`.
- Kelas tombol bersama (`btn`, `btn-primary`, `btn-outline`, `btn-danger`, `btn-warning`, `btn-ghost`, `btn-sm`) menggantikan kelas tombol yang berbeda-beda; semua tombol minimum 44 px dan memiliki state hover, tekan, fokus, serta nonaktif.
- Navigasi samping dan menu seluler dikelompokkan per peran: Peminjam, Petugas, Penyetuju, dan Admin. Admin melihat seluruh grup; peran lain hanya grupnya. Menu seluler dapat digulir pada layar pendek dan navigasi bawah tetap tersedia.
- Lint, typecheck, build, 77 tes unit/integrasi dan 20 tes E2E lulus.

## Wajib persetujuan untuk semua kategori

- Semua kategori kini `requiresApproval = true`, sehingga setiap pengajuan peminjaman masuk `PENDING` dan menunggu keputusan penyetuju/admin. Sebelumnya kategori Perlengkapan Acara dan Peralatan Umum langsung `APPROVED` tanpa persetujuan.
- Migrasi `20261214000100_require_approval_for_all_categories` memperbarui kategori yang sudah ada; seed baru membuat semua kategori wajib persetujuan. Dokumen pendukung tetap hanya wajib untuk Elektronik dan Audio/Visual. Admin masih dapat mematikan persetujuan per kategori.
- Tes seed dan E2E peminjaman disesuaikan (`Menunggu persetujuan`, filter `PENDING`).

## Perbaikan pendaftaran dan login

- Kesalahan tak terduga di service kini dicatat ke log server (`Unhandled service error`), sedangkan pengguna tetap melihat pesan umum. Sebelumnya penyebabnya tidak terlihat di terminal.
- Rate limit gagal-buka bila Upstash tidak dapat dihubungi: login dan pendaftaran tidak ikut mati saat jaringan ke Upstash terganggu, dengan peringatan di log.
- Transaksi pembuatan pengguna diberi `maxWait` 10 detik dan `timeout` 15 detik agar bangunnya Neon dari kondisi idle tidak melempar galat "Terjadi kesalahan pada server".

## Pendaftaran mandiri

- Halaman publik `/daftar` untuk membuat akun peminjam: nama, email kampus, dan kata sandi. Pendaftaran membuat pengguna `BORROWER` aktif, mencatat `AuditLog` dengan `actorId` kosong, membatasi domain lewat `ALLOWED_EMAIL_DOMAINS`, dan rate limit 5 percobaan/menit per IP. Setelah berhasil pengguna langsung masuk ke `/katalog`; `login` menautkan ke halaman ini.
- Tes: `src/tests/registration.test.ts` mencakup pembuatan akun, hash kata sandi, audit, email duplikat, dan konfirmasi kata sandi yang tidak sama.

## Fase 9 — Keamanan, kinerja dan rilis

- Health check `GET /api/health` (200/503, batas 3 detik, `no-store`) dan header keamanan Production, termasuk CSP yang mendukung unggah Blob langsung dari browser.
- Upstash membatasi masuk pada jalur bersama Auth.js dan seluruh penerbit token Blob. Verifikasi privat punya kuota terpisah.
- `docs/API.md`, `docs/RUNBOOK.md` dan panduan per peran di `README.md` diperbarui. Uji `pg_dump`/`pg_restore` ke database lokal terpisah berhasil. `EXPLAIN (ANALYZE, BUFFERS)` dengan 15.000 pinjaman sintetis memakai indeks peminjaman dan barang.
- Lint, typecheck, build, 71 tes unit/integrasi dan 20 tes browser lulus. Cakupan baris service bisnis 93,67%; `npm audit` melaporkan 0 kerentanan. Prisma tetap 7.10.1, versi stabil terbaru.
- Commit `e8f541e` ter-deploy ke Vercel Production (`sin1`) dengan [CI hijau](https://github.com/qodyzakee-hammaam/testing/actions/runs/49195562789). Smoke: health 200, cron 401 tanpa otorisasi dan 200 saat dipicu Vercel, login peminjam/penyetuju/petugas, katalog, pengajuan dan pembatalan uji, unduh PDF privat dan unggah foto Blob lulus. Axe tidak menemukan pelanggaran WCAG A/AA pada beranda, login, dan katalog di viewport 375 px.
- Penerimaan akhir dan tag `v1.0.0` menunggu smoke login akun Admin Production, verifikasi DNS pengirim Resend dan bukti email masuk, serta konfirmasi retensi backup Production 30 hari. Lihat `docs/DECISIONS.md`.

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
