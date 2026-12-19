import { useEffect, useMemo, useRef, useState } from 'react';
import {
  BarChart3,
  BookOpen,
  Cloud,
  CloudOff,
  Package,
  Settings,
  ShoppingBag,
  Store,
} from 'lucide-react';
import type {
  AppData,
  CartItem,
  CloudConfig,
  PaymentMethod,
  Product,
  TabId,
  ToastMessage,
  Transaction,
  WarungSettings,
} from './types';
import { createEmptyData, createSeedData } from './data/seed';
import {
  loadAppData,
  loadCloudConfig,
  saveAppData,
  saveCloudConfig,
  validateBackupJson,
} from './services/storage';
import {
  getSupabaseSession,
  isCloudConfigured,
  pullAllFromSupabase,
  pushAllToSupabase,
  signInSupabase,
  signOutSupabase,
  signUpSupabase,
  testSupabaseConnection,
} from './services/supabaseSync';
import { downloadFile, generateId, generateInvoiceNo, isSameDay } from './utils/format';
import { PosView } from './components/PosView';
import { ProductsView } from './components/ProductsView';
import { KasbonView } from './components/KasbonView';
import { ReportsView } from './components/ReportsView';
import { SettingsView } from './components/SettingsView';
import { ReceiptModal } from './components/ReceiptModal';

interface BeforeInstallPromptEvent extends Event {
  prompt: () => Promise<void>;
  userChoice: Promise<{ outcome: 'accepted' | 'dismissed' }>;
}

const NAV_ITEMS: { id: TabId; label: string; Icon: typeof ShoppingBag }[] = [
  { id: 'kasir', label: 'Kasir', Icon: ShoppingBag },
  { id: 'produk', label: 'Produk', Icon: Package },
  { id: 'kasbon', label: 'Kasbon', Icon: BookOpen },
  { id: 'laporan', label: 'Laporan', Icon: BarChart3 },
  { id: 'setelan', label: 'Setelan', Icon: Settings },
];

