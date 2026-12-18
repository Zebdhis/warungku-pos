import type { AppData, KasbonCustomer, KasbonLog, Product, Transaction } from '../types';

function daysAgoIso(days: number, hour = 10, minute = 15): string {
  const d = new Date();
  d.setDate(d.getDate() - days);
  d.setHours(hour, minute, 0, 0);
  return d.toISOString();
}

export const DEFAULT_SETTINGS = {
  shopName: 'Warung Berkah',
  address: 'Jl. Melati No. 12, RT 03/RW 02',
  phone: '081234567890',
  receiptFooter: 'Terima kasih sudah berbelanja di warung kami!',
  dailyTarget: 500000,
};

export function createSeedProducts(): Product[] {
  const now = new Date().toISOString();
  return [
    { id: 'p1', name: 'Indomie Goreng Original', category: 'Mie & Bumbu', barcode: '089686010947', unit: 'bungkus', buyPrice: 2800, sellPrice: 3500, stock: 42, minStock: 10, updatedAt: now },
    { id: 'p2', name: 'Indomie Kuah Soto Mie', category: 'Mie & Bumbu', barcode: '089686010121', unit: 'bungkus', buyPrice: 2700, sellPrice: 3500, stock: 28, minStock: 10, updatedAt: now },
    { id: 'p3', name: 'Beras Ramos 5 kg', category: 'Beras & Minyak', barcode: '899100100001', unit: 'pcs', buyPrice: 68000, sellPrice: 75000, stock: 6, minStock: 3, updatedAt: now },
    { id: 'p4', name: 'MinyakKita Pouch 1 Liter', category: 'Beras & Minyak', barcode: '899100100002', unit: 'pcs', buyPrice: 15500, sellPrice: 17500, stock: 12, minStock: 5, updatedAt: now },
    { id: 'p5', name: 'Gula Pasir Gulaku 1 kg', category: 'Beras & Minyak', barcode: '899100100003', unit: 'kg', buyPrice: 16000, sellPrice: 18500, stock: 9, minStock: 4, updatedAt: now },
    { id: 'p6', name: 'Telur Ayam Negeri', category: 'Beras & Minyak', barcode: '899100100004', unit: 'kg', buyPrice: 26000, sellPrice: 29000, stock: 4, minStock: 5, updatedAt: now },
    { id: 'p7', name: 'Kecap Manis Bango 135ml', category: 'Mie & Bumbu', barcode: '899999900012', unit: 'botol', buyPrice: 9500, sellPrice: 12000, stock: 11, minStock: 4, updatedAt: now },
    { id: 'p8', name: 'Royco Kaldu Ayam Sachet', category: 'Mie & Bumbu', barcode: '899999900015', unit: 'renteng', buyPrice: 4800, sellPrice: 6000, stock: 15, minStock: 5, updatedAt: now },
    { id: 'p9', name: 'Aqua Botol 600ml', category: 'Minuman', barcode: '8886008101053', unit: 'botol', buyPrice: 2400, sellPrice: 3500, stock: 36, minStock: 12, updatedAt: now },
    { id: 'p10', name: 'Teh Pucuk Harum 350ml', category: 'Minuman', barcode: '8996001600146', unit: 'botol', buyPrice: 2900, sellPrice: 4000, stock: 24, minStock: 10, updatedAt: now },
    { id: 'p11', name: 'Kopi Kapal Api Special Mix', category: 'Minuman', barcode: '8991002101012', unit: 'renteng', buyPrice: 13500, sellPrice: 17000, stock: 8, minStock: 3, updatedAt: now },
    { id: 'p12', name: 'Sabun Lifebuoy Merah 75g', category: 'Sabun & Kebutuhan', barcode: '899999950001', unit: 'pcs', buyPrice: 3500, sellPrice: 4500, stock: 18, minStock: 6, updatedAt: now },
    { id: 'p13', name: 'Rinso Molto Sachet', category: 'Sabun & Kebutuhan', barcode: '899999950002', unit: 'renteng', buyPrice: 10500, sellPrice: 13000, stock: 3, minStock: 4, updatedAt: now },
    { id: 'p14', name: 'Rokok Surya 12', category: 'Snack & Rokok', barcode: '899898910012', unit: 'bungkus', buyPrice: 23500, sellPrice: 26000, stock: 14, minStock: 5, updatedAt: now },
    { id: 'p15', name: 'Chitato Sapi Panggang 68g', category: 'Snack & Rokok', barcode: '899269610015', unit: 'bungkus', buyPrice: 8500, sellPrice: 10500, stock: 10, minStock: 4, updatedAt: now },
    { id: 'p16', name: 'Gas Elpiji 3 kg (Isi Ulang)', category: 'Gas & Lainnya', barcode: 'GAS-3KG', unit: 'tabung', buyPrice: 19000, sellPrice: 22000, stock: 5, minStock: 3, updatedAt: now },
  ];
}

export function createSeedCustomers(): KasbonCustomer[] {
  return [
    {
      id: 'c1',
      name: 'Bu Siti',
      phone: '081311223344',
      address: 'Gang Melati No. 5',
      totalDebt: 39500,
      updatedAt: daysAgoIso(1, 16, 40),
    },
    {
      id: 'c2',
      name: 'Pak Budi',
      phone: '085799887766',
      address: 'Depan Pos Kamling',
      totalDebt: 26000,
      updatedAt: daysAgoIso(2, 9, 20),
    },
  ];
}

