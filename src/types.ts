export type TabId = 'kasir' | 'produk' | 'kasbon' | 'laporan' | 'setelan';

export type PaymentMethod = 'tunai' | 'qris' | 'transfer' | 'kasbon';

export type ProductCategory =
  | 'Beras & Minyak'
  | 'Mie & Bumbu'
  | 'Minuman'
  | 'Snack & Rokok'
  | 'Sabun & Kebutuhan'
  | 'Gas & Lainnya';

export const PRODUCT_CATEGORIES: ProductCategory[] = [
  'Beras & Minyak',
  'Mie & Bumbu',
  'Minuman',
  'Snack & Rokok',
  'Sabun & Kebutuhan',
  'Gas & Lainnya',
];

export const PRODUCT_UNITS = [
  'pcs',
  'bungkus',
  'kg',
  'liter',
  'botol',
  'sachet',
  'renteng',
  'kaleng',
  'dus',
  'tabung',
] as const;

export interface Product {
  id: string;
  name: string;
  category: ProductCategory;
  barcode: string;
  unit: string;
  buyPrice: number;
  sellPrice: number;
  stock: number;
  minStock: number;
  updatedAt: string;
}

export interface CartItem {
  productId: string;
  name: string;
  unit: string;
  buyPrice: number;
  sellPrice: number;
  qty: number;
}

export interface TransactionItem {
  productId: string;
  name: string;
  unit: string;
  buyPrice: number;
  sellPrice: number;
  qty: number;
  subtotal: number;
}

export interface Transaction {
  id: string;
  invoiceNo: string;
  createdAt: string;
  items: TransactionItem[];
  subtotal: number;
  discount: number;
  total: number;
  totalCost: number;
  profit: number;
  paymentMethod: PaymentMethod;
  amountPaid: number;
  change: number;
  customerId?: string;
  customerName?: string;
  note?: string;
}

export interface KasbonCustomer {
  id: string;
  name: string;
  phone: string;
  address: string;
  totalDebt: number;
  updatedAt: string;
}

export interface KasbonLog {
  id: string;
  customerId: string;
  type: 'utang' | 'bayar';
  amount: number;
  note: string;
  createdAt: string;
  transactionId?: string;
}

export interface WarungSettings {
  shopName: string;
  address: string;
  phone: string;
  receiptFooter: string;
  dailyTarget: number;
}

export interface CloudConfig {
  supabaseUrl: string;
  supabaseAnonKey: string;
  autoSync: boolean;
  lastSyncedAt?: string;
}

export interface AppData {
  products: Product[];
  transactions: Transaction[];
  customers: KasbonCustomer[];
  kasbonLogs: KasbonLog[];
  settings: WarungSettings;
}

export interface ToastMessage {
  id: string;
  text: string;
  type: 'success' | 'error' | 'info';
}
