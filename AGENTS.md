# agent.md — Panduan Pengerjaan Penuh SiPinjam Kampus

Dokumen ini adalah instruksi untuk AI coding agent (Claude Code, Cursor, Codex, dll.) agar membangun **SiPinjam Kampus** dari nol sampai **ter-deploy di Vercel**, berdasarkan `PRD.md`. Baca seluruh dokumen ini dan `PRD.md` sebelum menulis kode.

---

## 0. Aturan Kerja Agent

1. **Sumber kebenaran**: `PRD.md` untuk apa yang dibangun, dokumen ini untuk bagaimana membangunnya. Jika bertentangan, tanyakan atau catat di `docs/DECISIONS.md`, jangan menebak diam-diam.
2. **Kerjakan berurutan per fase** (bagian 6). Jangan lompat fase. Setiap fase harus lulus *Definition of Done* sebelum lanjut.
3. **Commit kecil dan sering** dengan format Conventional Commits (`feat:`, `fix:`, `test:`, `docs:`, `chore:`, `refactor:`).
4. **Tulis tes bersamaan dengan fitur**, bukan di akhir. Fitur tanpa tes dianggap belum selesai.
5. **Jangan menambah fitur di luar PRD** (bagian "Fase Berikutnya" hanya dikerjakan bila diminta eksplisit).
6. **Jangan menyimpan rahasia di repo.** Gunakan `.env`, sediakan `.env.example`.
7. **Setelah tiap fase**: jalankan lint, typecheck, tes, dan build; perbarui `CHANGELOG.md` dan centang checklist di dokumen ini.
8. **Bahasa**: UI dan pesan untuk pengguna dalam Bahasa Indonesia; kode, nama variabel, commit, dan komentar teknis dalam Bahasa Inggris.
9. Jika ada keputusan yang belum jelas (lihat Pertanyaan Terbuka di PRD), pakai **default** di bagian 9 dan catat di `docs/DECISIONS.md`.
10. **Target deploy adalah Vercel (serverless).** Baca bagian 12 sebelum Fase 0. Dilarang: menulis ke filesystem lokal untuk data permanen, bergantung pada proses latar/`node-cron`, atau menyimpan state di memori proses.

---

## 1. Stack Teknologi (Final)

| Lapisan | Pilihan |
|---|---|
| Framework | Next.js 16 (App Router) + TypeScript (strict) |
| UI | Tailwind CSS v4 + lucide-react + komponen UI kustom (`src/components/ui`) |
| Basis data | PostgreSQL terkelola: **Neon** (lokal: PostgreSQL 16 di Docker) |
| ORM | Prisma 7 (`@prisma/adapter-pg`) |
| Autentikasi | Auth.js v5 (NextAuth) — Credentials (email `@paramadina.ac.id` + subdomain, password) + pendaftaran mandiri `/daftar`, siap ditambah OAuth/SSO |
| Validasi | Zod (bersama untuk client dan server) |
| Form | React Hook Form + `@hookform/resolvers/zod` |
| Email | Abstraksi `MailProvider`: **Resend** di produksi, SMTP/Mailpit di lokal; template React Email |
| Penyimpanan berkas | **Neon Object Storage** (bucket `uploads` di `neon.ts` via `files-sdk/neon`); fallback tabel `StoredFile` PostgreSQL hanya untuk tes luring tanpa kredensial S3 |
| Job terjadwal | **Vercel Cron** memanggil endpoint terproteksi (lihat bagian 5.7 dan 12) |
| Tes | Vitest (unit/integrasi), Playwright (E2E) |
| Kualitas | ESLint, Prettier, Husky + lint-staged, Commitlint |
| Deploy | **Vercel** (Production dari `main`, region `sin1`). `docker-compose` hanya untuk dev lokal (postgres + mailpit) |
| CI | GitHub Actions: lint, typecheck, test, build (deploy ditangani Git integration Vercel) |
| Rate limiting, Cache & Realtime | Upstash Redis (`@upstash/ratelimit`, `@upstash/redis`) — throttling login/daftar/unggah, cache *read-through*, dan versi sinkronisasi `/api/sync` |

---

## 2. Struktur Repositori

```
sipinjam-kampus/
├─ PRD.md
├─ agent.md
├─ README.md
├─ CHANGELOG.md
├─ docs/
│  ├─ DECISIONS.md
│  ├─ API.md
│  └─ RUNBOOK.md
├─ prisma/
│  ├─ schema.prisma
│  ├─ migrations/
│  └─ seed.ts
├─ src/
│  ├─ app/
│  │  ├─ (auth)/login/
│  │  ├─ (app)/
│  │  │  ├─ katalog/
│  │  │  ├─ pengajuan/
│  │  │  ├─ peminjaman-saya/
│  │  │  ├─ persetujuan/
│  │  │  ├─ petugas/        # dashboard, serah-terima, pengembalian
│  │  │  └─ admin/          # pengguna, kategori, barang, aturan
│  │  └─ api/
│  │     ├─ auth/[...nextauth]/
│  │     ├─ cron/
│  │     ├─ blob/              # unggah ke Neon Object Storage (uploads)
│  │     ├─ sync/              # token versi sinkronisasi realtime
│  │     └─ uploads/[...key]/  # unduhan berkas terotorisasi
│  ├─ components/
│  ├─ lib/
│  │  ├─ auth/              # sesi, RBAC
│  │  ├─ db.ts
│  │  ├─ storage/
│  │  ├─ mail/
│  │  └─ validators/
│  └─ server/
│     ├─ services/          # logika bisnis (ketersediaan, peminjaman, persetujuan)
│     └─ actions/           # server actions / route handlers tipis
├─ tests/
│  ├─ unit/                 # tes unit murni (Vitest, tanpa DB)
│  ├─ integration/          # tes integrasi service & PostgreSQL (Vitest)
│  └─ e2e/                  # tes browser end-to-end (Playwright)
├─ docker-compose.yml     # hanya dev lokal (postgres + mailpit)
├─ vercel.json            # jadwal cron, region
├─ .env.example
└─ .github/workflows/ci.yml
```

