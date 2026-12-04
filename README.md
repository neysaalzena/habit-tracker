# Habit Tracker

Aplikasi web untuk mencatat dan memantau kebiasaan sehari-hari. Pengguna membuat habit, mencatat progres per tanggal, melihat statistik dan riwayat, sedangkan admin dapat mengelola pengguna.

**Demo:** aplikasi dijalankan secara lokal (lihat [Menjalankan Secara Lokal](#menjalankan-secara-lokal), sekitar 5 menit). Tampilan aplikasi ada pada bagian Tangkapan Layar di bawah. Panduan hosting tersedia pada bagian [Deployment](#deployment-opsional).

## Tangkapan Layar

**Dashboard**

![Dashboard](docs/screenshots/dashboard.png)

**Tracking harian**

![Tracking](docs/screenshots/tracking.png)

**Riwayat aktivitas**

![Riwayat](docs/screenshots/riwayat.png)

## Fitur

- Registrasi, login, dan logout (JWT di cookie `httpOnly`, password di-hash dengan bcrypt)
- Dashboard dengan statistik dan progres target bulanan
- Tambah, lihat, ubah, dan hapus habit (frekuensi harian atau mingguan, status aktif/nonaktif)
- Pencatatan per tanggal (selesai / dilewati) dan riwayat aktivitas
- Pengelolaan kategori
- Profil pengguna
- Manajemen pengguna oleh admin (lihat, ubah peran, hapus)
- Progressive Web App (dapat di-install, aset di-cache oleh service worker)

## Teknologi

| Bagian   | Teknologi                          |
|----------|------------------------------------|
| Frontend | HTML, CSS, JavaScript (tanpa framework) |
| Backend  | Node.js, Express 5                 |
| Database | MariaDB / MySQL (`mysql2`)         |
| Auth     | JWT (`jsonwebtoken`), `bcryptjs`   |
| Tes      | `node:test` bawaan Node.js         |

## Struktur Proyek

```
habit-tracker/
├── database/
│   └── schema.sql          # skema tabel (users, categories, habits, habit_logs)
├── docs/                   # blueprint aplikasi
├── public/                 # frontend: halaman HTML, JS, CSS, manifest & service worker PWA
├── scripts/
│   ├── init-db.js          # membuat tabel dari schema.sql
│   └── seed.js             # kategori, akun admin/demo, contoh habit
├── src/
│   ├── config/db.js        # koneksi database (pool)
│   ├── middleware/         # auth (JWT) dan admin
│   ├── routes/             # auth, habits, habitLogs, categories, progress, admin
│   ├── utils/              # validasi input, opsi cookie
│   ├── app.js              # konfigurasi Express
│   └── server.js           # titik masuk server
├── tests/api.test.js       # tes API
├── .env.example            # contoh konfigurasi
└── package.json
```

## Menjalankan Secara Lokal

Prasyarat: Node.js 18 atau lebih baru, serta MariaDB/MySQL (misalnya dari XAMPP).

```bash
git clone https://github.com/neysaalzena/habit-tracker.git
cd habit-tracker
npm install
cp .env.example .env      # lalu isi nilainya, terutama JWT_SECRET
```

1. Nyalakan MySQL/MariaDB.
2. Buat database kosong, misalnya `habit_tracker` (phpMyAdmin atau `CREATE DATABASE habit_tracker;`).
   Alternatif: impor `database/schema.sql` langsung lewat phpMyAdmin, lalu lewati langkah 3.
3. Buat tabel: `npm run db:init`
4. Isi data awal (opsional, disarankan): `npm run seed`
5. Jalankan: `npm start` (atau `npm run dev` agar restart otomatis)
6. Buka http://localhost:3000

### Akun hasil seed

| Peran | Email                      | Password   |
|-------|----------------------------|------------|
| Admin | `admin@habittracker.local` | `Admin12345` |
| User  | `demo@habittracker.local`  | `Demo12345`  |

Akun ini hanya untuk demo. Di server publik, ganti password dengan mengatur `SEED_ADMIN_PASSWORD` dan `SEED_USER_PASSWORD` sebelum menjalankan `npm run seed`.

## Variabel Environment

| Variabel      | Keterangan                                              | Contoh          |
|---------------|---------------------------------------------------------|-----------------|
| `PORT`        | Port server (hosting biasanya mengisinya otomatis)      | `3000`          |
| `NODE_ENV`    | `production` mengaktifkan cookie `secure` (HTTPS)       | `development`   |
| `DB_HOST`     | Host database                                           | `localhost`     |
| `DB_PORT`     | Port database                                           | `3306`          |
| `DB_USER`     | User database                                           | `root`          |
| `DB_PASSWORD` | Password database                                       | _(kosong)_      |
| `DB_NAME`     | Nama database                                           | `habit_tracker` |
| `DB_SSL`      | `true` jika database cloud mewajibkan SSL               | `false`         |
| `JWT_SECRET`  | Kunci penandatangan token, wajib diisi string acak panjang | -            |

Buat `JWT_SECRET` acak dengan:

```bash
node -e "console.log(require('crypto').randomBytes(32).toString('hex'))"
```

> File `.env` sudah ada di `.gitignore`. Jangan pernah meng-commit-nya.

## Endpoint API

Semua endpoint selain register, login, dan health memerlukan login (cookie `token`).

| Method | Endpoint | Keterangan |
|--------|----------|------------|
| GET | `/api/health` | Cek server hidup |
| POST | `/api/auth/register` | Registrasi (nama, email, password minimal 8 karakter) |
| POST | `/api/auth/login` | Login, menyetel cookie `token` |
| POST | `/api/auth/logout` | Logout |
| GET | `/api/auth/me` | Data pengguna yang sedang login |
| PUT | `/api/auth/profile` | Ubah nama dan email |
| GET, POST | `/api/habits` | Daftar / tambah habit |
| PUT, DELETE | `/api/habits/:id` | Ubah / hapus habit milik sendiri |
| GET, POST | `/api/habit-logs` | Riwayat / catat habit pada tanggal tertentu |
| PUT, DELETE | `/api/habit-logs/:id` | Ubah status / hapus catatan |
| GET, POST | `/api/categories` | Daftar / tambah kategori |
| PUT, DELETE | `/api/categories/:id` | Ubah / hapus kategori |
| GET | `/api/progress` | Statistik keseluruhan |
| GET | `/api/progress/monthly?month=YYYY-MM` | Progres target bulanan |
| GET | `/api/admin/users` | Daftar pengguna (admin) |
| PUT | `/api/admin/users/:id/role` | Ubah peran `user` / `admin` (admin) |
| DELETE | `/api/admin/users/:id` | Hapus pengguna (admin) |

Aturan validasi utama: `frequency` hanya `daily` atau `weekly`, `status` habit `active` atau `inactive`, `target` bilangan bulat 1-1000, tanggal log berformat `YYYY-MM-DD`, status log `completed` atau `skipped`.

## Pengujian

```bash
npm test
```

Tes memakai database tiruan sehingga tidak perlu MariaDB. Tes mencakup validasi input, autentikasi, hak akses admin, dan penanganan error. Tes ini dijalankan otomatis oleh GitHub Actions pada setiap push (`.github/workflows/ci.yml`).

## Deployment (opsional)

Proyek ini belum dipublikasikan ke hosting publik karena penyedia hosting yang dicoba mewajibkan kartu kredit. Aplikasi sudah disiapkan untuk deployment (membaca `PORT` dari environment, mendukung koneksi database TLS lewat `DB_SSL`, dan memiliki endpoint `/api/health`). Database cloud MySQL-compatible (TiDB Cloud) juga sudah diuji dengan `npm run db:init` dan `npm run seed`.

Aplikasi membutuhkan hosting Node.js dan database MySQL/MariaDB yang dapat diakses dari internet. Salah satu contoh susunannya: **Render** (web service) + database MySQL cloud seperti **Aiven**, **TiDB Cloud**, atau **Railway**. Cek paket gratis masing-masing layanan karena ketentuannya bisa berubah.

1. Buat database MySQL di penyedia cloud, lalu catat host, port, user, password, dan nama database.
2. Dari komputer sendiri, isi `.env` dengan data database cloud tersebut (tambahkan `DB_SSL=true` bila diwajibkan), lalu jalankan:
   ```bash
   npm run db:init
   npm run seed
   ```
3. Di Render: **New > Web Service**, hubungkan repository GitHub ini, lalu isi:
   - Build Command: `npm install`
   - Start Command: `npm start`
   - Environment: `NODE_ENV=production`, `DB_HOST`, `DB_PORT`, `DB_USER`, `DB_PASSWORD`, `DB_NAME`, `DB_SSL`, `JWT_SECRET`
4. Setelah deploy selesai, buka URL dari Render dan cek `/api/health`.
5. Jika sudah ada URL publik, tulis pada bagian **Demo** di atas dan pada kolom _Website_ di halaman repository GitHub.

## Lisensi

ISC
