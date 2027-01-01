# Wedding Planner

Aplikasi untuk mengatur persiapan pernikahan bersama pasangan, keluarga, atau WO: tugas, budget, vendor, tamu, rundown, dan seserahan. Satu akun bisa punya beberapa pernikahan, dan data tiap pernikahan terpisah.

**Stack:** Nuxt 4, Nuxt UI 4, Better Auth, Drizzle, Postgres (Docker di lokal, Neon di produksi), Bun, Vercel.

## Menjalankan di lokal

Butuh [Bun](https://bun.sh) dan Docker.

```sh
cp .env.example .env.local   # isi BETTER_AUTH_SECRET dengan: openssl rand -base64 32
make install
make db-up
make db-migrate
make dev
```

`make help` menampilkan semua perintah. Jalankan `make check` sebelum push. `make test-e2e` memakai database `planner_test`, jadi data lokal tidak tersentuh.

Siapa saja bisa membuat akun, lalu harus memverifikasi emailnya. Tiap akun hanya melihat pernikahan miliknya atau yang mengundangnya.

Setelah daftar, akun baru aktif setelah link di email verifikasi dibuka. Tanpa SMTP, link verifikasi dan reset password dicetak ke terminal saat `make dev`.

## Akses

| Akses | Lihat | Ubah isi (tugas, budget, vendor, tamu, rundown, seserahan) | Ubah detail, undang anggota, hapus |
|---|---|---|---|
| Pemilik | ya | ya | ya |
| Editor | ya | ya | tidak |
| Hanya lihat | ya | tidak | tidak |

Anggota diundang lewat link di Pengaturan. Link berlaku 7 hari untuk satu orang.

## Rundown

Pemilik dan editor bisa membuat link rundown untuk keluarga dan vendor. Link terbuka tanpa akun dan hanya menampilkan rundown, nama pernikahan, tanggal, dan tempat. Link berlaku sampai dimatikan.

## Statistik pengunjung

Di Vercel, kunjungan halaman dihitung dengan Vercel Web Analytics. Token, id pernikahan, dan isi setelah `?` dihapus dari alamat sebelum dikirim (`shared/analytics.ts`). Halaman baru dengan token di alamatnya harus ditambahkan di sana.

## Demo

`/demo` membuka contoh pernikahan dengan data karangan, tanpa akun. Data dibuat otomatis saat pertama dibuka dan disusun ulang bila umurnya lebih dari sehari, supaya tanggalnya selalu masuk akal. Akun demo hanya bisa melihat; semua perubahan ditolak di server.

## Pengingat email

Setiap pagi sekitar pukul 07.00 WIB, Vercel Cron memanggil `/api/cron/reminders`. Email dikirim untuk tugas dan pembayaran yang jatuh tempo 7 hari lagi, besok, hari ini, atau kemarin.

- Tugas dengan penanggung jawab: hanya ke orang itu.
- Tugas tanpa penanggung jawab dan pembayaran: ke pemilik dan editor.

Tiap anggota bisa mematikannya di Pengaturan. Untuk mencoba di lokal, jalankan `make dev`, lalu `make remind`.

## Import tamu

File CSV dengan baris pertama berisi nama kolom. Hanya `Nama` yang wajib; kolom lain: `Grup`, `Pihak`, `Jumlah`, `Telepon`, `RSVP`, `Catatan`. Export dulu untuk mendapat contoh format.

## File vendor

Kontrak, invoice, dan foto bisa diupload di tiap vendor: PDF, JPG, PNG, WebP, HEIC, Word, atau Excel. Maksimal 10 MB per file, dan 100 file atau total 100 MB per pernikahan. Semua anggota bisa membuka file; hanya pemilik dan editor yang bisa menambah dan menghapus.

File disimpan di bucket S3 privat (`STORAGE_*`). Browser mengirim dan membuka file lewat link yang berlaku 5 menit. Menghapus vendor atau pernikahan ikut menghapus filenya. Di lokal, `make dev` menyimpan file di `.data/storage`.

## Undangan digital (opsional)

Tiap pernikahan bisa disambungkan ke situs [wedding-invitation](https://github.com/adityaw24/wedding-invitation) miliknya sendiri. Kedua aplikasi tetap punya domain, database, dan login masing-masing. Tanpa sambungan, planner tetap berfungsi penuh.

1. Buat kunci: `openssl rand -hex 32`.
2. Di server undangan, isi `PLANNER_API_KEY` dengan kunci itu, lalu deploy ulang.
3. Di planner, buka Pengaturan, nyalakan **Sambungkan ke undangan digital**, lalu isi alamat undangan dan kunci yang sama.

Setelah tersambung:

- RSVP dan jumlah check-in masuk setiap kali pemilik atau editor membuka halaman Tamu. Jawaban tamu di undangan menimpa RSVP yang diisi manual.
- Tamu dengan nama yang sama dan hanya ada satu di tiap aplikasi dipasangkan otomatis.
- Tamu hanya ditambah atau diubah lewat tombol **Sinkronkan undangan**, setelah kamu memilih.
- Menghapus tamu di satu aplikasi tidak menghapusnya di aplikasi lain.

Kunci disimpan terenkripsi dengan `BETTER_AUTH_SECRET`. Kalau secret itu diganti, sambungkan ulang.

## Deploy ke Vercel dan Neon

1. Buat database Neon di region Singapore.
2. Isi environment variable di Vercel: `DATABASE_URL` (URL pooled), `BETTER_AUTH_SECRET` (buat baru), `BETTER_AUTH_URL` (domain aplikasi), `CRON_SECRET` (buat baru), `STORAGE_*` (bucket privat), dan `SMTP_*`. `SMTP_*` wajib di produksi: tanpa itu akun baru tidak bisa diverifikasi, dan reset password serta pengingat tidak terkirim.
3. Simpan URL Neon direct sebagai `DATABASE_URL` di `.env.production`, lalu jalankan `make db-migrate ENV_FILE=.env.production`.
4. Hubungkan repo ke Vercel dan deploy.

## Struktur kode

- `shared/`: aturan yang dipakai browser dan server (schema Zod, hitungan budget, checklist, CSV)
- `server/db/schema.ts`: tabel database
- `server/utils/access.ts`: cek keanggotaan; setiap handler `/api/weddings/[id]` wajib memanggil `requireMember`
- `server/utils/resources.ts`: daftar tabel yang dilayani API CRUD
- `app/pages/`: halaman
