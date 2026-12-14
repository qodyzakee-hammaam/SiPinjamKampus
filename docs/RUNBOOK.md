# Runbook Operasional

## 1. Lingkungan

| Variabel | Development | Preview | Production |
|---|---|---|---|
| `DATABASE_URL` / `DIRECT_URL` | PostgreSQL lokal | database preview | database production |
| `AUTH_SECRET` | acak | acak (beda) | acak (beda) |
| `CRON_SECRET` | acak | acak | acak |
| `APP_URL` | URL lokal | URL preview | domain publik Production |
| `MAIL_DRIVER` | `smtp` (Mailpit) | pengiriman nonaktif | `resend` |
| `RESEND_API_KEY` / `MAIL_FROM` | tidak perlu | tidak perlu | API key dan alamat pada domain Resend terverifikasi |
| `NEON_STORAGE_BUCKET` | `uploads` | `uploads` | `uploads` |
| `AWS_ACCESS_KEY_ID` / `AWS_SECRET_ACCESS_KEY` / `AWS_ENDPOINT_URL_S3` / `AWS_REGION` | opsional (via `neon deploy`) | kredensial S3 branch preview | kredensial S3 Neon Object Storage branch production |
| `UPSTASH_REDIS_REST_URL` / `UPSTASH_REDIS_REST_TOKEN` | opsional | disarankan | wajib |

Jika Upstash tidak tersedia di Production, masuk dan unggah menampilkan galat sementara;
kuota yang habis tetap dilaporkan secara terpisah. Tanpa `CRON_SECRET`, endpoint cron
selalu 401. Preview tidak dipakai untuk proyek ini; bila nanti diaktifkan, gunakan
database, penyimpanan, dan rahasia terpisah dari Production.

## 2. Deploy

1. Merge ke `main` → Vercel membangun dengan `vercel-build` (`prisma migrate deploy && next build`).
2. Region fungsi `sin1` (`vercel.json`); database Neon Production berada di `ap-southeast-1`.
3. Migrasi harus *backward-compatible* (pola expand/contract) supaya Instant Rollback aman.
4. Setelah deploy, jalankan smoke test bagian 4.

Deploy manual bila integrasi Git tidak berjalan:

```bash
npx vercel link
npx vercel deploy --prod
```

### Admin pertama

Pada database Production yang baru dimigrasikan, operator yang berwenang
menyiapkan admin pertama dari checkout rilis. Atur `DATABASE_URL` dan
`ALLOWED_EMAIL_DOMAINS` di shell yang aman sebelum menjalankan perintah berikut.
Gunakan email admin kampus dan kata sandi acak dari pengelola kata sandi.

```bash
read -r -p "Email admin: " FIRST_ADMIN_EMAIL
read -r -s -p "Kata sandi admin: " FIRST_ADMIN_PASSWORD
FIRST_ADMIN_EMAIL="$FIRST_ADMIN_EMAIL" FIRST_ADMIN_PASSWORD="$FIRST_ADMIN_PASSWORD" \
  npx tsx -e '
    import { db } from "./src/lib/db";
    import { createUser } from "./src/server/services/user-service";
    async function main() {
      if (await db.user.count({ where: { role: "ADMIN" } })) {
        throw new Error("Admin sudah ada; gunakan halaman Admin.");
      }
      await createUser("bootstrap", {
        name: "Admin Kampus",
        email: process.env.FIRST_ADMIN_EMAIL,
        password: process.env.FIRST_ADMIN_PASSWORD,
        role: "ADMIN",
        isActive: true,
      });
    }
    main().finally(() => db.$disconnect()).catch(error => {
      console.error(error.message);
      process.exitCode = 1;
    });
  '
unset FIRST_ADMIN_EMAIL FIRST_ADMIN_PASSWORD
```

Gunakan halaman **Admin** untuk menyiapkan akun uji ketiga peran (Admin, Petugas, Peminjam) dan data inventaris
uji. Jangan menjalankan seed contoh di Production.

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
2. Login dengan akun uji tiap peran (`admin`, `petugas`, `peminjam`) → menu sesuai peran.
3. Katalog tampil dengan stok benar. Ajukan pinjaman uji, cek email konfirmasi di
   kotak masuk penerima uji, lalu batalkan pinjaman. Catatan notifikasi saja tidak
   membuktikan email diterima.
4. Unggah foto inventaris dan PDF pendukung ke bucket Neon Object Storage `uploads`, lalu
   periksa gambar tampil serta dokumen privat hanya dapat diunduh pengguna berwenang.
