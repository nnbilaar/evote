# AJAK MAIN — Fitur Voting Kampus

Aplikasi e-voting di mana **kode ballot di-generate dari pembelian produk atau pembelian ballot**.

## Alur

```
Pilih event → beli ballot / produk → bayar → ballot terbit (kode unik) → pakai kode → pilih kandidat
```

- **Beli ballot**: paket suara (mis. 1, 5, 20 ballot).
- **Beli produk** (paket data, voucher, merchandise): setiap unit sudah termasuk N ballot gratis.
- Ballot **baru terbit setelah pesanan lunas**. Satu kode = satu suara, tidak bisa dipakai dua kali.
- Halaman **Riwayat pesanan** menyimpan otomatis kode transaksi yang pernah dibuka di browser yang sama; untuk perangkat lain, buka transaksi dengan kode `INV-...` dan simpan kode tersebut. Setiap transaksi punya kode pesanan sendiri.
- Di halaman pesanan, kode ballot dapat disalin satu per satu; setiap kode berlaku untuk satu suara.
- Hasil suara tampil langsung di halaman event.

Satu tabel `products` melayani dua kasus itu lewat kolom `ballots_per_unit`.
Jumlah ballot per pesanan = `quantity × ballots_per_unit`.

## Teknologi

| Bagian | Pilihan |
| --- | --- |
| Framework | Next.js (App Router, Server Actions) + TypeScript |
| Database | libSQL/SQLite: file lokal saat dev, **Turso** (gratis) saat produksi |
| Validasi | Zod |
| Hosting | **Vercel** (gratis) |

## Struktur

```
src/
  app/
    page.tsx                       daftar event
    events/[slug]/                 detail event, hasil, produk; checkout/
    orders/ , orders/[code]/       cek pesanan, bayar, kode ballot
    vote/ , vote/sukses/           pakai kode dan pilih kandidat
    admin/                         login, ringkasan, kelola event
    actions.ts                     server actions publik
  lib/
    db.ts        koneksi + skema (dibuat otomatis)
    orders.ts    buat pesanan, bayar → generate ballot (transaksi)
    voting.ts    cast vote (transaksi, anti dobel)
    codes.ts     generator kode (crypto.randomInt)
    auth.ts      sesi admin (cookie bertanda tangan HMAC)
scripts/
  seed.ts        data contoh
  smoke-test.ts  uji alur inti tanpa UI
```

## Jalankan lokal

```bash
npm install
cp .env.example .env.local     # lalu isi ADMIN_PASSWORD dan SESSION_SECRET
npm run seed                   # data contoh
npm run dev                    # http://localhost:3000
```

Uji alur inti (beli → bayar → ballot → vote → tolak kode ganda):

```bash
DATABASE_URL=file:test.db npm run seed
DATABASE_URL=file:test.db npm run test:flow
rm test.db*
```

## Deploy gratis (Vercel + Turso)

Vercel tidak punya disk permanen, jadi database produksi memakai Turso.

**1. Database (Turso)**

```bash
curl -sSfL https://get.tur.so/install.sh | bash
turso auth signup
turso db create evote
turso db show evote --url          # → DATABASE_URL  (libsql://...)
turso db tokens create evote       # → DATABASE_AUTH_TOKEN
```

**2. Isi data contoh ke Turso** (sekali saja)

```bash
DATABASE_URL="libsql://..." DATABASE_AUTH_TOKEN="..." npm run seed
```

**3. Deploy**

1. Push folder ini ke repo GitHub.
2. Di vercel.com: *Add New → Project*, pilih repo tersebut.
3. Isi *Environment Variables*: `DATABASE_URL`, `DATABASE_AUTH_TOKEN`, `ADMIN_PASSWORD`, `SESSION_SECRET` (string acak panjang, mis. `openssl rand -hex 32`).
4. Deploy. Alamat `https://<nama>.vercel.app` itulah yang dikumpulkan.

## Panel admin

`/admin` (login dengan `ADMIN_PASSWORD`): ringkasan pendapatan, ballot, dan suara; buat event; tambah kandidat dan produk; ubah status event (draft / dibuka / ditutup).

## Keputusan teknis

- **Anti suara ganda**: pengecekan dan penandaan ballot dalam satu transaksi, dengan `UPDATE ... WHERE used_at IS NULL`. Teruji: 3 permintaan bersamaan dengan 1 kode hanya meloloskan 1 suara.
- **Pembayaran idempoten**: hanya pesanan `pending` yang diproses, jadi notifikasi bayar ganda tidak menggandakan ballot.
- **Kode ballot**: 12 karakter acak kriptografis dari alfabet tanpa karakter ambigu (0/O, 1/I/L), sekitar 59 bit entropi.
- **Admin**: cookie `httpOnly` bertanda tangan HMAC, kedaluwarsa 8 jam; setiap halaman dan action admin memeriksa sesi.

## Catatan: pembayaran masih simulasi

Tombol "Bayar" di halaman pesanan menandai pesanan lunas tanpa uang sungguhan, agar alur bisa didemokan tanpa akun payment gateway. Untuk produksi, ganti dengan gateway (Midtrans/Xendit): buat transaksi saat pesanan dibuat, lalu panggil `markOrderPaid(orderCode)` dari endpoint webhook **setelah memverifikasi signature** notifikasi. Fungsi itu sudah idempoten.