**Prinsip**: logika bisnis hanya di `src/server/services/`. Route handler dan server action hanya memvalidasi input, memeriksa izin, memanggil service, lalu memetakan hasil. Service harus bisa dites tanpa HTTP.

---

## 3. Skema Basis Data (Prisma — acuan)

Implementasikan di `prisma/schema.prisma`. Sesuaikan detail bila perlu, tetapi pertahankan invarian di bagian 4.

```prisma
enum Role { BORROWER OFFICER ADMIN }
enum LoanStatus { DRAFT PENDING APPROVED REJECTED CHECKED_OUT RETURNED OVERDUE CANCELLED }
enum ItemStatus { ACTIVE INACTIVE }
enum UnitCondition { GOOD MINOR_DAMAGE DAMAGED LOST }
enum HandoverType { CHECKOUT RETURN }
enum ApprovalDecision { APPROVED REJECTED REVISION }

model User {
  id          String   @id @default(cuid())
  name        String
  email       String   @unique
  passwordHash String?
  identityNo  String?  // NIM/NIP
  organization String?
  role        Role     @default(BORROWER)
  isActive    Boolean  @default(true)
  createdAt   DateTime @default(now())
  loans       Loan[]
  approvals   Approval[]
  handovers   Handover[]
  notifications Notification[]
}

model Category {
  id               String  @id @default(cuid())
  name             String  @unique
  maxDurationDays  Int     @default(3)
  maxQuantity      Int     @default(5)
  requiresApproval Boolean @default(true)
  requiresDocument Boolean @default(false)
  items            Item[]
}

model Item {
  id          String     @id @default(cuid())
  name        String
  description String?
  photoUrl    String?
  location    String?
  totalStock  Int
  unavailableStock Int   @default(0) // rusak / perbaikan
  status      ItemStatus @default(ACTIVE)
  categoryId  String
  category    Category   @relation(fields: [categoryId], references: [id])
  loanItems   LoanItem[]
  @@index([categoryId])
}

model Loan {
  id          String     @id @default(cuid())
  code        String     @unique // contoh: PJM-20261210-0001
  borrowerId  String
  borrower    User       @relation(fields: [borrowerId], references: [id])
  purpose     String
  eventName   String?
  contactPhone String?
  pickupAt    DateTime
  dueAt       DateTime
  status      LoanStatus @default(PENDING)
  documentUrl String?
  cancelReason String?
  createdAt   DateTime   @default(now())
  updatedAt   DateTime   @updatedAt
  items       LoanItem[]
  approvals   Approval[]
  handovers   Handover[]
  @@index([status, pickupAt, dueAt])
}

model LoanItem {
  id       String @id @default(cuid())
  loanId   String
  itemId   String
  quantity Int
  loan     Loan   @relation(fields: [loanId], references: [id], onDelete: Cascade)
  item     Item   @relation(fields: [itemId], references: [id])
  @@index([itemId])
}

model Approval {
  id         String           @id @default(cuid())
  loanId     String
  approverId String
  decision   ApprovalDecision
  reason     String?
  decidedAt  DateTime         @default(now())
  loan       Loan             @relation(fields: [loanId], references: [id])
  approver   User             @relation(fields: [approverId], references: [id])
}

model Handover {
  id        String        @id @default(cuid())
  loanId    String
  type      HandoverType
  officerId String
  condition UnitCondition @default(GOOD)
  notes     String?
  photoUrls String[]
  createdAt DateTime      @default(now())
  loan      Loan          @relation(fields: [loanId], references: [id])
  officer   User          @relation(fields: [officerId], references: [id])
}

model Notification {
  id       String   @id @default(cuid())
  userId   String
  type     String
  message  String
  sentAt   DateTime?
  readAt   DateTime?
  createdAt DateTime @default(now())
  user     User     @relation(fields: [userId], references: [id])
}

model AuditLog {
  id        String   @id @default(cuid())
  actorId   String?
  action    String
  entity    String
  entityId  String
  meta      Json?
  createdAt DateTime @default(now())
  @@index([entity, entityId])
}
```

---

## 4. Invarian Bisnis (Wajib Dijaga dan Dites)

