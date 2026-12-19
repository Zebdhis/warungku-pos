import { createClient, type SupabaseClient } from '@supabase/supabase-js';
import type {
  AppData,
  CloudConfig,
  KasbonCustomer,
  KasbonLog,
  Product,
  Transaction,
  WarungSettings,
} from '../types';

function createSupabase(config: CloudConfig): SupabaseClient {
  const url = config.supabaseUrl.trim().replace(/\/+$/, '');
  const key = config.supabaseAnonKey.trim();
  if (!url || !key) {
    throw new Error('Supabase URL dan Anon Key wajib diisi.');
  }
  // Opsi 1 (aman, 1 warung multi-HP): session login disimpan lokal agar
  // setiap HP tetap login ke akun warung yang sama.
  return createClient(url, key, {
    auth: {
      persistSession: true,
      autoRefreshToken: true,
      detectSessionInUrl: false,
      storage: localStorage,
    },
  });
}

export function isCloudConfigured(config: CloudConfig): boolean {
  return Boolean(config.supabaseUrl.trim() && config.supabaseAnonKey.trim());
}

function normalizeAuthError(error: { message: string }): Error {
  const msg = error.message || 'Terjadi kesalahan autentikasi.';
  const lower = msg.toLowerCase();
  if (lower.includes('invalid login credentials')) {
    return new Error('Email atau password salah.');
  }
  if (lower.includes('email not confirmed')) {
    return new Error('Email belum dikonfirmasi. Cek inbox email akun warung, lalu konfirmasi dulu.');
  }
  if (lower.includes('user already registered')) {
    return new Error('Email ini sudah terdaftar. Silakan gunakan menu Masuk.');
  }
  if (lower.includes('password should be at least')) {
    return new Error('Password terlalu pendek. Gunakan minimal 6 karakter.');
  }
  return new Error(msg);
}

export async function testSupabaseConnection(config: CloudConfig): Promise<string> {
  const client = createSupabase(config);
  const { data: sessionData, error: sessionError } = await client.auth.getSession();
  if (sessionError) throw normalizeAuthError(sessionError);

  const { error } = await client.from('warung_settings').select('id').limit(1);
  if (error) {
    const msg = error.message || '';
    const lower = msg.toLowerCase();
    if (lower.includes('does not exist') || lower.includes('schema cache')) {
      throw new Error(
        'Terhubung ke Supabase, tetapi tabel belum dibuat. Jalankan file supabase/schema.sql di SQL Editor Supabase terlebih dahulu.'
      );
    }
    if (
      lower.includes('row-level security') ||
      lower.includes('permission denied') ||
      lower.includes('jwt') ||
      lower.includes('not authorized') ||
      (lower.includes('permission') && !sessionData.session)
    ) {
      if (!sessionData.session) {
        throw new Error(
          'Koneksi ke Supabase berhasil, tetapi Anda belum login. Masuk (login) dulu agar data bisa disinkronkan dengan aman.'
        );
      }
      throw new Error(
        `Akses ditolak oleh aturan keamanan database: ${msg}. Pastikan schema.sql versi terbaru sudah dijalankan.`
      );
    }
    throw new Error(msg);
  }

  if (!sessionData.session) {
    return 'Koneksi ke Supabase berhasil (tabel siap). Silakan login akun warung untuk mulai sinkron aman multi-HP.';
  }

  const email = sessionData.session.user.email;
  return email
    ? `Koneksi berhasil & sudah login sebagai ${email}.`
    : 'Koneksi ke Supabase berhasil dan akun warung sudah login.';
}

export async function getSupabaseSession(config: CloudConfig): Promise<{ email: string } | null> {
  if (!isCloudConfigured(config)) return null;
  const client = createSupabase(config);
  const { data, error } = await client.auth.getSession();
  if (error) throw normalizeAuthError(error);
  const email = data.session?.user?.email;
  return email ? { email } : null;
}

