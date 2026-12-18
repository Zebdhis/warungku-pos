import type { PaymentMethod, Transaction, WarungSettings } from '../types';

export function formatRp(value: number): string {
  const rounded = Math.round(value || 0);
  return 'Rp' + rounded.toLocaleString('id-ID');
}

export function formatRpCompact(value: number): string {
  const abs = Math.abs(value || 0);
  const sign = value < 0 ? '-' : '';
  if (abs >= 1_000_000_000) {
    return `${sign}Rp${(abs / 1_000_000_000).toFixed(1).replace('.', ',')}M`;
  }
  if (abs >= 1_000_000) {
    return `${sign}Rp${(abs / 1_000_000).toFixed(1).replace('.', ',')}jt`;
  }
  if (abs >= 1_000) {
    return `${sign}Rp${Math.round(abs / 1_000)}rb`;
  }
  return `${sign}Rp${Math.round(abs)}`;
}

export function formatDateTime(iso: string): string {
  const d = new Date(iso);
  return d.toLocaleString('id-ID', {
    day: '2-digit',
    month: 'short',
    year: 'numeric',
    hour: '2-digit',
    minute: '2-digit',
  });
}

export function formatShortDate(iso: string): string {
  const d = new Date(iso);
  return d.toLocaleDateString('id-ID', {
    day: '2-digit',
    month: 'short',
  });
}

export function formatDayLabel(date: Date): string {
  return date.toLocaleDateString('id-ID', { weekday: 'short' });
}

export function isSameDay(a: Date, b: Date): boolean {
  return (
    a.getFullYear() === b.getFullYear() &&
    a.getMonth() === b.getMonth() &&
    a.getDate() === b.getDate()
  );
}

export function generateId(prefix = 'id'): string {
  const rand = Math.random().toString(36).slice(2, 8);
  return `${prefix}_${Date.now().toString(36)}_${rand}`;
}

export function generateInvoiceNo(existingCount: number): string {
  const now = new Date();
  const yy = String(now.getFullYear()).slice(-2);
  const mm = String(now.getMonth() + 1).padStart(2, '0');
  const dd = String(now.getDate()).padStart(2, '0');
  const seq = String(existingCount + 1).padStart(3, '0');
  return `INV-${yy}${mm}${dd}-${seq}`;
}

export function getPaymentLabel(method: PaymentMethod): string {
  switch (method) {
    case 'tunai':
      return 'Tunai';
    case 'qris':
      return 'QRIS';
    case 'transfer':
      return 'Transfer';
    case 'kasbon':
      return 'Kasbon';
  }
}

export function buildReceiptText(tx: Transaction, settings: WarungSettings): string {
  const lines: string[] = [];
  lines.push(`*${settings.shopName}*`);
  if (settings.address) lines.push(settings.address);
  if (settings.phone) lines.push(`HP/WA: ${settings.phone}`);
  lines.push('--------------------------------');
  lines.push(`No   : ${tx.invoiceNo}`);
  lines.push(`Tgl  : ${formatDateTime(tx.createdAt)}`);
  lines.push(`Bayar: ${getPaymentLabel(tx.paymentMethod)}`);
  if (tx.customerName) lines.push(`Pelanggan: ${tx.customerName}`);
  lines.push('--------------------------------');
  for (const item of tx.items) {
    lines.push(`${item.name}`);
    lines.push(`  ${item.qty} ${item.unit} x ${formatRp(item.sellPrice)} = ${formatRp(item.subtotal)}`);
  }
  lines.push('--------------------------------');
  if (tx.discount > 0) {
    lines.push(`Subtotal : ${formatRp(tx.subtotal)}`);
    lines.push(`Diskon   : -${formatRp(tx.discount)}`);
  }
  lines.push(`*TOTAL   : ${formatRp(tx.total)}*`);
  if (tx.paymentMethod === 'tunai') {
    lines.push(`Bayar    : ${formatRp(tx.amountPaid)}`);
    lines.push(`Kembali  : ${formatRp(tx.change)}`);
  }
  if (tx.paymentMethod === 'kasbon') {
    lines.push('Status   : Masuk Catatan Kasbon');
  }
  if (tx.note) {
    lines.push(`Catatan  : ${tx.note}`);
  }
  lines.push('--------------------------------');
  lines.push(settings.receiptFooter || 'Terima kasih sudah berbelanja!');
  return lines.join('\n');
}