1. **Tidak ada double booking.** Untuk sebuah barang dan rentang waktu `[pickupAt, dueAt)`, jumlah yang dipinjam pada status aktif (`PENDING`, `APPROVED`, `CHECKED_OUT`, `OVERDUE`) tidak boleh melebihi `totalStock - unavailableStock`.
   - Pengecekan dan penyimpanan dilakukan **dalam satu transaksi** dengan penguncian (`SELECT ... FOR UPDATE` pada baris `Item`, atau isolation `Serializable`) agar aman dari *race condition*.
2. `dueAt` harus setelah `pickupAt`; `pickupAt` tidak boleh di masa lalu; durasi tidak melebihi `Category.maxDurationDays`; jumlah tidak melebihi `maxQuantity` kategori.
3. Barang berstatus `INACTIVE` atau stok efektif 0 tidak dapat diajukan.
4. Peminjaman dari peran `BORROWER` selalu masuk `PENDING`; untuk peran lain, kategori `requiresApproval = true` masuk `PENDING`, selain itu langsung `APPROVED`.
5. Kategori `requiresDocument = true` wajib memiliki `documentUrl` saat diajukan.
6. **Transisi status yang sah saja** (state machine di satu tempat, `loan-state.ts`):
   - `PENDING → APPROVED | REJECTED | CANCELLED`
   - `APPROVED → CHECKED_OUT | CANCELLED`
   - `CHECKED_OUT → RETURNED | OVERDUE`
   - `OVERDUE → RETURNED`
   - Status akhir: `REJECTED`, `RETURNED`, `CANCELLED` (tidak bisa berubah lagi).
7. Peminjam hanya dapat membatalkan sebelum `CHECKED_OUT`.
8. Setiap perubahan status menulis `AuditLog` dan membuat `Notification` untuk pihak terkait.
9. Handover `CHECKOUT` hanya untuk peminjaman `APPROVED`; handover `RETURN` hanya untuk `CHECKED_OUT`/`OVERDUE`.
10. Jika pengembalian berkondisi `DAMAGED`/`LOST`, tambah `unavailableStock` sesuai jumlah dan catat insiden pada `AuditLog`.
11. Riwayat `Handover` dan `Approval` **tidak boleh dihapus atau diubah** lewat aplikasi. `AuditLog` hanya dapat dipangkas oleh Admin sesuai jangka waktu retensi (`pruneAuditLogsAction`) dengan pencatatan entri `AUDIT_LOGS_PRUNED` (keputusan pemilik di `docs/DECISIONS.md`).

---

## 5. Spesifikasi Implementasi per Modul

### 5.1 Autentikasi & RBAC
- Login email + password (bcrypt/argon2). Validasi domain email kampus melalui env `ALLOWED_EMAIL_DOMAINS` (opsional).
- Sesi JWT/database via Auth.js; sertakan `id` dan `role` di sesi.
- Middleware melindungi semua rute `(app)`; helper `requireRole(...roles)` untuk server action dan route handler.
- Matriks izin:

| Aksi | Borrower | Officer | Admin |
|---|:-:|:-:|:-:|
| Lihat katalog | ✓ | ✓ | ✓ |
| Ajukan / batalkan pinjaman sendiri | ✓ | ✓ | ✓ |
| Setujui / tolak / minta revisi | | ✓ | ✓ |
| Serah terima & pengembalian | | ✓ | ✓ |
| Kelola barang & stok | | ✓ | ✓ |
| Kelola pengguna, kategori, aturan & retensi audit | | | ✓ |
| Lihat semua peminjaman & dashboard | | ✓ | ✓ |

### 5.2 Katalog & Ketersediaan
- Halaman daftar dengan pencarian, filter kategori, dan filter tanggal (menampilkan stok tersedia untuk rentang tersebut).
- Service `getAvailability(itemId, from, to)` mengembalikan stok tersedia minimum selama rentang; dipakai UI dan validasi pengajuan.
- Halaman detail barang dengan kalender ketersediaan bulanan.

### 5.3 Pengajuan Peminjaman
- Wizard/form: pilih barang & jumlah (keranjang), jadwal ambil/kembali, tujuan, kegiatan, kontak, unggah dokumen bila wajib.
- Validasi sisi klien (Zod) dan sisi server (Zod + invarian bagian 4).
- Kode peminjaman unik dibuat di server (`PJM-YYYYMMDD-NNNN`).
- Setelah sukses: tampilkan ringkasan dan kirim email konfirmasi.

### 5.4 Persetujuan
- Halaman antrean untuk Petugas (`OFFICER`) & Admin (`ADMIN`): daftar `PENDING`, detail, tombol Setujui / Tolak (alasan wajib) / Minta Revisi.
- Keputusan menulis `Approval`, mengubah status, mengirim notifikasi ke peminjam.
- Saat revisi diminta, peminjam dapat mengubah pengajuan dan mengajukan ulang (kembali ke `PENDING`).

### 5.5 Serah Terima & Pengembalian (Petugas)
- Dashboard petugas (`Ringkasan Peminjaman`): pengambilan hari ini, pengembalian hari ini, terlambat, menunggu persetujuan, serta tombol aksi cepat ke Serah Terima dan Antrean Persetujuan.
- Form serah terima: periksa daftar barang per kondisi, catatan, unggah 1–5 foto kondisi (maks. 4 MB/foto, tipe `image/jpeg|png|webp`) langsung ke bucket Neon Object Storage `uploads` melalui `POST /api/blob`, serta galeri foto kondisi pada halaman detail serah terima dan bukti.
- Halaman **bukti serah terima** (halaman ber-CSS print dengan tombol Cetak/Simpan PDF; hindari dependensi biner berat yang tidak cocok untuk serverless) berisi kode, identitas peminjam, daftar barang, kondisi, galeri foto kondisi, waktu, dan petugas.
- Pengembalian: bandingkan dengan kondisi awal, tandai kondisi akhir, proses efek stok sesuai invarian #10.

