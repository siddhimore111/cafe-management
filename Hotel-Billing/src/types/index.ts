export interface ApiResponse<T> {
  success: boolean;
  message: string;
  data: T;
  timestamp?: string;
}

export interface User {
  id: number;
  businessId: number;
  businessName: string;
  username: string;
  email: string;
  fullName: string;
  phone?: string;
  active: boolean;
  roles: string[];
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

export interface Industry {
  id: number;
  code: 'HOTEL' | 'MESS' | 'CAFE' | string;
  name: string;
  description: string;
  icon: string;
  active: boolean;
}

export interface Business {
  id: number;
  name: string;
  code: string;
  industryType?: 'HOTEL' | 'MESS' | 'CAFE' | string;
  planId?: string;
  ownerName?: string;
  status?: string;
  contactEmail?: string;
  phone?: string;
  address?: string;
  city?: string;
  state?: string;
  currency?: string;
  taxNumber?: string;
  active: boolean;
  enabledIndustries?: Industry[];
}

export interface IndustryContext {
  business: Business;
  selectedIndustry: Industry;
  availableModules: string[];
  dashboardRoute: string;
  message: string;
}

export interface AuthResponse {
  token: string;
  tokenType: string;
  user: User;
  business: Business;
}

/* --- Hotel Types --- */
export interface HotelRoom {
  id: number;
  businessId: number;
  roomNumber: string;
  roomType: string;
  floor: string;
  basePricePerNight: number;
  maxOccupancy: number;
  status: 'AVAILABLE' | 'OCCUPIED' | 'MAINTENANCE' | 'CLEANING' | string;
  amenities: string;
}

export interface HotelGuest {
  id: number;
  businessId: number;
  fullName: string;
  email: string;
  phone: string;
  idProofType: string;
  idProofNumber: string;
  address: string;
}

export interface HotelServiceItem {
  id: number;
  businessId: number;
  bookingId: number;
  serviceName: string;
  quantity: number;
  unitPrice: number;
  totalPrice: number;
  serviceTime: string;
  status: string;
}

export interface HotelBooking {
  id: number;
  businessId: number;
  roomId: number;
  roomNumber: string;
  roomType: string;
  guestId: number;
  guestName: string;
  guestPhone: string;
  checkInDate: string;
  checkOutDate: string;
  actualCheckIn?: string;
  actualCheckOut?: string;
  totalNights: number;
  totalAmount: number;
  bookingStatus: 'CONFIRMED' | 'CHECKED_IN' | 'CHECKED_OUT' | 'CANCELLED' | string;
  notes?: string;
  services: HotelServiceItem[];
}

/* --- Mess Types --- */
export interface MessPlan {
  id: number;
  businessId: number;
  planName: string;
  planType: 'MONTHLY' | 'DAILY' | 'TIFFIN_ONLY' | string;
  mealsIncluded: string;
  price: number;
  validityDays: number;
  totalMealsCount: number;
  description: string;
  active: boolean;
}

export interface MessCustomer {
  id: number;
  businessId: number;
  planId: number;
  planName: string;
  fullName: string;
  phone: string;
  email: string;
  joinDate: string;
  endDate: string;
  remainingMeals: number;
  tiffinEnabled: boolean;
  deliveryAddress?: string;
  tiffinSlot?: string;
  status: 'ACTIVE' | 'EXPIRED' | 'PAUSED' | string;
}

export interface MessMenu {
  id: number;
  businessId: number;
  dayOfWeek: string;
  mealTime: 'BREAKFAST' | 'LUNCH' | 'DINNER' | string;
  itemsDescription: string;
  special: boolean;
}

export interface MessAttendance {
  id: number;
  businessId: number;
  customerId: number;
  customerName: string;
  customerPhone: string;
  attendanceDate: string;
  mealTime: string;
  status: 'PRESENT' | 'ABSENT' | 'PACKED_TIFFIN' | string;
  createdAt: string;
}

export interface MessOrder {
  id: number;
  businessId: number;
  customerId?: number;
  customerName: string;
  orderType: string;
  deliveryStatus: string;
  totalAmount: number;
  deliveryAddress?: string;
  orderDate: string;
}

/* --- Cafe Types --- */
export interface CafeGstRate {
  id?: number;
  businessId?: number;
  rateName: string;
  ratePercentage: number;
  cgstPercentage?: number;
  sgstPercentage?: number;
  igstPercentage?: number;
  description?: string;
  isActive?: boolean;
  isDefault?: boolean;
  createdAt?: string;
}

export interface CafeHsnCode {
  id?: number;
  businessId?: number;
  code: string;
  description: string;
  categoryType: 'SERVICES' | 'GOODS' | string;
  taxRate: number;
  isActive?: boolean;
  createdAt?: string;
}

export interface CafeTable {
  id: number;
  businessId: number;
  tableNumber: string;
  seatingCapacity: number;
  status: 'AVAILABLE' | 'OCCUPIED' | 'BILLING' | 'CLEANING' | 'OUT_OF_SERVICE' | 'RESERVED' | string;
  section: string;
  currentOrderId?: number | null;
  currentOrderNumber?: string | null;
  guests?: number;
  note?: string;
  time?: string;
}

export interface CafeMenuItem {
  id: number;
  businessId: number;
  categoryName: string;
  itemName: string;
  description: string;
  price: number;
  vegetarian: boolean;
  preparationTimeMins: number;
  available: boolean;
  image?: string;
  customizations?: any[];
  hsnCode?: string;
  hsnDescription?: string;
  taxRate?: number;
  taxPreference?: 'TAXABLE' | 'EXEMPT' | 'NIL_RATED' | 'NON_GST' | string;
  taxInclusive?: boolean;
}

export interface CafeOrderItem {
  id: number | string;
  menuItemId?: number;
  itemName: string;
  quantity: number;
  unitPrice: number;
  totalPrice: number;
  specialInstructions?: string;
  notes?: string;
  variant?: string;
  kotId?: string;
  status?: 'PENDING' | 'PREPARING' | 'READY' | 'SERVED' | 'CANCELLED';
  hsnCode?: string;
  taxRate?: number;
  taxableAmount?: number;
  cgstAmount?: number;
  sgstAmount?: number;
  igstAmount?: number;
}

export interface CafeOrder {
  id: number;
  businessId: number;
  tableId?: number | null;
  tableNumber?: string;
  orderNumber: string;
  orderType: 'DINE_IN' | 'TAKEAWAY' | 'DELIVERY' | string;
  status: 'OPEN' | 'PREPARING' | 'READY' | 'SERVED' | 'BILL_REQUESTED' | 'PAID' | 'COMPLETED' | 'CANCELLED' | string;
  subtotal: number;
  taxAmount: number;
  taxableAmount?: number;
  cgstAmount?: number;
  sgstAmount?: number;
  igstAmount?: number;
  registrationType?: string;
  placeOfSupply?: string;
  customerGstin?: string;
  discountAmount?: number;
  serviceChargeAmount?: number;
  roundOffAmount?: number;
  totalAmount: number;
  notes?: string;
  customerName?: string;
  customerPhone?: string;
  deliveryAddress?: string;
  items: CafeOrderItem[];
  kotIds?: string[];
  billId?: string;
  createdAt: string;
  updatedAt?: string;
}

export interface CafeKOTItem {
  id: number | string;
  menuItemId?: number;
  itemName: string;
  quantity: number;
  notes?: string;
  variant?: string;
  image?: string;
}

export interface CafeKOT {
  id: string;
  kotNumber: string;
  orderId: number;
  orderNumber: string;
  tableId?: number | null;
  tableNumber: string;
  orderType: 'DINE_IN' | 'TAKEAWAY' | 'DELIVERY';
  status: 'PENDING' | 'PREPARING' | 'READY' | 'SERVED' | 'CANCELLED';
  priority?: 'High' | 'Medium' | 'Low';
  items: CafeKOTItem[];
  notes?: string;
  station?: string;
  customerName?: string;
  customerPhone?: string;
  deliveryAddress?: string;
  createdAt: string;
  servedAt?: string;
}

export interface CafeBill {
  id: string;
  billNumber: string;
  orderId: number;
  orderNumber: string;
  tableId?: number | null;
  tableNumber?: string;
  orderType?: 'DINE_IN' | 'TAKEAWAY' | 'DELIVERY' | string;
  customerName?: string;
  customerPhone?: string;
  deliveryAddress?: string;
  customerGstin?: string;
  placeOfSupply?: string;
  registrationType?: string;
  legalName?: string;
  tradeName?: string;
  stateCode?: string;
  invoiceType?: string;
  items: CafeOrderItem[];
  subtotal: number;
  taxableAmount?: number;
  gstRate: number;
  taxRate?: number;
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
  roundOff: number;
  grandTotal: number;
  status: 'BILL_REQUESTED' | 'PAID' | 'CANCELLED';
  createdAt: string;
  paidAt?: string;
  paymentId?: string;
  paymentMethod?: string;
}

export interface CafePayment {
  id: string;
  paymentId: string;
  billId: string;
  billNumber: string;
  orderId: number;
  orderNumber: string;
  tableId?: number | null;
  tableNumber?: string;
  customerName?: string;
  amount: number;
  paymentMethod: 'CASH' | 'UPI' | 'CARD' | 'WALLET';
  transactionRef?: string;
  status: 'PENDING' | 'SUCCESS' | 'FAILED' | 'CANCELLED' | 'REFUNDED';
  createdAt: string;
  completedAt?: string;
  notes?: string;
  tenderedAmount?: number;
  changeAmount?: number;
}

export interface CafeReceiptItem {
  itemName: string;
  quantity: number;
  unitPrice: number;
  totalPrice: number;
  notes?: string;
  hsnCode?: string;
  taxRate?: number;
  taxableAmount?: number;
  cgstAmount?: number;
  sgstAmount?: number;
  igstAmount?: number;
  taxAmount?: number;
}

export interface CafeReceiptPreview {
  businessId?: number;
  restaurantName: string;
  legalName?: string;
  tradeName?: string;
  stateCode?: string;
  placeOfSupply?: string;
  registrationType?: string;
  invoiceType?: string;
  customerGstin?: string;
  gstDeclaration?: string;
  headerTagline?: string;
  address?: string;
  phone?: string;
  email?: string;
  website?: string;
  gstNumber?: string;
  fssaiNumber?: string;
  wifiName?: string;
  wifiPassword?: string;
  paperWidth: '80mm' | '58mm' | string;
  orderType: 'DINE_IN' | 'TAKEAWAY' | 'DELIVERY' | string;
  receiptNumber: string;
  orderNumber: string;
  tableNumber?: string;
  cashier?: string;
  customerName?: string;
  customerPhone?: string;
  dateTime: string;
  items: CafeReceiptItem[];
  subtotal: number;
  taxableAmount?: number;
  discountPercentage?: number;
  discountAmount?: number;
  serviceChargeRate?: number;
  serviceChargeAmount?: number;
  cgstRate?: number;
  cgstAmount?: number;
  sgstRate?: number;
  sgstAmount?: number;
  igstRate?: number;
  igstAmount?: number;
  totalTax?: number;
  roundOff?: number;
  grandTotal: number;
  paymentMethod?: string;
  paymentStatus?: string;
  showLogo?: boolean;
  showGstin?: boolean;
  showAddress?: boolean;
  showPhone?: boolean;
  showEmail?: boolean;
  showTaxBreakup?: boolean;
  showWifiDetails?: boolean;
  showUpiQr?: boolean;
  upiId?: string;
  footerMessage?: string;
  termsAndConditions?: string;
  poweredByText?: string;
}

export interface CafePaymentMethodConfig {
  id: string;
  name: string;
  type?: 'CASH' | 'UPI' | 'CARD' | 'WALLET' | 'BANK' | 'CREDIT' | 'AGGREGATOR' | 'OTHER' | string;
  enabled: boolean;
  description?: string;
  isCustom?: boolean;
}

export interface CafeSettingsConfig {
  restaurantName: string;
  legalName?: string;
  tradeName?: string;
  state?: string;
  stateCode?: string;
  registrationType?: 'REGULAR' | 'COMPOSITION' | string;
  compositionRate?: number;
  logo?: string;
  ownerName?: string;
  phone: string;
  email: string;
  address: string;
  gst?: string;
  gstNumber?: string;
  pin?: string;
  website?: string;
  language?: string;
  dateFormat?: string;
  currency: string;
  timezone?: string;
  autoSave?: boolean;

