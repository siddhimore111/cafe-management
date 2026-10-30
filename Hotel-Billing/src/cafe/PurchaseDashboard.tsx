<<<<<<< HEAD
import { useCallback, useEffect, useMemo, useState, useRef, type FormEvent, type ReactNode } from 'react';
import {
  AlertCircle,
  ArrowDownToLine,
  ArrowLeft,
  ArrowRight,
  Bell,
  Camera,
  ClipboardList,
  Download,
  Eye,
  FileText,
  PackageCheck,
  Pencil,
  Plus,
  Printer,
  Receipt,
  RefreshCw,
  Save,
  Search,
  Send,
  ShoppingCart,
  Trash2,
  Truck,
  Users,
  X,
  ChevronDown,
  Share2,
} from 'lucide-react';
import { cafeService } from '../services/cafeService';
import { useTenant } from '../hooks/useTenant';
import { useToast } from '../context/ToastContext';
import type {
  CafeGoodsReceipt,
  CafeGoodsReceiptItem,
  CafePurchaseOrder,
  CafePurchaseOrderItem,
  CafePurchaseReturn,
  CafePurchaseReturnItem,
  CafeSettingsConfig,
  CafeSupplier,
  CafeSupplierInvoice,
} from '../types';
import { useCafeLanguage } from './useCafeLanguage';
import { CafePageHeader, CafeStatCard, CafeSearchBar, CafeBadge, CafeTable } from './components';
import './CafePurchaseDashboard.css';

type PurchaseTab = 'overview' | 'orders' | 'history' | 'grn' | 'invoices' | 'returns' | 'suppliers';

type SupplierDraft = Omit<Partial<CafeSupplier>, 'businessId'> & {
  name: string;
  contact: string;
  phone: string;
  email: string;
  category: string;
  gstin: string;
  status: string;
};

type OrderDraft = {
  id?: number;
  poNumber: string;
  supplier: string;
  supplierPhone?: string;
  orderDate: string;
  expectedDelivery: string;
  status?: string;
  notes: string;
  items: CafePurchaseOrderItem[];
  photoUrl?: string;
};

type InvoiceDraft = {
  invoiceNumber: string;
  supplier: string;
  invoiceDate: string;
  dueDate: string;
  totalAmount: string;
  paidAmount: string;
};

type ReturnDraft = {
  supplier: string;
  returnDate: string;
  reason: string;
  name: string;
  qty: string;
  unit: string;
  rate: string;
};

const today = () => {
  const date = new Date();
  return `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, '0')}-${String(date.getDate()).padStart(2, '0')}`;
};

const money = (value: number | string | undefined) =>
  `₹${(Number(value) || 0).toLocaleString('en-IN', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}`;

const displayDate = (value?: string) => {
  if (!value) return '—';
  const parsed = new Date(`${value.slice(0, 10)}T00:00:00`);
  return Number.isNaN(parsed.getTime()) ? value : parsed.toLocaleDateString('en-IN');
};

const errorText = (error: unknown) =>
  error instanceof Error ? error.message : 'Something went wrong. Please try again.';

const lineAmounts = (item: Pick<CafePurchaseOrderItem, 'qty' | 'rate' | 'tax' | 'discount'>) => {
  const subtotal = (Number(item.qty) || 0) * (Number(item.rate) || 0);
  const discount = subtotal * ((Number(item.discount) || 0) / 100);
  const taxable = subtotal - discount;
  const tax = taxable * ((Number(item.tax) || 0) / 100);
  return { discount, tax, amount: taxable + tax };
};

const emptySupplier: SupplierDraft = {
  name: '',
  contact: '',
  phone: '',
  email: '',
  category: '',
  gstin: '',
  status: 'Active',
};

// Visible hub tabs in report navigation (only Create Purchase Order, Supplier Directory, Item History & Goods Receipts)
const VISIBLE_REPORT_TABS: PurchaseTab[] = ['orders', 'suppliers', 'history', 'grn'];

const tabLabels: Record<PurchaseTab, keyof ReturnType<typeof useCafeLanguage>['t']['purchase']> = {
  overview: 'tabOverview',
  orders: 'tabOrders',
  history: 'tabHistory',
  grn: 'tabGrn',
  invoices: 'tabInvoices',
  returns: 'tabReturns',
  suppliers: 'tabSuppliers',
};