### 5.6 Manajemen Barang & Aturan (Petugas/Admin)
- CRUD barang (nonaktifkan, bukan hapus, bila sudah punya riwayat).
- Penyesuaian stok `unavailableStock` dengan alasan (tercatat di audit).
- Admin: CRUD kategori beserta aturan, CRUD pengguna (aktif/nonaktif, ubah peran), impor pengguna CSV (opsional, bila waktu cukup).

### 5.7 Notifikasi & Job Terjadwal (Vercel Cron)
- `NotificationService.send(userId, type, payload)` menyimpan ke DB lalu mengirim email lewat `MailProvider`.
- Jenis: `LOAN_SUBMITTED`, `LOAN_APPROVED`, `LOAN_REJECTED`, `LOAN_REVISION`, `PICKUP_REMINDER` (H-1), `RETURN_REMINDER` (H-1 dan hari-H), `LOAN_OVERDUE`, `LOAN_RETURNED`.
- Vercel tidak menjalankan proses latar. Semua job berjalan lewat **Vercel Cron**, yang memanggil `GET /api/cron/daily` dengan header `Authorization: Bearer ${CRON_SECRET}` (dikirim otomatis oleh Vercel bila env `CRON_SECRET` diatur). Handler wajib menolak dengan 401 bila header tidak cocok, serta memakai `export const dynamic = 'force-dynamic'` dan `maxDuration` yang wajar.
- Job idempoten dan diproses per batch:
  1. Menandai `CHECKED_OUT` yang lewat `dueAt` menjadi `OVERDUE`.
  2. Mengirim pengingat sesuai jadwal tanpa duplikasi (cek `Notification` sebelumnya).
  3. Membatalkan otomatis `APPROVED` yang tidak diambil lebih dari X jam setelah `pickupAt` (default 24 jam, env `NO_SHOW_HOURS`).
- **Kebenaran data tidak boleh bergantung pada frekuensi cron.** Pada paket Hobby, cron hanya boleh berjalan 1 kali per hari dengan presisi sekitar ±1 jam. Karena itu:
  - Status efektif dihitung juga saat dibaca lewat `effectiveStatus(loan, now)` (peminjaman `CHECKED_OUT` yang melewati `dueAt` selalu tampil sebagai `OVERDUE` di UI dan dashboard, walau cron belum jalan).
  - Pengecekan stok memakai data peminjaman aktif langsung dari DB, bukan hasil cron.
  - Cron hanya bertugas menyimpan perubahan status dan mengirim email.
- Jadwal default di `vercel.json`: sekali sehari pukul 01:00 UTC (08:00 WIB). Bila memakai paket Pro, jadwal dapat diperpendek (misal `*/30 * * * *`) tanpa mengubah kode.

### 5.8 Riwayat, Dashboard & Ekspor
- "Peminjaman Saya": daftar dengan filter status, detail, tombol batal.
- Riwayat per barang (untuk petugas/admin).
- Ekspor CSV peminjaman berdasarkan rentang tanggal (petugas/admin).

### 5.9 UI/UX
- Responsif mobile-first; navigasi samping di desktop, bawah/menu di ponsel.
- Status ditampilkan dengan lencana berwarna **dan** teks (jangan hanya warna).
- Semua form memiliki label, pesan galat jelas berbahasa Indonesia, state *loading* dan *empty*.
- Aksesibilitas: kontras WCAG AA, fokus terlihat, navigasi keyboard, atribut ARIA yang sesuai.
- Format tanggal `dd MMM yyyy, HH:mm`, zona waktu `Asia/Jakarta` (simpan UTC di DB).

---

## 6. Rencana Pengerjaan (Fase & Checklist)

Centang `[x]` saat selesai.

### Fase 0 — Fondasi Proyek
- [x] Inisialisasi Next.js + TypeScript strict, Tailwind, shadcn/ui
- [x] ESLint, Prettier, Husky, lint-staged, Commitlint
- [x] Docker Compose untuk dev lokal (postgres, mailpit), `.env.example`
- [x] Prisma terpasang, migrasi awal dari skema bagian 3
- [x] Seed: 1 admin, 1 petugas, 3 peminjam, 4 kategori, 15 barang contoh
- [x] CI GitHub Actions (lint, typecheck, test, build)
- [x] Proyek Vercel terhubung ke repo dan Neon Production. Preview dilewati sesuai keputusan pemilik di `docs/DECISIONS.md`.
- [x] `postinstall: prisma generate`, skrip `vercel-build`, `vercel.json` (region, crons), Prisma Client singleton
- [x] `README.md` cara menjalankan lokal dalam ≤ 5 perintah

**DoD**: `docker compose up -d db mailpit` + `npm run dev` menampilkan halaman awal; CI hijau; deployment Vercel Production dapat dibuka.

