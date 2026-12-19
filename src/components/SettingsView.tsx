import { useEffect, useRef, useState } from 'react';
import {
  CheckCircle2,
  Cloud,
  CloudDownload,
  CloudUpload,
  Database,
  Download,
  Lock,
  LogIn,
  LogOut,
  RefreshCw,
  RotateCcw,
  Smartphone,
  Store,
  Trash2,
  Upload,
  UserPlus,
} from 'lucide-react';
import type { CloudConfig, WarungSettings } from '../types';
import { isCloudConfigured } from '../services/supabaseSync';
import { formatDateTime } from '../utils/format';

interface SettingsViewProps {
  settings: WarungSettings;
  cloudConfig: CloudConfig;
  cloudEmail: string | null;
  isSyncing: boolean;
  canInstallPwa: boolean;
  onSaveSettings: (settings: WarungSettings) => void;
  onSaveCloudConfig: (config: CloudConfig) => void;
  onTestCloud: (config: CloudConfig) => Promise<void>;
  onPushCloud: () => Promise<void>;
  onPullCloud: () => Promise<void>;
  onCloudSignIn: (config: CloudConfig, email: string, password: string) => Promise<void>;
  onCloudSignUp: (config: CloudConfig, email: string, password: string) => Promise<void>;
  onCloudSignOut: () => Promise<void>;
  onExportBackup: () => void;
  onImportBackup: (file: File) => void;
  onResetDemo: () => void;
  onClearAll: () => void;
  onInstallPwa: () => void;
}

