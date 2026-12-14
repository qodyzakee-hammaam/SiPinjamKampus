# PRD: Sistem Peminjaman Barang Fasilitas Umum Kampus

| | |
|---|---|
| **Nama Produk** | SiPinjam Kampus |
| **Versi Dokumen** | 1.1 (Selaras Implementasi) |
| **Tanggal** | 14 Desember 2026 |
| **Status** | Aktif (MVP terimplementasi) |
| **Pemilik Produk** | Pengelola Fasilitas Kampus |

---

## 1. Ringkasan

SiPinjam Kampus adalah aplikasi web (responsif untuk mobile) yang memungkinkan sivitas akademika meminjam barang milik fasilitas umum kampus, seperti proyektor, sound system, kamera, kursi lipat, tenda, kabel roll, dan perlengkapan lain. Sistem ini menggantikan proses manual (formulir kertas, chat, buku catatan) dengan alur digital yang transparan: cek ketersediaan, ajukan pinjaman, persetujuan, serah terima, pengembalian, dan pelaporan.

## 2. Latar Belakang & Masalah

Kondisi saat ini (asumsi umum, perlu divalidasi dengan pengelola):

- Peminjaman dicatat manual sehingga rawan salah catat, hilang, atau tidak terlacak.
- Peminjam tidak tahu apakah barang tersedia sebelum datang ke kantor pengelola.
- Terjadi bentrok jadwal karena barang yang sama dipesan lebih dari satu pihak.
- Keterlambatan pengembalian dan kerusakan sulit ditagih karena tidak ada bukti kondisi barang saat serah terima.
- Pengelola kesulitan membuat laporan penggunaan dan inventaris untuk pimpinan.

## 3. Tujuan & Sasaran

### Tujuan Produk
1. Mempermudah sivitas akademika mengajukan dan memantau peminjaman barang.
2. Mengurangi beban administrasi pengelola fasilitas.
3. Menjamin akuntabilitas: setiap barang punya riwayat peminjaman dan kondisi yang jelas.

### Target Keberhasilan (KPI)

| Metrik | Target (3 bulan setelah rilis) |
|---|---|
| Pengajuan peminjaman melalui sistem | ≥ 90% dari total peminjaman |
| Waktu rata-rata persetujuan | ≤ 1 hari kerja |
| Bentrok jadwal | 0 kasus |
| Keterlambatan pengembalian | turun ≥ 40% dibanding sebelumnya |
| Skor kepuasan pengguna (CSAT) | ≥ 4 dari 5 |

### Non-Tujuan (di luar cakupan v1)
- Peminjaman ruangan/gedung (dapat menjadi modul terpisah).
- Pembayaran atau sewa berbayar.
- Integrasi pengadaan/pembelian barang baru.
- Aplikasi native iOS/Android (v1 cukup web responsif/PWA).

## 4. Pengguna & Peran

| Peran | Deskripsi | Kebutuhan Utama |
|---|---|---|
| **Peminjam** (mahasiswa, dosen, staf, UKM/ormawa) | Pihak yang meminjam barang | Cek ketersediaan, ajukan pinjaman, lacak status, unduh bukti serah terima, dapat pengingat |
| **Petugas Fasilitas** | Menyetujui pengajuan, mengelola serah terima, pengembalian, dan stok barang | Tinjau & putuskan persetujuan, catat kondisi & foto barang, kelola inventaris, ekspor laporan |
| **Admin Sistem** | Mengelola akun, master data, aturan, dan retensi audit | Kelola pengguna, kategori, aturan peminjaman, retensi log audit, serta seluruh akses petugas |

### Persona Singkat
- **Rina, mahasiswa ketua panitia acara**: butuh proyektor dan sound system untuk seminar Sabtu depan; ingin tahu pasti barangnya tersedia.
- **Pak Budi, petugas fasilitas**: ingin tahu siapa membawa apa, kapan harus kembali, dan bisa menagih jika terlambat.

## 5. Ruang Lingkup Fitur

### 5.1 Prioritas MVP (Must Have)

**A. Autentikasi & Akun**
- Login menggunakan email kampus (`@paramadina.ac.id` dan subdomainnya) + password, disertai pendaftaran mandiri akun Peminjam (`/daftar`).
- Peran pengguna ditentukan oleh sistem (**Peminjam**, **Petugas**, **Admin**).