export function createSeedKasbonLogs(): KasbonLog[] {
  return [
    {
      id: 'kl1',
      customerId: 'c1',
      type: 'utang',
      amount: 39500,
      note: 'Belanja sembako (INV-DEMO-02)',
      createdAt: daysAgoIso(1, 16, 40),
      transactionId: 'tx_demo_2',
    },
    {
      id: 'kl2',
      customerId: 'c2',
      type: 'utang',
      amount: 26000,
      note: 'Belanja rokok (INV-DEMO-03)',
      createdAt: daysAgoIso(2, 9, 20),
      transactionId: 'tx_demo_3',
    },
  ];
}

export function createSeedTransactions(): Transaction[] {
  return [
    {
      id: 'tx_demo_1',
      invoiceNo: 'INV-DEMO-01',
      createdAt: daysAgoIso(0, 8, 30),
      items: [
        { productId: 'p3', name: 'Beras Ramos 5 kg', unit: 'pcs', buyPrice: 68000, sellPrice: 75000, qty: 1, subtotal: 75000 },
        { productId: 'p4', name: 'MinyakKita Pouch 1 Liter', unit: 'pcs', buyPrice: 15500, sellPrice: 17500, qty: 2, subtotal: 35000 },
        { productId: 'p1', name: 'Indomie Goreng Original', unit: 'bungkus', buyPrice: 2800, sellPrice: 3500, qty: 5, subtotal: 17500 },
      ],
      subtotal: 127500,
      discount: 0,
      total: 127500,
      totalCost: 113000,
      profit: 14500,
      paymentMethod: 'tunai',
      amountPaid: 150000,
      change: 22500,
    },
    {
      id: 'tx_demo_2',
      invoiceNo: 'INV-DEMO-02',
      createdAt: daysAgoIso(1, 16, 40),
      items: [
        { productId: 'p6', name: 'Telur Ayam Negeri', unit: 'kg', buyPrice: 26000, sellPrice: 29000, qty: 1, subtotal: 29000 },
        { productId: 'p15', name: 'Chitato Sapi Panggang 68g', unit: 'bungkus', buyPrice: 8500, sellPrice: 10500, qty: 1, subtotal: 10500 },
      ],
      subtotal: 39500,
      discount: 0,
      total: 39500,
      totalCost: 34500,
      profit: 5000,
      paymentMethod: 'kasbon',
      amountPaid: 0,
      change: 0,
      customerId: 'c1',
      customerName: 'Bu Siti',
      note: 'Bayar gajian Jumat',
    },
    {
      id: 'tx_demo_3',
      invoiceNo: 'INV-DEMO-03',
      createdAt: daysAgoIso(2, 9, 20),
      items: [
        { productId: 'p14', name: 'Rokok Surya 12', unit: 'bungkus', buyPrice: 23500, sellPrice: 26000, qty: 1, subtotal: 26000 },
      ],
      subtotal: 26000,
      discount: 0,
      total: 26000,
      totalCost: 23500,
      profit: 2500,
      paymentMethod: 'kasbon',
      amountPaid: 0,
      change: 0,
      customerId: 'c2',
      customerName: 'Pak Budi',
    },
    {
      id: 'tx_demo_4',
      invoiceNo: 'INV-DEMO-04',
      createdAt: daysAgoIso(3, 14, 10),
      items: [
        { productId: 'p16', name: 'Gas Elpiji 3 kg (Isi Ulang)', unit: 'tabung', buyPrice: 19000, sellPrice: 22000, qty: 2, subtotal: 44000 },
        { productId: 'p9', name: 'Aqua Botol 600ml', unit: 'botol', buyPrice: 2400, sellPrice: 3500, qty: 4, subtotal: 14000 },
      ],
      subtotal: 58000,
      discount: 0,
      total: 58000,
      totalCost: 47600,
      profit: 10400,
      paymentMethod: 'qris',
      amountPaid: 58000,
      change: 0,
    },
    {
      id: 'tx_demo_5',
      invoiceNo: 'INV-DEMO-05',
      createdAt: daysAgoIso(5, 11, 5),
      items: [
        { productId: 'p5', name: 'Gula Pasir Gulaku 1 kg', unit: 'kg', buyPrice: 16000, sellPrice: 18500, qty: 2, subtotal: 37000 },
        { productId: 'p11', name: 'Kopi Kapal Api Special Mix', unit: 'renteng', buyPrice: 13500, sellPrice: 17000, qty: 1, subtotal: 17000 },
      ],
      subtotal: 54000,
      discount: 0,
      total: 54000,
      totalCost: 45500,
      profit: 8500,
      paymentMethod: 'transfer',
      amountPaid: 54000,
      change: 0,
    },
  ];
}

export function createSeedData(): AppData {
  return {
    products: createSeedProducts(),
    transactions: createSeedTransactions(),
    customers: createSeedCustomers(),
    kasbonLogs: createSeedKasbonLogs(),
    settings: { ...DEFAULT_SETTINGS },
  };
}

export function createEmptyData(): AppData {
  return {
    products: [],
    transactions: [],
    customers: [],
    kasbonLogs: [],
    settings: { ...DEFAULT_SETTINGS },
  };
}
