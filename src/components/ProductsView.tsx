import { useMemo, useState } from 'react';
import {
  AlertTriangle,
  Package,
  Pencil,
  Plus,
  Search,
  Trash2,
  X,
} from 'lucide-react';
import type { Product, ProductCategory } from '../types';
import { PRODUCT_CATEGORIES, PRODUCT_UNITS } from '../types';
import { formatRp, getCategoryColor, getCategoryEmoji } from '../utils/format';

interface ProductsViewProps {
  products: Product[];
  onSaveProduct: (product: Omit<Product, 'id' | 'updatedAt'>, existingId?: string) => void;
  onDeleteProduct: (id: string) => void;
  onQuickRestock: (id: string, delta: number) => void;
}

interface ProductFormState {
  name: string;
  category: ProductCategory;
  barcode: string;
  unit: string;
  buyPrice: string;
  sellPrice: string;
  stock: string;
  minStock: string;
}

const EMPTY_FORM: ProductFormState = {
  name: '',
  category: 'Beras & Minyak',
  barcode: '',
  unit: 'pcs',
  buyPrice: '',
  sellPrice: '',
  stock: '10',
  minStock: '5',
};

export function ProductsView({
  products,
  onSaveProduct,
  onDeleteProduct,
  onQuickRestock,
}: ProductsViewProps) {
  const [search, setSearch] = useState('');
  const [filterMode, setFilterMode] = useState<'semua' | 'menipis' | 'habis'>('semua');
  const [isFormOpen, setIsFormOpen] = useState(false);
  const [editingId, setEditingId] = useState<string | undefined>(undefined);
  const [form, setForm] = useState<ProductFormState>(EMPTY_FORM);
  const [restockProduct, setRestockProduct] = useState<Product | null>(null);
  const [restockAmount, setRestockAmount] = useState('5');

  const stats = useMemo(() => {
    const low = products.filter((p) => p.stock > 0 && p.stock <= p.minStock).length;
    const out = products.filter((p) => p.stock <= 0).length;
    const assetValue = products.reduce((sum, p) => sum + p.buyPrice * Math.max(0, p.stock), 0);
    return { total: products.length, low, out, assetValue };
  }, [products]);

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    return products
      .filter((p) => {
        if (filterMode === 'menipis' && !(p.stock > 0 && p.stock <= p.minStock)) return false;
        if (filterMode === 'habis' && p.stock > 0) return false;
        if (!q) return true;
        return (
          p.name.toLowerCase().includes(q) ||
          p.barcode.toLowerCase().includes(q) ||
          p.category.toLowerCase().includes(q)
        );
      })
      .sort((a, b) => a.name.localeCompare(b.name));
  }, [products, search, filterMode]);

  const openAdd = () => {
    setEditingId(undefined);
    setForm(EMPTY_FORM);
    setIsFormOpen(true);
  };

  const openEdit = (p: Product) => {
    setEditingId(p.id);
    setForm({
      name: p.name,
      category: p.category,
      barcode: p.barcode,
      unit: p.unit,
      buyPrice: String(p.buyPrice),
      sellPrice: String(p.sellPrice),
      stock: String(p.stock),
      minStock: String(p.minStock),
    });
    setIsFormOpen(true);
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!form.name.trim()) return;
    const buyPrice = Math.max(0, Number(form.buyPrice) || 0);
    const sellPrice = Math.max(0, Number(form.sellPrice) || 0);
    onSaveProduct(
      {
        name: form.name.trim(),
        category: form.category,
        barcode: form.barcode.trim(),
        unit: form.unit || 'pcs',
        buyPrice,
        sellPrice,
        stock: Math.max(0, Number(form.stock) || 0),
        minStock: Math.max(0, Number(form.minStock) || 0),
      },
      editingId
    );
    setIsFormOpen(false);
  };

  const marginPreview = (Number(form.sellPrice) || 0) - (Number(form.buyPrice) || 0);

  return (
    <div className="mx-auto max-w-5xl px-3.5 pb-24 pt-3 sm:px-6 lg:pb-8">
      {/* Header Stats */}
      <div className="mb-3 grid grid-cols-3 gap-2 sm:gap-3">
        <div className="rounded-2xl border border-slate-200/80 bg-white p-3 shadow-xs">
          <div className="text-[10px] font-semibold uppercase tracking-wide text-slate-500">Total Barang</div>
          <div className="mt-0.5 text-lg font-extrabold text-slate-900">{stats.total}</div>
        </div>
        <div className="rounded-2xl border border-amber-200 bg-amber-50/60 p-3 shadow-xs">
          <div className="text-[10px] font-semibold uppercase tracking-wide text-amber-700">Stok Menipis</div>
          <div className="mt-0.5 text-lg font-extrabold text-amber-800">{stats.low + stats.out}</div>
        </div>
        <div className="rounded-2xl border border-emerald-200 bg-emerald-50/60 p-3 shadow-xs">
          <div className="text-[10px] font-semibold uppercase tracking-wide text-emerald-700">Nilai Stok</div>
          <div className="mt-0.5 truncate text-sm font-extrabold text-emerald-800 sm:text-lg">
            {formatRp(stats.assetValue)}
          </div>
        </div>
      </div>

      {/* Toolbar */}
      <div className="mb-3 flex flex-col gap-2 sm:flex-row sm:items-center">
        <div className="relative flex-1">
          <Search className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
          <input
            type="text"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Cari barang, kategori, atau barcode..."
            className="w-full rounded-2xl border border-slate-200 bg-white py-2.5 pl-10 pr-4 text-sm outline-none focus:border-emerald-500 focus:ring-2 focus:ring-emerald-100"
          />
        </div>
        <button
          onClick={openAdd}
          className="inline-flex shrink-0 items-center justify-center gap-1.5 rounded-2xl bg-emerald-600 px-4 py-2.5 text-sm font-bold text-white shadow-sm transition hover:bg-emerald-700 active:scale-[0.98]"
        >
          <Plus className="h-4 w-4" />
          <span>Tambah Barang</span>
        </button>
      </div>

      {/* Filter Chips */}
      <div className="mb-3 flex gap-1.5">
        {(
          [
            { id: 'semua', label: `Semua (${products.length})` },
            { id: 'menipis', label: `Menipis (${stats.low})` },
            { id: 'habis', label: `Habis (${stats.out})` },
          ] as const
        ).map((tab) => (
          <button
            key={tab.id}
            onClick={() => setFilterMode(tab.id)}
            className={`rounded-full border px-3 py-1.5 text-xs font-bold transition ${
              filterMode === tab.id
                ? 'border-slate-900 bg-slate-900 text-white'
                : 'border-slate-200 bg-white text-slate-600 hover:bg-slate-50'
            }`}
          >
            {tab.label}
          </button>
        ))}
      </div>

      {/* List Produk */}
      {filtered.length === 0 ? (
        <div className="rounded-3xl border border-dashed border-slate-300 bg-white px-6 py-12 text-center">
          <Package className="mx-auto mb-2 h-8 w-8 text-slate-300" />
          <p className="text-sm font-bold text-slate-700">Belum ada barang di filter ini</p>
          <p className="mt-1 text-xs text-slate-500">Tap tombol "Tambah Barang" untuk mulai mencatat stok.</p>
        </div>
      ) : (
        <div className="grid grid-cols-1 gap-2.5 sm:grid-cols-2">
          {filtered.map((p) => {
            const margin = p.sellPrice - p.buyPrice;
            const isOut = p.stock <= 0;
            const isLow = p.stock > 0 && p.stock <= p.minStock;
            return (
              <div
                key={p.id}
                className="flex flex-col justify-between rounded-2xl border border-slate-200/80 bg-white p-3.5 shadow-xs"
              >
                <div className="flex items-start justify-between gap-2">
                  <div className="min-w-0">
                    <div className="mb-1 flex flex-wrap items-center gap-1.5">
                      <span className={`rounded-md border px-1.5 py-0.5 text-[10px] font-bold ${getCategoryColor(p.category)}`}>
                        {getCategoryEmoji(p.category)} {p.category}
                      </span>
                      {(isOut || isLow) && (
                        <span className={`inline-flex items-center gap-0.5 rounded-full px-1.5 py-0.5 text-[10px] font-bold ${isOut ? 'bg-rose-100 text-rose-700' : 'bg-amber-100 text-amber-800'}`}>
                          <AlertTriangle className="h-3 w-3" />
                          {isOut ? 'Habis' : 'Menipis'}
                        </span>
                      )}
                    </div>
                    <h3 className="text-sm font-bold text-slate-900">{p.name}</h3>
                    {p.barcode && <p className="text-[10px] text-slate-400">Kode: {p.barcode}</p>}
                  </div>
                  <div className="text-right shrink-0">
                    <div className="text-sm font-extrabold text-emerald-700">{formatRp(p.sellPrice)}</div>
                    <div className="text-[10px] text-slate-500">Modal {formatRp(p.buyPrice)}</div>
                  </div>
                </div>

                <div className="mt-3 flex items-center justify-between border-t border-slate-100 pt-2.5">
                  <div className="text-xs">
                    <span className="text-slate-500">Stok: </span>
                    <span className={`font-extrabold ${isOut ? 'text-rose-600' : isLow ? 'text-amber-700' : 'text-slate-900'}`}>
                      {p.stock} {p.unit}
                    </span>
                    <span className="ml-2 text-[10px] font-semibold text-emerald-600">
                      (+{formatRp(margin)}/{p.unit})
                    </span>
                  </div>
                  <div className="flex items-center gap-1">
                    <button
                      onClick={() => {
                        setRestockProduct(p);
                        setRestockAmount('5');
                      }}
                      className="rounded-lg bg-emerald-50 px-2.5 py-1.5 text-[11px] font-bold text-emerald-700 transition hover:bg-emerald-100"
                    >
                      + Restok
                    </button>
                    <button
                      onClick={() => openEdit(p)}
                      className="flex h-7 w-7 items-center justify-center rounded-lg text-slate-500 transition hover:bg-slate-100 hover:text-slate-900"
                      aria-label="Edit barang"
                    >
                      <Pencil className="h-3.5 w-3.5" />
                    </button>
                    <button
                      onClick={() => {
                        if (confirm(`Hapus barang "${p.name}"?`)) {
                          onDeleteProduct(p.id);
                        }
                      }}
                      className="flex h-7 w-7 items-center justify-center rounded-lg text-rose-500 transition hover:bg-rose-50"
                      aria-label="Hapus barang"
                    >
                      <Trash2 className="h-3.5 w-3.5" />
                    </button>
                  </div>
                </div>
              </div>
            );
          })}
        </div>
      )}

      {/* Modal Form Tambah/Edit Barang */}
      {isFormOpen && (
        <div className="fixed inset-0 z-50 flex items-end justify-center bg-slate-900/50 backdrop-blur-[2px] sm:items-center sm:p-4">
          <form
            onSubmit={handleSubmit}
            className="flex max-h-[92vh] w-full max-w-md flex-col overflow-hidden rounded-t-3xl bg-white shadow-2xl sm:rounded-3xl"
          >
            <div className="flex items-center justify-between border-b border-slate-100 px-5 py-4">
              <h3 className="text-base font-bold text-slate-900">
                {editingId ? 'Edit Barang' : 'Tambah Barang Baru'}
              </h3>
              <button
                type="button"
                onClick={() => setIsFormOpen(false)}
                className="flex h-8 w-8 items-center justify-center rounded-full text-slate-400 hover:bg-slate-100"
              >
                <X className="h-5 w-5" />
              </button>
            </div>

            <div className="space-y-3 overflow-y-auto px-5 py-4">
              <div>
                <label className="mb-1 block text-xs font-semibold text-slate-700">Nama Barang *</label>
                <input
                  type="text"
                  required
                  value={form.name}
                  onChange={(e) => setForm({ ...form, name: e.target.value })}
                  placeholder="Contoh: Indomie Goreng Original"
                  className="w-full rounded-xl border border-slate-200 px-3 py-2.5 text-sm outline-none focus:border-emerald-500 focus:ring-2 focus:ring-emerald-100"
                />
              </div>

              <div className="grid grid-cols-2 gap-2.5">
                <div>
                  <label className="mb-1 block text-xs font-semibold text-slate-700">Kategori</label>
                  <select
                    value={form.category}
                    onChange={(e) => setForm({ ...form, category: e.target.value as ProductCategory })}
                    className="w-full rounded-xl border border-slate-200 bg-white px-3 py-2.5 text-sm outline-none focus:border-emerald-500"
                  >
                    {PRODUCT_CATEGORIES.map((c) => (
                      <option key={c} value={c}>
                        {c}
                      </option>
                    ))}
                  </select>
                </div>
                <div>
                  <label className="mb-1 block text-xs font-semibold text-slate-700">Satuan</label>
                  <select
                    value={form.unit}
                    onChange={(e) => setForm({ ...form, unit: e.target.value })}
                    className="w-full rounded-xl border border-slate-200 bg-white px-3 py-2.5 text-sm outline-none focus:border-emerald-500"
                  >
                    {PRODUCT_UNITS.map((u) => (
                      <option key={u} value={u}>
                        {u}
                      </option>
                    ))}
                  </select>
                </div>
              </div>

              <div className="grid grid-cols-2 gap-2.5">
                <div>
                  <label className="mb-1 block text-xs font-semibold text-slate-700">Harga Modal (Rp)</label>
                  <input
                    type="number"
                    min={0}
                    inputMode="numeric"
                    value={form.buyPrice}
                    onChange={(e) => setForm({ ...form, buyPrice: e.target.value })}
                    placeholder="2800"
                    className="w-full rounded-xl border border-slate-200 px-3 py-2.5 text-sm outline-none focus:border-emerald-500"
                  />
                </div>
                <div>
                  <label className="mb-1 block text-xs font-semibold text-slate-700">Harga Jual (Rp) *</label>
                  <input
                    type="number"
                    min={0}
                    required
                    inputMode="numeric"
                    value={form.sellPrice}
                    onChange={(e) => setForm({ ...form, sellPrice: e.target.value })}
                    placeholder="3500"
                    className="w-full rounded-xl border border-slate-200 px-3 py-2.5 text-sm font-bold outline-none focus:border-emerald-500"
                  />
                </div>
              </div>

              {(form.buyPrice || form.sellPrice) && (
                <div className={`rounded-xl px-3 py-2 text-xs font-bold ${marginPreview >= 0 ? 'bg-emerald-50 text-emerald-700' : 'bg-rose-50 text-rose-700'}`}>
                  Estimasi untung per {form.unit}: {formatRp(marginPreview)}
                </div>
              )}

              <div className="grid grid-cols-2 gap-2.5">
                <div>
                  <label className="mb-1 block text-xs font-semibold text-slate-700">Stok Sekarang</label>
                  <input
                    type="number"
                    min={0}
                    inputMode="numeric"
                    value={form.stock}
                    onChange={(e) => setForm({ ...form, stock: e.target.value })}
                    className="w-full rounded-xl border border-slate-200 px-3 py-2.5 text-sm outline-none focus:border-emerald-500"
                  />
                </div>
                <div>
                  <label className="mb-1 block text-xs font-semibold text-slate-700">Batas Menipis</label>
                  <input
                    type="number"
                    min={0}
                    inputMode="numeric"
                    value={form.minStock}
                    onChange={(e) => setForm({ ...form, minStock: e.target.value })}
                    className="w-full rounded-xl border border-slate-200 px-3 py-2.5 text-sm outline-none focus:border-emerald-500"
                  />
                </div>
              </div>

              <div>
                <label className="mb-1 block text-xs font-semibold text-slate-700">Kode / Barcode (Opsional)</label>
                <input
                  type="text"
                  value={form.barcode}
                  onChange={(e) => setForm({ ...form, barcode: e.target.value })}
                  placeholder="Contoh: 089686010947"
                  className="w-full rounded-xl border border-slate-200 px-3 py-2.5 text-sm outline-none focus:border-emerald-500"
                />
              </div>
            </div>

            <div className="border-t border-slate-100 p-4 pb-safe">
              <button
                type="submit"
                className="w-full rounded-2xl bg-emerald-600 py-3 text-sm font-extrabold text-white shadow-sm transition hover:bg-emerald-700"
              >
                {editingId ? 'Simpan Perubahan' : 'Simpan Barang'}
              </button>
            </div>
          </form>
        </div>
      )}

      {/* Modal Quick Restok */}
      {restockProduct && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/50 p-4 backdrop-blur-[2px]">
          <div className="w-full max-w-xs rounded-3xl bg-white p-5 shadow-2xl">
            <h3 className="text-base font-bold text-slate-900">Tambah Stok</h3>
            <p className="mt-0.5 text-xs text-slate-500">
              {restockProduct.name} (Sekarang: {restockProduct.stock} {restockProduct.unit})
            </p>
            <input
              type="number"
              min={1}
              inputMode="numeric"
              value={restockAmount}
              onChange={(e) => setRestockAmount(e.target.value)}
              className="mt-3 w-full rounded-xl border border-slate-200 px-3 py-2.5 text-center text-lg font-extrabold outline-none focus:border-emerald-500"
            />
            <div className="mt-2 flex justify-center gap-1.5">
              {[5, 10, 20, 50].map((n) => (
                <button
                  key={n}
                  type="button"
                  onClick={() => setRestockAmount(String(n))}
                  className="rounded-lg border border-slate-200 px-2.5 py-1 text-xs font-bold text-slate-700 hover:bg-emerald-50 hover:text-emerald-700"
                >
                  +{n}
                </button>
              ))}
            </div>
            <div className="mt-4 grid grid-cols-2 gap-2">
              <button
                onClick={() => setRestockProduct(null)}
                className="rounded-xl bg-slate-100 py-2.5 text-xs font-bold text-slate-700"
              >
                Batal
              </button>
              <button
                onClick={() => {
                  const qty = Math.max(1, Number(restockAmount) || 0);
                  onQuickRestock(restockProduct.id, qty);
                  setRestockProduct(null);
                }}
                className="rounded-xl bg-emerald-600 py-2.5 text-xs font-bold text-white"
              >
                Simpan Stok
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