**B. Katalog & Ketersediaan Barang**
- Daftar barang dengan foto, kategori, deskripsi, lokasi, jumlah total, dan jumlah tersedia.
- Pencarian dan filter (kategori, ketersediaan, rentang jadwal WIB).
- Kalender ketersediaan per barang dengan pemilih bulan dan tahun.

**C. Pengajuan Peminjaman**
- Pilih satu atau beberapa barang, tanggal/jam ambil, dan tanggal/jam kembali.
- Isi tujuan peminjaman, nama kegiatan, dan nomor kontak.
- Unggah dokumen pendukung (PDF, maks. 4 MB) bila diwajibkan untuk kategori tertentu.
- Validasi otomatis: stok cukup, tidak bentrok, durasi dan kuota tidak melebihi batas maksimum.

**D. Persetujuan**
- Setiap pengajuan dari Peminjam masuk status `PENDING` untuk ditinjau Petugas atau Admin.
- Petugas/Admin dapat menyetujui, menolak (dengan alasan wajib), atau meminta revisi.
- Notifikasi ke peminjam pada setiap perubahan status serta pembaruan tampilan secara *realtime*.

**E. Serah Terima & Pengembalian**
- Petugas mencatat pengambilan: kondisi barang, foto, dan tanda terima digital.
- Petugas mencatat pengembalian: kondisi barang, foto, catatan kerusakan/kekurangan.
- Bukti serah terima (PDF/halaman ringkasan) dapat diunduh.

**F. Notifikasi**
- Email (dan opsional WhatsApp/push) untuk: pengajuan diterima, disetujui/ditolak, pengingat H-1 pengambilan, pengingat H-1 dan hari-H pengembalian, keterlambatan.

**G. Manajemen Barang (Petugas/Admin)**
- Tambah, ubah, nonaktifkan barang; atur jumlah stok dan kategori.
- Tandai barang rusak / dalam perbaikan sehingga tidak dapat dipinjam.

**H. Riwayat & Dashboard Dasar**
- Riwayat peminjaman per pengguna dan per barang.
- Dashboard petugas: pengajuan menunggu, pengambilan hari ini, pengembalian hari ini, yang terlambat.

### 5.2 Fase Berikutnya (Should/Could Have)
- Pemindaian QR code pada barang untuk serah terima cepat.
- Sistem denda atau poin pelanggaran, dan pemblokiran sementara bagi peminjam bermasalah.
- Perpanjangan peminjaman secara daring.
- Laporan dan ekspor (Excel/PDF): utilisasi barang, barang paling sering dipinjam, kerusakan.
- Integrasi kalender (Google Calendar / iCal).
- Daftar tunggu (waitlist) untuk barang yang sedang penuh.
- Peminjaman massal untuk organisasi kemahasiswaan dengan kuota.

## 6. User Stories & Kriteria Penerimaan

| ID | Sebagai | Saya ingin | Kriteria Penerimaan |
|---|---|---|---|
| US-01 | Peminjam | melihat katalog dan ketersediaan barang | Katalog menampilkan stok real-time untuk rentang tanggal yang dipilih |
| US-02 | Peminjam | mengajukan peminjaman beberapa barang sekaligus | Pengajuan gagal dengan pesan jelas jika stok kurang atau jadwal bentrok |
| US-03 | Peminjam | melacak status pengajuan | Status tampil: Menunggu, Disetujui, Ditolak, Dipinjam, Dikembalikan, Terlambat |
| US-04 | Peminjam | menerima pengingat pengembalian | Notifikasi terkirim H-1 dan pada hari jatuh tempo |
| US-05 | Petugas | menyetujui, menolak, atau meminta revisi dari ponsel | Keputusan tersimpan dengan waktu dan alasan; peminjam diberi tahu otomatis |
| US-06 | Petugas | mencatat kondisi barang saat keluar dan masuk | Kondisi dan minimal satu foto dapat disimpan; riwayat tidak dapat dihapus |
| US-07 | Petugas | melihat daftar peminjaman terlambat | Daftar otomatis terisi saat melewati batas waktu pengembalian |
| US-08 | Admin | mengatur aturan peminjaman per kategori | Durasi maksimum, jumlah maksimum, dan kebutuhan persetujuan dapat diubah tanpa mengubah kode |
| US-09 | Petugas | menandai barang rusak | Barang rusak otomatis tidak tersedia untuk pengajuan baru |