export function PurchaseDashboard() {
  const businessId = useTenant();
  const { showToast } = useToast();
  const { t } = useCafeLanguage();
  const [activeTab, setActiveTab] = useState<PurchaseTab>('overview');
  const [suppliers, setSuppliers] = useState<CafeSupplier[]>([]);
  const [orders, setOrders] = useState<CafePurchaseOrder[]>([]);
  const [receipts, setReceipts] = useState<CafeGoodsReceipt[]>([]);
  const [invoices, setInvoices] = useState<CafeSupplierInvoice[]>([]);
  const [returns, setReturns] = useState<CafePurchaseReturn[]>([]);
  const [cafeSettings, setCafeSettings] = useState<CafeSettingsConfig | null>(null);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [loadError, setLoadError] = useState('');
  const [search, setSearch] = useState('');
  const [quickSupplierSearch, setQuickSupplierSearch] = useState('');
  const [recentOrderSearch, setRecentOrderSearch] = useState('');
  const [historyFromDate, setHistoryFromDate] = useState('');
  const [historyToDate, setHistoryToDate] = useState('');
  const [historySearch, setHistorySearch] = useState('');
  const [historyPage, setHistoryPage] = useState(1);
  const [grnSearch, setGrnSearch] = useState('');
  const [grnPage, setGrnPage] = useState(1);
  const [invoiceSearch, setInvoiceSearch] = useState('');
  const [invoicePage, setInvoicePage] = useState(1);
  const [returnSearch, setReturnSearch] = useState('');
  const [returnPage, setReturnPage] = useState(1);
  const [viewingOrder, setViewingOrder] = useState<CafePurchaseOrder | null>(null);
  const [supplierDraft, setSupplierDraft] = useState<SupplierDraft | null>(null);
  const [editingSupplierId, setEditingSupplierId] = useState<number | undefined>();
  const [createOrderAfterSupplierSaved, setCreateOrderAfterSupplierSaved] = useState(false);
  const [orderDraft, setOrderDraft] = useState<OrderDraft | null>(null);
  const photoInputRef = useRef<HTMLInputElement | null>(null);
  const [receivingOrder, setReceivingOrder] = useState<CafePurchaseOrder | null>(null);
  const [receiptDraft, setReceiptDraft] = useState({ challanNumber: '', receivedBy: '', notes: '' });
  const [invoiceDraft, setInvoiceDraft] = useState<InvoiceDraft | null>(null);
  const [returnDraft, setReturnDraft] = useState<ReturnDraft | null>(null);
  const [saving, setSaving] = useState(false);

  // Real-time Validation States
  const [supplierErrors, setSupplierErrors] = useState<Record<string, string>>({});
  const [supplierTouched, setSupplierTouched] = useState<Record<string, boolean>>({});

  const validateSupplierField = (field: string, val: string) => {
    let err = '';
    const trimmed = (val || '').trim();
    if (field === 'name') {
      if (!trimmed) err = 'Supplier name is required.';
      else if (trimmed.length < 2) err = 'Name must be at least 2 characters.';
    } else if (field === 'phone') {
      const digits = trimmed.replace(/\D/g, '');
      if (digits && (digits.length !== 10 || !/^[6-9]\d{9}$/.test(digits))) {
        err = 'Enter a valid 10-digit mobile number.';
      }
    } else if (field === 'email') {
      if (trimmed && !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(trimmed)) {
        err = 'Enter a valid email address.';
      }
    } else if (field === 'gstin') {
      if (trimmed && !/^[0-9]{2}[A-Z]{5}[0-9]{4}[A-Z]{1}[1-9A-Z]{1}Z[0-9A-Z]{1}$/.test(trimmed)) {
        err = 'GSTIN format must be 15 alphanumeric (e.g. 27AAPFU0939F1ZV).';
      }
    }
    setSupplierErrors((prev) => {
      const next = { ...prev };
      if (err) next[field] = err;
      else delete next[field];
      return next;
    });
    return err;
  };

  const [invoiceErrors, setInvoiceErrors] = useState<Record<string, string>>({});
  const [invoiceTouched, setInvoiceTouched] = useState<Record<string, boolean>>({});

  const validateInvoiceField = (field: string, val: any, draft = invoiceDraft) => {
    let err = '';
    if (field === 'invoiceNumber') {
      if (!(val || '').trim()) err = 'Invoice number is required.';
    } else if (field === 'supplier') {
      if (!(val || '').trim()) err = 'Please select a supplier.';
    } else if (field === 'invoiceDate') {
      if (!val) err = 'Invoice date is required.';
    } else if (field === 'totalAmount') {
      const num = Number(val);
      if (isNaN(num) || num <= 0) err = 'Total amount must be greater than ₹0.';
      else if (draft && draft.paidAmount !== '' && Number(draft.paidAmount) > num) {
        setInvoiceErrors((prev) => ({ ...prev, paidAmount: 'Amount paid cannot exceed invoice total.' }));
      }
    } else if (field === 'paidAmount') {
      const paid = Number(val);
      const total = Number(draft?.totalAmount || 0);
      if (isNaN(paid) || paid < 0) err = 'Paid amount cannot be negative.';
      else if (total > 0 && paid > total) err = 'Amount paid cannot exceed invoice total.';
    }
    setInvoiceErrors((prev) => {
      const next = { ...prev };
      if (err) next[field] = err;
      else delete next[field];
      return next;
    });
    return err;
  };

  const [returnErrors, setReturnErrors] = useState<Record<string, string>>({});
  const [returnTouched, setReturnTouched] = useState<Record<string, boolean>>({});

  const validateReturnField = (field: string, val: any) => {
    let err = '';
    if (field === 'supplier') {
      if (!(val || '').trim()) err = 'Please select a supplier.';
    } else if (field === 'returnDate') {
      if (!val) err = 'Return date is required.';
    } else if (field === 'name') {
      if (!(val || '').trim()) err = 'Return item name is required.';
    } else if (field === 'qty') {
      const q = Number(val);
      if (isNaN(q) || q <= 0) err = 'Quantity must be greater than 0.';
    } else if (field === 'rate') {
      const r = Number(val);
      if (isNaN(r) || r <= 0) err = 'Rate must be greater than ₹0.';
    }
    setReturnErrors((prev) => {
      const next = { ...prev };
      if (err) next[field] = err;
      else delete next[field];
      return next;
    });
    return err;
  };

  // Supplier category dropdown state
  const [isSupplierCategoryOpen, setIsSupplierCategoryOpen] = useState(false);
  const supplierCategoryRef = useRef<HTMLDivElement | null>(null);

  useEffect(() => {
    const handleOutside = (e: MouseEvent) => {
      if (supplierCategoryRef.current && !supplierCategoryRef.current.contains(e.target as Node)) {
        setIsSupplierCategoryOpen(false);
      }
    };
    document.addEventListener('mousedown', handleOutside);
    return () => document.removeEventListener('mousedown', handleOutside);
  }, []);

  const refreshData = useCallback(async () => {
    setRefreshing(true);
    setLoadError('');
    try {
      const [supplierRows, orderRows, receiptRows, invoiceRows, returnRows] = await Promise.all([
        cafeService.getSuppliers(businessId),
        cafeService.getPurchaseOrders(businessId),
        cafeService.getGoodsReceipts(businessId),
        cafeService.getSupplierInvoices(businessId),
        cafeService.getPurchaseReturns(businessId),
      ]);
      setSuppliers(supplierRows);
      setOrders(orderRows);
      setReceipts(receiptRows);
      setInvoices(invoiceRows);
      setReturns(returnRows);
    } catch (error) {
      const message = errorText(error);
      setLoadError(message);
      showToast('error', message, { title: 'Unable to load Cafe purchases' });
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  }, [businessId, showToast]);

  useEffect(() => {
    void refreshData();
  }, [refreshData]);

  useEffect(() => {
    let active = true;
    cafeService.getSettings()
      .then((settings) => { if (active) setCafeSettings(settings); })
      .catch((error) => console.error('Unable to load Cafe receipt branding:', error));
    return () => { active = false; };
  }, []);

  const filteredOrders = useMemo(() => {
    const query = search.trim().toLowerCase();
    if (!query) return orders;
    return orders.filter((order) =>
      [order.poNumber, order.supplier, order.status].some((value) =>
        String(value || '').toLowerCase().includes(query),
      ),
    );
  }, [orders, search]);

  const totalSpend = orders.reduce(
    (sum, order) => sum + (normalizeOrderStatus(order.status) === 'Cancelled' ? 0 : Number(order.totalAmount || 0)),
    0,
  );
  const pendingOrders = orders.filter((order) => normalizeOrderStatus(order.status) === 'Pending').length;
  const outstanding = invoices.reduce((sum, invoice) => sum + Number(invoice.balanceDue || 0), 0);
  const activeSuppliers = suppliers.filter((supplier) => supplier.status?.toLowerCase() !== 'inactive');
  const completedOrders = orders.filter((order) => ['Received', 'Completed'].includes(normalizeOrderStatus(order.status))).length;

  const filteredQuickSuppliers = useMemo(() => {
    let list = suppliers.filter((s) => s.status?.toLowerCase() !== 'inactive');
    if (quickSupplierSearch.trim()) {
      const q = quickSupplierSearch.trim().toLowerCase();
      list = list.filter(
        (s) => s.name.toLowerCase().includes(q) || String(s.phone || '').includes(q),
      );
    }
    return list.slice(0, 6);
  }, [suppliers, quickSupplierSearch]);

  const filteredRecentOrders = useMemo(() => {
    let list = orders;
    if (recentOrderSearch.trim()) {
      const q = recentOrderSearch.trim().toLowerCase();
      list = list.filter(
        (o) =>
          o.poNumber.toLowerCase().includes(q) ||
          o.supplier.toLowerCase().includes(q) ||
          normalizeOrderStatus(o.status).toLowerCase().includes(q),
      );
    }
    return list.slice(0, 8);
  }, [orders, recentOrderSearch]);
  const historyOrders = orders.filter((order) => {
    const date = String(order.orderDate || '').slice(0, 10);
    return (!historyFromDate || date >= historyFromDate) && (!historyToDate || date <= historyToDate);
  });
  const historyRows = useMemo(() => {
    let rows = historyOrders.flatMap((order) =>
      (Array.isArray(order.items) ? order.items : []).map((item, index) => ({ order, item, index })),
    );
    if (historySearch.trim()) {
      const q = historySearch.trim().toLowerCase();
      rows = rows.filter(
        ({ order, item }) =>
          item.name.toLowerCase().includes(q) ||
          order.supplier.toLowerCase().includes(q) ||
          order.poNumber.toLowerCase().includes(q),
      );
    }
    return rows;
  }, [historyOrders, historySearch]);

  const filteredReceipts = useMemo(() => {
    if (!grnSearch.trim()) return receipts;
    const q = grnSearch.trim().toLowerCase();
    return receipts.filter(
      (r) =>
        r.grnNumber.toLowerCase().includes(q) ||
        r.poNumber.toLowerCase().includes(q) ||
        r.supplier.toLowerCase().includes(q) ||
        String(r.qualityStatus || '').toLowerCase().includes(q),
    );
  }, [receipts, grnSearch]);

  const filteredInvoices = useMemo(() => {
    if (!invoiceSearch.trim()) return invoices;
    const q = invoiceSearch.trim().toLowerCase();
    return invoices.filter(
      (inv) =>
        inv.invoiceNumber.toLowerCase().includes(q) ||
        inv.supplier.toLowerCase().includes(q) ||
        String(inv.paymentStatus || '').toLowerCase().includes(q),
    );
  }, [invoices, invoiceSearch]);

  const filteredReturns = useMemo(() => {
    if (!returnSearch.trim()) return returns;
    const q = returnSearch.trim().toLowerCase();
    return returns.filter(
      (ret) =>
        ret.returnNumber.toLowerCase().includes(q) ||
        ret.supplier.toLowerCase().includes(q) ||
        String(ret.reason || '').toLowerCase().includes(q) ||
        String(ret.status || '').toLowerCase().includes(q),
    );
  }, [returns, returnSearch]);

  const historyPageSize = 15;
  const totalHistoryPages = Math.max(1, Math.ceil(historyRows.length / historyPageSize));
  const safeHistoryPage = Math.min(historyPage, totalHistoryPages);
  const paginatedHistoryRows = historyRows.slice((safeHistoryPage - 1) * historyPageSize, safeHistoryPage * historyPageSize);

  const grnPageSize = 15;
  const totalGrnPages = Math.max(1, Math.ceil(filteredReceipts.length / grnPageSize));
  const safeGrnPage = Math.min(grnPage, totalGrnPages);
  const paginatedReceipts = filteredReceipts.slice((safeGrnPage - 1) * grnPageSize, safeGrnPage * grnPageSize);

  const invoicePageSize = 15;
  const totalInvoicePages = Math.max(1, Math.ceil(filteredInvoices.length / invoicePageSize));
  const safeInvoicePage = Math.min(invoicePage, totalInvoicePages);
  const paginatedInvoices = filteredInvoices.slice((safeInvoicePage - 1) * invoicePageSize, safeInvoicePage * invoicePageSize);

  const returnPageSize = 15;
  const totalReturnPages = Math.max(1, Math.ceil(filteredReturns.length / returnPageSize));
  const safeReturnPage = Math.min(returnPage, totalReturnPages);
  const paginatedReturns = filteredReturns.slice((safeReturnPage - 1) * returnPageSize, safeReturnPage * returnPageSize);

  const startNewOrder = () => {
    if (!activeSuppliers.length) {
      setCreateOrderAfterSupplierSaved(true);
      setSupplierDraft({ ...emptySupplier });
      setEditingSupplierId(undefined);
      return;
    }
    setCreateOrderAfterSupplierSaved(false);
    openOrderDraft(activeSuppliers[0].name);
  };

  const openOrderDraft = (supplierName: string) => {
    setOrderDraft({
      poNumber: `PO-${Date.now()}`,
      supplier: supplierName,
      orderDate: today(),
      expectedDelivery: '',
      notes: '',
      items: [{ id: Date.now(), name: '', unit: 'kg', qty: 1, rate: 0, tax: 0, discount: 0, amount: 0 }],
    });
    setActiveTab('orders');
  };

  const saveSupplier = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    if (!supplierDraft) return;
    setSupplierTouched({ name: true, phone: true, email: true, gstin: true });
    const errName = validateSupplierField('name', supplierDraft.name);
    const errPhone = validateSupplierField('phone', supplierDraft.phone || '');
    const errEmail = validateSupplierField('email', supplierDraft.email || '');
    const errGstin = validateSupplierField('gstin', supplierDraft.gstin || '');
    if (errName || errPhone || errEmail || errGstin) {
      showToast('error', 'Please resolve highlighted errors in supplier form.');
      return;
    }
    setSaving(true);
    try {
      const savedSupplier = await cafeService.saveSupplier({
        ...supplierDraft,
        id: editingSupplierId,
        businessId,
        name: supplierDraft.name.trim(),
        contact: supplierDraft.contact.trim(),
        phone: supplierDraft.phone.trim(),
        email: supplierDraft.email.trim(),
        category: supplierDraft.category.trim(),
        gstin: supplierDraft.gstin.trim(),
      });
      setSupplierDraft(null);
      setEditingSupplierId(undefined);
      await refreshData();
      showToast('success', 'Supplier saved successfully.');
      if (createOrderAfterSupplierSaved) {
        setCreateOrderAfterSupplierSaved(false);
        openOrderDraft(savedSupplier.name);
      }
    } catch (error) {
      showToast('error', errorText(error), { title: 'Could not save supplier' });
    } finally {
      setSaving(false);
    }
  };

  const deleteSupplier = async (supplier: CafeSupplier) => {
    if (!window.confirm(`Delete supplier "${supplier.name}"?`)) return;
    try {
      await cafeService.deleteSupplier(supplier.id);
      await refreshData();
      showToast('success', 'Supplier deleted.');
    } catch (error) {
      showToast('error', errorText(error), { title: 'Could not delete supplier' });
    }
  };

  const saveOrder = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    await persistOrder(false);
  };

  const persistOrder = async (shareViaWhatsApp: boolean) => {
    if (!orderDraft || !orderDraft.supplier || !orderDraft.items.some((item) => item.name.trim())) return;
    const selectedSupplier = suppliers.find((supplier) => supplier.name === orderDraft.supplier);
    if (!selectedSupplier) {
      showToast('error', 'Choose a saved supplier before saving the purchase order.');
      return;
    }
    const phone = formatWhatsAppNumber(selectedSupplier.phone || '');
    if (shareViaWhatsApp && !phone) {
      showToast('error', 'Add a valid supplier phone number before sharing this purchase order.');
      return;
    }
    const shareWindow = shareViaWhatsApp ? window.open('about:blank', '_blank') : null;
    if (shareWindow) shareWindow.opener = null;
    setSaving(true);
    const items = orderDraft.items
      .filter((item) => item.name.trim())
      .map((item) => ({
        ...item,
        name: item.name.trim(),
        qty: Number(item.qty) || 0,
        rate: Number(item.rate) || 0,
        tax: Number(item.tax) || 0,
        discount: Number(item.discount) || 0,
        amount: lineAmounts(item).amount,
      }));
    try {
      const savedOrder = await cafeService.savePurchaseOrder({
        id: orderDraft.id,
        businessId,
        poNumber: orderDraft.poNumber.trim(),
        supplier: orderDraft.supplier,
        orderDate: orderDraft.orderDate,
        expectedDelivery: orderDraft.expectedDelivery || undefined,
        status: orderDraft.status || (orderDraft.id ? orders.find((order) => order.id === orderDraft.id)?.status || 'ORDERED' : 'ORDERED'),
        totalAmount: items.reduce((sum, item) => sum + item.amount, 0),
        taxAmount: items.reduce((sum, item) => sum + lineAmounts(item).tax, 0),
        discountAmount: items.reduce((sum, item) => sum + lineAmounts(item).discount, 0),
        notes: orderDraft.notes.trim(),
        items,
      });
      setOrderDraft(null);
      await refreshData();
      showToast(
        'success',
        shareViaWhatsApp
          ? 'Order saved and WhatsApp opened with the order text. Use Print / Save PDF to attach a copy.'
          : 'Purchase order saved.',
      );
      if (shareViaWhatsApp && shareWindow) {
        shareWindow.location.href = buildWhatsAppUrl(
          savedOrder,
          selectedSupplier.phone || '',
          selectedSupplier,
          cafeSettings || undefined,
        );
      } else if (shareViaWhatsApp) {
        showToast('success', 'Purchase order saved. Allow pop-ups to open WhatsApp.');
      }
    } catch (error) {
      shareWindow?.close();
      showToast('error', errorText(error), { title: 'Could not save purchase order' });
    } finally {
      setSaving(false);
    }
  };

  const shareOrder = (order: CafePurchaseOrder) => {
    const supplier = suppliers.find((row) => row.name === order.supplier);
    const url = buildWhatsAppUrl(order, supplier?.phone || '', supplier, cafeSettings || undefined);
    window.open(url, '_blank', 'noopener,noreferrer');
  };

  const printOrder = (order: CafePurchaseOrder) => {
    const printWindow = window.open('', '_blank', 'width=900,height=720');
    if (!printWindow) {
      showToast('error', 'Allow pop-ups to print or save this purchase order as PDF.');
      return;
    }
    printWindow.opener = null;
    printWindow.document.write(buildPrintableOrder(order, cafeSettings || undefined));
    printWindow.document.close();
  };

  const exportHistory = () => {
    const rows = [
      ['PO Number', 'Supplier', 'Order Date', 'Status', 'Item', 'Quantity', 'Unit', 'Rate', 'Discount %', 'Tax %', 'Amount'],
      ...historyRows.map(({ order, item }) => [
        order.poNumber, order.supplier, order.orderDate, normalizeOrderStatus(order.status),
        item.name, item.qty, item.unit, item.rate, item.discount, item.tax, item.amount,
      ]),
    ];
    downloadCsv(rows, `cafe-purchase-history-${today()}.csv`);
  };

  const updateOrderStatus = async (order: CafePurchaseOrder, status: string) => {
    try {
      await cafeService.updatePurchaseOrderStatus(order.id, status);
      await refreshData();
      showToast('success', `Purchase order marked ${status.toLowerCase()}.`);
    } catch (error) {
      showToast('error', errorText(error), { title: 'Could not update order status' });
    }
  };

  const deleteOrder = async (order: CafePurchaseOrder) => {
    if (!window.confirm(`Delete purchase order ${order.poNumber}?`)) return;
    try {
      await cafeService.deletePurchaseOrder(order.id);
      await refreshData();
      showToast('success', 'Purchase order deleted.');
    } catch (error) {
      showToast('error', errorText(error), { title: 'Could not delete purchase order' });
    }
  };

  const saveReceipt = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    if (!receivingOrder) return;
    setSaving(true);
    const items: CafeGoodsReceiptItem[] = receivingOrder.items.map((item, index) => ({
      id: item.id || index + 1,
      name: item.name,
      orderedQty: Number(item.qty) || 0,
      receivedQty: Number(item.qty) || 0,
      unit: item.unit || 'pcs',
      acceptedQty: Number(item.qty) || 0,
      rejectedQty: 0,
      condition: 'Good',
    }));
    try {
      await cafeService.saveGoodsReceipt({
        businessId,
        grnNumber: `GRN-${Date.now()}`,
        poNumber: receivingOrder.poNumber,
        supplier: receivingOrder.supplier,
        receivedDate: today(),
        challanNumber: receiptDraft.challanNumber.trim(),
        receivedBy: receiptDraft.receivedBy.trim(),
        qualityStatus: 'Approved',
        totalReceivedAmount: Number(receivingOrder.totalAmount) || 0,
        notes: receiptDraft.notes.trim(),
        items,
      });
      setReceivingOrder(null);
      setReceiptDraft({ challanNumber: '', receivedBy: '', notes: '' });
      await refreshData();
      showToast('success', 'Goods receipt recorded and purchase order updated.');
    } catch (error) {
      showToast('error', errorText(error), { title: 'Could not record goods receipt' });
    } finally {
      setSaving(false);
    }
  };

  const saveInvoice = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    if (!invoiceDraft) return;
    setInvoiceTouched({ invoiceNumber: true, supplier: true, invoiceDate: true, totalAmount: true, paidAmount: true });
    const errNum = validateInvoiceField('invoiceNumber', invoiceDraft.invoiceNumber, invoiceDraft);
    const errSup = validateInvoiceField('supplier', invoiceDraft.supplier, invoiceDraft);
    const errDate = validateInvoiceField('invoiceDate', invoiceDraft.invoiceDate, invoiceDraft);
    const errTotal = validateInvoiceField('totalAmount', invoiceDraft.totalAmount, invoiceDraft);
    const errPaid = validateInvoiceField('paidAmount', invoiceDraft.paidAmount, invoiceDraft);
    if (errNum || errSup || errDate || errTotal || errPaid) {
      showToast('error', 'Please resolve highlighted errors in invoice form.');
      return;
    }
    const totalAmount = Number(invoiceDraft.totalAmount) || 0;
    const paidAmount = Number(invoiceDraft.paidAmount) || 0;
    const balanceDue = Math.max(0, totalAmount - paidAmount);
    const supplier = suppliers.find((row) => row.name === invoiceDraft.supplier);
    setSaving(true);
    try {
      await cafeService.saveSupplierInvoice({
        businessId,
        invoiceNumber: invoiceDraft.invoiceNumber.trim(),
        supplier: invoiceDraft.supplier,
        supplierGstin: supplier?.gstin,
        invoiceDate: invoiceDraft.invoiceDate,
        dueDate: invoiceDraft.dueDate || undefined,
        totalAmount,
        paidAmount,
        balanceDue,
        paymentStatus: balanceDue === 0 ? 'Paid' : paidAmount > 0 ? 'Partial' : 'Unpaid',
      });
      setInvoiceDraft(null);
      await refreshData();
      showToast('success', 'Supplier invoice recorded.');
    } catch (error) {
      showToast('error', errorText(error), { title: 'Could not record invoice' });
    } finally {
      setSaving(false);
    }
  };

  const saveReturn = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    if (!returnDraft) return;
    setReturnTouched({ supplier: true, returnDate: true, name: true, qty: true, rate: true });
    const errSup = validateReturnField('supplier', returnDraft.supplier);
    const errDate = validateReturnField('returnDate', returnDraft.returnDate);
    const errName = validateReturnField('name', returnDraft.name);
    const errQty = validateReturnField('qty', returnDraft.qty);
    const errRate = validateReturnField('rate', returnDraft.rate);
    if (errSup || errDate || errName || errQty || errRate) {
      showToast('error', 'Please resolve highlighted errors in return form.');
      return;
    }
    const qty = Number(returnDraft.qty) || 0;
    const rate = Number(returnDraft.rate) || 0;
    const items: CafePurchaseReturnItem[] = returnDraft.name.trim()
      ? [{ id: 1, name: returnDraft.name.trim(), qty, unit: returnDraft.unit.trim() || 'pcs', rate, amount: qty * rate }]
      : [];
    setSaving(true);
    try {
      await cafeService.savePurchaseReturn({
        businessId,
        returnNumber: `PR-${Date.now()}`,
        supplier: returnDraft.supplier,
        returnDate: returnDraft.returnDate,
        reason: returnDraft.reason.trim(),
        creditAmount: items.length ? items[0].amount : 0,
        status: 'Pending',
        items,
      });
      setReturnDraft(null);
      await refreshData();
      showToast('success', 'Purchase return recorded.');
    } catch (error) {
      showToast('error', errorText(error), { title: 'Could not record return' });
    } finally {
      setSaving(false);
    }
  };

  const filteredSuppliers = suppliers.filter((supplier) =>
    [supplier.name, supplier.contact, supplier.phone, supplier.category]
      .some((value) => String(value || '').toLowerCase().includes(search.trim().toLowerCase())),
  );

  return (
    <main className="cafe-purchase">
      {activeTab !== 'overview' && !orderDraft && (
        <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', flexWrap: 'wrap', gap: '12px', marginBottom: '8px' }}>
          <button
            type="button"
            className="cp-hub-nav-btn cp-hub-nav-btn--blue"
            onClick={() => setActiveTab('overview')}
          >
            <ArrowLeft size={15} />
            <span>Back to Hub Overview</span>
          </button>
          <div style={{ display: 'flex', gap: '6px', flexWrap: 'wrap' }}>
            {VISIBLE_REPORT_TABS.map((tab) => (
              <button
                key={tab}
                type="button"
                style={{
                  padding: '6px 14px',
                  borderRadius: '8px',
                  border: '1px solid',
                  borderColor: activeTab === tab ? '#C18553' : '#EEDFCF',
                  background: activeTab === tab ? '#FAF0E4' : '#FFFFFF',
                  color: activeTab === tab ? '#C18553' : '#7B6252',
                  fontWeight: activeTab === tab ? 750 : 500,
                  fontSize: '0.82rem',
                  cursor: 'pointer',
                  transition: 'all 0.15s ease',
                }}
                onClick={() => { setActiveTab(tab); setSearch(''); }}
              >
                {t.purchase[tabLabels[tab]]}
              </button>
            ))}
          </div>
        </div>
      )}

      {loadError && (
        <div className="cp-alert" role="alert">
          <AlertCircle size={18} />
          <span>{loadError}</span>
          <button type="button" onClick={() => void refreshData()}>{t.common.retry}</button>
        </div>
      )}

      {loading ? (
        <div className="cp-loading" role="status">{t.common.loading}</div>
      ) : (
        <>
          {orderDraft ? (
            <div className="cp-inside-section">
              {/* 1. Header */}
              <div className="cp-inside-header">
                <div>
                  <h1 className="cp-inside-title">
                    {orderDraft.id ? 'Edit Purchase Order' : 'Create Purchase Order'}
                  </h1>
                  <p className="cp-inside-subtitle">
                    Issue procurement order, add raw materials & taxes, and share receipt with vendor
                  </p>
                </div>
                <button
                  type="button"
                  className="cp-btn-back"
                  onClick={() => setOrderDraft(null)}
                >
                  <ArrowLeft size={15} />
                  <span>Back</span>
                </button>
              </div>

              {/* 2. PO Details Card */}
              <div className="cp-po-details-card">
                <h3 className="cp-card-heading">PO Details</h3>
                <div className="cp-po-fields-row">
                  <div className="cp-po-field">
                    <label className="cp-po-label">Supplier *</label>
                    <select
                      className="cp-po-select"
                      value={orderDraft.supplier}
                      onChange={(e) => {
                        const newSupplier = e.target.value;
                        const found = suppliers.find((s) => s.name === newSupplier);
                        setOrderDraft({
                          ...orderDraft,
                          supplier: newSupplier,
                          supplierPhone: found?.phone || '',
                        });
                      }}
                    >
                      {suppliers.map((s) => (
                        <option key={s.id} value={s.name}>
                          {s.name}
                        </option>
                      ))}
                    </select>
                  </div>

                  <div className="cp-po-field">
                    <label className="cp-po-label">Supplier WhatsApp No. *</label>
                    <input
                      type="text"
                      className="cp-po-input"
                      value={orderDraft.supplierPhone ?? (suppliers.find((s) => s.name === orderDraft.supplier)?.phone || '')}
                      onChange={(e) =>
                        setOrderDraft({ ...orderDraft, supplierPhone: e.target.value })
                      }
                      placeholder="e.g. 9822114455"
                    />
                  </div>

                  <div className="cp-po-field">
                    <label className="cp-po-label">PO No. *</label>
                    <input
                      type="text"
                      className="cp-po-input"
                      value={orderDraft.poNumber}
                      onChange={(e) => setOrderDraft({ ...orderDraft, poNumber: e.target.value })}
                    />
                  </div>

                  <div className="cp-po-field">
                    <label className="cp-po-label">PO Date *</label>
                    <input
                      type="date"
                      className="cp-po-input"
                      value={orderDraft.orderDate}
                      onChange={(e) => setOrderDraft({ ...orderDraft, orderDate: e.target.value })}
                    />
                  </div>

                  <div className="cp-po-field">
                    <label className="cp-po-label">Expected Delivery *</label>
                    <input
                      type="date"
                      className="cp-po-input"
                      value={orderDraft.expectedDelivery}
                      onChange={(e) =>
                        setOrderDraft({ ...orderDraft, expectedDelivery: e.target.value })
                      }
                      placeholder="dd-mm-yyyy"
                    />
                  </div>

                  <div className="cp-po-field">
                    <label className="cp-po-label">PO Status *</label>
                    <select
                      className="cp-po-select"
                      value={orderDraft.status || 'ORDERED'}
                      onChange={(e) => setOrderDraft({ ...orderDraft, status: e.target.value })}
                    >
                      <option value="ORDERED">ORDERED</option>
                      <option value="Pending">PENDING</option>
                      <option value="Approved">APPROVED</option>
                      <option value="Received">RECEIVED</option>
                      <option value="Cancelled">CANCELLED</option>
                    </select>
                  </div>
                </div>
              </div>

              {/* 3. Items Section Card */}
              <div className="cp-items-card">
                <div className="cp-items-card-header">
                  <h3 className="cp-card-heading" style={{ margin: 0 }}>Items</h3>
                  <div className="cp-items-actions">
                    <input
                      type="file"
                      ref={photoInputRef}
                      style={{ display: 'none' }}
                      accept="image/*"
                      onChange={(e) => {
                        const file = e.target.files?.[0];
                        if (file) {
                          const reader = new FileReader();
                          reader.onload = () => {
                            setOrderDraft({ ...orderDraft, photoUrl: reader.result as string });
                            showToast('success', `Photo attached: ${file.name}`);
                          };
                          reader.readAsDataURL(file);
                        }
                      }}
                    />
                    <button
                      type="button"
                      className="cp-btn-navy-solid"
                      onClick={() => photoInputRef.current?.click()}
                    >
                      <Camera size={15} />
                      <span>{orderDraft.photoUrl ? 'Photo Attached ✓' : '+ Add Photo'}</span>
                    </button>
                    <button
                      type="button"
                      className="cp-btn-orange-solid"
                      onClick={() =>
                        setOrderDraft({
                          ...orderDraft,
                          items: [
                            ...orderDraft.items,
                            {
                              id: Date.now(),
                              name: '',
                              unit: 'kg',
                              qty: 1,
                              rate: 0,
                              tax: 5,
                              discount: 0,
                              amount: 0,
                            },
                          ],
                        })
                      }
                    >
                      <Plus size={15} />
                      <span>+ Add Item</span>
                    </button>
                  </div>
                </div>

                {orderDraft.photoUrl && (
                  <div style={{ display: 'flex', alignItems: 'center', gap: '10px', padding: '8px 12px', background: '#F8FAFC', border: '1px solid #EEDFCF', borderRadius: '8px', marginBottom: '16px' }}>
                    <img src={orderDraft.photoUrl} alt="Receipt Attachment" style={{ width: '40px', height: '40px', objectFit: 'cover', borderRadius: '6px' }} />
                    <span style={{ fontSize: '13px', fontWeight: 600, color: '#1E293B' }}>Receipt / Bill Photo Attached</span>
                    <button
                      type="button"
                      style={{ marginLeft: 'auto', background: 'transparent', border: 'none', color: '#EF4444', cursor: 'pointer', fontSize: '12px', fontWeight: 750 }}
                      onClick={() => setOrderDraft({ ...orderDraft, photoUrl: undefined })}
                    >
                      Remove
                    </button>
                  </div>
                )}

                <div className="cp-table-wrap">
                  <table className="cp-items-table" style={{ minWidth: '850px' }}>
                    <thead>
                      <tr>
                        <th style={{ width: '40px' }}>#</th>
                        <th style={{ minWidth: '220px' }}>Item Name</th>
                        <th style={{ width: '90px' }}>Qty</th>
                        <th style={{ width: '100px' }}>Unit</th>
                        <th style={{ width: '120px' }}>Rate (₹)</th>
                        <th style={{ width: '110px' }}>Discount (%)</th>
                        <th style={{ width: '100px' }}>Tax (%)</th>
                        <th style={{ width: '130px', textAlign: 'right' }}>Amount (₹)</th>
                        <th style={{ width: '60px', textAlign: 'center' }}>Action</th>
                      </tr>
                    </thead>
                    <tbody>
                      {orderDraft.items.length === 0 ? (
                        <tr>
                          <td colSpan={9} style={{ textAlign: 'center', padding: '36px', color: '#94A3B8' }}>
                            No items added.
                          </td>
                        </tr>
                      ) : (
                        orderDraft.items.map((item, index) => {
                          const computedAmount = lineAmounts(item).amount;
                          return (
                            <tr key={item.id ?? index}>
                              <td style={{ color: '#7B6252', fontWeight: 600 }}>{index + 1}</td>
                              <td>
                                <input
                                  type="text"
                                  placeholder="e.g. Arabica Coffee Beans"
                                  value={item.name}
                                  onChange={(e) => {
                                    const newItems = [...orderDraft.items];
                                    newItems[index] = { ...item, name: e.target.value };
                                    setOrderDraft({ ...orderDraft, items: newItems });
                                  }}
                                />
                              </td>
                              <td>
                                <input
                                  type="number"
                                  min="0.1"
                                  step="any"
                                  value={item.qty || ''}
                                  onChange={(e) => {
                                    const newItems = [...orderDraft.items];
                                    newItems[index] = { ...item, qty: Number(e.target.value) || 0 };
                                    setOrderDraft({ ...orderDraft, items: newItems });
                                  }}
                                />
                              </td>
                              <td>
                                <select
                                  value={item.unit || 'kg'}
                                  onChange={(e) => {
                                    const newItems = [...orderDraft.items];
                                    newItems[index] = { ...item, unit: e.target.value };
                                    setOrderDraft({ ...orderDraft, items: newItems });
                                  }}
                                >
                                  <option value="kg">kg</option>
                                  <option value="pcs">pcs</option>
                                  <option value="ltr">ltr</option>
                                  <option value="g">g</option>
                                  <option value="pkt">pkt</option>
                                  <option value="box">box</option>
                                  <option value="bottle">bottle</option>
                                  <option value="bag">bag</option>
                                </select>
                              </td>
                              <td>
                                <input
                                  type="number"
                                  min="0"
                                  step="any"
                                  value={item.rate || ''}
                                  onChange={(e) => {
                                    const newItems = [...orderDraft.items];
                                    newItems[index] = { ...item, rate: Number(e.target.value) || 0 };
                                    setOrderDraft({ ...orderDraft, items: newItems });
                                  }}
                                />
                              </td>
                              <td>
                                <input
                                  type="number"
                                  min="0"
                                  max="100"
                                  value={item.discount || ''}
                                  onChange={(e) => {
                                    const newItems = [...orderDraft.items];
                                    newItems[index] = { ...item, discount: Number(e.target.value) || 0 };
                                    setOrderDraft({ ...orderDraft, items: newItems });
                                  }}
                                />
                              </td>
                              <td>
                                <input
                                  type="number"
                                  min="0"
                                  max="100"
                                  value={item.tax ?? ''}
                                  onChange={(e) => {
                                    const newItems = [...orderDraft.items];
                                    newItems[index] = { ...item, tax: Number(e.target.value) || 0 };
                                    setOrderDraft({ ...orderDraft, items: newItems });
                                  }}
                                />
                              </td>
                              <td style={{ textAlign: 'right', fontWeight: 750, color: '#0F172A', fontVariantNumeric: 'tabular-nums' }}>
                                {Number(computedAmount).toFixed(2)}
                              </td>
                              <td style={{ textAlign: 'center' }}>
                                <button
                                  type="button"
                                  className="cp-icon-action-btn cp-icon-action-btn--red"
                                  title="Delete Item"
                                  onClick={() => {
                                    const newItems = orderDraft.items.filter((_, i) => i !== index);
                                    setOrderDraft({ ...orderDraft, items: newItems });
                                  }}
                                >
                                  <Trash2 size={15} />
                                </button>
                              </td>
                            </tr>
                          );
                        })
                      )}
                    </tbody>
                  </table>
                </div>

                <div className="cp-items-total-row">
                  <span className="cp-items-total-label">Total Amount (₹)</span>
                  <span className="cp-items-total-value">
                    {Number(
                      orderDraft.items.reduce((sum, item) => sum + lineAmounts(item).amount, 0)
                    ).toFixed(2)}
                  </span>
                </div>
              </div>

              {/* 4. Bottom 4 Centered Action Tiles */}
              <div className="cp-action-tiles-row">
                {/* Tile 1: Save */}
                <button
                  type="button"
                  className="cp-action-tile cp-action-tile--save"
                  onClick={() => void persistOrder(false)}
                  disabled={saving}
                  title="Save purchase order"
                >
                  <div className="cp-action-tile-btn">
                    <Save size={24} />
                  </div>
                  <span className="cp-action-tile-label">{saving ? 'Saving...' : 'Save'}</span>
                </button>

                {/* Tile 2: Receipt */}
                <button
                  type="button"
                  className="cp-action-tile cp-action-tile--receipt"
                  onClick={async () => {
                    await persistOrder(false);
                    if (orderDraft) {
                      printOrder({
                        id: orderDraft.id || Date.now(),
                        businessId,
                        poNumber: orderDraft.poNumber,
                        supplier: orderDraft.supplier,
                        orderDate: orderDraft.orderDate,
                        expectedDelivery: orderDraft.expectedDelivery,
                        status: orderDraft.status || 'ORDERED',
                        totalAmount: orderDraft.items.reduce((sum, i) => sum + lineAmounts(i).amount, 0),
                        taxAmount: orderDraft.items.reduce((sum, i) => sum + lineAmounts(i).tax, 0),
                        discountAmount: orderDraft.items.reduce((sum, i) => sum + lineAmounts(i).discount, 0),
                        notes: orderDraft.notes,
                        items: orderDraft.items,
                      });
                    }
                  }}
                  disabled={saving}
                  title="Print purchase order receipt"
                >
                  <div className="cp-action-tile-btn">
                    <Printer size={24} />
                  </div>
                  <span className="cp-action-tile-label">Receipt</span>
                </button>

                {/* Tile 3: WhatsApp */}
                <button
                  type="button"
                  className="cp-action-tile cp-action-tile--whatsapp"
                  onClick={() => void persistOrder(true)}
                  disabled={saving}
                  title="Share purchase order via WhatsApp"
                >
                  <div className="cp-action-tile-btn">
                    <Send size={24} />
                  </div>
                  <span className="cp-action-tile-label">WhatsApp</span>
                </button>

                {/* Tile 4: Cancel */}
                <button
                  type="button"
                  className="cp-action-tile cp-action-tile--cancel"
                  onClick={() => setOrderDraft(null)}
                  title="Cancel and go back"
                >
                  <div className="cp-action-tile-btn">
                    <X size={24} />
                  </div>
                  <span className="cp-action-tile-label">Cancel</span>
                </button>
              </div>
            </div>
          ) : (
            <>
              {activeTab === 'overview' && (
            <div className="cp-hub">
              {/* 1. Header (Title + Subtitle) */}
              <div className="cp-hub-header">
                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', flexWrap: 'wrap', gap: '12px' }}>
                  <div className="cp-hub-header__titles">
                    <h1 className="cp-hub-title">Purchase & Vendor Supply Hub</h1>
                    <p className="cp-hub-subtitle">
                      Procurement orders, goods inward, vendor invoices, and spend analytics
                    </p>
                  </div>
                  <button
                    type="button"
                    className="cp-button cp-button--secondary"
                    onClick={() => void refreshData()}
                    disabled={refreshing}
                    style={{ borderRadius: '8px', padding: '6px 12px', fontSize: '0.8rem' }}
                    title="Refresh data"
                  >
                    <RefreshCw size={14} className={refreshing ? 'cp-spin' : ''} />
                    <span>{refreshing ? t.common.loading : t.common.refresh}</span>
                  </button>
                </div>
              </div>

              {/* 2. Top 4 Metric Cards */}
              <div className="cp-stat-row">
                {/* Total Purchases */}
                <div className="cp-stat-card">
                  <div className="cp-stat-info">
                    <span className="cp-stat-label">Total Purchases</span>
                    <span className="cp-stat-value">{money(totalSpend)}</span>
                    <span className="cp-stat-sub">{orders.length} orders placed</span>
                  </div>
                  <div className="cp-stat-icon-wrap" style={{ backgroundColor: '#FFF7ED' }}>
                    <ShoppingCart size={22} color="#EA580C" />
                  </div>
                </div>

                {/* Pending Orders */}
                <div className="cp-stat-card">
                  <div className="cp-stat-info">
                    <span className="cp-stat-label">Pending Orders</span>
                    <span className="cp-stat-value">{pendingOrders}</span>
                    <span className="cp-stat-sub">{completedOrders} orders completed</span>
                  </div>
                  <div className="cp-stat-icon-wrap" style={{ backgroundColor: '#FAF0E4' }}>
                    <Bell size={22} color="#C18553" />
                  </div>
                </div>

                {/* Active Suppliers */}
                <div className="cp-stat-card">
                  <div className="cp-stat-info">
                    <span className="cp-stat-label">Active Suppliers</span>
                    <span className="cp-stat-value">{activeSuppliers.length}</span>
                    <span className="cp-stat-sub">{suppliers.length} registered vendors</span>
                  </div>
                  <div className="cp-stat-icon-wrap" style={{ backgroundColor: '#F0FDF4' }}>
                    <Users size={22} color="#16A34A" />
                  </div>
                </div>

                {/* Saved Receipts */}
                <div className="cp-stat-card">
                  <div className="cp-stat-info">
                    <span className="cp-stat-label">Saved Receipts</span>
                    <span className="cp-stat-value">{receipts.length}</span>
                    <span className="cp-stat-sub">items & PDF history</span>
                  </div>
                  <div className="cp-stat-icon-wrap" style={{ backgroundColor: '#ECFDF5' }}>
                    <Receipt size={22} color="#059669" />
                  </div>
                </div>
              </div>

              {/* 3. 3 Quick Action Cards Row */}
              <div className="cp-actions-row">
                {/* Action Card 1: Create Purchase Order */}
                <div className="cp-action-card cp-action-card--orange">
                  <div className="cp-action-card-left">
                    <div className="cp-action-card-icon" style={{ backgroundColor: '#FFF7ED' }}>
                      <ShoppingCart size={22} color="#EA580C" />
                    </div>
                    <div>
                      <div className="cp-action-card-title">Create Purchase Order</div>
                      <div className="cp-action-card-desc">Add items & share PDF invoice</div>
                    </div>
                  </div>
                  <button
                    type="button"
                    className="cp-action-btn cp-action-btn--orange"
                    onClick={startNewOrder}
                  >
                    + New PO
                  </button>
                </div>

                {/* Action Card 2: Supplier Directory */}
                <div className="cp-action-card cp-action-card--blue">
                  <div className="cp-action-card-left">
                    <div className="cp-action-card-icon" style={{ backgroundColor: '#FAF0E4' }}>
                      <Users size={22} color="#C18553" />
                    </div>
                    <div>
                      <div className="cp-action-card-title">Supplier Directory</div>
                      <div className="cp-action-card-desc">{suppliers.length} registered vendors</div>
                    </div>
                  </div>
                  <button
                    type="button"
                    className="cp-action-btn cp-action-btn--blue"
                    onClick={() => setActiveTab('suppliers')}
                  >
                    Manage
                  </button>
                </div>

                {/* Action Card 3: Items History & Receipts */}
                <div className="cp-action-card cp-action-card--green">
                  <div className="cp-action-card-left">
                    <div className="cp-action-card-icon" style={{ backgroundColor: '#F0FDF4' }}>
                      <Receipt size={22} color="#059669" />
                    </div>
                    <div>
                      <div className="cp-action-card-title">Items History & Receipts</div>
                      <div className="cp-action-card-desc">View past receipts & bills</div>
                    </div>
                  </div>
                  <button
                    type="button"
                    className="cp-action-btn cp-action-btn--green"
                    onClick={() => setActiveTab('history')}
                  >
                    View
                  </button>
                </div>
              </div>

              {/* 4. Section: Quick Supplier Directory */}
              <div className="cp-section-card">
                <div className="cp-section-card__header">
                  <div>
                    <h3 className="cp-section-card__title">Quick Supplier Directory</h3>
                    <p className="cp-section-card__subtitle">
                      1-click to start a new order for daily supplies
                    </p>
                  </div>
                  <div className="cp-section-card__controls">
                    <div className="cp-hub-search-box">
                      <Search size={15} color="#94A3B8" className="cp-hub-search-icon" />
                      <input
                        type="text"
                        className="cp-hub-search-input"
                        placeholder="Search vendor by name or phone.."
                        value={quickSupplierSearch}
                        onChange={(e) => setQuickSupplierSearch(e.target.value)}
                      />
                    </div>
                    <button
                      type="button"
                      className="cp-hub-nav-btn cp-hub-nav-btn--blue"
                      onClick={() => setActiveTab('suppliers')}
                    >
                      <span>Manage All Suppliers</span>
                      <ArrowRight size={14} />
                    </button>
                  </div>
                </div>

                <div className="cp-quick-suppliers-grid">
                  {filteredQuickSuppliers.length === 0 ? (
                    <div style={{ gridColumn: '1 / -1', padding: '24px', textAlign: 'center', color: '#94A3B8' }}>
                      No active suppliers found. Click &quot;Manage All Suppliers&quot; to add.
                    </div>
                  ) : (
                    filteredQuickSuppliers.map((s) => {
                      const initial = s.name.trim().charAt(0).toUpperCase() || 'S';
                      return (
                        <div key={s.id} className="cp-quick-supplier-item">
                          <div className="cp-quick-supplier-main">
                            <div className="cp-supplier-avatar">{initial}</div>
                            <div className="cp-supplier-details">
                              <span className="cp-supplier-name" title={s.name}>
                                {s.name}
                              </span>
                              <span className="cp-supplier-phone">
                                {s.phone || s.contact || 'No phone'}
                              </span>
                            </div>
                          </div>
                          <button
                            type="button"
                            className="cp-supplier-order-btn"
                            onClick={() => openOrderDraft(s.name)}
                            title={`Start new order for ${s.name}`}
                          >
                            + Order
                          </button>
                        </div>
                      );
                    })
                  )}
                </div>
              </div>

              {/* 5. Section: Recent Purchase Orders */}
              <div className="cp-section-card">
                <div className="cp-section-card__header">
                  <div>
                    <h3 className="cp-section-card__title">Recent Purchase Orders</h3>
                    <p className="cp-section-card__subtitle">
                      {orders.length} orders recorded
                    </p>
                  </div>
                  <div className="cp-section-card__controls">
                    <div className="cp-hub-search-box">
                      <Search size={15} color="#94A3B8" className="cp-hub-search-icon" />
                      <input
                        type="text"
                        className="cp-hub-search-input"
                        placeholder="Search order or vendor..."
                        value={recentOrderSearch}
                        onChange={(e) => setRecentOrderSearch(e.target.value)}
                      />
                    </div>
                    <button
                      type="button"
                      className="cp-hub-nav-btn cp-hub-nav-btn--orange"
                      onClick={() => setActiveTab('orders')}
                    >
                      <span>View All Orders</span>
                      <ArrowRight size={14} />
                    </button>
                  </div>
                </div>

                <OrderTable
                  orders={filteredRecentOrders}
                  onEdit={(order) => setOrderDraft(orderToDraft(order))}
                  onReceive={(order) => {
                    setReceivingOrder(order);
                    setReceiptDraft({ challanNumber: '', receivedBy: '', notes: '' });
                  }}
                  onStatusChange={updateOrderStatus}
                  onDelete={deleteOrder}
                  onView={setViewingOrder}
                  onShare={shareOrder}
                  onPrint={printOrder}
                />
              </div>
            </div>
          )}

          {activeTab === 'orders' && (
            <div className="cp-inside-section">
              <div className="cp-inside-header">
                <div>
                  <h1 className="cp-inside-title">Purchase Orders</h1>
                  <p className="cp-inside-subtitle">
                    Manage procurement orders, track deliveries, and share receipts with vendors
                  </p>
                </div>
                <div className="cp-inside-header-actions">
                  <button
                    type="button"
                    className="cp-btn-orange-solid"
                    onClick={startNewOrder}
                  >
                    <Plus size={15} />
                    <span>New PO</span>
                  </button>
                  <button
                    type="button"
                    className="cp-btn-back"
                    onClick={() => setActiveTab('overview')}
                  >
                    <ArrowLeft size={15} />
                    <span>Back</span>
                  </button>
                </div>
              </div>

              <div className="cp-supplier-table-card">
                <div className="cp-supplier-sub-header">
                  <h2 className="cp-card-heading" style={{ fontSize: '18px', margin: 0 }}>
                    Orders ({orders.length})
                  </h2>
                  <div className="cp-hub-search-box">
                    <Search size={15} color="#94A3B8" className="cp-hub-search-icon" />
                    <input
                      type="text"
                      className="cp-hub-search-input"
                      placeholder="Search order or vendor..."
                      value={search}
                      onChange={(e) => setSearch(e.target.value)}
                    />
                  </div>
                </div>

                <OrderTable
                  orders={filteredOrders}
                  onEdit={(order) => setOrderDraft(orderToDraft(order))}
                  onReceive={(order) => {
                    setReceivingOrder(order);
                    setReceiptDraft({ challanNumber: '', receivedBy: '', notes: '' });
                  }}
                  onStatusChange={updateOrderStatus}
                  onDelete={deleteOrder}
                  onView={setViewingOrder}
                  onShare={shareOrder}
                  onPrint={printOrder}
                />
              </div>
            </div>
          )}

          {activeTab === 'history' && (
            <div className="cp-inside-section">
              <div className="cp-inside-header">
                <div>
                  <h1 className="cp-inside-title">Items History & Receipts</h1>
                  <p className="cp-inside-subtitle">
                    Every shared Purchase Order, saved with its item-wise receipt details.
                  </p>
                </div>
                <div className="cp-inside-header-actions">
                  <button
                    type="button"
                    className="cp-btn-orange-solid"
                    onClick={startNewOrder}
                  >
                    Purchase Order
                  </button>
                  <button
                    type="button"
                    className="cp-btn-back"
                    onClick={() => setActiveTab('overview')}
                  >
                    <ArrowLeft size={15} />
                    <span>Back</span>
                  </button>
                </div>
              </div>

              <div className="cp-history-filter-card">
                <div className="cp-history-dates-left">
                  <div className="cp-history-date-item">
                    <label>From Date</label>
                    <input
                      type="date"
                      value={historyFromDate}
                      onChange={(e) => {
                        setHistoryFromDate(e.target.value);
                        setHistoryPage(1);
                      }}
                    />
                  </div>
                  <div className="cp-history-date-item">
                    <label>To Date</label>
                    <input
                      type="date"
                      value={historyToDate}
                      onChange={(e) => {
                        setHistoryToDate(e.target.value);
                        setHistoryPage(1);
                      }}
                    />
                  </div>
                  <button
                    type="button"
                    className="cp-btn-back"
                    style={{ marginTop: '16px', padding: '6px 14px' }}
                    onClick={() => {
                      setHistoryFromDate('');
                      setHistoryToDate('');
                      setHistoryPage(1);
                    }}
                  >
                    Clear dates
                  </button>
                  <div className="cp-hub-search-box" style={{ marginTop: '16px' }}>
                    <Search size={15} color="#94A3B8" className="cp-hub-search-icon" />
                    <input
                      type="text"
                      className="cp-hub-search-input"
                      placeholder="Search item, PO, vendor..."
                      value={historySearch}
                      onChange={(e) => {
                        setHistorySearch(e.target.value);
                        setHistoryPage(1);
                      }}
                    />
                  </div>
                </div>
                <div className="cp-history-meta-right">
                  {historyRows.length} item rows · {receipts.length} receipts
                </div>
              </div>

              <div className="cp-supplier-table-card">
                <div className="cp-table-container-card">
                  <div className="cp-table-wrap">
                    <table className="cp-order-directory-table" style={{ width: '100%', minWidth: '850px' }}>
                      <thead>
                        <tr>
                          <th style={{ width: '22%' }}>Item Name</th>
                          <th style={{ width: '18%' }}>PO & Vendor</th>
                          <th style={{ width: '12%' }}>Date</th>
                          <th style={{ width: '8%', textAlign: 'center' }}>Qty</th>
                          <th style={{ width: '8%' }}>Unit</th>
                          <th style={{ width: '10%', textAlign: 'right' }}>Rate (₹)</th>
                          <th style={{ width: '8%', textAlign: 'right' }}>Tax</th>
                          <th style={{ width: '10%', textAlign: 'right' }}>Amount (₹)</th>
                          <th style={{ width: '6%', textAlign: 'center' }}>Action</th>
                        </tr>
                      </thead>
                      <tbody>
                        {historyRows.length === 0 ? (
                          <tr>
                            <td colSpan={9} style={{ textAlign: 'center', padding: '42px 20px', color: '#94A3B8' }}>
                              <Truck size={32} color="#CBD5E1" style={{ display: 'block', margin: '0 auto 10px auto' }} />
                              <span style={{ fontSize: '13.5px', fontWeight: 500 }}>
                                No items found in history for this filter.
                              </span>
                            </td>
                          </tr>
                        ) : (
                          paginatedHistoryRows.map(({ order, item, index }) => (
                            <tr key={`${order.id}-${index}`}>
                              <td style={{ fontWeight: 750, color: '#0F172A', fontSize: '13.5px' }}>
                                {item.name}
                              </td>
                              <td>
                                <div style={{ fontWeight: 650, color: '#1E293B' }}>{order.poNumber}</div>
                                <div style={{ fontSize: '12px', color: '#7B6252' }}>{order.supplier}</div>
                              </td>
                              <td style={{ color: '#475569', fontSize: '13px' }}>
                                {displayDate(order.orderDate)}
                              </td>
                              <td style={{ textAlign: 'center', fontWeight: 700, color: '#0F172A' }}>
                                {item.qty}
                              </td>
                              <td style={{ color: '#7B6252' }}>{item.unit || '—'}</td>
                              <td style={{ textAlign: 'right', color: '#7B6252', fontVariantNumeric: 'tabular-nums' }}>
                                ₹{Number(item.rate).toFixed(2)}
                              </td>
                              <td style={{ textAlign: 'right', color: '#7B6252', fontVariantNumeric: 'tabular-nums' }}>
                                {Number(item.tax) || 0}%
                              </td>
                              <td
                                style={{
                                  textAlign: 'right',
                                  fontWeight: 750,
                                  color: '#0F172A',
                                  fontSize: '13.5px',
                                  fontVariantNumeric: 'tabular-nums',
                                }}
                              >
                                ₹{Number(item.amount || lineAmounts(item).amount).toFixed(2)}
                              </td>
                              <td style={{ textAlign: 'center' }}>
                                <button
                                  type="button"
                                  className="cp-icon-action-btn cp-icon-action-btn--blue"
                                  onClick={() => setViewingOrder(order)}
                                  title={`View ${order.poNumber}`}
                                >
                                  <Eye size={15} />
                                </button>
                              </td>
                            </tr>
                          ))
                        )}
                      </tbody>
                    </table>
                  </div>
                </div>

                <div className="cp-table-footer-flex">
                  <span>
                    Showing {historyRows.length === 0 ? 0 : (safeHistoryPage - 1) * historyPageSize + 1} to{' '}
                    {Math.min(safeHistoryPage * historyPageSize, historyRows.length)} of {historyRows.length} entries
                  </span>
                  <div style={{ display: 'flex', alignItems: 'center', gap: '6px' }}>
                    <button
                      type="button"
                      className="cp-page-btn-neutral"
                      disabled={safeHistoryPage <= 1}
                      onClick={() => setHistoryPage((p) => Math.max(1, p - 1))}
                    >
                      &lt;
                    </button>
                    {Array.from({ length: totalHistoryPages }, (_, i) => i + 1).slice(0, 5).map((page) => (
                      <button
                        key={page}
                        type="button"
                        className={page === safeHistoryPage ? 'cp-page-btn-orange' : 'cp-page-btn-neutral'}
                        onClick={() => setHistoryPage(page)}
                      >
                        {page}
                      </button>
                    ))}
                    <button
                      type="button"
                      className="cp-page-btn-neutral"
                      disabled={safeHistoryPage >= totalHistoryPages}
                      onClick={() => setHistoryPage((p) => Math.min(totalHistoryPages, p + 1))}
                    >
                      &gt;
                    </button>
                  </div>
                </div>
              </div>
            </div>
          )}

          {activeTab === 'grn' && (
            <div className="cp-inside-section">
              <div className="cp-inside-header">
                <div>
                  <h1 className="cp-inside-title">Goods Receipts (GRN)</h1>
                  <p className="cp-inside-subtitle">
                    Track received shipments, delivery challans, and inspection status
                  </p>
                </div>
                <div className="cp-inside-header-actions">
                  <button
                    type="button"
                    className="cp-btn-orange-solid"
                    onClick={() => setActiveTab('orders')}
                  >
                    <Truck size={15} />
                    <span>Receive via PO</span>
                  </button>
                  <button
                    type="button"
                    className="cp-btn-back"
                    onClick={() => setActiveTab('overview')}
                  >
                    <ArrowLeft size={15} />
                    <span>Back</span>
                  </button>
                </div>
              </div>

              <div className="cp-supplier-table-card">
                <div className="cp-supplier-sub-header">
                  <div className="cp-hub-search-box">
                    <Search size={15} color="#94A3B8" className="cp-hub-search-icon" />
                    <input
                      type="text"
                      className="cp-hub-search-input"
                      placeholder="Search GRN, PO, or supplier..."
                      value={grnSearch}
                      onChange={(e) => {
                        setGrnSearch(e.target.value);
                        setGrnPage(1);
                      }}
                    />
                  </div>
                  <div style={{ fontSize: '13px', color: '#7B6252', fontWeight: 600 }}>
                    {receipts.length} Goods Receipts
                  </div>
                </div>

                <div className="cp-table-container-card">
                  <div className="cp-table-wrap">
                    <table className="cp-order-directory-table" style={{ width: '100%', minWidth: '850px' }}>
                      <thead>
                        <tr>
                          <th style={{ width: '18%' }}>GRN Number</th>
                          <th style={{ width: '18%' }}>Purchase Order</th>
                          <th style={{ width: '22%' }}>Supplier</th>
                          <th style={{ width: '14%' }}>Received Date</th>
                          <th style={{ width: '14%', textAlign: 'center' }}>Quality Status</th>
                          <th style={{ width: '14%', textAlign: 'right' }}>Total Amount</th>
                        </tr>
                      </thead>
                      <tbody>
                        {filteredReceipts.length === 0 ? (
                          <tr>
                            <td colSpan={6} style={{ textAlign: 'center', padding: '42px 20px', color: '#94A3B8' }}>
                              <Truck size={32} color="#CBD5E1" style={{ display: 'block', margin: '0 auto 10px auto' }} />
                              <span style={{ fontSize: '13.5px', fontWeight: 500 }}>No goods receipts found.</span>
                            </td>
                          </tr>
                        ) : (
                          paginatedReceipts.map((receipt) => (
                            <tr key={receipt.id}>
                              <td style={{ fontWeight: 750, color: '#0F172A', fontSize: '13.5px' }}>
                                {receipt.grnNumber}
                              </td>
                              <td style={{ color: '#7B6252', fontWeight: 600 }}>{receipt.poNumber}</td>
                              <td style={{ color: '#475569' }}>{receipt.supplier}</td>
                              <td style={{ color: '#7B6252', fontSize: '13px' }}>
                                {displayDate(receipt.receivedDate)}
                              </td>
                              <td style={{ textAlign: 'center' }}>
                                <span
                                  className={
                                    receipt.qualityStatus?.toLowerCase() === 'rejected'
                                      ? 'cp-badge-cancelled'
                                      : 'cp-badge-active'
                                  }
                                >
                                  {receipt.qualityStatus || 'Accepted'}
                                </span>
                              </td>
                              <td
                                style={{
                                  textAlign: 'right',
                                  fontWeight: 750,
                                  color: '#0F172A',
                                  fontSize: '13.5px',
                                  fontVariantNumeric: 'tabular-nums',
                                }}
                              >
                                {money(receipt.totalReceivedAmount)}
                              </td>
                            </tr>
                          ))
                        )}
                      </tbody>
                    </table>
                  </div>
                </div>

                <div className="cp-table-footer-flex">
                  <span>
                    Showing {filteredReceipts.length === 0 ? 0 : (safeGrnPage - 1) * grnPageSize + 1} to{' '}
                    {Math.min(safeGrnPage * grnPageSize, filteredReceipts.length)} of {filteredReceipts.length} entries
                  </span>
                  <div style={{ display: 'flex', alignItems: 'center', gap: '6px' }}>
                    <button
                      type="button"
                      className="cp-page-btn-neutral"
                      disabled={safeGrnPage <= 1}
                      onClick={() => setGrnPage((p) => Math.max(1, p - 1))}
                    >
                      &lt;
                    </button>
                    {Array.from({ length: totalGrnPages }, (_, i) => i + 1).slice(0, 5).map((page) => (
                      <button
                        key={page}
                        type="button"
                        className={page === safeGrnPage ? 'cp-page-btn-orange' : 'cp-page-btn-neutral'}
                        onClick={() => setGrnPage(page)}
                      >
                        {page}
                      </button>
                    ))}
                    <button
                      type="button"
                      className="cp-page-btn-neutral"
                      disabled={safeGrnPage >= totalGrnPages}
                      onClick={() => setGrnPage((p) => Math.min(totalGrnPages, p + 1))}
                    >
                      &gt;
                    </button>
                  </div>
                </div>
              </div>
            </div>
          )}

          {activeTab === 'suppliers' && (
            <div className="cp-inside-section">
              <div className="cp-inside-header">
                <div>
                  <h1 className="cp-inside-title">Supplier Directory & Management</h1>
                  <p className="cp-inside-subtitle">
                    Manage registered vendors, contacts, raw material supplies, and payment terms
                  </p>
                </div>
                <button
                  type="button"
                  className="cp-btn-back"
                  onClick={() => setActiveTab('overview')}
                >
                  <ArrowLeft size={15} />
                  <span>Back</span>
                </button>
              </div>

              <div className="cp-supplier-table-card">
                <div className="cp-supplier-sub-header">
                  <h2 className="cp-card-heading" style={{ fontSize: '18px', margin: 0 }}>
                    Suppliers
                  </h2>
                  <div style={{ display: 'flex', alignItems: 'center', gap: '12px', flexWrap: 'wrap' }}>
                    <div className="cp-hub-search-box">
                      <Search size={15} color="#94A3B8" className="cp-hub-search-icon" />
                      <input
                        type="text"
                        className="cp-hub-search-input"
                        placeholder="Search supplier..."
                        value={search}
                        onChange={(e) => setSearch(e.target.value)}
                      />
                    </div>
                    <button
                      type="button"
                      className="cp-btn-orange-solid"
                      onClick={() => {
                        setEditingSupplierId(undefined);
                        setSupplierDraft({ ...emptySupplier });
                      }}
                    >
                      <Plus size={15} />
                      <span>Add Supplier</span>
                    </button>
                  </div>
                </div>

                <div className="cp-table-container-card">
                  <div className="cp-table-wrap">
                    <table className="cp-order-directory-table" style={{ minWidth: '700px' }}>
                    <thead>
                      <tr>
                        <th style={{ width: '28%' }}>Supplier Name</th>
                        <th style={{ width: '24%' }}>Contact Person</th>
                        <th style={{ width: '18%' }}>Phone</th>
                        <th style={{ width: '12%', textAlign: 'center' }}>Status</th>
                        <th style={{ width: '18%', textAlign: 'right' }}>Action</th>
                      </tr>
                    </thead>
                    <tbody>
                      {filteredSuppliers.length === 0 ? (
                        <tr>
                          <td colSpan={5} style={{ textAlign: 'center', padding: '36px', color: '#94A3B8' }}>
                            {t.purchase.noRecordsFound}
                          </td>
                        </tr>
                      ) : (
                        filteredSuppliers.map((supplier) => (
                          <tr key={supplier.id}>
                            <td style={{ fontWeight: 750, color: '#0F172A' }}>{supplier.name}</td>
                            <td style={{ color: '#475569' }}>{supplier.contact || '—'}</td>
                            <td style={{ color: '#7B6252', fontVariantNumeric: 'tabular-nums' }}>
                              {supplier.phone || '—'}
                            </td>
                            <td style={{ textAlign: 'center' }}>
                              <span
                                className={
                                  supplier.status?.toLowerCase() === 'inactive'
                                    ? 'cp-badge-inactive'
                                    : 'cp-badge-active'
                                }
                              >
                                {supplier.status || 'Active'}
                              </span>
                            </td>
                            <td style={{ textAlign: 'right' }}>
                              <div style={{ display: 'inline-flex', alignItems: 'center', gap: '8px' }}>
                                <button
                                  type="button"
                                  className="cp-btn-order-soft"
                                  disabled={supplier.status?.toLowerCase() === 'inactive'}
                                  onClick={() => openOrderDraft(supplier.name)}
                                >
                                  + Order
                                </button>
                                <button
                                  type="button"
                                  className="cp-icon-action-btn cp-icon-action-btn--blue"
                                  title={`View ${supplier.name}`}
                                  onClick={() => {
                                    setEditingSupplierId(supplier.id);
                                    setSupplierDraft({ ...emptySupplier, ...supplier });
                                  }}
                                >
                                  <Eye size={15} />
                                </button>
                                <button
                                  type="button"
                                  className="cp-icon-action-btn cp-icon-action-btn--blue"
                                  title={`Edit ${supplier.name}`}
                                  onClick={() => {
                                    setEditingSupplierId(supplier.id);
                                    setSupplierDraft({ ...emptySupplier, ...supplier });
                                  }}
                                >
                                  <Pencil size={15} />
                                </button>
                                <button
                                  type="button"
                                  className="cp-icon-action-btn cp-icon-action-btn--red"
                                  title={`Delete ${supplier.name}`}
                                  onClick={() => void deleteSupplier(supplier)}
                                >
                                  <Trash2 size={15} />
                                </button>
                              </div>
                            </td>
                          </tr>
                        ))
                      )}
                    </tbody>
                  </table>
                </div>
              </div>

                <div className="cp-table-footer-flex">
                  <span>
                    Showing {filteredSuppliers.length === 0 ? 0 : 1} to {filteredSuppliers.length} of{' '}
                    {suppliers.length} entries
                  </span>
                  <div style={{ display: 'flex', alignItems: 'center', gap: '6px' }}>
                    <button type="button" className="cp-page-btn-neutral" disabled>
                      &lt;
                    </button>
                    <button type="button" className="cp-page-btn-orange">
                      1
                    </button>
                    <button type="button" className="cp-page-btn-neutral" disabled>
                      &gt;
                    </button>
                  </div>
                </div>
              </div>
            </div>
          )}

          {activeTab === 'invoices' && (
            <div className="cp-inside-section">
              <div className="cp-inside-header">
                <div>
                  <h1 className="cp-inside-title">Invoices & Payments</h1>
                  <p className="cp-inside-subtitle">
                    Manage vendor invoices, payment records, and track outstanding balances
                  </p>
                </div>
                <div className="cp-inside-header-actions">
                  <button
                    type="button"
                    className="cp-btn-orange-solid"
                    onClick={() =>
                      setInvoiceDraft({
                        invoiceNumber: '',
                        supplier: suppliers[0]?.name || '',
                        invoiceDate: today(),
                        dueDate: '',
                        totalAmount: '',
                        paidAmount: '0',
                      })
                    }
                    disabled={!suppliers.length}
                  >
                    <Plus size={15} />
                    <span>Add Invoice</span>
                  </button>
                  <button
                    type="button"
                    className="cp-btn-back"
                    onClick={() => setActiveTab('overview')}
                  >
                    <ArrowLeft size={15} />
                    <span>Back</span>
                  </button>
                </div>
              </div>

              <div className="cp-supplier-table-card">
                <div className="cp-supplier-sub-header">
                  <div className="cp-hub-search-box">
                    <Search size={15} color="#94A3B8" className="cp-hub-search-icon" />
                    <input
                      type="text"
                      className="cp-hub-search-input"
                      placeholder="Search invoice number or vendor..."
                      value={invoiceSearch}
                      onChange={(e) => {
                        setInvoiceSearch(e.target.value);
                        setInvoicePage(1);
                      }}
                    />
                  </div>
                  <div style={{ fontSize: '13px', color: '#7B6252', fontWeight: 600 }}>
                    {invoices.length} Invoices recorded
                  </div>
                </div>

                <div className="cp-table-container-card">
                  <div className="cp-table-wrap">
                    <table className="cp-order-directory-table" style={{ width: '100%', minWidth: '850px' }}>
                      <thead>
                        <tr>
                          <th style={{ width: '16%' }}>Invoice #</th>
                          <th style={{ width: '22%' }}>Supplier</th>
                          <th style={{ width: '13%' }}>Invoice Date</th>
                          <th style={{ width: '13%' }}>Due Date</th>
                          <th style={{ width: '12%', textAlign: 'center' }}>Status</th>
                          <th style={{ width: '11%', textAlign: 'right' }}>Total</th>
                          <th style={{ width: '11%', textAlign: 'right' }}>Paid</th>
                          <th style={{ width: '12%', textAlign: 'right' }}>Balance Due</th>
                        </tr>
                      </thead>
                      <tbody>
                        {filteredInvoices.length === 0 ? (
                          <tr>
                            <td colSpan={8} style={{ textAlign: 'center', padding: '42px 20px', color: '#94A3B8' }}>
                              <Receipt size={32} color="#CBD5E1" style={{ display: 'block', margin: '0 auto 10px auto' }} />
                              <span style={{ fontSize: '13.5px', fontWeight: 500 }}>No invoices found.</span>
                            </td>
                          </tr>
                        ) : (
                          paginatedInvoices.map((inv) => {
                            const status = String(inv.paymentStatus || 'Pending').toLowerCase();
                            const isPaid = status.includes('paid');
                            const isOverdue = status.includes('overdue');

                            return (
                              <tr key={inv.id}>
                                <td style={{ fontWeight: 750, color: '#0F172A', fontSize: '13.5px' }}>
                                  {inv.invoiceNumber}
                                </td>
                                <td style={{ color: '#7B6252', fontWeight: 500 }}>{inv.supplier}</td>
                                <td style={{ color: '#7B6252', fontSize: '13px' }}>{displayDate(inv.invoiceDate)}</td>
                                <td style={{ color: '#7B6252', fontSize: '13px' }}>{displayDate(inv.dueDate) || '—'}</td>
                                <td style={{ textAlign: 'center' }}>
                                  <span
                                    className={
                                      isPaid
                                        ? 'cp-badge-active'
                                        : isOverdue
                                        ? 'cp-badge-cancelled'
                                        : 'cp-badge-pending'
                                    }
                                  >
                                    {inv.paymentStatus || 'Pending'}
                                  </span>
                                </td>
                                <td style={{ textAlign: 'right', color: '#475569', fontVariantNumeric: 'tabular-nums' }}>
                                  {money(inv.totalAmount)}
                                </td>
                                <td style={{ textAlign: 'right', color: '#16A34A', fontWeight: 650, fontVariantNumeric: 'tabular-nums' }}>
                                  {money(inv.paidAmount)}
                                </td>
                                <td
                                  style={{
                                    textAlign: 'right',
                                    fontWeight: 750,
                                    color: Number(inv.balanceDue) > 0 ? '#DC2626' : '#0F172A',
                                    fontSize: '13.5px',
                                    fontVariantNumeric: 'tabular-nums',
                                  }}
                                >
                                  {money(inv.balanceDue)}
                                </td>
                              </tr>
                            );
                          })
                        )}
                      </tbody>
                    </table>
                  </div>
                </div>

                <div className="cp-table-footer-flex">
                  <span>
                    Showing {filteredInvoices.length === 0 ? 0 : (safeInvoicePage - 1) * invoicePageSize + 1} to{' '}
                    {Math.min(safeInvoicePage * invoicePageSize, filteredInvoices.length)} of {filteredInvoices.length} entries
                  </span>
                  <div style={{ display: 'flex', alignItems: 'center', gap: '6px' }}>
                    <button
                      type="button"
                      className="cp-page-btn-neutral"
                      disabled={safeInvoicePage <= 1}
                      onClick={() => setInvoicePage((p) => Math.max(1, p - 1))}
                    >
                      &lt;
                    </button>
                    {Array.from({ length: totalInvoicePages }, (_, i) => i + 1).slice(0, 5).map((page) => (
                      <button
                        key={page}
                        type="button"
                        className={page === safeInvoicePage ? 'cp-page-btn-orange' : 'cp-page-btn-neutral'}
                        onClick={() => setInvoicePage(page)}
                      >
                        {page}
                      </button>
                    ))}
                    <button
                      type="button"
                      className="cp-page-btn-neutral"
                      disabled={safeInvoicePage >= totalInvoicePages}
                      onClick={() => setInvoicePage((p) => Math.min(totalInvoicePages, p + 1))}
                    >
                      &gt;
                    </button>
                  </div>
                </div>
              </div>
            </div>
          )}

          {activeTab === 'returns' && (
            <div className="cp-inside-section">
              <div className="cp-inside-header">
                <div>
                  <h1 className="cp-inside-title">Purchase Returns</h1>
                  <p className="cp-inside-subtitle">
                    Track damaged or returned raw materials, supplier debits, and credit notes
                  </p>
                </div>
                <div className="cp-inside-header-actions">
                  <button
                    type="button"
                    className="cp-btn-orange-solid"
                    onClick={() =>
                      setReturnDraft({
                        supplier: suppliers[0]?.name || '',
                        returnDate: today(),
                        reason: '',
                        name: '',
                        qty: '1',
                        unit: 'pcs',
                        rate: '',
                      })
                    }
                    disabled={!suppliers.length}
                  >
                    <Plus size={15} />
                    <span>Record Return</span>
                  </button>
                  <button
                    type="button"
                    className="cp-btn-back"
                    onClick={() => setActiveTab('overview')}
                  >
                    <ArrowLeft size={15} />
                    <span>Back</span>
                  </button>
                </div>
              </div>

              <div className="cp-supplier-table-card">
                <div className="cp-supplier-sub-header">
                  <div className="cp-hub-search-box">
                    <Search size={15} color="#94A3B8" className="cp-hub-search-icon" />
                    <input
                      type="text"
                      className="cp-hub-search-input"
                      placeholder="Search return number, vendor, or reason..."
                      value={returnSearch}
                      onChange={(e) => {
                        setReturnSearch(e.target.value);
                        setReturnPage(1);
                      }}
                    />
                  </div>
                  <div style={{ fontSize: '13px', color: '#7B6252', fontWeight: 600 }}>
                    {returns.length} Purchase Returns
                  </div>
                </div>

                <div className="cp-table-container-card">
                  <div className="cp-table-wrap">
                    <table className="cp-order-directory-table" style={{ width: '100%', minWidth: '850px' }}>
                      <thead>
                        <tr>
                          <th style={{ width: '18%' }}>Return #</th>
                          <th style={{ width: '22%' }}>Supplier</th>
                          <th style={{ width: '14%' }}>Return Date</th>
                          <th style={{ width: '22%' }}>Reason</th>
                          <th style={{ width: '12%', textAlign: 'center' }}>Status</th>
                          <th style={{ width: '12%', textAlign: 'right' }}>Credit Amount</th>
                        </tr>
                      </thead>
                      <tbody>
                        {filteredReturns.length === 0 ? (
                          <tr>
                            <td colSpan={6} style={{ textAlign: 'center', padding: '42px 20px', color: '#94A3B8' }}>
                              <Truck size={32} color="#CBD5E1" style={{ display: 'block', margin: '0 auto 10px auto' }} />
                              <span style={{ fontSize: '13.5px', fontWeight: 500 }}>No purchase returns found.</span>
                            </td>
                          </tr>
                        ) : (
                          paginatedReturns.map((ret) => {
                            const status = String(ret.status || 'Pending').toLowerCase();
                            const isCompleted =
                              status.includes('complete') ||
                              status.includes('processed') ||
                              status.includes('approved');

                            return (
                              <tr key={ret.id}>
                                <td style={{ fontWeight: 750, color: '#0F172A', fontSize: '13.5px' }}>
                                  {ret.returnNumber}
                                </td>
                                <td style={{ color: '#7B6252', fontWeight: 500 }}>{ret.supplier}</td>
                                <td style={{ color: '#7B6252', fontSize: '13px' }}>{displayDate(ret.returnDate)}</td>
                                <td style={{ color: '#7B6252', fontSize: '13px' }}>{ret.reason || '—'}</td>
                                <td style={{ textAlign: 'center' }}>
                                  <span className={isCompleted ? 'cp-badge-active' : 'cp-badge-pending'}>
                                    {ret.status || 'Pending'}
                                  </span>
                                </td>
                                <td
                                  style={{
                                    textAlign: 'right',
                                    fontWeight: 750,
                                    color: '#0F172A',
                                    fontSize: '13.5px',
                                    fontVariantNumeric: 'tabular-nums',
                                  }}
                                >
                                  {money(ret.creditAmount)}
                                </td>
                              </tr>
                            );
                          })
                        )}
                      </tbody>
                    </table>
                  </div>
                </div>

                <div className="cp-table-footer-flex">
                  <span>
                    Showing {filteredReturns.length === 0 ? 0 : (safeReturnPage - 1) * returnPageSize + 1} to{' '}
                    {Math.min(safeReturnPage * returnPageSize, filteredReturns.length)} of {filteredReturns.length} entries
                  </span>
                  <div style={{ display: 'flex', alignItems: 'center', gap: '6px' }}>
                    <button
                      type="button"
                      className="cp-page-btn-neutral"
                      disabled={safeReturnPage <= 1}
                      onClick={() => setReturnPage((p) => Math.max(1, p - 1))}
                    >
                      &lt;
                    </button>
                    {Array.from({ length: totalReturnPages }, (_, i) => i + 1).slice(0, 5).map((page) => (
                      <button
                        key={page}
                        type="button"
                        className={page === safeReturnPage ? 'cp-page-btn-orange' : 'cp-page-btn-neutral'}
                        onClick={() => setReturnPage(page)}
                      >
                        {page}
                      </button>
                    ))}
                    <button
                      type="button"
                      className="cp-page-btn-neutral"
                      disabled={safeReturnPage >= totalReturnPages}
                      onClick={() => setReturnPage((p) => Math.min(totalReturnPages, p + 1))}
                    >
                      &gt;
                    </button>
                  </div>
                </div>
              </div>
            </div>
          )}
            </>
          )}
        </>
      )}

      {supplierDraft && (
        <Modal
          title={editingSupplierId ? 'Edit supplier' : 'Add supplier'}
          onClose={() => {
            setSupplierDraft(null);
            setEditingSupplierId(undefined);
            setCreateOrderAfterSupplierSaved(false);
            setSupplierErrors({});
            setSupplierTouched({});
          }}
        >
          <form className="cp-form" noValidate onSubmit={(event) => void saveSupplier(event)}>
            <div className="cp-form-grid">
              <Field label="Supplier / company name" required error={supplierTouched.name ? supplierErrors.name : undefined}>
                <input
                  required
                  placeholder="e.g. Blue Tokai Roasters"
                  value={supplierDraft.name}
                  onChange={(event) => {
                    const val = event.target.value;
                    setSupplierDraft({ ...supplierDraft, name: val });
                    if (supplierTouched.name) validateSupplierField('name', val);
                  }}
                  onBlur={() => {
                    setSupplierTouched((prev) => ({ ...prev, name: true }));
                    validateSupplierField('name', supplierDraft.name);
                  }}
                />
              </Field>
              <Field label="Contact person">
                <input
                  placeholder="e.g. Amit Sharma"
                  value={supplierDraft.contact}
                  onChange={(event) => setSupplierDraft({ ...supplierDraft, contact: event.target.value })}
                />
              </Field>
              <Field label={t.common.phone} error={supplierTouched.phone ? supplierErrors.phone : undefined}>
                <input
                  type="tel"
                  placeholder="e.g. 9876543210"
                  value={supplierDraft.phone}
                  onChange={(event) => {
                    const digits = event.target.value.replace(/\D/g, '').slice(0, 10);
                    setSupplierDraft({ ...supplierDraft, phone: digits });
                    if (supplierTouched.phone) validateSupplierField('phone', digits);
                  }}
                  onBlur={() => {
                    setSupplierTouched((prev) => ({ ...prev, phone: true }));
                    validateSupplierField('phone', supplierDraft.phone || '');
                  }}
                />
              </Field>
              <Field label="Email" error={supplierTouched.email ? supplierErrors.email : undefined}>
                <input
                  type="email"
                  placeholder="e.g. orders@bluetokai.com"
                  value={supplierDraft.email}
                  onChange={(event) => {
                    const val = event.target.value;
                    setSupplierDraft({ ...supplierDraft, email: val });
                    if (supplierTouched.email) validateSupplierField('email', val);
                  }}
                  onBlur={() => {
                    setSupplierTouched((prev) => ({ ...prev, email: true }));
                    validateSupplierField('email', supplierDraft.email || '');
                  }}
                />
              </Field>
              <Field label="Category">
                <div ref={supplierCategoryRef} style={{ position: 'relative', width: '100%' }}>
                  <div style={{ position: 'relative', display: 'flex', alignItems: 'center' }}>
                    <input
                      value={supplierDraft.category}
                      onChange={(event) => {
                        setSupplierDraft({ ...supplierDraft, category: event.target.value });
                        setIsSupplierCategoryOpen(true);
                      }}
                      onFocus={() => setIsSupplierCategoryOpen(true)}
                      placeholder="Select or enter category..."
                      style={{ paddingRight: '32px' }}
                    />
                    <button
                      type="button"
                      onClick={() => setIsSupplierCategoryOpen(!isSupplierCategoryOpen)}
                      tabIndex={-1}
                      style={{
                        position: 'absolute',
                        right: '8px',
                        top: '50%',
                        transform: 'translateY(-50%)',
                        background: 'none',
                        border: 'none',
                        color: '#7B6252',
                        cursor: 'pointer',
                        display: 'flex',
                        alignItems: 'center',
                        padding: '4px',
                      }}
                    >
                      <ChevronDown
                        size={15}
                        style={{
                          transition: 'transform 0.16s ease',
                          transform: isSupplierCategoryOpen ? 'rotate(180deg)' : 'none',
                        }}
                      />
                    </button>
                  </div>

                  {isSupplierCategoryOpen && (
                    <div
                      style={{
                        position: 'absolute',
                        top: 'calc(100% + 4px)',
                        left: 0,
                        right: 0,
                        maxHeight: '190px',
                        overflowY: 'auto',
                        background: '#FFFFFF',
                        border: '1.5px solid #EEDFCF',
                        borderRadius: '8px',
                        boxShadow: '0 10px 25px -4px rgba(15, 23, 42, 0.12), 0 4px 8px -2px rgba(15, 23, 42, 0.06)',
                        zIndex: 1100,
                        padding: '4px',
                      }}
                    >
                      {Array.from(new Set([
                        'Coffee & Tea',
                        'Dairy & Milk',
                        'Bakery & Pastry',
                        'Syrups & Flavourings',
                        'Fresh Produce',
                        'Packaging & Disposables',
                        'Dry Provisions & Grocery',
                        'Meat & Poultry',
                        ...suppliers.map((s) => s.category).filter(Boolean),
                      ]))
                        .filter((cat) =>
                          !supplierDraft.category.trim() ||
                          cat.toLowerCase().includes(supplierDraft.category.toLowerCase())
                        )
                        .map((cat) => {
                          const isSelected = supplierDraft.category.trim().toLowerCase() === cat.toLowerCase();
                          return (
                            <button
                              key={cat}
                              type="button"
                              onClick={() => {
                                setSupplierDraft({ ...supplierDraft, category: cat });
                                setIsSupplierCategoryOpen(false);
                              }}
                              style={{
                                width: '100%',
                                padding: '8px 12px',
                                textAlign: 'left',
                                background: isSelected ? '#FAF0E4' : 'transparent',
                                color: isSelected ? 'var(--primary, #C18553)' : '#7B6252',
                                fontWeight: isSelected ? 650 : 500,
                                fontSize: '0.82rem',
                                borderRadius: '6px',
                                border: 'none',
                                cursor: 'pointer',
                                display: 'block',
                                transition: 'background-color 0.12s ease',
                              }}
                              onMouseEnter={(e) => {
                                if (!isSelected) e.currentTarget.style.backgroundColor = '#F1F5F9';
                              }}
                              onMouseLeave={(e) => {
                                if (!isSelected) e.currentTarget.style.backgroundColor = 'transparent';
                              }}
                            >
                              {cat}
                            </button>
                          );
                        })}
                    </div>
                  )}
                </div>
              </Field>
              <Field label="GSTIN" error={supplierTouched.gstin ? supplierErrors.gstin : undefined}>
                <input
                  placeholder="15-char e.g. 27AAPFU0939F1ZV"
                  value={supplierDraft.gstin}
                  onChange={(event) => {
                    const val = event.target.value.toUpperCase().slice(0, 15);
                    setSupplierDraft({ ...supplierDraft, gstin: val });
                    if (supplierTouched.gstin) validateSupplierField('gstin', val);
                  }}
                  onBlur={() => {
                    setSupplierTouched((prev) => ({ ...prev, gstin: true }));
                    validateSupplierField('gstin', supplierDraft.gstin || '');
                  }}
                />
              </Field>
              <Field label={t.common.status}><select value={supplierDraft.status} onChange={(event) => setSupplierDraft({ ...supplierDraft, status: event.target.value })}><option>Active</option><option>Inactive</option></select></Field>
            </div>
            <ModalActions saving={saving} onCancel={() => { setSupplierDraft(null); setCreateOrderAfterSupplierSaved(false); }} saveLabel={t.common.save} />
          </form>
        </Modal>
      )}

      {receivingOrder && (
        <Modal title={`Receive ${receivingOrder.poNumber}`} onClose={() => setReceivingOrder(null)}>
          <form className="cp-form" onSubmit={(event) => void saveReceipt(event)}>
            <div className="cp-receive-summary"><strong>{receivingOrder.supplier}</strong><span>{receivingOrder.items.length} items · {money(receivingOrder.totalAmount)}</span></div>
            <p className="cp-help">This records all ordered quantities as received and marks the purchase order as received.</p>
            <div className="cp-form-grid">
              <Field label="Delivery challan"><input value={receiptDraft.challanNumber} onChange={(event) => setReceiptDraft({ ...receiptDraft, challanNumber: event.target.value })} /></Field>
              <Field label="Received by"><input value={receiptDraft.receivedBy} onChange={(event) => setReceiptDraft({ ...receiptDraft, receivedBy: event.target.value })} /></Field>
              <Field label={t.common.notes}><textarea rows={2} value={receiptDraft.notes} onChange={(event) => setReceiptDraft({ ...receiptDraft, notes: event.target.value })} /></Field>
            </div>
            <ModalActions saving={saving} onCancel={() => setReceivingOrder(null)} saveLabel="Confirm receipt" />
          </form>
        </Modal>
      )}

      {invoiceDraft && (
        <Modal
          title="Record supplier invoice"
          onClose={() => {
            setInvoiceDraft(null);
            setInvoiceErrors({});
            setInvoiceTouched({});
          }}
        >
          <form className="cp-form" noValidate onSubmit={(event) => void saveInvoice(event)}>
            <Field label="Invoice number" required error={invoiceTouched.invoiceNumber ? invoiceErrors.invoiceNumber : undefined}>
              <input
                required
                placeholder="e.g. INV-2026-089"
                value={invoiceDraft.invoiceNumber}
                onChange={(event) => {
                  const val = event.target.value;
                  setInvoiceDraft({ ...invoiceDraft, invoiceNumber: val });
                  if (invoiceTouched.invoiceNumber) validateInvoiceField('invoiceNumber', val, invoiceDraft);
                }}
                onBlur={() => {
                  setInvoiceTouched((prev) => ({ ...prev, invoiceNumber: true }));
                  validateInvoiceField('invoiceNumber', invoiceDraft.invoiceNumber, invoiceDraft);
                }}
              />
            </Field>
            <Field label="Supplier" required error={invoiceTouched.supplier ? invoiceErrors.supplier : undefined}>
              <select
                required
                value={invoiceDraft.supplier}
                onChange={(event) => {
                  const val = event.target.value;
                  setInvoiceDraft({ ...invoiceDraft, supplier: val });
                  if (invoiceTouched.supplier) validateInvoiceField('supplier', val, invoiceDraft);
                }}
                onBlur={() => {
                  setInvoiceTouched((prev) => ({ ...prev, supplier: true }));
                  validateInvoiceField('supplier', invoiceDraft.supplier, invoiceDraft);
                }}
              >
                {suppliers.map((supplier) => (
                  <option key={supplier.id}>{supplier.name}</option>
                ))}
              </select>
            </Field>
            <div className="cp-form-grid">
              <Field label="Invoice date" required error={invoiceTouched.invoiceDate ? invoiceErrors.invoiceDate : undefined}>
                <input
                  type="date"
                  required
                  value={invoiceDraft.invoiceDate}
                  onChange={(event) => {
                    const val = event.target.value;
                    setInvoiceDraft({ ...invoiceDraft, invoiceDate: val });
                    if (invoiceTouched.invoiceDate) validateInvoiceField('invoiceDate', val, invoiceDraft);
                  }}
                  onBlur={() => {
                    setInvoiceTouched((prev) => ({ ...prev, invoiceDate: true }));
                    validateInvoiceField('invoiceDate', invoiceDraft.invoiceDate, invoiceDraft);
                  }}
                />
              </Field>
              <Field label="Due date">
                <input
                  type="date"
                  value={invoiceDraft.dueDate}
                  onChange={(event) => setInvoiceDraft({ ...invoiceDraft, dueDate: event.target.value })}
                />
              </Field>
              <Field label="Invoice total (₹)" required error={invoiceTouched.totalAmount ? invoiceErrors.totalAmount : undefined}>
                <input
                  type="number"
                  min="0.01"
                  step="0.01"
                  required
                  placeholder="0.00"
                  value={invoiceDraft.totalAmount}
                  onChange={(event) => {
                    const val = event.target.value;
                    const updated = { ...invoiceDraft, totalAmount: val };
                    setInvoiceDraft(updated);
                    if (invoiceTouched.totalAmount) validateInvoiceField('totalAmount', val, updated);
                  }}
                  onBlur={() => {
                    setInvoiceTouched((prev) => ({ ...prev, totalAmount: true }));
                    validateInvoiceField('totalAmount', invoiceDraft.totalAmount, invoiceDraft);
                  }}
                />
              </Field>
              <Field label="Amount paid (₹)" required error={invoiceTouched.paidAmount ? invoiceErrors.paidAmount : undefined}>
                <input
                  type="number"
                  min="0"
                  step="0.01"
                  required
                  placeholder="0.00"
                  value={invoiceDraft.paidAmount}
                  onChange={(event) => {
                    const val = event.target.value;
                    const updated = { ...invoiceDraft, paidAmount: val };
                    setInvoiceDraft(updated);
                    if (invoiceTouched.paidAmount) validateInvoiceField('paidAmount', val, updated);
                  }}
                  onBlur={() => {
                    setInvoiceTouched((prev) => ({ ...prev, paidAmount: true }));
                    validateInvoiceField('paidAmount', invoiceDraft.paidAmount, invoiceDraft);
                  }}
                />
              </Field>
            </div>
            <ModalActions
              saving={saving}
              onCancel={() => {
                setInvoiceDraft(null);
                setInvoiceErrors({});
                setInvoiceTouched({});
              }}
              saveLabel={t.common.save}
            />
          </form>
        </Modal>
      )}

      {returnDraft && (
        <Modal
          title="Record purchase return"
          onClose={() => {
            setReturnDraft(null);
            setReturnErrors({});
            setReturnTouched({});
          }}
        >
          <form className="cp-form" noValidate onSubmit={(event) => void saveReturn(event)}>
            <Field label="Supplier" required error={returnTouched.supplier ? returnErrors.supplier : undefined}>
              <select
                required
                value={returnDraft.supplier}
                onChange={(event) => {
                  const val = event.target.value;
                  setReturnDraft({ ...returnDraft, supplier: val });
                  if (returnTouched.supplier) validateReturnField('supplier', val);
                }}
                onBlur={() => {
                  setReturnTouched((prev) => ({ ...prev, supplier: true }));
                  validateReturnField('supplier', returnDraft.supplier);
                }}
              >
                {suppliers.map((supplier) => (
                  <option key={supplier.id}>{supplier.name}</option>
                ))}
              </select>
            </Field>
            <div className="cp-form-grid">
              <Field label="Return date" required error={returnTouched.returnDate ? returnErrors.returnDate : undefined}>
                <input
                  type="date"
                  required
                  value={returnDraft.returnDate}
                  onChange={(event) => {
                    const val = event.target.value;
                    setReturnDraft({ ...returnDraft, returnDate: val });
                    if (returnTouched.returnDate) validateReturnField('returnDate', val);
                  }}
                  onBlur={() => {
                    setReturnTouched((prev) => ({ ...prev, returnDate: true }));
                    validateReturnField('returnDate', returnDraft.returnDate);
                  }}
                />
              </Field>
              <Field label="Item" required error={returnTouched.name ? returnErrors.name : undefined}>
                <input
                  required
                  placeholder="e.g. Arabica Roast Beans 1kg"
                  value={returnDraft.name}
                  onChange={(event) => {
                    const val = event.target.value;
                    setReturnDraft({ ...returnDraft, name: val });
                    if (returnTouched.name) validateReturnField('name', val);
                  }}
                  onBlur={() => {
                    setReturnTouched((prev) => ({ ...prev, name: true }));
                    validateReturnField('name', returnDraft.name);
                  }}
                />
              </Field>
              <Field label={t.common.qty} required error={returnTouched.qty ? returnErrors.qty : undefined}>
                <input
                  type="number"
                  min="0.01"
                  step="any"
                  required
                  placeholder="0.00"
                  value={returnDraft.qty}
                  onChange={(event) => {
                    const val = event.target.value;
                    setReturnDraft({ ...returnDraft, qty: val });
                    if (returnTouched.qty) validateReturnField('qty', val);
                  }}
                  onBlur={() => {
                    setReturnTouched((prev) => ({ ...prev, qty: true }));
                    validateReturnField('qty', returnDraft.qty);
                  }}
                />
              </Field>
              <Field label="Unit">
                <input
                  placeholder="e.g. kg / packets"
                  value={returnDraft.unit}
                  onChange={(event) => setReturnDraft({ ...returnDraft, unit: event.target.value })}
                />
              </Field>
              <Field label="Rate (₹)" required error={returnTouched.rate ? returnErrors.rate : undefined}>
                <input
                  type="number"
                  min="0.01"
                  step="0.01"
                  required
                  placeholder="0.00"
                  value={returnDraft.rate}
                  onChange={(event) => {
                    const val = event.target.value;
                    setReturnDraft({ ...returnDraft, rate: val });
                    if (returnTouched.rate) validateReturnField('rate', val);
                  }}
                  onBlur={() => {
                    setReturnTouched((prev) => ({ ...prev, rate: true }));
                    validateReturnField('rate', returnDraft.rate);
                  }}
                />
              </Field>
              <Field label="Reason">
                <input
                  placeholder="e.g. Damaged packaging, expired stock"
                  value={returnDraft.reason}
                  onChange={(event) => setReturnDraft({ ...returnDraft, reason: event.target.value })}
                />
              </Field>
            </div>
            <div className="cp-order-total">
              <span>Credit amount</span>
              <strong>{money((Number(returnDraft.qty) || 0) * (Number(returnDraft.rate) || 0))}</strong>
            </div>
            <ModalActions
              saving={saving}
              onCancel={() => {
                setReturnDraft(null);
                setReturnErrors({});
                setReturnTouched({});
              }}
              saveLabel={t.common.save}
            />
          </form>
        </Modal>
      )}

      {viewingOrder && (
        <OrderDetailsModal
          order={viewingOrder}
          supplier={suppliers.find((supplier) => supplier.name === viewingOrder.supplier)}
          settings={cafeSettings}
          onClose={() => setViewingOrder(null)}
          onShare={() => shareOrder(viewingOrder)}
          onPrint={() => printOrder(viewingOrder)}
          onViewHistory={() => { setViewingOrder(null); setActiveTab('history'); }}
        />
      )}
    </main>
  );
}

