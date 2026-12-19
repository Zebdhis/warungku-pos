# Panduan Hosting Gratis & Bikin APK Android (100% Gratis)

Aplikasi **WarungKu** ini sudah dirancang agar bisa berjalan **100% gratis selamanya** tanpa sewa server, tanpa bayar Google Play Store, dan tanpa perlu install Android Studio di laptop!

---

## Ringkasan Biaya
- **Hosting Web/PWA:** **Rp0** (GitHub Pages / Vercel / Cloudflare Pages Free Tier)
- **Database Cloud Multi-HP (opsional):** **Rp0** (Supabase Free Tier)
- **Build APK Android:** **Rp0** (GitHub Actions Free Tier atau PWABuilder)

---

## Langkah 1: Upload Proyek ke GitHub (Gratis)

1. Buat akun gratis di [github.com](https://github.com) jika belum punya.
2. Buat repository baru (misal: `warungku-pos`).
3. Upload / push semua file di folder `d:\Warung` ini ke branch `main`:
   ```bash
   git init
   git add .
   git commit -m "Aplikasi WarungKu pertama"
   git branch -M main
   git remote add origin https://github.com/USERNAME_KAMU/warungku-pos.git
   git push -u origin main
   ```

---

## Langkah 2: Hosting Gratis di GitHub Pages (Otomatis)

1. Buka repository kamu di GitHub â†’ menu **Settings** â†’ **Pages**.
2. Pada bagian **Build and deployment â†’ Source**, pilih **GitHub Actions**.
3. Setiap kali kamu push ke branch `main`, workflow `.github/workflows/deploy-pages.yml` otomatis membangun aplikasi.
4. Selesai! Link aplikasimu akan aktif di:
   `https://USERNAME_KAMU.github.io/warungku-pos/`

> **Alternatif Vercel (juga gratis):** Buka [vercel.com](https://vercel.com), login dengan GitHub, klik **Add New Project**, pilih repo `warungku-pos`, lalu klik **Deploy**.

---

## Langkah 3: Bikin File `.apk` Android (Gratis, Pilih Salah Satu)

### Cara A â€” Paling Cepat & Mudah: PWABuilder
1. Pastikan link hosting kamu (dari Langkah 2) sudah aktif dan bisa dibuka.
2. Buka [pwabuilder.com](https://www.pwabuilder.com).
3. Masukkan link hosting kamu â†’ klik **Start**.
4. Klik **Package For Stores** â†’ pilih **Android** â†’ **Generate Package** â†’ Download file `.zip`.
5. Ekstrak `.zip`, lalu kirim file `.apk` ke HP Android dan install!

### Cara B â€” APK Standalone via GitHub Actions (Tanpa Hosting Pun Bisa)
File workflow `.github/workflows/build-apk.yml` sudah tersedia dan otomatis build APK menggunakan **Capacitor** di server gratis GitHub.
1. Buka repository kamu di GitHub â†’ tab **Actions**.
2. Klik workflow **"Build Android APK (Gratis via GitHub Actions)"**.
3. Klik tombol **Run workflow** â†’ **Run workflow**.
4. Tunggu sekitar 4â€“6 menit sampai tanda centang hijau muncul.
5. Klik run tersebut â†’ bagian **Artifacts** â†’ unduh **`WarungKu-Android-APK`**.
6. Ekstrak `.zip` â†’ pindahkan `app-debug.apk` ke HP Android â†’ install (aktifkan *Install dari sumber tidak dikenal* jika diminta).

---

## Langkah 4 (Opsional): Aktifkan Database Online Multi-HP Gratis + Aman (Supabase + Login)

Tanpa langkah ini pun aplikasi **sudah bisa langsung dipakai offline** di HP (data tersimpan aman di HP + ada fitur Backup/Restore JSON).

Jika ingin data kasir, stok, dan kasbon **sinkron di beberapa HP sekaligus** (aman dengan login akun warung):

1. Daftar gratis di [supabase.com](https://supabase.com) -> **New Project**.
2. Jalankan schema database:
   - Masuk ke menu **SQL Editor** -> **New query**
   - Salin seluruh isi file supabase/schema.sql, paste, lalu klik **Run**
3. Aktifkan login Email:
   - Buka **Authentication -> Providers -> Email** (pastikan aktif)
4. Ambil kredensial project:
   - Buka **Settings -> API** (kadang tampil sebagai Data API)
   - Salin **Project URL** dan **anon public key** (bukan service_role)
5. Di **HP pertama** (HP utama):
   - Buka WarungKu -> **Setelan** -> **Cloud Multi-HP Gratis (Supabase)**
   - Tempel URL & Anon Key -> **Simpan Pengaturan Cloud** -> **Tes Koneksi**
   - Isi Email + Password akun warung -> klik **Buat Akun Warung (Sekali)**
   - Lalu **Masuk (Login)** (jika diminta konfirmasi email, konfirmasi dulu)
   - Klik **Kirim ke Cloud** untuk upload data awal
6. Di **HP kedua / HP lain**:
   - Buka WarungKu (web/PWA/APK yang sama)
   - Isi URL & Anon Key yang **sama**
   - Login pakai **email & password akun warung yang sama**
   - Klik **Tarik dari Cloud**
7. Aktifkan **Auto-sync** di setiap HP.

### Cara menemukan Supabase URL & Anon Key (kalau bingung)
- Buka project Supabase kamu
- Klik ikon **Settings (roda gigi)** di sidebar kiri
- Masuk ke **API**
- Copy:
  - **Project URL** (contoh: https://xxxx.supabase.co) -> paste ke kolom URL di app
  - **anon public key** (string panjang, biasanya diawali eyJ...) -> paste ke kolom Anon Key di app
- Jangan pakai service_role key.

> **Tips:** Jika ingin URL & Anon Key langsung tertanam otomatis saat build di GitHub Actions / Vercel, tambahkan **Repository Secrets** bernama VITE_SUPABASE_URL dan VITE_SUPABASE_ANON_KEY. (Login akun warung tetap dilakukan di dalam aplikasi.)

---

## Catatan Keamanan (Penting)
- Schema supabase/schema.sql sekarang memakai mode **aman (Opsi 1)**: data hanya bisa diakses setelah **login** (bukan publik anonim).
- Gunakan **1 akun warung** yang sama untuk semua HP warung.
- Setelah akun warung dibuat, disarankan matikan pendaftaran user baru di Supabase (**Authentication -> Settings**) agar orang lain tidak bisa daftar.
- Jangan pernah memasukkan service_role key ke aplikasi.
- Tetap lakukan **Backup JSON** berkala dari menu Setelan.
