import { useMemo, useState } from 'react';
import {
  ArrowDownLeft,
  ArrowUpRight,
  BookOpen,
  History,
  MessageCircle,
  Plus,
  Search,
  Trash2,
  UserPlus,
  X,
} from 'lucide-react';
import type { KasbonCustomer, KasbonLog, WarungSettings } from '../types';
import {
  buildKasbonReminderText,
  buildWaUrl,
  formatDateTime,
  formatRp,
} from '../utils/format';

interface KasbonViewProps {
  customers: KasbonCustomer[];
  kasbonLogs: KasbonLog[];
  settings: WarungSettings;
  onAddCustomer: (data: { name: string; phone: string; address: string }) => void;
  onDeleteCustomer: (id: string) => void;
  onRecordKasbonEntry: (params: {
    customerId: string;
    type: 'utang' | 'bayar';
    amount: number;
    note: string;
  }) => void;
}

export function KasbonView({
  customers,
  kasbonLogs,
  settings,
  onAddCustomer,
  onDeleteCustomer,
  onRecordKasbonEntry,
}: KasbonViewProps) {
  const [search, setSearch] = useState('');
  const [isAddOpen, setIsAddOpen] = useState(false);
  const [newName, setNewName] = useState('');
  const [newPhone, setNewPhone] = useState('');
  const [newAddress, setNewAddress] = useState('');

  const [entryModal, setEntryModal] = useState<{
    customer: KasbonCustomer;
    type: 'utang' | 'bayar';
  } | null>(null);
  const [entryAmount, setEntryAmount] = useState('');
  const [entryNote, setEntryNote] = useState('');

  const [historyCustomer, setHistoryCustomer] = useState<KasbonCustomer | null>(null);

  const summary = useMemo(() => {
    const totalDebt = customers.reduce((sum, c) => sum + Math.max(0, c.totalDebt), 0);
    const activeDebtors = customers.filter((c) => c.totalDebt > 0).length;
    return { totalDebt, activeDebtors };
  }, [customers]);

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    return customers
      .filter((c) => {
        if (!q) return true;
        return (
          c.name.toLowerCase().includes(q) ||
          c.phone.toLowerCase().includes(q) ||
          c.address.toLowerCase().includes(q)
        );
      })
      .sort((a, b) => b.totalDebt - a.totalDebt);
  }, [customers, search]);

  const selectedLogs = useMemo(() => {
    if (!historyCustomer) return [];
    return kasbonLogs
      .filter((l) => l.customerId === historyCustomer.id)
      .sort((a, b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime());
  }, [historyCustomer, kasbonLogs]);

  const handleAddSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!newName.trim()) return;
    onAddCustomer({
      name: newName.trim(),
      phone: newPhone.trim(),
      address: newAddress.trim(),
    });
    setNewName('');
    setNewPhone('');
    setNewAddress('');
    setIsAddOpen(false);
  };

  const handleEntrySubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!entryModal) return;
    const amt = Math.max(0, Number(entryAmount) || 0);
    if (amt <= 0) return;
    onRecordKasbonEntry({
      customerId: entryModal.customer.id,
      type: entryModal.type,
      amount: amt,
      note:
        entryNote.trim() ||
        (entryModal.type === 'bayar' ? 'Pembayaran cicilan/lunas' : 'Tambah kasbon manual'),
    });
    setEntryModal(null);
    setEntryAmount('');
    setEntryNote('');
  };

  const handleRemindWa = (customer: KasbonCustomer) => {
    const msg = buildKasbonReminderText(customer.name, customer.totalDebt, settings);
    window.open(buildWaUrl(msg, customer.phone), '_blank', 'noopener,noreferrer');
  };

  return (
    <div className="mx-auto max-w-4xl px-3.5 pb-24 pt-3 sm:px-6 lg:pb-8">
      {/* Ringkasan Kasbon */}
      <div className="mb-3 rounded-2xl bg-gradient-to-r from-amber-500 to-amber-600 px-4 py-3.5 text-white shadow-sm">
        <div className="flex items-center justify-between gap-3">
          <div>
            <div className="text-[11px] font-medium text-amber-100">Total Piutang Kasbon</div>
            <div className="text-2xl font-extrabold tracking-tight">{formatRp(summary.totalDebt)}</div>
          </div>
          <div className="rounded-xl bg-white/20 px-3 py-1.5 text-right backdrop-blur-sm">
            <div className="text-[10px] text-amber-100">Belum Lunas</div>
            <div className="text-sm font-extrabold">{summary.activeDebtors} orang</div>
          </div>
        </div>
      </div>

      {/* Toolbar */}
      <div className="mb-3 flex flex-col gap-2 sm:flex-row">
        <div className="relative flex-1">
          <Search className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
          <input
            type="text"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Cari nama atau nomor pelanggan..."
            className="w-full rounded-2xl border border-slate-200 bg-white py-2.5 pl-10 pr-4 text-sm outline-none focus:border-amber-500 focus:ring-2 focus:ring-amber-100"
          />
        </div>
        <button
          onClick={() => setIsAddOpen(true)}
          className="inline-flex shrink-0 items-center justify-center gap-1.5 rounded-2xl bg-amber-600 px-4 py-2.5 text-sm font-bold text-white shadow-sm transition hover:bg-amber-700 active:scale-[0.98]"
        >
          <UserPlus className="h-4 w-4" />
          <span>Tambah Pelanggan</span>
        </button>
      </div>

      {/* Daftar Pelanggan */}
      {filtered.length === 0 ? (
        <div className="rounded-3xl border border-dashed border-slate-300 bg-white px-6 py-12 text-center">
          <BookOpen className="mx-auto mb-2 h-8 w-8 text-slate-300" />
          <p className="text-sm font-bold text-slate-700">Belum ada catatan pelanggan kasbon</p>
          <p className="mt-1 text-xs text-slate-500">
            Tambahkan pelanggan di sini atau pilih metode bayar "Kasbon" saat transaksi di Kasir.
          </p>
        </div>
      ) : (
        <div className="space-y-2.5">
          {filtered.map((customer) => {
            const hasDebt = customer.totalDebt > 0;
            return (
              <div
                key={customer.id}
                className="rounded-2xl border border-slate-200/80 bg-white p-4 shadow-xs"
              >
                <div className="flex items-start justify-between gap-3">
                  <div className="min-w-0">
                    <div className="flex items-center gap-2">
                      <h3 className="truncate text-sm font-extrabold text-slate-900">{customer.name}</h3>
                      <span
                        className={`rounded-full px-2 py-0.5 text-[10px] font-bold ${
                          hasDebt
                            ? 'bg-amber-100 text-amber-800'
                            : 'bg-emerald-100 text-emerald-700'
                        }`}
                      >
                        {hasDebt ? 'Belum Lunas' : 'Lunas'}
                      </span>
                    </div>
                    <p className="mt-0.5 text-xs text-slate-500">
                      {customer.phone || 'Tanpa nomor HP'}
                      {customer.address ? ` • ${customer.address}` : ''}
                    </p>
                  </div>
                  <div className="text-right shrink-0">
                    <div className="text-[10px] font-medium text-slate-400">Sisa Kasbon</div>
                    <div className={`text-base font-extrabold ${hasDebt ? 'text-amber-700' : 'text-emerald-700'}`}>
                      {formatRp(customer.totalDebt)}
                    </div>
                  </div>
                </div>

                <div className="mt-3 flex flex-wrap items-center gap-1.5 border-t border-slate-100 pt-3">
                  {hasDebt && (
                    <button
                      onClick={() => {
                        setEntryModal({ customer, type: 'bayar' });
                        setEntryAmount(String(customer.totalDebt));
                        setEntryNote('');
                      }}
                      className="inline-flex items-center gap-1 rounded-xl bg-emerald-600 px-3 py-1.5 text-xs font-bold text-white hover:bg-emerald-700"
                    >
                      <ArrowDownLeft className="h-3.5 w-3.5" />
                      Catat Bayar
                    </button>
                  )}
                  <button
                    onClick={() => {
                      setEntryModal({ customer, type: 'utang' });
                      setEntryAmount('');
                      setEntryNote('');
                    }}
                    className="inline-flex items-center gap-1 rounded-xl bg-amber-50 px-3 py-1.5 text-xs font-bold text-amber-800 hover:bg-amber-100"
                  >
                    <Plus className="h-3.5 w-3.5" />
                    Tambah Utang
                  </button>
                  {hasDebt && (
                    <button
                      onClick={() => handleRemindWa(customer)}
                      className="inline-flex items-center gap-1 rounded-xl border border-emerald-200 bg-white px-3 py-1.5 text-xs font-bold text-emerald-700 hover:bg-emerald-50"
                    >
                      <MessageCircle className="h-3.5 w-3.5" />
                      Tagih WA
                    </button>
                  )}
                  <button
                    onClick={() => setHistoryCustomer(customer)}
                    className="inline-flex items-center gap-1 rounded-xl bg-slate-100 px-3 py-1.5 text-xs font-bold text-slate-700 hover:bg-slate-200"
                  >
                    <History className="h-3.5 w-3.5" />
                    Riwayat
                  </button>
                  <button
                    onClick={() => {
                      if (confirm(`Hapus pelanggan "${customer.name}" beserta riwayatnya?`)) {
                        onDeleteCustomer(customer.id);
                      }
                    }}
                    className="ml-auto flex h-8 w-8 items-center justify-center rounded-xl text-rose-500 hover:bg-rose-50"
                    aria-label="Hapus pelanggan"
                  >
                    <Trash2 className="h-3.5 w-3.5" />
                  </button>
                </div>
              </div>
            );
          })}
        </div>
      )}

      {/* Modal Tambah Pelanggan */}
      {isAddOpen && (
        <div className="fixed inset-0 z-50 flex items-end justify-center bg-slate-900/50 backdrop-blur-[2px] sm:items-center sm:p-4">
          <form
            onSubmit={handleAddSubmit}
            className="w-full max-w-md rounded-t-3xl bg-white p-5 shadow-2xl sm:rounded-3xl"
          >
            <div className="mb-3 flex items-center justify-between">
              <h3 className="text-base font-bold text-slate-900">Tambah Pelanggan</h3>
              <button type="button" onClick={() => setIsAddOpen(false)} className="text-slate-400">
                <X className="h-5 w-5" />
              </button>
            </div>
            <div className="space-y-3">
              <div>
                <label className="mb-1 block text-xs font-semibold text-slate-700">Nama Pelanggan *</label>
                <input
                  type="text"
                  required
                  value={newName}
                  onChange={(e) => setNewName(e.target.value)}
                  placeholder="Contoh: Bu Ani"
                  className="w-full rounded-xl border border-slate-200 px-3 py-2.5 text-sm outline-none focus:border-amber-500"
                />
              </div>
              <div>
                <label className="mb-1 block text-xs font-semibold text-slate-700">No. HP / WhatsApp</label>
                <input
                  type="tel"
                  value={newPhone}
                  onChange={(e) => setNewPhone(e.target.value)}
                  placeholder="0812xxxxxxxx"
                  className="w-full rounded-xl border border-slate-200 px-3 py-2.5 text-sm outline-none focus:border-amber-500"
                />
              </div>
              <div>
                <label className="mb-1 block text-xs font-semibold text-slate-700">Alamat / Catatan</label>
                <input
                  type="text"
                  value={newAddress}
                  onChange={(e) => setNewAddress(e.target.value)}
                  placeholder="Contoh: Sebelah Mushola"
                  className="w-full rounded-xl border border-slate-200 px-3 py-2.5 text-sm outline-none focus:border-amber-500"
                />
              </div>
            </div>
            <button
              type="submit"
              className="mt-4 w-full rounded-2xl bg-amber-600 py-3 text-sm font-extrabold text-white hover:bg-amber-700"
            >
              Simpan Pelanggan
            </button>
          </form>
        </div>
      )}

      {/* Modal Catat Bayar / Tambah Utang */}
      {entryModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/50 p-4 backdrop-blur-[2px]">
          <form onSubmit={handleEntrySubmit} className="w-full max-w-sm rounded-3xl bg-white p-5 shadow-2xl">
            <div className="mb-2 flex items-center justify-between">
              <h3 className="text-base font-bold text-slate-900">
                {entryModal.type === 'bayar' ? 'Catat Pembayaran Kasbon' : 'Tambah Utang Manual'}
              </h3>
              <button type="button" onClick={() => setEntryModal(null)} className="text-slate-400">
                <X className="h-5 w-5" />
              </button>
            </div>
            <p className="text-xs text-slate-500">
              {entryModal.customer.name} • Sisa saat ini:{' '}
              <span className="font-bold text-amber-700">{formatRp(entryModal.customer.totalDebt)}</span>
            </p>
            <div className="mt-3 space-y-3">
              <div>
                <label className="mb-1 block text-xs font-semibold text-slate-700">Nominal (Rp) *</label>
                <input
                  type="number"
                  min={1}
                  required
                  inputMode="numeric"
                  value={entryAmount}
                  onChange={(e) => setEntryAmount(e.target.value)}
                  className="w-full rounded-xl border border-slate-200 px-3 py-2.5 text-base font-extrabold outline-none focus:border-emerald-500"
                />
                {entryModal.type === 'bayar' && entryModal.customer.totalDebt > 0 && (
                  <div className="mt-1.5 flex gap-1.5">
                    <button
                      type="button"
                      onClick={() => setEntryAmount(String(entryModal.customer.totalDebt))}
                      className="rounded-lg bg-emerald-50 px-2.5 py-1 text-[11px] font-bold text-emerald-700"
                    >
                      Lunas ({formatRp(entryModal.customer.totalDebt)})
                    </button>
                    <button
                      type="button"
                      onClick={() =>
                        setEntryAmount(String(Math.round(entryModal.customer.totalDebt / 2)))
                      }
                      className="rounded-lg bg-slate-100 px-2.5 py-1 text-[11px] font-bold text-slate-700"
                    >
                      Setengah
                    </button>
                  </div>
                )}
              </div>
              <div>
                <label className="mb-1 block text-xs font-semibold text-slate-700">Catatan</label>
                <input
                  type="text"
                  value={entryNote}
                  onChange={(e) => setEntryNote(e.target.value)}
                  placeholder="Contoh: Bayar tunai / ambil telur"
                  className="w-full rounded-xl border border-slate-200 px-3 py-2.5 text-sm outline-none focus:border-emerald-500"
                />
              </div>
            </div>
            <button
              type="submit"
              className={`mt-4 w-full rounded-2xl py-3 text-sm font-extrabold text-white ${
                entryModal.type === 'bayar'
                  ? 'bg-emerald-600 hover:bg-emerald-700'
                  : 'bg-amber-600 hover:bg-amber-700'
              }`}
            >
              Simpan Catatan
            </button>
          </form>
        </div>
      )}

      {/* Modal Riwayat Kasbon */}
      {historyCustomer && (
        <div className="fixed inset-0 z-50 flex items-end justify-center bg-slate-900/50 backdrop-blur-[2px] sm:items-center sm:p-4">
          <div className="flex max-h-[85vh] w-full max-w-md flex-col overflow-hidden rounded-t-3xl bg-white shadow-2xl sm:rounded-3xl">
            <div className="flex items-center justify-between border-b border-slate-100 px-5 py-4">
              <div>
                <h3 className="text-base font-bold text-slate-900">Riwayat {historyCustomer.name}</h3>
                <p className="text-xs text-amber-700 font-semibold">
                  Sisa utang: {formatRp(historyCustomer.totalDebt)}
                </p>
              </div>
              <button onClick={() => setHistoryCustomer(null)} className="text-slate-400 hover:text-slate-700">
                <X className="h-5 w-5" />
              </button>
            </div>
            <div className="flex-1 overflow-y-auto p-4 space-y-2">
              {selectedLogs.length === 0 ? (
                <p className="py-8 text-center text-xs text-slate-500">Belum ada riwayat mutasi.</p>
              ) : (
                selectedLogs.map((log) => (
                  <div
                    key={log.id}
                    className="flex items-center justify-between rounded-2xl border border-slate-100 bg-slate-50 px-3.5 py-2.5"
                  >
                    <div className="flex items-center gap-2.5">
                      <div
                        className={`flex h-8 w-8 items-center justify-center rounded-xl ${
                          log.type === 'bayar'
                            ? 'bg-emerald-100 text-emerald-700'
                            : 'bg-amber-100 text-amber-700'
                        }`}
                      >
                        {log.type === 'bayar' ? (
                          <ArrowDownLeft className="h-4 w-4" />
                        ) : (
                          <ArrowUpRight className="h-4 w-4" />
                        )}
                      </div>
                      <div>
                        <div className="text-xs font-bold text-slate-900">{log.note}</div>
                        <div className="text-[10px] text-slate-500">{formatDateTime(log.createdAt)}</div>
                      </div>
                    </div>
                    <div
                      className={`text-xs font-extrabold ${
                        log.type === 'bayar' ? 'text-emerald-700' : 'text-amber-700'
                      }`}
                    >
                      {log.type === 'bayar' ? '-' : '+'}
                      {formatRp(log.amount)}
                    </div>
                  </div>
                ))
              )}
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