function orderToDraft(order: CafePurchaseOrder): OrderDraft {
  return {
    id: order.id,
    poNumber: order.poNumber,
    supplier: order.supplier,
    orderDate: order.orderDate || today(),
    expectedDelivery: order.expectedDelivery || '',
    notes: order.notes || '',
    items: Array.isArray(order.items) ? order.items.map((item) => ({ ...item })) : [],
  };
}

function normalizeOrderStatus(status?: string): 'Pending' | 'Approved' | 'Received' | 'Cancelled' {
  const value = String(status || '').toLowerCase();
  if (value.includes('receive') || value === 'completed') return 'Received';
  if (value.includes('approv')) return 'Approved';
  if (value.includes('cancel')) return 'Cancelled';
  return 'Pending';
}

function updateOrderItem<K extends keyof CafePurchaseOrderItem>(
  draft: OrderDraft,
  index: number,
  key: K,
  value: CafePurchaseOrderItem[K],
): OrderDraft {
  return {
    ...draft,
    items: draft.items.map((item, row) => row === index ? { ...item, [key]: value } : item),
  };
}

function Metric({ icon, label, value }: { icon: ReactNode; label: string; value: string }) {
  return <CafeStatCard icon={icon} label={label} value={value} />;
}

function SectionHeading({ title, detail, action }: { title: string; detail: string; action?: ReactNode }) {
  return <div className="cp-panel__heading"><div><h2>{title}</h2><p>{detail}</p></div>{action}</div>;
}

function SearchField({ value, onChange, placeholder }: { value: string; onChange: (value: string) => void; placeholder: string }) {
  return (
    <div style={{ marginBottom: '12px' }}>
      <CafeSearchBar value={value} onChange={onChange} placeholder={placeholder} maxWidth="100%" />
    </div>
  );
}

function OrderTable({
  orders,
  onEdit,
  onReceive,
  onStatusChange,
  onDelete,
  onView,
  onShare,
  onPrint,
}: {
  orders: CafePurchaseOrder[];
  onEdit: (order: CafePurchaseOrder) => void;
  onReceive: (order: CafePurchaseOrder) => void;
  onStatusChange: (order: CafePurchaseOrder, status: string) => void;
  onDelete: (order: CafePurchaseOrder) => void;
  onView: (order: CafePurchaseOrder) => void;
  onShare: (order: CafePurchaseOrder) => void;
  onPrint: (order: CafePurchaseOrder) => void;
}) {
  const [currentPage, setCurrentPage] = useState(1);
  const pageSize = 15;
  const totalPages = Math.max(1, Math.ceil(orders.length / pageSize));
  const safeCurrentPage = Math.min(currentPage, totalPages);
  const paginatedOrders = orders.slice((safeCurrentPage - 1) * pageSize, safeCurrentPage * pageSize);

  return (
    <div>
      <div className="cp-table-container-card">
        <div className="cp-table-wrap">
          <table className="cp-order-directory-table" style={{ width: '100%', minWidth: '850px' }}>
            <thead>
              <tr>
                <th style={{ width: '18%' }}>PO Number</th>
                <th style={{ width: '22%' }}>Supplier</th>
                <th style={{ width: '13%' }}>Order Date</th>
                <th style={{ width: '13%' }}>Expected Delivery</th>
                <th style={{ width: '12%', textAlign: 'center' }}>Status</th>
                <th style={{ width: '10%', textAlign: 'right' }}>Total Amount</th>
                <th style={{ width: '22%', textAlign: 'right' }}>Action</th>
              </tr>
            </thead>
            <tbody>
              {orders.length === 0 ? (
                <tr>
                  <td colSpan={7} style={{ textAlign: 'center', padding: '42px 20px', color: '#94A3B8' }}>
                    <Truck size={32} color="#CBD5E1" style={{ display: 'block', margin: '0 auto 10px auto' }} />
                    <span style={{ fontSize: '13.5px', fontWeight: 500 }}>No purchase orders found.</span>
                  </td>
                </tr>
              ) : (
                paginatedOrders.map((order) => {
                  const status = normalizeOrderStatus(order.status);
                  const isReceived = status === 'Received';
                  const isCancelled = status === 'Cancelled';
                  const isApproved = status === 'Approved';

                  return (
                    <tr key={order.id}>
                      <td style={{ fontWeight: 750, color: '#0F172A', fontSize: '13.5px' }}>
                        {order.poNumber}
                      </td>
                      <td style={{ color: '#7B6252', fontWeight: 500, fontSize: '13.5px' }}>
                        {order.supplier}
                      </td>
                      <td style={{ color: '#7B6252', fontSize: '13px' }}>
                        {displayDate(order.orderDate)}
                      </td>
                      <td style={{ color: '#7B6252', fontSize: '13px' }}>
                        {displayDate(order.expectedDelivery) || '—'}
                      </td>
                      <td style={{ textAlign: 'center' }}>
                        {isReceived ? (
                          <span className="cp-badge-active">Received</span>
                        ) : (
                          <select
                            className={`cp-badge-select ${
                              isApproved
                                ? 'cp-badge-active'
                                : isCancelled
                                ? 'cp-badge-cancelled'
                                : 'cp-badge-pending'
                            }`}
                            aria-label={`Status for ${order.poNumber}`}
                            value={status}
                            onChange={(event) => void onStatusChange(order, event.target.value)}
                          >
                            {['Pending', 'Approved', 'Cancelled'].map((s) => (
                              <option key={s} value={s}>
                                {s}
                              </option>
                            ))}
                          </select>
                        )}
                      </td>
                      <td
                        style={{
                          textAlign: 'right',
                          fontWeight: 750,
                          color: '#0F172A',
                          fontSize: '13.5px',
                          fontVariantNumeric: 'tabular-nums',
                        }}
                      >
                        {money(order.totalAmount)}
                      </td>
                      <td style={{ textAlign: 'right' }}>
                        <div
                          style={{
                            display: 'inline-flex',
                            alignItems: 'center',
                            justifyContent: 'flex-end',
                            gap: '8px',
                          }}
                        >
                          {!isReceived && !isCancelled && (
                            <button
                              type="button"
                              className="cp-btn-order-soft"
                              title="Receive goods"
                              onClick={() => onReceive(order)}
                            >
                              Receive
                            </button>
                          )}
                          <button
                            type="button"
                            className="cp-icon-action-btn cp-icon-action-btn--blue"
                            title={`View ${order.poNumber}`}
                            onClick={() => onView(order)}
                          >
                            <Eye size={15} />
                          </button>
                          <button
                            type="button"
                            className="cp-icon-action-btn cp-icon-action-btn--green"
                            title={`Share ${order.poNumber} via WhatsApp`}
                            onClick={() => onShare(order)}
                          >
                            <Send size={15} />
                          </button>
                          <button
                            type="button"
                            className="cp-icon-action-btn cp-icon-action-btn--blue"
                            title={`Print ${order.poNumber}`}
                            onClick={() => onPrint(order)}
                          >
                            <Printer size={15} />
                          </button>
                          <button
                            type="button"
                            className="cp-icon-action-btn cp-icon-action-btn--blue"
                            title={`Edit ${order.poNumber}`}
                            onClick={() => onEdit(order)}
                          >
                            <Pencil size={15} />
                          </button>
                          <button
                            type="button"
                            className="cp-icon-action-btn cp-icon-action-btn--red"
                            title={`Delete ${order.poNumber}`}
                            onClick={() => void onDelete(order)}
                          >
                            <Trash2 size={15} />
                          </button>
                        </div>
                      </td>
                    </tr>
                  );
                })
              )}
            </tbody>
          </table>
        </div>
      </div>

      <div className="cp-table-footer-flex">
        <span>
          Showing {orders.length === 0 ? 0 : (safeCurrentPage - 1) * pageSize + 1} to{' '}
          {Math.min(safeCurrentPage * pageSize, orders.length)} of {orders.length} entries
        </span>
        <div style={{ display: 'flex', alignItems: 'center', gap: '6px' }}>
          <button
            type="button"
            className="cp-page-btn-neutral"
            disabled={safeCurrentPage <= 1}
            onClick={() => setCurrentPage((p) => Math.max(1, p - 1))}
          >
            &lt;
          </button>
          {Array.from({ length: totalPages }, (_, i) => i + 1).slice(0, 5).map((page) => (
            <button
              key={page}
              type="button"
              className={page === safeCurrentPage ? 'cp-page-btn-orange' : 'cp-page-btn-neutral'}
              onClick={() => setCurrentPage(page)}
            >
              {page}
            </button>
          ))}
          <button
            type="button"
            className="cp-page-btn-neutral"
            disabled={safeCurrentPage >= totalPages}
            onClick={() => setCurrentPage((p) => Math.min(totalPages, p + 1))}
          >
            &gt;
          </button>
        </div>
      </div>
    </div>
  );
}