export function normalizePhoneForWa(phone: string): string {
  const digits = phone.replace(/\D/g, '');
  if (!digits) return '';
  if (digits.startsWith('0')) return '62' + digits.slice(1);
  if (digits.startsWith('62')) return digits;
  return '62' + digits;
}

export function buildWaUrl(message: string, phone?: string): string {
  const encoded = encodeURIComponent(message);
  const waPhone = phone ? normalizePhoneForWa(phone) : '';
  return waPhone ? `https://wa.me/${waPhone}?text=${encoded}` : `https://wa.me/?text=${encoded}`;
}

export function buildKasbonReminderText(
  customerName: string,
  totalDebt: number,
  settings: WarungSettings
): string {
  return [
    `Halo ${customerName},`,
    `Ini pengingat ramah dari *${settings.shopName}* mengenai catatan kasbon saat ini sebesar *${formatRp(totalDebt)}*.`,
    `Kalau ada waktu senggang, pembayaran bisa langsung ke warung atau transfer ya. Terima kasih banyak!`,
  ].join('\n\n');
}

export function downloadFile(filename: string, content: string, mimeType: string): void {
  const blob = new Blob([content], { type: mimeType });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = filename;
  document.body.appendChild(a);
  a.click();
  document.body.removeChild(a);
  URL.revokeObjectURL(url);
}

export function transactionsToCsv(transactions: Transaction[]): string {
  const header = [
    'No Struk',
    'Tanggal',
    'Metode Bayar',
    'Pelanggan',
    'Item',
    'Subtotal',
    'Diskon',
    'Total',
    'Modal',
    'Untung',
    'Catatan',
  ];
  const escape = (val: string | number) => `"${String(val).replace(/"/g, '""')}"`;
  const rows = transactions.map((tx) => {
    const itemSummary = tx.items.map((i) => `${i.name} (${i.qty} ${i.unit})`).join('; ');
    return [
      tx.invoiceNo,
      formatDateTime(tx.createdAt),
      getPaymentLabel(tx.paymentMethod),
      tx.customerName || '-',
      itemSummary,
      tx.subtotal,
      tx.discount,
      tx.total,
      tx.totalCost,
      tx.profit,
      tx.note || '',
    ]
      .map(escape)
      .join(',');
  });
  return [header.map(escape).join(','), ...rows].join('\n');
}

export function getCategoryColor(category: string): string {
  switch (category) {
    case 'Beras & Minyak':
      return 'bg-amber-50 text-amber-700 border-amber-200';
    case 'Mie & Bumbu':
      return 'bg-orange-50 text-orange-700 border-orange-200';
    case 'Minuman':
      return 'bg-sky-50 text-sky-700 border-sky-200';
    case 'Snack & Rokok':
      return 'bg-violet-50 text-violet-700 border-violet-200';
    case 'Sabun & Kebutuhan':
      return 'bg-teal-50 text-teal-700 border-teal-200';
    default:
      return 'bg-slate-100 text-slate-700 border-slate-200';
  }
}

export function getCategoryEmoji(category: string): string {
  switch (category) {
    case 'Beras & Minyak':
      return '🌾';
    case 'Mie & Bumbu':
      return '🍜';
    case 'Minuman':
      return '🥤';
    case 'Snack & Rokok':
      return '🍪';
    case 'Sabun & Kebutuhan':
      return '🧼';
    default:
      return '📦';
  }
}
