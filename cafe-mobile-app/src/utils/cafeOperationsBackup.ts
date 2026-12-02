import AsyncStorage from '@react-native-async-storage/async-storage';
import {
  billService,
  menuService,
  orderService,
  ownerReportService,
  paymentService,
  reportsService,
  settingsService,
  tableService,
} from '../services/cafeApi';
import {
  AuthUser,
  CafeBill,
  CafeMenuItem,
  CafeOrder,
  CafePayment,
  CafeSettingsConfig,
  CafeTable,
} from '../types';
import { downloadOrShareCsv, downloadOrSharePdfFromHtml } from './fileExportUtils';

export interface MobileBackupInvoiceRow {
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

export interface MobileBackupOrderRow {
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
  status: string;
}

export interface MobileBackupPaymentRow {
  id: string;
  txnRef: string;
  amount: number;
  method: string;
  date: string;
  status: string;
  notes: string;
}

export interface MobileBackupExpenseRow {
  id: string | number;
  expenseName: string;
  category: string;
  amount: number;
  paymentMode: string;
  expenseDate: string;
  description: string;
}

export interface MobileBackupGstSalesRow {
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

export interface MobileBackupGstPurchaseRow {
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

export interface CompiledMobileBackupData {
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
  invoices: MobileBackupInvoiceRow[];
  orders: MobileBackupOrderRow[];
  payments: MobileBackupPaymentRow[];
  expenses: MobileBackupExpenseRow[];
  tables: CafeTable[];
  menuItems: CafeMenuItem[];
  gstr1Rows: MobileBackupGstSalesRow[];
  gstr1Totals: {
    taxable: number;
    cgst: number;
    sgst: number;
    igst: number;
    totalTax: number;
    grandTotal: number;
  };
  gstr2Rows: MobileBackupGstPurchaseRow[];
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
  const match = str.match(/^(\d{4}-\d{2}-\d{2})/);
  if (match) return match[1];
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
  return String(rounded);
}

function escapeHtml(val: unknown): string {
  return String(val ?? '')
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;');
}

function truncateText(text: string, maxLen: number): string {
  if (text.length <= maxLen) return text;
  return `${text.slice(0, Math.max(0, maxLen - 2))}..`;
}

async function loadCachedMobileExpenses(businessId: number, branchId?: number | null): Promise<MobileBackupExpenseRow[]> {
  try {
    const key = `@cafe_expenses_${businessId || 'default'}_branch_${branchId || 'ALL'}`;
    const raw = await AsyncStorage.getItem(key);
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    if (!Array.isArray(parsed)) return [];
    return parsed.map((e: any, idx: number) => ({
      id: e.numericId ?? e.id ?? idx + 1,
      expenseName: String(e.title || e.expenseName || 'Expense'),
      category: String(e.category || 'GENERAL'),
      amount: round2(Number(e.amount || 0)),
      paymentMode: String(e.mode || e.paymentMode || 'CASH'),
      expenseDate: formatYyyyMmDd(e.date || e.expenseDate),
      description: String(e.notes || e.description || e.vendor || ''),
    }));
  } catch {
    return [];
  }
}

export async function compileMobileOperationsBackupData(params: {
  businessId: number;
  branchId?: number | null;
  formSettings?: CafeSettingsConfig | null;
  fallbackTables?: CafeTable[];
  user?: AuthUser | null;
}): Promise<CompiledMobileBackupData> {
  const { businessId, branchId, formSettings, fallbackTables = [], user } = params;
  const effBranchId = branchId != null ? Number(branchId) : undefined;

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
    settingsService.getSettings(businessId),
    billService.getBills(businessId, undefined, effBranchId, true),
    orderService.getOrders(businessId, undefined, undefined, effBranchId, true),
    paymentService.getPayments(businessId, undefined, effBranchId),
    ownerReportService.getExpenses(businessId, effBranchId),
    tableService.getTables(businessId, undefined, effBranchId, true),
    menuService.getMenuItems(businessId, undefined, effBranchId, true),
    reportsService.getSalesGstReport(businessId, 'custom', '2000-01-01', '2099-12-31'),
    reportsService.getPurchaseGstReport(businessId, 'custom', '2000-01-01', '2099-12-31'),
    reportsService.getGstr3b(businessId, 'custom', '2000-01-01', '2099-12-31'),
  ]);

