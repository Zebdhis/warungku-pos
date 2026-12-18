import { useMemo, useState } from 'react';
import {
  Banknote,
  BookOpen,
  CreditCard,
  Minus,
  Plus,
  QrCode,
  Search,
  ShoppingCart,
  Trash2,
  UserPlus,
  X,
} from 'lucide-react';
import type {
  CartItem,
  KasbonCustomer,
  PaymentMethod,
  Product,
  Transaction,
} from '../types';
import { PRODUCT_CATEGORIES } from '../types';
import { formatRp, getCategoryColor, getCategoryEmoji } from '../utils/format';

interface PosViewProps {
  products: Product[];
  customers: KasbonCustomer[];
  todaySales: number;
  todayCount: number;
  onCheckout: (params: {
    items: CartItem[];
    discount: number;
    paymentMethod: PaymentMethod;
    amountPaid: number;
    customerId?: string;
    newCustomerName?: string;
    newCustomerPhone?: string;
    note?: string;
  }) => Transaction | null;
  onNotify: (text: string, type?: 'success' | 'error' | 'info') => void;
}

const QUICK_CASH = [5000, 10000, 20000, 50000, 100000];

export function PosView({
  products,
  customers,
  todaySales,
  todayCount,
  onCheckout,
  onNotify,
}: PosViewProps) {
  const [search, setSearch] = useState('');
  const [selectedCategory, setSelectedCategory] = useState<string>('Semua');
  const [cart, setCart] = useState<CartItem[]>([]);
  const [isCartOpen, setIsCartOpen] = useState(false);

  // Payment state
  const [discountInput, setDiscountInput] = useState('');
  const [paymentMethod, setPaymentMethod] = useState<PaymentMethod>('tunai');
  const [cashInput, setCashInput] = useState('');
  const [selectedCustomerId, setSelectedCustomerId] = useState('');
  const [isAddingCustomer, setIsAddingCustomer] = useState(false);
  const [newCustomerName, setNewCustomerName] = useState('');
  const [newCustomerPhone, setNewCustomerPhone] = useState('');
  const [note, setNote] = useState('');

  const filteredProducts = useMemo(() => {
    const q = search.trim().toLowerCase();
    return products.filter((p) => {
      const matchCat = selectedCategory === 'Semua' || p.category === selectedCategory;
      const matchQuery =
        !q ||
        p.name.toLowerCase().includes(q) ||
        p.barcode.toLowerCase().includes(q) ||
        p.category.toLowerCase().includes(q);
      return matchCat && matchQuery;
    });
  }, [products, search, selectedCategory]);

  const cartQtyMap = useMemo(() => {
    const map = new Map<string, number>();
    for (const item of cart) map.set(item.productId, item.qty);
    return map;
  }, [cart]);

  const totalItems = useMemo(() => cart.reduce((sum, i) => sum + i.qty, 0), [cart]);
  const subtotal = useMemo(() => cart.reduce((sum, i) => sum + i.sellPrice * i.qty, 0), [cart]);
  const discount = Math.min(subtotal, Math.max(0, Number(discountInput) || 0));
  const grandTotal = Math.max(0, subtotal - discount);
  const cashPaid = paymentMethod === 'tunai' ? Number(cashInput) || 0 : grandTotal;
  const change = paymentMethod === 'tunai' ? cashPaid - grandTotal : 0;

  const addToCart = (product: Product) => {
    const currentQty = cartQtyMap.get(product.id) || 0;
    if (product.stock <= 0) {
      onNotify(`Stok ${product.name} sedang habis!`, 'error');
      return;
    }
    if (currentQty >= product.stock) {
      onNotify(`Stok ${product.name} hanya tersisa ${product.stock} ${product.unit}.`, 'info');
      return;
    }
    setCart((prev) => {
      const existing = prev.find((i) => i.productId === product.id);
      if (existing) {
        return prev.map((i) =>
          i.productId === product.id ? { ...i, qty: i.qty + 1 } : i
        );
      }
      return [
        ...prev,
        {
          productId: product.id,
          name: product.name,
          unit: product.unit,
          buyPrice: product.buyPrice,
          sellPrice: product.sellPrice,
          qty: 1,
        },
      ];
    });
  };

  const updateQty = (productId: string, delta: number) => {
    const prod = products.find((p) => p.id === productId);
    setCart((prev) =>
      prev
        .map((item) => {
          if (item.productId !== productId) return item;
          const nextQty = item.qty + delta;
          if (prod && nextQty > prod.stock) {
            onNotify(`Maksimal stok ${prod.name}: ${prod.stock} ${prod.unit}.`, 'info');
            return item;
          }
          return { ...item, qty: nextQty };
        })
        .filter((item) => item.qty > 0)
    );
  };

  const clearCart = () => {
    setCart([]);
    setDiscountInput('');
    setCashInput('');
    setNote('');
    setSelectedCustomerId('');
    setIsAddingCustomer(false);
    setNewCustomerName('');
    setNewCustomerPhone('');
    setPaymentMethod('tunai');
  };

  const handleCompletePayment = () => {
    if (cart.length === 0) return;

    if (paymentMethod === 'tunai') {
      const effectivePaid = cashInput === '' ? grandTotal : Number(cashInput) || 0;
      if (effectivePaid < grandTotal) {
        onNotify('Uang bayar kurang dari total belanja!', 'error');
        return;
      }
    }

    if (paymentMethod === 'kasbon') {
      if (isAddingCustomer) {
        if (!newCustomerName.trim()) {
          onNotify('Masukkan nama pelanggan kasbon dulu.', 'error');
          return;
        }
      } else if (!selectedCustomerId) {
        onNotify('Pilih pelanggan atau tambah pelanggan baru untuk kasbon.', 'error');
        return;
      }
    }

    const effectivePaid =
      paymentMethod === 'tunai'
        ? cashInput === ''
          ? grandTotal
          : Number(cashInput) || 0
        : paymentMethod === 'kasbon'
          ? 0
          : grandTotal;

    const tx = onCheckout({
      items: cart,
      discount,
      paymentMethod,
      amountPaid: effectivePaid,
      customerId: paymentMethod === 'kasbon' && !isAddingCustomer ? selectedCustomerId : undefined,
      newCustomerName: paymentMethod === 'kasbon' && isAddingCustomer ? newCustomerName.trim() : undefined,
      newCustomerPhone: paymentMethod === 'kasbon' && isAddingCustomer ? newCustomerPhone.trim() : undefined,
      note: note.trim() || undefined,
    });

    if (tx) {
      clearCart();
      setIsCartOpen(false);
    }
  };

  const renderCartPanel = (inModal: boolean) => (
    <div className={`flex flex-col bg-white ${inModal ? 'h-full max-h-[90vh] rounded-t-3xl sm:rounded-3xl' : 'rounded-3xl border border-slate-200/80 shadow-sm'}`}>
      <div className="flex items-center justify-between border-b border-slate-100 px-4 py-3.5">
        <div className="flex items-center gap-2">
          <div className="flex h-8 w-8 items-center justify-center rounded-xl bg-emerald-50 text-emerald-700">
            <ShoppingCart className="h-4 w-4" />
          </div>
          <div>
            <h2 className="text-sm font-bold text-slate-900">Keranjang Belanja</h2>
            <p className="text-[11px] text-slate-500">{totalItems} item dipilih</p>
          </div>
        </div>
        <div className="flex items-center gap-1">
          {cart.length > 0 && (
            <button
              onClick={clearCart}
              className="rounded-xl px-2.5 py-1.5 text-xs font-semibold text-rose-600 transition hover:bg-rose-50"
            >
              Kosongkan
            </button>
          )}
          {inModal && (
            <button
              onClick={() => setIsCartOpen(false)}
              className="flex h-8 w-8 items-center justify-center rounded-full text-slate-400 hover:bg-slate-100 hover:text-slate-700"
              aria-label="Tutup keranjang"
            >
              <X className="h-5 w-5" />
            </button>
          )}
        </div>
      </div>

      {cart.length === 0 ? (
        <div className="flex flex-1 flex-col items-center justify-center px-6 py-12 text-center">
          <div className="mb-3 flex h-14 w-14 items-center justify-center rounded-2xl bg-slate-100 text-slate-400">
            <ShoppingCart className="h-7 w-7" />
          </div>
          <p className="text-sm font-semibold text-slate-700">Keranjang masih kosong</p>
          <p className="mt-1 text-xs text-slate-500">Tap barang di daftar untuk menambah ke transaksi.</p>
        </div>
      ) : (
        <div className="flex-1 overflow-y-auto px-4 py-3 space-y-3">
          {/* Daftar item */}
          <div className="space-y-2">
            {cart.map((item) => (
              <div
                key={item.productId}
                className="flex items-center gap-3 rounded-2xl border border-slate-100 bg-slate-50/70 p-2.5"
              >
                <div className="min-w-0 flex-1">
                  <div className="truncate text-xs font-bold text-slate-900">{item.name}</div>
                  <div className="mt-0.5 text-[11px] text-slate-500">
                    {formatRp(item.sellPrice)} / {item.unit}
                  </div>
                </div>
                <div className="flex items-center gap-1.5">
                  <button
                    onClick={() => updateQty(item.productId, -1)}
                    className="flex h-7 w-7 items-center justify-center rounded-lg border border-slate-200 bg-white text-slate-700 active:scale-95"
                    aria-label="Kurangi"
                  >
                    {item.qty === 1 ? <Trash2 className="h-3.5 w-3.5 text-rose-500" /> : <Minus className="h-3.5 w-3.5" />}
                  </button>
                  <span className="w-6 text-center text-xs font-extrabold text-slate-900">{item.qty}</span>
                  <button
                    onClick={() => updateQty(item.productId, 1)}
                    className="flex h-7 w-7 items-center justify-center rounded-lg bg-emerald-600 text-white active:scale-95"
                    aria-label="Tambah"
                  >
                    <Plus className="h-3.5 w-3.5" />
                  </button>
                </div>
                <div className="w-20 text-right text-xs font-bold text-slate-900">
                  {formatRp(item.sellPrice * item.qty)}
                </div>
              </div>
            ))}
          </div>

          {/* Diskon & Catatan */}
          <div className="grid grid-cols-2 gap-2 pt-1">
            <div>
              <label className="mb-1 block text-[11px] font-semibold text-slate-500">Diskon (Rp)</label>
              <input
                type="number"
                min={0}
                inputMode="numeric"
                value={discountInput}
                onChange={(e) => setDiscountInput(e.target.value)}
                placeholder="0"
                className="w-full rounded-xl border border-slate-200 bg-white px-3 py-2 text-xs font-semibold text-slate-900 outline-none focus:border-emerald-500 focus:ring-2 focus:ring-emerald-100"
              />
            </div>
            <div>
              <label className="mb-1 block text-[11px] font-semibold text-slate-500">Catatan</label>
              <input
                type="text"
                value={note}
                onChange={(e) => setNote(e.target.value)}
                placeholder="Opsional..."
                className="w-full rounded-xl border border-slate-200 bg-white px-3 py-2 text-xs text-slate-900 outline-none focus:border-emerald-500 focus:ring-2 focus:ring-emerald-100"
              />
            </div>
          </div>

          {/* Metode Pembayaran */}
          <div>
            <div className="mb-1.5 text-[11px] font-semibold text-slate-500">Metode Pembayaran</div>
            <div className="grid grid-cols-4 gap-1.5">
              {(
                [
                  { id: 'tunai', label: 'Tunai', Icon: Banknote },
                  { id: 'qris', label: 'QRIS', Icon: QrCode },
                  { id: 'transfer', label: 'Transfer', Icon: CreditCard },
                  { id: 'kasbon', label: 'Kasbon', Icon: BookOpen },
                ] as const
              ).map(({ id, label, Icon }) => {
                const active = paymentMethod === id;
                return (
                  <button
                    key={id}
                    type="button"
                    onClick={() => setPaymentMethod(id)}
                    className={`flex flex-col items-center gap-1 rounded-xl border px-2 py-2 text-[11px] font-bold transition ${
                      active
                        ? id === 'kasbon'
                          ? 'border-amber-500 bg-amber-50 text-amber-800'
                          : 'border-emerald-600 bg-emerald-50 text-emerald-700'
                        : 'border-slate-200 bg-white text-slate-600 hover:bg-slate-50'
                    }`}
                  >
                    <Icon className="h-4 w-4" />
                    <span>{label}</span>
                  </button>
                );
              })}
            </div>
          </div>

          {/* Input Tunai */}
          {paymentMethod === 'tunai' && (
            <div className="rounded-2xl border border-slate-100 bg-slate-50 p-3">
              <div className="mb-1.5 flex items-center justify-between text-[11px]">
                <span className="font-semibold text-slate-600">Uang Diterima</span>
                <button
                  type="button"
                  onClick={() => setCashInput(String(grandTotal))}
                  className="font-bold text-emerald-700 hover:underline"
                >
                  Uang Pas
                </button>
              </div>
              <input
                type="number"
                min={0}
                inputMode="numeric"
                value={cashInput}
                onChange={(e) => setCashInput(e.target.value)}
                placeholder={String(grandTotal)}
                className="w-full rounded-xl border border-slate-200 bg-white px-3 py-2.5 text-sm font-extrabold text-slate-900 outline-none focus:border-emerald-500 focus:ring-2 focus:ring-emerald-100"
              />
              <div className="mt-2 flex flex-wrap gap-1.5">
                {QUICK_CASH.map((amt) => (
                  <button
                    key={amt}
                    type="button"
                    onClick={() => setCashInput(String(amt))}
                    className="rounded-lg border border-slate-200 bg-white px-2.5 py-1 text-[11px] font-semibold text-slate-700 hover:border-emerald-400 hover:text-emerald-700"
                  >
                    {formatRp(amt)}
                  </button>
                ))}
              </div>
              {cashInput !== '' && (
                <div className={`mt-2.5 flex items-center justify-between rounded-xl px-3 py-2 text-xs font-bold ${change >= 0 ? 'bg-emerald-100/70 text-emerald-800' : 'bg-rose-100/70 text-rose-700'}`}>
                  <span>{change >= 0 ? 'Kembalian' : 'Kurang'}</span>
                  <span>{formatRp(Math.abs(change))}</span>
                </div>
              )}
            </div>
          )}

          {/* Pilih pelanggan Kasbon */}
          {paymentMethod === 'kasbon' && (
            <div className="rounded-2xl border border-amber-200 bg-amber-50/70 p-3 space-y-2.5">
              <div className="flex items-center justify-between">
                <span className="text-[11px] font-bold text-amber-900">Catat ke Pelanggan</span>
                <button
                  type="button"
                  onClick={() => setIsAddingCustomer((v) => !v)}
                  className="inline-flex items-center gap-1 text-[11px] font-bold text-amber-700 hover:underline"
                >
                  <UserPlus className="h-3.5 w-3.5" />
                  {isAddingCustomer ? 'Pilih yang ada' : 'Pelanggan baru'}
                </button>
              </div>
              {isAddingCustomer ? (
                <div className="space-y-2">
                  <input
                    type="text"
                    value={newCustomerName}
                    onChange={(e) => setNewCustomerName(e.target.value)}
                    placeholder="Nama pelanggan (mis: Bu Ani)"
                    className="w-full rounded-xl border border-amber-200 bg-white px-3 py-2 text-xs font-semibold outline-none focus:border-amber-500"
                  />
                  <input
                    type="tel"
                    value={newCustomerPhone}
                    onChange={(e) => setNewCustomerPhone(e.target.value)}
                    placeholder="No. HP/WA (opsional)"
                    className="w-full rounded-xl border border-amber-200 bg-white px-3 py-2 text-xs outline-none focus:border-amber-500"
                  />
                </div>
              ) : (
                <select
                  value={selectedCustomerId}
                  onChange={(e) => setSelectedCustomerId(e.target.value)}
                  className="w-full rounded-xl border border-amber-200 bg-white px-3 py-2.5 text-xs font-semibold text-slate-900 outline-none focus:border-amber-500"
                >
                  <option value="">-- Pilih pelanggan --</option>
                  {customers.map((c) => (
                    <option key={c.id} value={c.id}>
                      {c.name} (Utang: {formatRp(c.totalDebt)})
                    </option>
                  ))}
                </select>
              )}
            </div>
          )}
        </div>
      )}

      {cart.length > 0 && (
        <div className="border-t border-slate-100 bg-white p-4 pb-safe">
          <div className="mb-2.5 flex items-end justify-between">
            <div>
              <div className="text-[11px] font-medium text-slate-500">Total Bayar</div>
              {discount > 0 && (
                <div className="text-[11px] text-rose-600">Diskon -{formatRp(discount)}</div>
              )}
            </div>
            <div className="text-xl font-extrabold text-slate-900">{formatRp(grandTotal)}</div>
          </div>
          <button
            type="button"
            onClick={handleCompletePayment}
            className={`w-full rounded-2xl py-3.5 text-sm font-extrabold text-white shadow-sm transition active:scale-[0.98] ${
              paymentMethod === 'kasbon'
                ? 'bg-amber-600 hover:bg-amber-700'
                : 'bg-emerald-600 hover:bg-emerald-700'
            }`}
          >
            {paymentMethod === 'kasbon' ? 'Simpan sebagai Kasbon' : `Bayar Sekarang • ${formatRp(grandTotal)}`}
          </button>
        </div>
      )}
    </div>
  );

  return (
    <div className="mx-auto max-w-6xl px-3.5 pb-28 pt-3 sm:px-6 lg:pb-8">
      {/* Ringkasan Cepat Hari Ini */}
      <div className="mb-3 flex items-center justify-between gap-3 rounded-2xl bg-gradient-to-r from-emerald-600 to-emerald-700 px-4 py-3 text-white shadow-sm">
        <div>
          <div className="text-[11px] font-medium text-emerald-100">Penjualan Hari Ini</div>
          <div className="text-xl font-extrabold tracking-tight">{formatRp(todaySales)}</div>
        </div>
        <div className="rounded-xl bg-white/15 px-3 py-1.5 text-right backdrop-blur-sm">
          <div className="text-[10px] text-emerald-100">Transaksi</div>
          <div className="text-sm font-extrabold">{todayCount} struk</div>
        </div>
      </div>

      <div className="grid grid-cols-1 gap-4 lg:grid-cols-12">
        {/* Kolom Produk */}
        <div className="lg:col-span-7 xl:col-span-8">
          {/* Search Bar */}
          <div className="relative mb-2.5">
            <Search className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
            <input
              type="text"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Cari nama barang atau kode barcode..."
              className="w-full rounded-2xl border border-slate-200 bg-white py-2.5 pl-10 pr-9 text-sm text-slate-900 shadow-xs outline-none transition focus:border-emerald-500 focus:ring-2 focus:ring-emerald-100"
            />
            {search && (
              <button
                onClick={() => setSearch('')}
                className="absolute right-3 top-1/2 -translate-y-1/2 text-slate-400 hover:text-slate-700"
                aria-label="Hapus pencarian"
              >
                <X className="h-4 w-4" />
              </button>
            )}
          </div>

          {/* Filter Kategori */}
          <div className="no-scrollbar mb-3 flex gap-1.5 overflow-x-auto pb-1">
            {['Semua', ...PRODUCT_CATEGORIES].map((cat) => {
              const active = selectedCategory === cat;
              return (
                <button
                  key={cat}
                  onClick={() => setSelectedCategory(cat)}
                  className={`shrink-0 rounded-full border px-3 py-1.5 text-xs font-bold transition ${
                    active
                      ? 'border-emerald-600 bg-emerald-600 text-white shadow-xs'
                      : 'border-slate-200 bg-white text-slate-600 hover:bg-slate-50'
                  }`}
                >
                  {cat === 'Semua' ? 'Semua' : `${getCategoryEmoji(cat)} ${cat}`}
                </button>
              );
            })}
          </div>

          {/* Grid Produk */}
          {filteredProducts.length === 0 ? (
            <div className="rounded-3xl border border-dashed border-slate-300 bg-white px-6 py-12 text-center">
              <p className="text-sm font-bold text-slate-700">Barang tidak ditemukan</p>
              <p className="mt-1 text-xs text-slate-500">
                Coba kata kunci lain atau tambahkan barang baru di menu Produk.
              </p>
            </div>
          ) : (
            <div className="grid grid-cols-2 gap-2.5 sm:grid-cols-3 xl:grid-cols-4">
              {filteredProducts.map((product) => {
                const qtyInCart = cartQtyMap.get(product.id) || 0;
                const isOut = product.stock <= 0;
                const isLow = product.stock > 0 && product.stock <= product.minStock;
                return (
                  <button
                    key={product.id}
                    type="button"
                    onClick={() => addToCart(product)}
                    disabled={isOut}
                    className={`group relative flex flex-col justify-between rounded-2xl border p-3 text-left transition active:scale-[0.97] ${
                      isOut
                        ? 'cursor-not-allowed border-slate-200 bg-slate-100/80 opacity-65'
                        : qtyInCart > 0
                          ? 'border-emerald-500 bg-emerald-50/40 shadow-sm ring-1 ring-emerald-500/30'
                          : 'border-slate-200/80 bg-white shadow-xs hover:border-emerald-300 hover:shadow-sm'
                    }`}
                  >
                    {qtyInCart > 0 && (
                      <span className="absolute -right-1.5 -top-1.5 flex h-6 min-w-6 items-center justify-center rounded-full bg-emerald-600 px-1.5 text-[11px] font-extrabold text-white shadow">
                        {qtyInCart}
                      </span>
                    )}
                    <div>
                      <div className="mb-1.5 flex items-center justify-between gap-1">
                        <span className={`inline-flex items-center rounded-md border px-1.5 py-0.5 text-[10px] font-semibold ${getCategoryColor(product.category)}`}>
                          {getCategoryEmoji(product.category)}
                        </span>
                        <span
                          className={`rounded-full px-1.5 py-0.5 text-[10px] font-bold ${
                            isOut
                              ? 'bg-rose-100 text-rose-700'
                              : isLow
                                ? 'bg-amber-100 text-amber-800'
                                : 'bg-slate-100 text-slate-600'
                          }`}
                        >
                          {isOut ? 'Habis' : `Stok ${product.stock}`}
                        </span>
                      </div>
                      <h3 className="line-clamp-2 text-xs font-bold leading-snug text-slate-900">
                        {product.name}
                      </h3>
                    </div>
                    <div className="mt-2.5 flex items-baseline justify-between gap-1">
                      <span className="text-sm font-extrabold text-emerald-700">
                        {formatRp(product.sellPrice)}
                      </span>
                      <span className="text-[10px] text-slate-400">/{product.unit}</span>
                    </div>
                  </button>
                );
              })}
            </div>
          )}
        </div>

        {/* Panel Keranjang Desktop */}
        <div className="hidden lg:block lg:col-span-5 xl:col-span-4">
          <div className="sticky top-20">{renderCartPanel(false)}</div>
        </div>
      </div>

      {/* Floating Cart Bar (Mobile & Tablet) */}
      {cart.length > 0 && (
        <div className="fixed bottom-16 left-0 right-0 z-30 px-3.5 pb-2 lg:hidden">
          <button
            onClick={() => setIsCartOpen(true)}
            className="flex w-full items-center justify-between rounded-2xl bg-emerald-600 px-4 py-3 text-white shadow-lg shadow-emerald-900/20 transition active:scale-[0.98]"
          >
            <div className="flex items-center gap-2.5">
              <div className="relative flex h-9 w-9 items-center justify-center rounded-xl bg-white/20">
                <ShoppingCart className="h-4.5 w-4.5" />
                <span className="absolute -right-1 -top-1 flex h-4.5 min-w-4.5 items-center justify-center rounded-full bg-amber-400 px-1 text-[10px] font-extrabold text-slate-900">
                  {totalItems}
                </span>
              </div>
              <div className="text-left">
                <div className="text-[10px] font-medium text-emerald-100">{totalItems} barang</div>
                <div className="text-sm font-extrabold">{formatRp(grandTotal)}</div>
              </div>
            </div>
            <span className="rounded-xl bg-white px-3.5 py-1.5 text-xs font-extrabold text-emerald-700">
              Bayar →
            </span>
          </button>
        </div>
      )}

      {/* Modal Keranjang Mobile */}
      {isCartOpen && (
        <div className="fixed inset-0 z-50 flex items-end justify-center bg-slate-900/50 backdrop-blur-[2px] lg:hidden">
          <div className="w-full max-w-lg">{renderCartPanel(true)}</div>
        </div>
      )}
    </div>
  );
}