## 7. Alur Utama

```
Peminjam cek katalog
      │
      ▼
Ajukan peminjaman ──► Validasi otomatis (stok, jadwal, aturan)
      │
      ▼
Perlu persetujuan? ── Ya ──► Petugas/Admin: Setuju / Tolak / Revisi
      │ Tidak                      │
      ▼                            ▼
   Disetujui ◄─────────────────────┘
      │
      ▼
Pengambilan: petugas catat kondisi + tanda terima
      │
      ▼
Status: Dipinjam ──► Pengingat otomatis
      │
      ▼
Pengembalian: petugas periksa kondisi
      │
      ├── Baik ──► Selesai (stok kembali)
      └── Rusak/kurang ──► Catat insiden ──► Tindak lanjut petugas
```

### Status Peminjaman
`Draf` → `Menunggu Persetujuan` → `Disetujui` / `Ditolak` → `Dipinjam` → `Dikembalikan` | `Terlambat` | `Dibatalkan`

## 8. Kebutuhan Fungsional (Ringkasan)

| ID | Kebutuhan | Prioritas |
|---|---|---|
| FR-01 | Sistem mencegah peminjaman ganda (double booking) untuk unit yang sama pada waktu yang sama | Wajib |
| FR-02 | Sistem menghitung stok tersedia berdasarkan peminjaman aktif dan barang rusak | Wajib |
| FR-03 | Aturan peminjaman (durasi, kuota, persetujuan) dapat dikonfigurasi per kategori | Wajib |
| FR-04 | Setiap perubahan status tercatat dalam log audit (siapa, kapan, apa) | Wajib |
| FR-05 | Peminjam dapat membatalkan pengajuan sebelum waktu pengambilan | Wajib |
| FR-06 | Notifikasi otomatis berdasarkan jadwal dan perubahan status | Wajib |
| FR-07 | Unggah foto kondisi barang saat serah terima dan pengembalian | Wajib |
| FR-08 | Ekspor data peminjaman ke CSV/Excel | Sebaiknya ada |
| FR-09 | Pemindaian QR untuk identifikasi barang | Fase 2 |
| FR-10 | Sistem denda/poin pelanggaran | Fase 2 |

## 9. Kebutuhan Non-Fungsional

- **Kinerja**: halaman utama dimuat ≤ 3 detik pada koneksi 4G; mendukung ≥ 500 pengguna aktif harian.
- **Keamanan**: akses berbasis peran (RBAC), HTTPS, hash password, perlindungan terhadap serangan umum (OWASP Top 10).
- **Privasi**: data pribadi hanya digunakan untuk keperluan peminjaman; akses data sesuai peran.
- **Ketersediaan**: target uptime ≥ 99% pada jam operasional kampus.
- **Kegunaan**: responsif di ponsel, mudah digunakan tanpa pelatihan; bahasa Indonesia sebagai bahasa utama.
- **Aksesibilitas**: mengikuti panduan dasar WCAG 2.1 AA (kontras, label form, navigasi keyboard).
- **Pencadangan**: backup basis data harian, dengan retensi minimal 30 hari.
- **Auditabilitas**: riwayat peminjaman dan perubahan status disimpan minimal 3 tahun.

## 10. Model Data (Garis Besar)

| Entitas | Atribut Utama |
|---|---|
| **User** | id, nama, email, NIM/NIP, peran, unit/organisasi, status |
| **Kategori** | id, nama, durasi_maks, butuh_persetujuan, kuota_maks |
| **Barang** | id, nama, kategori_id, deskripsi, foto, total_stok, lokasi, status |
| **UnitBarang** (opsional, bila dilacak per unit) | id, barang_id, kode_aset, kondisi, status |
| **Peminjaman** | id, peminjam_id, tujuan, tgl_ambil, tgl_kembali, status, dokumen |
| **ItemPeminjaman** | id, peminjaman_id, barang/unit_id, jumlah |
| **Persetujuan** | id, peminjaman_id, penyetuju_id, keputusan, alasan, waktu |
| **SerahTerima** | id, peminjaman_id, tipe (ambil/kembali), kondisi, foto, petugas_id, waktu |
| **Notifikasi** | id, user_id, jenis, pesan, status_kirim, waktu |
| **LogAudit** | id, aktor_id, aksi, objek, waktu |

