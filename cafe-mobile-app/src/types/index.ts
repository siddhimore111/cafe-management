export type OrderStatus =
  | 'OPEN'
  | 'PREPARING'
  | 'READY'
  | 'SERVED'
  | 'BILL_REQUESTED'
  | 'COMPLETED'
  | 'PAID'
  | 'CANCELLED';

export type OrderType = 'DINE_IN' | 'TAKEAWAY';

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
  | 'CARD';

export type UserRole =
  | 'ADMIN'
  | 'OWNER'
  | 'ADMIN_OWNER'
  | 'SINGLE_USER'
  | 'SUPER_ADMIN'
  | 'ROLE_ADMIN'
  | 'ROLE_OWNER'
  | 'ROLE_ADMIN_OWNER'
  | 'ROLE_SUPER_ADMIN'
  | 'MANAGER'
  | 'CAFE_ADMIN'
  | 'BRANCH_ADMIN'
  | 'BRANCH_STAFF'
  | 'BRANCH_USER'
  | 'CASHIER'
  | 'KITCHEN'
  | 'WAITER'
  | 'USER'
  | (string & {});

export interface CafeTable {
  id: number;
  businessId: number;
  branchId?: number | null;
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
  branchId?: number | null;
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
  branchId?: number | null;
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
  branchId?: number | null;
  orderId?: number | null;
  orderNumber?: string | null;
  kotNumber?: string | null;
  tableId?: number | null;
  tableNumber?: string | null;
  tableName?: string | null;
  customerName?: string | null;
  notes?: string | null;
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
  branchId?: number | null;
  billNumber: string;
  orderId: number;
  orderNumber: string;
  tableId?: number | null;
  tableNumber?: string | null;
  orderType?: string | null;
  customerName?: string | null;
  customerPhone?: string | null;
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
  branchId?: number | null;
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
  businessId?: number;
  restaurantName: string;
  ownerName?: string;
  tagline?: string;
  address?: string;
  city?: string;
  state?: string;
  stateCode?: string;
  pin?: string;
  pincode?: string;
  phone?: string;
  email?: string;
  website?: string;
  logo?: string;
  dateFormat?: string;
  timezone?: string;
  gstin?: string;
  gstNumber?: string;
  gst?: string;
  gstRegistered: boolean;
  gstEnabled?: boolean;
  taxRate: number;
  gstRate?: number;
  cgstRate?: number;
  sgstRate?: number;
  igstRate?: number;
  taxInclusive: boolean;
  taxInclusivePricing?: boolean;
  serviceCharge: number;
  serviceChargeRate?: number;
  serviceChargeEnabled: boolean;
  roundOff: boolean;
  paymentMethodItems?: CafePaymentMethodConfig[];
  paymentMethods?: string[];
  onlinePaymentMethods?: string[];
  enableCash: boolean;
  enableUPI: boolean;
  enableCard: boolean;
  enableWallet: boolean;
  cashEnabled?: boolean;
  upiEnabled?: boolean;
  cardEnabled?: boolean;
  walletEnabled?: boolean;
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
  bankName?: string;
  accountHolderName?: string;
  accountNumber?: string;
  ifscCode?: string;
  bankPhoneNumber?: string;
  registrationType?: 'REGULAR' | 'COMPOSITION';
  compositionRate?: number;
  splitGst?: boolean;
  nextInvoice?: number;
  showAddressContact?: boolean;
  showTaxBreakdown?: boolean;
  gstDeclaration?: string;
  defaultTableCapacity?: number;
  dineInEnabled?: boolean;
  takeawayEnabled?: boolean;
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
  showReceiptOnPayment?: boolean;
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
  branchId?: number;
}

export interface CafeBranch {
  id: number;
  businessId: number;
  branchName: string;
  branchCode?: string;
  address?: string;
  city?: string;
  state?: string;
  phone?: string;
  managerName?: string;
  status: 'ACTIVE' | 'INACTIVE';
  createdAt?: string;
  adminUsername?: string;
  adminPassword?: string;
}

export interface CreateBranchRequest {
  branchName: string;
  branchCode?: string;
  address?: string;
  city?: string;
  state?: string;
  phone?: string;
  managerName?: string;
  adminUsername?: string;
  adminPassword?: string;
}

export interface DashboardOverview {
  totalBranches: number;
  activeBranches: number;
  todayTotalSales: number;
  todayTotalOrders: number;
  monthlyTotalSales: number;
  totalSales?: number;
  totalBillingAmount?: number;
  collectedPayments: number;
  totalPurchases: number;
  estimatedGrossProfit: number;
  timeframe?: string;
  branchRankings: BranchSalesSummary[];
}

export interface BranchSalesSummary {
  branchId: number;
  branchName: string;
  city: string;
  status: string;
  totalSales: number;
  totalOrders: number;
  salesSharePercent: number;
}

export interface ProfitAnalysisResponse {
  totalRevenue: number;
  totalPurchases?: number;
  estimatedGrossProfit?: number;
  grossMarginPercent: number;
  branchBreakdown: {
    branchId: number;
    branchName: string;
    sales: number;
    purchaseCost: number;
    estimatedProfit: number;
  }[];
}

export interface PerformanceMetrics {
  avgBillValue: number;
  completedOrders: number;
  totalBills: number;
  activeTables: number;
  branchPerformance: {
    branchId: number;
    branchName: string;
    ordersCount: number;
    revenue: number;
    avgTicketSize: number;
  }[];
}