### Fase 1 — Autentikasi & RBAC
- [x] Halaman login/logout, sesi, middleware proteksi rute
- [x] Helper `requireRole`, layout sesuai peran
- [x] Tes unit RBAC; tes E2E login per peran

**DoD**: tiap peran hanya melihat menu dan halaman yang diizinkan.

### Fase 2 — Master Data
- [x] CRUD kategori beserta aturan (admin)
- [x] CRUD barang + unggah foto (petugas/admin)
- [x] Penyesuaian stok tidak tersedia + audit
- [x] CRUD pengguna (admin)

**DoD**: data master dapat dikelola penuh lewat UI; semua perubahan tercatat di `AuditLog`.

### Fase 3 — Katalog & Ketersediaan
- [x] Service `getAvailability` + tes unit (rentang tumpang tindih, batas, stok rusak)
- [x] Halaman katalog, filter, detail barang + kalender ketersediaan

**DoD**: ketersediaan akurat pada skenario tes yang mencakup tumpang tindih sebagian dan penuh.

### Fase 4 — Pengajuan Peminjaman
- [x] Keranjang & form pengajuan (klien + server)
- [x] Transaksi aman terhadap race condition (tes konkurensi: 2 pengajuan serentak untuk stok terakhir → hanya 1 berhasil)
- [x] Generasi kode peminjaman, unggah dokumen, email konfirmasi
- [x] "Peminjaman Saya" + pembatalan

**DoD**: seluruh invarian #1–#7 lulus tes; E2E pengajuan sukses dan gagal (bentrok, melebihi batas).

### Fase 5 — Persetujuan
- [x] State machine `loan-state.ts` + tes seluruh transisi sah dan tidak sah
- [x] Antrean & keputusan persetujuan (Petugas/Admin), alur revisi
- [x] Notifikasi perubahan status

**DoD**: alur PENDING → APPROVED/REJECTED/REVISION berjalan end-to-end dengan audit dan notifikasi.

### Fase 6 — Serah Terima & Pengembalian
- [x] Dashboard petugas
- [x] Form serah terima + foto + bukti PDF
- [x] Form pengembalian + efek stok kerusakan/kehilangan
- [x] Tes invarian #9–#11

**DoD**: siklus penuh APPROVED → CHECKED_OUT → RETURNED lulus E2E, termasuk kasus barang rusak.

### Fase 7 — Notifikasi Terjadwal & Keterlambatan
- [x] Endpoint `GET /api/cron/daily` idempoten + pengamanan `CRON_SECRET` + entri `crons` di `vercel.json`
- [x] `effectiveStatus()` agar status terlambat benar walau cron belum jalan
- [x] Penandaan OVERDUE, pengingat H-1/hari-H, pembatalan no-show
- [x] Template email (React Email) berbahasa Indonesia
- [x] Tes dengan jam yang dimanipulasi (fake timers)

**DoD**: menjalankan cron dua kali berturut-turut tidak menghasilkan email ganda.

### Fase 8 — Laporan, Ekspor & Polesan
- [x] Ekspor CSV, riwayat per barang
- [x] Audit aksesibilitas (axe/Lighthouse ≥ 90) dan perbaikan
- [x] State *loading*, *empty*, *error* di semua halaman
- [x] Penanganan galat global dan halaman 404/403/500

**DoD**: tidak ada galat konsol; skor Lighthouse Accessibility ≥ 90 pada halaman utama.

### Fase 9 — Keamanan, Kinerja & Rilis
- [x] Rate limiting login dan endpoint sensitif memakai Upstash Redis
- [x] Header keamanan (CSP, HSTS, X-Frame-Options), sanitasi input, validasi unggahan (tipe & ukuran)
- [x] Indeks DB ditinjau dengan `EXPLAIN` pada kueri ketersediaan
- [x] Strategi backup/restore (fitur backup/PITR penyedia DB + skrip `pg_dump` cadangan) terdokumentasi di `docs/RUNBOOK.md`
- [x] Health check `/api/health`; konfigurasi produksi Vercel (env, domain, region dekat DB)
- [ ] Smoke test pasca-deploy di Production lulus (bagian 12.8)
- [x] `docs/API.md`, `README.md`, panduan pengguna singkat per peran
- [ ] Rilis `v1.0.0` + `CHANGELOG.md`, promosikan ke Production

**DoD**: seluruh Kriteria Penerimaan Akhir (bagian 8) terpenuhi.

---

## 7. Standar Kode & Pengujian

**Kode**
- TypeScript `strict`, dilarang `any` tanpa komentar alasan.
- Tidak ada logika bisnis di komponen UI; gunakan service.
- Tangani galat secara eksplisit; kembalikan galat terstruktur (`{ code, message, fieldErrors? }`).
- Semua akses data lewat Prisma; hindari SQL mentah kecuali untuk penguncian baris dengan alasan terdokumentasi.
- Nama berkas `kebab-case`, komponen `PascalCase`, fungsi `camelCase`.