  const settings =
    settingsRes.status === 'fulfilled' && settingsRes.value
      ? settingsRes.value
      : formSettings || ({} as CafeSettingsConfig);
  const bills: CafeBill[] = billsRes.status === 'fulfilled' && Array.isArray(billsRes.value) ? billsRes.value : [];
  const orders: CafeOrder[] = ordersRes.status === 'fulfilled' && Array.isArray(ordersRes.value) ? ordersRes.value : [];
  const rawPayments: CafePayment[] =
    paymentsRes.status === 'fulfilled' && Array.isArray(paymentsRes.value) ? paymentsRes.value : [];
  const tables: CafeTable[] =
    tablesRes.status === 'fulfilled' && Array.isArray(tablesRes.value) ? tablesRes.value : fallbackTables;
  const menuItems: CafeMenuItem[] =
    menuRes.status === 'fulfilled' && Array.isArray(menuRes.value) ? menuRes.value : [];

  const apiExpenses =
    expensesRes.status === 'fulfilled' && Array.isArray(expensesRes.value) ? expensesRes.value : [];
  const expenses: MobileBackupExpenseRow[] =
    apiExpenses.length > 0
      ? apiExpenses.map((e: any, idx: number) => ({
          id: e.id ?? e.voucherCode ?? idx + 1,
          expenseName: String(e.title || e.expenseName || 'Expense'),
          category: String(e.category || 'GENERAL'),
          amount: round2(Number(e.amount || 0)),
          paymentMode: String(e.paymentMode || e.mode || 'CASH'),
          expenseDate: formatYyyyMmDd(e.expenseDate || e.date),
          description: String(e.notes || e.description || e.vendor || ''),
        }))
      : await loadCachedMobileExpenses(businessId, effBranchId);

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