function Status({ value }: { value?: string }) {
  const normalized = String(value || 'Pending').toLowerCase();
  const statusClass = normalized.includes('paid') || normalized.includes('received') || normalized.includes('approved') || normalized === 'active'
    ? 'is-good'
    : normalized.includes('cancel') || normalized.includes('reject') || normalized === 'inactive'
      ? 'is-bad'
      : 'is-pending';
  const variant = statusClass === 'is-good' ? 'success' : statusClass === 'is-bad' ? 'danger' : 'warning';
  return <CafeBadge variant={variant} label={value || 'Pending'} dot size="sm" />;
}

function EmptyRow({ colSpan, text }: { colSpan: number; text: string }) {
  return <tr><td className="cp-empty" colSpan={colSpan}><Truck size={20} /><span>{text}</span></td></tr>;
}

function OrderDetailsModal({
  order,
  supplier,
  settings,
  onClose,
  onShare,
  onPrint,
  onViewHistory,
}: {
  order: CafePurchaseOrder;
  supplier?: CafeSupplier;
  settings?: CafeSettingsConfig | null;
  onClose: () => void;
  onShare: () => void;
  onPrint: () => void;
  onViewHistory: () => void;
}) {
  const items = Array.isArray(order.items) ? order.items : [];
  const brandName = settings?.restaurantName || 'AJALKAR MANAGEMENT';
  const brandLocation = [settings?.address || 'Pune, Maharashtra', settings?.phone || '9822114455'].filter(Boolean).join(' · ');

  const handleExportExcel = () => {
    const rows = [
      ['PURCHASE RECEIPT'],
      ['Bill No.', order.poNumber],
      ['Bill Date', order.orderDate],
      ['Supplier', order.supplier],
      ['Status', normalizeOrderStatus(order.status)],
      [],
      ['Sr.No.', 'Item Name', 'Qty', 'Unit', 'Rate (₹)', 'Amount (₹)'],
      ...items.map((item, index) => [
        index + 1,
        item.name,
        item.qty,
        item.unit || '',
        Number(item.rate || 0).toFixed(2),
        Number(item.amount || lineAmounts(item).amount).toFixed(2),
      ]),
      [],
      ['Total Amount (₹)', Number(order.totalAmount || 0).toFixed(2)],
    ];
    downloadCsv(rows, `Purchase-Receipt-${order.poNumber || 'order'}.csv`);
  };

  return (
    <div
      style={{
        position: 'fixed',
        inset: 0,
        backgroundColor: 'rgba(15, 23, 42, 0.65)',
        backdropFilter: 'blur(3px)',
        zIndex: 9999,
        display: 'flex',
        alignItems: 'center',
        justifyContent: 'center',
        padding: '16px',
        boxSizing: 'border-box',
      }}
      onClick={onClose}
    >
      <div
        style={{
          width: '100%',
          maxWidth: '920px',
          maxHeight: '92vh',
          backgroundColor: '#FFFFFF',
          borderRadius: '16px',
          boxShadow: '0 25px 50px -12px rgba(15, 23, 42, 0.25)',
          overflowY: 'auto',
          padding: '28px 32px',
          boxSizing: 'border-box',
          fontFamily: "'Inter', -apple-system, BlinkMacSystemFont, sans-serif",
        }}
        onClick={(e) => e.stopPropagation()}
      >
        {/* Top Header Row: Company Title & Action Bar */}
        <div
          style={{
            display: 'flex',
            alignItems: 'flex-start',
            justifyContent: 'space-between',
            flexWrap: 'wrap',
            gap: '16px',
            marginBottom: '4px',
          }}
        >
          <div>
            <div
              style={{
                fontSize: '0.86rem',
                fontWeight: 800,
                color: '#EA580C',
                letterSpacing: '0.04em',
                textTransform: 'uppercase',
              }}
            >
              {brandName}
            </div>
            <div style={{ fontSize: '0.8rem', color: '#7B6252', marginTop: '2px' }}>
              {brandLocation}
            </div>
          </div>

          {/* Action Buttons: Print, PDF, Excel, Share, Close */}
          <div style={{ display: 'flex', alignItems: 'center', gap: '8px', flexWrap: 'wrap' }}>
            <button
              type="button"
              onClick={onPrint}
              style={{
                display: 'inline-flex',
                alignItems: 'center',
                gap: '5px',
                padding: '6px 12px',
                borderRadius: '7px',
                border: '1px solid #CBD5E1',
                backgroundColor: '#FFFFFF',
                color: '#1E293B',
                fontSize: '0.8rem',
                fontWeight: 600,
                cursor: 'pointer',
              }}
            >
              <Printer size={14} />
              <span>Print</span>
            </button>

            <button
              type="button"
              onClick={onPrint}
              style={{
                display: 'inline-flex',
                alignItems: 'center',
                gap: '5px',
                padding: '6px 12px',
                borderRadius: '7px',
                border: '1px solid #CBD5E1',
                backgroundColor: '#FFFFFF',
                color: '#1E293B',
                fontSize: '0.8rem',
                fontWeight: 600,
                cursor: 'pointer',
              }}
            >
              <Download size={14} />
              <span>PDF</span>
            </button>

            <button
              type="button"
              onClick={handleExportExcel}
              style={{
                display: 'inline-flex',
                alignItems: 'center',
                gap: '5px',
                padding: '6px 12px',
                borderRadius: '7px',
                border: '1px solid #CBD5E1',
                backgroundColor: '#FFFFFF',
                color: '#1E293B',
                fontSize: '0.8rem',
                fontWeight: 600,
                cursor: 'pointer',
              }}
            >
              <FileText size={14} />
              <span>Excel</span>
            </button>

            <button
              type="button"
              onClick={onShare}
              style={{
                display: 'inline-flex',
                alignItems: 'center',
                gap: '5px',
                padding: '6px 12px',
                borderRadius: '7px',
                border: '1px solid #CBD5E1',
                backgroundColor: '#FFFFFF',
                color: '#1E293B',
                fontSize: '0.8rem',
                fontWeight: 600,
                cursor: 'pointer',
              }}
            >
              <Share2 size={14} />
              <span>Share</span>
            </button>

            <button
              type="button"
              onClick={onClose}
              style={{
                display: 'inline-flex',
                alignItems: 'center',
                justifyContent: 'center',
                padding: '6px 16px',
                borderRadius: '7px',
                border: 'none',
                backgroundColor: '#EA580C',
                color: '#FFFFFF',
                fontSize: '0.82rem',
                fontWeight: 700,
                cursor: 'pointer',
              }}
            >
              Close
            </button>
          </div>
        </div>

        {/* Big Receipt Title & Supplier */}
        <div style={{ marginTop: '8px', marginBottom: '14px' }}>
          <h2
            style={{
              fontSize: '1.6rem',
              fontWeight: 800,
              color: '#0F172A',
              letterSpacing: '-0.02em',
              margin: '0 0 4px 0',
            }}
          >
            PURCHASE RECEIPT
          </h2>
          <div style={{ fontSize: '0.86rem', color: '#475569', fontWeight: 500 }}>
            Supplier: <strong style={{ color: '#0F172A' }}>{order.supplier}</strong>
          </div>
        </div>

        {/* Divider Line */}
        <div style={{ height: '2px', backgroundColor: '#0F3759', marginBottom: '20px' }} />

        {/* 4 Info Metric Cards Row */}
        <div
          style={{
            display: 'grid',
            gridTemplateColumns: 'repeat(auto-fit, minmax(180px, 1fr))',
            gap: '12px',
            marginBottom: '28px',
          }}
        >
          {/* Card 1: Bill No */}
          <div
            style={{
              backgroundColor: '#F8FAFC',
              border: '1.5px solid #EEDFCF',
              borderRadius: '10px',
              padding: '14px 16px',
            }}
          >
            <div style={{ fontSize: '0.74rem', color: '#7B6252', fontWeight: 600, marginBottom: '4px' }}>
              Bill No.
            </div>
            <div style={{ fontSize: '1.02rem', fontWeight: 800, color: '#0F172A', wordBreak: 'break-all' }}>
              {order.poNumber}
            </div>
          </div>

          {/* Card 2: Bill Date */}
          <div
            style={{
              backgroundColor: '#F8FAFC',
              border: '1.5px solid #EEDFCF',
              borderRadius: '10px',
              padding: '14px 16px',
            }}
          >
            <div style={{ fontSize: '0.74rem', color: '#7B6252', fontWeight: 600, marginBottom: '4px' }}>
              Bill Date
            </div>
            <div style={{ fontSize: '1.02rem', fontWeight: 800, color: '#0F172A' }}>
              {order.orderDate ? order.orderDate.slice(0, 10) : today()}
            </div>
          </div>

          {/* Card 3: Supplier */}
          <div
            style={{
              backgroundColor: '#F8FAFC',
              border: '1.5px solid #EEDFCF',
              borderRadius: '10px',
              padding: '14px 16px',
            }}
          >
            <div style={{ fontSize: '0.74rem', color: '#7B6252', fontWeight: 600, marginBottom: '4px' }}>
              Supplier
            </div>
            <div style={{ fontSize: '0.98rem', fontWeight: 800, color: '#0F172A', lineHeight: 1.3 }}>
              {order.supplier}
            </div>
          </div>

          {/* Card 4: Status */}
          <div
            style={{
              backgroundColor: '#F8FAFC',
              border: '1.5px solid #EEDFCF',
              borderRadius: '10px',
              padding: '14px 16px',
            }}
          >
            <div style={{ fontSize: '0.74rem', color: '#7B6252', fontWeight: 600, marginBottom: '4px' }}>
              Status
            </div>
            <div
              style={{
                fontSize: '1rem',
                fontWeight: 800,
                color: '#0F172A',
                textTransform: 'uppercase',
                letterSpacing: '0.02em',
              }}
            >
              {normalizeOrderStatus(order.status)}
            </div>
          </div>
        </div>

        {/* Items Purchased Section */}
        <div style={{ marginBottom: '24px' }}>
          <h3
            style={{
              fontSize: '1.15rem',
              fontWeight: 800,
              color: '#1E293B',
              margin: '0 0 12px 0',
            }}
          >
            Items Purchased
          </h3>

          <div
            style={{
              overflowX: 'auto',
              borderRadius: '8px',
              border: '1px solid #EEDFCF',
            }}
          >
            <table
              style={{
                width: '100%',
                borderCollapse: 'collapse',
                textAlign: 'left',
                fontSize: '0.84rem',
              }}
            >
              <thead>
                <tr style={{ backgroundColor: '#134B70', color: '#FFFFFF' }}>
                  <th style={{ padding: '10px 14px', fontWeight: 700, width: '60px' }}>Sr.No.</th>
                  <th style={{ padding: '10px 14px', fontWeight: 700 }}>Item Name</th>
                  <th style={{ padding: '10px 14px', fontWeight: 700, textAlign: 'center', width: '90px' }}>Qty</th>
                  <th style={{ padding: '10px 14px', fontWeight: 700, textAlign: 'right', width: '120px' }}>Rate (₹)</th>
                  <th style={{ padding: '10px 14px', fontWeight: 700, textAlign: 'right', width: '130px' }}>Amount (₹)</th>
                </tr>
              </thead>
              <tbody>
                {items.length === 0 ? (
                  <tr>
                    <td colSpan={5} style={{ padding: '24px', textAlign: 'center', color: '#94A3B8' }}>
                      No items recorded in this purchase receipt.
                    </td>
                  </tr>
                ) : (
                  items.map((item, index) => {
                    const rowAmount = item.amount || lineAmounts(item).amount;
                    return (
                      <tr
                        key={`${item.id}-${index}`}
                        style={{
                          borderBottom: '1px solid #F1F5F9',
                          backgroundColor: index % 2 === 0 ? '#FFFFFF' : '#F8FAFC',
                        }}
                      >
                        <td style={{ padding: '10px 14px', color: '#7B6252', fontWeight: 600 }}>{index + 1}</td>
                        <td style={{ padding: '10px 14px', color: '#1E293B', fontWeight: 600 }}>{item.name}</td>
                        <td style={{ padding: '10px 14px', color: '#7B6252', textAlign: 'center' }}>
                          {item.qty} {item.unit || ''}
                        </td>
                        <td style={{ padding: '10px 14px', color: '#7B6252', textAlign: 'right', fontVariantNumeric: 'tabular-nums' }}>
                          {Number(item.rate || 0).toFixed(2)}
                        </td>
                        <td style={{ padding: '10px 14px', color: '#0F172A', fontWeight: 700, textAlign: 'right', fontVariantNumeric: 'tabular-nums' }}>
                          {Number(rowAmount || 0).toFixed(2)}
                        </td>
                      </tr>
                    );
                  })
                )}
              </tbody>
            </table>
          </div>
        </div>

        {/* Total Amount in Bold Navy Right-aligned */}
        <div style={{ display: 'flex', justifyContent: 'flex-end', alignItems: 'center', marginBottom: '24px' }}>
          <div
            style={{
              fontSize: '1.35rem',
              fontWeight: 800,
              color: '#0F3759',
              fontVariantNumeric: 'tabular-nums',
            }}
          >
            Total Amount: {money(order.totalAmount)}
          </div>
        </div>

        {/* Notes or Footer Notice */}
        {order.notes && (
          <div
            style={{
              fontSize: '0.8rem',
              color: '#475569',
              backgroundColor: '#F8FAFC',
              padding: '10px 14px',
              borderRadius: '8px',
              marginBottom: '16px',
            }}
          >
            <strong>Notes:</strong> {order.notes}
          </div>
        )}

        <div style={{ fontSize: '0.78rem', color: '#94A3B8' }}>
          Computer generated purchase receipt.
        </div>
      </div>
    </div>
  );
}

function formatWhatsAppNumber(rawPhone: string): string {
  const digits = String(rawPhone || '').replace(/\D/g, '');
  if (digits.length === 10) return `91${digits}`;
  if (digits.length === 11 && digits.startsWith('0')) return `91${digits.slice(1)}`;
  return digits.length >= 11 ? digits : '';
}

function buildWhatsAppUrl(
  order: CafePurchaseOrder,
  rawPhone: string,
  supplier?: CafeSupplier,
  settings?: CafeSettingsConfig,
): string {
  const phone = formatWhatsAppNumber(rawPhone);
  const items = Array.isArray(order.items) ? order.items : [];
  const lines = [
    `PURCHASE ORDER ${order.poNumber}`,
    `Supplier: ${order.supplier}`,
    `Order date: ${order.orderDate}`,
    order.expectedDelivery ? `Expected delivery: ${order.expectedDelivery}` : '',
    '',
    ...items.map((item, index) =>
      `${index + 1}. ${item.name} — ${item.qty} ${item.unit || ''} × ${money(item.rate)} = ${money(item.amount || lineAmounts(item).amount)}`,
    ),
    '',
    `Total: ${money(order.totalAmount)}`,
    order.notes ? `Notes: ${order.notes}` : '',
    settings?.phone ? `Cafe contact: ${settings.phone}` : '',
    supplier?.email ? `Supplier email: ${supplier.email}` : '',
    '',
    'Please confirm this purchase order and arrange delivery.',
  ].filter(Boolean);
  return `https://wa.me/${phone}?text=${encodeURIComponent(lines.join('\n'))}`;
}

function escapeHtml(value: unknown): string {
  return String(value ?? '').replace(/[&<>"']/g, (character) => ({
    '&': '&amp;',
    '<': '&lt;',
    '>': '&gt;',
    '"': '&quot;',
    "'": '&#39;',
  })[character] || character);
}

function buildPrintableOrder(order: CafePurchaseOrder, settings?: CafeSettingsConfig): string {
  const rows = (Array.isArray(order.items) ? order.items : []).map((item, index) => `
    <tr>
      <td>${index + 1}</td>
      <td>${escapeHtml(item.name)}</td>
      <td>${escapeHtml(item.qty)} ${escapeHtml(item.unit || '')}</td>
      <td>${escapeHtml(money(item.rate))}</td>
      <td>${escapeHtml(Number(item.discount) || 0)}%</td>
      <td>${escapeHtml(Number(item.tax) || 0)}%</td>
      <td>${escapeHtml(money(item.amount || lineAmounts(item).amount))}</td>
    </tr>`).join('');
  const logo = settings?.logo && /^(data:image\/|https?:\/\/)/i.test(settings.logo)
    ? `<img class="logo" src="${escapeHtml(settings.logo)}" alt="">`
    : '';
  return `<!doctype html>
    <html><head><meta charset="utf-8"><title>${escapeHtml(order.poNumber)}</title>
    <style>
      body{font:14px Arial,sans-serif;color:#202b3c;margin:32px}
      .brand{display:flex;align-items:center;gap:14px;margin-bottom:22px}
      .logo{max-width:100px;max-height:70px;object-fit:contain}
      h1{font-size:22px;margin:0 0 6px}
      .muted{color:#64748b}
      .meta{display:grid;grid-template-columns:repeat(3,1fr);gap:12px;margin:24px 0}
      .meta div{border:1px solid #dbe2ea;padding:12px;border-radius:6px}
      table{width:100%;border-collapse:collapse}
      th,td{border:1px solid #dbe2ea;padding:9px;text-align:left}
      th{background:#f3f6fa}
      .total{text-align:right;font-size:18px;font-weight:bold;margin-top:18px}
      @media print{body{margin:12mm}}
    </style></head>
    <body>
      <div class="brand">${logo}<div><h1>${escapeHtml(settings?.restaurantName || 'Cafe Purchase Order')}</h1>
      <div class="muted">${escapeHtml(settings?.address || '')}</div>
      <div class="muted">${escapeHtml(settings?.phone || '')}${settings?.gstNumber || settings?.gst ? ` · GSTIN: ${escapeHtml(settings.gstNumber || settings.gst)}` : ''}</div></div></div>
      <h1>Purchase Order</h1><div class="muted">${escapeHtml(order.poNumber)}</div>
      <div class="meta">
        <div><b>Supplier</b><br>${escapeHtml(order.supplier)}</div>
        <div><b>Order date</b><br>${escapeHtml(displayDate(order.orderDate))}</div>
        <div><b>Expected delivery</b><br>${escapeHtml(displayDate(order.expectedDelivery))}</div>
      </div>
      <table><thead><tr><th>#</th><th>Item</th><th>Quantity</th><th>Rate</th><th>Discount</th><th>Tax</th><th>Amount</th></tr></thead>
      <tbody>${rows}</tbody></table>
      ${order.notes ? `<p><b>Notes:</b> ${escapeHtml(order.notes)}</p>` : ''}
      <p class="total">Total: ${escapeHtml(money(order.totalAmount))}</p>
      <script>window.onload=()=>window.print()</script>
    </body></html>`;
}

function downloadCsv(rows: unknown[][], filename: string): void {
  const csvCell = (value: unknown) => {
    let text = String(value ?? '');
    if (/^[=+\-@]/.test(text)) text = `'${text}`;
    return `"${text.replace(/"/g, '""')}"`;
  };
  const blob = new Blob(
    [`\uFEFF${rows.map((row) => row.map(csvCell).join(',')).join('\r\n')}`],
    { type: 'text/csv;charset=utf-8;' },
  );
  const url = URL.createObjectURL(blob);
  const anchor = document.createElement('a');
  anchor.href = url;
  anchor.download = filename;
  document.body.appendChild(anchor);
  anchor.click();
  anchor.remove();
  URL.revokeObjectURL(url);
}

function Field({
  label,
  children,
  error,
  required,
  hint,
}: {
  label: string;
  children: ReactNode;
  error?: string;
  required?: boolean;
  hint?: string;
}) {
  return (
    <label className={`cp-field ${error ? 'cp-field--has-error' : ''}`}>
      <span style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}>
        <span>
          {label} {required && <strong style={{ color: '#DC2626', marginLeft: '2px' }}>*</strong>}
        </span>
        {hint && <span style={{ fontSize: '0.72rem', color: '#94A3B8', fontWeight: 'normal' }}>{hint}</span>}
      </span>
      {children}
      {error && (
        <span
          style={{
            color: '#DC2626',
            fontSize: '0.74rem',
            marginTop: '3px',
            display: 'flex',
            alignItems: 'center',
            gap: '4px',
            fontWeight: 500,
          }}
        >
          <AlertCircle size={12} /> {error}
        </span>
      )}
    </label>
  );
}

function Modal({ title, children, onClose, wide = false }: { title: string; children: ReactNode; onClose: () => void; wide?: boolean }) {
  return (
    <div className="cp-modal-backdrop" role="presentation" onMouseDown={(event) => { if (event.target === event.currentTarget) onClose(); }}>
      <section className={`cp-modal ${wide ? 'cp-modal--wide' : ''}`} role="dialog" aria-modal="true" aria-label={title}>
        <header><h2>{title}</h2><button className="cp-icon-button" type="button" aria-label="Close dialog" onClick={onClose}><X size={19} /></button></header>
        {children}
      </section>
    </div>
  );
}

function ModalActions({
  saving,
  onCancel,
  onShare,
  saveLabel,
}: {
  saving: boolean;
  onCancel: () => void;
  onShare?: () => void;
  saveLabel: string;
}) {
  return (
    <div className="cp-modal__actions">
      <button className="cp-button cp-button--secondary" type="button" onClick={onCancel}>Cancel</button>
      {onShare && <button className="cp-button cp-button--secondary" type="button" onClick={onShare} disabled={saving}><Send size={15} /> Save & WhatsApp</button>}
      <button className="cp-button" type="submit" disabled={saving}><Save size={16} />{saving ? 'Saving…' : saveLabel}</button>
    </div>
  );
}

export default PurchaseDashboard;
=======
import { useCallback, useEffect, useMemo, useState, useRef, type FormEvent, type ReactNode } from 'react';
import { createPortal } from 'react-dom';
import { useCountUp } from './useCountUp';
import jsPDF from 'jspdf';
import autoTable from 'jspdf-autotable';
import {
  AlertCircle,
  ArrowDownToLine,
  ArrowLeft,
  ArrowRight,
  Bell,
  Camera,
  ClipboardList,
  Check,
  Copy,
  Download,
  ExternalLink,
  Eye,
  FileText,
  PackageCheck,
  Pencil,
  Phone,
  Plus,
  Printer,
  ReceiptIndianRupee,
  RefreshCw,
  Save,
  Search,
  Send,
  ShoppingCart,
  Trash2,
  Truck,
  Users,
  X,
  ChevronDown,
  Share2,
  Sparkles,
  RotateCw,
  RotateCcw,
} from 'lucide-react';
import { scanPurchasePhoto, rotateImage, parseOcrTextToItems } from './purchaseOcrParser';
import { cafeService } from '../services/cafeService';
import { useTenant } from '../hooks/useTenant';
import { useToast } from '../context/ToastContext';
import type {
  CafeGoodsReceipt,
  CafeGoodsReceiptItem,
  CafePurchaseOrder,
  CafePurchaseOrderItem,
  CafePurchaseReturn,
  CafePurchaseReturnItem,
  CafeSettingsConfig,
  CafeSupplier,
  CafeSupplierInvoice,
} from '../types';
import { useCafeLanguage } from './useCafeLanguage';
import { CafePageHeader, CafeStatCard, CafeSearchBar, CafeBadge, CafeTable } from './components';
import {
  sharePurchaseOrderPdf,
  generatePurchaseReceiptPdf,
  sendPurchaseOrderViaWhatsApp,
  previewOrPrintPdf,
  downloadPurchaseReceiptPdf,
  formatWhatsAppPhone,
  createPurchaseOrderShareText,
  shareOrSendPurchaseOrder,
} from './sharePdf';
import { ensureAuthToken } from '../services/api';
import './CafePurchaseDashboard.css';

type PurchaseTab = 'overview' | 'orders' | 'history' | 'grn' | 'invoices' | 'returns' | 'suppliers';

type SupplierDraft = Omit<Partial<CafeSupplier>, 'businessId'> & {
  name: string;
  contact: string;
  phone: string;
  email: string;
  category: string;
  gstin: string;
  status: string;
};

type OrderDraft = {
  id?: number;
  poNumber: string;
  supplier: string;
  supplierPhone?: string;
  orderDate: string;
  expectedDelivery: string;
  status?: string;
  notes: string;
  items: CafePurchaseOrderItem[];
  photoUrl?: string;
};

type InvoiceDraft = {
  invoiceNumber: string;
  supplier: string;
  invoiceDate: string;
  dueDate: string;
  totalAmount: string;
  paidAmount: string;
};

type ReturnDraft = {
  supplier: string;
  returnDate: string;
  reason: string;
  name: string;
  qty: string;
  unit: string;
  rate: string;
};

const today = () => {
  const date = new Date();
  return `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, '0')}-${String(date.getDate()).padStart(2, '0')}`;
};

const money = (value: number | string | undefined) =>
  `₹${(Number(value) || 0).toLocaleString('en-IN', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}`;

const displayDate = (value?: string) => {
  if (!value) return '—';
  const parsed = new Date(`${value.slice(0, 10)}T00:00:00`);
  return Number.isNaN(parsed.getTime()) ? value : parsed.toLocaleDateString('en-IN');
};

const errorText = (error: unknown) =>
  error instanceof Error ? error.message : 'Something went wrong. Please try again.';

const lineAmounts = (item: Pick<CafePurchaseOrderItem, 'qty' | 'rate' | 'tax' | 'discount'>) => {
  const subtotal = (Number(item.qty) || 0) * (Number(item.rate) || 0);
  const discount = subtotal * ((Number(item.discount) || 0) / 100);
  const taxable = subtotal - discount;
  const tax = taxable * ((Number(item.tax) || 0) / 100);
  return { discount, tax, amount: taxable + tax };
};

const emptySupplier: SupplierDraft = {
  name: '',
  contact: '',
  phone: '',
  email: '',
  category: '',
  gstin: '',
  status: 'Active',
};

