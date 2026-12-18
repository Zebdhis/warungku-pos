# WarungKu — Aplikasi Kasir, Stok, Kasbon & Laporan Warung

Aplikasi POS (Point of Sale) khusus **warung kelontong / sembako** yang dirancang mobile-first, ringan, mendukung **mode offline & online multi-HP**, serta **100% gratis** sampai hosting dan build APK Android.

## Fitur Utama
- **Kasir (POS):** Pencarian cepat, filter kategori sembako, hitung kembalian otomatis, tombol uang pas/nominal cepat, diskon, metode bayar **Tunai / QRIS / Transfer / Kasbon**, serta **struk digital** (kirim WhatsApp, salin teks, atau cetak thermal 58mm).
- **Produk & Stok:** Tambah/edit/hapus barang, hitung margin untung otomatis, peringatan stok menipis/habis, tombol cepat **+ Restok**.
- **Buku Kasbon:** Daftar pelanggan ngutang, catat cicilan/pelunasan, tambah utang manual, riwayat mutasi per pelanggan, dan tombol **Tagih via WhatsApp**.
- **Laporan & Riwayat:** Filter periode (Hari Ini, 7 Hari, 30 Hari, Semua), omzet & laba kotor, progress target harian, grafik 7 hari, produk terlaris, riwayat transaksi (bisa batalkan & kembalikan stok otomatis), dan **Export CSV**.
- **Cloud Multi-HP & Backup:** Mode offline otomatis + integrasi **Supabase Free Tier** (opsional) + Backup/Restore JSON.
- **PWA & APK Android:** Siap di-install ke layar utama HP dan dibuild jadi file `.apk` gratis.

## Menjalankan di Komputer
```bash
pnpm install
pnpm run dev
```

## Build Produksi
```bash
pnpm run build
```

## Hosting Gratis & Bikin APK Gratis
Lihat panduan lengkap langkah demi langkah di [PANDUAN_HOSTING_DAN_APK.md](./PANDUAN_HOSTING_DAN_APK.md).
