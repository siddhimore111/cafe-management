import jsPDF from 'jspdf';
import autoTable from 'jspdf-autotable';
import { cafeService, getActiveBusinessId } from '../services/cafeService';
import { ownerReportService } from '../services/ownerReportService';
import { triggerDirectDownload, downloadPdfDoc } from './exportDownloadService';
import type {
  CafeBill,
  CafeMenuItem,
  CafeOrder,
  CafePayment,
  CafeSettingsConfig,
  CafeTable,
  Business,
  User,
} from '../types';

export interface BackupExpenseRow {
  id: string | number;
  expenseName: string;
  category: string;
  amount: number;
  paymentMode: string;
  expenseDate: string;
  description: string;
}

export interface BackupGstSalesRow {
  invoiceNumber: string;
  invoiceDate: string;
  customerName: string;
  customerGstin: string;
  taxableValue: number;
  cgst: number;
  sgst: number;
  igst: number;
  totalGst: number;
  invoiceTotal: number;
}

export interface BackupGstPurchaseRow {
  invoiceNumber: string;
  invoiceDate: string;
  supplierName: string;
  supplierGstin: string;
  taxableValue: number;
  cgstItc: number;
  sgstItc: number;
  igstItc: number;
  totalItc: number;
  invoiceTotal: number;
}

export interface BackupInvoiceRow {
  id: string;
  billNumber: string;
  customerName: string;
  grandTotal: number;
  paidAmount: number;
  dueAmount: number;
  paymentMethod: string;
  invoiceDate: string;
  status: string;
}

export interface BackupOrderRow {
  id: number | string;
  orderNumber: string;
  guestName: string;
  guests: number;
  source: string;
  table: string;
  discount: number;
  taxRate: number;
  totalAmount: number;
  sentKitchen: string;
  createdDate: string;
  createdDateShort: string;
  status: string;
}

export interface BackupPaymentRow {
  id: string;
  txnRef: string;
  amount: number;
  method: string;
  date: string;
  status: string;
  notes: string;
}

export interface CompiledOperationsBackupData {
  refCode: string;
  generatedAtDisplay: string;
  dateFileStamp: string;
  profile: {
    cafeName: string;
    businessCode: string;
    ownerName: string;
    email: string;
    phone: string;
    address: string;
    cityAndState: string;
    gstNumber: string;
  };
  summary: {
    totalSales: number;
    totalExpenses: number;
    netBalance: number;
    invoicesCount: number;
    ordersCount: number;
    paymentsCount: number;
    tablesCount: number;
    menuItemsCount: number;
    activeMenuItemsCount: number;
  };
  invoices: BackupInvoiceRow[];
  orders: BackupOrderRow[];
  payments: BackupPaymentRow[];
  expenses: BackupExpenseRow[];
  tables: CafeTable[];
  menuItems: CafeMenuItem[];
  gstr1Rows: BackupGstSalesRow[];
  gstr1Totals: {
    taxable: number;
    cgst: number;
    sgst: number;
    igst: number;
    totalTax: number;
    grandTotal: number;
  };
  gstr2Rows: BackupGstPurchaseRow[];
  gstr2Totals: {
    taxable: number;
    cgstItc: number;
    sgstItc: number;
    igstItc: number;
    totalItc: number;
    billTotal: number;
  };
  gstNetLiability: {
    outwardCgst: number;
    outwardSgst: number;
    outwardIgst: number;
    outwardTotal: number;
    itcCgst: number;
    itcSgst: number;
    itcIgst: number;
    itcTotal: number;
    netCgst: number;
    netSgst: number;
    netIgst: number;
    netTotal: number;
  };
}

const MONTHS_SHORT = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];

function formatDisplayDateTime(d: Date): string {
  const dd = String(d.getDate()).padStart(2, '0');
  const mmm = MONTHS_SHORT[d.getMonth()];
  const yyyy = d.getFullYear();
  let hours = d.getHours();
  const ampm = hours >= 12 ? 'PM' : 'AM';
  hours = hours % 12;
  if (hours === 0) hours = 12;
  const hh = String(hours).padStart(2, '0');
  const min = String(d.getMinutes()).padStart(2, '0');
  return `${dd}-${mmm}-${yyyy} ${hh}:${min} ${ampm}`;
}

function formatYyyyMmDd(raw?: string | null): string {
  if (!raw) return '';
  const str = String(raw).trim();
  const isoMatch = str.match(/^(\d{4}-\d{2}-\d{2})/);
  if (isoMatch) return isoMatch[1];
  const parsed = new Date(str);
  if (!isNaN(parsed.getTime())) {
    const y = parsed.getFullYear();
    const m = String(parsed.getMonth() + 1).padStart(2, '0');
    const d = String(parsed.getDate()).padStart(2, '0');
    return `${y}-${m}-${d}`;
  }
  return str.slice(0, 10);
}

function round2(n: number): number {
  return Number((Number(n) || 0).toFixed(2));
}