## 11. Teknologi Terpakai

- **Frontend & Backend**: Next.js 16 (App Router) + TypeScript strict + Tailwind CSS v4.
- **Basis data**: PostgreSQL (Neon) + Prisma 7.
- **Penyimpanan berkas**: Neon Object Storage (`uploads` bucket via `files-sdk/neon`, S3-compatible).
- **Cache, Rate Limit & Sync**: Upstash Redis (`@upstash/redis`, `@upstash/ratelimit`).
- **Notifikasi**: Resend (produksi) / SMTP Mailpit (lokal) dengan template React Email.
- **Autentikasi**: Auth.js v5 (Credentials dengan pembatasan domain kampus; siap ditambah SSO OAuth/SAML).
- **Penjadwalan tugas**: Vercel Cron (`GET /api/cron/daily`).

## 12. Rencana Rilis

| Fase | Cakupan | Perkiraan Durasi |
|---|---|---|
| **0. Discovery** | Wawancara pengelola & peminjam, inventarisasi barang, finalisasi aturan | 1–2 minggu |
| **1. Desain** | Wireframe, alur, desain UI, validasi dengan pengguna | 2 minggu |
| **2. MVP** | Fitur pada bagian 5.1 | 6–8 minggu |
| **3. Uji Coba (Pilot)** | Dipakai di satu unit/fakultas, kumpulkan masukan | 2–4 minggu |
| **4. Rilis Penuh** | Peluncuran kampus, sosialisasi, pelatihan petugas | 2 minggu |
| **5. Iterasi** | Fitur fase 2 sesuai prioritas hasil pilot | Berkelanjutan |

## 13. Risiko & Mitigasi

| Risiko | Dampak | Mitigasi |
|---|---|---|
| Petugas/peminjam enggan beralih dari cara manual | Adopsi rendah | Pilot, pelatihan singkat, dukungan langsung, dan kebijakan resmi wajib melalui sistem |
| Data inventaris awal tidak akurat | Stok salah | Audit inventaris sebelum migrasi; fitur koreksi stok |
| Barang tidak kembali atau rusak | Kerugian aset | Bukti foto, tanda terima digital, aturan sanksi yang jelas |
| Integrasi SSO kampus terhambat | Jadwal mundur | Mulai dengan login email, SSO menyusul |
| Notifikasi tidak dibaca | Keterlambatan meningkat | Multi-saluran dan pengingat berulang |

## 14. Asumsi

- Kampus memiliki satu atau beberapa unit pengelola fasilitas yang bertanggung jawab atas barang.
- Pengambilan dan pengembalian dilakukan secara fisik di lokasi pengelola.
- Barang yang dipinjam bersifat non-habis-pakai dan dapat dikembalikan.
- Seluruh pengguna memiliki akses internet dan akun kampus.

## 15. Keputusan atas Pertanyaan Terbuka

Seluruh pertanyaan awal telah diputuskan (detail lengkap di `docs/DECISIONS.md`):
1. **SSO kampus**: belum tersedia; v1 memakai Credentials email `@paramadina.ac.id` (+ subdomain), siap ditambah OAuth/SAML.
2. **Wewenang persetujuan**: peran `APPROVER` digabungkan ke **Petugas** (`OFFICER`) bersama **Admin**; semua pengajuan peminjam biasa wajib persetujuan.
3. **Pelacakan barang**: per jumlah stok (bukan per kode aset unit).
4. **Sanksi keterlambatan**: penandaan `OVERDUE` dan pengingat otomatis; denda/poin ditunda ke fase 2.
5. **Peminjam eksternal**: tidak didukung.
6. **Saluran notifikasi**: email (Resend di produksi); WhatsApp/push ditunda ke fase 2.
7. **Hosting & infrastruktur**: Vercel (serverless `sin1`), Neon Postgres + Neon Object Storage (`uploads`), dan Upstash Redis.

## 16. Lampiran / Glosarium

- **Fasilitas Umum**: barang dan perlengkapan milik kampus yang dapat dipakai bersama oleh sivitas akademika.
- **SSO**: Single Sign-On, login satu akun untuk banyak layanan kampus.
- **RBAC**: Role-Based Access Control, pembatasan akses berdasarkan peran.
- **PWA**: Progressive Web App, aplikasi web yang dapat dipasang seperti aplikasi di ponsel.
