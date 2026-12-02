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
  legalName?: string;
  tradeName?: string;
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

/* --- GST Reports Types --- */
export interface SalesGstInvoiceItem {
  id?: string;
  invoiceNumber: string;
  orderNumber?: string;
  invoiceDate: string;
  customerName?: string;
  customerGstin?: string;
  placeOfSupply?: string;
  registrationType?: string;
  invoiceType?: string;
  orderType?: string;
  status: string;
  taxableValue: number;
  taxableAmount?: number;
  gstRate?: number;
  cgst: number;
  cgstAmount?: number;
  sgst: number;
  sgstAmount?: number;
  igst: number;
  igstAmount?: number;
  totalGst: number;
  totalTax?: number;
  invoiceTotal: number;
  discountAmount?: number;
  roundOff?: number;
  grandTotal?: number;
  paymentMethod?: string;
}

export interface SalesGstReport {
  period?: string;
  totalInvoices: number;
  totalTaxableValue: number;
  totalTaxableAmount?: number;
  totalCgst: number;
  totalSgst: number;
  totalIgst: number;
  totalGst: number;
  totalInvoiceValue: number;
  totalInvoiceAmount?: number;
  invoices: SalesGstInvoiceItem[];
}

export interface PurchaseGstInvoiceItem {
  id?: number;
  invoiceNumber: string;
  supplierName: string;
  supplierGstin?: string;
  invoiceDate: string;
  placeOfSupply?: string;
  taxableValue: number;
  taxableAmount?: number;
  taxRate: number;
  cgst: number;
  cgstAmount?: number;
  sgst: number;
  sgstAmount?: number;
  igst: number;
  igstAmount?: number;
  totalGst: number;
  totalTax?: number;
  invoiceTotal: number;
  totalAmount?: number;
  itcEligibility: string;
  itcStatus: string;
  gstr2bMatchStatus: string;
  paymentStatus?: string;
}

export interface PurchaseGstReport {
  period?: string;
  totalInvoices: number;
  totalTaxableValue: number;
  totalTaxableAmount?: number;
  totalCgst: number;
  totalSgst: number;
  totalIgst: number;
  totalGst: number;
  totalTax?: number;
  totalPurchaseValue: number;
  totalPurchaseAmount?: number;
  totalEligibleItc: number;
  totalIneligibleItc: number;
  invoices: PurchaseGstInvoiceItem[];
}

export interface HsnSummaryItem {
  hsnCode: string;
  description: string;
  uqc?: string;
  categoryType?: string;
  totalQuantity: number;
  totalValue: number;
  taxableValue: number;
  taxRate: number;
  cgstAmount: number;
  sgstAmount: number;
  igstAmount: number;
  totalTaxAmount: number;
}

export interface HsnSummaryReport {
  period?: string;
  totalHsnCodes?: number;
  totalTaxableValue: number;
  totalTaxableAmount?: number;
  totalCgst: number;
  totalSgst: number;
  totalIgst: number;
  totalTax: number;
  totalQuantity: number;
  totalValue?: number;
  rows: HsnSummaryItem[];
  items?: HsnSummaryItem[];
}

export interface Gstr1PreparationReport {
  gstin?: string;
  legalName?: string;
  tradeName?: string;
  returnPeriod?: string;
  b2bInvoiceCount: number;
  b2bInvoicesCount?: number;
  b2bTaxableValue: number;
  b2bCgst?: number;
  b2bSgst?: number;
  b2bIgst?: number;
  b2bTotalTax: number;
  b2csInvoiceCount: number;
  b2csInvoicesCount?: number;
  b2csTaxableValue: number;
  b2csCgst?: number;
  b2csSgst?: number;
  b2csIgst?: number;
  b2csTotalTax: number;
  hsnSummaryCount?: number;
  totalTaxableValue?: number;
  totalCgst?: number;
  totalSgst?: number;
  totalIgst?: number;
  totalTax?: number;
  totalInvoiceValue?: number;
  b2bInvoices?: any[];
  b2csInvoices?: any[];
  hsnSummary?: HsnSummaryItem[];
  hsnItems?: HsnSummaryItem[];
  documentPrefix?: string;
  fromSerial?: string;
  toSerial?: string;
  totalIssued?: number;
  cancelledCount?: number;
  netIssued?: number;
}

export interface Gstr2bReconciliationRow {
  invoiceNumber: string;
  invoiceDate: string;
  supplierName: string;
  supplierGstin?: string;
  booksTaxable: number;
  booksTotalTax: number;
  gstr2bTaxable: number;
  gstr2bTotalTax: number;
  matchStatus: string;
  itcAction: string;
  remarks?: string;
}

export interface Gstr2bReconciliationReport {
  period?: string;
  totalRecordsInBooks?: number;
  totalRecordsIn2B?: number;
  totalBooksInvoices?: number;
  totalBooksTaxableAmount?: number;
  totalBooksTax?: number;
  matchedCount: number;
  matchedTax?: number;
  mismatchCount: number;
  mismatchedCount?: number;
  mismatchedTax?: number;
  missingIn2bCount: number;
  notIn2bCount?: number;
  notIn2bTax?: number;
  missingInBooksCount?: number;
  pendingCount?: number;
  itcAvailableInBooks: number;
  itcAvailableIn2B: number;
  reconciledItcAmount: number;
  differenceAmount: number;
  rows: Gstr2bReconciliationRow[];
  invoices?: PurchaseGstInvoiceItem[];
}

export interface Gstr3bSummaryReport {
  gstin?: string;
  legalName?: string;
  tradeName?: string;
  period?: string;
  returnPeriod?: string;
  outwardTaxableValue: number;
  outwardTaxableSupplies?: number;
  outwardCgst: number;
  outwardSgst: number;
  outwardIgst: number;
  outwardTotalTax: number;
  exemptNilTaxableValue?: number;
  itcAvailableCgst?: number;
  itcAvailableSgst?: number;
  itcAvailableIgst?: number;
  itcAvailableTotal: number;
  itcIneligibleCgst?: number;
  itcIneligibleSgst?: number;
  itcIneligibleIgst?: number;
  itcIneligibleTotal: number;
  ineligibleItcTotal?: number;
  netItcCgst: number;
  netItcSgst: number;
  netItcIgst: number;
  netItcTotal: number;
  netPayableCgst: number;
  netTaxPayableCgst?: number;
  netPayableSgst: number;
  netTaxPayableSgst?: number;
  netPayableIgst: number;
  netTaxPayableIgst?: number;
  netPayableTotal: number;
  netTaxPayableTotal?: number;
}



