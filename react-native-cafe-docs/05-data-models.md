# 📐 Part 5 — Data Models & TypeScript Types

> These types mirror the backend JPA entities and can be used directly in React Native.

---

## Core Enums

```typescript
// src/types/enums.ts

export type OrderStatus =
  | 'OPEN'
  | 'PREPARING'
  | 'READY'
  | 'SERVED'
  | 'BILL_REQUESTED'
  | 'COMPLETED'
  | 'PAID'
  | 'CANCELLED';

export type OrderType = 'DINE_IN' | 'TAKEAWAY' | 'DELIVERY';

export type TableStatus =
  | 'AVAILABLE'
  | 'OCCUPIED'
  | 'RESERVED'
  | 'BILLING'
  | 'CLEANING';

export type KOTStatus = 'PENDING' | 'COOKING' | 'READY' | 'SERVED' | 'CANCELLED';

export type BillStatus = 'PENDING' | 'BILL_REQUESTED' | 'PAID' | 'CANCELLED';

export type PaymentStatus = 'PENDING' | 'SUCCESS' | 'FAILED' | 'REFUNDED';

export type PaymentMethod =
  | 'CASH'
  | 'UPI'
  | 'CARD'
  | 'WALLET'
  | 'NET_BANKING'
  | 'CHEQUE'
  | 'DUE';

export type UserRole =
  | 'ADMIN'
  | 'OWNER'
  | 'MANAGER'
  | 'CAFE_ADMIN'
  | 'CASHIER'
  | 'KITCHEN'
  | 'WAITER';
```

---

## CafeTable

```typescript
export interface CafeTable {
  id: number;
  businessId: number;
  tableNumber: string;          // e.g. "T1", "T2"
  seatingCapacity: number;
  status: TableStatus;
  section: string;              // "Main Hall" | "Terrace" | "Private Dining"
  currentOrderId?: number | null;
  currentOrderNumber?: string | null;
  guests?: number | null;
  note?: string | null;
  time?: string | null;         // Reservation time e.g. "19:30"
  version?: number;
}
```

---

## CafeMenuItem

```typescript
export interface CafeMenuItem {
  id: number;
  businessId: number;
  categoryName: string;          // "Beverages" | "Snacks" | "Main Course" etc.
  itemName: string;
  description?: string | null;
  price: number;
  vegetarian: boolean;
  preparationTimeMins?: number | null;
  available: boolean;
  image?: string | null;         // Base64 or URL
  hsnCode?: string;              // Default: "996331"
  hsnDescription?: string | null;
  taxRate?: number;              // Default: 5.00 (%)
  taxPreference?: 'TAXABLE' | 'EXEMPT' | 'NON_TAXABLE';
  taxInclusive?: boolean;
  customizations?: string | null; // JSON string of customization groups
}

// Customization structure (parsed from customizations field):
export interface ItemCustomizationGroup {
  name: string;            // e.g. "Sugar Level"
  required?: boolean;
  multiSelect?: boolean;
  options: {
    label: string;
    priceDelta?: number;  // Additional charge for this option
  }[];
}
```

---

## CafeOrderItem

```typescript
export interface CafeOrderItem {
  id?: number;
  menuItemId: number;
  itemName: string;
  quantity: number;
  unitPrice: number;
  totalPrice: number;
  specialInstructions?: string | null;
  notes?: string | null;
  variant?: string | null;       // Size variant e.g. "Large", "Regular"
}
```

---

## CafeOrder

```typescript
export interface CafeOrder {
  id: number;
  businessId: number;
  tableId?: number | null;
  tableNumber?: string | null;
  orderNumber: string;            // Unique e.g. "ORD-2026-0001"
  orderType: OrderType;
  status: OrderStatus;
  subtotal: number;
  taxAmount: number;
  taxableAmount?: number;
  cgstAmount?: number;
  sgstAmount?: number;
  igstAmount?: number;
  discountAmount: number;
  serviceChargeAmount: number;
  roundOffAmount: number;
  totalAmount: number;
  notes?: string | null;
  customerName?: string | null;
  customerPhone?: string | null;
  deliveryAddress?: string | null;
  billId?: string | null;
  items: CafeOrderItem[];
  createdAt: string;              // ISO 8601
  updatedAt: string;
  paymentMethod?: PaymentMethod | null;
  version?: number;
  registrationType?: string | null;
  placeOfSupply?: string | null;
  customerGstin?: string | null;
}
```

---

## CafeKOT

```typescript
export interface CafeKOT {
  id: string;                     // KOT-XXXX
  businessId: number;
  orderId?: number | null;
  orderNumber?: string | null;
  tableId?: number | null;
  tableNumber?: string | null;
  orderType?: OrderType | null;
  status: KOTStatus;
  station?: string | null;        // "BAR" | "KITCHEN"
  items: CafeKOTItem[];
  createdAt: string;
  updatedAt?: string;
}

export interface CafeKOTItem {
  id?: number;
  menuItemId: number;
  itemName: string;
  quantity: number;
  specialInstructions?: string | null;
  notes?: string | null;
  variant?: string | null;
}
```

---

## CafeBill