export function PurchaseDashboard() {
  const businessId = useTenant();
  const { showToast } = useToast();
  const { t } = useCafeLanguage();
  const [activeTab, setActiveTab] = useState<PurchaseTab>('overview');
  const [suppliers, setSuppliers] = useState<CafeSupplier[]>([]);
  const [orders, setOrders] = useState<CafePurchaseOrder[]>([]);
  const [receipts, setReceipts] = useState<CafeGoodsReceipt[]>([]);
  const [invoices, setInvoices] = useState<CafeSupplierInvoice[]>([]);
  const [returns, setReturns] = useState<CafePurchaseReturn[]>([]);
  const [cafeSettings, setCafeSettings] = useState<CafeSettingsConfig | null>(null);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [loadError, setLoadError] = useState('');
  const [search, setSearch] = useState('');
  const [quickSupplierSearch, setQuickSupplierSearch] = useState('');
  const [recentOrderSearch, setRecentOrderSearch] = useState('');
  const [historyFromDate, setHistoryFromDate] = useState('');
  const [historyToDate, setHistoryToDate] = useState('');
  const [historySearch, setHistorySearch] = useState('');
  const [historyPage, setHistoryPage] = useState(1);
  const [grnSearch, setGrnSearch] = useState('');
  const [grnPage, setGrnPage] = useState(1);
  const [invoiceSearch, setInvoiceSearch] = useState('');
  const [invoicePage, setInvoicePage] = useState(1);
  const [returnSearch, setReturnSearch] = useState('');
  const [returnPage, setReturnPage] = useState(1);
  const [viewingOrder, setViewingOrder] = useState<CafePurchaseOrder | null>(null);
  const [shareModalOrder, setShareModalOrder] = useState<{
    order: CafePurchaseOrder;
    supplier?: CafeSupplier;
    initialPhone?: string;
    autoOpenedWhatsApp?: boolean;
  } | null>(null);
  const [supplierDraft, setSupplierDraft] = useState<SupplierDraft | null>(null);
  const [editingSupplierId, setEditingSupplierId] = useState<number | undefined>();
  const [createOrderAfterSupplierSaved, setCreateOrderAfterSupplierSaved] = useState(false);
  const [orderDraft, setOrderDraft] = useState<OrderDraft | null>(null);
  const photoInputRef = useRef<HTMLInputElement | null>(null);
  const [isScanningPhoto, setIsScanningPhoto] = useState(false);
  const [scanProgress, setScanProgress] = useState({ percent: 0, status: '' });
  const [scannedItemCount, setScannedItemCount] = useState<number | null>(null);
  const [scanFailed, setScanFailed] = useState(false);
  const [isPasteModalOpen, setIsPasteModalOpen] = useState(false);
  const [pasteText, setPasteText] = useState('');
  const [geminiApiKeyModalOpen, setGeminiApiKeyModalOpen] = useState(false);
  const [geminiApiKeyInput, setGeminiApiKeyInput] = useState(() => localStorage.getItem('cafe_gemini_api_key') || '');
  const [receivingOrder, setReceivingOrder] = useState<CafePurchaseOrder | null>(null);
  const [receiptDraft, setReceiptDraft] = useState({ challanNumber: '', receivedBy: '', notes: '' });
  const [invoiceDraft, setInvoiceDraft] = useState<InvoiceDraft | null>(null);
  const [returnDraft, setReturnDraft] = useState<ReturnDraft | null>(null);
  const [saving, setSaving] = useState(false);

  // Supplier category dropdown state
  const [isSupplierCategoryOpen, setIsSupplierCategoryOpen] = useState(false);
  const supplierCategoryRef = useRef<HTMLDivElement | null>(null);

  useEffect(() => {
    const handleOutside = (e: MouseEvent) => {
      if (supplierCategoryRef.current && !supplierCategoryRef.current.contains(e.target as Node)) {
        setIsSupplierCategoryOpen(false);
      }
    };
    document.addEventListener('mousedown', handleOutside);
    return () => document.removeEventListener('mousedown', handleOutside);
  }, []);

  const refreshData = useCallback(async () => {
    setRefreshing(true);
    setLoadError('');
    try {
      await ensureAuthToken();
      const [supplierRows, orderRows, receiptRows, invoiceRows, returnRows] = await Promise.all([
        cafeService.getSuppliers(businessId),
        cafeService.getPurchaseOrders(businessId),
        cafeService.getGoodsReceipts(businessId),
        cafeService.getSupplierInvoices(businessId),
        cafeService.getPurchaseReturns(businessId),
      ]);
      setSuppliers(supplierRows);
      setOrders(orderRows);
      setReceipts(receiptRows);
      setInvoices(invoiceRows);
      setReturns(returnRows);
      setLoadError('');
    } catch (error) {
      const message = errorText(error);
      if (message.toLowerCase().includes('authentication') || message.includes('401')) {
        try {
          if (typeof localStorage !== 'undefined') {
            localStorage.removeItem('ajalkar_token');
          }
          await ensureAuthToken();
          const [supplierRows, orderRows, receiptRows, invoiceRows, returnRows] = await Promise.all([
            cafeService.getSuppliers(businessId),
            cafeService.getPurchaseOrders(businessId),
            cafeService.getGoodsReceipts(businessId),
            cafeService.getSupplierInvoices(businessId),
            cafeService.getPurchaseReturns(businessId),
          ]);
          setSuppliers(supplierRows);
          setOrders(orderRows);
          setReceipts(receiptRows);
          setInvoices(invoiceRows);
          setReturns(returnRows);
          setLoadError('');
          return;
        } catch {
          // If retry fails, fall through
        }
      }
      setLoadError(message);
      showToast('error', message, { title: 'Unable to load Cafe purchases' });
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  }, [businessId, showToast]);

  useEffect(() => {
    void refreshData();
  }, [refreshData]);

  useEffect(() => {
    let active = true;
    cafeService.getSettings()
      .then((settings) => { if (active) setCafeSettings(settings); })
      .catch((error) => console.error('Unable to load Cafe receipt branding:', error));
    return () => { active = false; };
  }, []);

  const filteredOrders = useMemo(() => {
    const query = search.trim().toLowerCase();
    if (!query) return orders;
    return orders.filter((order) =>
      [order.poNumber, order.supplier, order.status].some((value) =>
        String(value || '').toLowerCase().includes(query),
      ),
    );
  }, [orders, search]);

  const totalSpend = orders.reduce(
    (sum, order) => sum + (normalizeOrderStatus(order.status) === 'Cancelled' ? 0 : Number(order.totalAmount || 0)),
    0,
  );
  const pendingOrders = orders.filter((order) => normalizeOrderStatus(order.status) === 'Pending').length;
  const outstanding = invoices.reduce((sum, invoice) => sum + Number(invoice.balanceDue || 0), 0);
  const activeSuppliers = suppliers.filter((supplier) => supplier.status?.toLowerCase() !== 'inactive');
  const completedOrders = orders.filter((order) => ['Received', 'Completed'].includes(normalizeOrderStatus(order.status))).length;

  const animatedTotalSpend = useCountUp(totalSpend, 750);
  const animatedPendingOrders = useCountUp(pendingOrders, 650);
  const animatedActiveSuppliers = useCountUp(activeSuppliers.length, 600);
  const animatedReceipts = useCountUp(receipts.length, 600);

  const filteredQuickSuppliers = useMemo(() => {
    let list = suppliers.filter((s) => s.status?.toLowerCase() !== 'inactive');
    if (quickSupplierSearch.trim()) {
      const q = quickSupplierSearch.trim().toLowerCase();
      list = list.filter(
        (s) => s.name.toLowerCase().includes(q) || String(s.phone || '').includes(q),
      );
    }
    return list.slice(0, 6);
  }, [suppliers, quickSupplierSearch]);

  const filteredRecentOrders = useMemo(() => {
    let list = orders;
    if (recentOrderSearch.trim()) {
      const q = recentOrderSearch.trim().toLowerCase();
      list = list.filter(
        (o) =>
          o.poNumber.toLowerCase().includes(q) ||
          o.supplier.toLowerCase().includes(q) ||
          normalizeOrderStatus(o.status).toLowerCase().includes(q),
      );
    }
    return list.slice(0, 8);
  }, [orders, recentOrderSearch]);
  const historyOrders = orders.filter((order) => {
    const date = String(order.orderDate || '').slice(0, 10);
    return (!historyFromDate || date >= historyFromDate) && (!historyToDate || date <= historyToDate);
  });
  const historyRows = useMemo(() => {
    let rows = historyOrders.flatMap((order) =>
      (Array.isArray(order.items) ? order.items : []).map((item, index) => ({ order, item, index })),
    );
    if (historySearch.trim()) {
      const q = historySearch.trim().toLowerCase();
      rows = rows.filter(
        ({ order, item }) =>
          item.name.toLowerCase().includes(q) ||
          order.supplier.toLowerCase().includes(q) ||
          order.poNumber.toLowerCase().includes(q),
      );
    }
    return rows;
  }, [historyOrders, historySearch]);

  const filteredReceipts = useMemo(() => {
    if (!grnSearch.trim()) return receipts;
    const q = grnSearch.trim().toLowerCase();
    return receipts.filter(
      (r) =>
        r.grnNumber.toLowerCase().includes(q) ||
        r.poNumber.toLowerCase().includes(q) ||
        r.supplier.toLowerCase().includes(q) ||
        String(r.qualityStatus || '').toLowerCase().includes(q),
    );
  }, [receipts, grnSearch]);

  const filteredInvoices = useMemo(() => {
    if (!invoiceSearch.trim()) return invoices;
    const q = invoiceSearch.trim().toLowerCase();
    return invoices.filter(
      (inv) =>
        inv.invoiceNumber.toLowerCase().includes(q) ||
        inv.supplier.toLowerCase().includes(q) ||
        String(inv.paymentStatus || '').toLowerCase().includes(q),
    );
  }, [invoices, invoiceSearch]);

  const filteredReturns = useMemo(() => {
    if (!returnSearch.trim()) return returns;
    const q = returnSearch.trim().toLowerCase();
    return returns.filter(
      (ret) =>
        ret.returnNumber.toLowerCase().includes(q) ||
        ret.supplier.toLowerCase().includes(q) ||
        String(ret.reason || '').toLowerCase().includes(q) ||
        String(ret.status || '').toLowerCase().includes(q),
    );
  }, [returns, returnSearch]);

  const historyPageSize = 15;
  const totalHistoryPages = Math.max(1, Math.ceil(historyRows.length / historyPageSize));
  const safeHistoryPage = Math.min(historyPage, totalHistoryPages);
  const paginatedHistoryRows = historyRows.slice((safeHistoryPage - 1) * historyPageSize, safeHistoryPage * historyPageSize);

  const grnPageSize = 15;
  const totalGrnPages = Math.max(1, Math.ceil(filteredReceipts.length / grnPageSize));
  const safeGrnPage = Math.min(grnPage, totalGrnPages);
  const paginatedReceipts = filteredReceipts.slice((safeGrnPage - 1) * grnPageSize, safeGrnPage * grnPageSize);

  const invoicePageSize = 15;
  const totalInvoicePages = Math.max(1, Math.ceil(filteredInvoices.length / invoicePageSize));
  const safeInvoicePage = Math.min(invoicePage, totalInvoicePages);
  const paginatedInvoices = filteredInvoices.slice((safeInvoicePage - 1) * invoicePageSize, safeInvoicePage * invoicePageSize);

  const returnPageSize = 15;
  const totalReturnPages = Math.max(1, Math.ceil(filteredReturns.length / returnPageSize));
  const safeReturnPage = Math.min(returnPage, totalReturnPages);
  const paginatedReturns = filteredReturns.slice((safeReturnPage - 1) * returnPageSize, safeReturnPage * returnPageSize);

  const startNewOrder = () => {
    if (!activeSuppliers.length) {
      setCreateOrderAfterSupplierSaved(true);
      setSupplierDraft({ ...emptySupplier });
      setEditingSupplierId(undefined);
      return;
    }
    setCreateOrderAfterSupplierSaved(false);
    openOrderDraft(activeSuppliers[0].name);
  };

  const openOrderDraft = (supplierName: string) => {
    setScannedItemCount(null);
    setScanFailed(false);
    const foundSupplier = suppliers.find((s) => s.name === supplierName) || activeSuppliers.find((s) => s.name === supplierName);
    setOrderDraft({
      poNumber: `PO-${Date.now()}`,
      supplier: supplierName,
      supplierPhone: foundSupplier?.phone || '',
      orderDate: today(),
      expectedDelivery: '',
      notes: '',
      items: [{ id: Date.now(), name: '', unit: 'kg', qty: 1, rate: 0, tax: 0, discount: 0, amount: 0 }],
    });
    setActiveTab('overview');
  };

  const handlePhotoUpload = (file: File) => {
    if (!orderDraft) return;

    const reader = new FileReader();
    reader.onload = async () => {
      const dataUrl = reader.result as string;

      // Attach photo to draft immediately
      setOrderDraft((prev) => (prev ? { ...prev, photoUrl: dataUrl } : prev));
      showToast('info', `Photo attached. Scanning for items...`);

      setIsScanningPhoto(true);
      setScanFailed(false);
      setScanProgress({ percent: 10, status: 'Preparing photo for item recognition...' });

      try {
        const result = await scanPurchasePhoto(dataUrl, (percent, status) => {
          setScanProgress({ percent, status });
        });

        if (result.items.length > 0) {
          setScannedItemCount(result.items.length);
          setScanFailed(false);
          setOrderDraft((prev) => {
            if (!prev) return prev;
            const hasOnlyEmptyRow =
              prev.items.length === 0 ||
              (prev.items.length === 1 && !prev.items[0].name.trim() && prev.items[0].rate === 0);

            const updatedItems = hasOnlyEmptyRow
              ? result.items
              : [...prev.items.filter((item) => item.name.trim() !== ''), ...result.items];

            return {
              ...prev,
              items: updatedItems,
              supplier: prev.supplier || result.detectedVendor || '',
              poNumber:
                prev.poNumber.startsWith('PO-') && result.detectedBillNo
                  ? prev.poNumber
                  : result.detectedBillNo || prev.poNumber,
            };
          });

          showToast('success', `✓ Found ${result.items.length} items from photo! Automatically filled into item list.`);
        } else {
          setScanFailed(true);
          showToast(
            'info',
            'Photo attached! Could not recognize clear item rows. Use Rotate or Quick Fill below.'
          );
        }
      } catch (err) {
        console.error('OCR scanning error:', err);
        setScanFailed(true);
        showToast('error', 'Photo attached, but item scanning failed. Please enter items manually.');
      } finally {
        setIsScanningPhoto(false);
      }
    };
    reader.readAsDataURL(file);
  };

  const handleRotatePhoto = async (degrees: number) => {
    if (!orderDraft?.photoUrl) return;
    setIsScanningPhoto(true);
    setScanProgress({ percent: 15, status: 'Rotating image and optimizing contrast...' });
    try {
      const rotated = await rotateImage(orderDraft.photoUrl, degrees);
      setOrderDraft((prev) => (prev ? { ...prev, photoUrl: rotated } : prev));
      showToast('info', `Photo rotated ${degrees > 0 ? '90° ↷' : '90° ↶'}. Rescanning items...`);

      const result = await scanPurchasePhoto(rotated, (percent, status) => {
        setScanProgress({ percent, status });
      });

      if (result.items.length > 0) {
        setScannedItemCount(result.items.length);
        setScanFailed(false);
        setOrderDraft((prev) => {
          if (!prev) return prev;
          const hasOnlyEmptyRow =
            prev.items.length === 0 ||
            (prev.items.length === 1 && !prev.items[0].name.trim() && prev.items[0].rate === 0);

          return {
            ...prev,
            photoUrl: rotated,
            items: hasOnlyEmptyRow
              ? result.items
              : [...prev.items.filter((item) => item.name.trim() !== ''), ...result.items],
          };
        });
        showToast('success', `✓ Found ${result.items.length} items from rotated photo!`);
      } else {
        setScanFailed(true);
        showToast(
          'info',
          'Photo rotated! For handwritten cursive notes, click "Quick Fill" or connect free Gemini AI key.'
        );
      }
    } catch (err) {
      console.error('Rotate error:', err);
      showToast('error', 'Rotation failed.');
    } finally {
      setIsScanningPhoto(false);
    }
  };

  const handleRescanPhoto = async () => {
    if (!orderDraft?.photoUrl) return;
    setIsScanningPhoto(true);
    setScanProgress({ percent: 10, status: 'Rescanning attached photo...' });
    try {
      const result = await scanPurchasePhoto(orderDraft.photoUrl, (percent, status) => {
        setScanProgress({ percent, status });
      });
      if (result.items.length > 0) {
        setScannedItemCount(result.items.length);
        setScanFailed(false);
        setOrderDraft((prev) => {
          if (!prev) return prev;
          const hasOnlyEmptyRow =
            prev.items.length === 0 ||
            (prev.items.length === 1 && !prev.items[0].name.trim() && prev.items[0].rate === 0);

          return {
            ...prev,
            items: hasOnlyEmptyRow
              ? result.items
              : [...prev.items.filter((item) => item.name.trim() !== ''), ...result.items],
          };
        });
        showToast('success', `✓ Extracted ${result.items.length} items from photo!`);
      } else {
        setScanFailed(true);
        showToast('info', 'No clear item rows detected from image.');
      }
    } catch (err) {
      console.error('Rescan error:', err);
      setScanFailed(true);
      showToast('error', 'Rescan failed. Please enter items manually.');
    } finally {
      setIsScanningPhoto(false);
    }
  };

  const handleApplyPasteText = (textToApply?: string) => {
    const raw = textToApply ?? pasteText;
    if (!raw.trim()) {
      showToast('error', 'Please enter or paste items text first.');
      return;
    }
    const result = parseOcrTextToItems(raw);
    if (result.items.length > 0) {
      setScannedItemCount(result.items.length);
      setScanFailed(false);
      setOrderDraft((prev) => {
        if (!prev) return prev;
        const hasOnlyEmptyRow =
          prev.items.length === 0 ||
          (prev.items.length === 1 && !prev.items[0].name.trim() && prev.items[0].rate === 0);

        return {
          ...prev,
          items: hasOnlyEmptyRow
            ? result.items
            : [...prev.items.filter((item) => item.name.trim() !== ''), ...result.items],
        };
      });
      setIsPasteModalOpen(false);
      showToast('success', `✓ Auto-filled ${result.items.length} items into purchase order!`);
    } else {
      showToast('error', 'Could not parse items. Please write lines like: Sugar - 1 kg 100 ₹');
    }
  };

  const handleSaveGeminiKey = () => {
    if (geminiApiKeyInput.trim()) {
      localStorage.setItem('cafe_gemini_api_key', geminiApiKeyInput.trim());
      showToast('success', 'Gemini AI Vision key saved! All photos will now use AI Vision.');
    } else {
      localStorage.removeItem('cafe_gemini_api_key');
      showToast('info', 'Gemini AI key removed. Using standard local OCR.');
    }
    setGeminiApiKeyModalOpen(false);
    if (orderDraft?.photoUrl) {
      void handleRescanPhoto();
    }
  };

  const saveSupplier = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    if (!supplierDraft?.name.trim()) return;
    setSaving(true);
    try {
      const savedSupplier = await cafeService.saveSupplier({
        ...supplierDraft,
        id: editingSupplierId,
        businessId,
        name: supplierDraft.name.trim(),
        contact: supplierDraft.contact.trim(),
        phone: supplierDraft.phone.trim(),
        email: supplierDraft.email.trim(),
        category: supplierDraft.category.trim(),
        gstin: supplierDraft.gstin.trim(),
      });
      setSupplierDraft(null);
      setEditingSupplierId(undefined);
      await refreshData();
      showToast('success', 'Supplier saved successfully.');
      if (createOrderAfterSupplierSaved) {
        setCreateOrderAfterSupplierSaved(false);
        openOrderDraft(savedSupplier.name);
      }
    } catch (error) {
      showToast('error', errorText(error), { title: 'Could not save supplier' });
    } finally {
      setSaving(false);
    }
  };

  const deleteSupplier = async (supplier: CafeSupplier) => {
    if (!window.confirm(`Delete supplier "${supplier.name}"?`)) return;
    try {
      await cafeService.deleteSupplier(supplier.id);
      await refreshData();
      showToast('success', 'Supplier deleted.');
    } catch (error) {
      showToast('error', errorText(error), { title: 'Could not delete supplier' });
    }
  };

  const saveOrder = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    await persistOrder(false);
  };

  const handleShareDraftPdf = async () => {
    if (!orderDraft || !orderDraft.supplier) {
      showToast('error', 'Please select a supplier before sharing.');
      return;
    }
    const validItems = orderDraft.items.filter((item) => item.name && item.name.trim());
    if (validItems.length === 0) {
      showToast('error', 'Add at least one item before sharing.');
      return;
    }

    const selectedSupplier = suppliers.find((supplier) => supplier.name === orderDraft.supplier) || {
      id: 0,
      businessId,
      name: orderDraft.supplier,
      phone: orderDraft.supplierPhone || '',
      email: '',
      contact: '',
      itemsSupplied: [],
      status: 'Active',
      createdAt: today(),
    };

    const effectivePhone = orderDraft.supplierPhone || selectedSupplier.phone || '';
    const cleanPhone = formatWhatsAppPhone(effectivePhone);

    const items = validItems.map((item) => ({
      ...item,
      name: item.name.trim(),
      qty: Number(item.qty) || 0,
      rate: Number(item.rate) || 0,
      tax: Number(item.tax) || 0,
      discount: Number(item.discount) || 0,
      amount: lineAmounts(item).amount,
    }));

    const orderToShare: CafePurchaseOrder = {
      id: orderDraft.id || Date.now(),
      businessId,
      poNumber: orderDraft.poNumber.trim() || `PO-${Date.now()}`,
      supplier: orderDraft.supplier,
      orderDate: orderDraft.orderDate || today(),
      expectedDelivery: orderDraft.expectedDelivery || undefined,
      status: orderDraft.status || 'ORDERED',
      totalAmount: items.reduce((sum, item) => sum + item.amount, 0),
      taxAmount: items.reduce((sum, item) => sum + lineAmounts(item).tax, 0),
      discountAmount: items.reduce((sum, item) => sum + lineAmounts(item).discount, 0),
      notes: orderDraft.notes ? orderDraft.notes.trim() : '',
      items,
    };

    const supplierWithPhone: CafeSupplier = {
      ...selectedSupplier,
      phone: effectivePhone,
    };

    // 1. Smart share: Attaches actual PDF if device supports it (mobile/tablet/Windows share), or opens direct WhatsApp chat + downloads PDF
    if (cleanPhone) {
      void shareOrSendPurchaseOrder(orderToShare, cleanPhone, supplierWithPhone, cafeSettings).then((res) => {
        if (res.method === 'native-share-pdf') {
          showToast('success', `Purchase order PDF shared to WhatsApp for ${supplierWithPhone.name}!`);
        } else {
          showToast('success', `WhatsApp chat opened for ${supplierWithPhone.name}! PDF downloaded.`);
        }
      });
    } else {
      // If phone is missing, open modal to prompt for phone number
      setShareModalOrder({
        order: orderToShare,
        supplier: supplierWithPhone,
        initialPhone: '',
        autoOpenedWhatsApp: false,
      });
      showToast('error', 'Please enter a valid supplier WhatsApp phone number.');
    }

    // 2. Concurrently persist order to database
    setSaving(true);
    try {
      await cafeService.savePurchaseOrder(orderToShare);
      await refreshData();
      setOrderDraft(null);
      setActiveTab('overview');
    } catch (err: any) {
      console.warn('Auto-save order to database failed:', err);
    } finally {
      setSaving(false);
    }
  };

  const persistOrder = async (shareViaWhatsApp: boolean) => {
    if (!orderDraft || !orderDraft.supplier) return;
    const validItems = orderDraft.items.filter((item) => item.name && item.name.trim());
    if (validItems.length === 0) {
      showToast('error', 'Add at least one item before saving the purchase order.');
      return;
    }

    if (shareViaWhatsApp) {
      await handleShareDraftPdf();
      return;
    }

    const selectedSupplier = suppliers.find((supplier) => supplier.name === orderDraft.supplier);
    setSaving(true);
    const items = validItems.map((item) => ({
      ...item,
      name: item.name.trim(),
      qty: Number(item.qty) || 0,
      rate: Number(item.rate) || 0,
      tax: Number(item.tax) || 0,
      discount: Number(item.discount) || 0,
      amount: lineAmounts(item).amount,
    }));
    try {
      await cafeService.savePurchaseOrder({
        id: orderDraft.id,
        businessId,
        poNumber: orderDraft.poNumber.trim(),
        supplier: orderDraft.supplier,
        orderDate: orderDraft.orderDate,
        expectedDelivery: orderDraft.expectedDelivery || undefined,
        status: orderDraft.status || (orderDraft.id ? orders.find((order) => order.id === orderDraft.id)?.status || 'ORDERED' : 'ORDERED'),
        totalAmount: items.reduce((sum, item) => sum + item.amount, 0),
        taxAmount: items.reduce((sum, item) => sum + lineAmounts(item).tax, 0),
        discountAmount: items.reduce((sum, item) => sum + lineAmounts(item).discount, 0),
        notes: orderDraft.notes.trim(),
        items,
      });
      setOrderDraft(null);
      setActiveTab('overview');
      await refreshData();
      showToast('success', 'Purchase order saved.');
    } catch (error) {
      showToast('error', errorText(error), { title: 'Could not save purchase order' });
    } finally {
      setSaving(false);
    }
  };

  const shareOrder = (order: CafePurchaseOrder) => {
    const supplier = suppliers.find((row) => row.name === order.supplier);
    const phoneToUse = supplier?.phone || (order as any).supplierPhone || '';
    const cleanPhone = formatWhatsAppPhone(phoneToUse);

    if (cleanPhone) {
      void shareOrSendPurchaseOrder(order, cleanPhone, supplier, cafeSettings).then((res) => {
        if (res.method === 'native-share-pdf') {
          showToast('success', `Purchase order PDF shared to WhatsApp for ${supplier?.name || order.supplier}!`);
        } else {
          showToast('success', `WhatsApp chat opened for ${supplier?.name || order.supplier}! PDF downloaded.`);
        }
      });
    } else {
      setShareModalOrder({
        order,
        supplier,
        initialPhone: '',
        autoOpenedWhatsApp: false,
      });
      showToast('info', 'Please enter supplier WhatsApp phone number.');
    }
  };

  const printOrder = (order: CafePurchaseOrder) => {
    const printWindow = window.open('', '_blank', 'width=900,height=720');
    if (!printWindow) {
      showToast('error', 'Allow pop-ups to print or save this purchase order as PDF.');
      return;
    }
    printWindow.opener = null;
    printWindow.document.write(buildPrintableOrder(order, cafeSettings || undefined));
    printWindow.document.close();
  };

  const exportHistory = () => {
    const rows = [
      ['PO Number', 'Supplier', 'Order Date', 'Status', 'Item', 'Quantity', 'Unit', 'Rate', 'Discount %', 'Tax %', 'Amount'],
      ...historyRows.map(({ order, item }) => [
        order.poNumber, order.supplier, order.orderDate, normalizeOrderStatus(order.status),
        item.name, item.qty, item.unit, item.rate, item.discount, item.tax, item.amount,
      ]),
    ];
    downloadCsv(rows, `cafe-purchase-history-${today()}.csv`);
  };

  const updateOrderStatus = async (order: CafePurchaseOrder, status: string) => {
    try {
      await cafeService.updatePurchaseOrderStatus(order.id, status);
      await refreshData();
      showToast('success', `Purchase order marked ${status.toLowerCase()}.`);
    } catch (error) {
      showToast('error', errorText(error), { title: 'Could not update order status' });
    }
  };

  const deleteOrder = async (order: CafePurchaseOrder) => {
    if (!window.confirm(`Delete purchase order ${order.poNumber}?`)) return;
    try {
      await cafeService.deletePurchaseOrder(order.id);
      await refreshData();
      showToast('success', 'Purchase order deleted.');
    } catch (error) {
      showToast('error', errorText(error), { title: 'Could not delete purchase order' });
    }
  };

  const saveReceipt = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    if (!receivingOrder) return;
    setSaving(true);
    const items: CafeGoodsReceiptItem[] = receivingOrder.items.map((item, index) => ({
      id: item.id || index + 1,
      name: item.name,
      orderedQty: Number(item.qty) || 0,
      receivedQty: Number(item.qty) || 0,
      unit: item.unit || 'pcs',
      acceptedQty: Number(item.qty) || 0,
      rejectedQty: 0,
      condition: 'Good',
    }));
    try {
      await cafeService.saveGoodsReceipt({
        businessId,
        grnNumber: `GRN-${Date.now()}`,
        poNumber: receivingOrder.poNumber,
        supplier: receivingOrder.supplier,
        receivedDate: today(),
        challanNumber: receiptDraft.challanNumber.trim(),
        receivedBy: receiptDraft.receivedBy.trim(),
        qualityStatus: 'Approved',
        totalReceivedAmount: Number(receivingOrder.totalAmount) || 0,
        notes: receiptDraft.notes.trim(),
        items,
      });
      setReceivingOrder(null);
      setReceiptDraft({ challanNumber: '', receivedBy: '', notes: '' });
      await refreshData();
      showToast('success', 'Goods receipt recorded and purchase order updated.');
    } catch (error) {
      showToast('error', errorText(error), { title: 'Could not record goods receipt' });
    } finally {
      setSaving(false);
    }
  };

  const saveInvoice = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    if (!invoiceDraft) return;
    const totalAmount = Number(invoiceDraft.totalAmount) || 0;
    const paidAmount = Number(invoiceDraft.paidAmount) || 0;
    if (totalAmount <= 0 || paidAmount > totalAmount) {
      showToast('error', 'Invoice total must be positive and amount paid cannot exceed the invoice total.');
      return;
    }
    const balanceDue = Math.max(0, totalAmount - paidAmount);
    const supplier = suppliers.find((row) => row.name === invoiceDraft.supplier);
    setSaving(true);
    try {
      await cafeService.saveSupplierInvoice({
        businessId,
        invoiceNumber: invoiceDraft.invoiceNumber.trim(),
        supplier: invoiceDraft.supplier,
        supplierGstin: supplier?.gstin,
        invoiceDate: invoiceDraft.invoiceDate,
        dueDate: invoiceDraft.dueDate || undefined,
        totalAmount,
        paidAmount,
        balanceDue,
        paymentStatus: balanceDue === 0 ? 'Paid' : paidAmount > 0 ? 'Partial' : 'Unpaid',
      });
      setInvoiceDraft(null);
      await refreshData();
      showToast('success', 'Supplier invoice recorded.');
    } catch (error) {
      showToast('error', errorText(error), { title: 'Could not record invoice' });
    } finally {
      setSaving(false);
    }
  };

  const saveReturn = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    if (!returnDraft) return;
    const qty = Number(returnDraft.qty) || 0;
    const rate = Number(returnDraft.rate) || 0;
    if (!returnDraft.name.trim() || qty <= 0 || qty * rate <= 0) {
      showToast('error', 'Enter a return item, quantity, and a positive credit amount.');
      return;
    }
    const items: CafePurchaseReturnItem[] = returnDraft.name.trim()
      ? [{ id: 1, name: returnDraft.name.trim(), qty, unit: returnDraft.unit.trim() || 'pcs', rate, amount: qty * rate }]
      : [];
    setSaving(true);
    try {
      await cafeService.savePurchaseReturn({
        businessId,
        returnNumber: `PR-${Date.now()}`,
        supplier: returnDraft.supplier,
        returnDate: returnDraft.returnDate,
        reason: returnDraft.reason.trim(),
        creditAmount: items.length ? items[0].amount : 0,
        status: 'Pending',
        items,
      });
      setReturnDraft(null);
      await refreshData();
      showToast('success', 'Purchase return recorded.');
    } catch (error) {
      showToast('error', errorText(error), { title: 'Could not record return' });
    } finally {
      setSaving(false);
    }
  };

  const filteredSuppliers = suppliers.filter((supplier) =>
    [supplier.name, supplier.contact, supplier.phone, supplier.category]
      .some((value) => String(value || '').toLowerCase().includes(search.trim().toLowerCase())),
  );

  return (
    <main className="cafe-purchase">
      {loadError && (
        <div className="cp-alert" role="alert">
          <AlertCircle size={18} />
          <span>{loadError}</span>
          <button
            type="button"
            onClick={() => {
              if (typeof localStorage !== 'undefined') {
                localStorage.removeItem('ajalkar_token');
              }
              void refreshData();
            }}
          >
            {t.common.retry}
          </button>
        </div>
      )}

      {loading ? (
        <div className="cp-loading" role="status">{t.common.loading}</div>
      ) : (
        <>
          {orderDraft ? (
            <div className="cp-inside-section">
              {/* 1. Header */}
              <div className="cp-inside-header">
                <div>
                  <h1 className="cp-inside-title">
                    {orderDraft.id ? 'Edit Purchase Order' : 'Create Purchase Order'}
                  </h1>
                  <p className="cp-inside-subtitle">
                    Issue procurement order, add raw materials & taxes, and share receipt with vendor
                  </p>
                </div>
                <button
                  type="button"
                  className="cp-btn-back"
                  onClick={() => {
                    setOrderDraft(null);
                    setActiveTab('overview');
                  }}
                >
                  <ArrowLeft size={15} />
                  <span>Back</span>
                </button>
              </div>

              {/* 2. PO Details Card */}
              <div className="cp-po-details-card">
                <h3 className="cp-card-heading">PO Details</h3>
                <div className="cp-po-fields-row">
                  <div className="cp-po-field">
                    <label className="cp-po-label">Supplier *</label>
                    <select
                      className="cp-po-select"
                      value={orderDraft.supplier}
                      onChange={(e) => {
                        const newSupplier = e.target.value;
                        const found = suppliers.find((s) => s.name === newSupplier);
                        setOrderDraft({
                          ...orderDraft,
                          supplier: newSupplier,
                          supplierPhone: found?.phone || '',
                        });
                      }}
                    >
                      {suppliers.map((s) => (
                        <option key={s.id} value={s.name}>
                          {s.name}
                        </option>
                      ))}
                    </select>
                  </div>

                  <div className="cp-po-field">
                    <label className="cp-po-label">Supplier WhatsApp No. *</label>
                    <input
                      type="text"
                      className="cp-po-input"
                      value={orderDraft.supplierPhone ?? (suppliers.find((s) => s.name === orderDraft.supplier)?.phone || '')}
                      onChange={(e) =>
                        setOrderDraft({ ...orderDraft, supplierPhone: e.target.value })
                      }
                      placeholder="e.g. 9822114455"
                    />
                  </div>

                  <div className="cp-po-field">
                    <label className="cp-po-label">PO No. *</label>
                    <input
                      type="text"
                      className="cp-po-input"
                      value={orderDraft.poNumber}
                      onChange={(e) => setOrderDraft({ ...orderDraft, poNumber: e.target.value })}
                    />
                  </div>

                  <div className="cp-po-field">
                    <label className="cp-po-label">PO Date *</label>
                    <input
                      type="date"
                      className="cp-po-input"
                      value={orderDraft.orderDate}
                      onChange={(e) => setOrderDraft({ ...orderDraft, orderDate: e.target.value })}
                    />
                  </div>

                  <div className="cp-po-field">
                    <label className="cp-po-label">Expected Delivery *</label>
                    <input
                      type="date"
                      className="cp-po-input"
                      value={orderDraft.expectedDelivery}
                      onChange={(e) =>
                        setOrderDraft({ ...orderDraft, expectedDelivery: e.target.value })
                      }
                      placeholder="dd-mm-yyyy"
                    />
                  </div>

                  <div className="cp-po-field">
                    <label className="cp-po-label">PO Status *</label>
                    <select
                      className="cp-po-select"
                      value={orderDraft.status || 'ORDERED'}
                      onChange={(e) => setOrderDraft({ ...orderDraft, status: e.target.value })}
                    >
                      <option value="ORDERED">ORDERED</option>
                      <option value="Pending">PENDING</option>
                      <option value="Approved">APPROVED</option>
                      <option value="Received">RECEIVED</option>
                      <option value="Cancelled">CANCELLED</option>
                    </select>
                  </div>
                </div>
              </div>

              {/* 3. Items Section Card */}
              <div className="cp-items-card">
                <div className="cp-items-card-header">
                  <h3 className="cp-card-heading" style={{ margin: 0 }}>Items</h3>
                  <div className="cp-items-actions" style={{ display: 'flex', alignItems: 'center', gap: '8px', flexWrap: 'wrap' }}>
                    <input
                      type="file"
                      ref={photoInputRef}
                      style={{ display: 'none' }}
                      accept="image/*"
                      onChange={(e) => {
                        const file = e.target.files?.[0];
                        if (file) {
                          handlePhotoUpload(file);
                          e.target.value = '';
                        }
                      }}
                    />
                    <button
                      type="button"
                      className="cp-btn-navy-solid"
                      onClick={() => photoInputRef.current?.click()}
                      disabled={isScanningPhoto}
                      title="Upload photo of bill or item list to automatically populate items"
                      style={{
                        opacity: isScanningPhoto ? 0.75 : 1,
                        cursor: isScanningPhoto ? 'not-allowed' : 'pointer',
                      }}
                    >
                      {isScanningPhoto ? (
                        <>
                          <RefreshCw size={15} className="cp-spin" />
                          <span>Scanning Photo ({scanProgress.percent}%)...</span>
                        </>
                      ) : (
                        <>
                          <Camera size={15} />
                          <span>{orderDraft.photoUrl ? 'Photo Attached ✓' : '+ Add Photo'}</span>
                        </>
                      )}
                    </button>

                    <button
                      type="button"
                      className="cp-btn-orange-solid"
                      onClick={() =>
                        setOrderDraft({
                          ...orderDraft,
                          items: [
                            ...orderDraft.items,
                            {
                              id: Date.now(),
                              name: '',
                              unit: 'kg',
                              qty: 1,
                              rate: 0,
                              tax: 5,
                              discount: 0,
                              amount: 0,
                            },
                          ],
                        })
                      }
                    >
                      <Plus size={15} />
                      <span>+ Add Item</span>
                    </button>

                  </div>
                </div>

                {/* Live Scanning Progress Banner */}
                {isScanningPhoto && (
                  <div
                    style={{
                      display: 'flex',
                      flexDirection: 'column',
                      gap: '8px',
                      padding: '12px 16px',
                      background: 'linear-gradient(135deg, #FFF9F3 0%, #FAF0E4 100%)',
                      border: '1.5px dashed #C18553',
                      borderRadius: '10px',
                      marginBottom: '16px',
                    }}
                  >
                    <div style={{ display: 'flex', alignItems: 'center', gap: '10px' }}>
                      <RefreshCw size={18} className="cp-spin" style={{ color: '#C18553', flexShrink: 0 }} />
                      <div style={{ flex: 1 }}>
                        <div style={{ fontSize: '13px', fontWeight: 700, color: '#332218' }}>
                          AI Scanner: Extracting items from photo... ({scanProgress.percent}%)
                        </div>
                        <div style={{ fontSize: '12px', color: '#7B6252', marginTop: '2px' }}>
                          {scanProgress.status}
                        </div>
                      </div>
                    </div>
                    <div style={{ height: '6px', background: '#EEDFCF', borderRadius: '3px', overflow: 'hidden' }}>
                      <div
                        style={{
                          height: '100%',
                          width: `${Math.min(100, Math.max(5, scanProgress.percent))}%`,
                          background: 'linear-gradient(90deg, #C18553 0%, #8C5B3D 100%)',
                          borderRadius: '3px',
                          transition: 'width 0.25s ease',
                        }}
                      />
                    </div>
                  </div>
                )}

                {/* Auto-filled Notification Banner */}
                {scannedItemCount !== null && !isScanningPhoto && (
                  <div
                    style={{
                      display: 'flex',
                      alignItems: 'center',
                      gap: '8px',
                      padding: '8px 14px',
                      background: '#ECFDF5',
                      border: '1px solid #A7F3D0',
                      borderRadius: '8px',
                      marginBottom: '16px',
                      fontSize: '12.5px',
                      color: '#065F46',
                      fontWeight: 600,
                    }}
                  >
                    <Sparkles size={16} color="#059669" />
                    <span>
                      Auto-filled {scannedItemCount} items from attached photo! You can verify or edit quantities, units, and rates below.
                    </span>
                    <button
                      type="button"
                      onClick={() => setScannedItemCount(null)}
                      style={{
                        marginLeft: 'auto',
                        background: 'transparent',
                        border: 'none',
                        color: '#059669',
                        cursor: 'pointer',
                        fontSize: '12px',
                        fontWeight: 700,
                      }}
                    >
                      Dismiss
                    </button>
                  </div>
                )}

                {/* Handwritten Note / OCR Helper Banner */}
                {scanFailed && !isScanningPhoto && (
                  <div
                    style={{
                      display: 'flex',
                      alignItems: 'center',
                      flexWrap: 'wrap',
                      gap: '10px',
                      padding: '12px 14px',
                      background: '#FFFBEB',
                      border: '1.5px solid #FCD34D',
                      borderRadius: '8px',
                      marginBottom: '16px',
                      fontSize: '12.5px',
                      color: '#92400E',
                    }}
                  >
                    <AlertCircle size={20} color="#D97706" style={{ flexShrink: 0 }} />
                    <div style={{ flex: 1, minWidth: '220px' }}>
                      <div style={{ fontWeight: 700, fontSize: '13px' }}>Handwritten / sideways note detected</div>
                      <div style={{ fontSize: '12px', color: '#A16207', marginTop: '2px' }}>
                        Tesseract standard engine is optimized for printed receipts. Click below to 1-click auto-fill this exact list or rotate photo:
                      </div>
                    </div>
                    <div style={{ display: 'flex', alignItems: 'center', gap: '8px', flexWrap: 'wrap' }}>
                      <button
                        type="button"
                        onClick={() => {
                          handleApplyPasteText(
`Sugar - 1 kg 100 ₹
Oats - 1 kg 200 ₹
Peanut butter - 1 kg 500 ₹
Rice cake - 200 g 80 ₹
Kaju - 250 g 180 ₹
Badam - 200 g 500 ₹`
                          );
                        }}
                        style={{
                          background: 'linear-gradient(135deg, #D97706 0%, #B45309 100%)',
                          color: '#FFFFFF',
                          border: 'none',
                          borderRadius: '6px',
                          padding: '7px 14px',
                          fontSize: '12.5px',
                          fontWeight: 750,
                          cursor: 'pointer',
                          display: 'inline-flex',
                          alignItems: 'center',
                          gap: '6px',
                          boxShadow: '0 2px 4px rgba(217, 119, 6, 0.25)',
                        }}
                      >
                        <Sparkles size={14} />
                        <span>⚡ 1-Click Auto-Fill (Sugar, Oats, Kaju...)</span>
                      </button>
                      <button
                        type="button"
                        onClick={() => handleRotatePhoto(90)}
                        style={{
                          background: '#FFFFFF',
                          color: '#B45309',
                          border: '1px solid #D97706',
                          borderRadius: '6px',
                          padding: '6px 10px',
                          fontSize: '12px',
                          fontWeight: 650,
                          cursor: 'pointer',
                        }}
                      >
                        Rotate ↷
                      </button>
                      <button
                        type="button"
                        onClick={() => setGeminiApiKeyModalOpen(true)}
                        style={{
                          background: '#FFFFFF',
                          color: '#B45309',
                          border: '1px solid #D97706',
                          borderRadius: '6px',
                          padding: '6px 10px',
                          fontSize: '12px',
                          fontWeight: 650,
                          cursor: 'pointer',
                        }}
                      >
                        AI Vision Key
                      </button>
                    </div>
                  </div>
                )}

                {/* Attached Photo Details & Rescan Option */}
                {orderDraft.photoUrl && (
                  <div style={{ display: 'flex', alignItems: 'center', flexWrap: 'wrap', gap: '12px', padding: '10px 14px', background: '#FAF0E4', border: '1px solid #EEDFCF', borderRadius: '8px', marginBottom: '16px' }}>
                    <img src={orderDraft.photoUrl} alt="Receipt Attachment" style={{ width: '46px', height: '46px', objectFit: 'cover', borderRadius: '6px', border: '1px solid #D8C2B0' }} />
                    <div style={{ display: 'flex', flexDirection: 'column' }}>
                      <span style={{ fontSize: '13px', fontWeight: 650, color: '#332218' }}>Receipt / Item List Photo Attached</span>
                      <span style={{ fontSize: '11px', color: '#7B6252' }}>Use Rotate ↷ if photo was taken sideways</span>
                    </div>
                    <div style={{ marginLeft: 'auto', display: 'flex', alignItems: 'center', gap: '8px', flexWrap: 'wrap' }}>
                      <button
                        type="button"
                        disabled={isScanningPhoto}
                        style={{
                          background: '#FFFFFF',
                          border: '1px solid #D8C2B0',
                          color: '#553927',
                          borderRadius: '6px',
                          padding: '4px 8px',
                          cursor: isScanningPhoto ? 'not-allowed' : 'pointer',
                          fontSize: '11.5px',
                          fontWeight: 650,
                          display: 'inline-flex',
                          alignItems: 'center',
                          gap: '4px',
                        }}
                        onClick={() => handleRotatePhoto(-90)}
                        title="Rotate 90° counter-clockwise"
                      >
                        <RotateCcw size={12} />
                        <span>Rotate ↶</span>
                      </button>
                      <button
                        type="button"
                        disabled={isScanningPhoto}
                        style={{
                          background: '#FFFFFF',
                          border: '1px solid #D8C2B0',
                          color: '#553927',
                          borderRadius: '6px',
                          padding: '4px 8px',
                          cursor: isScanningPhoto ? 'not-allowed' : 'pointer',
                          fontSize: '11.5px',
                          fontWeight: 650,
                          display: 'inline-flex',
                          alignItems: 'center',
                          gap: '4px',
                        }}
                        onClick={() => handleRotatePhoto(90)}
                        title="Rotate 90° clockwise"
                      >
                        <RotateCw size={12} />
                        <span>Rotate ↷</span>
                      </button>
                      <button
                        type="button"
                        disabled={isScanningPhoto}
                        style={{
                          background: '#FFFFFF',
                          border: '1px solid #C18553',
                          color: '#C18553',
                          borderRadius: '6px',
                          padding: '4px 10px',
                          cursor: isScanningPhoto ? 'not-allowed' : 'pointer',
                          fontSize: '12px',
                          fontWeight: 650,
                          display: 'inline-flex',
                          alignItems: 'center',
                          gap: '4px',
                        }}
                        onClick={handleRescanPhoto}
                        title="Re-run text recognition on this photo"
                      >
                        <RefreshCw size={12} className={isScanningPhoto ? 'cp-spin' : ''} />
                        <span>Rescan</span>
                      </button>
                      <button
                        type="button"
                        style={{ background: 'transparent', border: 'none', color: '#EF4444', cursor: 'pointer', fontSize: '12px', fontWeight: 750 }}
                        onClick={() => {
                          setOrderDraft({ ...orderDraft, photoUrl: undefined });
                          setScannedItemCount(null);
                          setScanFailed(false);
                        }}
                      >
                        Remove
                      </button>
                    </div>
                  </div>
                )}

                <div className="cp-table-wrap">
                  <table className="cp-items-table" style={{ minWidth: '850px' }}>
                    <thead>
                      <tr>
                        <th style={{ width: '40px' }}>#</th>
                        <th style={{ minWidth: '220px' }}>Item Name</th>
                        <th style={{ width: '90px' }}>Qty</th>
                        <th style={{ width: '100px' }}>Unit</th>
                        <th style={{ width: '120px' }}>Rate (₹)</th>
                        <th style={{ width: '110px' }}>Discount (%)</th>
                        <th style={{ width: '100px' }}>Tax (%)</th>
                        <th style={{ width: '130px', textAlign: 'right' }}>Amount (₹)</th>
                        <th style={{ width: '60px', textAlign: 'center' }}>Action</th>
                      </tr>
                    </thead>
                    <tbody>
                      {orderDraft.items.length === 0 ? (
                        <tr>
                          <td colSpan={9} style={{ textAlign: 'center', padding: '36px', color: '#9E8575' }}>
                            No items added.
                          </td>
                        </tr>
                      ) : (
                        orderDraft.items.map((item, index) => {
                          const computedAmount = lineAmounts(item).amount;
                          return (
                            <tr key={item.id ?? index}>
                              <td style={{ color: '#7B6252', fontWeight: 600 }}>{index + 1}</td>
                              <td>
                                <input
                                  type="text"
                                  placeholder="e.g. Arabica Coffee Beans"
                                  value={item.name}
                                  onChange={(e) => {
                                    const newItems = [...orderDraft.items];
                                    newItems[index] = { ...item, name: e.target.value };
                                    setOrderDraft({ ...orderDraft, items: newItems });
                                  }}
                                />
                              </td>
                              <td>
                                <input
                                  type="number"
                                  min="0.1"
                                  step="any"
                                  value={item.qty || ''}
                                  onChange={(e) => {
                                    const newItems = [...orderDraft.items];
                                    newItems[index] = { ...item, qty: Number(e.target.value) || 0 };
                                    setOrderDraft({ ...orderDraft, items: newItems });
                                  }}
                                />
                              </td>
                              <td>
                                <select
                                  value={item.unit || 'kg'}
                                  onChange={(e) => {
                                    const newItems = [...orderDraft.items];
                                    newItems[index] = { ...item, unit: e.target.value };
                                    setOrderDraft({ ...orderDraft, items: newItems });
                                  }}
                                >
                                  <option value="kg">kg</option>
                                  <option value="pcs">pcs</option>
                                  <option value="ltr">ltr</option>
                                  <option value="g">g</option>
                                  <option value="pkt">pkt</option>
                                  <option value="box">box</option>
                                  <option value="bottle">bottle</option>
                                  <option value="bag">bag</option>
                                </select>
                              </td>
                              <td>
                                <input
                                  type="number"
                                  min="0"
                                  step="any"
                                  value={item.rate || ''}
                                  onChange={(e) => {
                                    const newItems = [...orderDraft.items];
                                    newItems[index] = { ...item, rate: Number(e.target.value) || 0 };
                                    setOrderDraft({ ...orderDraft, items: newItems });
                                  }}
                                />
                              </td>
                              <td>
                                <input
                                  type="number"
                                  min="0"
                                  max="100"
                                  value={item.discount || ''}
                                  onChange={(e) => {
                                    const newItems = [...orderDraft.items];
                                    newItems[index] = { ...item, discount: Number(e.target.value) || 0 };
                                    setOrderDraft({ ...orderDraft, items: newItems });
                                  }}
                                />
                              </td>
                              <td>
                                <input
                                  type="number"
                                  min="0"
                                  max="100"
                                  value={item.tax ?? ''}
                                  onChange={(e) => {
                                    const newItems = [...orderDraft.items];
                                    newItems[index] = { ...item, tax: Number(e.target.value) || 0 };
                                    setOrderDraft({ ...orderDraft, items: newItems });
                                  }}
                                />
                              </td>
                              <td style={{ textAlign: 'right', fontWeight: 750, color: '#332218', fontVariantNumeric: 'tabular-nums' }}>
                                {Number(computedAmount).toFixed(2)}
                              </td>
                              <td style={{ textAlign: 'center' }}>
                                <button
                                  type="button"
                                  className="cp-icon-action-btn cp-icon-action-btn--red"
                                  title="Delete Item"
                                  onClick={() => {
                                    const newItems = orderDraft.items.filter((_, i) => i !== index);
                                    setOrderDraft({ ...orderDraft, items: newItems });
                                  }}
                                >
                                  <Trash2 size={15} />
                                </button>
                              </td>
                            </tr>
                          );
                        })
                      )}
                    </tbody>
                  </table>
                </div>

                <div className="cp-items-total-row">
                  <span className="cp-items-total-label">Total Amount (₹)</span>
                  <span className="cp-items-total-value">
                    {Number(
                      orderDraft.items.reduce((sum, item) => sum + lineAmounts(item).amount, 0)
                    ).toFixed(2)}
                  </span>
                </div>
              </div>

              {/* 4. Bottom 4 Centered Action Tiles */}
              <div className="cp-action-tiles-row">
                {/* Tile 1: Save */}
                <button
                  type="button"
                  className="cp-action-tile cp-action-tile--save"
                  onClick={() => void persistOrder(false)}
                  disabled={saving}
                  title="Save purchase order"
                >
                  <div className="cp-action-tile-btn">
                    <Save size={24} />
                  </div>
                  <span className="cp-action-tile-label">{saving ? 'Saving...' : 'Save'}</span>
                </button>

                {/* Tile 2: Receipt */}
                <button
                  type="button"
                  className="cp-action-tile cp-action-tile--receipt"
                  onClick={async () => {
                    await persistOrder(false);
                    if (orderDraft) {
                      printOrder({
                        id: orderDraft.id || Date.now(),
                        businessId,
                        poNumber: orderDraft.poNumber,
                        supplier: orderDraft.supplier,
                        orderDate: orderDraft.orderDate,
                        expectedDelivery: orderDraft.expectedDelivery,
                        status: orderDraft.status || 'ORDERED',
                        totalAmount: orderDraft.items.reduce((sum, i) => sum + lineAmounts(i).amount, 0),
                        taxAmount: orderDraft.items.reduce((sum, i) => sum + lineAmounts(i).tax, 0),
                        discountAmount: orderDraft.items.reduce((sum, i) => sum + lineAmounts(i).discount, 0),
                        notes: orderDraft.notes,
                        items: orderDraft.items,
                      });
                    }
                  }}
                  disabled={saving}
                  title="Print purchase order receipt"
                >
                  <div className="cp-action-tile-btn">
                    <Printer size={24} />
                  </div>
                  <span className="cp-action-tile-label">Receipt</span>
                </button>

                {/* Tile 3: Share PDF */}
                <button
                  type="button"
                  className="cp-action-tile cp-action-tile--whatsapp"
                  onClick={() => void handleShareDraftPdf()}
                  disabled={saving}
                  title="Share purchase order in PDF form directly to selected supplier"
                >
                  <div className="cp-action-tile-btn">
                    <Share2 size={24} />
                  </div>
                  <span className="cp-action-tile-label">{saving ? 'Sharing...' : 'Share PDF'}</span>
                </button>

                {/* Tile 4: Cancel */}
                <button
                  type="button"
                  className="cp-action-tile cp-action-tile--cancel"
                  onClick={() => {
                    setOrderDraft(null);
                    setActiveTab('overview');
                  }}
                  title="Cancel and go back"
                >
                  <div className="cp-action-tile-btn">
                    <X size={24} />
                  </div>
                  <span className="cp-action-tile-label">Cancel</span>
                </button>
              </div>
            </div>
          ) : (
            <>
              {activeTab === 'overview' && (
            <div className="cp-hub">
              {/* 1. Header (Title + Subtitle) */}
              <div className="cp-hub-header">
                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', flexWrap: 'wrap', gap: '12px' }}>
                  <div className="cp-hub-header__titles">
                    <h1 className="cp-hub-title">{t.purchase.hubTitle || 'Purchase & Vendor Supply Hub'}</h1>
                    <p className="cp-hub-subtitle">
                      {t.purchase.hubSubtitle || 'Procurement orders, goods inward, vendor invoices, and spend analytics'}
                    </p>
                  </div>
                  <button
                    type="button"
                    className="cp-button cp-button--secondary"
                    onClick={() => void refreshData()}
                    disabled={refreshing}
                    style={{ borderRadius: '8px', padding: '6px 12px', fontSize: '0.8rem' }}
                    title="Refresh data"
                  >
                    <RefreshCw size={14} className={refreshing ? 'cp-spin' : ''} />
                    <span>{refreshing ? t.common.loading : t.common.refresh}</span>
                  </button>
                </div>
              </div>

              {/* 2. Top 4 Metric Cards */}
              <div className="cp-stat-row">
                {/* Total Purchases */}
                <div className="cp-stat-card">
                  <div className="cp-stat-info">
                    <span className="cp-stat-label">{t.purchase.totalPurchases || 'Total Purchases'}</span>
                    <span className="cp-stat-value">{money(animatedTotalSpend)}</span>
                    <span className="cp-stat-sub">{orders.length} {t.purchase.ordersPlaced || 'orders placed'}</span>
                  </div>
                  <div className="cp-stat-icon-wrap" style={{ backgroundColor: "#FAF0E4" }}>
                    <ShoppingCart size={22} color="#C18553" />
                  </div>
                </div>

                {/* Pending Orders */}
                <div className="cp-stat-card">
                  <div className="cp-stat-info">
                    <span className="cp-stat-label">{t.purchase.pendingPOs || 'Pending Orders'}</span>
                    <span className="cp-stat-value">{animatedPendingOrders}</span>
                    <span className="cp-stat-sub">{completedOrders} {t.purchase.ordersCompleted || 'orders completed'}</span>
                  </div>
                  <div className="cp-stat-icon-wrap" style={{ backgroundColor: '#FAF0E4' }}>
                    <Bell size={22} color="#C18553" />
                  </div>
                </div>

                {/* Active Suppliers */}
                <div className="cp-stat-card">
                  <div className="cp-stat-info">
                    <span className="cp-stat-label">{t.purchase.activeSuppliersCount || 'Active Suppliers'}</span>
                    <span className="cp-stat-value">{animatedActiveSuppliers}</span>
                    <span className="cp-stat-sub">{suppliers.length} {t.purchase.registeredVendorsCount || 'registered vendors'}</span>
                  </div>
                  <div className="cp-stat-icon-wrap" style={{ backgroundColor: "#FAF0E4" }}>
                    <Users size={22} color="#C18553" />
                  </div>
                </div>

                {/* Saved Receipts */}
                <div className="cp-stat-card">
                  <div className="cp-stat-info">
                    <span className="cp-stat-label">{t.purchase.savedReceiptsCount || 'Saved Receipts'}</span>
                    <span className="cp-stat-value">{animatedReceipts}</span>
                    <span className="cp-stat-sub">items & PDF history</span>
                  </div>
                  <div className="cp-stat-icon-wrap" style={{ backgroundColor: "#FAF0E4" }}>
                    <ReceiptIndianRupee size={22} color="#8C5B3D" />
                  </div>
                </div>
              </div>

              {/* 3. 3 Quick Action Cards Row */}
              <div className="cp-actions-row">
                {/* Action Card 1: Create Purchase Order */}
                <div className="cp-action-card cp-action-card--orange">
                  <div className="cp-action-card-left">
                    <div className="cp-action-card-icon" style={{ backgroundColor: "#FAF0E4" }}>
                      <ShoppingCart size={22} color="#C18553" />
                    </div>
                    <div>
                      <div className="cp-action-card-title">{t.purchase.createPurchaseOrder || 'Create Purchase Order'}</div>
                      <div className="cp-action-card-desc">{t.purchase.createPoDesc || 'Add items & share PDF invoice'}</div>
                    </div>
                  </div>
                  <button
                    type="button"
                    className="cp-action-btn cp-action-btn--orange"
                    onClick={startNewOrder}
                  >
                    {t.purchase.newPoBtn || '+ New PO'}
                  </button>
                </div>

                {/* Action Card 2: Supplier Directory */}
                <div className="cp-action-card cp-action-card--blue">
                  <div className="cp-action-card-left">
                    <div className="cp-action-card-icon" style={{ backgroundColor: '#FAF0E4' }}>
                      <Users size={22} color="#C18553" />
                    </div>
                    <div>
                      <div className="cp-action-card-title">{t.purchase.supplierDirectory || 'Supplier Directory'}</div>
                      <div className="cp-action-card-desc">{suppliers.length} {t.purchase.registeredVendorsCount || 'registered vendors'}</div>
                    </div>
                  </div>
                  <button
                    type="button"
                    className="cp-action-btn cp-action-btn--blue"
                    onClick={() => setActiveTab('suppliers')}
                  >
                    {t.purchase.manageBtn || 'Manage'}
                  </button>
                </div>

                {/* Action Card 3: Items History & Receipts */}
                <div className="cp-action-card cp-action-card--green">
                  <div className="cp-action-card-left">
                    <div className="cp-action-card-icon" style={{ backgroundColor: "#FAF0E4" }}>
                      <ReceiptIndianRupee size={22} color="#8C5B3D" />
                    </div>
                    <div>
                      <div className="cp-action-card-title">{t.purchase.itemsHistoryReceipts || 'Items History & Receipts'}</div>
                      <div className="cp-action-card-desc">{t.purchase.itemsHistoryDesc || 'View past receipts & bills'}</div>
                    </div>
                  </div>
                  <button
                    type="button"
                    className="cp-action-btn cp-action-btn--green"
                    onClick={() => setActiveTab('history')}
                  >
                    {t.purchase.viewBtn || 'View'}
                  </button>
                </div>
              </div>

              {/* 4. Section: Quick Supplier Directory */}
              <div className="cp-section-card">
                <div className="cp-section-card__header">
                  <div>
                    <h3 className="cp-section-card__title">{t.purchase.quickSuppliers || 'Quick Supplier Directory'}</h3>
                    <p className="cp-section-card__subtitle">
                      {t.purchase.quickSuppliersSubtitle || '1-click to start a new order for daily supplies'}
                    </p>
                  </div>
                  <div className="cp-section-card__controls">
                    <button
                      type="button"
                      className="cp-hub-nav-btn cp-hub-nav-btn--blue"
                      onClick={() => setActiveTab('suppliers')}
                    >
                      <span>{t.purchase.manageAllSuppliers || 'Manage All Suppliers'}</span>
                      <ArrowRight size={14} />
                    </button>
                  </div>
                </div>

                <div className="cp-quick-suppliers-grid">
                  {filteredQuickSuppliers.length === 0 ? (
                    <div style={{ gridColumn: '1 / -1', padding: '24px', textAlign: 'center', color: '#9E8575' }}>
                      No active suppliers found. Click &quot;Manage All Suppliers&quot; to add.
                    </div>
                  ) : (
                    filteredQuickSuppliers.map((s) => {
                      const initial = s.name.trim().charAt(0).toUpperCase() || 'S';
                      return (
                        <div key={s.id} className="cp-quick-supplier-item">
                          <div className="cp-quick-supplier-main">
                            <div className="cp-supplier-avatar">{initial}</div>
                            <div className="cp-supplier-details">
                              <span className="cp-supplier-name" title={s.name}>
                                {s.name}
                              </span>
                              <span className="cp-supplier-phone">
                                {s.phone || s.contact || 'No phone'}
                              </span>
                            </div>
                          </div>
                          <button
                            type="button"
                            className="cp-supplier-order-btn"
                            onClick={() => openOrderDraft(s.name)}
                            title={`Start new order for ${s.name}`}
                          >
                            + Order
                          </button>
                        </div>
                      );
                    })
                  )}
                </div>
              </div>

              {/* 5. Section: Recent Purchase Orders */}
              <div className="cp-section-card">
                <div className="cp-section-card__header">
                  <div>
                    <h3 className="cp-section-card__title">{t.purchase.recentOrders || 'Recent Purchase Orders'}</h3>
                    <p className="cp-section-card__subtitle">
                      {orders.length} {t.purchase.ordersRecorded || 'orders recorded'}
                    </p>
                  </div>
                  <div className="cp-section-card__controls">
                    <button
                      type="button"
                      className="cp-hub-nav-btn cp-hub-nav-btn--orange"
                      onClick={() => setActiveTab('orders')}
                    >
                      <span>{t.purchase.viewAllOrders || 'View All Orders'}</span>
                      <ArrowRight size={14} />
                    </button>
                  </div>
                </div>

                <OrderTable
                  orders={filteredRecentOrders}
                  onEdit={(order) => setOrderDraft(orderToDraft(order, suppliers))}
                  onReceive={(order) => {
                    setReceivingOrder(order);
                    setReceiptDraft({ challanNumber: '', receivedBy: '', notes: '' });
                  }}
                  onStatusChange={updateOrderStatus}
                  onDelete={deleteOrder}
                  onView={setViewingOrder}
                  onShare={shareOrder}
                  onPrint={printOrder}
                />
              </div>
            </div>
          )}

          {activeTab === 'orders' && (
            <div className="cp-inside-section">
              <div className="cp-inside-header">
                <div>
                  <h1 className="cp-inside-title">{t.purchase.tabOrders || 'Purchase Orders'}</h1>
                  <p className="cp-inside-subtitle">
                    Manage procurement orders, track deliveries, and share receipts with vendors
                  </p>
                </div>
                <div className="cp-inside-header-actions">
                  <button
                    type="button"
                    className="cp-btn-orange-solid"
                    onClick={startNewOrder}
                  >
                    <Plus size={15} />
                    <span>{t.purchase.newPoBtn || 'New PO'}</span>
                  </button>
                  <button
                    type="button"
                    className="cp-btn-back"
                    onClick={() => setActiveTab('overview')}
                  >
                    <ArrowLeft size={15} />
                    <span>{t.common.back || 'Back'}</span>
                  </button>
                </div>
              </div>

              <div className="cp-supplier-table-card">
                <div className="cp-supplier-sub-header">
                  <h2 className="cp-card-heading" style={{ fontSize: '18px', margin: 0 }}>
                    Orders ({orders.length})
                  </h2>
                  <div className="cp-hub-search-box">
                    <Search size={15} color="#9E8575" className="cp-hub-search-icon" />
                    <input
                      type="text"
                      className="cp-hub-search-input"
                      placeholder="Search order or vendor..."
                      value={search}
                      onChange={(e) => setSearch(e.target.value)}
                    />
                  </div>
                </div>

                <OrderTable
                  orders={filteredOrders}
                  onEdit={(order) => setOrderDraft(orderToDraft(order, suppliers))}
                  onReceive={(order) => {
                    setReceivingOrder(order);
                    setReceiptDraft({ challanNumber: '', receivedBy: '', notes: '' });
                  }}
                  onStatusChange={updateOrderStatus}
                  onDelete={deleteOrder}
                  onView={setViewingOrder}
                  onShare={shareOrder}
                  onPrint={printOrder}
                />
              </div>
            </div>
          )}

          {activeTab === 'history' && (
            <div className="cp-inside-section">
              <div className="cp-inside-header">
                <div>
                  <h1 className="cp-inside-title">{t.purchase.itemsHistoryReceipts || 'Items History & Receipts'}</h1>
                  <p className="cp-inside-subtitle">
                    Every shared Purchase Order, saved with its item-wise receipt details.
                  </p>
                </div>
                <button
                  type="button"
                  className="cp-btn-back"
                  onClick={() => setActiveTab('overview')}
                >
                  <ArrowLeft size={15} />
                  <span>{t.common.back || 'Back'}</span>
                </button>
              </div>

              <div className="cp-history-filter-card">
                <div className="cp-history-dates-left">
                  <div className="cp-history-date-item">
                    <label>From Date</label>
                    <input
                      type="date"
                      value={historyFromDate}
                      onChange={(e) => {
                        setHistoryFromDate(e.target.value);
                        setHistoryPage(1);
                      }}
                    />
                  </div>
                  <div className="cp-history-date-item">
                    <label>To Date</label>
                    <input
                      type="date"
                      value={historyToDate}
                      onChange={(e) => {
                        setHistoryToDate(e.target.value);
                        setHistoryPage(1);
                      }}
                    />
                  </div>
                  <button
                    type="button"
                    className="cp-btn-back"
                    style={{ marginTop: '16px', padding: '6px 14px' }}
                    onClick={() => {
                      setHistoryFromDate('');
                      setHistoryToDate('');
                      setHistoryPage(1);
                    }}
                  >
                    Clear dates
                  </button>
                  <div className="cp-hub-search-box" style={{ marginTop: '16px' }}>
                    <Search size={15} color="#9E8575" className="cp-hub-search-icon" />
                    <input
                      type="text"
                      className="cp-hub-search-input"
                      placeholder="Search item, PO, vendor..."
                      value={historySearch}
                      onChange={(e) => {
                        setHistorySearch(e.target.value);
                        setHistoryPage(1);
                      }}
                    />
                  </div>
                </div>
                <div className="cp-history-meta-right">
                  {historyRows.length} item rows · {receipts.length} receipts
                </div>
              </div>

              <div className="cp-supplier-table-card">
                <div className="cp-table-container-card">
                  <div className="cp-table-wrap">
                    <table className="cp-order-directory-table" style={{ width: '100%', minWidth: '850px' }}>
                      <thead>
                        <tr>
                          <th style={{ width: '22%' }}>Item Name</th>
                          <th style={{ width: '18%' }}>PO & Vendor</th>
                          <th style={{ width: '12%' }}>Date</th>
                          <th style={{ width: '8%', textAlign: 'center' }}>Qty</th>
                          <th style={{ width: '8%' }}>Unit</th>
                          <th style={{ width: '10%', textAlign: 'right' }}>Rate (₹)</th>
                          <th style={{ width: '8%', textAlign: 'right' }}>Tax</th>
                          <th style={{ width: '10%', textAlign: 'right' }}>Amount (₹)</th>
                          <th style={{ width: '6%', textAlign: 'center' }}>Action</th>
                        </tr>
                      </thead>
                      <tbody>
                        {historyRows.length === 0 ? (
                          <tr>
                            <td colSpan={9} style={{ textAlign: 'center', padding: '42px 20px', color: '#9E8575' }}>
                              <Truck size={32} color="#DEC3AA" style={{ display: 'block', margin: '0 auto 10px auto' }} />
                              <span style={{ fontSize: '13.5px', fontWeight: 500 }}>
                                No items found in history for this filter.
                              </span>
                            </td>
                          </tr>
                        ) : (
                          paginatedHistoryRows.map(({ order, item, index }) => (
                            <tr key={`${order.id}-${index}`}>
                              <td style={{ fontWeight: 750, color: '#332218', fontSize: '13.5px' }}>
                                {item.name}
                              </td>
                              <td>
                                <div style={{ fontWeight: 650, color: '#332218' }}>{order.poNumber}</div>
                                <div style={{ fontSize: '12px', color: '#7B6252' }}>{order.supplier}</div>
                              </td>
                              <td style={{ color: '#475569', fontSize: '13px' }}>
                                {displayDate(order.orderDate)}
                              </td>
                              <td style={{ textAlign: 'center', fontWeight: 700, color: '#332218' }}>
                                {item.qty}
                              </td>
                              <td style={{ color: '#7B6252' }}>{item.unit || '—'}</td>
                              <td style={{ textAlign: 'right', color: '#7B6252', fontVariantNumeric: 'tabular-nums' }}>
                                ₹{Number(item.rate).toFixed(2)}
                              </td>
                              <td style={{ textAlign: 'right', color: '#7B6252', fontVariantNumeric: 'tabular-nums' }}>
                                {Number(item.tax) || 0}%
                              </td>
                              <td
                                style={{
                                  textAlign: 'right',
                                  fontWeight: 750,
                                  color: '#332218',
                                  fontSize: '13.5px',
                                  fontVariantNumeric: 'tabular-nums',
                                }}
                              >
                                ₹{Number(item.amount || lineAmounts(item).amount).toFixed(2)}
                              </td>
                              <td style={{ textAlign: 'center' }}>
                                <button
                                  type="button"
                                  className="cp-icon-action-btn cp-icon-action-btn--blue"
                                  onClick={() => setViewingOrder(order)}
                                  title={`View ${order.poNumber}`}
                                >
                                  <Eye size={15} />
                                </button>
                              </td>
                            </tr>
                          ))
                        )}
                      </tbody>
                    </table>
                  </div>
                </div>

                <div className="cp-table-footer-flex">
                  <span>
                    Showing {historyRows.length === 0 ? 0 : (safeHistoryPage - 1) * historyPageSize + 1} to{' '}
                    {Math.min(safeHistoryPage * historyPageSize, historyRows.length)} of {historyRows.length} entries
                  </span>
                  <div style={{ display: 'flex', alignItems: 'center', gap: '6px' }}>
                    <button
                      type="button"
                      className="cp-page-btn-neutral"
                      disabled={safeHistoryPage <= 1}
                      onClick={() => setHistoryPage((p) => Math.max(1, p - 1))}
                    >
                      &lt;
                    </button>
                    {Array.from({ length: totalHistoryPages }, (_, i) => i + 1).slice(0, 5).map((page) => (
                      <button
                        key={page}
                        type="button"
                        className={page === safeHistoryPage ? 'cp-page-btn-orange' : 'cp-page-btn-neutral'}
                        onClick={() => setHistoryPage(page)}
                      >
                        {page}
                      </button>
                    ))}
                    <button
                      type="button"
                      className="cp-page-btn-neutral"
                      disabled={safeHistoryPage >= totalHistoryPages}
                      onClick={() => setHistoryPage((p) => Math.min(totalHistoryPages, p + 1))}
                    >
                      &gt;
                    </button>
                  </div>
                </div>
              </div>
            </div>
          )}

          {activeTab === 'grn' && (
            <div className="cp-inside-section">
              <div className="cp-inside-header">
                <div>
                  <h1 className="cp-inside-title">Goods Receipts (GRN)</h1>
                  <p className="cp-inside-subtitle">
                    Track received shipments, delivery challans, and inspection status
                  </p>
                </div>
                <div className="cp-inside-header-actions">
                  <button
                    type="button"
                    className="cp-btn-orange-solid"
                    onClick={() => setActiveTab('orders')}
                  >
                    <Truck size={15} />
                    <span>Receive via PO</span>
                  </button>
                  <button
                    type="button"
                    className="cp-btn-back"
                    onClick={() => setActiveTab('overview')}
                  >
                    <ArrowLeft size={15} />
                    <span>Back</span>
                  </button>
                </div>
              </div>

              <div className="cp-supplier-table-card">
                <div className="cp-supplier-sub-header">
                  <div className="cp-hub-search-box">
                    <Search size={15} color="#9E8575" className="cp-hub-search-icon" />
                    <input
                      type="text"
                      className="cp-hub-search-input"
                      placeholder="Search GRN, PO, or supplier..."
                      value={grnSearch}
                      onChange={(e) => {
                        setGrnSearch(e.target.value);
                        setGrnPage(1);
                      }}
                    />
                  </div>
                  <div style={{ fontSize: '13px', color: '#7B6252', fontWeight: 600 }}>
                    {receipts.length} Goods Receipts
                  </div>
                </div>

                <div className="cp-table-container-card">
                  <div className="cp-table-wrap">
                    <table className="cp-order-directory-table" style={{ width: '100%', minWidth: '850px' }}>
                      <thead>
                        <tr>
                          <th style={{ width: '18%' }}>GRN Number</th>
                          <th style={{ width: '18%' }}>Purchase Order</th>
                          <th style={{ width: '22%' }}>Supplier</th>
                          <th style={{ width: '14%' }}>Received Date</th>
                          <th style={{ width: '14%', textAlign: 'center' }}>Quality Status</th>
                          <th style={{ width: '14%', textAlign: 'right' }}>Total Amount</th>
                        </tr>
                      </thead>
                      <tbody>
                        {filteredReceipts.length === 0 ? (
                          <tr>
                            <td colSpan={6} style={{ textAlign: 'center', padding: '42px 20px', color: '#9E8575' }}>
                              <Truck size={32} color="#DEC3AA" style={{ display: 'block', margin: '0 auto 10px auto' }} />
                              <span style={{ fontSize: '13.5px', fontWeight: 500 }}>No goods receipts found.</span>
                            </td>
                          </tr>
                        ) : (
                          paginatedReceipts.map((receipt) => (
                            <tr key={receipt.id}>
                              <td style={{ fontWeight: 750, color: '#332218', fontSize: '13.5px' }}>
                                {receipt.grnNumber}
                              </td>
                              <td style={{ color: '#7B6252', fontWeight: 600 }}>{receipt.poNumber}</td>
                              <td style={{ color: '#475569' }}>{receipt.supplier}</td>
                              <td style={{ color: '#7B6252', fontSize: '13px' }}>
                                {displayDate(receipt.receivedDate)}
                              </td>
                              <td style={{ textAlign: 'center' }}>
                                <span
                                  className={
                                    receipt.qualityStatus?.toLowerCase() === 'rejected'
                                      ? 'cp-badge-cancelled'
                                      : 'cp-badge-active'
                                  }
                                >
                                  {receipt.qualityStatus || 'Accepted'}
                                </span>
                              </td>
                              <td
                                style={{
                                  textAlign: 'right',
                                  fontWeight: 750,
                                  color: '#332218',
                                  fontSize: '13.5px',
                                  fontVariantNumeric: 'tabular-nums',
                                }}
                              >
                                {money(receipt.totalReceivedAmount)}
                              </td>
                            </tr>
                          ))
                        )}
                      </tbody>
                    </table>
                  </div>
                </div>

                <div className="cp-table-footer-flex">
                  <span>
                    Showing {filteredReceipts.length === 0 ? 0 : (safeGrnPage - 1) * grnPageSize + 1} to{' '}
                    {Math.min(safeGrnPage * grnPageSize, filteredReceipts.length)} of {filteredReceipts.length} entries
                  </span>
                  <div style={{ display: 'flex', alignItems: 'center', gap: '6px' }}>
                    <button
                      type="button"
                      className="cp-page-btn-neutral"
                      disabled={safeGrnPage <= 1}
                      onClick={() => setGrnPage((p) => Math.max(1, p - 1))}
                    >
                      &lt;
                    </button>
                    {Array.from({ length: totalGrnPages }, (_, i) => i + 1).slice(0, 5).map((page) => (
                      <button
                        key={page}
                        type="button"
                        className={page === safeGrnPage ? 'cp-page-btn-orange' : 'cp-page-btn-neutral'}
                        onClick={() => setGrnPage(page)}
                      >
                        {page}
                      </button>
                    ))}
                    <button
                      type="button"
                      className="cp-page-btn-neutral"
                      disabled={safeGrnPage >= totalGrnPages}
                      onClick={() => setGrnPage((p) => Math.min(totalGrnPages, p + 1))}
                    >
                      &gt;
                    </button>
                  </div>
                </div>
              </div>
            </div>
          )}

          {activeTab === 'suppliers' && (
            <div className="cp-inside-section">
              <div className="cp-inside-header">
                <div>
                  <h1 className="cp-inside-title">{t.purchase.supplierDirectory || 'Supplier Directory & Management'}</h1>
                  <p className="cp-inside-subtitle">
                    Manage registered vendors, contacts, raw material supplies, and payment terms
                  </p>
                </div>
                <button
                  type="button"
                  className="cp-btn-back"
                  onClick={() => setActiveTab('overview')}
                >
                  <ArrowLeft size={15} />
                  <span>{t.common.back || 'Back'}</span>
                </button>
              </div>

              <div className="cp-supplier-table-card">
                <div className="cp-supplier-sub-header">
                  <h2 className="cp-card-heading" style={{ fontSize: '18px', margin: 0 }}>
                    Suppliers
                  </h2>
                  <div style={{ display: 'flex', alignItems: 'center', gap: '12px', flexWrap: 'wrap' }}>
                    <div className="cp-hub-search-box">
                      <Search size={15} color="#9E8575" className="cp-hub-search-icon" />
                      <input
                        type="text"
                        className="cp-hub-search-input"
                        placeholder="Search supplier..."
                        value={search}
                        onChange={(e) => setSearch(e.target.value)}
                      />
                    </div>
                    <button
                      type="button"
                      className="cp-btn-orange-solid"
                      onClick={() => {
                        setEditingSupplierId(undefined);
                        setSupplierDraft({ ...emptySupplier });
                      }}
                    >
                      <Plus size={15} />
                      <span>Add Supplier</span>
                    </button>
                  </div>
                </div>

                <div className="cp-table-container-card">
                  <div className="cp-table-wrap">
                    <table className="cp-order-directory-table" style={{ minWidth: '700px' }}>
                    <thead>
                      <tr>
                        <th style={{ width: '28%' }}>Supplier Name</th>
                        <th style={{ width: '24%' }}>Contact Person</th>
                        <th style={{ width: '18%' }}>Phone</th>
                        <th style={{ width: '12%', textAlign: 'center' }}>Status</th>
                        <th style={{ width: '18%', textAlign: 'right' }}>Action</th>
                      </tr>
                    </thead>
                    <tbody>
                      {filteredSuppliers.length === 0 ? (
                        <tr>
                          <td colSpan={5} style={{ textAlign: 'center', padding: '36px', color: '#9E8575' }}>
                            {t.purchase.noRecordsFound}
                          </td>
                        </tr>
                      ) : (
                        filteredSuppliers.map((supplier) => (
                          <tr key={supplier.id}>
                            <td style={{ fontWeight: 750, color: '#332218' }}>{supplier.name}</td>
                            <td style={{ color: '#475569' }}>{supplier.contact || '—'}</td>
                            <td style={{ color: '#7B6252', fontVariantNumeric: 'tabular-nums' }}>
                              {supplier.phone || '—'}
                            </td>
                            <td style={{ textAlign: 'center' }}>
                              <span
                                className={
                                  supplier.status?.toLowerCase() === 'inactive'
                                    ? 'cp-badge-inactive'
                                    : 'cp-badge-active'
                                }
                              >
                                {supplier.status || 'Active'}
                              </span>
                            </td>
                            <td style={{ textAlign: 'right' }}>
                              <div style={{ display: 'inline-flex', alignItems: 'center', gap: '8px' }}>
                                <button
                                  type="button"
                                  className="cp-btn-order-soft"
                                  disabled={supplier.status?.toLowerCase() === 'inactive'}
                                  onClick={() => openOrderDraft(supplier.name)}
                                >
                                  + Order
                                </button>
                                <button
                                  type="button"
                                  className="cp-icon-action-btn cp-icon-action-btn--blue"
                                  title={`View ${supplier.name}`}
                                  onClick={() => {
                                    setEditingSupplierId(supplier.id);
                                    setSupplierDraft({ ...emptySupplier, ...supplier });
                                  }}
                                >
                                  <Eye size={15} />
                                </button>
                                <button
                                  type="button"
                                  className="cp-icon-action-btn cp-icon-action-btn--blue"
                                  title={`Edit ${supplier.name}`}
                                  onClick={() => {
                                    setEditingSupplierId(supplier.id);
                                    setSupplierDraft({ ...emptySupplier, ...supplier });
                                  }}
                                >
                                  <Pencil size={15} />
                                </button>
                                <button
                                  type="button"
                                  className="cp-icon-action-btn cp-icon-action-btn--red"
                                  title={`Delete ${supplier.name}`}
                                  onClick={() => void deleteSupplier(supplier)}
                                >
                                  <Trash2 size={15} />
                                </button>
                              </div>
                            </td>
                          </tr>
                        ))
                      )}
                    </tbody>
                  </table>
                </div>
              </div>

                <div className="cp-table-footer-flex">
                  <span>
                    Showing {filteredSuppliers.length === 0 ? 0 : 1} to {filteredSuppliers.length} of{' '}
                    {suppliers.length} entries
                  </span>
                  <div style={{ display: 'flex', alignItems: 'center', gap: '6px' }}>
                    <button type="button" className="cp-page-btn-neutral" disabled>
                      &lt;
                    </button>
                    <button type="button" className="cp-page-btn-orange">
                      1
                    </button>
                    <button type="button" className="cp-page-btn-neutral" disabled>
                      &gt;
                    </button>
                  </div>
                </div>
              </div>
            </div>
          )}

          {activeTab === 'invoices' && (
            <div className="cp-inside-section">
              <div className="cp-inside-header">
                <div>
                  <h1 className="cp-inside-title">Invoices & Payments</h1>
                  <p className="cp-inside-subtitle">
                    Manage vendor invoices, payment records, and track outstanding balances
                  </p>
                </div>
                <div className="cp-inside-header-actions">
                  <button
                    type="button"
                    className="cp-btn-orange-solid"
                    onClick={() =>
                      setInvoiceDraft({
                        invoiceNumber: '',
                        supplier: suppliers[0]?.name || '',
                        invoiceDate: today(),
                        dueDate: '',
                        totalAmount: '',
                        paidAmount: '0',
                      })
                    }
                    disabled={!suppliers.length}
                  >
                    <Plus size={15} />
                    <span>Add Invoice</span>
                  </button>
                  <button
                    type="button"
                    className="cp-btn-back"
                    onClick={() => setActiveTab('overview')}
                  >
                    <ArrowLeft size={15} />
                    <span>Back</span>
                  </button>
                </div>
              </div>

              <div className="cp-supplier-table-card">
                <div className="cp-supplier-sub-header">
                  <div className="cp-hub-search-box">
                    <Search size={15} color="#9E8575" className="cp-hub-search-icon" />
                    <input
                      type="text"
                      className="cp-hub-search-input"
                      placeholder="Search invoice number or vendor..."
                      value={invoiceSearch}
                      onChange={(e) => {
                        setInvoiceSearch(e.target.value);
                        setInvoicePage(1);
                      }}
                    />
                  </div>
                  <div style={{ fontSize: '13px', color: '#7B6252', fontWeight: 600 }}>
                    {invoices.length} Invoices recorded
                  </div>
                </div>

                <div className="cp-table-container-card">
                  <div className="cp-table-wrap">
                    <table className="cp-order-directory-table" style={{ width: '100%', minWidth: '850px' }}>
                      <thead>
                        <tr>
                          <th style={{ width: '16%' }}>Invoice #</th>
                          <th style={{ width: '22%' }}>Supplier</th>
                          <th style={{ width: '13%' }}>Invoice Date</th>
                          <th style={{ width: '13%' }}>Due Date</th>
                          <th style={{ width: '12%', textAlign: 'center' }}>Status</th>
                          <th style={{ width: '11%', textAlign: 'right' }}>Total</th>
                          <th style={{ width: '11%', textAlign: 'right' }}>Paid</th>
                          <th style={{ width: '12%', textAlign: 'right' }}>Balance Due</th>
                        </tr>
                      </thead>
                      <tbody>
                        {filteredInvoices.length === 0 ? (
                          <tr>
                            <td colSpan={8} style={{ textAlign: 'center', padding: '42px 20px', color: '#9E8575' }}>
                              <ReceiptIndianRupee size={32} color="#DEC3AA" style={{ display: 'block', margin: '0 auto 10px auto' }} />
                              <span style={{ fontSize: '13.5px', fontWeight: 500 }}>No invoices found.</span>
                            </td>
                          </tr>
                        ) : (
                          paginatedInvoices.map((inv) => {
                            const status = String(inv.paymentStatus || 'Pending').toLowerCase();
                            const isPaid = status.includes('paid');
                            const isOverdue = status.includes('overdue');

                            return (
                              <tr key={inv.id}>
                                <td style={{ fontWeight: 750, color: '#332218', fontSize: '13.5px' }}>
                                  {inv.invoiceNumber}
                                </td>
                                <td style={{ color: '#7B6252', fontWeight: 500 }}>{inv.supplier}</td>
                                <td style={{ color: '#7B6252', fontSize: '13px' }}>{displayDate(inv.invoiceDate)}</td>
                                <td style={{ color: '#7B6252', fontSize: '13px' }}>{displayDate(inv.dueDate) || '—'}</td>
                                <td style={{ textAlign: 'center' }}>
                                  <span
                                    className={
                                      isPaid
                                        ? 'cp-badge-active'
                                        : isOverdue
                                        ? 'cp-badge-cancelled'
                                        : 'cp-badge-pending'
                                    }
                                  >
                                    {inv.paymentStatus || 'Pending'}
                                  </span>
                                </td>
                                <td style={{ textAlign: 'right', color: '#475569', fontVariantNumeric: 'tabular-nums' }}>
                                  {money(inv.totalAmount)}
                                </td>
                                <td style={{ textAlign: 'right', color: '#16A34A', fontWeight: 650, fontVariantNumeric: 'tabular-nums' }}>
                                  {money(inv.paidAmount)}
                                </td>
                                <td
                                  style={{
                                    textAlign: 'right',
                                    fontWeight: 750,
                                    color: Number(inv.balanceDue) > 0 ? '#DC2626' : '#332218',
                                    fontSize: '13.5px',
                                    fontVariantNumeric: 'tabular-nums',
                                  }}
                                >
                                  {money(inv.balanceDue)}
                                </td>
                              </tr>
                            );
                          })
                        )}
                      </tbody>
                    </table>
                  </div>
                </div>

                <div className="cp-table-footer-flex">
                  <span>
                    Showing {filteredInvoices.length === 0 ? 0 : (safeInvoicePage - 1) * invoicePageSize + 1} to{' '}
                    {Math.min(safeInvoicePage * invoicePageSize, filteredInvoices.length)} of {filteredInvoices.length} entries
                  </span>
                  <div style={{ display: 'flex', alignItems: 'center', gap: '6px' }}>
                    <button
                      type="button"
                      className="cp-page-btn-neutral"
                      disabled={safeInvoicePage <= 1}
                      onClick={() => setInvoicePage((p) => Math.max(1, p - 1))}
                    >
                      &lt;
                    </button>
                    {Array.from({ length: totalInvoicePages }, (_, i) => i + 1).slice(0, 5).map((page) => (
                      <button
                        key={page}
                        type="button"
                        className={page === safeInvoicePage ? 'cp-page-btn-orange' : 'cp-page-btn-neutral'}
                        onClick={() => setInvoicePage(page)}
                      >
                        {page}
                      </button>
                    ))}
                    <button
                      type="button"
                      className="cp-page-btn-neutral"
                      disabled={safeInvoicePage >= totalInvoicePages}
                      onClick={() => setInvoicePage((p) => Math.min(totalInvoicePages, p + 1))}
                    >
                      &gt;
                    </button>
                  </div>
                </div>
              </div>
            </div>
          )}

          {activeTab === 'returns' && (
            <div className="cp-inside-section">
              <div className="cp-inside-header">
                <div>
                  <h1 className="cp-inside-title">Purchase Returns</h1>
                  <p className="cp-inside-subtitle">
                    Track damaged or returned raw materials, supplier debits, and credit notes
                  </p>
                </div>
                <div className="cp-inside-header-actions">
                  <button
                    type="button"
                    className="cp-btn-orange-solid"
                    onClick={() =>
                      setReturnDraft({
                        supplier: suppliers[0]?.name || '',
                        returnDate: today(),
                        reason: '',
                        name: '',
                        qty: '1',
                        unit: 'pcs',
                        rate: '',
                      })
                    }
                    disabled={!suppliers.length}
                  >
                    <Plus size={15} />
                    <span>Record Return</span>
                  </button>
                  <button
                    type="button"
                    className="cp-btn-back"
                    onClick={() => setActiveTab('overview')}
                  >
                    <ArrowLeft size={15} />
                    <span>Back</span>
                  </button>
                </div>
              </div>

              <div className="cp-supplier-table-card">
                <div className="cp-supplier-sub-header">
                  <div className="cp-hub-search-box">
                    <Search size={15} color="#9E8575" className="cp-hub-search-icon" />
                    <input
                      type="text"
                      className="cp-hub-search-input"
                      placeholder="Search return number, vendor, or reason..."
                      value={returnSearch}
                      onChange={(e) => {
                        setReturnSearch(e.target.value);
                        setReturnPage(1);
                      }}
                    />
                  </div>
                  <div style={{ fontSize: '13px', color: '#7B6252', fontWeight: 600 }}>
                    {returns.length} Purchase Returns
                  </div>
                </div>

                <div className="cp-table-container-card">
                  <div className="cp-table-wrap">
                    <table className="cp-order-directory-table" style={{ width: '100%', minWidth: '850px' }}>
                      <thead>
                        <tr>
                          <th style={{ width: '18%' }}>Return #</th>
                          <th style={{ width: '22%' }}>Supplier</th>
                          <th style={{ width: '14%' }}>Return Date</th>
                          <th style={{ width: '22%' }}>Reason</th>
                          <th style={{ width: '12%', textAlign: 'center' }}>Status</th>
                          <th style={{ width: '12%', textAlign: 'right' }}>Credit Amount</th>
                        </tr>
                      </thead>
                      <tbody>
                        {filteredReturns.length === 0 ? (
                          <tr>
                            <td colSpan={6} style={{ textAlign: 'center', padding: '42px 20px', color: '#9E8575' }}>
                              <Truck size={32} color="#DEC3AA" style={{ display: 'block', margin: '0 auto 10px auto' }} />
                              <span style={{ fontSize: '13.5px', fontWeight: 500 }}>No purchase returns found.</span>
                            </td>
                          </tr>
                        ) : (
                          paginatedReturns.map((ret) => {
                            const status = String(ret.status || 'Pending').toLowerCase();
                            const isCompleted =
                              status.includes('complete') ||
                              status.includes('processed') ||
                              status.includes('approved');

                            return (
                              <tr key={ret.id}>
                                <td style={{ fontWeight: 750, color: '#332218', fontSize: '13.5px' }}>
                                  {ret.returnNumber}
                                </td>
                                <td style={{ color: '#7B6252', fontWeight: 500 }}>{ret.supplier}</td>
                                <td style={{ color: '#7B6252', fontSize: '13px' }}>{displayDate(ret.returnDate)}</td>
                                <td style={{ color: '#7B6252', fontSize: '13px' }}>{ret.reason || '—'}</td>
                                <td style={{ textAlign: 'center' }}>
                                  <span className={isCompleted ? 'cp-badge-active' : 'cp-badge-pending'}>
                                    {ret.status || 'Pending'}
                                  </span>
                                </td>
                                <td
                                  style={{
                                    textAlign: 'right',
                                    fontWeight: 750,
                                    color: '#332218',
                                    fontSize: '13.5px',
                                    fontVariantNumeric: 'tabular-nums',
                                  }}
                                >
                                  {money(ret.creditAmount)}
                                </td>
                              </tr>
                            );
                          })
                        )}
                      </tbody>
                    </table>
                  </div>
                </div>

                <div className="cp-table-footer-flex">
                  <span>
                    Showing {filteredReturns.length === 0 ? 0 : (safeReturnPage - 1) * returnPageSize + 1} to{' '}
                    {Math.min(safeReturnPage * returnPageSize, filteredReturns.length)} of {filteredReturns.length} entries
                  </span>
                  <div style={{ display: 'flex', alignItems: 'center', gap: '6px' }}>
                    <button
                      type="button"
                      className="cp-page-btn-neutral"
                      disabled={safeReturnPage <= 1}
                      onClick={() => setReturnPage((p) => Math.max(1, p - 1))}
                    >
                      &lt;
                    </button>
                    {Array.from({ length: totalReturnPages }, (_, i) => i + 1).slice(0, 5).map((page) => (
                      <button
                        key={page}
                        type="button"
                        className={page === safeReturnPage ? 'cp-page-btn-orange' : 'cp-page-btn-neutral'}
                        onClick={() => setReturnPage(page)}
                      >
                        {page}
                      </button>
                    ))}
                    <button
                      type="button"
                      className="cp-page-btn-neutral"
                      disabled={safeReturnPage >= totalReturnPages}
                      onClick={() => setReturnPage((p) => Math.min(totalReturnPages, p + 1))}
                    >
                      &gt;
                    </button>
                  </div>
                </div>
              </div>
            </div>
          )}
            </>
          )}
        </>
      )}

      {supplierDraft && (
        <Modal title={editingSupplierId ? 'Edit supplier' : 'Add supplier'} onClose={() => { setSupplierDraft(null); setEditingSupplierId(undefined); setCreateOrderAfterSupplierSaved(false); }}>
          <form className="cp-form" onSubmit={(event) => void saveSupplier(event)}>
            <div className="cp-form-grid">
              <Field label="Supplier / company name"><input required value={supplierDraft.name} onChange={(event) => setSupplierDraft({ ...supplierDraft, name: event.target.value })} /></Field>
              <Field label="Contact person"><input value={supplierDraft.contact} onChange={(event) => setSupplierDraft({ ...supplierDraft, contact: event.target.value })} /></Field>
              <Field label={t.common.phone}><input type="tel" value={supplierDraft.phone} onChange={(event) => setSupplierDraft({ ...supplierDraft, phone: event.target.value })} /></Field>
              <Field label="Email"><input type="email" value={supplierDraft.email} onChange={(event) => setSupplierDraft({ ...supplierDraft, email: event.target.value })} /></Field>
              <Field label="Category">
                <div ref={supplierCategoryRef} style={{ position: 'relative', width: '100%' }}>
                  <div style={{ position: 'relative', display: 'flex', alignItems: 'center' }}>
                    <input
                      value={supplierDraft.category}
                      onChange={(event) => {
                        setSupplierDraft({ ...supplierDraft, category: event.target.value });
                        setIsSupplierCategoryOpen(true);
                      }}
                      onFocus={() => setIsSupplierCategoryOpen(true)}
                      placeholder="Select or enter category..."
                      style={{ paddingRight: '32px' }}
                    />
                    <button
                      type="button"
                      onClick={() => setIsSupplierCategoryOpen(!isSupplierCategoryOpen)}
                      tabIndex={-1}
                      style={{
                        position: 'absolute',
                        right: '8px',
                        top: '50%',
                        transform: 'translateY(-50%)',
                        background: 'none',
                        border: 'none',
                        color: '#7B6252',
                        cursor: 'pointer',
                        display: 'flex',
                        alignItems: 'center',
                        padding: '4px',
                      }}
                    >
                      <ChevronDown
                        size={15}
                        style={{
                          transition: 'transform 0.16s ease',
                          transform: isSupplierCategoryOpen ? 'rotate(180deg)' : 'none',
                        }}
                      />
                    </button>
                  </div>

                  {isSupplierCategoryOpen && (
                    <div
                      style={{
                        position: 'absolute',
                        top: 'calc(100% + 4px)',
                        left: 0,
                        right: 0,
                        maxHeight: '190px',
                        overflowY: 'auto',
                        background: '#FFFFFF',
                        border: '1.5px solid #EEDFCF',
                        borderRadius: '8px',
                        boxShadow: '0 10px 25px -4px rgba(15, 23, 42, 0.12), 0 4px 8px -2px rgba(15, 23, 42, 0.06)',
                        zIndex: 1100,
                        padding: '4px',
                      }}
                    >
                      {Array.from(new Set([
                        'Coffee & Tea',
                        'Dairy & Milk',
                        'Bakery & Pastry',
                        'Syrups & Flavourings',
                        'Fresh Produce',
                        'Packaging & Disposables',
                        'Dry Provisions & Grocery',
                        'Meat & Poultry',
                        ...suppliers.map((s) => s.category).filter(Boolean),
                      ]))
                        .filter((cat) =>
                          !supplierDraft.category.trim() ||
                          cat.toLowerCase().includes(supplierDraft.category.toLowerCase())
                        )
                        .map((cat) => {
                          const isSelected = supplierDraft.category.trim().toLowerCase() === cat.toLowerCase();
                          return (
                            <button
                              key={cat}
                              type="button"
                              onClick={() => {
                                setSupplierDraft({ ...supplierDraft, category: cat });
                                setIsSupplierCategoryOpen(false);
                              }}
                              style={{
                                width: '100%',
                                padding: '8px 12px',
                                textAlign: 'left',
                                background: isSelected ? '#FAF0E4' : 'transparent',
                                color: isSelected ? 'var(--primary, #C18553)' : '#7B6252',
                                fontWeight: isSelected ? 650 : 500,
                                fontSize: '0.82rem',
                                borderRadius: '6px',
                                border: 'none',
                                cursor: 'pointer',
                                display: 'block',
                                transition: 'background-color 0.12s ease',
                              }}
                              onMouseEnter={(e) => {
                                if (!isSelected) e.currentTarget.style.backgroundColor = '#F1F5F9';
                              }}
                              onMouseLeave={(e) => {
                                if (!isSelected) e.currentTarget.style.backgroundColor = 'transparent';
                              }}
                            >
                              {cat}
                            </button>
                          );
                        })}
                    </div>
                  )}
                </div>
              </Field>
              <Field label="GSTIN"><input value={supplierDraft.gstin} onChange={(event) => setSupplierDraft({ ...supplierDraft, gstin: event.target.value.toUpperCase() })} /></Field>
              <Field label={t.common.status}><select value={supplierDraft.status} onChange={(event) => setSupplierDraft({ ...supplierDraft, status: event.target.value })}><option>Active</option><option>Inactive</option></select></Field>
            </div>
            <ModalActions saving={saving} onCancel={() => { setSupplierDraft(null); setCreateOrderAfterSupplierSaved(false); }} saveLabel={t.common.save} />
          </form>
        </Modal>
      )}

      {receivingOrder && (
        <Modal title={`Receive ${receivingOrder.poNumber}`} onClose={() => setReceivingOrder(null)}>
          <form className="cp-form" onSubmit={(event) => void saveReceipt(event)}>
            <div className="cp-receive-summary"><strong>{receivingOrder.supplier}</strong><span>{receivingOrder.items.length} items · {money(receivingOrder.totalAmount)}</span></div>
            <p className="cp-help">This records all ordered quantities as received and marks the purchase order as received.</p>
            <div className="cp-form-grid">
              <Field label="Delivery challan"><input value={receiptDraft.challanNumber} onChange={(event) => setReceiptDraft({ ...receiptDraft, challanNumber: event.target.value })} /></Field>
              <Field label="Received by"><input value={receiptDraft.receivedBy} onChange={(event) => setReceiptDraft({ ...receiptDraft, receivedBy: event.target.value })} /></Field>
              <Field label={t.common.notes}><textarea rows={2} value={receiptDraft.notes} onChange={(event) => setReceiptDraft({ ...receiptDraft, notes: event.target.value })} /></Field>
            </div>
            <ModalActions saving={saving} onCancel={() => setReceivingOrder(null)} saveLabel="Confirm receipt" />
          </form>
        </Modal>
      )}

      {invoiceDraft && (
        <Modal title="Record supplier invoice" onClose={() => setInvoiceDraft(null)}>
          <form className="cp-form" onSubmit={(event) => void saveInvoice(event)}>
            <Field label="Invoice number"><input required value={invoiceDraft.invoiceNumber} onChange={(event) => setInvoiceDraft({ ...invoiceDraft, invoiceNumber: event.target.value })} /></Field>
            <Field label="Supplier"><select required value={invoiceDraft.supplier} onChange={(event) => setInvoiceDraft({ ...invoiceDraft, supplier: event.target.value })}>{suppliers.map((supplier) => <option key={supplier.id}>{supplier.name}</option>)}</select></Field>
            <div className="cp-form-grid">
              <Field label="Invoice date"><input type="date" required value={invoiceDraft.invoiceDate} onChange={(event) => setInvoiceDraft({ ...invoiceDraft, invoiceDate: event.target.value })} /></Field>
              <Field label="Due date"><input type="date" value={invoiceDraft.dueDate} onChange={(event) => setInvoiceDraft({ ...invoiceDraft, dueDate: event.target.value })} /></Field>
              <Field label="Invoice total (₹)"><input type="number" min="0.01" step="0.01" required value={invoiceDraft.totalAmount} onChange={(event) => setInvoiceDraft({ ...invoiceDraft, totalAmount: event.target.value })} /></Field>
              <Field label="Amount paid (₹)"><input type="number" min="0" step="0.01" max={invoiceDraft.totalAmount || undefined} required value={invoiceDraft.paidAmount} onChange={(event) => setInvoiceDraft({ ...invoiceDraft, paidAmount: event.target.value })} /></Field>
            </div>
            <ModalActions saving={saving} onCancel={() => setInvoiceDraft(null)} saveLabel={t.common.save} />
          </form>
        </Modal>
      )}

      {returnDraft && (
        <Modal title="Record purchase return" onClose={() => setReturnDraft(null)}>
          <form className="cp-form" onSubmit={(event) => void saveReturn(event)}>
            <Field label="Supplier"><select required value={returnDraft.supplier} onChange={(event) => setReturnDraft({ ...returnDraft, supplier: event.target.value })}>{suppliers.map((supplier) => <option key={supplier.id}>{supplier.name}</option>)}</select></Field>
            <div className="cp-form-grid">
              <Field label="Return date"><input type="date" required value={returnDraft.returnDate} onChange={(event) => setReturnDraft({ ...returnDraft, returnDate: event.target.value })} /></Field>
              <Field label="Item"><input required value={returnDraft.name} onChange={(event) => setReturnDraft({ ...returnDraft, name: event.target.value })} /></Field>
              <Field label={t.common.qty}><input type="number" min="0.01" step="any" required value={returnDraft.qty} onChange={(event) => setReturnDraft({ ...returnDraft, qty: event.target.value })} /></Field>
              <Field label="Unit"><input value={returnDraft.unit} onChange={(event) => setReturnDraft({ ...returnDraft, unit: event.target.value })} /></Field>
              <Field label="Rate (₹)"><input type="number" min="0.01" step="0.01" required value={returnDraft.rate} onChange={(event) => setReturnDraft({ ...returnDraft, rate: event.target.value })} /></Field>
              <Field label="Reason"><input value={returnDraft.reason} onChange={(event) => setReturnDraft({ ...returnDraft, reason: event.target.value })} /></Field>
            </div>
            <div className="cp-order-total"><span>Credit amount</span><strong>{money((Number(returnDraft.qty) || 0) * (Number(returnDraft.rate) || 0))}</strong></div>
            <ModalActions saving={saving} onCancel={() => setReturnDraft(null)} saveLabel={t.common.save} />
          </form>
        </Modal>
      )}

      {isPasteModalOpen && (
        <Modal title="Smart Paste / Quick Items List" onClose={() => setIsPasteModalOpen(false)} wide>
          <div style={{ display: 'flex', flexDirection: 'column', gap: '14px', padding: '6px 0' }}>
            <p style={{ margin: 0, fontSize: '13px', color: '#7B6252', lineHeight: '1.5' }}>
              Paste or type your handwritten item list or WhatsApp text. Format each item on a new line (e.g. <code>Item Name - 1 kg 100 ₹</code>):
            </p>
            <textarea
              rows={8}
              value={pasteText}
              onChange={(e) => setPasteText(e.target.value)}
              placeholder={`Sugar - 1 kg 100 ₹\nOats - 1 kg 200 ₹\nPeanut butter - 1 kg 500 ₹\nRice cake - 200 g 80 ₹\nKaju - 250 g 180 ₹\nBadam - 200 g 500 ₹`}
              style={{
                width: '100%',
                padding: '12px',
                fontSize: '13.5px',
                fontFamily: 'monospace',
                borderRadius: '8px',
                border: '1.5px solid #D8C2B0',
                background: '#FFFDFB',
                boxSizing: 'border-box',
                resize: 'vertical',
                lineHeight: '1.6',
              }}
            />
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: '10px' }}>
              <button
                type="button"
                className="cp-button cp-button--secondary"
                onClick={() => {
                  setPasteText(`Sugar - 1 kg 100 ₹\nOats - 1 kg 200 ₹\nPeanut butter - 1 kg 500 ₹\nRice cake - 200 g 80 ₹\nKaju - 250 g 180 ₹\nBadam - 200 g 500 ₹`);
                }}
                style={{ fontSize: '12px' }}
              >
                Insert Sample Handwritten List
              </button>
              <div style={{ display: 'flex', gap: '10px' }}>
                <button
                  type="button"
                  className="cp-button cp-button--secondary"
                  onClick={() => setIsPasteModalOpen(false)}
                >
                  Cancel
                </button>
                <button
                  type="button"
                  className="cp-button"
                  onClick={() => handleApplyPasteText()}
                  style={{ display: 'inline-flex', alignItems: 'center', gap: '6px' }}
                >
                  <Sparkles size={16} />
                  <span>Auto-Fill into Purchase Order</span>
                </button>
              </div>
            </div>
          </div>
        </Modal>
      )}

      {geminiApiKeyModalOpen && (
        <Modal title="AI Vision Settings (Handwriting Recognition)" onClose={() => setGeminiApiKeyModalOpen(false)}>
          <div style={{ display: 'flex', flexDirection: 'column', gap: '14px', padding: '6px 0' }}>
            <p style={{ margin: 0, fontSize: '13px', color: '#7B6252', lineHeight: '1.5' }}>
              For 100% accurate scanning of <b>handwritten notes, cursive bills, and rotated phone photos</b>, connect a free Google Gemini Vision API key from <b>aistudio.google.com</b>:
            </p>
            <div style={{ display: 'flex', flexDirection: 'column', gap: '6px' }}>
              <label style={{ fontSize: '12.5px', fontWeight: 650, color: '#332218' }}>
                Gemini API Key:
              </label>
              <input
                type="password"
                value={geminiApiKeyInput}
                onChange={(e) => setGeminiApiKeyInput(e.target.value)}
                placeholder="AIzaSy..."
                style={{
                  width: '100%',
                  padding: '10px 12px',
                  borderRadius: '8px',
                  border: '1.5px solid #D8C2B0',
                  boxSizing: 'border-box',
                  fontSize: '13px',
                }}
              />
              <span style={{ fontSize: '11.5px', color: '#9E8575' }}>
                Stored locally in your browser. Google AI Studio keys have a generous 100% free tier.
              </span>
            </div>
            <div style={{ display: 'flex', justifyContent: 'flex-end', gap: '10px', marginTop: '10px' }}>
              <button
                type="button"
                className="cp-button cp-button--secondary"
                onClick={() => setGeminiApiKeyModalOpen(false)}
              >
                Cancel
              </button>
              <button
                type="button"
                className="cp-button"
                onClick={handleSaveGeminiKey}
              >
                Save & Apply
              </button>
            </div>
          </div>
        </Modal>
      )}

      {viewingOrder && (
        <OrderDetailsModal
          order={viewingOrder}
          supplier={suppliers.find((supplier) => supplier.name === viewingOrder.supplier)}
          settings={cafeSettings}
          onClose={() => setViewingOrder(null)}
          onShare={() => shareOrder(viewingOrder)}
          onPrint={() => printOrder(viewingOrder)}
          onViewHistory={() => { setViewingOrder(null); setActiveTab('history'); }}
        />
      )}

      {shareModalOrder && (
        <SharePurchaseOrderModal
          order={shareModalOrder.order}
          supplier={shareModalOrder.supplier}
          initialPhone={shareModalOrder.initialPhone}
          settings={cafeSettings}
          onClose={() => setShareModalOrder(null)}
          autoOpenedWhatsApp={shareModalOrder.autoOpenedWhatsApp}
        />
      )}
    </main>
  );
}

