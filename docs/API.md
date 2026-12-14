# Dokumentasi API

Semua rute berada di bawah `APP_URL` dan berbagi sesi Auth.js (cookie `authjs.session-token`).
Mutasi utama memakai **Server Actions**, bukan REST; route handler hanya untuk hal yang
tidak bisa dilakukan server action (unggah berkas ke Neon Object Storage, cron, unduhan berkas, sinkronisasi *realtime*, health).

## Bentuk galat

| Sumber | Bentuk |
|---|---|
| Service bisnis (`src/server/services/errors.ts`) | `{ "code": "INSUFFICIENT_STOCK", "message": "…", "fieldErrors": { … } }` |
| Guard RBAC | `{ "error": "Tidak diizinkan." }` dengan status 401/403 |
| Cron | `{ "error": "Tidak diizinkan." }`, status 401 |

Kode status: `400` validasi, `401` sesi tidak ada, `403` peran tidak berwenang,
`404` tidak ditemukan, `409` konflik stok/status, `429` rate limit, `503` dependensi mati.

## Route handler

| Rute | Metode | Akses | Keterangan |
|---|---|---|---|
| `/api/auth/[...nextauth]` | GET, POST | publik | Handler Auth.js (login, logout, sesi) |
| `/api/health` | GET | publik | `{status:"ok"}` 200 bila `SELECT 1` berhasil dalam 3 detik, `{status:"unavailable"}` 503 tanpa detail koneksi. `Cache-Control: no-store` |
| `/api/sync` | GET | semua peran | Token versi sinkronisasi *realtime* (`?channels=inventory,loans,admin`) dari Upstash Redis (fallback DB) agar halaman otomatis segar tanpa reload manual |
| `/api/cron/daily` | GET | `Authorization: Bearer $CRON_SECRET` | Pengingat, penandaan OVERDUE, no-show, retry email. Idempoten; `maxDuration` 60 detik |
| `/api/blob` | GET | semua peran | Driver penyimpanan aktif (`neon-object-storage`/`neon-db`) dan pemeriksaan izin `?scope=` |
| `/api/blob` | POST | sesuai cakupan | Unggah berkas (`multipart/form-data`, maks. 4 MB) langsung ke bucket Neon Object Storage `uploads` (foto barang & serah terima: petugas/admin; PDF pendukung: semua peran) |
| `/api/uploads/[...key]` | GET | sesuai pemilik/peran | Unduh foto inventaris, dokumen pinjaman, dan foto serah terima dari bucket Neon Object Storage. Referensi privat ditandatangani `AUTH_SECRET` |
| `/api/laporan/peminjaman` | GET | petugas/admin | CSV peminjaman. Query: `from`, `to` (`yyyy-MM-dd`, WIB). `Cache-Control: private, no-store` |

Endpoint unggah `/api/blob` memakai kuota 20 unggahan per pengguna per menit.

### Contoh

```bash
# Health check (smoke test)
curl -sS https://<host>/api/health

# Cron manual
curl -sS -H "Authorization: Bearer $CRON_SECRET" https://<host>/api/cron/daily

# Ekspor CSV
curl -sS -b cookies.txt -o peminjaman.csv \
  "https://<host>/api/laporan/peminjaman?from=2026-12-01&to=2026-12-31"
```

## Server Actions

| Action | Berkas | Peran | Ringkas |
|---|---|---|---|
| `login`, `logout` | `src/app/login/actions.ts` | publik | Login dibatasi 10 percobaan/menit per akun dan 60 percobaan/menit per IP di Auth.js |
| `register` | `src/app/daftar/actions.ts` | publik | Pendaftaran mandiri (peran `BORROWER`), 5/menit per IP, lalu masuk otomatis |
| `submitLoanAction` | `src/server/actions/booking.ts` | semua | Ajukan pinjaman; penguncian baris inventaris dalam transaksi menjaga stok |
| `cancelLoanAction` | `src/server/actions/booking.ts` | pemilik | Batal sebelum `CHECKED_OUT` |
| `decideLoanAction` | `src/server/actions/booking.ts` | petugas/admin | Setujui, tolak, minta revisi |
| `handoverAction` | `src/server/actions/handover.ts` | petugas/admin | Serah terima dan pengembalian |
| `create*Action`, `update*Action`, `delete*Action`, `toggle*Action`, `adjustUnavailableStockAction`, `pruneAuditLogsAction` | `src/server/actions/master-data.ts` | admin (kategori, pengguna, retensi log audit), petugas/admin (barang, stok) | Master data, audit & pembersihan log audit |

Semua action memvalidasi input dengan Zod, memeriksa peran di server, lalu memanggil
service di `src/server/services/`. Logika bisnis tidak boleh ditambahkan di action.
