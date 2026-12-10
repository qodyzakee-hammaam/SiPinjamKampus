# Keputusan proyek

- Fondasi melanjutkan Next.js App Router yang sudah ada, dengan struktur `src/` sesuai `AGENTS.md`. Prisma 6 memakai URL pooled untuk runtime dan `DIRECT_URL` untuk migrasi. Preview dan Production wajib memakai database terpisah.
- Mengikuti default `AGENTS.md` §9: akun internal dengan email dan password, stok per jumlah, persetujuan dan dokumen untuk Elektronik serta Audio/Visual, notifikasi email, tanpa denda. Gunakan Vercel, Neon, Blob, Resend, dan cron harian; region awal `sin1` perlu dicocokkan dengan lokasi database kampus.
- Untuk implementasi revisi kelak: permintaan revisi dicatat di riwayat persetujuan dan mengembalikan pengajuan ke `DRAFT` dengan label “Perlu revisi”. Stok dilepas; pengajuan ulang memvalidasi ulang aturan dan stok dalam transaksi sebelum masuk `PENDING`. Ini usulan implementasi untuk menyelaraskan §4.6 dan §5.4.
- Seed hanya untuk pengembangan atau pengujian. Seed ulang tidak mengganti kredensial, peran, aturan atau stok yang sudah ada; build deployment tidak menjalankan seed.