export async function signInSupabase(
  config: CloudConfig,
  email: string,
  password: string
): Promise<{ email: string }> {
  const client = createSupabase(config);
  const { data, error } = await client.auth.signInWithPassword({
    email: email.trim(),
    password,
  });
  if (error) throw normalizeAuthError(error);
  const signedEmail = data.user?.email || data.session?.user?.email || email.trim();
  return { email: signedEmail };
}

export async function signUpSupabase(
  config: CloudConfig,
  email: string,
  password: string
): Promise<{ email: string; needsEmailConfirmation: boolean }> {
  const client = createSupabase(config);
  const { data, error } = await client.auth.signUp({
    email: email.trim(),
    password,
  });
  if (error) throw normalizeAuthError(error);
  const signedEmail = data.user?.email || email.trim();
  // Jika konfirmasi email aktif, session bisa null sampai user klik link konfirmasi.
  const needsEmailConfirmation = !data.session;
  return { email: signedEmail, needsEmailConfirmation };
}

export async function signOutSupabase(config: CloudConfig): Promise<void> {
  if (!isCloudConfigured(config)) return;
  const client = createSupabase(config);
  const { error } = await client.auth.signOut();
  if (error) throw normalizeAuthError(error);
}

async function requireAuthClient(config: CloudConfig): Promise<SupabaseClient> {
  const client = createSupabase(config);
  const { data, error } = await client.auth.getSession();
  if (error) throw normalizeAuthError(error);
  if (!data.session) {
    throw new Error('Anda belum login akun warung. Masuk dulu di menu Setelan > Cloud agar data bisa disinkronkan.');
  }
  return client;
}

export async function pushAllToSupabase(config: CloudConfig, data: AppData): Promise<void> {
  const client = await requireAuthClient(config);

  // 1. Settings (single row id = 'default')
  const { error: setErr } = await client.from('warung_settings').upsert({
    id: 'default',
    shop_name: data.settings.shopName,
    address: data.settings.address,
    phone: data.settings.phone,
    receipt_footer: data.settings.receiptFooter,
    daily_target: data.settings.dailyTarget,
    updated_at: new Date().toISOString(),
  });
  if (setErr) throw new Error(`Gagal sync pengaturan: ${setErr.message}`);

  // 2. Products
  if (data.products.length > 0) {
    const productRows = data.products.map((p) => ({
      id: p.id,
      name: p.name,
      category: p.category,
      barcode: p.barcode,
      unit: p.unit,
      buy_price: p.buyPrice,
      sell_price: p.sellPrice,
      stock: p.stock,
      min_stock: p.minStock,
      updated_at: p.updatedAt,
    }));
    const { error } = await client.from('products').upsert(productRows);
    if (error) throw new Error(`Gagal sync produk: ${error.message}`);
  }

  // 3. Kasbon Customers
  if (data.customers.length > 0) {
    const custRows = data.customers.map((c) => ({
      id: c.id,
      name: c.name,
      phone: c.phone,
      address: c.address,
      total_debt: c.totalDebt,
      updated_at: c.updatedAt,
    }));
    const { error } = await client.from('kasbon_customers').upsert(custRows);
    if (error) throw new Error(`Gagal sync pelanggan kasbon: ${error.message}`);
  }

  // 4. Transactions
  if (data.transactions.length > 0) {
    const txRows = data.transactions.map((t) => ({
      id: t.id,
      invoice_no: t.invoiceNo,
      created_at: t.createdAt,
      items: t.items,
      subtotal: t.subtotal,
      discount: t.discount,
      total: t.total,
      total_cost: t.totalCost,
      profit: t.profit,
      payment_method: t.paymentMethod,
      amount_paid: t.amountPaid,
      change: t.change,
      customer_id: t.customerId || null,
      customer_name: t.customerName || null,
      note: t.note || null,
    }));
    const { error } = await client.from('transactions').upsert(txRows);
    if (error) throw new Error(`Gagal sync transaksi: ${error.message}`);
  }

  // 5. Kasbon Logs
  if (data.kasbonLogs.length > 0) {
    const logRows = data.kasbonLogs.map((l) => ({
      id: l.id,
      customer_id: l.customerId,
      type: l.type,
      amount: l.amount,
      note: l.note,
      created_at: l.createdAt,
      transaction_id: l.transactionId || null,
    }));
    const { error } = await client.from('kasbon_logs').upsert(logRows);
    if (error) throw new Error(`Gagal sync riwayat kasbon: ${error.message}`);
  }
}