function csvCell(val: string | number | null | undefined): string {
  const str = String(val ?? '');
  if (/[",\r\n]/.test(str)) {
    return `"${str.replace(/"/g, '""')}"`;
  }
  return str;
}

function formatCsvNum(n: number): string {
  const rounded = round2(n);
  return Number.isInteger(rounded) ? String(rounded) : String(rounded);
}

function sanitizePdfText(val: unknown): string {
  return String(val ?? '')
    .replace(/[\u2018\u2019]/g, "'")
    .replace(/[\u201C\u201D]/g, '"')
    .replace(/\u20B9/g, 'Rs. ')
    .replace(/[^\x20-\x7E\n]/g, ' ')
    .trim();
}

function truncateText(text: string, maxLen: number): string {
  if (text.length <= maxLen) return text;
  return `${text.slice(0, Math.max(0, maxLen - 2))}..`;
}

function loadCachedLocalExpenses(businessId: number, branchId?: number | null): BackupExpenseRow[] {
  try {
    const key = `@cafe_expenses_${businessId || 'default'}_branch_${branchId || 'ALL'}`;
    const raw = typeof localStorage !== 'undefined' ? localStorage.getItem(key) : null;
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    if (!Array.isArray(parsed)) return [];
    return parsed.map((e: any, idx: number) => ({
      id: e.numericId ?? e.id ?? idx + 1,
      expenseName: String(e.title || e.expenseName || 'Expense'),
      category: String(e.category || 'GENERAL'),
      amount: Number(e.amount || 0),
      paymentMode: String(e.mode || e.paymentMode || 'CASH'),
      expenseDate: formatYyyyMmDd(e.date || e.expenseDate),
      description: String(e.notes || e.description || e.vendor || ''),
    }));
  } catch {
    return [];
  }
}

function getStoredJson<T = any>(key: string): T | null {
  try {
    const raw = typeof localStorage !== 'undefined' ? localStorage.getItem(key) : null;
    return raw ? (JSON.parse(raw) as T) : null;
  } catch {
    return null;
  }
}

export async function compileCafeOperationsBackupData(params: {
  formSettings?: CafeSettingsConfig;
  user?: User | null;
  business?: Business | null;
  branchId?: number | null;
}): Promise<CompiledOperationsBackupData> {
  const businessId = getActiveBusinessId();
  const branchId = params.branchId ?? params.user?.branchId ?? undefined;
  const allTimeGstParams = {
    businessId,
    dateFilter: 'custom',
    startDate: '2000-01-01',
    endDate: '2099-12-31',
  };

  const [
    settingsRes,
    billsRes,
    ordersRes,
    paymentsRes,
    expensesRes,
    tablesRes,
    menuRes,
    salesGstRes,
    purchaseGstRes,
    gstr3bRes,
  ] = await Promise.allSettled([
    cafeService.getSettings(true),
    cafeService.getBills(undefined, branchId ?? undefined, businessId),
    cafeService.getOrders(businessId, undefined, branchId ?? undefined),
    cafeService.getPayments(undefined, branchId ?? undefined, businessId),
    ownerReportService.getExpenses(businessId, branchId ?? undefined),
    cafeService.getTables(businessId, undefined, branchId ?? undefined),
    cafeService.getMenuItems(businessId, undefined, branchId ?? undefined),
    cafeService.getSalesGstReport(allTimeGstParams),
    cafeService.getPurchaseGstReport(allTimeGstParams),
    cafeService.getGstr3bSummary(allTimeGstParams),
  ]);

  const settings =
    settingsRes.status === 'fulfilled'
      ? settingsRes.value
      : params.formSettings || ({} as CafeSettingsConfig);
  const bills: CafeBill[] = billsRes.status === 'fulfilled' && Array.isArray(billsRes.value) ? billsRes.value : [];
  const orders: CafeOrder[] = ordersRes.status === 'fulfilled' && Array.isArray(ordersRes.value) ? ordersRes.value : [];
  const rawPayments: CafePayment[] =
    paymentsRes.status === 'fulfilled' && Array.isArray(paymentsRes.value) ? paymentsRes.value : [];
  const tables: CafeTable[] = tablesRes.status === 'fulfilled' && Array.isArray(tablesRes.value) ? tablesRes.value : [];
  const menuItems: CafeMenuItem[] = menuRes.status === 'fulfilled' && Array.isArray(menuRes.value) ? menuRes.value : [];

  const apiExpenses =
    expensesRes.status === 'fulfilled' && Array.isArray(expensesRes.value) ? expensesRes.value : [];
  const expenses: BackupExpenseRow[] =
    apiExpenses.length > 0
      ? apiExpenses.map((e: any, idx: number) => ({
          id: e.id ?? e.voucherCode ?? idx + 1,
          expenseName: String(e.title || e.expenseName || 'Expense'),
          category: String(e.category || 'GENERAL'),
          amount: Number(e.amount || 0),
          paymentMode: String(e.paymentMode || e.mode || 'CASH'),
          expenseDate: formatYyyyMmDd(e.expenseDate || e.date),
          description: String(e.notes || e.description || e.vendor || ''),
        }))
      : loadCachedLocalExpenses(businessId, branchId);

  const storedBiz = params.business || getStoredJson<Business>('ajalkar_business');
  const storedUser = params.user || getStoredJson<User>('ajalkar_user');

  // Map successful payments by billId and orderId
  const paidByBillId = new Map<string, number>();
  const methodByBillId = new Map<string, string>();
  const billByOrderId = new Map<number, CafeBill>();

  bills.forEach((b) => {
    if (b.orderId != null) billByOrderId.set(Number(b.orderId), b);
  });

  rawPayments.forEach((p) => {
    const st = String(p.status || '').toUpperCase();
    if (st === 'SUCCESS' || st === 'PAID' || st === 'COMPLETED') {
      const bKey = p.billId ? String(p.billId) : '';
      if (bKey) {
        paidByBillId.set(bKey, round2((paidByBillId.get(bKey) || 0) + Number(p.amount || 0)));
        if (!methodByBillId.get(bKey) && p.paymentMethod) {
          methodByBillId.set(bKey, String(p.paymentMethod));
        }
      }
    }
  });

  const invoices: BackupInvoiceRow[] = bills.map((b, idx) => {
    const grandTotal = round2(Number(b.grandTotal || 0));
    const upperStatus = String(b.status || 'PENDING').toUpperCase();
    const isPaid = upperStatus === 'PAID';
    const mappedPaid = paidByBillId.get(String(b.id));
    const paidAmount = mappedPaid != null ? round2(mappedPaid) : isPaid ? grandTotal : 0;
    const dueAmount = Math.max(0, round2(grandTotal - paidAmount));
    const statusLabel = upperStatus === 'PAID' ? 'PAID' : upperStatus === 'CANCELLED' ? 'CANCELLED' : 'UNPAID';
    return {
      id: String(b.id || idx + 1),
      billNumber: String(b.billNumber || `INV-${idx + 1}`),
      customerName: String(b.customerName || (b.tableNumber ? `Table ${b.tableNumber}` : '')),
      grandTotal,
      paidAmount,
      dueAmount,
      paymentMethod: String(
        b.paymentMethod || methodByBillId.get(String(b.id)) || (isPaid ? 'CASH' : '')
      ),
      invoiceDate: formatYyyyMmDd(b.createdAt || b.paidAt),
      status: statusLabel,
    };
  });

  const orderRows: BackupOrderRow[] = orders.map((o: any, idx: number) => {
    const linkedBill = billByOrderId.get(Number(o.id));
    const tableLabel = o.tableNumber
      ? String(o.tableNumber)
      : o.tableId
      ? `Table ${o.tableId}`
      : o.orderType === 'TAKEAWAY'
      ? 'Takeaway'
      : '';
    const sentKitchen =
      (Array.isArray(o.kotIds) && o.kotIds.length > 0) ||
      String(o.status || '').toUpperCase() !== 'OPEN'
        ? 'YES'
        : 'NO';
    return {
      id: o.id ?? idx + 1,
      orderNumber: String(o.orderNumber || `ORD-${o.id ?? idx + 1}`),
      guestName: String(o.customerName || 'Guest'),
      guests: Number(o.guests ?? o.guestCount ?? 1),
      source: String(o.source || 'INTERNAL').toUpperCase(),
      table: tableLabel,
      discount: round2(Number(o.discountAmount || 0)),
      taxRate: Number(linkedBill?.gstRate ?? settings?.gstRate ?? settings?.taxRate ?? 5),
      totalAmount: round2(Number(o.totalAmount || 0)),
      sentKitchen,
      createdDate: String(o.createdAt || ''),
      createdDateShort: formatYyyyMmDd(o.createdAt),
      status: String(o.status || 'OPEN').toUpperCase(),
    };
  });

  const paymentRows: BackupPaymentRow[] = rawPayments.map((p, idx) => ({
    id: String(p.id || idx + 1),
    txnRef: String(p.transactionRef || p.paymentId || `TXN-${idx + 1}`),
    amount: round2(Number(p.amount || 0)),
    method: String(p.paymentMethod || 'CASH').toUpperCase(),
    date: formatYyyyMmDd(p.completedAt || p.createdAt),
    status: String(p.status || 'SUCCESS').toUpperCase(),
    notes: String(p.notes || (p.tableNumber ? `Payment for ${p.tableNumber}` : '')),
  }));

  // GSTR-1 Sales rows
  const salesGst = salesGstRes.status === 'fulfilled' ? salesGstRes.value : null;
  let gstr1Rows: BackupGstSalesRow[] = [];

  if (salesGst && Array.isArray(salesGst.invoices) && salesGst.invoices.length > 0) {
    gstr1Rows = salesGst.invoices.map((inv: any) => {
      const taxable = round2(Number(inv.taxableValue ?? 0));
      const cgst = round2(Number(inv.cgst ?? 0));
      const sgst = round2(Number(inv.sgst ?? 0));
      const igst = round2(Number(inv.igst ?? 0));
      const totalTax = round2(Number(inv.totalGst ?? cgst + sgst + igst));
      const grandTotal = round2(Number(inv.invoiceTotal ?? taxable + totalTax));
      return {
        invoiceNumber: String(inv.invoiceNumber || '-'),
        invoiceDate: formatYyyyMmDd(inv.invoiceDate),
        customerName: String(inv.customerName || 'Consumer'),
        customerGstin: String(inv.customerGstin || 'B2C Consumer'),
        taxableValue: taxable,
        cgst,
        sgst,
        igst,
        totalGst: totalTax,
        invoiceTotal: grandTotal,
      };
    });
  } else {
    gstr1Rows = bills
      .filter((b) => String(b.status || '').toUpperCase() !== 'CANCELLED')
      .map((b, idx) => {
        const grandTotal = round2(Number(b.grandTotal || 0));
        let totalGst = round2(Number(b.gstAmount || 0));
        let cgst = round2(Number(b.cgstAmount || 0));
        let sgst = round2(Number(b.sgstAmount || 0));
        const igst = round2(Number(b.igstAmount || 0));
        if (cgst === 0 && sgst === 0 && igst === 0 && totalGst > 0) {
          cgst = round2(totalGst / 2);
          sgst = round2(totalGst - cgst);
        }
        const taxableValue = round2(
          Number(b.taxableAmount ?? b.subtotal ?? Math.max(0, grandTotal - totalGst))
        );
        return {
          invoiceNumber: String(b.billNumber || `INV-${idx + 1}`),
          invoiceDate: formatYyyyMmDd(b.createdAt),
          customerName: String(b.customerName || 'Consumer'),
          customerGstin: String(b.customerGstin || 'B2C Consumer'),
          taxableValue,
          cgst,
          sgst,
          igst,
          totalGst,
          invoiceTotal: grandTotal,
        };
      });
  }

  const gstr1Totals = gstr1Rows.reduce(
    (acc, r) => ({
      taxable: round2(acc.taxable + r.taxableValue),
      cgst: round2(acc.cgst + r.cgst),
      sgst: round2(acc.sgst + r.sgst),
      igst: round2(acc.igst + r.igst),
      totalTax: round2(acc.totalTax + r.totalGst),
      grandTotal: round2(acc.grandTotal + r.invoiceTotal),
    }),
    { taxable: 0, cgst: 0, sgst: 0, igst: 0, totalTax: 0, grandTotal: 0 }
  );

  // GSTR-2 Purchase rows
  const purchaseGst = purchaseGstRes.status === 'fulfilled' ? purchaseGstRes.value : null;
  const gstr2Rows: BackupGstPurchaseRow[] = (purchaseGst?.invoices || []).map((inv: any) => {
    const taxable = round2(Number(inv.taxableValue ?? 0));
    const cgst = round2(Number(inv.cgst ?? 0));
    const sgst = round2(Number(inv.sgst ?? 0));
    const igst = round2(Number(inv.igst ?? 0));
    const totalItc = round2(Number(inv.totalGst ?? cgst + sgst + igst));
    const total = round2(Number(inv.invoiceTotal ?? taxable + totalItc));
    return {
      invoiceNumber: String(inv.invoiceNumber || '-'),
      invoiceDate: formatYyyyMmDd(inv.invoiceDate),
      supplierName: String(inv.supplierName || '-'),
      supplierGstin: String(inv.supplierGstin || ''),
      taxableValue: taxable,
      cgstItc: cgst,
      sgstItc: sgst,
      igstItc: igst,
      totalItc,
      invoiceTotal: total,
    };
  });

  const gstr2Totals = gstr2Rows.reduce(
    (acc, r) => ({
      taxable: round2(acc.taxable + r.taxableValue),
      cgstItc: round2(acc.cgstItc + r.cgstItc),
      sgstItc: round2(acc.sgstItc + r.sgstItc),
      igstItc: round2(acc.igstItc + r.igstItc),
      totalItc: round2(acc.totalItc + r.totalItc),
      billTotal: round2(acc.billTotal + r.invoiceTotal),
    }),
    { taxable: 0, cgstItc: 0, sgstItc: 0, igstItc: 0, totalItc: 0, billTotal: 0 }
  );

  const gstr3b = gstr3bRes.status === 'fulfilled' ? gstr3bRes.value : null;
  const outwardCgst = gstr1Rows.length > 0 ? gstr1Totals.cgst : round2(Number(gstr3b?.outwardCgst || 0));
  const outwardSgst = gstr1Rows.length > 0 ? gstr1Totals.sgst : round2(Number(gstr3b?.outwardSgst || 0));
  const outwardIgst = gstr1Rows.length > 0 ? gstr1Totals.igst : round2(Number(gstr3b?.outwardIgst || 0));
  const outwardTotal = round2(outwardCgst + outwardSgst + outwardIgst);

  const itcCgst = gstr2Rows.length > 0 ? gstr2Totals.cgstItc : round2(Number(gstr3b?.itcAvailableCgst || 0));
  const itcSgst = gstr2Rows.length > 0 ? gstr2Totals.sgstItc : round2(Number(gstr3b?.itcAvailableSgst || 0));
  const itcIgst = gstr2Rows.length > 0 ? gstr2Totals.igstItc : round2(Number(gstr3b?.itcAvailableIgst || 0));
  const itcTotal = round2(itcCgst + itcSgst + itcIgst);

  const netCgst = Math.max(0, round2(outwardCgst - itcCgst));
  const netSgst = Math.max(0, round2(outwardSgst - itcSgst));
  const netIgst = Math.max(0, round2(outwardIgst - itcIgst));
  const netTotal = round2(netCgst + netSgst + netIgst);

  const successfulPayments = paymentRows.filter(
    (p) => p.status !== 'FAILED' && p.status !== 'CANCELLED'
  );
  const totalSales = round2(
    successfulPayments.length > 0
      ? successfulPayments.reduce((s, p) => s + p.amount, 0)
      : invoices.reduce((s, inv) => s + inv.paidAmount, 0)
  );
  const totalExpenses = round2(expenses.reduce((s, e) => s + e.amount, 0));
  const netBalance = round2(totalSales - totalExpenses);

  const now = new Date();
  const refCode = `CAF-${Math.floor(10000 + Math.random() * 90000)}`;
  const dateFileStamp = now.toISOString().split('T')[0];

  const cafeName = String(settings?.restaurantName || storedBiz?.name || 'AJALKAR Cafe & Bistro').trim();
  const businessCode = String(storedBiz?.code || `CAFE_BIZ_${businessId}`).trim();
  const ownerName = String(settings?.ownerName || storedUser?.fullName || storedUser?.username || 'Admin').trim();
  const email = String(settings?.email || storedUser?.email || '').trim();
  const phone = String(settings?.phone || storedUser?.phone || '').trim();
  const address = String(settings?.address || '').trim();
  const cityPart = String((settings as any)?.city || '').trim();
  const statePart = String(settings?.state || '').trim();
  const cityAndState = [cityPart, statePart].filter(Boolean).join(', ');
  const gstNumber = String(settings?.gstNumber || settings?.gst || '').trim();

  return {
    refCode,
    generatedAtDisplay: formatDisplayDateTime(now),
    dateFileStamp,
    profile: {
      cafeName,
      businessCode,
      ownerName,
      email,
      phone,
      address,
      cityAndState,
      gstNumber,
    },
    summary: {
      totalSales,
      totalExpenses,
      netBalance,
      invoicesCount: invoices.length,
      ordersCount: orderRows.length,
      paymentsCount: paymentRows.length,
      tablesCount: tables.length,
      menuItemsCount: menuItems.length,
      activeMenuItemsCount: menuItems.filter((m) => m.available !== false).length,
    },
    invoices,
    orders: orderRows,
    payments: paymentRows,
    expenses,
    tables,
    menuItems,
    gstr1Rows,
    gstr1Totals,
    gstr2Rows,
    gstr2Totals,
    gstNetLiability: {
      outwardCgst,
      outwardSgst,
      outwardIgst,
      outwardTotal,
      itcCgst,
      itcSgst,
      itcIgst,
      itcTotal,
      netCgst,
      netSgst,
      netIgst,
      netTotal,
    },
  };
}

export function buildOperationsBackupCsvContent(data: CompiledOperationsBackupData): string {
  const { profile, summary } = data;
  const rows: (string | number | null | undefined)[][] = [
    [`${profile.cafeName} - Daily Operations Data Backup`, ''],
    [`Backup Reference: ${data.refCode} | Generated At: ${data.generatedAtDisplay}`, ''],
    ['', ''],
    ['PROPERTY / CAFE DETAILS', ''],
    ['Cafe / Business Name', profile.cafeName],
    ['Business Code', profile.businessCode],
    ['Owner / Administrator', profile.ownerName],
    ['Contact Email', profile.email],
    ['Phone / Mobile', profile.phone],
    ['Address', profile.address],
    ['City & State', profile.cityAndState],
    ['Tax / GST Number', profile.gstNumber],
    ['', ''],
    ['OPERATIONS & FINANCIAL SUMMARY', ''],
    ['Total Sales Amount (Payments)', formatCsvNum(summary.totalSales)],
    ['Total Operating Expenses', formatCsvNum(summary.totalExpenses)],
    ['Net Balance / Margin', formatCsvNum(summary.netBalance)],
    ['Total Invoices Issued', summary.invoicesCount],
    ['Total Guest Orders', summary.ordersCount],
    ['Total Payments Recorded', summary.paymentsCount],
    ['Total Dining Tables', summary.tablesCount],
    ['Total Active Menu Items', summary.activeMenuItemsCount],

    // 1. Invoices
    [
      'Invoice ID',
      'Invoice Number',
      'Customer / Guest',
      'Grand Total',
      'Paid Amount',
      'Due Amount',
      'Payment Method',
      'Invoice Date',
      'Status',
    ],
    ...data.invoices.map((inv) => [
      inv.id,
      inv.billNumber,
      inv.customerName,
      formatCsvNum(inv.grandTotal),
      formatCsvNum(inv.paidAmount),
      formatCsvNum(inv.dueAmount),
      inv.paymentMethod,
      inv.invoiceDate,
      inv.status,
    ]),

    // 2. Orders
    [
      'Order ID',
      'Order Number',
      'Guest Name',
      'Guests',
      'Source',
      'Table',
      'Discount',
      'Tax Rate',
      'Total Amount',
      'Sent Kitchen',
      'Created Date',
      'Status',
    ],
    ...data.orders.map((ord) => [
      ord.id,
      ord.orderNumber,
      ord.guestName,
      ord.guests,
      ord.source,
      ord.table,
      formatCsvNum(ord.discount),
      formatCsvNum(ord.taxRate),
      formatCsvNum(ord.totalAmount),
      ord.sentKitchen,
      ord.createdDate,
      ord.status,
    ]),

    // 3. Payments
    ['Payment ID', 'Transaction Reference', 'Amount', 'Payment Method', 'Payment Date', 'Status', 'Notes'],
    ...data.payments.map((pay) => [
      pay.id,
      pay.txnRef,
      formatCsvNum(pay.amount),
      pay.method,
      pay.date,
      pay.status,
      pay.notes,
    ]),

    // 4. Expenses
    ['Expense ID', 'Expense Name', 'Category', 'Amount', 'Payment Mode', 'Expense Date', 'Description'],
    ...data.expenses.map((exp) => [
      exp.id,
      exp.expenseName,
      exp.category,
      formatCsvNum(exp.amount),
      exp.paymentMode,
      exp.expenseDate,
      exp.description,
    ]),

    // 5. Dining Tables
    ['Table ID', 'Table Name', 'Area / Section', 'Capacity (Seats)', 'Status', 'Notes'],
    ...data.tables.map((t) => [
      t.id,
      t.tableNumber,
      t.section || 'Main Dining',
      t.seatingCapacity ?? 4,
      t.status || 'AVAILABLE',
      t.note || '',
    ]),

    // 6. Menu Items
    ['Item ID', 'Item Name', 'Category', 'Price', 'Status', 'Description'],
    ...data.menuItems.map((m) => [
      m.id,
      m.itemName,
      m.categoryName,
      formatCsvNum(Number(m.price || 0)),
      m.available !== false ? 'ACTIVE' : 'INACTIVE',
      m.description || m.itemName,
    ]),

    // 7. GSTR-1 Outward Supplies
    [`${profile.cafeName} - GSTR-1 Outward Supplies (Sales Tax Report)`, '', '', '', '', '', '', '', '', ''],
    [`GSTIN: ${profile.gstNumber} | Ref: ${data.refCode} | Date: ${data.generatedAtDisplay}`, '', '', '', '', '', '', '', '', ''],
    ['', '', '', '', '', '', '', '', '', ''],
    [
      'Invoice #',
      'Date',
      'Customer Name',
      'Customer GSTIN',
      'Taxable Value (Rs.)',
      'CGST (Rs.)',
      'SGST (Rs.)',
      'IGST (Rs.)',
      'Total Tax (Rs.)',
      'Grand Total (Rs.)',
    ],
    ...data.gstr1Rows.map((r) => [
      r.invoiceNumber,
      r.invoiceDate,
      r.customerName,
      r.customerGstin,
      formatCsvNum(r.taxableValue),
      formatCsvNum(r.cgst),
      formatCsvNum(r.sgst),
      formatCsvNum(r.igst),
      formatCsvNum(r.totalGst),
      formatCsvNum(r.invoiceTotal),
    ]),
    [
      `TOTAL (${data.gstr1Rows.length})`,
      '',
      '',
      '',
      formatCsvNum(data.gstr1Totals.taxable),
      formatCsvNum(data.gstr1Totals.cgst),
      formatCsvNum(data.gstr1Totals.sgst),
      formatCsvNum(data.gstr1Totals.igst),
      formatCsvNum(data.gstr1Totals.totalTax),
      formatCsvNum(data.gstr1Totals.grandTotal),
    ],

    // 8. GSTR-2 Inward Supplies
    [`${profile.cafeName} - GSTR-2 Inward Supplies & Input Tax Credit (ITC)`, '', '', '', '', '', '', '', '', ''],
    [`GSTIN: ${profile.gstNumber} | Ref: ${data.refCode} | Date: ${data.generatedAtDisplay}`, '', '', '', '', '', '', '', '', ''],
    ['', '', '', '', '', '', '', '', '', ''],
    [
      'Bill / Inv #',
      'Date',
      'Supplier Name',
      'Supplier GSTIN',
      'Taxable (Rs.)',
      'CGST ITC (Rs.)',
      'SGST ITC (Rs.)',
      'IGST ITC (Rs.)',
      'Total ITC (Rs.)',
      'Total Amount (Rs.)',
    ],
    ...data.gstr2Rows.map((r) => [
      r.invoiceNumber,
      r.invoiceDate,
      r.supplierName,
      r.supplierGstin,
      formatCsvNum(r.taxableValue),
      formatCsvNum(r.cgstItc),
      formatCsvNum(r.sgstItc),
      formatCsvNum(r.igstItc),
      formatCsvNum(r.totalItc),
      formatCsvNum(r.invoiceTotal),
    ]),
    [
      `TOTAL (${data.gstr2Rows.length})`,
      '',
      '',
      '',
      formatCsvNum(data.gstr2Totals.taxable),
      formatCsvNum(data.gstr2Totals.cgstItc),
      formatCsvNum(data.gstr2Totals.sgstItc),
      formatCsvNum(data.gstr2Totals.igstItc),
      formatCsvNum(data.gstr2Totals.totalItc),
      formatCsvNum(data.gstr2Totals.billTotal),
    ],

    // 9. GST Net Liability & ITC Reconciliation
    [`${profile.cafeName} - GST Net Liability & ITC Reconciliation`, '', '', ''],
    [`Report Reference: ${data.refCode} | Generated At: ${data.generatedAtDisplay}`, '', '', ''],
    ['', '', '', ''],
    ['Tax Head', 'Output Tax Liability (A)', 'Eligible ITC (B)', 'Net GST Payable (A - B)'],
    [
      'Central GST (CGST)',
      formatCsvNum(data.gstNetLiability.outwardCgst),
      formatCsvNum(data.gstNetLiability.itcCgst),
      formatCsvNum(data.gstNetLiability.netCgst),
    ],
    [
      'State GST (SGST)',
      formatCsvNum(data.gstNetLiability.outwardSgst),
      formatCsvNum(data.gstNetLiability.itcSgst),
      formatCsvNum(data.gstNetLiability.netSgst),
    ],
    [
      'Integrated GST (IGST)',
      formatCsvNum(data.gstNetLiability.outwardIgst),
      formatCsvNum(data.gstNetLiability.itcIgst),
      formatCsvNum(data.gstNetLiability.netIgst),
    ],
    [
      'TOTAL NET GST PAYABLE',
      formatCsvNum(data.gstNetLiability.outwardTotal),
      formatCsvNum(data.gstNetLiability.itcTotal),
      formatCsvNum(data.gstNetLiability.netTotal),
    ],
  ];

  return '\uFEFF' + rows.map((row) => row.map(csvCell).join(',')).join('\r\n');
}

export function exportCafeOperationsBackupCsv(data: CompiledOperationsBackupData): string {
  const filename = `${data.profile.cafeName.replace(/[^a-zA-Z0-9]+/g, '_')}_Operations_Backup_${data.dateFileStamp}.csv`;
  const csvContent = buildOperationsBackupCsvContent(data);
  const blob = new Blob([csvContent], { type: 'text/csv;charset=utf-8;' });
  triggerDirectDownload(blob, filename);
  return filename;
}

export function exportCafeOperationsBackupPdf(data: CompiledOperationsBackupData): string {
  const doc = new jsPDF({ unit: 'mm', format: 'a4', orientation: 'portrait' });
  const { profile, summary } = data;
  const filename = `${profile.cafeName.replace(/[^a-zA-Z0-9]+/g, '_')}_Operations_Backup_${data.dateFileStamp}.pdf`;

  const NAVY: [number, number, number] = [30, 58, 138]; // #1E3A8A
  const SLATE_TEXT: [number, number, number] = [71, 85, 105];
  const DARK_TEXT: [number, number, number] = [15, 23, 42];
  const GREEN_TEXT: [number, number, number] = [21, 128, 61];
  const LIGHT_BG: [number, number, number] = [248, 250, 252];
  const BORDER_GRAY: [number, number, number] = [203, 213, 225];
  const BANNER_GREEN: [number, number, number] = [74, 222, 128];

  const drawRunningHeaderAndFooter = (pageNum: number) => {
    if (pageNum >= 2) {
      doc.setFillColor(...NAVY);
      doc.rect(14, 6, 182, 9.5, 'F');
      doc.setTextColor(255, 255, 255);
      doc.setFont('helvetica', 'bold');
      doc.setFontSize(8.5);
      doc.text(
        sanitizePdfText(`${profile.cafeName.toUpperCase()} - Daily Operations Backup | Ref: ${data.refCode}`),
        18,
        12.2
      );
      doc.setFont('helvetica', 'normal');
      doc.text(`Page ${pageNum}`, 192, 12.2, { align: 'right' });
    }

    doc.setDrawColor(...BORDER_GRAY);
    doc.setLineWidth(0.2);
    doc.line(14, 283, 196, 283);
    doc.setFont('helvetica', 'normal');
    doc.setFontSize(7.5);
    doc.setTextColor(100, 116, 139);
    doc.text(
      sanitizePdfText(`${profile.cafeName} POS Management Suite - Automated Daily Backup Report`),
      14,
      288
    );
    doc.text(`Page ${pageNum}`, 196, 288, { align: 'right' });
  };

  // Page 1 Hero Banner (#1E3A8A)
  doc.setFillColor(...NAVY);
  doc.rect(14, 8, 182, 22, 'F');

  doc.setTextColor(255, 255, 255);
  doc.setFont('helvetica', 'bold');
  doc.setFontSize(14);
  doc.text(truncateText(sanitizePdfText(`${profile.cafeName.toUpperCase()} - OPERATIONS BACKUP`), 46), 19, 17);

  doc.setFont('helvetica', 'normal');
  doc.setFontSize(8.5);
  doc.setTextColor(219, 234, 254);
  doc.text('Cafe POS & Billing Management - Full Operations Report', 19, 24);

  doc.setFont('helvetica', 'bold');
  doc.setFontSize(9.5);
  doc.setTextColor(...BANNER_GREEN);
  doc.text('STATUS: SUCCESS', 191, 17, { align: 'right' });

  doc.setFont('helvetica', 'normal');
  doc.setFontSize(8.5);
  doc.setTextColor(219, 234, 254);
  doc.text(`Ref: ${data.refCode}`, 191, 24, { align: 'right' });

  // Page 1 Profile & Backup Info Box
  doc.setFillColor(...LIGHT_BG);
  doc.setDrawColor(...BORDER_GRAY);
  doc.setLineWidth(0.35);
  doc.roundedRect(14, 34, 182, 25, 2, 2, 'FD');

  doc.setFont('helvetica', 'bold');
  doc.setFontSize(9.5);
  doc.setTextColor(...NAVY);
  doc.text('CAFE PROFILE & BACKUP INFO', 18, 40.5);

  doc.setFont('helvetica', 'normal');
  doc.setFontSize(7.8);
  doc.setTextColor(51, 65, 85);
  doc.text(
    truncateText(sanitizePdfText(`Property: ${profile.cafeName} | Code: ${profile.businessCode}`), 58),
    18,
    46
  );
  doc.text(
    truncateText(sanitizePdfText(`Email: ${profile.email || '-'} | Phone: ${profile.phone || '-'}`), 58),
    18,
    50.8
  );
  doc.text(
    sanitizePdfText(`Backup Date: ${data.generatedAtDisplay} | Ref: ${data.refCode}`),
    18,
    55.6
  );

  // Middle Financials
  doc.setFont('helvetica', 'bold');
  doc.setFontSize(8);
  doc.setTextColor(...DARK_TEXT);
  doc.text(`Total Sales: Rs. ${summary.totalSales.toFixed(2)}`, 114, 41.5);
  doc.text(`Total Expenses: Rs. ${summary.totalExpenses.toFixed(2)}`, 114, 47.5);
  doc.setTextColor(...GREEN_TEXT);
  doc.text(`Net Balance: Rs. ${summary.netBalance.toFixed(2)}`, 114, 53.5);

  // Right Counts
  doc.setFont('helvetica', 'normal');
  doc.setFontSize(7.8);
  doc.setTextColor(...SLATE_TEXT);
  doc.text(`Invoices: ${summary.invoicesCount}`, 160, 41.5);
  doc.text(`Orders: ${summary.ordersCount}`, 160, 47.5);
  doc.text(`Tables: ${summary.tablesCount} | Menu: ${summary.menuItemsCount}`, 160, 53.5);

  drawRunningHeaderAndFooter(1);

  let curY = 66;

  const drawSection = (
    title: string,
    subtitle: string,
    head: string[],
    body: (string | number)[][],
    colWidths: number[],
    rightAlignCols: number[] = []
  ) => {
    if (curY > 246) {
      doc.addPage();
      drawRunningHeaderAndFooter((doc as any).internal.getNumberOfPages());
      curY = 21;
    }

    doc.setFont('helvetica', 'bold');
    doc.setFontSize(10.5);
    doc.setTextColor(...NAVY);
    doc.text(sanitizePdfText(title), 14, curY);

    doc.setFont('helvetica', 'normal');
    doc.setFontSize(8);
    doc.setTextColor(...SLATE_TEXT);
    doc.text(sanitizePdfText(subtitle), 196, curY, { align: 'right' });

    doc.setDrawColor(...NAVY);
    doc.setLineWidth(0.5);
    doc.line(14, curY + 1.8, 196, curY + 1.8);

    const columnStyles: Record<number, any> = {};
    colWidths.forEach((w, idx) => {
      columnStyles[idx] = {
        cellWidth: w,
        ...(rightAlignCols.includes(idx) ? { halign: 'right' } : {}),
      };
    });

    const tableBody =
      body.length > 0
        ? body
        : [['No records available', ...Array(Math.max(0, head.length - 1)).fill('')]];

    autoTable(doc, {
      startY: curY + 3.2,
      margin: { top: 20, right: 14, bottom: 18, left: 14 },
      theme: 'striped',
      headStyles: {
        fillColor: NAVY,
        textColor: [255, 255, 255],
        fontStyle: 'bold',
        fontSize: 7.8,
        cellPadding: { top: 2, right: 2.2, bottom: 2, left: 2.2 },
      },
      bodyStyles: {
        fontSize: 7.3,
        textColor: DARK_TEXT,
        cellPadding: { top: 1.8, right: 2.2, bottom: 1.8, left: 2.2 },
      },
      alternateRowStyles: { fillColor: [248, 250, 252] },
      columnStyles,
      head: [head],
      body: tableBody,
      didDrawPage: (hookData) => {
        drawRunningHeaderAndFooter(hookData.pageNumber);
      },
    });

    curY = ((doc as any).lastAutoTable?.finalY || curY + 20) + 7;
  };

  // 1. RECENT INVOICES & SALES
  drawSection(
    '1. RECENT INVOICES & SALES',
    `All recorded customer invoices (${data.invoices.length})`,
    ['Invoice #', 'Customer', 'Total', 'Paid', 'Date', 'Status'],
    data.invoices.map((inv) => [
      truncateText(sanitizePdfText(inv.billNumber), 16),
      truncateText(sanitizePdfText(inv.customerName || 'Guest'), 24),
      `Rs. ${inv.grandTotal.toFixed(2)}`,
      `Rs. ${inv.paidAmount.toFixed(2)}`,
      inv.invoiceDate || '-',
      inv.status,
    ]),
    [28, 48, 26, 26, 26, 28],
    []
  );

  // 2. GUEST ORDERS & KOT
  drawSection(
    '2. GUEST ORDERS & KOT',
    `All recorded guest dining orders (${data.orders.length})`,
    ['Order #', 'Guest Name', 'Table', 'Source', 'Amount', 'Status'],
    data.orders.map((o) => [
      truncateText(sanitizePdfText(o.orderNumber), 18),
      truncateText(sanitizePdfText(o.guestName || 'Guest'), 22),
      truncateText(sanitizePdfText(o.table || '-'), 14),
      truncateText(sanitizePdfText(o.source || 'INTERNAL'), 12),
      `Rs. ${o.totalAmount.toFixed(2)}`,
      o.status,
    ]),
    [34, 42, 24, 24, 26, 32]
  );

  // 3. PAYMENTS & TRANSACTIONS
  drawSection(
    '3. PAYMENTS & TRANSACTIONS',
    `Total transactions recorded (${data.payments.length})`,
    ['Txn Ref', 'Method', 'Amount', 'Date', 'Status', 'Notes'],
    data.payments.map((p) => [
      truncateText(sanitizePdfText(p.txnRef), 20),
      p.method,
      `Rs. ${p.amount.toFixed(2)}`,
      p.date || '-',
      p.status,
      truncateText(sanitizePdfText(p.notes || '-'), 24),
    ]),
    [38, 20, 26, 24, 24, 50]
  );

  // 4. OPERATING EXPENSES
  drawSection(
    '4. OPERATING EXPENSES',
    `Total recorded expense vouchers (${data.expenses.length})`,
    ['Expense Name', 'Category', 'Amount', 'Mode', 'Date'],
    data.expenses.map((e) => [
      truncateText(sanitizePdfText(e.expenseName), 28),
      truncateText(sanitizePdfText(e.category), 22),
      `Rs. ${e.amount.toFixed(2)}`,
      e.paymentMode,
      e.expenseDate || '-',
    ]),
    [52, 36, 32, 28, 34]
  );

  // 5. DINING TABLES & SEATING
  drawSection(
    '5. DINING TABLES & SEATING',
    `All registered floor dining tables (${data.tables.length})`,
    ['Table Name', 'Area / Section', 'Seats', 'Status', 'Notes'],
    data.tables.map((t) => [
      truncateText(sanitizePdfText(t.tableNumber), 18),
      truncateText(sanitizePdfText(t.section || 'Main Dining'), 24),
      String(t.seatingCapacity ?? 4),
      String(t.status || 'AVAILABLE'),
      truncateText(sanitizePdfText(t.note || ''), 28),
    ]),
    [30, 42, 18, 32, 60]
  );

  // 6. MENU ITEMS CATALOG
  drawSection(
    '6. MENU ITEMS CATALOG',
    `Complete cafe food & beverage menu (${data.menuItems.length})`,
    ['Item Name', 'Category', 'Price', 'Status', 'Description'],
    data.menuItems.map((m) => [
      truncateText(sanitizePdfText(m.itemName), 26),
      truncateText(sanitizePdfText(m.categoryName), 20),
      `Rs. ${Number(m.price || 0).toFixed(2)}`,
      m.available !== false ? 'ACTIVE' : 'INACTIVE',
      truncateText(sanitizePdfText(m.description || m.itemName), 28),
    ]),
    [48, 34, 24, 24, 52]
  );

  // 7. GSTR-1 OUTWARD SUPPLIES (SALES TAX)
  drawSection(
    '7. GSTR-1 OUTWARD SUPPLIES (SALES TAX)',
    `Total invoices: ${data.gstr1Rows.length}`,
    ['Invoice #', 'Customer', 'Date', 'Taxable', 'GST Tax', 'Total Amount'],
    data.gstr1Rows.map((r) => [
      truncateText(sanitizePdfText(r.invoiceNumber), 16),
      truncateText(sanitizePdfText(r.customerName || 'Consumer'), 24),
      r.invoiceDate || '-',
      `Rs. ${r.taxableValue.toFixed(2)}`,
      `Rs. ${r.totalGst.toFixed(2)}`,
      `Rs. ${r.invoiceTotal.toFixed(2)}`,
    ]),
    [28, 46, 26, 28, 24, 30]
  );

  // 8. GSTR-2 INWARD SUPPLIES & ITC
  drawSection(
    '8. GSTR-2 INWARD SUPPLIES & ITC',
    `Total purchase bills: ${data.gstr2Rows.length}`,
    ['Bill / Inv #', 'Supplier', 'Date', 'Taxable', 'ITC Tax', 'Bill Total'],
    data.gstr2Rows.map((r) => [
      truncateText(sanitizePdfText(r.invoiceNumber), 16),
      truncateText(sanitizePdfText(r.supplierName), 24),
      r.invoiceDate || '-',
      `Rs. ${r.taxableValue.toFixed(2)}`,
      `Rs. ${r.totalItc.toFixed(2)}`,
      `Rs. ${r.invoiceTotal.toFixed(2)}`,
    ]),
    [28, 46, 26, 28, 24, 30]
  );

  // 9. GST NET TAX LIABILITY SUMMARY
  drawSection(
    '9. GST NET TAX LIABILITY SUMMARY',
    'Outward Sales Tax vs Input Tax Credit',
    ['Description', 'Output Tax (A)', 'Eligible ITC (B)', 'Net Payable (A - B)'],
    [
      [
        'Central GST (CGST)',
        `Rs. ${data.gstNetLiability.outwardCgst.toFixed(2)}`,
        `Rs. ${data.gstNetLiability.itcCgst.toFixed(2)}`,
        `Rs. ${data.gstNetLiability.netCgst.toFixed(2)}`,
      ],
      [
        'State GST (SGST)',
        `Rs. ${data.gstNetLiability.outwardSgst.toFixed(2)}`,
        `Rs. ${data.gstNetLiability.itcSgst.toFixed(2)}`,
        `Rs. ${data.gstNetLiability.netSgst.toFixed(2)}`,
      ],
      [
        'Integrated GST (IGST)',
        `Rs. ${data.gstNetLiability.outwardIgst.toFixed(2)}`,
        `Rs. ${data.gstNetLiability.itcIgst.toFixed(2)}`,
        `Rs. ${data.gstNetLiability.netIgst.toFixed(2)}`,
      ],
      [
        'Total GST Liability (CGST + SGST + IGST)',
        `Rs. ${data.gstNetLiability.outwardTotal.toFixed(2)}`,
        `Rs. ${data.gstNetLiability.itcTotal.toFixed(2)}`,
        `Rs. ${data.gstNetLiability.netTotal.toFixed(2)}`,
      ],
    ],
    [74, 36, 36, 36]
  );

  downloadPdfDoc(doc, filename);
  return filename;
}
