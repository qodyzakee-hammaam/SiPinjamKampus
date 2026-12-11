# Keputusan proyek

- Fondasi melanjutkan Next.js App Router yang sudah ada, dengan struktur `src/` sesuai `AGENTS.md`. Prisma CLI, client dan adapter PostgreSQL memakai versi stabil yang sama (7.10.1). Runtime memakai `DATABASE_URL` pooled dan migrasi memakai `DIRECT_URL`. Preview dan Production wajib memakai database terpisah.
- Mengikuti default `AGENTS.md` §9: akun internal dengan email dan password, stok per jumlah, persetujuan dan dokumen untuk Elektronik serta Audio/Visual, notifikasi email, tanpa denda. Gunakan Vercel, Neon, Blob, Resend, dan cron harian; region awal `sin1` perlu dicocokkan dengan lokasi database kampus.
- Untuk implementasi revisi kelak: permintaan revisi dicatat di riwayat persetujuan dan mengembalikan pengajuan ke `DRAFT` dengan label “Perlu revisi”. Stok dilepas; pengajuan ulang memvalidasi ulang aturan dan stok dalam transaksi sebelum masuk `PENDING`. Ini usulan implementasi untuk menyelaraskan §4.6 dan §5.4.
- Seed hanya untuk pengembangan atau pengujian. Seed ulang tidak mengganti kredensial, peran, aturan atau stok yang sudah ada; build deployment tidak menjalankan seed.
- Fase 1 (Autentikasi & RBAC): Auth.js v5 memakai `declare module "@auth/core/jwt"` dan `await io()` sebelum `auth()` agar kompatibel dengan Next.js 16 `cacheComponents` serta `partialPrefetching`. Navigasi bersama mencakup `/katalog`, `/pengajuan`, dan `/peminjaman-saya`; manajemen barang memakai rute `/barang` agar dapat diakses `OFFICER` dan `ADMIN`, sementara `/admin` khusus `ADMIN`.

- Fase 2: Vercel Blob publik hanya untuk foto inventaris, dengan nama acak dan token unggah dibatasi untuk petugas/admin. Jangan simpan dokumen peminjam atau foto serah terima di store publik ini. Pengujian lokal menggunakan berkas di `UPLOAD_DIR`.
