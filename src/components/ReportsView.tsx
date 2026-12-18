import { useMemo, useState } from 'react';
import {
  Award,
  Download,
  Receipt,
  Trash2,
  TrendingUp,
} from 'lucide-react';
import type { PaymentMethod, Transaction, WarungSettings } from '../types';
import {
  downloadFile,
  formatDateTime,
  formatDayLabel,
  formatRp,
  formatRpCompact,
  getPaymentLabel,
  isSameDay,
  transactionsToCsv,
} from '../utils/format';

interface ReportsViewProps {
  transactions: Transaction[];
  settings: WarungSettings;
  onViewReceipt: (tx: Transaction) => void;
  onDeleteTransaction: (txId: string, restoreStock: boolean) => void;
  onNotify: (text: string, type?: 'success' | 'error' | 'info') => void;
}

type PeriodId = 'hari_ini' | '7_hari' | '30_hari' | 'semua';

export function ReportsView({
  transactions,
  settings,
  onViewReceipt,
  onDeleteTransaction,
  onNotify,
}: ReportsViewProps) {
  const [period, setPeriod] = useState<PeriodId>('7_hari');

  const filteredTx = useMemo(() => {
    const now = new Date();
    const startOfToday = new Date(now.getFullYear(), now.getMonth(), now.getDate()).getTime();
    return transactions
      .filter((tx) => {
        const ts = new Date(tx.createdAt).getTime();
        if (period === 'hari_ini') return ts >= startOfToday;
        if (period === '7_hari') return ts >= startOfToday - 6 * 86400000;
        if (period === '30_hari') return ts >= startOfToday - 29 * 86400000;
        return true;
      })
      .sort((a, b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime());
  }, [transactions, period]);

  const metrics = useMemo(() => {
    let omzet = 0;
    let profit = 0;
    let kasbon = 0;
    const byMethod: Record<PaymentMethod, number> = {
      tunai: 0,
      qris: 0,
      transfer: 0,
      kasbon: 0,
    };
    const topMap = new Map<string, { name: string; qty: number; revenue: number }>();

    for (const tx of filteredTx) {
      omzet += tx.total;
      profit += tx.profit;
      byMethod[tx.paymentMethod] += tx.total;
      if (tx.paymentMethod === 'kasbon') kasbon += tx.total;
      for (const item of tx.items) {
        const cur = topMap.get(item.name) || { name: item.name, qty: 0, revenue: 0 };
        cur.qty += item.qty;
        cur.revenue += item.subtotal;
        topMap.set(item.name, cur);
      }
    }

    const topProducts = Array.from(topMap.values())
      .sort((a, b) => b.revenue - a.revenue)
      .slice(0, 5);

    return { omzet, profit, count: filteredTx.length, kasbon, byMethod, topProducts };
  }, [filteredTx]);

  // Grafik 7 hari terakhir
  const chartDays = useMemo(() => {
    const days: { label: string; total: number; isToday: boolean }[] = [];
    const today = new Date();
    for (let i = 6; i >= 0; i--) {
      const d = new Date(today);
      d.setDate(today.getDate() - i);
      const total = transactions
        .filter((tx) => isSameDay(new Date(tx.createdAt), d))
        .reduce((sum, tx) => sum + tx.total, 0);
      days.push({ label: formatDayLabel(d), total, isToday: i === 0 });
    }
    return days;
  }, [transactions]);

  const maxChartVal = Math.max(1, ...chartDays.map((d) => d.total));
  const todaySales = chartDays[chartDays.length - 1]?.total || 0;
  const targetPct = Math.min(100, Math.round((todaySales / Math.max(1, settings.dailyTarget)) * 100));

  const handleExportCsv = () => {
    if (filteredTx.length === 0) {
      onNotify('Tidak ada transaksi untuk diekspor.', 'info');
      return;
    }
    const csv = transactionsToCsv(filteredTx);
    downloadFile(`laporan-${period}-${new Date().toISOString().slice(0, 10)}.csv`, csv, 'text/csv;charset=utf-8;');
    onNotify('Laporan CSV berhasil diunduh!', 'success');
  };

  return (
    <div className="mx-auto max-w-5xl px-3.5 pb-24 pt-3 sm:px-6 lg:pb-8">
      {/* Filter Periode & Export */}
      <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
        <div className="flex gap-1.5 overflow-x-auto no-scrollbar">
          {(
            [
              { id: 'hari_ini', label: 'Hari Ini' },
              { id: '7_hari', label: '7 Hari' },
              { id: '30_hari', label: '30 Hari' },
              { id: 'semua', label: 'Semua' },
            ] as const
          ).map((p) => (
            <button
              key={p.id}
              onClick={() => setPeriod(p.id)}
              className={`shrink-0 rounded-full border px-3 py-1.5 text-xs font-bold transition ${
                period === p.id
                  ? 'border-emerald-600 bg-emerald-600 text-white'
                  : 'border-slate-200 bg-white text-slate-600 hover:bg-slate-50'
              }`}
            >
              {p.label}
            </button>
          ))}
        </div>
        <button
          onClick={handleExportCsv}
          className="inline-flex items-center gap-1.5 rounded-xl border border-slate-200 bg-white px-3 py-1.5 text-xs font-bold text-slate-700 shadow-xs hover:bg-slate-50"
        >
          <Download className="h-3.5 w-3.5" />
          Export CSV
        </button>
      </div>

      {/* KPI Cards */}
      <div className="mb-3 grid grid-cols-2 gap-2.5 sm:grid-cols-4">
        <div className="rounded-2xl border border-slate-200/80 bg-white p-3.5 shadow-xs">
          <div className="text-[11px] font-semibold text-slate-500">Omzet Penjualan</div>
          <div className="mt-1 text-lg font-extrabold text-slate-900">{formatRp(metrics.omzet)}</div>
        </div>
        <div className="rounded-2xl border border-emerald-200 bg-emerald-50/60 p-3.5 shadow-xs">
          <div className="text-[11px] font-semibold text-emerald-700">Laba Kotor (Untung)</div>
          <div className="mt-1 text-lg font-extrabold text-emerald-800">{formatRp(metrics.profit)}</div>
        </div>
        <div className="rounded-2xl border border-slate-200/80 bg-white p-3.5 shadow-xs">
          <div className="text-[11px] font-semibold text-slate-500">Jumlah Struk</div>
          <div className="mt-1 text-lg font-extrabold text-slate-900">{metrics.count} transaksi</div>
        </div>
        <div className="rounded-2xl border border-amber-200 bg-amber-50/60 p-3.5 shadow-xs">
          <div className="text-[11px] font-semibold text-amber-700">Penjualan Kasbon</div>
          <div className="mt-1 text-lg font-extrabold text-amber-800">{formatRp(metrics.kasbon)}</div>
        </div>
      </div>

      {/* Progress Target Harian */}
      <div className="mb-3 rounded-2xl border border-slate-200/80 bg-white p-4 shadow-xs">
        <div className="flex items-center justify-between text-xs">
          <span className="font-bold text-slate-800">Target Omzet Hari Ini</span>
          <span className="font-extrabold text-emerald-700">
            {formatRp(todaySales)} / {formatRp(settings.dailyTarget)} ({targetPct}%)
          </span>
        </div>
        <div className="mt-2 h-2.5 w-full overflow-hidden rounded-full bg-slate-100">
          <div
            className="h-full rounded-full bg-gradient-to-r from-emerald-500 to-emerald-600 transition-all duration-500"
            style={{ width: `${targetPct}%` }}
          />
        </div>
      </div>

      {/* Grafik & Breakdown */}
      <div className="mb-3 grid grid-cols-1 gap-3 lg:grid-cols-12">
        <div className="rounded-2xl border border-slate-200/80 bg-white p-4 shadow-xs lg:col-span-7">
          <div className="mb-3 flex items-center gap-2">
            <TrendingUp className="h-4 w-4 text-emerald-600" />
            <h3 className="text-sm font-bold text-slate-900">Grafik 7 Hari Terakhir</h3>
          </div>
          <div className="flex h-40 items-end justify-between gap-2 pt-4">
            {chartDays.map((d, idx) => {
              const heightPct = d.total > 0 ? Math.max(8, Math.round((d.total / maxChartVal) * 100)) : 4;
              return (
                <div key={idx} className="flex flex-1 flex-col items-center gap-1.5">
                  <div className="text-[9px] font-bold text-slate-500">
                    {d.total > 0 ? formatRpCompact(d.total) : '-'}
                  </div>
                  <div className="flex h-24 w-full items-end justify-center">
                    <div
                      className={`w-full max-w-9 rounded-t-xl transition-all duration-300 ${
                        d.isToday
                          ? 'bg-emerald-600'
                          : d.total > 0
                            ? 'bg-emerald-200'
                            : 'bg-slate-100'
                      }`}
                      style={{ height: `${heightPct}%` }}
                    />
                  </div>
                  <span className={`text-[10px] font-bold ${d.isToday ? 'text-emerald-700' : 'text-slate-500'}`}>
                    {d.label}
                  </span>
                </div>
              );
            })}
          </div>
        </div>

        <div className="rounded-2xl border border-slate-200/80 bg-white p-4 shadow-xs lg:col-span-5">
          <h3 className="mb-3 text-sm font-bold text-slate-900">Metode Pembayaran</h3>
          <div className="space-y-2.5">
            {(['tunai', 'qris', 'transfer', 'kasbon'] as PaymentMethod[]).map((method) => {
              const val = metrics.byMethod[method];
              const pct = metrics.omzet > 0 ? Math.round((val / metrics.omzet) * 100) : 0;
              return (
                <div key={method}>
                  <div className="mb-1 flex justify-between text-xs">
                    <span className="font-semibold text-slate-700">{getPaymentLabel(method)}</span>
                    <span className="font-bold text-slate-900">
                      {formatRp(val)} <span className="text-slate-400">({pct}%)</span>
                    </span>
                  </div>
                  <div className="h-2 w-full overflow-hidden rounded-full bg-slate-100">
                    <div
                      className={`h-full rounded-full ${
                        method === 'kasbon'
                          ? 'bg-amber-500'
                          : method === 'qris'
                            ? 'bg-sky-500'
                            : method === 'transfer'
                              ? 'bg-violet-500'
                              : 'bg-emerald-500'
                      }`}
                      style={{ width: `${pct}%` }}
                    />
                  </div>
                </div>
              );
            })}
          </div>

          {metrics.topProducts.length > 0 && (
            <div className="mt-4 border-t border-slate-100 pt-3">
              <div className="mb-2 flex items-center gap-1.5 text-xs font-bold text-slate-800">
                <Award className="h-3.5 w-3.5 text-amber-500" />
                <span>Produk Terlaris</span>
              </div>
              <div className="space-y-1.5">
                {metrics.topProducts.map((tp, i) => (
                  <div key={tp.name} className="flex items-center justify-between text-xs">
                    <span className="truncate text-slate-700">
                      <span className="mr-1.5 font-extrabold text-slate-400">#{i + 1}</span>
                      {tp.name}
                    </span>
                    <span className="shrink-0 font-bold text-emerald-700">
                      {tp.qty} terjual
                    </span>
                  </div>
                ))}
              </div>
            </div>
          )}
        </div>
      </div>

      {/* Riwayat Transaksi */}
      <div className="rounded-2xl border border-slate-200/80 bg-white shadow-xs overflow-hidden">
        <div className="flex items-center justify-between border-b border-slate-100 px-4 py-3">
          <div className="flex items-center gap-2">
            <Receipt className="h-4 w-4 text-slate-600" />
            <h3 className="text-sm font-bold text-slate-900">Riwayat Transaksi</h3>
          </div>
          <span className="text-xs font-semibold text-slate-500">{filteredTx.length} struk</span>
        </div>

        {filteredTx.length === 0 ? (
          <div className="px-6 py-10 text-center text-xs text-slate-500">
            Belum ada transaksi pada periode ini.
          </div>
        ) : (
          <div className="divide-y divide-slate-100">
            {filteredTx.map((tx) => (
              <div
                key={tx.id}
                className="flex items-center justify-between gap-3 px-4 py-3 transition hover:bg-slate-50"
              >
                <button
                  onClick={() => onViewReceipt(tx)}
                  className="min-w-0 flex-1 text-left"
                >
                  <div className="flex flex-wrap items-center gap-1.5">
                    <span className="text-xs font-extrabold text-slate-900">{tx.invoiceNo}</span>
                    <span
                      className={`rounded-full px-2 py-0.5 text-[10px] font-bold ${
                        tx.paymentMethod === 'kasbon'
                          ? 'bg-amber-100 text-amber-800'
                          : 'bg-emerald-50 text-emerald-700'
                      }`}
                    >
                      {getPaymentLabel(tx.paymentMethod)}
                    </span>
                    {tx.customerName && (
                      <span className="text-[11px] font-medium text-slate-500">• {tx.customerName}</span>
                    )}
                  </div>
                  <div className="mt-0.5 truncate text-[11px] text-slate-500">
                    {formatDateTime(tx.createdAt)} • {tx.items.length} jenis barang
                  </div>
                </button>
                <div className="flex items-center gap-2 shrink-0">
                  <div className="text-right">
                    <div className="text-xs font-extrabold text-slate-900">{formatRp(tx.total)}</div>
                    <div className="text-[10px] font-semibold text-emerald-600">
                      +{formatRp(tx.profit)}
                    </div>
                  </div>
                  <button
                    onClick={() => {
                      if (
                        confirm(
                          `Batalkan & hapus transaksi ${tx.invoiceNo}?\nStok barang akan dikembalikan otomatis.`
                        )
                      ) {
                        onDeleteTransaction(tx.id, true);
                      }
                    }}
                    className="flex h-8 w-8 items-center justify-center rounded-xl text-rose-500 hover:bg-rose-50"
                    aria-label="Hapus transaksi"
                  >
                    <Trash2 className="h-3.5 w-3.5" />
                  </button>
                </div>
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}