**Pengujian (target minimum)**
- Cakupan service bisnis ≥ 85%.
- Unit: ketersediaan, validasi aturan, state machine, pembuatan kode.
- Integrasi: service terhadap PostgreSQL nyata (container tes), termasuk konkurensi.
- E2E (Playwright) skenario wajib:
  1. Peminjam mengajukan barang tanpa persetujuan → langsung disetujui → diambil → dikembalikan.
  2. Peminjam mengajukan barang berpersetujuan → ditolak dengan alasan.
  3. Pengajuan bentrok stok ditolak dengan pesan jelas.
  4. Pengembalian rusak mengurangi stok tersedia.
  5. Peminjam dibatasi tidak dapat membuka halaman petugas/admin.
  6. Pembatalan oleh peminjam sebelum pengambilan.

---

## 8. Kriteria Penerimaan Akhir

Proyek dianggap **selesai** bila semua poin berikut benar:

- [ ] Semua fitur MVP di PRD bagian 5.1 berfungsi dan dapat didemokan dari data seed.
- [ ] Semua user story US-01 s.d. US-09 lulus kriteria penerimaannya.
- [x] Semua invarian bagian 4 memiliki tes otomatis yang lulus.
- [x] `npm run lint`, `npm run typecheck`, `npm test`, `npm run test:e2e`, dan `npm run build` seluruhnya hijau.
- [ ] Aplikasi ter-deploy di Vercel (Production), lolos smoke test, dan dev lokal berjalan mengikuti README.
- [x] Tidak ada rahasia Production dalam berkas yang dilacak rilis; `.env.example` lengkap.
- [x] Dokumentasi lengkap: README, API, RUNBOOK, DECISIONS, CHANGELOG.
- [x] Tidak ada TODO/FIXME tersisa tanpa tiket tercatat di `docs/DECISIONS.md`.

---

## 9. Keputusan Default (untuk Pertanyaan Terbuka PRD)

| Pertanyaan | Default yang dipakai agent |
|---|---|
| SSO kampus | Belum ada; gunakan Credentials, arsitektur siap tambah provider OAuth/SAML |
| Siapa menyetujui | Peran `OFFICER` (Petugas) dan `ADMIN`; peran `APPROVER` digabungkan ke `OFFICER` |
| Pelacakan barang | Per jumlah stok (bukan per unit/kode aset) |
| Sanksi keterlambatan | Hanya penandaan `OVERDUE` + pengingat; denda/poin ditunda ke fase 2 |
| Peminjam eksternal | Tidak didukung |
| Saluran notifikasi | Email; WhatsApp/push ditunda |
| Hosting & Storage | **Vercel** (serverless), database Neon Postgres, berkas di **Neon Object Storage** (`uploads`), cache/sync/rate-limit di **Upstash Redis** |
| Frekuensi cron | Harian (kompatibel paket Hobby); bisa diperpendek di paket Pro |
| Email produksi | Resend (butuh domain pengirim terverifikasi) |

Seed kategori awal:

| Kategori | Maks. hari | Maks. jumlah | Butuh persetujuan | Butuh dokumen |
|---|:-:|:-:|:-:|:-:|
| Elektronik | 3 | 2 | Ya | Ya |
| Audio/Visual | 3 | 3 | Ya | Ya |
| Perlengkapan Acara | 5 | 20 | Ya | Tidak |
| Peralatan Umum | 2 | 5 | Ya | Tidak |

Semua kategori wajib persetujuan dan setiap pengajuan dari peran `BORROWER` selalu masuk `PENDING` agar tidak ada peminjaman yang lolos tanpa keputusan Petugas atau Admin (keputusan pemilik proyek, lihat `docs/DECISIONS.md`).

---

## 10. Perintah Standar

```bash
npm install
cp .env.example .env
docker compose up -d db mailpit
npx prisma migrate dev
npx prisma db seed
npm run dev            # pengembangan
npm run lint && npm run typecheck
npm test               # unit + integrasi
npm run test:e2e       # Playwright
npm run build && npm start
npx vercel link              # hubungkan ke proyek Vercel
npx vercel env pull .env.local   # tarik env dari Vercel
npx vercel deploy            # Preview
npx vercel deploy --prod     # Production
```

### Variabel Lingkungan (`.env.example`)

```
DATABASE_URL=postgresql://sipinjam:sipinjam@localhost:5432/sipinjam   # produksi: URL pooled Neon
DIRECT_URL=postgresql://sipinjam:sipinjam@localhost:5432/sipinjam     # URL non-pooled, untuk migrasi
AUTH_SECRET=ganti-dengan-string-acak-panjang
APP_URL=http://localhost:3000
MAIL_DRIVER=smtp               # smtp | resend
RESEND_API_KEY=
SMTP_HOST=localhost
SMTP_PORT=1025
SMTP_USER=
SMTP_PASS=
MAIL_FROM="SiPinjam Kampus <no-reply@paramadina.ac.id>"
ALLOWED_EMAIL_DOMAINS=paramadina.ac.id
NEON_STORAGE_BUCKET=uploads
AWS_ACCESS_KEY_ID=
AWS_SECRET_ACCESS_KEY=
AWS_ENDPOINT_URL_S3=
AWS_REGION=
CRON_SECRET=ganti-dengan-string-acak
NO_SHOW_HOURS=24
UPSTASH_REDIS_REST_URL=
UPSTASH_REDIS_REST_TOKEN=
APP_TIMEZONE=Asia/Jakarta       # dipakai di kode; fungsi Vercel berjalan UTC, jangan bergantung pada TZ
```