```typescript
export interface CafeBill {
  id: string;                     // BILL-XXXX
  businessId: number;
  billNumber: string;
  orderId: number;
  orderNumber: string;
  tableId?: number | null;
  tableNumber?: string | null;
  orderType?: string | null;
  customerName?: string | null;
  customerPhone?: string | null;
  deliveryAddress?: string | null;
  subtotal: number;
  taxableAmount?: number;
  gstRate: number;
  gstAmount: number;
  cgstRate?: number;
  cgstAmount?: number;
  sgstRate?: number;
  sgstAmount?: number;
  igstRate?: number;
  igstAmount?: number;
  customerGstin?: string | null;
  placeOfSupply?: string | null;
  registrationType?: string | null;
  legalName?: string | null;
  tradeName?: string | null;
  stateCode?: string | null;
  invoiceType?: 'TAX_INVOICE' | 'BILL_OF_SUPPLY';
  serviceChargeRate: number;
  serviceChargeAmount: number;
  discountAmount: number;
  roundOff: number;
  grandTotal: number;
  status: BillStatus;
  createdAt: string;
  paymentMethod?: PaymentMethod | null;
  paidAt?: string | null;
  paymentId?: string | null;
  // Frontend-computed (non-persisted):
  items?: CafeOrderItem[];
}
```

---

## CafePayment

```typescript
export interface CafePayment {
  id: string;                     // PAY-XXXX
  businessId: number;
  orderId?: number | null;
  orderNumber?: string | null;
  billId?: string | null;
  amount: number;
  paymentMethod: PaymentMethod;
  status: PaymentStatus;
  transactionRef?: string | null;
  createdAt: string;
  completedAt?: string | null;
}
```

---

## CafeSettingsConfig (Full Structure)

```typescript
export interface CafeSettingsConfig {
  // Business Profile
  restaurantName: string;
  tagline?: string;
  address?: string;
  city?: string;
  state?: string;
  pincode?: string;
  phone?: string;
  email?: string;
  website?: string;
  logo?: string;             // Base64 image string

  // GST / Tax
  gstin?: string;
  gstRegistered: boolean;
  taxRate: number;           // Default slab %
  cgstRate?: number;
  sgstRate?: number;
  taxInclusive: boolean;
  serviceCharge: number;     // %
  serviceChargeEnabled: boolean;
  roundOff: boolean;

  // Payment Methods enabled
  enableCash: boolean;
  enableUPI: boolean;
  enableCard: boolean;
  enableWallet: boolean;
  enableNetBanking: boolean;
  enableDue: boolean;
  enableCheque: boolean;

  // Receipt & Bill Design
  receiptHeader?: string;
  receiptFooter?: string;
  showLogo: boolean;
  showGstin: boolean;
  showCashierName: boolean;
  paperWidth: '58mm' | '80mm';
  invoicePrefix?: string;
  guestWifiName?: string;
  guestWifiPassword?: string;

  // POS Preferences
  defaultOrderType: OrderType;
  autoSendKOT: boolean;
  confirmBeforeKOT: boolean;
  showItemImages: boolean;
  quickCash: boolean;

  // Tables & Layout
  tableCount: number;
  tablePrefix: string;       // Default: "T"
  sections: string[];        // ["Main Hall", "Terrace", "Private Dining"]

  // Orders & Kitchen
  kotStation: 'KITCHEN' | 'BAR' | 'ALL';
  autoMarkServed: boolean;
  kotPrintOnSend: boolean;

  // Printer Hardware
  printerEnabled: boolean;
  printerName?: string;
  printerType: 'NETWORK' | 'USB' | 'BLUETOOTH';
  printerIp?: string;
  printerPort?: number;

  // Language & Regional
  language: 'English' | 'Hindi' | 'Marathi';
  currency: string;          // Default: "INR"
  dateFormat: string;        // Default: "DD/MM/YYYY"
  timeFormat: '12h' | '24h';
}
```

---

## CafeUser

```typescript
export interface CafeUser {
  id: number;
  businessId: number;
  username: string;
  fullName?: string;
  role: UserRole;
  active: boolean;
  createdAt?: string;
}
```

---

## Purchase Domain Types

```typescript
export interface CafeSupplier {
  id: number;
  businessId: number;
  name: string;
  contactPerson?: string;
  phone?: string;
  email?: string;
  address?: string;
  gstin?: string;
  active: boolean;
}

export interface CafePurchaseOrder {
  id: number;
  businessId: number;
  supplierId: number;
  supplierName: string;
  orderDate: string;
  expectedDate?: string;
  status: 'DRAFT' | 'ORDERED' | 'RECEIVED' | 'CANCELLED';
  totalAmount: number;
  items: PurchaseOrderItem[];
}

export interface CafeGoodsReceipt {
  id: number;
  businessId: number;
  purchaseOrderId?: number;
  supplierId: number;
  receiptDate: string;
  invoiceNumber?: string;
  totalAmount: number;
}

export interface CafeSupplierInvoice {
  id: number;
  businessId: number;
  supplierId: number;
  invoiceNumber: string;
  invoiceDate: string;
  dueDate?: string;
  totalAmount: number;
  taxAmount?: number;
  status: 'PENDING' | 'PAID' | 'PARTIALLY_PAID';
}
```

---

## Analytics Response

```typescript
export interface CafeAnalyticsResponse {
  totalSales: number;
  totalOrders: number;
  totalCustomers: number;
  averageBillValue: number;
  todaySales: number;
  todayOrders: number;
  paymentBreakdown: {
    method: PaymentMethod;
    amount: number;
    count: number;
    percentage: number;
  }[];
  topItems: {
    itemName: string;
    category: string;
    count: number;
    revenue: number;
  }[];
  salesTrend: {
    date: string;
    sales: number;
    orders: number;
  }[];
}
```
