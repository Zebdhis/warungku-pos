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
  return createClient(url, key, {
    auth: { persistSession: false },
  });
}

export function isCloudConfigured(config: CloudConfig): boolean {
  return Boolean(config.supabaseUrl.trim() && config.supabaseAnonKey.trim());
}

export async function testSupabaseConnection(config: CloudConfig): Promise<string> {
  const client = createSupabase(config);
  const { error } = await client.from('warung_settings').select('id').limit(1);
  if (error) {
    throw new Error(
      error.message.includes('does not exist') || error.message.includes('schema cache')
        ? 'Terhubung ke Supabase, tetapi tabel belum dibuat. Jalankan file supabase/schema.sql di SQL Editor Supabase terlebih dahulu.'
        : error.message
    );
  }
  return 'Koneksi ke Supabase berhasil!';
}

export async function pushAllToSupabase(config: CloudConfig, data: AppData): Promise<void> {
  const client = createSupabase(config);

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
  const client = createSupabase(config);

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