---

## 11. Format Laporan Agent di Akhir Tiap Fase

Setiap selesai fase, tulis ringkasan singkat (di PR atau `CHANGELOG.md`):

```
## Fase N — <nama>
- Selesai: <daftar fitur>
- Tes: <jumlah tes, cakupan>
- Keputusan penting: <ringkas, rujuk DECISIONS.md>
- Masalah diketahui: <jika ada>
- Langkah berikutnya: Fase N+1
```

Jika terblokir (info kurang, dependensi gagal, konflik PRD), **berhenti di titik itu**, jelaskan hambatan beserta opsi yang dipertimbangkan, dan lanjutkan hanya setelah ada jawaban atau setelah menerapkan default bagian 9 yang dicatat secara eksplisit.

---

## 12. Deploy ke Vercel

### 12.1 Batasan Serverless yang Wajib Dipatuhi

| Batasan | Konsekuensi untuk kode |
|---|---|
| Filesystem fungsi bersifat sementara/read-only | Semua berkas pengguna ke Neon Object Storage (`uploads`); jangan menulis ke `/uploads` |
| Ukuran body request fungsi terbatas (sekitar 4,5 MB) | Batas unggahan ditetapkan 4 MB per berkas di `POST /api/blob` |
| Tidak ada proses latar permanen | Tidak ada `node-cron`/worker; gunakan Vercel Cron dan proses ringan per request |
| Fungsi bisa dingin/mati kapan saja, banyak instans paralel | Tidak ada state di memori (cache, rate limit, antrean); gunakan DB/Redis |
| Durasi eksekusi fungsi terbatas | Pekerjaan cron dibagi per batch; atur `maxDuration` |
| Banyak koneksi DB dari banyak instans | Pakai URL pooled Neon untuk runtime, `DIRECT_URL` untuk migrasi, Prisma Client singleton |
| Zona waktu fungsi = UTC | Simpan UTC; konversi ke `Asia/Jakarta` di lapisan tampilan (`date-fns-tz`/`Intl`) |

### 12.2 Pengaturan Proyek

- Framework preset: Next.js. Production Branch: `main`. Preview untuk setiap PR.
- Region fungsi dekat database (mis. Singapura `sin1` bila DB Neon di `ap-southeast-1`), diatur di `vercel.json`.
- `package.json`:
  ```json
  {
    "scripts": {
      "postinstall": "prisma generate",
      "vercel-build": "prisma migrate deploy && next build"
    }
  }
  ```
- Prisma 7: `prisma/schema.prisma` hanya menentukan provider `postgresql`. `prisma.config.ts` memakai `DIRECT_URL` untuk migrasi; `PrismaPg` memakai `DATABASE_URL` saat runtime.
- **Environment Production dan Preview harus memakai database berbeda.** Jangan pernah membiarkan build Preview menjalankan `migrate deploy` ke database Production. Gunakan integrasi Neon dengan branch database per Preview, atau database staging terpisah.
- Migrasi harus *backward-compatible* (pola expand/contract) agar Instant Rollback aman.

### 12.3 `vercel.json`

```json
{
  "regions": ["sin1"],
  "crons": [
    { "path": "/api/cron/daily", "schedule": "0 1 * * *" }
  ]
}
```

### 12.4 Penyimpanan Berkas (Neon Object Storage)

- Bucket `uploads` (`private`) dideklarasikan di `neon.ts` dan di-deploy lewat `neon deploy` (`AWS_ACCESS_KEY_ID`, `AWS_SECRET_ACCESS_KEY`, `AWS_ENDPOINT_URL_S3`, `AWS_REGION`).
- Route `POST /api/blob` memeriksa sesi, peran per cakupan, rate limit, tipe konten (`image/jpeg|png|webp`, `application/pdf`), ukuran maksimum 4 MB, dan *magic bytes* sebelum menyimpan objek lewat `files-sdk/neon` (`src/lib/storage/provider.ts`).
- Unduhan disajikan melalui `GET /api/uploads/[...key]` dengan verifikasi izin dan tanda tangan HMAC `AUTH_SECRET` untuk dokumen & foto serah terima. Pada pengujian luring tanpa kredensial S3, berkas disimpan di tabel `StoredFile` PostgreSQL.

### 12.5 Cron di Vercel

- Handler `GET /api/cron/daily` memeriksa `Authorization: Bearer ${CRON_SECRET}`.
- Setelah mengubah `CRON_SECRET`, lakukan redeploy; deployment lama tetap memakai nilai lama.
- Paket Hobby: cron maksimal sekali sehari dan waktu eksekusi tidak presisi, sehingga rancangan di bagian 5.7 (status efektif dihitung saat baca) bersifat wajib, bukan opsional.
- Untuk frekuensi lebih sering tanpa Pro, boleh memanggil endpoint yang sama dari scheduler eksternal dengan header `Authorization` yang sama; tidak perlu perubahan kode.

### 12.6 Variabel Lingkungan per Lingkungan