5. `GET /api/cron/daily` tanpa secret → 401; dengan secret → 200.
6. Log fungsi Vercel tidak menampilkan galat.

Jika `CRON_SECRET` bertipe sensitif dan tidak bisa ditarik ke lokal, jalankan
`vercel crons run /api/cron/daily` dari proyek yang terhubung. Pastikan invokasi
mencatat HTTP 200 di log fungsi; pesan bahwa cron dipicu saja belum membuktikan
handler berhasil.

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
| `AWS_ACCESS_KEY_ID` / `AWS_SECRET_ACCESS_KEY` | Tarik ulang dari Neon (`neon env pull`) dan perbarui di Vercel agar bucket `uploads` tetap dapat diakses |
| `UPSTASH_REDIS_REST_TOKEN` | Login dan unggah Production sementara gagal jika token aktif tidak tersedia |

Redeploy selalu diperlukan setelah mengubah environment variable.

## 7. Backup dan restore

- Aktifkan *point-in-time restore* Neon. Jika jendela pemulihannya kurang dari
  30 hari, jadwalkan satu `pg_dump` terenkripsi setiap hari ke penyimpanan cadangan
  yang disetujui kampus, dengan retensi minimal 30 hari dan alarm bila cadangan gagal.
  Jangan simpan dump atau kunci dekripsi di repositori/Vercel.
- Jalankan backup dari mesin operator atau scheduler yang disetujui. Gunakan
  `pg_dump` dan `pg_restore` dengan versi mayor PostgreSQL yang sama dengan database.
  `BACKUP_DIR` menunjuk penyimpanan cadangan; `BACKUP_RECIPIENT` adalah kunci publik `age`.

```bash
set -euo pipefail
umask 077
tmp="$(mktemp "$BACKUP_DIR/.sipinjam-XXXXXX")"
trap 'rm -f -- "$tmp"' EXIT
pg_dump --format=custom --no-owner --no-privileges --dbname "$DIRECT_URL" \
  | age -r "$BACKUP_RECIPIENT" > "$tmp"
mv -- "$tmp" "$BACKUP_DIR/sipinjam-$(date -u +%F).dump.age"
```

Pulihkan ke branch baru lewat konsol Neon untuk PITR, atau ke database kosong
yang terpisah untuk dump logis. Identifikasi target di konsol sebelum menjalankan
restore. Gunakan `RESTORE_DATABASE_URL`, jangan gunakan `DIRECT_URL` Production.

```bash
set -euo pipefail
: "${RESTORE_DATABASE_URL:?Isi URL database restore yang terpisah}"
age -d -i "$BACKUP_IDENTITY_FILE" "$BACKUP_ARCHIVE" \
  | pg_restore --exit-on-error --single-transaction --no-owner --no-privileges \
      --dbname "$RESTORE_DATABASE_URL"
```

Periksa migrasi, jumlah baris, dan akses baca sebelum mengarahkan aplikasi ke
database hasil pemulihan. Data `Approval` dan `Handover` bersifat *append-only* dan tidak
dapat diubah; `AuditLog` hanya dapat dipangkas oleh Admin sesuai kebijakan retensi
(`pruneAuditLogsAction`), jangan menyunting riwayat secara manual saat pemulihan selektif.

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

Pada 14 Desember 2026, `EXPLAIN (ANALYZE, BUFFERS)` atas SQL Prisma yang dipakai
`getAvailability`, dengan 15.000 pinjaman sintetis di PostgreSQL 16 lokal,
memakai `Loan_status_pickupAt_dueAt_idx` dan `LoanItem_itemId_idx`. PostgreSQL
menggabungkan hasil dengan `Hash Join`, tanpa sequential scan pada kedua tabel.
Periksa kembali saat volume dan distribusi status data Production berubah.

## 9. Observabilitas

- Health check `/api/health` untuk uptime monitor eksternal.
- Log fungsi Vercel untuk galat runtime; cron mengembalikan ringkasan pemrosesan.
- Rate limit & cache (Upstash Redis): login 10/menit per akun + 60/menit per IP (NAT kampus
  tidak mengunci semua pengguna), pendaftaran 5/menit per IP, unggah `/api/blob` 20/menit per
  pengguna (Upstash sliding window), caching *read-through* (`src/lib/cache.ts`), serta
  penghitung versi sinkronisasi *realtime* (`/api/sync`).
