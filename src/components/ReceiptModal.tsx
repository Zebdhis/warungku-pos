import { useState } from 'react';
import { Check, Copy, MessageCircle, Printer, X } from 'lucide-react';
import type { Transaction, WarungSettings } from '../types';
import {
  buildReceiptText,
  buildWaUrl,
  formatDateTime,
  formatRp,
  getPaymentLabel,
} from '../utils/format';

interface ReceiptModalProps {
  transaction: Transaction | null;
  settings: WarungSettings;
  customerPhone?: string;
  onClose: () => void;
  onNotify: (text: string, type?: 'success' | 'error' | 'info') => void;
}

export function ReceiptModal({
  transaction,
  settings,
  customerPhone,
  onClose,
  onNotify,
}: ReceiptModalProps) {
  const [copied, setCopied] = useState(false);

  if (!transaction) return null;

  const receiptText = buildReceiptText(transaction, settings);

  const handleCopy = async () => {
    try {
      await navigator.clipboard.writeText(receiptText);
      setCopied(true);
      onNotify('Struk berhasil disalin!', 'success');
      setTimeout(() => setCopied(false), 2000);
    } catch {
      onNotify('Gagal menyalin struk.', 'error');
    }
  };

  const handleWhatsApp = () => {
    const url = buildWaUrl(receiptText, customerPhone);
    window.open(url, '_blank', 'noopener,noreferrer');
  };

  const handlePrint = () => {
    window.print();
  };

  return (
    <div className="fixed inset-0 z-50 flex items-end justify-center bg-slate-900/50 backdrop-blur-[2px] sm:items-center sm:p-4">
      <div className="flex max-h-[92vh] w-full max-w-md flex-col overflow-hidden rounded-t-3xl bg-white shadow-2xl sm:rounded-3xl">
        <div className="flex items-center justify-between border-b border-slate-100 px-5 py-4">
          <div className="flex items-center gap-2.5">
            <div className="flex h-9 w-9 items-center justify-center rounded-full bg-emerald-100 text-emerald-700">
              <Check className="h-5 w-5" />
            </div>
            <div>
              <h3 className="text-base font-bold text-slate-900">Struk Transaksi</h3>
              <p className="text-xs text-slate-500">{transaction.invoiceNo}</p>
            </div>
          </div>
          <button
            onClick={onClose}
            className="flex h-9 w-9 items-center justify-center rounded-full text-slate-400 transition hover:bg-slate-100 hover:text-slate-700"
            aria-label="Tutup"
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        <div className="overflow-y-auto bg-slate-50 p-4 sm:p-5">
          <div
            id="receipt-print-area"
            className="mx-auto max-w-xs rounded-2xl border border-dashed border-slate-300 bg-white p-4 font-mono text-xs text-slate-800 shadow-sm"
          >
            <div className="text-center">
              <div className="text-sm font-extrabold uppercase tracking-wide text-slate-900">
                {settings.shopName}
              </div>
              {settings.address && <div className="mt-0.5 text-[11px] text-slate-500">{settings.address}</div>}
              {settings.phone && <div className="text-[11px] text-slate-500">HP/WA: {settings.phone}</div>}
            </div>

            <div className="my-3 border-t border-dashed border-slate-300" />

            <div className="space-y-1 text-[11px]">
              <div className="flex justify-between">
                <span className="text-slate-500">No. Struk</span>
                <span className="font-semibold">{transaction.invoiceNo}</span>
              </div>
              <div className="flex justify-between">
                <span className="text-slate-500">Tanggal</span>
                <span>{formatDateTime(transaction.createdAt)}</span>
              </div>
              <div className="flex justify-between">
                <span className="text-slate-500">Metode</span>
                <span className="font-semibold">{getPaymentLabel(transaction.paymentMethod)}</span>
              </div>
              {transaction.customerName && (
                <div className="flex justify-between">
                  <span className="text-slate-500">Pelanggan</span>
                  <span className="font-semibold">{transaction.customerName}</span>
                </div>
              )}
            </div>

            <div className="my-3 border-t border-dashed border-slate-300" />

            <div className="space-y-2">
              {transaction.items.map((item, idx) => (
                <div key={`${item.productId}-${idx}`}>
                  <div className="font-semibold text-slate-900">{item.name}</div>
                  <div className="flex justify-between text-[11px] text-slate-600">
                    <span>
                      {item.qty} {item.unit} x {formatRp(item.sellPrice)}
                    </span>
                    <span className="font-semibold text-slate-900">{formatRp(item.subtotal)}</span>
                  </div>
                </div>
              ))}
            </div>

            <div className="my-3 border-t border-dashed border-slate-300" />

            <div className="space-y-1">
              {transaction.discount > 0 && (
                <>
                  <div className="flex justify-between text-[11px]">
                    <span className="text-slate-500">Subtotal</span>
                    <span>{formatRp(transaction.subtotal)}</span>
                  </div>
                  <div className="flex justify-between text-[11px] text-rose-600">
                    <span>Diskon</span>
                    <span>-{formatRp(transaction.discount)}</span>
                  </div>
                </>
              )}
              <div className="flex justify-between text-sm font-extrabold text-slate-900">
                <span>TOTAL</span>
                <span>{formatRp(transaction.total)}</span>
              </div>
              {transaction.paymentMethod === 'tunai' && (
                <>
                  <div className="flex justify-between text-[11px]">
                    <span className="text-slate-500">Bayar</span>
                    <span>{formatRp(transaction.amountPaid)}</span>
                  </div>
                  <div className="flex justify-between text-[11px] font-bold text-emerald-700">
                    <span>Kembali</span>
                    <span>{formatRp(transaction.change)}</span>
                  </div>
                </>
              )}
              {transaction.paymentMethod === 'kasbon' && (
                <div className="mt-2 rounded-lg bg-amber-50 px-2 py-1 text-center text-[11px] font-bold text-amber-800">
                  Masuk Catatan Kasbon
                </div>
              )}
              {transaction.note && (
                <div className="mt-2 text-[11px] text-slate-500">Catatan: {transaction.note}</div>
              )}
            </div>

            <div className="my-3 border-t border-dashed border-slate-300" />
            <div className="text-center text-[11px] text-slate-500">
              {settings.receiptFooter || 'Terima kasih sudah berbelanja!'}
            </div>
          </div>
        </div>

        <div className="grid grid-cols-3 gap-2 border-t border-slate-100 bg-white p-4 pb-safe">
          <button
            onClick={handleWhatsApp}
            className="flex flex-col items-center justify-center gap-1 rounded-2xl bg-emerald-600 px-3 py-2.5 text-xs font-semibold text-white shadow-sm transition hover:bg-emerald-700 active:scale-[0.98]"
          >
            <MessageCircle className="h-4 w-4" />
            <span>Kirim WA</span>
          </button>
          <button
            onClick={handleCopy}
            className="flex flex-col items-center justify-center gap-1 rounded-2xl bg-slate-100 px-3 py-2.5 text-xs font-semibold text-slate-800 transition hover:bg-slate-200 active:scale-[0.98]"
          >
            {copied ? <Check className="h-4 w-4 text-emerald-600" /> : <Copy className="h-4 w-4" />}
            <span>{copied ? 'Disalin' : 'Salin'}</span>
          </button>
          <button
            onClick={handlePrint}
            className="flex flex-col items-center justify-center gap-1 rounded-2xl bg-slate-900 px-3 py-2.5 text-xs font-semibold text-white transition hover:bg-slate-800 active:scale-[0.98]"
          >
            <Printer className="h-4 w-4" />
            <span>Cetak</span>
          </button>
        </div>
      </div>
    </div>
  );
}