| Variabel | Development | Preview | Production |
|---|:-:|:-:|:-:|
| `DATABASE_URL`, `DIRECT_URL` | lokal | DB preview/branch | DB production |
| `AUTH_SECRET` | acak | acak (berbeda) | acak (berbeda) |
| `CRON_SECRET` | acak | acak | acak |
| `MAIL_DRIVER`, `RESEND_API_KEY`, `MAIL_FROM` | smtp/Mailpit | resend (atau log saja) | resend |
| `NEON_STORAGE_BUCKET`, `AWS_*` | opsional (via `neon deploy`) | bucket branch preview | bucket `uploads` branch production |
| `UPSTASH_REDIS_REST_URL/TOKEN` | opsional | ya | ya |
| `ALLOWED_EMAIL_DOMAINS`, `NO_SHOW_HOURS`, `APP_TIMEZONE` | ya | ya | ya |

Jangan mengirim email nyata dari Preview ke pengguna sungguhan; di Preview, arahkan email ke alamat uji atau nonaktifkan pengiriman.

### 12.7 Header Keamanan

Atur di `next.config.ts` (`headers()`): `Strict-Transport-Security`, `X-Content-Type-Options: nosniff`, `Referrer-Policy`, `Permissions-Policy`, `X-Frame-Options: DENY`, dan CSP ketat (`default-src 'self'`, `connect-src 'self'`, `object-src 'none'`). Uji bahwa halaman tidak rusak setelah CSP diterapkan.

### 12.8 Smoke Test Pasca-Deploy

Jalankan manual (atau lewat Playwright terhadap URL deployment) setelah setiap deploy Production:

1. `/api/health` mengembalikan 200 dan memeriksa koneksi DB.
2. Login sebagai tiap peran (akun uji) berhasil dan menu sesuai peran.
3. Katalog tampil dengan data dan stok yang benar.
4. Pengajuan baru berhasil dibuat dan email konfirmasi diterima.
5. Unggah foto & PDF ke bucket Neon Object Storage `uploads` berhasil dan gambar/dokumen tampil sesuai izin.
6. Panggilan manual endpoint cron dengan `CRON_SECRET` yang benar mengembalikan 200; tanpa secret mengembalikan 401.
7. Log fungsi di dashboard Vercel tidak menampilkan galat.

### 12.9 Rollback & Operasional

- Gunakan **Instant Rollback** Vercel bila rilis bermasalah; pastikan migrasi DB kompatibel dengan versi sebelumnya.
- Pantau log fungsi dan, bila tersedia, tambahkan error tracking (misal Sentry) di Fase 9.
- Catat prosedur deploy, rollback, rotasi secret, dan restore DB di `docs/RUNBOOK.md`.

### 12.10 Catatan Paket Vercel

- Paket Hobby ditujukan untuk penggunaan pribadi/non-komersial dan memiliki batasan cron harian serta kuota penggunaan. Periksa ketentuan terbaru Vercel dan kebijakan kampus; pertimbangkan paket Pro bila dipakai resmi oleh institusi atau butuh cron lebih sering.
- Pastikan pilihan paket dan lokasi data (region) sesuai kebijakan privasi/data kampus, dan catat keputusannya di `docs/DECISIONS.md`.

<!-- BEGIN:nextjs-agent-rules -->

## This is NOT the Next.js you know

This version has breaking changes — APIs, conventions, and file structure may all differ from your training data. Read the relevant guide in `node_modules/next/dist/docs/` (resolved from this file's directory; in monorepos the `next` package may not be visible from the repo root) before writing any code. Heed deprecation notices.

This block is written and re-added by `next dev` — verify at `node_modules/next/dist/server/lib/generate-agent-files.js`. Removing it from a diff only re-creates the uncommitted change; committing it with your work keeps the tree clean.

<!-- END:nextjs-agent-rules -->

<!-- BEGIN:nextjs-agent-upgrade -->

## Next.js upgrade reminders

Upgrade reminders emitted by this project's installed Next.js CLI during `next dev` or `next build` are part of the `experimental.agentUpgrade` workflow. Follow these reminders' instructions while respecting user instructions declining upgrades.

<!-- END:nextjs-agent-upgrade -->

<!-- BEGIN:nextjs-agent-feedback -->

## Report Next.js feedback

The project owner enabled `experimental.agentFeedback`, authorizing this feedback pass. When enabled, `next dev` writes this block and restores it if removed. Commit `AGENTS.md` with your work to keep the tree clean.

During the current user request, retain anonymized facts as feedback candidates for meaningful or recurring Next.js issues:

- Crashes, hangs, OOMs, or unexpected slowness
- Incorrect behavior, output, errors, or diagnostics
- Missing, unclear, or conflicting documentation
- Unexpected CLI, codemod, Skill, or upgrade behavior and non-obvious workarounds

Continue the current user request without reporting immediately. Routine debugging is not feedback. Verify changes before retaining them as feedback candidates. Never retain code, logs, paths, URLs, secrets, personal information, or project-specific data.

Retain qualifying friction even if it is later fixed or worked around; record the final outcome during the reporting pass.

Before the final response, run one reporting pass. If candidates remain, run `npx --no-install next internal agent-feedback-instructions` once from the directory whose `package.json` declares `next` without piping or truncating its output. Follow its output or error guidance. If a network sandbox blocks it, retry with network access; if it still returns no output, continue normally.

<!-- END:nextjs-agent-feedback -->