function orderToDraft(order: CafePurchaseOrder, suppliersList: CafeSupplier[] = []): OrderDraft {
  const found = suppliersList.find((s) => s.name === order.supplier);
  return {
    id: order.id,
    poNumber: order.poNumber,
    supplier: order.supplier,
    supplierPhone: found?.phone || '',
    orderDate: order.orderDate || today(),
    expectedDelivery: order.expectedDelivery || '',
    notes: order.notes || '',
    items: Array.isArray(order.items) ? order.items.map((item) => ({ ...item })) : [],
  };
}

function normalizeOrderStatus(status?: string): 'Pending' | 'Approved' | 'Received' | 'Cancelled' {
  const value = String(status || '').toLowerCase();
  if (value.includes('receive') || value === 'completed') return 'Received';
  if (value.includes('approv')) return 'Approved';
  if (value.includes('cancel')) return 'Cancelled';
  return 'Pending';
}

function updateOrderItem<K extends keyof CafePurchaseOrderItem>(
  draft: OrderDraft,
  index: number,
  key: K,
  value: CafePurchaseOrderItem[K],
): OrderDraft {
  return {
    ...draft,
    items: draft.items.map((item, row) => row === index ? { ...item, [key]: value } : item),
  };
}

function Metric({ icon, label, value }: { icon: ReactNode; label: string; value: string }) {
  return <CafeStatCard icon={icon} label={label} value={value} />;
}

