import { createSeedData, DEFAULT_SETTINGS } from '../data/seed';
import type { AppData, CloudConfig } from '../types';

const DATA_KEY = 'warungku_data_v1';
const CLOUD_KEY = 'warungku_cloud_v1';

export function loadAppData(): AppData {
  try {
    const raw = localStorage.getItem(DATA_KEY);
    if (!raw) {
      const seed = createSeedData();
      saveAppData(seed);
      return seed;
    }
    const parsed = JSON.parse(raw) as Partial<AppData>;
    return {
      products: Array.isArray(parsed.products) ? parsed.products : [],
      transactions: Array.isArray(parsed.transactions) ? parsed.transactions : [],
      customers: Array.isArray(parsed.customers) ? parsed.customers : [],
      kasbonLogs: Array.isArray(parsed.kasbonLogs) ? parsed.kasbonLogs : [],
      settings: {
        ...DEFAULT_SETTINGS,
        ...(parsed.settings || {}),
      },
    };
  } catch {
    return createSeedData();
  }
}

export function saveAppData(data: AppData): void {
  try {
    localStorage.setItem(DATA_KEY, JSON.stringify(data));
  } catch (err) {
    console.error('Gagal menyimpan data lokal:', err);
  }
}

export function loadCloudConfig(): CloudConfig {
  const envUrl = (import.meta.env.VITE_SUPABASE_URL as string | undefined) || '';
  const envKey = (import.meta.env.VITE_SUPABASE_ANON_KEY as string | undefined) || '';
  try {
    const raw = localStorage.getItem(CLOUD_KEY);
    if (!raw) {
      return {
        supabaseUrl: envUrl,
        supabaseAnonKey: envKey,
        autoSync: Boolean(envUrl && envKey),
      };
    }
    const parsed = JSON.parse(raw) as Partial<CloudConfig>;
    return {
      supabaseUrl: parsed.supabaseUrl ?? envUrl,
      supabaseAnonKey: parsed.supabaseAnonKey ?? envKey,
      autoSync: parsed.autoSync ?? false,
      lastSyncedAt: parsed.lastSyncedAt,
    };
  } catch {
    return {
      supabaseUrl: envUrl,
      supabaseAnonKey: envKey,
      autoSync: false,
    };
  }
}

export function saveCloudConfig(config: CloudConfig): void {
  try {
    localStorage.setItem(CLOUD_KEY, JSON.stringify(config));
  } catch (err) {
    console.error('Gagal menyimpan konfigurasi cloud:', err);
  }
}

export function validateBackupJson(raw: string): AppData {
  const parsed = JSON.parse(raw) as Partial<AppData>;
  if (!parsed || typeof parsed !== 'object' || !Array.isArray(parsed.products)) {
    throw new Error('Format file backup tidak valid. Pastikan file berasal dari Backup WarungKu.');
  }
  return {
    products: parsed.products,
    transactions: Array.isArray(parsed.transactions) ? parsed.transactions : [],
    customers: Array.isArray(parsed.customers) ? parsed.customers : [],
    kasbonLogs: Array.isArray(parsed.kasbonLogs) ? parsed.kasbonLogs : [],
    settings: {
      ...DEFAULT_SETTINGS,
      ...(parsed.settings || {}),
    },
  };
}