  // Tax & Charges
  gstEnabled?: boolean;
  gstRate: number;
  taxRate?: number;
  cgstRate?: number;
  sgstRate?: number;
  igstRate?: number;
  splitGst?: boolean;
  gstType?: 'CGST_SGST' | 'IGST' | 'FLAT' | string;
  taxInclusivePricing?: boolean;
  serviceChargeEnabled?: boolean;
  serviceCharge?: number;
  serviceChargeRate?: number;
  roundOff: boolean;

  // Receipt / Invoice
  invoicePrefix: string;
  receiptHeader?: string;
  receiptFooter?: string;
  nextInvoice?: number | string;
  showGstin?: boolean;
  showAddressContact?: boolean;
  showTaxBreakdown?: boolean;
  hsnSummaryOnInvoice?: boolean;
  gstDeclaration?: string;
  invoiceFooterText?: string;
  printReceiptAfterPayment?: boolean;

  // Printer
  receiptPrinter?: string;
  kotPrinter?: boolean;
  kotPrinterDevice?: string;
  directPrintEnabled?: boolean;
  cutPaper?: boolean;
  openCashDrawer?: boolean;
  printReceiptOnPayment?: boolean;
  printKotWhenSent?: boolean;
  barcodeScanner?: string;
  receiptCopies?: string;
  kotCopies?: string;
  paperWidth?: '80mm' | '58mm';
  kotSoundAlert?: boolean;