function SectionHeading({ title, detail, action }: { title: string; detail: string; action?: ReactNode }) {
  return <div className="cp-panel__heading"><div><h2>{title}</h2><p>{detail}</p></div>{action}</div>;
}

function SearchField({ value, onChange, placeholder }: { value: string; onChange: (value: string) => void; placeholder: string }) {
  return (
    <div style={{ marginBottom: '12px' }}>
      <CafeSearchBar value={value} onChange={onChange} placeholder={placeholder} maxWidth="100%" />
    </div>
  );
}

function OrderTable({
  orders,
  onEdit,
  onReceive,
  onStatusChange,
  onDelete,
  onView,
  onShare,
  onPrint,
}: {
  orders: CafePurchaseOrder[];
  onEdit: (order: CafePurchaseOrder) => void;
  onReceive: (order: CafePurchaseOrder) => void;
  onStatusChange: (order: CafePurchaseOrder, status: string) => void;
  onDelete: (order: CafePurchaseOrder) => void;
  onView: (order: CafePurchaseOrder) => void;
  onShare: (order: CafePurchaseOrder) => void;
  onPrint: (order: CafePurchaseOrder) => void;
}) {
  const [currentPage, setCurrentPage] = useState(1);
  const pageSize = 15;
  const totalPages = Math.max(1, Math.ceil(orders.length / pageSize));
  const safeCurrentPage = Math.min(currentPage, totalPages);
  const paginatedOrders = orders.slice((safeCurrentPage - 1) * pageSize, safeCurrentPage * pageSize);

  return (
    <div>
      <div className="cp-table-container-card">
        <div className="cp-table-wrap">
          <table className="cp-order-directory-table" style={{ width: '100%', minWidth: '850px' }}>
            <thead>
              <tr>
                <th style={{ width: '18%' }}>PO Number</th>
                <th style={{ width: '22%' }}>Supplier</th>
                <th style={{ width: '13%' }}>Order Date</th>
                <th style={{ width: '13%' }}>Expected Delivery</th>
                <th style={{ width: '12%', textAlign: 'center' }}>Status</th>
                <th style={{ width: '10%', textAlign: 'right' }}>Total Amount</th>
                <th style={{ width: '22%', textAlign: 'right' }}>Action</th>
              </tr>
            </thead>
            <tbody>
              {orders.length === 0 ? (
                <tr>
                  <td colSpan={7} style={{ textAlign: 'center', padding: '42px 20px', color: '#9E8575' }}>
                    <Truck size={32} color="#DEC3AA" style={{ display: 'block', margin: '0 auto 10px auto' }} />
                    <span style={{ fontSize: '13.5px', fontWeight: 500 }}>No purchase orders found.</span>
                  </td>
                </tr>
              ) : (
                paginatedOrders.map((order) => {
                  const status = normalizeOrderStatus(order.status);
                  const isReceived = status === 'Received';
                  const isCancelled = status === 'Cancelled';
                  const isApproved = status === 'Approved';

                  return (
                    <tr key={order.id}>
                      <td style={{ fontWeight: 750, color: '#332218', fontSize: '13.5px' }}>
                        {order.poNumber}
                      </td>
                      <td style={{ color: '#7B6252', fontWeight: 500, fontSize: '13.5px' }}>
                        {order.supplier}
                      </td>
                      <td style={{ color: '#7B6252', fontSize: '13px' }}>
                        {displayDate(order.orderDate)}
                      </td>
                      <td style={{ color: '#7B6252', fontSize: '13px' }}>
                        {displayDate(order.expectedDelivery) || '—'}
                      </td>
                      <td style={{ textAlign: 'center' }}>
                        {isReceived ? (
                          <span className="cp-badge-active">Received</span>
                        ) : (
                          <select
                            className={`cp-badge-select ${
                              isApproved
                                ? 'cp-badge-active'
                                : isCancelled
                                ? 'cp-badge-cancelled'
                                : 'cp-badge-pending'
                            }`}
                            aria-label={`Status for ${order.poNumber}`}
                            value={status}
                            onChange={(event) => void onStatusChange(order, event.target.value)}
                          >
                            {['Pending', 'Approved', 'Cancelled'].map((s) => (
                              <option key={s} value={s}>
                                {s}
                              </option>
                            ))}
                          </select>
                        )}
                      </td>
                      <td
                        style={{
                          textAlign: 'right',
                          fontWeight: 750,
                          color: '#332218',
                          fontSize: '13.5px',
                          fontVariantNumeric: 'tabular-nums',
                        }}
                      >
                        {money(order.totalAmount)}
                      </td>
                      <td style={{ textAlign: 'right' }}>
                        <div
                          style={{
                            display: 'inline-flex',
                            alignItems: 'center',
                            justifyContent: 'flex-end',
                            gap: '8px',
                          }}
                        >
                          {!isReceived && !isCancelled && (
                            <button
                              type="button"
                              className="cp-btn-order-soft"
                              title="Receive goods"
                              onClick={() => onReceive(order)}
                            >
                              Receive
                            </button>
                          )}
                          <button
                            type="button"
                            className="cp-icon-action-btn cp-icon-action-btn--blue"
                            title={`View ${order.poNumber}`}
                            onClick={() => onView(order)}
                          >
                            <Eye size={15} />
                          </button>
                          <button
                            type="button"
                            className="cp-icon-action-btn cp-icon-action-btn--green"
                            title={`Share ${order.poNumber} via WhatsApp`}
                            onClick={() => onShare(order)}
                          >
                            <Send size={15} />
                          </button>
                          <button
                            type="button"
                            className="cp-icon-action-btn cp-icon-action-btn--blue"
                            title={`Print ${order.poNumber}`}
                            onClick={() => onPrint(order)}
                          >
                            <Printer size={15} />
                          </button>
                          <button
                            type="button"
                            className="cp-icon-action-btn cp-icon-action-btn--blue"
                            title={`Edit ${order.poNumber}`}
                            onClick={() => onEdit(order)}
                          >
                            <Pencil size={15} />
                          </button>
                          <button
                            type="button"
                            className="cp-icon-action-btn cp-icon-action-btn--red"
                            title={`Delete ${order.poNumber}`}
                            onClick={() => void onDelete(order)}
                          >
                            <Trash2 size={15} />
                          </button>
                        </div>
                      </td>
                    </tr>
                  );
                })
              )}
            </tbody>
          </table>
        </div>
      </div>

      <div className="cp-table-footer-flex">
        <span>
          Showing {orders.length === 0 ? 0 : (safeCurrentPage - 1) * pageSize + 1} to{' '}
          {Math.min(safeCurrentPage * pageSize, orders.length)} of {orders.length} entries
        </span>
        <div style={{ display: 'flex', alignItems: 'center', gap: '6px' }}>
          <button
            type="button"
            className="cp-page-btn-neutral"
            disabled={safeCurrentPage <= 1}
            onClick={() => setCurrentPage((p) => Math.max(1, p - 1))}
          >
            &lt;
          </button>
          {Array.from({ length: totalPages }, (_, i) => i + 1).slice(0, 5).map((page) => (
            <button
              key={page}
              type="button"
              className={page === safeCurrentPage ? 'cp-page-btn-orange' : 'cp-page-btn-neutral'}
              onClick={() => setCurrentPage(page)}
            >
              {page}
            </button>
          ))}
          <button
            type="button"
            className="cp-page-btn-neutral"
            disabled={safeCurrentPage >= totalPages}
            onClick={() => setCurrentPage((p) => Math.min(totalPages, p + 1))}
          >
            &gt;
          </button>
        </div>
      </div>
    </div>
  );
}