  const invoices: MobileBackupInvoiceRow[] = bills.map((b, idx) => {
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

  const orderRows: MobileBackupOrderRow[] = orders.map((o: any, idx: number) => {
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
      status: String(o.status || 'OPEN').toUpperCase(),
    };
  });

  const paymentRows: MobileBackupPaymentRow[] = rawPayments.map((p: any, idx: number) => ({
    id: String(p.id || idx + 1),
    txnRef: String(p.transactionRef || p.paymentId || `TXN-${idx + 1}`),
    amount: round2(Number(p.amount || 0)),
    method: String(p.paymentMethod || 'CASH').toUpperCase(),
    date: formatYyyyMmDd(p.completedAt || p.createdAt),
    status: String(p.status || 'SUCCESS').toUpperCase(),
    notes: String(p.notes || (p.orderNumber ? `Payment for ${p.orderNumber}` : '')),
  }));

  const salesGst = salesGstRes.status === 'fulfilled' ? salesGstRes.value : null;
  let gstr1Rows: MobileBackupGstSalesRow[] = [];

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
          customerGstin: String((b as any).customerGstin || 'B2C Consumer'),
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

  const purchaseGst = purchaseGstRes.status === 'fulfilled' ? purchaseGstRes.value : null;
  const gstr2Rows: MobileBackupGstPurchaseRow[] = (purchaseGst?.invoices || []).map((inv: any) => {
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

  const userExtras = (user || {}) as Record<string, any>;
  const cafeName = String(settings?.restaurantName || userExtras.businessName || 'AJALKAR Cafe & Bistro').trim();
  const businessCode = String(userExtras.businessCode || `CAFE_BIZ_${businessId}`).trim();
  const ownerName = String(settings?.ownerName || user?.fullName || user?.username || 'Admin').trim();
  const email = String(settings?.email || userExtras.email || '').trim();
  const phone = String(settings?.phone || userExtras.phone || '').trim();
  const address = String(settings?.address || '').trim();
  const cityPart = String(settings?.city || '').trim();
  const statePart = String(settings?.state || '').trim();
  const cityAndState = [cityPart, statePart].filter(Boolean).join(', ');
  const gstNumber = String(settings?.gstNumber || settings?.gstin || settings?.gst || '').trim();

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

export function buildMobileOperationsBackupCsv(data: CompiledMobileBackupData): string {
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

    ['Invoice ID', 'Invoice Number', 'Customer / Guest', 'Grand Total', 'Paid Amount', 'Due Amount', 'Payment Method', 'Invoice Date', 'Status'],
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

    ['Order ID', 'Order Number', 'Guest Name', 'Guests', 'Source', 'Table', 'Discount', 'Tax Rate', 'Total Amount', 'Sent Kitchen', 'Created Date', 'Status'],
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

    ['Table ID', 'Table Name', 'Area / Section', 'Capacity (Seats)', 'Status', 'Notes'],
    ...data.tables.map((t) => [
      t.id,
      t.tableNumber,
      t.section || 'Main Dining',
      t.seatingCapacity ?? 4,
      t.status || 'AVAILABLE',
      t.note || '',
    ]),

    ['Item ID', 'Item Name', 'Category', 'Price', 'Status', 'Description'],
    ...data.menuItems.map((m) => [
      m.id,
      m.itemName,
      m.categoryName,
      formatCsvNum(Number(m.price || 0)),
      m.available !== false ? 'ACTIVE' : 'INACTIVE',
      m.description || m.itemName,
    ]),

    [`${profile.cafeName} - GSTR-1 Outward Supplies (Sales Tax Report)`, '', '', '', '', '', '', '', '', ''],
    [`GSTIN: ${profile.gstNumber} | Ref: ${data.refCode} | Date: ${data.generatedAtDisplay}`, '', '', '', '', '', '', '', '', ''],
    ['', '', '', '', '', '', '', '', '', ''],
    ['Invoice #', 'Date', 'Customer Name', 'Customer GSTIN', 'Taxable Value (Rs.)', 'CGST (Rs.)', 'SGST (Rs.)', 'IGST (Rs.)', 'Total Tax (Rs.)', 'Grand Total (Rs.)'],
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

    [`${profile.cafeName} - GSTR-2 Inward Supplies & Input Tax Credit (ITC)`, '', '', '', '', '', '', '', '', ''],
    [`GSTIN: ${profile.gstNumber} | Ref: ${data.refCode} | Date: ${data.generatedAtDisplay}`, '', '', '', '', '', '', '', '', ''],
    ['', '', '', '', '', '', '', '', '', ''],
    ['Bill / Inv #', 'Date', 'Supplier Name', 'Supplier GSTIN', 'Taxable (Rs.)', 'CGST ITC (Rs.)', 'SGST ITC (Rs.)', 'IGST ITC (Rs.)', 'Total ITC (Rs.)', 'Total Amount (Rs.)'],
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

    [`${profile.cafeName} - GST Net Liability & ITC Reconciliation`, '', '', ''],
    [`Report Reference: ${data.refCode} | Generated At: ${data.generatedAtDisplay}`, '', '', ''],
    ['', '', '', ''],
    ['Tax Head', 'Output Tax Liability (A)', 'Eligible ITC (B)', 'Net GST Payable (A - B)'],
    ['Central GST (CGST)', formatCsvNum(data.gstNetLiability.outwardCgst), formatCsvNum(data.gstNetLiability.itcCgst), formatCsvNum(data.gstNetLiability.netCgst)],
    ['State GST (SGST)', formatCsvNum(data.gstNetLiability.outwardSgst), formatCsvNum(data.gstNetLiability.itcSgst), formatCsvNum(data.gstNetLiability.netSgst)],
    ['Integrated GST (IGST)', formatCsvNum(data.gstNetLiability.outwardIgst), formatCsvNum(data.gstNetLiability.itcIgst), formatCsvNum(data.gstNetLiability.netIgst)],
    ['TOTAL NET GST PAYABLE', formatCsvNum(data.gstNetLiability.outwardTotal), formatCsvNum(data.gstNetLiability.itcTotal), formatCsvNum(data.gstNetLiability.netTotal)],
  ];

  return '\uFEFF' + rows.map((r) => r.map(csvCell).join(',')).join('\r\n');
}

export function buildMobileOperationsBackupHtml(data: CompiledMobileBackupData): string {
  const { profile, summary } = data;
  const renderRows = (rowsHtml: string, colSpan: number) =>
    rowsHtml || `<tr><td colspan="${colSpan}" class="empty">No records available</td></tr>`;

  const invoiceRowsHtml = data.invoices
    .map(
      (inv) =>
        `<tr><td>${escapeHtml(truncateText(inv.billNumber, 16))}</td><td>${escapeHtml(truncateText(inv.customerName || 'Guest', 22))}</td><td>Rs. ${inv.grandTotal.toFixed(2)}</td><td>Rs. ${inv.paidAmount.toFixed(2)}</td><td>${escapeHtml(inv.invoiceDate || '-')}</td><td>${escapeHtml(inv.status)}</td></tr>`
    )
    .join('');

  const orderRowsHtml = data.orders
    .map(
      (o) =>
        `<tr><td>${escapeHtml(truncateText(o.orderNumber, 18))}</td><td>${escapeHtml(truncateText(o.guestName || 'Guest', 20))}</td><td>${escapeHtml(truncateText(o.table || '-', 14))}</td><td>${escapeHtml(truncateText(o.source || 'INTERNAL', 12))}</td><td>Rs. ${o.totalAmount.toFixed(2)}</td><td>${escapeHtml(o.status)}</td></tr>`
    )
    .join('');

  const paymentRowsHtml = data.payments
    .map(
      (p) =>
        `<tr><td>${escapeHtml(truncateText(p.txnRef, 20))}</td><td>${escapeHtml(p.method)}</td><td>Rs. ${p.amount.toFixed(2)}</td><td>${escapeHtml(p.date || '-')}</td><td>${escapeHtml(p.status)}</td><td>${escapeHtml(truncateText(p.notes || '-', 22))}</td></tr>`
    )
    .join('');

  const expenseRowsHtml = data.expenses
    .map(
      (e) =>
        `<tr><td>${escapeHtml(truncateText(e.expenseName, 26))}</td><td>${escapeHtml(truncateText(e.category, 20))}</td><td>Rs. ${e.amount.toFixed(2)}</td><td>${escapeHtml(e.paymentMode)}</td><td>${escapeHtml(e.expenseDate || '-')}</td></tr>`
    )
    .join('');

  const tableRowsHtml = data.tables
    .map(
      (t) =>
        `<tr><td>${escapeHtml(truncateText(t.tableNumber, 18))}</td><td>${escapeHtml(truncateText(t.section || 'Main Dining', 22))}</td><td>${t.seatingCapacity ?? 4}</td><td>${escapeHtml(t.status || 'AVAILABLE')}</td><td>${escapeHtml(truncateText(t.note || '', 26))}</td></tr>`
    )
    .join('');

  const menuRowsHtml = data.menuItems
    .map(
      (m) =>
        `<tr><td>${escapeHtml(truncateText(m.itemName, 24))}</td><td>${escapeHtml(truncateText(m.categoryName, 18))}</td><td>Rs. ${Number(m.price || 0).toFixed(2)}</td><td>${m.available !== false ? 'ACTIVE' : 'INACTIVE'}</td><td>${escapeHtml(truncateText(m.description || m.itemName, 26))}</td></tr>`
    )
    .join('');

  const gstr1RowsHtml = data.gstr1Rows
    .map(
      (r) =>
        `<tr><td>${escapeHtml(truncateText(r.invoiceNumber, 16))}</td><td>${escapeHtml(truncateText(r.customerName || 'Consumer', 22))}</td><td>${escapeHtml(r.invoiceDate || '-')}</td><td>Rs. ${r.taxableValue.toFixed(2)}</td><td>Rs. ${r.totalGst.toFixed(2)}</td><td>Rs. ${r.invoiceTotal.toFixed(2)}</td></tr>`
    )
    .join('');

  const gstr2RowsHtml = data.gstr2Rows
    .map(
      (r) =>
        `<tr><td>${escapeHtml(truncateText(r.invoiceNumber, 16))}</td><td>${escapeHtml(truncateText(r.supplierName, 22))}</td><td>${escapeHtml(r.invoiceDate || '-')}</td><td>Rs. ${r.taxableValue.toFixed(2)}</td><td>Rs. ${r.totalItc.toFixed(2)}</td><td>Rs. ${r.invoiceTotal.toFixed(2)}</td></tr>`
    )
    .join('');

  return `
    <html>
      <head>
        <meta charset="utf-8" />
        <style>
          @page { size: A4 portrait; margin: 14mm 12mm 16mm 12mm; }
          * { box-sizing: border-box; }
          body { font-family: Helvetica, Arial, sans-serif; color: #0F172A; margin: 0; font-size: 9px; line-height: 1.35; }
          .hero-banner {
            background: #1E3A8A;
            color: #FFFFFF;
            padding: 14px 16px;
            display: flex;
            justify-content: space-between;
            align-items: center;
            margin-bottom: 12px;
          }
          .hero-title { font-size: 16px; font-weight: 800; letter-spacing: 0.3px; margin: 0; }
          .hero-sub { font-size: 9.5px; color: #DBEAFE; margin: 3px 0 0; }
          .hero-right { text-align: right; }
          .hero-status { font-size: 10.5px; font-weight: 800; color: #4ADE80; }
          .hero-ref { font-size: 9.5px; color: #DBEAFE; margin-top: 3px; }
          .profile-box {
            background: #F8FAFC;
            border: 1px solid #CBD5E1;
            border-radius: 6px;
            padding: 10px 14px;
            display: flex;
            justify-content: space-between;
            gap: 12px;
            margin-bottom: 14px;
          }
          .profile-title { font-size: 10.5px; font-weight: 800; color: #1E3A8A; margin-bottom: 4px; }
          .profile-meta { font-size: 8.5px; color: #334155; margin: 2px 0; }
          .fin-col { font-size: 9px; font-weight: 700; color: #0F172A; }
          .fin-col div { margin: 2px 0; }
          .fin-green { color: #15803D; }
          .counts-col { font-size: 8.5px; color: #475569; text-align: left; }
          .counts-col div { margin: 2px 0; }
          .section-hdr {
            display: flex;
            justify-content: space-between;
            align-items: baseline;
            border-bottom: 1.5px solid #1E3A8A;
            padding-bottom: 3px;
            margin: 14px 0 6px;
            page-break-after: avoid;
            break-after: avoid;
          }
          .section-title { font-size: 11px; font-weight: 800; color: #1E3A8A; }
          .section-sub { font-size: 8.5px; color: #64748B; }
          table { width: 100%; border-collapse: collapse; margin-bottom: 8px; }
          thead { display: table-header-group; }
          tr { page-break-inside: avoid; break-inside: avoid; }
          th {
            background: #1E3A8A;
            color: #FFFFFF;
            font-weight: 700;
            font-size: 8.5px;
            padding: 5px 6px;
            text-align: left;
          }
          td {
            padding: 4.5px 6px;
            font-size: 8.2px;
            color: #0F172A;
            border-bottom: 1px solid #E2E8F0;
          }
          tbody tr:nth-child(even) { background: #F8FAFC; }
          .empty { text-align: center; color: #64748B; font-style: italic; padding: 8px; }
          .footer-note {
            margin-top: 16px;
            padding-top: 6px;
            border-top: 1px solid #CBD5E1;
            display: flex;
            justify-content: space-between;
            font-size: 8px;
            color: #64748B;
          }
        </style>
      </head>
      <body>
        <div class="hero-banner">
          <div>
            <div class="hero-title">${escapeHtml(profile.cafeName.toUpperCase())} - OPERATIONS BACKUP</div>
            <div class="hero-sub">Cafe POS &amp; Billing Management - Full Operations Report</div>
          </div>
          <div class="hero-right">
            <div class="hero-status">STATUS: SUCCESS</div>
            <div class="hero-ref">Ref: ${escapeHtml(data.refCode)}</div>
          </div>
        </div>

        <div class="profile-box">
          <div style="flex: 1.5;">
            <div class="profile-title">CAFE PROFILE &amp; BACKUP INFO</div>
            <div class="profile-meta">Property: ${escapeHtml(profile.cafeName)} | Code: ${escapeHtml(profile.businessCode)}</div>
            <div class="profile-meta">Email: ${escapeHtml(profile.email || '-')} | Phone: ${escapeHtml(profile.phone || '-')}</div>
            <div class="profile-meta">Backup Date: ${escapeHtml(data.generatedAtDisplay)} | Ref: ${escapeHtml(data.refCode)}</div>
          </div>
          <div class="fin-col" style="flex: 0.9;">
            <div>Total Sales: Rs. ${summary.totalSales.toFixed(2)}</div>
            <div>Total Expenses: Rs. ${summary.totalExpenses.toFixed(2)}</div>
            <div class="fin-green">Net Balance: Rs. ${summary.netBalance.toFixed(2)}</div>
          </div>
          <div class="counts-col" style="flex: 0.7;">
            <div>Invoices: ${summary.invoicesCount}</div>
            <div>Orders: ${summary.ordersCount}</div>
            <div>Tables: ${summary.tablesCount} | Menu: ${summary.menuItemsCount}</div>
          </div>
        </div>

        <div class="section-hdr"><span class="section-title">1. RECENT INVOICES &amp; SALES</span><span class="section-sub">All recorded customer invoices (${data.invoices.length})</span></div>
        <table>
          <thead><tr><th>Invoice #</th><th>Customer</th><th>Total</th><th>Paid</th><th>Date</th><th>Status</th></tr></thead>
          <tbody>${renderRows(invoiceRowsHtml, 6)}</tbody>
        </table>

        <div class="section-hdr"><span class="section-title">2. GUEST ORDERS &amp; KOT</span><span class="section-sub">All recorded guest dining orders (${data.orders.length})</span></div>
        <table>
          <thead><tr><th>Order #</th><th>Guest Name</th><th>Table</th><th>Source</th><th>Amount</th><th>Status</th></tr></thead>
          <tbody>${renderRows(orderRowsHtml, 6)}</tbody>
        </table>

        <div class="section-hdr"><span class="section-title">3. PAYMENTS &amp; TRANSACTIONS</span><span class="section-sub">Total transactions recorded (${data.payments.length})</span></div>
        <table>
          <thead><tr><th>Txn Ref</th><th>Method</th><th>Amount</th><th>Date</th><th>Status</th><th>Notes</th></tr></thead>
          <tbody>${renderRows(paymentRowsHtml, 6)}</tbody>
        </table>

        <div class="section-hdr"><span class="section-title">4. OPERATING EXPENSES</span><span class="section-sub">Total recorded expense vouchers (${data.expenses.length})</span></div>
        <table>
          <thead><tr><th>Expense Name</th><th>Category</th><th>Amount</th><th>Mode</th><th>Date</th></tr></thead>
          <tbody>${renderRows(expenseRowsHtml, 5)}</tbody>
        </table>

        <div class="section-hdr"><span class="section-title">5. DINING TABLES &amp; SEATING</span><span class="section-sub">All registered floor dining tables (${data.tables.length})</span></div>
        <table>
          <thead><tr><th>Table Name</th><th>Area / Section</th><th>Seats</th><th>Status</th><th>Notes</th></tr></thead>
          <tbody>${renderRows(tableRowsHtml, 5)}</tbody>
        </table>

        <div class="section-hdr"><span class="section-title">6. MENU ITEMS CATALOG</span><span class="section-sub">Complete cafe food &amp; beverage menu (${data.menuItems.length})</span></div>
        <table>
          <thead><tr><th>Item Name</th><th>Category</th><th>Price</th><th>Status</th><th>Description</th></tr></thead>
          <tbody>${renderRows(menuRowsHtml, 5)}</tbody>
        </table>

        <div class="section-hdr"><span class="section-title">7. GSTR-1 OUTWARD SUPPLIES (SALES TAX)</span><span class="section-sub">Total invoices: ${data.gstr1Rows.length}</span></div>
        <table>
          <thead><tr><th>Invoice #</th><th>Customer</th><th>Date</th><th>Taxable</th><th>GST Tax</th><th>Total Amount</th></tr></thead>
          <tbody>${renderRows(gstr1RowsHtml, 6)}</tbody>
        </table>

        <div class="section-hdr"><span class="section-title">8. GSTR-2 INWARD SUPPLIES &amp; ITC</span><span class="section-sub">Total purchase bills: ${data.gstr2Rows.length}</span></div>
        <table>
          <thead><tr><th>Bill / Inv #</th><th>Supplier</th><th>Date</th><th>Taxable</th><th>ITC Tax</th><th>Bill Total</th></tr></thead>
          <tbody>${renderRows(gstr2RowsHtml, 6)}</tbody>
        </table>

        <div class="section-hdr"><span class="section-title">9. GST NET TAX LIABILITY SUMMARY</span><span class="section-sub">Outward Sales Tax vs Input Tax Credit</span></div>
        <table>
          <thead><tr><th>Description</th><th>Output Tax (A)</th><th>Eligible ITC (B)</th><th>Net Payable (A - B)</th></tr></thead>
          <tbody>
            <tr><td>Central GST (CGST)</td><td>Rs. ${data.gstNetLiability.outwardCgst.toFixed(2)}</td><td>Rs. ${data.gstNetLiability.itcCgst.toFixed(2)}</td><td>Rs. ${data.gstNetLiability.netCgst.toFixed(2)}</td></tr>
            <tr><td>State GST (SGST)</td><td>Rs. ${data.gstNetLiability.outwardSgst.toFixed(2)}</td><td>Rs. ${data.gstNetLiability.itcSgst.toFixed(2)}</td><td>Rs. ${data.gstNetLiability.netSgst.toFixed(2)}</td></tr>
            <tr><td>Integrated GST (IGST)</td><td>Rs. ${data.gstNetLiability.outwardIgst.toFixed(2)}</td><td>Rs. ${data.gstNetLiability.itcIgst.toFixed(2)}</td><td>Rs. ${data.gstNetLiability.netIgst.toFixed(2)}</td></tr>
            <tr><td><b>Total GST Liability (CGST + SGST + IGST)</b></td><td><b>Rs. ${data.gstNetLiability.outwardTotal.toFixed(2)}</b></td><td><b>Rs. ${data.gstNetLiability.itcTotal.toFixed(2)}</b></td><td><b>Rs. ${data.gstNetLiability.netTotal.toFixed(2)}</b></td></tr>
          </tbody>
        </table>

        <div class="footer-note">
          <span>${escapeHtml(profile.cafeName)} POS Management Suite - Automated Daily Backup Report</span>
          <span>Ref: ${escapeHtml(data.refCode)}</span>
        </div>
      </body>
    </html>
  `;
}

export async function exportMobileOperationsBackup(
  format: 'pdf' | 'csv',
  params: {
    businessId: number;
    branchId?: number | null;
    formSettings?: CafeSettingsConfig | null;
    fallbackTables?: CafeTable[];
    user?: AuthUser | null;
  }
) {
  const data = await compileMobileOperationsBackupData(params);
  const safeBaseName = `${data.profile.cafeName.replace(/[^a-zA-Z0-9]+/g, '_')}_Operations_Backup_${data.dateFileStamp}`;

  if (format === 'csv') {
    const csvContent = buildMobileOperationsBackupCsv(data);
    return downloadOrShareCsv(`${safeBaseName}.csv`, csvContent, 'Save or Share Full Operations Backup (CSV)');
  }

  const html = buildMobileOperationsBackupHtml(data);
  return downloadOrSharePdfFromHtml(`${safeBaseName}.pdf`, html, 'Save or Share Full Operations Backup (PDF)');
}