  // Payment Methods (Configured as Tags & Structured Items)
  cashEnabled?: boolean;
  upiEnabled?: boolean;
  upiId?: string;
  cardEnabled?: boolean;
  walletEnabled?: boolean;
  paymentMethods?: string[];
  onlinePaymentMethods?: string[];
  paymentMethodItems?: CafePaymentMethodConfig[];

  // Floor & Tables
  tablePrefix?: string;
  totalTables?: number;
  defaultTableCapacity?: number;

  // Order / POS Preferences
  defaultOrderType?: 'DINE_IN' | 'TAKEAWAY' | 'DELIVERY';
  dineInEnabled?: boolean;
  takeawayEnabled?: boolean;
  deliveryEnabled?: boolean;
  orderPrefix?: string;
  hideOutOfStockInPos?: boolean;

  // Kitchen Workflow Preferences
  kitchenSoundEnabled?: boolean;
  orderDelayThresholdMins?: number;
}


/* --- Shared Core Types --- */
export interface Customer {
  id: number;
  businessId: number;
  name: string;
  phone: string;
  email?: string;
  address?: string;
  balance: number;
  loyaltyPoints: number;
}

export interface Supplier {
  id: number;
  businessId: number;
  name: string;
  company: string;
  phone: string;
  email?: string;
  address?: string;
  gstNumber?: string;
}

export interface Product {
  id: number;
  businessId: number;
  category: string;
  name: string;
  sku: string;
  unit: string;
  purchasePrice: number;
  sellingPrice: number;
  stockQuantity: number;
  minStockAlert: number;
  active: boolean;
  isLowStock?: boolean;
}

export interface StockMovement {
  id: number;
  businessId: number;
  productId: number;
  productName: string;
  productUnit: string;
  movementType: string;
  quantity: number;
  referenceId?: string;
  notes?: string;
  createdAt: string;
}

export interface InvoiceItem {
  id: number;
  productId?: number;
  description: string;
  quantity: number;
  unitPrice: number;
  taxRate: number;
  totalPrice: number;
}

export interface Invoice {
  id: number;
  businessId: number;
  industryId?: number;
  industryCode?: string;
  industryName?: string;
  customerId?: number;
  customerName: string;
  invoiceNumber: string;
  subtotal: number;
  taxAmount: number;
  discountAmount: number;
  grandTotal: number;
  paidAmount: number;
  status: 'PAID' | 'PENDING' | 'OVERDUE' | 'CANCELLED' | string;
  paymentMode: string;
  dueDate: string;
  notes?: string;
  items: InvoiceItem[];
  createdAt: string;
}

export interface Payment {
  id: number;
  businessId: number;
  invoiceId?: number;
  invoiceNumber?: string;
  customerId?: number;
  customerName?: string;
  amount: number;
  paymentMethod: string;
  transactionRef?: string;
  paymentDate: string;
  status: string;
  notes?: string;
}

export interface IndustryRevenue {
  industryCode: string;
  industryName: string;
  revenue: number;
  invoiceCount: number;
  percentage: number;
}

export interface TaxFinancialSummary {
  grossRevenue: number;
  totalDiscounts: number;
  taxableAmount: number;
  cgst: number;
  sgst: number;
  totalTax: number;
  totalExpenses: number;
  netProfit: number;
  profitMarginPercentage: number;
}

export interface PlanRevenueItem {
  planId: number;
  planName: string;
  planType: string;
  subscriberCount: number;
  monthlyPrice: number;
  totalRevenue: number;
  percentageOfTotal: number;
}

export interface DailyAttendanceStat {
  dayOfWeek: string;
  lunchAttendance: number;
  dinnerAttendance: number;
  tiffinDispatches: number;
  totalMeals: number;
}

export interface MessReport {
  totalSubscriptionRevenue: number;
  activeMembers: number;
  mealsServedToday: number;
  totalMealsServedMonth: number;
  tiffinDispatchesCount: number;
  activeTiffinMembers: number;
  attendanceRatePercentage: number;
  totalExpenses: number;
  netProfit: number;
  taxSummary: TaxFinancialSummary;
  planRevenueBreakdown: PlanRevenueItem[];
  attendanceByDay: DailyAttendanceStat[];
}

export interface RoomTypeReportItem {
  roomType: string;
  totalRooms: number;
  occupiedRooms: number;
  occupancyRate: number;
  basePrice: number;
  revenueGenerated: number;
}

export interface HotelReport {
  totalRoomRevenue: number;
  occupancyRatePercentage: number;
  totalRooms: number;
  occupiedRooms: number;
  availableRooms: number;
  totalBookings: number;
  todayCheckIns: number;
  todayCheckOuts: number;
  guestDiningRevenue: number;
  totalExpenses: number;
  netProfit: number;
  taxSummary: TaxFinancialSummary;
  roomTypeBreakdown: RoomTypeReportItem[];
}

export interface TopSellingCafeItem {
  itemId: number;
  itemName: string;
  category: string;
  unitsSold: number;
  unitPrice: number;
  totalRevenue: number;
  marginPercentage: number;
}

export interface CafeReport {
  totalPosSales: number;
  totalOrdersProcessed: number;
  dineInTableOrders: number;
  takeawayCounterOrders: number;
  averageOrderValue: number;
  inventoryConsumptionCost: number;
  totalExpenses: number;
  netProfit: number;
  taxSummary: TaxFinancialSummary;
  topSellingItems: TopSellingCafeItem[];
}

export interface IndustryReportWrapper {
  industryType: 'HOTEL' | 'MESS' | 'CAFE' | string;
  businessName: string;
  messReport?: MessReport;
  hotelReport?: HotelReport;
  cafeReport?: CafeReport;
}

export interface DashboardStats {
  totalRevenue: number;
  totalInvoices: number;
  activeCustomers: number;
  lowStockProductsCount: number;

