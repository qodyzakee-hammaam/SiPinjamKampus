# Dokumentasi API

Semua rute berada di bawah `APP_URL` dan berbagi sesi Auth.js (cookie `authjs.session-token`).
Mutasi utama memakai **Server Actions**, bukan REST; route handler hanya untuk hal yang
tidak bisa dilakukan server action (unggah langsung ke Blob, cron, unduhan berkas, health).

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
| `/api/cron/daily` | GET | `Authorization: Bearer $CRON_SECRET` | Pengingat, penandaan OVERDUE, no-show, retry email. Idempoten; `maxDuration` 60 detik |
| `/api/blob` | GET | semua peran | Driver penyimpanan aktif (`local`/`vercel-blob`) |
| `/api/blob` | POST | petugas/admin | `handleUpload` Vercel Blob untuk foto inventaris. Token dibatasi tipe `image/jpeg|png|webp` dan path `items/<slug>` |
| `/api/blob/document` | POST | semua peran | Token unggah PDF pendukung (maks. 5 MB) ke store Blob privat |
| `/api/blob/handover-photo` | POST | petugas/admin | Token unggah foto serah terima (maks. 5 foto, 5 MB/foto) |
| `/api/blob/local` | POST | semua peran | Unggah lokal saat `STORAGE_DRIVER=local` (dev) |
| `/api/uploads/[...key]` | GET | sesuai pemilik/peran | Unduh dokumen pinjaman dan foto serah terima. Referensi ditandatangani `AUTH_SECRET`; pemilik dan petugas/penyetuju/admin yang berhak dapat mengakses |
| `/api/laporan/peminjaman` | GET | petugas/admin | CSV peminjaman. Query: `from`, `to` (`yyyy-MM-dd`, WIB). `Cache-Control: private, no-store` |

Ketiga penerbit token unggah Blob memakai kuota bersama 20 token per pengguna per
menit. Verifikasi PDF dan foto privat memiliki kuota terpisah 20 per menit.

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
| `decideLoanAction` | `src/server/actions/booking.ts` | penyetuju/admin | Setujui, tolak, minta revisi |
| `handoverAction` | `src/server/actions/handover.ts` | petugas/admin | Serah terima dan pengembalian |
| `create*Action`, `update*Action`, `delete*Action`, `toggle*Action`, `adjustUnavailableStockAction` | `src/server/actions/master-data.ts` | admin (kategori, pengguna), petugas/admin (barang, stok) | Master data + audit |

Semua action memvalidasi input dengan Zod, memeriksa peran di server, lalu memanggil
service di `src/server/services/`. Logika bisnis tidak boleh ditambahkan di action.