export function SettingsView({
  settings,
  cloudConfig,
  cloudEmail,
  isSyncing,
  canInstallPwa,
  onSaveSettings,
  onSaveCloudConfig,
  onTestCloud,
  onPushCloud,
  onPullCloud,
  onCloudSignIn,
  onCloudSignUp,
  onCloudSignOut,
  onExportBackup,
  onImportBackup,
  onResetDemo,
  onClearAll,
  onInstallPwa,
}: SettingsViewProps) {
  const [formSettings, setFormSettings] = useState<WarungSettings>(settings);
  const [formCloud, setFormCloud] = useState<CloudConfig>(cloudConfig);
  const [authEmail, setAuthEmail] = useState('');
  const [authPassword, setAuthPassword] = useState('');
  const fileInputRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    setFormSettings(settings);
  }, [settings]);

  useEffect(() => {
    setFormCloud((prev) => ({
      ...prev,
      lastSyncedAt: cloudConfig.lastSyncedAt,
    }));
  }, [cloudConfig.lastSyncedAt]);

  const cloudReady = isCloudConfigured(formCloud);
  const isLoggedIn = Boolean(cloudEmail);

  const handleSaveProfile = (e: React.FormEvent) => {
    e.preventDefault();
    onSaveSettings({
      ...formSettings,
      shopName: formSettings.shopName.trim() || 'WarungKu',
      dailyTarget: Math.max(0, Number(formSettings.dailyTarget) || 0),
    });
  };

  const handleSaveCloud = (e: React.FormEvent) => {
    e.preventDefault();
    onSaveCloudConfig(formCloud);
  };

  return (
    <div className="mx-auto max-w-3xl space-y-4 px-3.5 pb-24 pt-3 sm:px-6 lg:pb-8">
      {/* Install PWA Banner */}
      {canInstallPwa && (
        <div className="flex items-center justify-between gap-3 rounded-2xl bg-gradient-to-r from-emerald-600 to-teal-600 p-4 text-white shadow-sm">
          <div className="flex items-center gap-3">
            <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-white/20">
              <Smartphone className="h-5 w-5" />
            </div>
            <div>
              <div className="text-sm font-extrabold">Pasang di Layar Utama HP</div>
              <div className="text-xs text-emerald-100">Buka lebih cepat seperti aplikasi asli</div>
            </div>
          </div>
          <button
            onClick={onInstallPwa}
            className="shrink-0 rounded-xl bg-white px-3.5 py-2 text-xs font-extrabold text-emerald-700 shadow-sm"
          >
            Install
          </button>
        </div>
      )}

      {/* Profil Warung */}
      <form
        onSubmit={handleSaveProfile}
        className="rounded-2xl border border-slate-200/80 bg-white p-4 shadow-xs sm:p-5"
      >
        <div className="mb-3 flex items-center gap-2">
          <Store className="h-4.5 w-4.5 text-emerald-600" />
          <h3 className="text-sm font-extrabold text-slate-900">Profil Warung & Struk</h3>
        </div>
        <div className="space-y-3">
          <div>
            <label className="mb-1 block text-xs font-semibold text-slate-700">Nama Warung</label>
            <input
              type="text"
              value={formSettings.shopName}
              onChange={(e) => setFormSettings({ ...formSettings, shopName: e.target.value })}
              className="w-full rounded-xl border border-slate-200 px-3 py-2.5 text-sm outline-none focus:border-emerald-500"
            />
          </div>
          <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
            <div>
              <label className="mb-1 block text-xs font-semibold text-slate-700">Nomor HP / WA</label>
              <input
                type="tel"
                value={formSettings.phone}
                onChange={(e) => setFormSettings({ ...formSettings, phone: e.target.value })}
                className="w-full rounded-xl border border-slate-200 px-3 py-2.5 text-sm outline-none focus:border-emerald-500"
              />
            </div>
            <div>
              <label className="mb-1 block text-xs font-semibold text-slate-700">Target Omzet Harian (Rp)</label>
              <input
                type="number"
                min={0}
                inputMode="numeric"
                value={formSettings.dailyTarget}
                onChange={(e) =>
                  setFormSettings({ ...formSettings, dailyTarget: Number(e.target.value) || 0 })
                }
                className="w-full rounded-xl border border-slate-200 px-3 py-2.5 text-sm outline-none focus:border-emerald-500"
              />
            </div>
          </div>
          <div>
            <label className="mb-1 block text-xs font-semibold text-slate-700">Alamat Warung</label>
            <input
              type="text"
              value={formSettings.address}
              onChange={(e) => setFormSettings({ ...formSettings, address: e.target.value })}
              className="w-full rounded-xl border border-slate-200 px-3 py-2.5 text-sm outline-none focus:border-emerald-500"
            />
          </div>
          <div>
            <label className="mb-1 block text-xs font-semibold text-slate-700">Pesan Bawah Struk</label>
            <input
              type="text"
              value={formSettings.receiptFooter}
              onChange={(e) => setFormSettings({ ...formSettings, receiptFooter: e.target.value })}
              className="w-full rounded-xl border border-slate-200 px-3 py-2.5 text-sm outline-none focus:border-emerald-500"
            />
          </div>
          <button
            type="submit"
            className="rounded-xl bg-emerald-600 px-4 py-2.5 text-xs font-extrabold text-white hover:bg-emerald-700"
          >
            Simpan Profil Warung
          </button>
        </div>
      </form>

      {/* Sinkronisasi Cloud Gratis (Supabase) */}
      <form
        onSubmit={handleSaveCloud}
        className="rounded-2xl border border-slate-200/80 bg-white p-4 shadow-xs sm:p-5"
      >
        <div className="mb-2 flex items-center justify-between">
          <div className="flex items-center gap-2">
            <Cloud className="h-4.5 w-4.5 text-sky-600" />
            <h3 className="text-sm font-extrabold text-slate-900">Cloud Multi-HP Gratis (Supabase)</h3>
          </div>
          <span
            className={`rounded-full px-2 py-0.5 text-[10px] font-bold ${
              isLoggedIn
                ? 'bg-emerald-100 text-emerald-700'
                : cloudReady
                  ? 'bg-amber-100 text-amber-800'
                  : 'bg-slate-100 text-slate-600'
            }`}
          >
            {isLoggedIn ? 'Aman & Login' : cloudReady ? 'Perlu Login' : 'Mode Offline'}
          </span>
        </div>
        <p className="mb-3 text-xs leading-relaxed text-slate-500">
          Tanpa diisi pun aplikasi tetap jalan 100% di HP ini. Untuk multi-HP yang <strong>aman</strong>,
          buat project gratis di <strong>supabase.com</strong>, jalankan file{' '}
          <code className="rounded bg-slate-100 px-1 py-0.5 text-[11px]">supabase/schema.sql</code>,
          lalu tempel URL &amp; Anon Key, kemudian <strong>login akun warung</strong> di bawah.
        </p>

        <div className="space-y-3">
          <div>
            <label className="mb-1 block text-xs font-semibold text-slate-700">Supabase Project URL</label>
            <input
              type="url"
              value={formCloud.supabaseUrl}
              onChange={(e) => setFormCloud({ ...formCloud, supabaseUrl: e.target.value })}
              placeholder="https://xxxxxxxxxxxx.supabase.co"
              className="w-full rounded-xl border border-slate-200 px-3 py-2.5 text-xs font-mono outline-none focus:border-sky-500"
            />
          </div>
          <div>
            <label className="mb-1 block text-xs font-semibold text-slate-700">Supabase Anon Public Key</label>
            <textarea
              rows={2}
              value={formCloud.supabaseAnonKey}
              onChange={(e) => setFormCloud({ ...formCloud, supabaseAnonKey: e.target.value })}
              placeholder="eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9..."
              className="w-full rounded-xl border border-slate-200 px-3 py-2 text-xs font-mono outline-none focus:border-sky-500"
            />
          </div>

          <label className="flex items-center gap-2 text-xs font-semibold text-slate-700">
            <input
              type="checkbox"
              checked={formCloud.autoSync}
              onChange={(e) => setFormCloud({ ...formCloud, autoSync: e.target.checked })}
              className="h-4 w-4 rounded accent-emerald-600"
            />
            Aktifkan auto-sync setiap kali ada perubahan data
          </label>

          {cloudConfig.lastSyncedAt && (
            <div className="flex items-center gap-1.5 text-[11px] font-medium text-emerald-700">
              <CheckCircle2 className="h-3.5 w-3.5" />
              Sinkron terakhir: {formatDateTime(cloudConfig.lastSyncedAt)}
            </div>
          )}

          <div className="flex flex-wrap gap-2">
            <button
              type="submit"
              className="rounded-xl bg-sky-600 px-4 py-2 text-xs font-extrabold text-white hover:bg-sky-700"
            >
              Simpan Pengaturan Cloud
            </button>
            <button
              type="button"
              disabled={!cloudReady || isSyncing}
              onClick={() => onTestCloud(formCloud)}
              className="inline-flex items-center gap-1.5 rounded-xl border border-slate-200 bg-white px-3.5 py-2 text-xs font-bold text-slate-700 hover:bg-slate-50 disabled:opacity-50"
            >
              <RefreshCw className={`h-3.5 w-3.5 ${isSyncing ? 'animate-spin' : ''}`} />
              Tes Koneksi
            </button>
            <button
              type="button"
              disabled={!isCloudConfigured(cloudConfig) || !isLoggedIn || isSyncing}
              onClick={onPushCloud}
              className="inline-flex items-center gap-1.5 rounded-xl bg-emerald-50 px-3.5 py-2 text-xs font-bold text-emerald-700 hover:bg-emerald-100 disabled:opacity-50"
            >
              <CloudUpload className="h-3.5 w-3.5" />
              Kirim ke Cloud
            </button>
            <button
              type="button"
              disabled={!isCloudConfigured(cloudConfig) || !isLoggedIn || isSyncing}
              onClick={onPullCloud}
              className="inline-flex items-center gap-1.5 rounded-xl bg-amber-50 px-3.5 py-2 text-xs font-bold text-amber-800 hover:bg-amber-100 disabled:opacity-50"
            >
              <CloudDownload className="h-3.5 w-3.5" />
              Tarik dari Cloud
            </button>
          </div>
        </div>

        {/* Login Akun Warung (Opsi Aman) */}
        <div className="mt-4 rounded-2xl border border-slate-200 bg-slate-50/80 p-3.5">
          <div className="mb-2 flex items-center justify-between gap-2">
            <div className="flex items-center gap-2">
              <Lock className="h-4 w-4 text-slate-700" />
              <div className="text-xs font-extrabold text-slate-900">Login Akun Warung (Wajib untuk sinkron aman)</div>
            </div>
            {isLoggedIn && (
              <span className="rounded-full bg-emerald-100 px-2 py-0.5 text-[10px] font-bold text-emerald-700">
                Sudah Login
              </span>
            )}
          </div>

          {isLoggedIn ? (
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div className="text-xs text-slate-700">
                Login sebagai <span className="font-bold text-slate-900">{cloudEmail}</span>
              </div>
              <button
                type="button"
                disabled={!cloudReady || isSyncing}
                onClick={onCloudSignOut}
                className="inline-flex items-center gap-1.5 rounded-xl border border-slate-200 bg-white px-3 py-2 text-xs font-bold text-slate-700 hover:bg-slate-50 disabled:opacity-50"
              >
                <LogOut className="h-3.5 w-3.5" />
                Logout
              </button>
            </div>
          ) : (
            <div className="space-y-2.5">
              <p className="text-[11px] leading-relaxed text-slate-600">
                Gunakan <strong>1 akun yang sama</strong> di semua HP warung ini. Buat akun sekali (di HP pertama),
                lalu HP lain cukup login dengan email & password yang sama.
              </p>
              <div className="grid grid-cols-1 gap-2 sm:grid-cols-2">
                <input
                  type="email"
                  value={authEmail}
                  onChange={(e) => setAuthEmail(e.target.value)}
                  placeholder="Email akun warung"
                  className="w-full rounded-xl border border-slate-200 bg-white px-3 py-2.5 text-xs outline-none focus:border-sky-500"
                  autoComplete="email"
                />
                <input
                  type="password"
                  value={authPassword}
                  onChange={(e) => setAuthPassword(e.target.value)}
                  placeholder="Password (min. 6 karakter)"
                  className="w-full rounded-xl border border-slate-200 bg-white px-3 py-2.5 text-xs outline-none focus:border-sky-500"
                  autoComplete="current-password"
                />
              </div>
              <div className="flex flex-wrap gap-2">
                <button
                  type="button"
                  disabled={!cloudReady || isSyncing || !authEmail.trim() || !authPassword}
                  onClick={() => onCloudSignIn(formCloud, authEmail, authPassword)}
                  className="inline-flex items-center gap-1.5 rounded-xl bg-slate-900 px-3.5 py-2 text-xs font-bold text-white hover:bg-slate-800 disabled:opacity-50"
                >
                  <LogIn className="h-3.5 w-3.5" />
                  Masuk (Login)
                </button>
                <button
                  type="button"
                  disabled={!cloudReady || isSyncing || !authEmail.trim() || !authPassword}
                  onClick={() => onCloudSignUp(formCloud, authEmail, authPassword)}
                  className="inline-flex items-center gap-1.5 rounded-xl border border-slate-200 bg-white px-3.5 py-2 text-xs font-bold text-slate-700 hover:bg-slate-50 disabled:opacity-50"
                >
                  <UserPlus className="h-3.5 w-3.5" />
                  Buat Akun Warung (Sekali)
                </button>
              </div>
              <p className="text-[10px] leading-relaxed text-slate-500">
                Tips keamanan: setelah akun warung dibuat, matikan pendaftaran user baru di Supabase (Authentication → Settings)
                agar tidak ada orang lain yang bisa daftar.
              </p>
            </div>
          )}
        </div>
      </form>
      {/* Backup & Restore */}
      <div className="rounded-2xl border border-slate-200/80 bg-white p-4 shadow-xs sm:p-5">
        <div className="mb-2 flex items-center gap-2">
          <Database className="h-4.5 w-4.5 text-slate-700" />
          <h3 className="text-sm font-extrabold text-slate-900">Backup & Kelola Data Lokal</h3>
        </div>
        <p className="mb-3 text-xs text-slate-500">
          Simpan cadangan semua produk, transaksi, dan catatan kasbon ke file JSON agar aman saat ganti HP.
        </p>
        <div className="flex flex-wrap gap-2">
          <button
            onClick={onExportBackup}
            className="inline-flex items-center gap-1.5 rounded-xl bg-slate-900 px-3.5 py-2 text-xs font-bold text-white hover:bg-slate-800"
          >
            <Download className="h-3.5 w-3.5" />
            Unduh Backup JSON
          </button>
          <button
            onClick={() => fileInputRef.current?.click()}
            className="inline-flex items-center gap-1.5 rounded-xl border border-slate-200 bg-white px-3.5 py-2 text-xs font-bold text-slate-700 hover:bg-slate-50"
          >
            <Upload className="h-3.5 w-3.5" />
            Pulihkan dari Backup
          </button>
          <input
            ref={fileInputRef}
            type="file"
            accept="application/json,.json"
            className="hidden"
            onChange={(e) => {
              const file = e.target.files?.[0];
              if (file) onImportBackup(file);
              e.target.value = '';
            }}
          />
          <button
            onClick={() => {
              if (confirm('Muat ulang data contoh sembako? Data saat ini akan diganti.')) {
                onResetDemo();
              }
            }}
            className="inline-flex items-center gap-1.5 rounded-xl bg-amber-50 px-3.5 py-2 text-xs font-bold text-amber-800 hover:bg-amber-100"
          >
            <RotateCcw className="h-3.5 w-3.5" />
            Reset Data Contoh
          </button>
          <button
            onClick={() => {
              if (
                confirm(
                  'Yakin kosongkan SEMUA produk, transaksi, dan kasbon? Disarankan unduh backup dulu.'
                )
              ) {
                onClearAll();
              }
            }}
            className="inline-flex items-center gap-1.5 rounded-xl bg-rose-50 px-3.5 py-2 text-xs font-bold text-rose-700 hover:bg-rose-100"
          >
            <Trash2 className="h-3.5 w-3.5" />
            Kosongkan Semua
          </button>
        </div>
      </div>

      {/* Ringkasan Hosting & APK Gratis */}
      <div className="rounded-2xl border border-emerald-200 bg-emerald-50/70 p-4 sm:p-5">
        <h3 className="text-sm font-extrabold text-emerald-900">Info Hosting & Build APK 100% Gratis</h3>
        <ul className="mt-2 space-y-1.5 text-xs leading-relaxed text-emerald-900/80">
          <li>
            <strong>1. Hosting Gratis:</strong> Push folder ini ke GitHub lalu aktifkan{' '}
            <strong>GitHub Pages</strong> (workflow sudah siap), atau deploy 1 klik ke{' '}
            <strong>Vercel / Cloudflare Pages</strong>.
          </li>
          <li>
            <strong>2. Bikin APK Gratis:</strong> Buka <strong>pwabuilder.com</strong> lalu masukkan URL
            hosting kamu untuk download APK, <em>atau</em> jalankan workflow{' '}
            <strong>Build Android APK</strong> di tab GitHub Actions (otomatis &amp; tanpa Android Studio).
          </li>
          <li>
            <strong>3. Database Online Gratis (Aman):</strong> Daftar <strong>Supabase Free Tier</strong>,
            jalankan <code className="rounded bg-white/70 px-1">supabase/schema.sql</code>, lalu buat/login
            1 akun warung yang sama di setiap HP.
          </li>
        </ul>
      </div>
    </div>
  );
}