  totalHotelRooms: number;
  occupiedHotelRooms: number;
  todayHotelBookings: number;
  hotelOccupancyRate: number;

  activeMessSubscribers: number;
  todayMessMealsServed: number;
  todayTiffinsDispatched: number;

  totalCafeTables: number;
  occupiedCafeTables: number;
  todayCafeOrders: number;
  todayCafeSales: number;

  revenueByIndustry: IndustryRevenue[];
}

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
  id: number;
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
  id: number;
  name: string;
  orderedQty: number;
  receivedQty: number;
  unit: string;
  acceptedQty: number;
  rejectedQty: number;
  condition: string;
}

export interface CafeGoodsReceipt {
  id: number;
  businessId?: number;
  grnNumber: string;
  poNumber: string;
  supplier: string;
  receivedDate: string;
  grnDate?: string;
  challanNumber?: string;
  receivedBy?: string;
  qualityStatus: 'Approved' | 'Partial' | 'Rejected' | string;
  status?: string;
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
  cgstAmount?: number;
  sgstAmount?: number;
  igstAmount?: number;
  totalAmount: number;
  paidAmount: number;
  balanceDue: number;
  paymentStatus: 'Paid' | 'Partial' | 'Unpaid' | string;
  itcEligibility?: 'ELIGIBLE' | 'INELIGIBLE_17_5' | 'INELIGIBLE_OTHER' | string;
  itcStatus?: 'CLAIMED' | 'REVERSED' | 'PENDING' | string;
  gstr2bMatchStatus?: 'MATCHED' | 'MISMATCH' | 'NOT_IN_2B' | 'PENDING' | string;
  placeOfSupply?: string;
}

export interface CafePurchaseReturnItem {
  id: number;
  name: string;
  qty: number;
  unit: string;
  rate: number;
  amount: number;
}

export interface CafePurchaseReturn {
  id: number;
  businessId?: number;
  returnNumber: string;
  grnNumber?: string;
  supplier: string;
  returnDate: string;
  reason?: string;
  creditAmount: number;
  status: 'Credit Note Received' | 'Pending' | string;
  items: CafePurchaseReturnItem[];
}

export interface CafePurchaseSummary {
  totalSuppliers: number;
  totalPurchaseOrders: number;
  pendingPurchaseOrders: number;
  totalGoodsReceipts: number;
  totalInvoices: number;
  totalSpend: number;
  totalCleared: number;
  outstandingLiabilities: number;
  totalCreditsClaimed: number;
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