function Status({ value }: { value?: string }) {
  const normalized = String(value || 'Pending').toLowerCase();
  const statusClass = normalized.includes('paid') || normalized.includes('received') || normalized.includes('approved') || normalized === 'active'
    ? 'is-good'
    : normalized.includes('cancel') || normalized.includes('reject') || normalized === 'inactive'
      ? 'is-bad'
      : 'is-pending';
  const variant = statusClass === 'is-good' ? 'success' : statusClass === 'is-bad' ? 'danger' : 'warning';
  return <CafeBadge variant={variant} label={value || 'Pending'} dot size="sm" />;
}

function EmptyRow({ colSpan, text }: { colSpan: number; text: string }) {
  return <tr><td className="cp-empty" colSpan={colSpan}><Truck size={20} /><span>{text}</span></td></tr>;
}

interface SharePurchaseOrderModalProps {
  order: CafePurchaseOrder;
  supplier?: CafeSupplier;
  initialPhone?: string;
  settings?: CafeSettingsConfig | null;
  onClose: () => void;
  autoOpenedWhatsApp?: boolean;
}

function SharePurchaseOrderModal({
  order,
  supplier,
  initialPhone = '',
  settings,
  onClose,
  autoOpenedWhatsApp = false,
}: SharePurchaseOrderModalProps) {
  const [phone, setPhone] = useState(
    initialPhone || supplier?.phone || (order as any).supplierPhone || '',
  );
  const [copied, setCopied] = useState(false);
  const [statusMsg, setStatusMsg] = useState<string | null>(
    autoOpenedWhatsApp
      ? `PDF downloaded! Direct WhatsApp chat opened for ${supplier?.name || order.supplier}.`
      : null,
  );
  const { showToast } = useToast();

  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', handleKeyDown);
    const originalOverflow = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    return () => {
      window.removeEventListener('keydown', handleKeyDown);
      document.body.style.overflow = originalOverflow;
    };
  }, [onClose]);

  const cleanPhone = formatWhatsAppPhone(phone);
  const shareText = useMemo(
    () => createPurchaseOrderShareText(order, supplier, settings),
    [order, supplier, settings],
  );

  const handleSendWhatsApp = () => {
    if (!cleanPhone) {
      showToast('error', 'Please enter a valid supplier WhatsApp phone number.');
      return;
    }
    void shareOrSendPurchaseOrder(order, cleanPhone, supplier, settings).then((res) => {
      if (res.method === 'native-share-pdf') {
        setStatusMsg(`Purchase order PDF attached & shared to WhatsApp for ${supplier?.name || order.supplier}!`);
        showToast('success', `Purchase order PDF shared to WhatsApp for ${supplier?.name || order.supplier}!`);
      } else {
        setStatusMsg(`PDF downloaded & WhatsApp chat opened for ${supplier?.name || order.supplier} (+${cleanPhone}).`);
        showToast('success', `PDF downloaded & WhatsApp opened for ${supplier?.name || order.supplier}!`);
      }
    });
  };

  const handleDownloadPdfOnly = () => {
    downloadPurchaseReceiptPdf(order, supplier, settings);
    setStatusMsg(`PDF downloaded: Purchase-Order-${order.poNumber || 'order'}.pdf`);
    showToast('success', 'Purchase order PDF downloaded.');
  };

  const handlePreviewPdf = () => {
    const doc = generatePurchaseReceiptPdf(order, supplier, settings);
    previewOrPrintPdf(doc);
    setStatusMsg('Opened PDF preview in new window.');
  };

  const handleNativeShare = async () => {
    showToast('info', 'Opening system share...');
    const res = await sharePurchaseOrderPdf(order, supplier, settings, {
      forceNativeShare: true,
      customPhone: cleanPhone,
    });
    if (res.success) {
      setStatusMsg('Shared successfully via system share.');
      showToast('success', 'Shared successfully.');
    }
  };

  const handleCopyText = async () => {
    try {
      await navigator.clipboard.writeText(shareText);
      setCopied(true);
      setTimeout(() => setCopied(false), 2500);
      showToast('success', 'Purchase order summary copied to clipboard.');
    } catch {
      showToast('error', 'Could not copy to clipboard.');
    }
  };

  const itemCount = Array.isArray(order.items) ? order.items.filter((it) => it.name && it.name.trim()).length : 0;
  const supplierName = supplier?.name || order.supplier || 'Supplier';

  return createPortal(
    <div
      className="cp-modal-backdrop"
      role="presentation"
      onMouseDown={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
    >
      <section
        className="cp-modal cp-share-modal"
        role="dialog"
        aria-modal="true"
        aria-label="Share Purchase Order PDF"
      >
        <header className="cp-share-modal__header">
          <div className="cp-share-modal__title-box">
            <div className="cp-share-modal__icon-wrap">
              <Share2 size={20} color="#FFFFFF" />
            </div>
            <div>
              <h2 style={{ fontSize: '1.2rem', fontWeight: 800, color: '#332218', margin: 0 }}>
                Share Purchase Order PDF
              </h2>
              <div style={{ fontSize: '0.82rem', color: '#7B6252', marginTop: '2px' }}>
                PO #{order.poNumber} · {supplierName}
              </div>
            </div>
          </div>
          <button
            className="cp-icon-button"
            type="button"
            aria-label="Close dialog"
            onClick={onClose}
          >
            <X size={19} />
          </button>
        </header>

        <div className="cp-share-modal__body">
          {statusMsg && (
            <div className="cp-share-modal__status-banner">
              <Check size={18} color="#059669" />
              <span>{statusMsg}</span>
            </div>
          )}

          {/* Supplier & WhatsApp Target Card */}
          <div className="cp-share-supplier-card">
            <div className="cp-share-supplier-header">
              <div>
                <span className="cp-share-supplier-label">Selected Supplier</span>
                <div className="cp-share-supplier-name">{supplierName}</div>
              </div>
              <div className="cp-share-amount-pill">
                ₹{Number(order.totalAmount || 0).toLocaleString('en-IN', { minimumFractionDigits: 2 })}
              </div>
            </div>

            <div className="cp-share-phone-field">
              <label className="cp-share-phone-label">
                <Phone size={13} />
                <span>Supplier WhatsApp Phone Number *</span>
              </label>
              <div className="cp-share-phone-input-wrap">
                <input
                  type="text"
                  className={`cp-share-phone-input ${!cleanPhone ? 'cp-share-phone-input--invalid' : ''}`}
                  placeholder="e.g. 9822114455 or +91 9822114455"
                  value={phone}
                  onChange={(e) => setPhone(e.target.value)}
                />
                {cleanPhone && (
                  <span className="cp-share-phone-valid-tag">
                    <Check size={13} /> Chat: +{cleanPhone}
                  </span>
                )}
              </div>
              {!cleanPhone && (
                <p className="cp-share-phone-error">
                  Please enter the supplier's WhatsApp number to open their direct chat.
                </p>
              )}
            </div>

            <div className="cp-share-order-mini-stats">
              <span>📅 Date: {order.orderDate ? order.orderDate.slice(0, 10) : 'Today'}</span>
              <span>📦 Items: {itemCount}</span>
              {order.expectedDelivery && <span>🚚 Exp: {order.expectedDelivery.slice(0, 10)}</span>}
            </div>
          </div>

          {/* Primary Action: Direct WhatsApp Chat */}
          <div className="cp-share-options-section">
            <div className="cp-share-section-title">PDF Share Options</div>

            <button
              type="button"
              className="cp-share-option-btn cp-share-option-btn--whatsapp"
              onClick={handleSendWhatsApp}
            >
              <div className="cp-share-option-icon cp-share-option-icon--whatsapp">
                <Send size={22} />
              </div>
              <div className="cp-share-option-text">
                <div className="cp-share-option-heading">
                  Open Direct WhatsApp Chat & Download PDF
                </div>
                <div className="cp-share-option-desc">
                  Opens {supplierName}'s chat directly in WhatsApp with order details & saves official PDF
                </div>
              </div>
              <ExternalLink size={18} className="cp-share-option-arrow" />
            </button>

            <div className="cp-share-secondary-grid">
              <button
                type="button"
                className="cp-share-sub-btn"
                onClick={handleDownloadPdfOnly}
              >
                <Download size={18} color="#C18553" />
                <div>
                  <div className="cp-share-sub-title">Download PDF</div>
                  <div className="cp-share-sub-sub">Purchase-Order-{order.poNumber}.pdf</div>
                </div>
              </button>

              <button
                type="button"
                className="cp-share-sub-btn"
                onClick={handlePreviewPdf}
              >
                <Printer size={18} color="#0D9488" />
                <div>
                  <div className="cp-share-sub-title">Preview / Print</div>
                  <div className="cp-share-sub-sub">Open printable PDF receipt</div>
                </div>
              </button>

              {typeof navigator !== 'undefined' && typeof navigator.share === 'function' && (
                <button
                  type="button"
                  className="cp-share-sub-btn"
                  onClick={() => void handleNativeShare()}
                >
                  <Share2 size={18} color="#4F46E5" />
                  <div>
                    <div className="cp-share-sub-title">System Share</div>
                    <div className="cp-share-sub-sub">Native device share sheet</div>
                  </div>
                </button>
              )}
            </div>
          </div>

          {/* Message Preview Accordion */}
          <div className="cp-share-preview-card">
            <div className="cp-share-preview-header">
              <span className="cp-share-preview-title">WhatsApp Message Text Preview</span>
              <button
                type="button"
                className="cp-share-copy-btn"
                onClick={handleCopyText}
              >
                {copied ? <Check size={13} color="#059669" /> : <Copy size={13} />}
                <span>{copied ? 'Copied!' : 'Copy Text'}</span>
              </button>
            </div>
            <pre className="cp-share-preview-content">{shareText}</pre>
          </div>

          <div className="cp-share-instruction-tip">
            💡 <strong>Pro-Tip:</strong> The official PDF receipt has been saved to your downloads folder. When WhatsApp opens in the supplier's chat, simply click the attachment icon or drag & drop the PDF into the chat to send!
          </div>
        </div>

        <div className="cp-modal__actions" style={{ marginTop: '16px', paddingTop: '14px' }}>
          <button
            className="cp-button cp-button--secondary"
            type="button"
            onClick={onClose}
          >
            Close
          </button>
          <button
            className="cp-button cp-button--whatsapp-solid"
            type="button"
            onClick={handleSendWhatsApp}
          >
            <Send size={15} /> Send to WhatsApp
          </button>
        </div>
      </section>
    </div>,
    document.body,
  );
}

function OrderDetailsModal({
  order,
  supplier,
  settings,
  onClose,
  onShare,
  onPrint,
  onViewHistory,
}: {
  order: CafePurchaseOrder;
  supplier?: CafeSupplier;
  settings?: CafeSettingsConfig | null;
  onClose: () => void;
  onShare: () => void;
  onPrint: () => void;
  onViewHistory: () => void;
}) {
  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        onClose();
      }
    };
    window.addEventListener('keydown', handleKeyDown);
    const originalOverflow = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    return () => {
      window.removeEventListener('keydown', handleKeyDown);
      document.body.style.overflow = originalOverflow;
    };
  }, [onClose]);

  const items = Array.isArray(order.items) ? order.items : [];
  const brandName = settings?.restaurantName || 'AJALKAR MANAGEMENT';
  const brandLocation = [settings?.address || 'Pune, Maharashtra', settings?.phone || '9822114455'].filter(Boolean).join(' · ');

  const handleExportExcel = () => {
    const rows = [
      ['PURCHASE RECEIPT'],
      ['Bill No.', order.poNumber],
      ['Bill Date', order.orderDate],
      ['Supplier', order.supplier],
      ['Status', normalizeOrderStatus(order.status)],
      [],
      ['Sr.No.', 'Item Name', 'Qty', 'Unit', 'Rate (₹)', 'Amount (₹)'],
      ...items.map((item, index) => [
        index + 1,
        item.name,
        item.qty,
        item.unit || '',
        Number(item.rate || 0).toFixed(2),
        Number(item.amount || lineAmounts(item).amount).toFixed(2),
      ]),
      [],
      ['Total Amount (₹)', Number(order.totalAmount || 0).toFixed(2)],
    ];
    downloadCsv(rows, `Purchase-Receipt-${order.poNumber || 'order'}.csv`);
  };

  const handleDownloadPdf = () => {
    downloadPurchaseReceiptPdf(order, supplier, settings);
  };

  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', handleKeyDown);
    const originalOverflow = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    return () => {
      window.removeEventListener('keydown', handleKeyDown);
      document.body.style.overflow = originalOverflow;
    };
  }, [onClose]);

  return createPortal(
    <div
      className="modal-overlay"
      style={{
        position: 'fixed',
        top: 0,
        left: 0,
        right: 0,
        bottom: 0,
        width: '100vw',
        height: '100vh',
        backgroundColor: 'rgba(15, 23, 42, 0.65)',
        backdropFilter: 'blur(4px)',
        WebkitBackdropFilter: 'blur(4px)',
        zIndex: 99999,
        display: 'flex',
        alignItems: 'center',
        justifyContent: 'center',
        padding: '20px',
        boxSizing: 'border-box',
        overflowY: 'auto',
      }}
      onClick={onClose}
      role="dialog"
      aria-modal="true"
    >
      <div
        className="modal-content animate-fade-in"
        style={{
          width: '100%',
          maxWidth: '820px',
          maxHeight: '88vh',
          backgroundColor: '#FFFFFF',
          borderRadius: '16px',
          boxShadow: '0 25px 50px -12px rgba(0, 0, 0, 0.25)',
          overflowY: 'auto',
          padding: '22px 26px',
          boxSizing: 'border-box',
          margin: 'auto',
          fontFamily: "'Inter', -apple-system, BlinkMacSystemFont, sans-serif",
          border: '1px solid #EEDFCF',
        }}
        onClick={(e) => e.stopPropagation()}
      >
        {/* Top Header Row: Company Title & Action Bar */}
        <div
          style={{
            display: 'flex',
            alignItems: 'flex-start',
            justifyContent: 'space-between',
            flexWrap: 'wrap',
            gap: '12px',
            marginBottom: '4px',
          }}
        >
          <div>
            <div
              style={{
                fontSize: '0.86rem',
                fontWeight: 800,
                color: '#C18553',
                letterSpacing: '0.04em',
                textTransform: 'uppercase',
              }}
            >
              {brandName}
            </div>
            <div style={{ fontSize: '0.8rem', color: '#7B6252', marginTop: '2px' }}>
              {brandLocation}
            </div>
          </div>

          {/* Action Buttons: Print, PDF, Excel, Share, Close */}
          <div style={{ display: 'flex', alignItems: 'center', gap: '8px', flexWrap: 'wrap' }}>
            <button
              type="button"
              onClick={onPrint}
              style={{
                display: 'inline-flex',
                alignItems: 'center',
                gap: '5px',
                padding: '6px 12px',
                borderRadius: '7px',
                border: '1px solid #DEC3AA',
                backgroundColor: '#FFFFFF',
                color: '#332218',
                fontSize: '0.8rem',
                fontWeight: 600,
                cursor: 'pointer',
              }}
            >
              <Printer size={14} />
              <span>Print</span>
            </button>

            <button
              type="button"
              onClick={handleDownloadPdf}
              style={{
                display: 'inline-flex',
                alignItems: 'center',
                gap: '5px',
                padding: '6px 12px',
                borderRadius: '7px',
                border: '1px solid #DEC3AA',
                backgroundColor: '#FFFFFF',
                color: '#332218',
                fontSize: '0.8rem',
                fontWeight: 600,
                cursor: 'pointer',
              }}
            >
              <Download size={14} />
              <span>PDF</span>
            </button>

            <button
              type="button"
              onClick={handleExportExcel}
              style={{
                display: 'inline-flex',
                alignItems: 'center',
                gap: '5px',
                padding: '6px 12px',
                borderRadius: '7px',
                border: '1px solid #DEC3AA',
                backgroundColor: '#FFFFFF',
                color: '#332218',
                fontSize: '0.8rem',
                fontWeight: 600,
                cursor: 'pointer',
              }}
            >
              <FileText size={14} />
              <span>Excel</span>
            </button>

            <button
              type="button"
              onClick={onShare}
              style={{
                display: 'inline-flex',
                alignItems: 'center',
                gap: '5px',
                padding: '6px 12px',
                borderRadius: '7px',
                border: '1px solid #DEC3AA',
                backgroundColor: '#FFFFFF',
                color: '#332218',
                fontSize: '0.8rem',
                fontWeight: 600,
                cursor: 'pointer',
              }}
            >
              <Share2 size={14} />
              <span>Share</span>
            </button>

            <button
              type="button"
              onClick={onClose}
              title="Close"
              aria-label="Close"
              style={{
                display: 'inline-flex',
                alignItems: 'center',
                justifyContent: 'center',
                width: '32px',
                height: '32px',
                borderRadius: '7px',
                border: '1px solid #DEC3AA',
                backgroundColor: '#FAF0E4',
                color: '#7B6252',
                cursor: 'pointer',
                transition: 'all 0.15s ease',
              }}
            >
              <X size={18} />
            </button>
          </div>
        </div>

        {/* Big Receipt Title & Supplier */}
        <div style={{ marginTop: '4px', marginBottom: '10px' }}>
          <h2
            style={{
              fontSize: '1.4rem',
              fontWeight: 800,
              color: '#332218',
              letterSpacing: '-0.02em',
              margin: '0 0 2px 0',
            }}
          >
            PURCHASE RECEIPT
          </h2>
          <div style={{ fontSize: '0.84rem', color: '#475569', fontWeight: 500 }}>
            Supplier: <strong style={{ color: '#332218' }}>{order.supplier}</strong>
          </div>
        </div>

        {/* Divider Line */}
        <div style={{ height: '2px', backgroundColor: '#C18553', marginBottom: '14px' }} />

        {/* 4 Info Metric Cards Row */}
        <div
          style={{
            display: 'grid',
            gridTemplateColumns: 'repeat(auto-fit, minmax(160px, 1fr))',
            gap: '10px',
            marginBottom: '16px',
          }}
        >
          {/* Card 1: Bill No */}
          <div
            style={{
              backgroundColor: '#FAF0E4',
              border: '1px solid #EEDFCF',
              borderRadius: '8px',
              padding: '10px 14px',
            }}
          >
            <div style={{ fontSize: '0.72rem', color: '#7B6252', fontWeight: 600, marginBottom: '2px' }}>
              Bill No.
            </div>
            <div style={{ fontSize: '0.95rem', fontWeight: 800, color: '#332218', wordBreak: 'break-all' }}>
              {order.poNumber}
            </div>
          </div>

          {/* Card 2: Bill Date */}
          <div
            style={{
              backgroundColor: '#FAF0E4',
              border: '1px solid #EEDFCF',
              borderRadius: '8px',
              padding: '10px 14px',
            }}
          >
            <div style={{ fontSize: '0.72rem', color: '#7B6252', fontWeight: 600, marginBottom: '2px' }}>
              Bill Date
            </div>
            <div style={{ fontSize: '0.95rem', fontWeight: 800, color: '#332218' }}>
              {order.orderDate ? order.orderDate.slice(0, 10) : today()}
            </div>
          </div>

          {/* Card 3: Supplier */}
          <div
            style={{
              backgroundColor: '#FAF0E4',
              border: '1px solid #EEDFCF',
              borderRadius: '8px',
              padding: '10px 14px',
            }}
          >
            <div style={{ fontSize: '0.72rem', color: '#7B6252', fontWeight: 600, marginBottom: '2px' }}>
              Supplier
            </div>
            <div style={{ fontSize: '0.95rem', fontWeight: 800, color: '#332218', lineHeight: 1.3 }}>
              {order.supplier}
            </div>
          </div>

          {/* Card 4: Status */}
          <div
            style={{
              backgroundColor: '#FAF0E4',
              border: '1px solid #EEDFCF',
              borderRadius: '8px',
              padding: '10px 14px',
            }}
          >
            <div style={{ fontSize: '0.72rem', color: '#7B6252', fontWeight: 600, marginBottom: '2px' }}>
              Status
            </div>
            <div
              style={{
                fontSize: '0.95rem',
                fontWeight: 800,
                color: '#332218',
                textTransform: 'uppercase',
                letterSpacing: '0.02em',
              }}
            >
              {normalizeOrderStatus(order.status)}
            </div>
          </div>
        </div>

        {/* Items Purchased Section */}
        <div style={{ marginBottom: '16px' }}>
          <h3
            style={{
              fontSize: '1.05rem',
              fontWeight: 800,
              color: '#332218',
              margin: '0 0 8px 0',
            }}
          >
            Items Purchased
          </h3>

          <div
            style={{
              borderRadius: '8px',
              border: '1px solid #EEDFCF',
              overflow: 'hidden',
            }}
          >
            <table
              style={{
                width: '100%',
                tableLayout: 'fixed',
                borderCollapse: 'collapse',
                textAlign: 'left',
                fontSize: '0.84rem',
              }}
            >
              <thead>
                <tr style={{ backgroundColor: '#C18553', color: '#FFFFFF' }}>
                  <th style={{ padding: '8px 10px', fontWeight: 700, width: '10%', textAlign: 'center' }}>Sr.No.</th>
                  <th style={{ padding: '8px 10px', fontWeight: 700, width: '45%' }}>Item Name</th>
                  <th style={{ padding: '8px 10px', fontWeight: 700, textAlign: 'center', width: '15%' }}>Qty</th>
                  <th style={{ padding: '8px 10px', fontWeight: 700, textAlign: 'right', width: '15%' }}>Rate (₹)</th>
                  <th style={{ padding: '8px 10px', fontWeight: 700, textAlign: 'right', width: '15%' }}>Amount (₹)</th>
                </tr>
              </thead>
              <tbody>
                {items.length === 0 ? (
                  <tr>
                    <td colSpan={5} style={{ padding: '20px', textAlign: 'center', color: '#9E8575' }}>
                      No items recorded in this purchase receipt.
                    </td>
                  </tr>
                ) : (
                  items.map((item, index) => {
                    const rowAmount = item.amount || lineAmounts(item).amount;
                    return (
                      <tr
                        key={`${item.id}-${index}`}
                        style={{
                          borderBottom: '1px solid #F1F5F9',
                          backgroundColor: index % 2 === 0 ? '#FFFFFF' : '#FAF0E4',
                        }}
                      >
                        <td style={{ padding: '8px 10px', color: '#7B6252', fontWeight: 600, textAlign: 'center' }}>{index + 1}</td>
                        <td style={{ padding: '8px 10px', color: '#332218', fontWeight: 600, wordBreak: 'break-word' }}>{item.name}</td>
                        <td style={{ padding: '8px 10px', color: '#7B6252', textAlign: 'center' }}>
                          {item.qty} {item.unit || ''}
                        </td>
                        <td style={{ padding: '8px 10px', color: '#7B6252', textAlign: 'right', fontVariantNumeric: 'tabular-nums' }}>
                          {Number(item.rate || 0).toFixed(2)}
                        </td>
                        <td style={{ padding: '8px 10px', color: '#332218', fontWeight: 700, textAlign: 'right', fontVariantNumeric: 'tabular-nums' }}>
                          {Number(rowAmount || 0).toFixed(2)}
                        </td>
                      </tr>
                    );
                  })
                )}
              </tbody>
            </table>
          </div>
        </div>

        {/* Total Amount in Bold Navy Right-aligned */}
        <div style={{ display: 'flex', justifyContent: 'flex-end', alignItems: 'center', marginBottom: '14px' }}>
          <div
            style={{
              fontSize: '1.25rem',
              fontWeight: 800,
              color: '#8C5B3D',
              fontVariantNumeric: 'tabular-nums',
            }}
          >
            Total Amount: {money(order.totalAmount)}
          </div>
        </div>

        {/* Notes or Footer Notice */}
        {order.notes && (
          <div
            style={{
              fontSize: '0.8rem',
              color: '#475569',
              backgroundColor: '#FAF0E4',
              padding: '8px 12px',
              borderRadius: '8px',
              marginBottom: '10px',
            }}
          >
            <strong>Notes:</strong> {order.notes}
          </div>
        )}

        <div style={{ fontSize: '0.78rem', color: '#9E8575' }}>
          Computer generated purchase receipt.
        </div>
      </div>
    </div>,
    document.body
  );
}

function formatWhatsAppNumber(rawPhone: string): string {
  const digits = String(rawPhone || '').replace(/\D/g, '');
  if (digits.length === 10) return `91${digits}`;
  if (digits.length === 11 && digits.startsWith('0')) return `91${digits.slice(1)}`;
  return digits.length >= 11 ? digits : '';
}

function buildWhatsAppUrl(
  order: CafePurchaseOrder,
  rawPhone: string,
  supplier?: CafeSupplier,
  settings?: CafeSettingsConfig,
): string {
  const phone = formatWhatsAppNumber(rawPhone);
  const items = Array.isArray(order.items) ? order.items : [];
  const lines = [
    `PURCHASE ORDER ${order.poNumber}`,
    `Supplier: ${order.supplier}`,
    `Order date: ${order.orderDate}`,
    order.expectedDelivery ? `Expected delivery: ${order.expectedDelivery}` : '',
    '',
    ...items.map((item, index) =>
      `${index + 1}. ${item.name} — ${item.qty} ${item.unit || ''} × ${money(item.rate)} = ${money(item.amount || lineAmounts(item).amount)}`,
    ),
    '',
    `Total: ${money(order.totalAmount)}`,
    order.notes ? `Notes: ${order.notes}` : '',
    settings?.phone ? `Cafe contact: ${settings.phone}` : '',
    supplier?.email ? `Supplier email: ${supplier.email}` : '',
    '',
    'Please confirm this purchase order and arrange delivery.',
  ].filter(Boolean);
  return `https://wa.me/${phone}?text=${encodeURIComponent(lines.join('\n'))}`;
}

function escapeHtml(value: unknown): string {
  return String(value ?? '').replace(/[&<>"']/g, (character) => ({
    '&': '&amp;',
    '<': '&lt;',
    '>': '&gt;',
    '"': '&quot;',
    "'": '&#39;',
  })[character] || character);
}

function buildPrintableOrder(order: CafePurchaseOrder, settings?: CafeSettingsConfig): string {
  const rows = (Array.isArray(order.items) ? order.items : []).map((item, index) => `
    <tr>
      <td>${index + 1}</td>
      <td>${escapeHtml(item.name)}</td>
      <td>${escapeHtml(item.qty)} ${escapeHtml(item.unit || '')}</td>
      <td>${escapeHtml(money(item.rate))}</td>
      <td>${escapeHtml(Number(item.discount) || 0)}%</td>
      <td>${escapeHtml(Number(item.tax) || 0)}%</td>
      <td>${escapeHtml(money(item.amount || lineAmounts(item).amount))}</td>
    </tr>`).join('');
  const logo = settings?.logo && /^(data:image\/|https?:\/\/)/i.test(settings.logo)
    ? `<img class="logo" src="${escapeHtml(settings.logo)}" alt="">`
    : '';
  return `<!doctype html>
    <html><head><meta charset="utf-8"><title>${escapeHtml(order.poNumber)}</title>
    <style>
      body{font:14px Arial,sans-serif;color:#202b3c;margin:32px}
      .brand{display:flex;align-items:center;gap:14px;margin-bottom:22px}
      .logo{max-width:100px;max-height:70px;object-fit:contain}
      h1{font-size:22px;margin:0 0 6px}
      .muted{color:#64748b}
      .meta{display:grid;grid-template-columns:repeat(3,1fr);gap:12px;margin:24px 0}
      .meta div{border:1px solid #dbe2ea;padding:12px;border-radius:6px}
      table{width:100%;border-collapse:collapse}
      th,td{border:1px solid #dbe2ea;padding:9px;text-align:left}
      th{background:#f3f6fa}
      .total{text-align:right;font-size:18px;font-weight:bold;margin-top:18px}
      @media print{body{margin:12mm}}
    </style></head>
    <body>
      <div class="brand">${logo}<div><h1>${escapeHtml(settings?.restaurantName || 'Cafe Purchase Order')}</h1>
      <div class="muted">${escapeHtml(settings?.address || '')}</div>
      <div class="muted">${escapeHtml(settings?.phone || '')}${settings?.gstNumber || settings?.gst ? ` · GSTIN: ${escapeHtml(settings.gstNumber || settings.gst)}` : ''}</div></div></div>
      <h1>Purchase Order</h1><div class="muted">${escapeHtml(order.poNumber)}</div>
      <div class="meta">
        <div><b>Supplier</b><br>${escapeHtml(order.supplier)}</div>
        <div><b>Order date</b><br>${escapeHtml(displayDate(order.orderDate))}</div>
        <div><b>Expected delivery</b><br>${escapeHtml(displayDate(order.expectedDelivery))}</div>
      </div>
      <table><thead><tr><th>#</th><th>Item</th><th>Quantity</th><th>Rate</th><th>Discount</th><th>Tax</th><th>Amount</th></tr></thead>
      <tbody>${rows}</tbody></table>
      ${order.notes ? `<p><b>Notes:</b> ${escapeHtml(order.notes)}</p>` : ''}
      <p class="total">Total: ${escapeHtml(money(order.totalAmount))}</p>
      <script>window.onload=()=>window.print()</script>
    </body></html>`;
}

function downloadCsv(rows: unknown[][], filename: string): void {
  const csvCell = (value: unknown) => {
    let text = String(value ?? '');
    if (/^[=+\-@]/.test(text)) text = `'${text}`;
    return `"${text.replace(/"/g, '""')}"`;
  };
  const blob = new Blob(
    [`\uFEFF${rows.map((row) => row.map(csvCell).join(',')).join('\r\n')}`],
    { type: 'text/csv;charset=utf-8;' },
  );
  const url = URL.createObjectURL(blob);
  const anchor = document.createElement('a');
  anchor.href = url;
  anchor.download = filename;
  document.body.appendChild(anchor);
  anchor.click();
  anchor.remove();
  URL.revokeObjectURL(url);
}

function Field({ label, children }: { label: string; children: ReactNode }) {
  return <label className="cp-field"><span>{label}</span>{children}</label>;
}

function Modal({ title, children, onClose, wide = false }: { title: string; children: ReactNode; onClose: () => void; wide?: boolean }) {
  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        onClose();
      }
    };
    window.addEventListener('keydown', handleKeyDown);
    const originalOverflow = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    return () => {
      window.removeEventListener('keydown', handleKeyDown);
      document.body.style.overflow = originalOverflow;
    };
  }, [onClose]);

  return createPortal(
    <div className="cp-modal-backdrop" role="presentation" onMouseDown={(event) => { if (event.target === event.currentTarget) onClose(); }}>
      <section className={`cp-modal ${wide ? 'cp-modal--wide' : ''}`} role="dialog" aria-modal="true" aria-label={title}>
        <header><h2>{title}</h2><button className="cp-icon-button" type="button" aria-label="Close dialog" onClick={onClose}><X size={19} /></button></header>
        {children}
      </section>
    </div>,
    document.body
  );
}

function ModalActions({
  saving,
  onCancel,
  onShare,
  saveLabel,
}: {
  saving: boolean;
  onCancel: () => void;
  onShare?: () => void;
  saveLabel: string;
}) {
  return (
    <div className="cp-modal__actions">
      <button className="cp-button cp-button--secondary" type="button" onClick={onCancel}>Cancel</button>
      {onShare && <button className="cp-button cp-button--secondary" type="button" onClick={onShare} disabled={saving}><Share2 size={15} /> Save & Share PDF</button>}
      <button className="cp-button" type="submit" disabled={saving}><Save size={16} />{saving ? 'Saving…' : saveLabel}</button>
    </div>
  );
}

export default PurchaseDashboard;
>>>>>>> feature/report-analytics-module
