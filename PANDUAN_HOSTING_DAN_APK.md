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

1. Buka repository kamu di GitHub → menu **Settings** → **Pages**.
2. Pada bagian **Build and deployment → Source**, pilih **GitHub Actions**.
3. Setiap kali kamu push ke branch `main`, workflow `.github/workflows/deploy-pages.yml` otomatis membangun aplikasi.
4. Selesai! Link aplikasimu akan aktif di:
   `https://USERNAME_KAMU.github.io/warungku-pos/`

> **Alternatif Vercel (juga gratis):** Buka [vercel.com](https://vercel.com), login dengan GitHub, klik **Add New Project**, pilih repo `warungku-pos`, lalu klik **Deploy**.

---

## Langkah 3: Bikin File `.apk` Android (Gratis, Pilih Salah Satu)

### Cara A — Paling Cepat & Mudah: PWABuilder
1. Pastikan link hosting kamu (dari Langkah 2) sudah aktif dan bisa dibuka.
2. Buka [pwabuilder.com](https://www.pwabuilder.com).
3. Masukkan link hosting kamu → klik **Start**.
4. Klik **Package For Stores** → pilih **Android** → **Generate Package** → Download file `.zip`.
5. Ekstrak `.zip`, lalu kirim file `.apk` ke HP Android dan install!

### Cara B — APK Standalone via GitHub Actions (Tanpa Hosting Pun Bisa)
File workflow `.github/workflows/build-apk.yml` sudah tersedia dan otomatis build APK menggunakan **Capacitor** di server gratis GitHub.
1. Buka repository kamu di GitHub → tab **Actions**.
2. Klik workflow **"Build Android APK (Gratis via GitHub Actions)"**.
3. Klik tombol **Run workflow** → **Run workflow**.
4. Tunggu sekitar 4–6 menit sampai tanda centang hijau muncul.
5. Klik run tersebut → bagian **Artifacts** → unduh **`WarungKu-Android-APK`**.
6. Ekstrak `.zip` → pindahkan `app-debug.apk` ke HP Android → install (aktifkan *Install dari sumber tidak dikenal* jika diminta).

---

## Langkah 4 (Opsional): Aktifkan Database Online Multi-HP Gratis (Supabase)

Tanpa langkah ini pun aplikasi **sudah bisa langsung dipakai offline** di HP (data tersimpan aman di HP + ada fitur Backup/Restore JSON).

Jika ingin data kasir, stok, dan kasbon **sinkron di beberapa HP sekaligus**:
1. Daftar gratis di [supabase.com](https://supabase.com) → **New Project**.
2. Masuk ke menu **SQL Editor** → **New query**.
3. Salin seluruh isi file `supabase/schema.sql`, paste ke editor, lalu klik **Run**.
4. Buka **Settings → API**, lalu salin:
   - **Project URL**
   - **anon public key**
5. Buka aplikasi **WarungKu** di HP → tab **Setelan** → bagian **Cloud Multi-HP Gratis (Supabase)**.
6. Tempel URL & Anon Key → klik **Simpan Pengaturan Cloud** → **Tes Koneksi** → **Kirim ke Cloud**.
7. Di HP kedua, cukup isi URL & Anon Key yang sama → klik **Tarik dari Cloud**!

> **Tips:** Jika ingin URL & Anon Key langsung tertanam otomatis saat build di GitHub Actions / Vercel, tambahkan **Repository Secrets** bernama `VITE_SUPABASE_URL` dan `VITE_SUPABASE_ANON_KEY`.

---

## Catatan Keamanan
File `supabase/schema.sql` saat ini menggunakan policy akses terbuka agar mudah langsung dipakai untuk **1 warung pribadi**. Jika nanti aplikasi ini ingin digunakan oleh banyak pemilik warung berbeda atau dibagikan ke publik, sebaiknya tambahkan **Supabase Auth (login email/PIN)** dan filter data berdasarkan `user_id`.