export default function App() {
  const [data, setData] = useState<AppData>(() => loadAppData());
  const [cloudConfig, setCloudConfig] = useState<CloudConfig>(() => loadCloudConfig());
  const [cloudEmail, setCloudEmail] = useState<string | null>(null);
  const [activeTab, setActiveTab] = useState<TabId>('kasir');
  const [receiptTx, setReceiptTx] = useState<Transaction | null>(null);
  const [isSyncing, setIsSyncing] = useState(false);
  const [toasts, setToasts] = useState<ToastMessage[]>([]);
  const [deferredPrompt, setDeferredPrompt] = useState<BeforeInstallPromptEvent | null>(null);
  const autoSyncTimer = useRef<number | null>(null);
  const isFirstRender = useRef(true);

  const notify = (text: string, type: 'success' | 'error' | 'info' = 'success') => {
    const id = generateId('toast');
    setToasts((prev) => [...prev.slice(-2), { id, text, type }]);
    window.setTimeout(() => {
      setToasts((prev) => prev.filter((t) => t.id !== id));
    }, 3000);
  };

  // Cek sesi login Supabase saat config cloud berubah (opsi aman: wajib login).
  useEffect(() => {
    let cancelled = false;
    (async () => {
      if (!isCloudConfigured(cloudConfig)) {
        if (!cancelled) setCloudEmail(null);
        return;
      }
      try {
        const session = await getSupabaseSession(cloudConfig);
        if (!cancelled) setCloudEmail(session?.email ?? null);
      } catch {
        if (!cancelled) setCloudEmail(null);
      }
    })();
    return () => {
      cancelled = true;
    };
  }, [cloudConfig.supabaseUrl, cloudConfig.supabaseAnonKey]);

  // Simpan ke localStorage setiap kali data berubah + auto-sync debounce ke Supabase
  useEffect(() => {
    saveAppData(data);
    if (isFirstRender.current) {
      isFirstRender.current = false;
      return;
    }
    if (cloudConfig.autoSync && isCloudConfigured(cloudConfig) && cloudEmail) {
      if (autoSyncTimer.current) window.clearTimeout(autoSyncTimer.current);
      autoSyncTimer.current = window.setTimeout(async () => {
        try {
          setIsSyncing(true);
          await pushAllToSupabase(cloudConfig, data);
          const nextConfig = { ...cloudConfig, lastSyncedAt: new Date().toISOString() };
          setCloudConfig(nextConfig);
          saveCloudConfig(nextConfig);
        } catch (err) {
          console.warn('Auto-sync gagal:', err);
        } finally {
          setIsSyncing(false);
        }
      }, 2000);
    }
  }, [data, cloudConfig.autoSync, cloudConfig.supabaseUrl, cloudConfig.supabaseAnonKey, cloudEmail]);

  // Dengarkan event install PWA
  useEffect(() => {
    const handler = (e: Event) => {
      e.preventDefault();
      setDeferredPrompt(e as BeforeInstallPromptEvent);
    };
    window.addEventListener('beforeinstallprompt', handler);
    return () => window.removeEventListener('beforeinstallprompt', handler);
  }, []);

  const todaySummary = useMemo(() => {
    const today = new Date();
    const todayTx = data.transactions.filter((tx) => isSameDay(new Date(tx.createdAt), today));
    return {
      sales: todayTx.reduce((sum, tx) => sum + tx.total, 0),
      count: todayTx.length,
    };
  }, [data.transactions]);

  const lowStockCount = useMemo(
    () => data.products.filter((p) => p.stock <= p.minStock).length,
    [data.products]
  );

  const activeDebtorsCount = useMemo(
    () => data.customers.filter((c) => c.totalDebt > 0).length,
    [data.customers]
  );

  // Handlers: Checkout Kasir
  const handleCheckout = (params: {
    items: CartItem[];
    discount: number;
    paymentMethod: PaymentMethod;
    amountPaid: number;
    customerId?: string;
    newCustomerName?: string;
    newCustomerPhone?: string;
    note?: string;
  }): Transaction | null => {
    const now = new Date().toISOString();
    const txItems = params.items.map((i) => ({
      productId: i.productId,
      name: i.name,
      unit: i.unit,
      buyPrice: i.buyPrice,
      sellPrice: i.sellPrice,
      qty: i.qty,
      subtotal: i.sellPrice * i.qty,
    }));
    const subtotal = txItems.reduce((s, i) => s + i.subtotal, 0);
    const totalCost = txItems.reduce((s, i) => s + i.buyPrice * i.qty, 0);
    const discount = Math.min(subtotal, Math.max(0, params.discount));
    const total = Math.max(0, subtotal - discount);
    const profit = total - totalCost;
    const change = params.paymentMethod === 'tunai' ? Math.max(0, params.amountPaid - total) : 0;

    let customerId = params.customerId;
    let customerName: string | undefined;
    let updatedCustomers = [...data.customers];
    let updatedLogs = [...data.kasbonLogs];

    const txId = generateId('tx');
    const invoiceNo = generateInvoiceNo(data.transactions.length);

    if (params.paymentMethod === 'kasbon') {
      if (params.newCustomerName) {
        const newCust = {
          id: generateId('cust'),
          name: params.newCustomerName,
          phone: params.newCustomerPhone || '',
          address: '',
          totalDebt: total,
          updatedAt: now,
        };
        updatedCustomers = [newCust, ...updatedCustomers];
        customerId = newCust.id;
        customerName = newCust.name;
      } else if (customerId) {
        const target = updatedCustomers.find((c) => c.id === customerId);
        if (!target) {
          notify('Pelanggan tidak ditemukan.', 'error');
          return null;
        }
        customerName = target.name;
        updatedCustomers = updatedCustomers.map((c) =>
          c.id === customerId ? { ...c, totalDebt: c.totalDebt + total, updatedAt: now } : c
        );
      }
      if (customerId) {
        updatedLogs = [
          {
            id: generateId('kl'),
            customerId,
            type: 'utang',
            amount: total,
            note: `Belanja kasbon (${invoiceNo})`,
            createdAt: now,
            transactionId: txId,
          },
          ...updatedLogs,
        ];
      }
    }

    const updatedProducts = data.products.map((p) => {
      const bought = params.items.find((i) => i.productId === p.id);
      if (!bought) return p;
      return { ...p, stock: Math.max(0, p.stock - bought.qty), updatedAt: now };
    });

    const newTx: Transaction = {
      id: txId,
      invoiceNo,
      createdAt: now,
      items: txItems,
      subtotal,
      discount,
      total,
      totalCost,
      profit,
      paymentMethod: params.paymentMethod,
      amountPaid: params.amountPaid,
      change,
      customerId,
      customerName,
      note: params.note,
    };

    setData((prev) => ({
      ...prev,
      products: updatedProducts,
      customers: updatedCustomers,
      kasbonLogs: updatedLogs,
      transactions: [newTx, ...prev.transactions],
    }));

    setReceiptTx(newTx);
    notify(`Transaksi ${invoiceNo} berhasil disimpan!`, 'success');
    return newTx;
  };

  // Handlers: Produk
  const handleSaveProduct = (productInput: Omit<Product, 'id' | 'updatedAt'>, existingId?: string) => {
    const now = new Date().toISOString();
    if (existingId) {
      setData((prev) => ({
        ...prev,
        products: prev.products.map((p) =>
          p.id === existingId ? { ...p, ...productInput, updatedAt: now } : p
        ),
      }));
      notify('Barang berhasil diperbarui!', 'success');
    } else {
      const newProd: Product = {
        ...productInput,
        id: generateId('p'),
        updatedAt: now,
      };
      setData((prev) => ({ ...prev, products: [newProd, ...prev.products] }));
      notify('Barang baru ditambahkan!', 'success');
    }
  };

  const handleDeleteProduct = (id: string) => {
    setData((prev) => ({
      ...prev,
      products: prev.products.filter((p) => p.id !== id),
    }));
    notify('Barang dihapus.', 'info');
  };

  const handleQuickRestock = (id: string, delta: number) => {
    const now = new Date().toISOString();
    setData((prev) => ({
      ...prev,
      products: prev.products.map((p) =>
        p.id === id ? { ...p, stock: p.stock + delta, updatedAt: now } : p
      ),
    }));
    notify(`Stok berhasil ditambah +${delta}!`, 'success');
  };

  // Handlers: Kasbon
  const handleAddCustomer = (input: { name: string; phone: string; address: string }) => {
    const newCust = {
      id: generateId('cust'),
      name: input.name,
      phone: input.phone,
      address: input.address,
      totalDebt: 0,
      updatedAt: new Date().toISOString(),
    };
    setData((prev) => ({ ...prev, customers: [newCust, ...prev.customers] }));
    notify(`Pelanggan ${input.name} ditambahkan!`, 'success');
  };

  const handleDeleteCustomer = (id: string) => {
    setData((prev) => ({
      ...prev,
      customers: prev.customers.filter((c) => c.id !== id),
      kasbonLogs: prev.kasbonLogs.filter((l) => l.customerId !== id),
    }));
    notify('Data pelanggan dihapus.', 'info');
  };

  const handleRecordKasbonEntry = (params: {
    customerId: string;
    type: 'utang' | 'bayar';
    amount: number;
    note: string;
  }) => {
    const now = new Date().toISOString();
    setData((prev) => ({
      ...prev,
      customers: prev.customers.map((c) => {
        if (c.id !== params.customerId) return c;
        const nextDebt =
          params.type === 'utang'
            ? c.totalDebt + params.amount
            : Math.max(0, c.totalDebt - params.amount);
        return { ...c, totalDebt: nextDebt, updatedAt: now };
      }),
      kasbonLogs: [
        {
          id: generateId('kl'),
          customerId: params.customerId,
          type: params.type,
          amount: params.amount,
          note: params.note,
          createdAt: now,
        },
        ...prev.kasbonLogs,
      ],
    }));
    notify(
      params.type === 'bayar' ? 'Pembayaran kasbon dicatat!' : 'Utang berhasil ditambahkan!',
      'success'
    );
  };

  // Handlers: Laporan / Hapus Transaksi
  const handleDeleteTransaction = (txId: string, restoreStock: boolean) => {
    const tx = data.transactions.find((t) => t.id === txId);
    if (!tx) return;
    const now = new Date().toISOString();
    setData((prev) => ({
      ...prev,
      transactions: prev.transactions.filter((t) => t.id !== txId),
      products: restoreStock
        ? prev.products.map((p) => {
            const item = tx.items.find((i) => i.productId === p.id);
            return item ? { ...p, stock: p.stock + item.qty, updatedAt: now } : p;
          })
        : prev.products,
      customers:
        tx.paymentMethod === 'kasbon' && tx.customerId
          ? prev.customers.map((c) =>
              c.id === tx.customerId
                ? { ...c, totalDebt: Math.max(0, c.totalDebt - tx.total), updatedAt: now }
                : c
            )
          : prev.customers,
      kasbonLogs: prev.kasbonLogs.filter((l) => l.transactionId !== txId),
    }));
    notify(`Transaksi ${tx.invoiceNo} dihapus.`, 'info');
  };

  // Handlers: Pengaturan & Cloud
  const handleSaveSettings = (nextSettings: WarungSettings) => {
    setData((prev) => ({ ...prev, settings: nextSettings }));
    notify('Profil warung disimpan!', 'success');
  };

  const handleSaveCloudConfig = (nextConfig: CloudConfig) => {
    setCloudConfig(nextConfig);
    saveCloudConfig(nextConfig);
    notify('Pengaturan cloud disimpan!', 'success');
  };

  const handleCloudSignIn = async (config: CloudConfig, email: string, password: string) => {
    try {
      setIsSyncing(true);
      const session = await signInSupabase(config, email, password);
      setCloudEmail(session.email);
      setCloudConfig(config);
      saveCloudConfig(config);
      notify(`Berhasil login sebagai ${session.email}`, 'success');
    } catch (err) {
      notify(err instanceof Error ? err.message : 'Gagal login ke Supabase.', 'error');
    } finally {
      setIsSyncing(false);
    }
  };

  const handleCloudSignUp = async (config: CloudConfig, email: string, password: string) => {
    try {
      setIsSyncing(true);
      const result = await signUpSupabase(config, email, password);
      setCloudConfig(config);
      saveCloudConfig(config);
      if (result.needsEmailConfirmation) {
        notify('Akun dibuat. Cek email untuk konfirmasi, lalu login.', 'info');
      } else {
        const session = await getSupabaseSession(config);
        setCloudEmail(session?.email ?? result.email);
        notify(`Akun warung berhasil dibuat (${result.email}).`, 'success');
      }
    } catch (err) {
      notify(err instanceof Error ? err.message : 'Gagal membuat akun Supabase.', 'error');
    } finally {
      setIsSyncing(false);
    }
  };

  const handleCloudSignOut = async () => {
    try {
      setIsSyncing(true);
      await signOutSupabase(cloudConfig);
      setCloudEmail(null);
      notify('Berhasil logout akun cloud.', 'info');
    } catch (err) {
      notify(err instanceof Error ? err.message : 'Gagal logout.', 'error');
    } finally {
      setIsSyncing(false);
    }
  };

  const handleTestCloud = async (config: CloudConfig) => {
    try {
      setIsSyncing(true);
      const msg = await testSupabaseConnection(config);
      const session = await getSupabaseSession(config);
      setCloudEmail(session?.email ?? null);
      notify(msg, 'success');
    } catch (err) {
      notify(err instanceof Error ? err.message : 'Gagal terhubung ke Supabase.', 'error');
    } finally {
      setIsSyncing(false);
    }
  };

  const handlePushCloud = async () => {
    try {
      setIsSyncing(true);
      await pushAllToSupabase(cloudConfig, data);
      const next = { ...cloudConfig, lastSyncedAt: new Date().toISOString() };
      setCloudConfig(next);
      saveCloudConfig(next);
      notify('Semua data berhasil dikirim ke Cloud!', 'success');
    } catch (err) {
      notify(err instanceof Error ? err.message : 'Gagal upload ke Cloud.', 'error');
    } finally {
      setIsSyncing(false);
    }
  };

  const handlePullCloud = async () => {
    try {
      setIsSyncing(true);
      const remote = await pullAllFromSupabase(cloudConfig, data.settings);
      setData(remote);
      const next = { ...cloudConfig, lastSyncedAt: new Date().toISOString() };
      setCloudConfig(next);
      saveCloudConfig(next);
      notify('Data terbaru berhasil ditarik dari Cloud!', 'success');
    } catch (err) {
      notify(err instanceof Error ? err.message : 'Gagal tarik data dari Cloud.', 'error');
    } finally {
      setIsSyncing(false);
    }
  };

  const handleExportBackup = () => {
    const filename = `backup-${data.settings.shopName.toLowerCase().replace(/\s+/g, '-')}-${new Date()
      .toISOString()
      .slice(0, 10)}.json`;
    downloadFile(filename, JSON.stringify(data, null, 2), 'application/json');
    notify('File backup JSON berhasil diunduh!', 'success');
  };

  const handleImportBackup = (file: File) => {
    const reader = new FileReader();
    reader.onload = () => {
      try {
        const imported = validateBackupJson(String(reader.result || ''));
        setData(imported);
        notify('Data berhasil dipulihkan dari backup!', 'success');
      } catch (err) {
        notify(err instanceof Error ? err.message : 'File backup rusak.', 'error');
      }
    };
    reader.readAsText(file);
  };

  const handleInstallPwa = async () => {
    if (!deferredPrompt) return;
    await deferredPrompt.prompt();
    await deferredPrompt.userChoice;
    setDeferredPrompt(null);
  };

  const receiptCustomerPhone = useMemo(() => {
    if (!receiptTx?.customerId) return undefined;
    return data.customers.find((c) => c.id === receiptTx.customerId)?.phone;
  }, [receiptTx, data.customers]);

  const cloudActive = isCloudConfigured(cloudConfig) && Boolean(cloudEmail);

  return (
    <div className="min-h-screen bg-[#f4f7f5] text-slate-900">
      {/* Top App Bar */}
      <header className="sticky top-0 z-30 border-b border-slate-200/80 bg-white/95 backdrop-blur-md pt-safe">
        <div className="mx-auto flex h-14 max-w-6xl items-center justify-between px-3.5 sm:px-6">
          <div className="flex items-center gap-2.5 min-w-0">
            <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-emerald-600 text-white shadow-xs">
              <Store className="h-5 w-5" />
            </div>
            <div className="min-w-0">
              <h1 className="truncate text-sm font-extrabold leading-tight text-slate-900">
                {data.settings.shopName}
              </h1>
              <div className="flex items-center gap-1 text-[10px] font-semibold">
                {cloudActive ? (
                  <>
                    <Cloud className={`h-3 w-3 ${isSyncing ? 'animate-pulse text-sky-500' : 'text-emerald-600'}`} />
                    <span className={isSyncing ? 'text-sky-600' : 'text-emerald-700'}>
                      {isSyncing ? 'Sinkronisasi...' : 'Cloud Aman Aktif'}
                    </span>
                  </>
                ) : isCloudConfigured(cloudConfig) ? (
                  <>
                    <CloudOff className="h-3 w-3 text-amber-500" />
                    <span className="text-amber-700">Cloud Perlu Login</span>
                  </>
                ) : (
                  <>
                    <CloudOff className="h-3 w-3 text-slate-400" />
                    <span className="text-slate-500">Mode Offline Lokal</span>
                  </>
                )}
              </div>
            </div>
          </div>

          {/* Desktop Navigation Tabs */}
          <nav className="hidden items-center gap-1 lg:flex">
            {NAV_ITEMS.map(({ id, label, Icon }) => {
              const active = activeTab === id;
              return (
                <button
                  key={id}
                  onClick={() => setActiveTab(id)}
                  className={`relative inline-flex items-center gap-1.5 rounded-xl px-3.5 py-2 text-xs font-bold transition ${
                    active
                      ? 'bg-emerald-50 text-emerald-700'
                      : 'text-slate-600 hover:bg-slate-100 hover:text-slate-900'
                  }`}
                >
                  <Icon className="h-4 w-4" />
                  <span>{label}</span>
                  {id === 'produk' && lowStockCount > 0 && (
                    <span className="ml-0.5 rounded-full bg-amber-500 px-1.5 py-0.5 text-[9px] font-extrabold leading-none text-white">
                      {lowStockCount}
                    </span>
                  )}
                  {id === 'kasbon' && activeDebtorsCount > 0 && (
                    <span className="ml-0.5 rounded-full bg-amber-500 px-1.5 py-0.5 text-[9px] font-extrabold leading-none text-white">
                      {activeDebtorsCount}
                    </span>
                  )}
                </button>
              );
            })}
          </nav>
        </div>
      </header>

      {/* Main Content */}
      <main>
        {activeTab === 'kasir' && (
          <PosView
            products={data.products}
            customers={data.customers}
            todaySales={todaySummary.sales}
            todayCount={todaySummary.count}
            onCheckout={handleCheckout}
            onNotify={notify}
          />
        )}
        {activeTab === 'produk' && (
          <ProductsView
            products={data.products}
            onSaveProduct={handleSaveProduct}
            onDeleteProduct={handleDeleteProduct}
            onQuickRestock={handleQuickRestock}
          />
        )}
        {activeTab === 'kasbon' && (
          <KasbonView
            customers={data.customers}
            kasbonLogs={data.kasbonLogs}
            settings={data.settings}
            onAddCustomer={handleAddCustomer}
            onDeleteCustomer={handleDeleteCustomer}
            onRecordKasbonEntry={handleRecordKasbonEntry}
          />
        )}
        {activeTab === 'laporan' && (
          <ReportsView
            transactions={data.transactions}
            settings={data.settings}
            onViewReceipt={(tx) => setReceiptTx(tx)}
            onDeleteTransaction={handleDeleteTransaction}
            onNotify={notify}
          />
        )}
        {activeTab === 'setelan' && (
          <SettingsView
            settings={data.settings}
            cloudConfig={cloudConfig}
            cloudEmail={cloudEmail}
            isSyncing={isSyncing}
            canInstallPwa={Boolean(deferredPrompt)}
            onSaveSettings={handleSaveSettings}
            onSaveCloudConfig={handleSaveCloudConfig}
            onTestCloud={handleTestCloud}
            onPushCloud={handlePushCloud}
            onPullCloud={handlePullCloud}
            onCloudSignIn={handleCloudSignIn}
            onCloudSignUp={handleCloudSignUp}
            onCloudSignOut={handleCloudSignOut}
            onExportBackup={handleExportBackup}
            onImportBackup={handleImportBackup}
            onResetDemo={() => {
              setData(createSeedData());
              notify('Data contoh sembako dimuat ulang!', 'success');
            }}
            onClearAll={() => {
              setData(createEmptyData());
              notify('Semua data dikosongkan.', 'info');
            }}
            onInstallPwa={handleInstallPwa}
          />
        )}
      </main>

      {/* Bottom Navigation Bar (Mobile & Tablet) */}
      <nav className="fixed bottom-0 left-0 right-0 z-40 border-t border-slate-200/90 bg-white/95 backdrop-blur-md pb-safe lg:hidden">
        <div className="mx-auto grid h-16 max-w-lg grid-cols-5">
          {NAV_ITEMS.map(({ id, label, Icon }) => {
            const active = activeTab === id;
            const badge =
              id === 'produk' ? lowStockCount : id === 'kasbon' ? activeDebtorsCount : 0;
            return (
              <button
                key={id}
                onClick={() => setActiveTab(id)}
                className={`relative flex flex-col items-center justify-center gap-0.5 text-[10px] font-bold transition ${
                  active ? 'text-emerald-700' : 'text-slate-500'
                }`}
              >
                <div
                  className={`relative flex h-8 w-12 items-center justify-center rounded-2xl transition ${
                    active ? 'bg-emerald-50' : ''
                  }`}
                >
                  <Icon className={`h-5 w-5 ${active ? 'stroke-[2.4]' : ''}`} />
                  {badge > 0 && (
                    <span className="absolute right-1.5 top-0 flex h-4 min-w-4 items-center justify-center rounded-full bg-amber-500 px-1 text-[9px] font-extrabold text-white">
                      {badge}
                    </span>
                  )}
                </div>
                <span>{label}</span>
              </button>
            );
          })}
        </div>
      </nav>

      {/* Struk Modal */}
      <ReceiptModal
        transaction={receiptTx}
        settings={data.settings}
        customerPhone={receiptCustomerPhone}
        onClose={() => setReceiptTx(null)}
        onNotify={notify}
      />

      {/* Toast Notifications */}
      <div className="pointer-events-none fixed left-1/2 top-16 z-50 flex w-full max-w-sm -translate-x-1/2 flex-col gap-2 px-4">
        {toasts.map((t) => (
          <div
            key={t.id}
            className={`rounded-2xl px-4 py-2.5 text-center text-xs font-bold text-white shadow-lg ${
              t.type === 'error'
                ? 'bg-rose-600'
                : t.type === 'info'
                  ? 'bg-slate-800'
                  : 'bg-emerald-600'
            }`}
          >
            {t.text}
          </div>
        ))}
      </div>
    </div>
  );
}









