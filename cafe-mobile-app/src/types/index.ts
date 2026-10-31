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

export interface CafeTable {
  id: number;
  businessId: number;
  tableNumber: string;
  seatingCapacity: number;
  status: TableStatus;
  section: string;
  currentOrderId?: number | null;
  currentOrderNumber?: string | null;
  guests?: number | null;
  note?: string | null;
  time?: string | null;
  version?: number;
}

export interface CafeMenuItem {
  id: number;
  businessId: number;
  categoryName: string;
  itemName: string;
  description?: string | null;
  price: number;
  vegetarian: boolean;
  preparationTimeMins?: number | null;
  available: boolean;
  image?: string | null;
  hsnCode?: string;
  hsnDescription?: string | null;
  taxRate?: number;
  taxPreference?: 'TAXABLE' | 'EXEMPT' | 'NON_TAXABLE';
  taxInclusive?: boolean;
  customizations?: string | null;
}

export interface CafeOrderItem {
  id?: number;
  menuItemId: number;
  itemName: string;
  quantity: number;
  unitPrice: number;
  totalPrice: number;
  specialInstructions?: string | null;
  notes?: string | null;
  variant?: string | null;
}

export interface CafeOrder {
  id: number;
  businessId: number;
  tableId?: number | null;
  tableNumber?: string | null;
  orderNumber: string;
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
  createdAt: string;
  updatedAt: string;
  paymentMethod?: PaymentMethod | null;
  version?: number;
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

export interface CafeKOT {
  id: string;
  businessId: number;
  orderId?: number | null;
  orderNumber?: string | null;
  kotNumber?: string | null;
  tableId?: number | null;
  tableNumber?: string | null;
  tableName?: string | null;
  customerName?: string | null;
  specialInstructions?: string | null;
  orderType?: OrderType | null;
  status: KOTStatus;
  station?: string | null;
  items: CafeKOTItem[];
  createdAt: string;
  updatedAt?: string;
}

export interface CafeBill {
  id: string;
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
  serviceChargeRate: number;
  serviceChargeAmount: number;
  discountAmount: number;
  discountPercentage?: number;
  discountReason?: string;
  notes?: string;
  roundOff: number;
  grandTotal: number;
  status: BillStatus;
  createdAt: string;
  paymentMethod?: PaymentMethod | null;
  paidAt?: string | null;
  paymentId?: string | null;
  items?: CafeOrderItem[];
}

export interface CafePayment {
  id: string;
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

export interface CafePaymentMethodConfig {
  id: string;
  name: string;
  enabled: boolean;
  isCustom?: boolean;
}

export interface CafeSettingsConfig {
  restaurantName: string;
  tagline?: string;
  address?: string;
  city?: string;
  state?: string;
  pincode?: string;
  phone?: string;
  email?: string;
  website?: string;
  logo?: string;
  gstin?: string;
  gstRegistered: boolean;
  taxRate: number;
  cgstRate?: number;
  sgstRate?: number;
  taxInclusive: boolean;
  serviceCharge: number;
  serviceChargeEnabled: boolean;
  roundOff: boolean;
  paymentMethodItems?: CafePaymentMethodConfig[];
  paymentMethods?: string[];
  onlinePaymentMethods?: string[];
  enableCash: boolean;
  enableUPI: boolean;
  enableCard: boolean;
  enableWallet: boolean;
  enableNetBanking: boolean;
  enableDue: boolean;
  enableCheque: boolean;
  receiptHeader?: string;
  receiptFooter?: string;
  showLogo: boolean;
  showGstin: boolean;
  showCashierName: boolean;
  paperWidth: '58mm' | '80mm';
  invoicePrefix?: string;
  defaultOrderType: OrderType;
  tableCount: number;
  tablePrefix: string;
  sections: string[];
  kotStation: 'KITCHEN' | 'BAR' | 'ALL';
  language: 'English' | 'Hindi' | 'Marathi';
  currency: string;
  fssaiNumber?: string;
  upiId?: string;
  registrationType?: 'REGULAR' | 'COMPOSITION';
  compositionRate?: number;
  splitGst?: boolean;
  nextInvoice?: number;
  showAddressContact?: boolean;
  showTaxBreakdown?: boolean;
  hsnSummaryOnInvoice?: boolean;
  gstDeclaration?: string;
  defaultTableCapacity?: number;
  dineInEnabled?: boolean;
  takeawayEnabled?: boolean;
  deliveryEnabled?: boolean;
  orderPrefix?: string;
  kitchenSoundEnabled?: boolean;
  orderDelayThresholdMins?: number;
  terminalPin?: string;
  // Printer & Hardware Configuration
  receiptPrinter?: string;
  kotPrinter?: boolean;
  kotPrinterDevice?: string;
  directPrintEnabled?: boolean;
  cutPaper?: boolean;
  openCashDrawer?: boolean;
  receiptCopies?: string;
  kotCopies?: string;
  printReceiptOnPayment?: boolean;
  printKotWhenSent?: boolean;
}

export interface CafePrinterDevice {
  name: string;
  isDefault: boolean;
  status: 'READY' | 'ONLINE' | 'OFFLINE' | string;
  portName?: string;
  description?: string;
  isThermalCandidate?: boolean;
}

export interface HardwarePrintOptions {
  printerName?: string;
  copies?: number;
  paperWidth?: '80mm' | '58mm';
  cutPaper?: boolean;
  openCashDrawer?: boolean;
  kotId?: string;
  kotNumber?: string;
}

export interface HardwarePrintResponse {
  success: boolean;
  printerUsed: string;
  message: string;
  jobId?: string;
  timestamp?: string;
}

export interface AuthUser {
  id: number;
  username: string;
  fullName: string;
  role: UserRole;
  businessId: number;
}

// Purchase & Supply Chain Types
export interface CafeSupplier {
  id: number;
  businessId?: number;
  name: string;
  contact?: string;
  phone?: string;
  email?: string;
  category?: string;
  gstin?: string;
  state?: string;
  stateCode?: string;
  address?: string;
  status?: 'Active' | 'Inactive' | string;
}

export interface CafePurchaseOrderItem {
  id?: number;
  name: string;
  unit: string;
  qty: number;
  rate: number;
  tax: number;
  discount: number;
  amount: number;
}

export interface CafePurchaseOrder {
  id: number;
  businessId?: number;
  poNumber: string;
  supplier: string;
  orderDate: string;
  expectedDelivery?: string;
  status: 'Pending' | 'Approved' | 'Received' | 'Cancelled' | string;
  totalAmount: number;
  taxAmount: number;
  discountAmount: number;
  notes?: string;
  items: CafePurchaseOrderItem[];
}

export interface CafeGoodsReceiptItem {
  id?: number;
  name: string;
  orderedQty: number;
  receivedQty: number;
  unit: string;
  acceptedQty: number;
  rejectedQty: number;
  condition?: string;
}

export interface CafeGoodsReceipt {
  id: number;
  businessId?: number;
  grnNumber: string;
  poNumber: string;
  supplier: string;
  receivedDate: string;
  challanNumber?: string;
  receivedBy?: string;
  qualityStatus: 'Approved' | 'Partial' | 'Rejected' | string;
  totalReceivedAmount: number;
  notes?: string;
  items: CafeGoodsReceiptItem[];
}

export interface CafeSupplierInvoice {
  id: number;
  businessId?: number;
  invoiceNumber: string;
  grnNumber?: string;
  poNumber?: string;
  supplier: string;
  supplierGstin?: string;
  invoiceDate: string;
  dueDate?: string;
  taxableAmount?: number;
  taxRate?: number;
  totalAmount: number;
  paidAmount?: number;
  status?: 'Paid' | 'Partial' | 'Unpaid' | string;
}

export interface CafePurchaseReturnItem {
  id?: number;
  name: string;
  qty: number;
  unit: string;
  rate: number;
  amount: number;
  reason?: string;
}

export interface CafePurchaseReturn {
  id: number;
  businessId?: number;
  returnNumber?: string;
  poNumber?: string;
  supplier: string;
  returnDate: string;
  reason: string;
  totalAmount: number;
  status?: string;
  items?: CafePurchaseReturnItem[];
}

export interface CafePurchaseSummary {
  totalPurchases: number;
  pendingOrdersCount: number;
  suppliersCount: number;
  grnCount: number;
  pendingInvoicesAmount: number;
}