export async function pullAllFromSupabase(config: CloudConfig, fallbackSettings: WarungSettings): Promise<AppData> {
  const client = await requireAuthClient(config);

  const [setRes, prodRes, custRes, txRes, logRes] = await Promise.all([
    client.from('warung_settings').select('*').eq('id', 'default').maybeSingle(),
    client.from('products').select('*').order('name'),
    client.from('kasbon_customers').select('*').order('name'),
    client.from('transactions').select('*').order('created_at', { ascending: false }),
    client.from('kasbon_logs').select('*').order('created_at', { ascending: false }),
  ]);

  if (setRes.error) throw new Error(setRes.error.message);
  if (prodRes.error) throw new Error(prodRes.error.message);
  if (custRes.error) throw new Error(custRes.error.message);
  if (txRes.error) throw new Error(txRes.error.message);
  if (logRes.error) throw new Error(logRes.error.message);

  const settings: WarungSettings = setRes.data
    ? {
        shopName: setRes.data.shop_name || fallbackSettings.shopName,
        address: setRes.data.address || '',
        phone: setRes.data.phone || '',
        receiptFooter: setRes.data.receipt_footer || fallbackSettings.receiptFooter,
        dailyTarget: Number(setRes.data.daily_target) || fallbackSettings.dailyTarget,
      }
    : fallbackSettings;

  const products: Product[] = (prodRes.data || []).map((r) => ({
    id: r.id,
    name: r.name,
    category: r.category,
    barcode: r.barcode || '',
    unit: r.unit || 'pcs',
    buyPrice: Number(r.buy_price) || 0,
    sellPrice: Number(r.sell_price) || 0,
    stock: Number(r.stock) || 0,
    minStock: Number(r.min_stock) || 5,
    updatedAt: r.updated_at || new Date().toISOString(),
  }));

  const customers: KasbonCustomer[] = (custRes.data || []).map((r) => ({
    id: r.id,
    name: r.name,
    phone: r.phone || '',
    address: r.address || '',
    totalDebt: Number(r.total_debt) || 0,
    updatedAt: r.updated_at || new Date().toISOString(),
  }));

  const transactions: Transaction[] = (txRes.data || []).map((r) => ({
    id: r.id,
    invoiceNo: r.invoice_no,
    createdAt: r.created_at,
    items: Array.isArray(r.items) ? r.items : [],
    subtotal: Number(r.subtotal) || 0,
    discount: Number(r.discount) || 0,
    total: Number(r.total) || 0,
    totalCost: Number(r.total_cost) || 0,
    profit: Number(r.profit) || 0,
    paymentMethod: r.payment_method,
    amountPaid: Number(r.amount_paid) || 0,
    change: Number(r.change) || 0,
    customerId: r.customer_id || undefined,
    customerName: r.customer_name || undefined,
    note: r.note || undefined,
  }));

  const kasbonLogs: KasbonLog[] = (logRes.data || []).map((r) => ({
    id: r.id,
    customerId: r.customer_id,
    type: r.type,
    amount: Number(r.amount) || 0,
    note: r.note || '',
    createdAt: r.created_at,
    transactionId: r.transaction_id || undefined,
  }));

  return { products, transactions, customers, kasbonLogs, settings };
}
