# Runbook Operasional

## 1. Lingkungan

| Variabel | Development | Preview | Production |
|---|---|---|---|
| `DATABASE_URL` / `DIRECT_URL` | PostgreSQL lokal | database preview | database production |
| `AUTH_SECRET` | acak | acak (beda) | acak (beda) |
| `CRON_SECRET` | acak | acak | acak |
| `MAIL_DRIVER` | `smtp` (Mailpit) | `smtp`/nonaktif | `resend` |
| `STORAGE_DRIVER` | `local` | `vercel-blob` | `vercel-blob` |
| `UPSTASH_REDIS_REST_URL/TOKEN` | opsional | wajib | wajib |

Tanpa Upstash, rate limit login dan unggah **nonaktif** (tidak pernah menolak). Tanpa
`CRON_SECRET`, endpoint cron selalu 401. Production dan Preview wajib memakai database
terpisah; jangan pernah menjalankan `migrate deploy` Preview ke database Production.

## 2. Deploy

1. Merge ke `main` → Vercel membangun dengan `vercel-build` (`prisma migrate deploy && next build`).
2. Region fungsi `sin1` (`vercel.json`); samakan dengan region database.
3. Migrasi harus *backward-compatible* (pola expand/contract) supaya Instant Rollback aman.
4. Setelah deploy, jalankan smoke test bagian 4.

Deploy manual dari mesin lokal:

```bash
npx vercel link
npx vercel env pull .env.local
npx vercel deploy          # preview
npx vercel deploy --prod   # production
```

## 3. Cron

`vercel.json`: `GET /api/cron/daily` pukul `0 1 * * *` (08:00 WIB). Handler menolak tanpa
`Authorization: Bearer $CRON_SECRET`. Job idempoten: menjalankan dua kali tidak menggandakan
email (dicek dari tabel `Notification`).

Cron hanya menyimpan perubahan status dan mengirim email. Status terlambat tetap benar
walau cron belum jalan karena UI memakai `effectiveStatus()` dan ketersediaan dihitung dari
database. Setelah mengganti `CRON_SECRET`, deployment lama tetap memakai nilai lama sampai
di-redeploy.

Paket Hobby membatasi cron sekali sehari (±1 jam). Untuk frekuensi lebih rapat, panggil
endpoint yang sama dari scheduler eksternal dengan header yang sama.

## 4. Smoke test pasca-deploy

1. `GET /api/health` → 200 `{"status":"ok"}`.
2. Login tiap peran (admin, petugas, penyetuju, peminjam) → menu sesuai peran.
3. Katalog tampil dengan stok benar; ajukan pinjaman uji lalu batalkan.
4. Unggah foto barang → gambar tampil; unduh dokumen pinjaman sebagai pemilik.
5. `GET /api/cron/daily` tanpa secret → 401; dengan secret → 200.
6. Log fungsi Vercel tidak menampilkan galat.

## 5. Rollback

Gunakan Instant Rollback Vercel ke deployment terakhir yang sehat. Karena migrasi hanya
menambah kolom/tabel (expand) dan tidak menghapus, versi lama tetap berjalan. Bila rollback
perlu membatalkan migrasi destruktif, pulihkan database dari backup (bagian 7) — jangan
menjalankan `migrate reset` di Production.

## 6. Rotasi secret

| Secret | Dampak |
|---|---|
| `AUTH_SECRET` | Semua sesi logout. Tanda tangan tautan dokumen berubah; unggahan yang belum diajukan harus diunggah ulang (lihat `docs/DECISIONS.md`) |
| `CRON_SECRET` | Redeploy agar nilai baru dipakai |
| `BLOB_READ_WRITE_TOKEN` | Token unggah baru diterbitkan; berkas lama tetap dapat dibaca |
| `UPSTASH_REDIS_REST_TOKEN` | Rate limit berhenti sampai env baru dipasang |

Redeploy selalu diperlukan setelah mengubah environment variable.

## 7. Backup dan restore

- **PITR Neon**: aktifkan *point-in-time restore* pada project Neon; jendela retensi
  tergantung paket. Restore dilakukan ke branch database baru, bukan menimpa Production,
  lalu arahkan `DATABASE_URL`/`DIRECT_URL` ke branch itu setelah verifikasi.
- **Cadangan logis** berkala (mis. harian, disimpan di luar Vercel):

```bash
pg_dump --format=custom --no-owner --no-privileges \
  --dbname "$DIRECT_URL" --file "sipinjam-$(date +%F).dump"
# restore ke database kosong
pg_restore --clean --if-exists --no-owner --dbname "$DIRECT_URL" sipinjam-YYYY-MM-DD.dump
```

Uji restore minimal sekali sebelum rilis besar. Data `AuditLog`, `Approval`, dan `Handover`
bersifat *append-only* — jangan menyuntingnya saat pemulihan selektif.

## 8. Indeks dan rencana kueri

Kueri ketersediaan (`availability-service.ts`) mencari reservasi aktif per barang:

```sql
SELECT li."quantity", l."pickupAt", l."dueAt", l."status"
FROM "LoanItem" li JOIN "Loan" l ON l.id = li."loanId"
WHERE li."itemId" = $1 AND l."pickupAt" < $2
  AND ((l."status" IN ('PENDING','APPROVED','CHECKED_OUT') AND l."dueAt" > $3)
    OR l."status" = 'OVERDUE'
    OR (l."status" = 'CHECKED_OUT' AND l."dueAt" <= now()));
```

`EXPLAIN (ANALYZE, BUFFERS)` pada data 13 Desember 2026 menunjukkan
`Bitmap Index Scan on "Loan_status_pickupAt_dueAt_idx"` untuk ketiga cabang status, lalu
`Nested Loop` ke `LoanItem_itemId_idx` — tidak ada sequential scan. Review ulang dengan
`EXPLAIN` bila jumlah pinjaman melewati puluhan ribu baris.

## 9. Observabilitas

- Health check `/api/health` untuk uptime monitor eksternal.
- Log fungsi Vercel untuk galat runtime; cron mengembalikan ringkasan pemrosesan.
- Rate limit: login 10/menit per akun + 60/menit per IP (NAT kampus tidak mengunci semua
  pengguna), unggah 20/menit per pengguna (Upstash sliding window).
