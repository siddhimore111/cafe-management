import React, { useState, useEffect, useMemo, useRef } from 'react';
import { createPortal } from 'react-dom';
import { useSearchParams, useNavigate } from 'react-router-dom';
import { cafeService } from '../services/cafeService';
import { useRealTimeSync } from '../services/realTimeSyncService';
import { CafePayment, CafeBill, CafeSettingsConfig } from '../types';
import { useToast } from '../context/ToastContext';
import { useAuth } from '../context/AuthContext';
import { Modal } from '../common/Modal';
import {
  CreditCard,
  QrCode,
  Banknote,
  Wallet,
  CheckCircle,
  Clock,
  Printer,
  Zap,
  Search,
  ArrowRight,
  TrendingUp,
  ReceiptIndianRupee,
  AlertCircle,
  FileText,
  Building2,
  Calendar,
  Sparkles,
  Check,
  Tag,
  RefreshCw,
  Download,
  ChevronDown,
  X,
  Filter,
  FileSpreadsheet,
  Share2,
  UtensilsCrossed,
  Maximize2,
<<<<<<< Updated upstream
=======
  Copy,
  MessageCircle,
  Phone,
>>>>>>> Stashed changes
} from 'lucide-react';
import { translateDbText } from './dbTranslate';
import {
  buildReceiptShareMessage,
  downloadBillReceiptPdf,
  shareBillReceiptPdf,
  shareBillReceiptWhatsApp,
} from './sharePdf';
import { exportPaymentsReportPdf } from '../utils/exportDownloadService';
import { useCafeLanguage } from './useCafeLanguage';
import { printBillHardware } from '../services/hardwarePrintService';
import { bluetoothPrinterService } from '../services/bluetoothPrinterService';
import { printBillViaBluetooth } from '../services/bluetoothPrintSlipService';
import { useCountUp } from './useCountUp';
import { Pagination } from '../common/Pagination';
import {
  CafeTable,
  CafePageHeader,
  CafeStatCard,
  CafeStatGrid,
  CafeBadge,
  CafeSearchBar,
  getPaymentMethodBadgeConfig,
} from './components';
import './Payments.css';

type PaymentTab = 'ALL' | 'PENDING' | 'COMPLETED' | 'FAILED' | 'CANCELLED';
type DateFilterOption = 'TODAY' | 'YESTERDAY' | 'THIS_WEEK' | 'THIS_MONTH' | 'ALL';

const renderPaymentMethodTag = (method: string) => {
  const cfg = getPaymentMethodBadgeConfig(method);
  return (
    <CafeBadge
      variant={cfg.variant}
      icon={cfg.icon}
      label={cfg.label}
    />
  );
};

export const Payments: React.FC = () => {
  const [searchParams, setSearchParams] = useSearchParams();
  const { showToast } = useToast();
  const { language, t: dict } = useCafeLanguage();
  const { user, selectedBranchId } = useAuth();
  const effectiveBranchId = useMemo(() => {
    if (selectedBranchId != null) return Number(selectedBranchId);
    if (user?.branchId != null) return Number(user.branchId);
    return 1;
  }, [user?.branchId, selectedBranchId]);

  const [payments, setPayments] = useState<CafePayment[]>([]);
  const [bills, setBills] = useState<CafeBill[]>([]);
  const [settings, setSettings] = useState<CafeSettingsConfig | null>(null);
  const navigate = useNavigate();
  const configuredUpiId = (settings?.upiId || '').trim();
  const hasConfiguredUpi = Boolean(configuredUpiId && configuredUpiId.includes('@'));
  const [loading, setLoading] = useState(true);
  const [isRefreshing, setIsRefreshing] = useState(false);
  const isRefreshingRef = React.useRef(false);
  const [backendConnected, setBackendConnected] = useState(true);
  const [backendError, setBackendError] = useState<string | null>(null);
  const [activeTab, setActiveTab] = useState<PaymentTab>('PENDING');
  const hasUserSelectedTab = useRef(false);
  const [searchQuery, setSearchQuery] = useState('');
  const [selectedPaymentMethods, setSelectedPaymentMethods] = useState<string[]>(['ALL']);
  const [discountFilter, setDiscountFilter] = useState<'ALL' | 'WITH_DISCOUNT' | 'NO_DISCOUNT'>('ALL');
  const [showMethodDropdown, setShowMethodDropdown] = useState(false);
  const [showDiscountDropdown, setShowDiscountDropdown] = useState(false);
  const [dateFilter, setDateFilter] = useState<DateFilterOption>('TODAY');
  const [showDateDropdown, setShowDateDropdown] = useState(false);
  const methodDropdownRef = useRef<HTMLDivElement>(null);
  const discountDropdownRef = useRef<HTMLDivElement>(null);
  const dateDropdownRef = useRef<HTMLDivElement>(null);

  // Collect Payment Modal
  const [isCollectModalOpen, setIsCollectModalOpen] = useState(false);
  const [selectedBillToPay, setSelectedBillToPay] = useState<CafeBill | null>(null);
  const [selectedMethod, setSelectedMethod] = useState<string>('UPI');
  const [transactionRef, setTransactionRef] = useState('');
  const [paymentNotes, setPaymentNotes] = useState('');
  const [isProcessing, setIsProcessing] = useState(false);
  const [paymentFormErrors, setPaymentFormErrors] = useState<Record<string, string>>({});
  const [isQrZoomed, setIsQrZoomed] = useState<boolean>(false);

  // View Receipt Modal
  const [isReceiptModalOpen, setIsReceiptModalOpen] = useState(false);
  const [activeReceiptBill, setActiveReceiptBill] = useState<CafeBill | null>(null);
  const [activeReceiptPayment, setActiveReceiptPayment] = useState<CafePayment | null>(null);

  // Share Invoice Modal
  const [shareModalTarget, setShareModalTarget] = useState<{ bill: CafeBill; payment?: CafePayment | null } | null>(null);
  const [sharePhoneInput, setSharePhoneInput] = useState('');
  const [isSharingPdf, setIsSharingPdf] = useState(false);

  // Discount States for Settlement
  const [discountType, setDiscountType] = useState<'PERCENT' | 'FLAT'>('PERCENT');
  const [discountValue, setDiscountValue] = useState<number | ''>('');
  const [discountReason, setDiscountReason] = useState<string>('');

  // Export Dropdown State
  const [showExportMenu, setShowExportMenu] = useState(false);
  const exportDropdownRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const handleClickOutside = (event: MouseEvent) => {
      const target = event.target as Node;
      if (exportDropdownRef.current && !exportDropdownRef.current.contains(target)) {
        setShowExportMenu(false);
      }
      if (methodDropdownRef.current && !methodDropdownRef.current.contains(target)) {
        setShowMethodDropdown(false);
      }
      if (discountDropdownRef.current && !discountDropdownRef.current.contains(target)) {
        setShowDiscountDropdown(false);
      }
      if (dateDropdownRef.current && !dateDropdownRef.current.contains(target)) {
        setShowDateDropdown(false);
      }
    };
    document.addEventListener('mousedown', handleClickOutside);
    return () => document.removeEventListener('mousedown', handleClickOutside);
  }, []);

  const loadData = async (forceSettingsRefresh = false): Promise<boolean> => {
    try {
      const [payList, billList, sett] = await Promise.all([
        cafeService.getPayments(undefined, effectiveBranchId),
        cafeService.getBills(undefined, effectiveBranchId),
        cafeService.getSettings(forceSettingsRefresh),
      ]);
      const branchPays = Array.isArray(payList)
        ? payList.filter((p) => ((p as any).branchId != null ? Number((p as any).branchId) : 1) === effectiveBranchId)
        : [];
      const branchBills = Array.isArray(billList)
        ? billList.filter((b) => ((b as any).branchId != null ? Number((b as any).branchId) : 1) === effectiveBranchId)
        : [];
      setPayments(branchPays);
      setBills(branchBills);
      setSettings(sett);
      setBackendConnected(true);
      setBackendError(null);

      // Auto-open if query params specify billId or table
      const targetBillId = searchParams.get('billId');
      const targetTable = searchParams.get('table');

      if (targetBillId && Array.isArray(billList)) {
        const found = billList.find((b) => b.id === targetBillId || b.billNumber === targetBillId);
        if (found && (found.status === 'BILL_REQUESTED' || (found.status as string) === 'PENDING')) {
          openCollectModal(found, sett);
        }
      } else if (targetTable && Array.isArray(billList)) {
        const found = billList.find(
          (b) =>
            b.tableNumber?.toUpperCase() === targetTable.toUpperCase() &&
            (b.status === 'BILL_REQUESTED' || (b.status as string) === 'PENDING')
        );
        if (found) {
          openCollectModal(found, sett);
        }
      }
      return true;
    } catch (err: any) {
      console.error('Failed to load cafe payments data from backend:', err);
      const msg = err?.message || 'Backend server is not reachable on http://localhost:8080/api. Please ensure backend is running.';
      setBackendConnected(false);
      setBackendError(msg);
      showToast('error', 'Failed to load cafe payments data');
      return false;
    } finally {
      setLoading(false);
    }
  };

  const handleRefresh = async () => {
    if (isRefreshing || isRefreshingRef.current) return;
    isRefreshingRef.current = true;
    setIsRefreshing(true);
    hasUserSelectedTab.current = false;
    try {
      await loadData();
    } catch (err: any) {
      console.error('Failed to refresh payments', err);
      showToast('error', err?.message || 'Failed to refresh payments');
    } finally {
      setIsRefreshing(false);
      isRefreshingRef.current = false;
    }
  };

  useEffect(() => {
    loadData();

    // Auto-polling interval: continuously keeps Web in sync with Mobile and backend database
    const interval = setInterval(() => {
      loadData();
    }, 3500);

    const handleUpdate = () => {
      loadData(true);
    };

    window.addEventListener('cafe_data_updated', handleUpdate);
    window.addEventListener('cafe_settings_updated', handleUpdate);
    window.addEventListener('cafe_branch_changed', handleUpdate);
    return () => {
      clearInterval(interval);
      window.removeEventListener('cafe_data_updated', handleUpdate);
      window.removeEventListener('cafe_settings_updated', handleUpdate);
      window.removeEventListener('cafe_branch_changed', handleUpdate);
    };
  }, [effectiveBranchId]);

  // Real-time synchronization when bills, orders, payments or tables are modified
  useRealTimeSync(
    ['BILL_CREATED', 'BILL_UPDATED', 'PAYMENT_RECORDED', 'ORDER_CREATED', 'ORDER_UPDATED', 'TABLE_UPDATED', 'SETTINGS_UPDATED', 'BRANCH_UPDATED'],
    (event) => {
      if (!event.branchId || !effectiveBranchId || Number(event.branchId) === Number(effectiveBranchId)) {
        loadData(event.eventType === 'SETTINGS_UPDATED');
      }
    },
    [effectiveBranchId]
  );

  // Available payment methods synced from Cafe Settings (defaults + enabled custom methods)
  const availablePaymentMethods = useMemo(() => {
    const getSlot = (nameOrId: string, isCustom?: boolean): 'CASH' | 'UPI' | 'CARD' | null => {
      const l = (nameOrId || '').trim().toLowerCase();
      if (l === 'cash') return 'CASH';
      if (l === 'upi') return 'UPI';
      if (l === 'card') return 'CARD';
      if (isCustom) return null;
      if (l === 'cash in till') return 'CASH';
      if (l === 'upi / qr' || l === 'upi / qr code') return 'UPI';
      if (l === 'card / pos' || l === 'card (pos machine)') return 'CARD';
      return null;
    };

    const configuredItems = Array.isArray(settings?.paymentMethodItems) && settings.paymentMethodItems.length > 0
      ? settings.paymentMethodItems.filter((m) => m.enabled)
      : null;

    if (configuredItems && configuredItems.length > 0) {
      return configuredItems.map((m) => {
        const slot = getSlot(m.id || m.name, m.isCustom);
        if (slot === 'CASH') return { id: 'CASH', label: m.name || 'Cash', icon: <Banknote size={17} /> };
        if (slot === 'UPI') return { id: 'UPI', label: m.name || 'UPI / QR', icon: <QrCode size={17} /> };
        if (slot === 'CARD') return { id: 'CARD', label: m.name || 'Card / POS', icon: <CreditCard size={17} /> };
        return { id: m.id || m.name.toUpperCase().replace(/\s+/g, '_'), label: m.name, icon: <Tag size={17} /> };
      });
    }

    const tagList = Array.isArray(settings?.paymentMethods) && settings?.paymentMethods.length > 0
      ? settings.paymentMethods
      : Array.isArray(settings?.onlinePaymentMethods) && settings?.onlinePaymentMethods.length > 0
      ? settings.onlinePaymentMethods
      : [];

    if (tagList.length > 0) {
      return tagList.map((tag) => {
        const slot = getSlot(tag);
        if (slot === 'CASH') return { id: 'CASH', label: tag, icon: <Banknote size={17} /> };
        if (slot === 'UPI') return { id: 'UPI', label: tag, icon: <QrCode size={17} /> };
        if (slot === 'CARD') return { id: 'CARD', label: tag, icon: <CreditCard size={17} /> };
        return { id: tag.toUpperCase().replace(/\s+/g, '_'), label: tag, icon: <Tag size={17} /> };
      });
    }

    const list: { id: string; label: string; icon: React.ReactNode }[] = [];
    if (settings?.cashEnabled ?? true) {
      list.push({ id: 'CASH', label: 'Cash', icon: <Banknote size={17} /> });
    }
    if (settings?.upiEnabled ?? true) {
      list.push({ id: 'UPI', label: 'UPI / QR', icon: <QrCode size={17} /> });
    }
    if (settings?.cardEnabled ?? true) {
      list.push({ id: 'CARD', label: 'Card / POS', icon: <CreditCard size={17} /> });
    }
    return list;
  }, [settings]);

  // Live calculation of bill totals factoring in discount
  const computedModalBill = useMemo(() => {
    if (!selectedBillToPay) return null;
    const subtotal = selectedBillToPay.subtotal || 0;
    let discAmount = 0;
    const val = Number(discountValue) || 0;
    if (val > 0) {
      if (discountType === 'PERCENT') {
        discAmount = Number(((subtotal * Math.min(100, val)) / 100).toFixed(2));
      } else {
        discAmount = Math.min(subtotal, val);
      }
    }

    const taxable = Math.max(0, subtotal - discAmount);
    const gstRate = Number(selectedBillToPay.gstRate || 0);
    const gstAmount = Number(((taxable * gstRate) / 100).toFixed(2));
    const scRate = Number(selectedBillToPay.serviceChargeRate || 0);
    const scAmount = Number(((taxable * scRate) / 100).toFixed(2));

    const preRound = taxable + gstAmount + scAmount;
    const roundOff = settings?.roundOff ?? true;
    const gTotal = roundOff ? Math.round(preRound) : Number(preRound.toFixed(2));
    const rOff = Number((gTotal - preRound).toFixed(2));

    return {
      subtotal,
      discountAmount: discAmount,
      discountPercentage: discountType === 'PERCENT' ? (Number(discountValue) || 0) : undefined,
      taxable,
      gstRate,
      gstAmount,
      serviceChargeRate: scRate,
      serviceChargeAmount: scAmount,
      roundOff: rOff,
      grandTotal: gTotal,
    };
  }, [selectedBillToPay, discountType, discountValue, settings]);

  const openCollectModal = (bill: CafeBill, currentSettings?: CafeSettingsConfig | null) => {
    setSelectedBillToPay(bill);
    setDiscountType(bill.discountPercentage ? 'PERCENT' : 'FLAT');
    setDiscountValue(bill.discountPercentage || bill.discountAmount || '');
    setDiscountReason(bill.discountReason || '');
    setTransactionRef('');
    setPaymentNotes('');
    setPaymentFormErrors({});

    // If bill.items is not present or empty, fetch the full bill by ID or order items to ensure menu is always loaded
    if (!bill.items || bill.items.length === 0) {
      const loadOrderItemsFallback = () => {
        if (bill.orderId) {
          cafeService.getOrderById(bill.orderId).then((order) => {
            if (order && order.items && order.items.length > 0) {
              setSelectedBillToPay((prev) => (prev ? { ...prev, items: order.items as any } : prev));
            }
          }).catch(() => {});
        }
      };

      cafeService.getBillById(bill.id || bill.billNumber).then((fullBill) => {
        if (fullBill && fullBill.items && fullBill.items.length > 0) {
          setSelectedBillToPay((prev) => (prev?.id === bill.id || prev?.billNumber === bill.billNumber ? fullBill : prev));
        } else {
          loadOrderItemsFallback();
        }
      }).catch((e) => {
        console.warn('Could not load bill details for modal:', e);
        loadOrderItemsFallback();
      });
    }

    const upiMethod = availablePaymentMethods.find(m => m.id?.toUpperCase() === 'UPI')?.id;
    const defaultMethod = upiMethod || availablePaymentMethods[0]?.id || 'UPI';
    setSelectedMethod(defaultMethod);
    setIsCollectModalOpen(true);
  };

  const handleProcessPayment = async () => {
    if (!selectedBillToPay || !computedModalBill) return;

    const errs: Record<string, string> = {};

    if (!selectedMethod) {
      errs.method = 'Please select a payment method.';
    }

    if (discountValue !== '' && Number(discountValue) > 0) {
      const dNum = Number(discountValue);
      if (discountType === 'PERCENT' && (dNum < 0 || dNum > 100)) {
        errs.discount = 'Discount percentage must be between 0% and 100%.';
      } else if (discountType === 'FLAT' && (dNum < 0 || dNum > computedModalBill.subtotal)) {
        errs.discount = `Flat discount cannot exceed subtotal (₹${computedModalBill.subtotal.toFixed(2)}).`;
      }
    }

    if (Object.keys(errs).length > 0) {
      setPaymentFormErrors(errs);
      showToast('error', Object.values(errs)[0]);
      return;
    }

    setPaymentFormErrors({});

    try {
      setIsProcessing(true);
      const res = await cafeService.processPayment({
        billId: selectedBillToPay.id,
        branchId: effectiveBranchId,
        amount: computedModalBill.grandTotal,
        paymentMethod: selectedMethod as any,
        transactionRef: transactionRef.trim() || undefined,
        customerName: selectedBillToPay.customerName,
        notes: paymentNotes,
        discountAmount: computedModalBill.discountAmount,
        discountPercentage: computedModalBill.discountPercentage,
        discountReason: discountReason.trim() || undefined,
      });

      if (res.table?.id || selectedBillToPay.tableId || selectedBillToPay.tableNumber) {
        const tableTarget = res.table?.id || selectedBillToPay.tableId || selectedBillToPay.tableNumber;
        try {
          await cafeService.updateTableStatus(tableTarget!, 'AVAILABLE');
        } catch {
          // Table updated
        }
      }

      showToast(
        'success',
        `Payment ${res.payment.paymentId} confirmed via ${selectedMethod}! ${
          res.table || selectedBillToPay.tableNumber
            ? `Table ${res.table?.tableNumber || selectedBillToPay.tableNumber} is now available.`
            : 'Order completed.'
        }`
      );

      setIsCollectModalOpen(false);
      setSelectedBillToPay(null);

      // 1. Immediately remove ?billId= or ?table= from URL so it doesn't re-trigger or stay stale
      try {
        setSearchParams({}, { replace: true });
      } catch (e) {
        // ignore
      }

      // 2. Immediately optimistically update bills and payments in React state for instant 0ms UI update
      setBills((prevBills) =>
        prevBills.map((b) =>
          b.id === res.bill.id || b.billNumber === res.bill.billNumber
            ? { ...b, ...res.bill, status: 'PAID' as const, paidAt: new Date().toISOString() }
            : b
        )
      );

      if (res.payment) {
        setPayments((prevPayments) => [
          res.payment,
          ...prevPayments.filter((p) => p.id !== res.payment.id && p.paymentId !== res.payment.paymentId),
        ]);
      }

      // 3. Invalidate in-flight dedupe cache so fresh data is fetched
      cafeService.clearCache();

<<<<<<< Updated upstream
      // Do NOT open receipt preview modal or trigger auto-print/PDF after settlement
      setActiveReceiptBill(res.bill);
      setActiveReceiptPayment(res.payment);
      setIsReceiptModalOpen(false);
=======
      // Do NOT open receipt preview modal after settlement
      setActiveReceiptBill(res.bill);
      setActiveReceiptPayment(res.payment);
      setIsReceiptModalOpen(false);

      // Directly auto-print bill to connected printer (Bluetooth or hardware thermal printer)
      const triggerAutoDirectPrint = async (bill: CafeBill, payment: any) => {
        if (!bill?.id) return;
        // 1. Try Bluetooth Thermal Printer if connected
        if (bluetoothPrinterService.isSupported() && bluetoothPrinterService.isConnected()) {
          try {
            const btPrinter = await printBillViaBluetooth(bill, payment, settings);
            showToast('success', `Bill #${bill.billNumber} printed via Bluetooth (${btPrinter})!`);
            return;
          } catch (btErr) {
            console.warn('Bluetooth auto-print failed:', btErr);
          }
        }
        // 2. Hardware thermal printer spooler via backend
        try {
          const paperWidth = (settings?.paperWidth as any) || (settings?.receiptPrinter?.includes('58mm') ? '58mm' : '80mm');
          const copies = settings?.receiptCopies ? parseInt(settings.receiptCopies.replace(/\D/g, '')) || 1 : 1;
          const printRes = await printBillHardware(bill.id, {
            printerName: settings?.receiptPrinter,
            paperWidth,
            copies,
            cutPaper: settings?.cutPaper ?? true,
            openCashDrawer: selectedMethod === 'CASH' && (settings?.openCashDrawer ?? false),
          });
          if (printRes?.success) {
            showToast('success', `Bill #${bill.billNumber} sent to printer (${printRes.printerUsed || 'thermal printer'})!`);
          }
        } catch (hwErr) {
          console.warn('Payments auto-print error:', hwErr);
        }
      };

      triggerAutoDirectPrint(res.bill, res.payment);
>>>>>>> Stashed changes

      // Dispatch global event so LivePOS and Kitchen KOT immediately clear this settled order
      window.dispatchEvent(new Event('cafe_data_updated'));

      await loadData();
      // Only switch to ALL tab if all pending bills are cleared
      const remainingPending = bills.filter(
        (b) => b.id !== (res.bill?.id || selectedBillToPay.id) && (b.status === 'BILL_REQUESTED' || (b.status as string) === 'PENDING')
      );
      if (activeTab === 'PENDING') {
        if (remainingPending.length === 0) {
          setActiveTab('ALL');
        } else {
          setActiveTab('PENDING');
        }
      }
    } catch (err: any) {
      showToast('error', err?.message || 'Payment processing failed');
    } finally {
      setIsProcessing(false);
    }
  };

  const viewReceiptForPayment = (payment: CafePayment) => {
    const linkedBill = bills.find((b) => b.id === payment.billId || b.billNumber === payment.billNumber);
    setActiveReceiptPayment(payment);
    setActiveReceiptBill(linkedBill || null);
    setIsReceiptModalOpen(true);
  };

  const viewReceiptForBill = (bill: CafeBill) => {
    const linkedPayment = payments.find((p) => p.billId === bill.id || p.billNumber === bill.billNumber);
    setActiveReceiptBill(bill);
    setActiveReceiptPayment(linkedPayment || null);
    setIsReceiptModalOpen(true);
  };

  const [isPrintingDirect, setIsPrintingDirect] = useState<boolean>(false);

  const handleBrowserPrint = () => {
    const clearPrintState = () => document.body.classList.remove('printing-receipt');
    document.body.classList.add('printing-receipt');
    window.addEventListener('afterprint', clearPrintState, { once: true });
    window.print();
  };

  const handleDirectHardwarePrint = async () => {
    if (!activeReceiptBill) return;
    setIsPrintingDirect(true);

    // 1. Try Bluetooth Thermal Printer first (shows browser pairing dialog)
    if (bluetoothPrinterService.isSupported()) {
      try {
        const printerName = await printBillViaBluetooth(activeReceiptBill, activeReceiptPayment, settings);
        showToast('success', `Receipt printed successfully via Bluetooth (${printerName})!`);
        setIsPrintingDirect(false);
        return;
      } catch (btErr: any) {
        console.warn('Bluetooth receipt print error/cancelled:', btErr);
        if (btErr?.name === 'NotFoundError' || btErr?.message?.includes('User cancelled')) {
          showToast('info', 'Bluetooth printer selection was cancelled.');
          setIsPrintingDirect(false);
          return;
        }
      }
    }

    // 2. Fallback to OS direct hardware printer spooler
    try {
      const res = await printBillHardware(activeReceiptBill.id, {
        printerName: settings?.receiptPrinter,
        paperWidth: (settings?.paperWidth as any) || (settings?.receiptPrinter?.includes('58mm') ? '58mm' : '80mm'),
        copies: settings?.receiptCopies ? parseInt(settings.receiptCopies.replace(/\D/g, '')) || 1 : 1,
        cutPaper: settings?.cutPaper ?? true,
        openCashDrawer: settings?.openCashDrawer ?? false,
      });

      if (res?.success) {
        showToast('success', `Receipt printed on ${res.printerUsed || 'thermal printer'}!`);
      } else {
        showToast('error', res?.message || 'Printer failed to print. Opening browser dialog.');
        handleBrowserPrint();
      }
    } catch (err: any) {
      showToast('error', 'Hardware print error. Falling back to browser print.');
      handleBrowserPrint();
    } finally {
      setIsPrintingDirect(false);
    }
  };

  const handlePrintReceipt = () => {
    if (settings?.directPrintEnabled !== false) {
      handleDirectHardwarePrint();
    } else {
      handleBrowserPrint();
    }
  };

  const openShareInvoiceModal = (bill: CafeBill, payment?: CafePayment | null) => {
    setSharePhoneInput(bill.customerPhone || '');
    setShareModalTarget({ bill, payment });
  };

  const handleNativeShareInvoice = async () => {
    if (!shareModalTarget || isSharingPdf) return;
    setIsSharingPdf(true);
    try {
      const billWithPhone: CafeBill = {
        ...shareModalTarget.bill,
        customerPhone: sharePhoneInput.trim() || shareModalTarget.bill.customerPhone,
      };
      const res = await shareBillReceiptPdf(billWithPhone, shareModalTarget.payment, settings, {
        forceNativeShare: true,
        noAutoDownload: true,
        phone: sharePhoneInput.trim(),
      });
      if (res.success && res.method === 'web-share') {
        showToast('success', 'Invoice shared successfully!');
        setShareModalTarget(null);
      } else if (res.method === 'unavailable') {
        showToast('info', 'Browser share menu is unavailable here — use WhatsApp or Copy below.');
      }
    } catch (err: any) {
      showToast('error', `Failed to share invoice: ${err?.message || 'Error'}`);
    } finally {
      setIsSharingPdf(false);
    }
  };

  const handleShareWhatsAppInvoice = () => {
    if (!shareModalTarget) return;
    const ok = shareBillReceiptWhatsApp(
      shareModalTarget.bill,
      shareModalTarget.payment,
      settings,
      sharePhoneInput.trim()
    );
    if (ok) {
      showToast('success', 'WhatsApp share opened with invoice details!');
      setShareModalTarget(null);
    }
  };

  const handleCopyInvoiceSummary = async () => {
    if (!shareModalTarget) return;
    const text = buildReceiptShareMessage(shareModalTarget.bill, shareModalTarget.payment, settings);
    try {
      if (navigator.clipboard?.writeText) {
        await navigator.clipboard.writeText(text);
        showToast('success', 'Invoice details copied to clipboard!');
      } else {
        showToast('error', 'Clipboard copy is not available in this browser');
      }
    } catch {
      showToast('error', 'Could not copy invoice text');
    }
  };

  const handleDownloadInvoicePdf = () => {
    if (!shareModalTarget) return;
    try {
      const filename = downloadBillReceiptPdf(
        shareModalTarget.bill,
        shareModalTarget.payment,
        settings
      );
      showToast('success', `Invoice PDF downloaded (${filename})`);
    } catch (err: any) {
      showToast('error', `Failed to generate PDF: ${err?.message || 'Error'}`);
    }
  };

  // Export All Over Payment Reports - CSV
  const handleExportCSV = () => {
    try {
      const exportTargetPayments = isMethodFilterActive || discountFilter !== 'ALL' || searchQuery.trim()
        ? filteredPayments
        : dateFilteredPayments;

      const exportTargetPendingBills = activeTab === 'COMPLETED'
        ? []
        : (searchQuery.trim() ? displayedPendingBills : pendingBills);

      const totalEntries = exportTargetPayments.length + exportTargetPendingBills.length;
      if (totalEntries === 0) {
        showToast('error', `No billing or payment records found for ${dateFilterLabel.toLowerCase()} to export`);
        return;
      }

      const cashPayments = exportTargetPayments.filter((p) => (p.paymentMethod || '').toUpperCase().includes('CASH') && p.status === 'SUCCESS');
      const upiPayments = exportTargetPayments.filter((p) => (p.paymentMethod || '').toUpperCase().includes('UPI') && p.status === 'SUCCESS');
      const cardPayments = exportTargetPayments.filter((p) => (p.paymentMethod || '').toUpperCase().includes('CARD') && p.status === 'SUCCESS');

      const cashTotal = cashPayments.reduce((s, p) => s + (p.amount || 0), 0);
      const upiTotal = upiPayments.reduce((s, p) => s + (p.amount || 0), 0);
      const cardTotal = cardPayments.reduce((s, p) => s + (p.amount || 0), 0);

      const successfulPayments = exportTargetPayments.filter((p) => p.status === 'SUCCESS');
      const periodTotalCollected = successfulPayments.reduce((s, p) => s + (p.amount || 0), 0);

      const rows: (string | number)[][] = [
        ['PAYMENTS & RECONCILIATION REPORT'],
        ['Establishment', settings?.restaurantName || 'AJALKAR CAFE & BISTRO'],
        ['Address', settings?.address || 'Premises'],
        ['GSTIN', settings?.gst || settings?.gstNumber || 'N/A'],
        ['Filter Period', dateFilterLabel],
        ['Generated At', new Date().toLocaleString('en-IN')],
        [],
        ['1. EXECUTIVE PAYMENTS SUMMARY'],
        ['Metric', 'Value'],
        ['Total Records Logged', totalEntries],
        ['Successful / Settled Payments', successfulPayments.length],
        ['Pending Unsettled Bills', exportTargetPendingBills.length],
        ['Total Settled Revenue (INR)', periodTotalCollected.toFixed(2)],
        ['Pending Unsettled Bills Amount (INR)', pendingAmount.toFixed(2)],
        [],
        ['2. TENDER METHOD BREAKDOWN'],
        ['Payment Method', 'Transactions Count', 'Total Amount (INR)'],
        ['Cash', cashPayments.length, cashTotal.toFixed(2)],
        ['UPI / QR Code', upiPayments.length, upiTotal.toFixed(2)],
        ['Card / POS', cardPayments.length, cardTotal.toFixed(2)],
        [],
        ['3. DETAILED PAYMENT TRANSACTIONS LEDGER'],
        [
          'Receipt / Payment ID',
          'Order Number',
          'Bill Number',
          'Date & Time',
          'Customer / Table',
          'Tender Method',
          'Amount (INR)',
          'Tendered (INR)',
          'Change (INR)',
          'Status',
          'Transaction Ref',
          'Notes',
        ],
        ...exportTargetPayments.map((p) => [
          p.paymentId || p.id || '-',
          p.orderNumber || '-',
          p.billNumber || '-',
          p.createdAt ? new Date(p.createdAt).toLocaleString('en-IN') : '-',
          p.tableNumber ? `Table ${p.tableNumber}` : p.customerName || 'Counter',
          p.paymentMethod || '-',
          (p.amount || 0).toFixed(2),
          p.tenderedAmount != null ? p.tenderedAmount.toFixed(2) : '-',
          p.changeAmount != null ? p.changeAmount.toFixed(2) : '-',
          p.status || 'PAID',
          p.transactionRef || '-',
          p.notes || '-',
        ]),
        ...exportTargetPendingBills.map((b) => [
          b.billNumber || b.id || '-',
          b.orderNumber || '-',
          b.billNumber || '-',
          b.createdAt ? new Date(b.createdAt).toLocaleString('en-IN') : '-',
          b.tableNumber ? `Table ${b.tableNumber}` : b.customerName || 'Counter',
          b.paymentMethod || 'PENDING',
          (b.grandTotal || 0).toFixed(2),
          '-',
          '-',
          'PENDING',
          '-',
          b.notes || 'Pending Settlement',
        ]),
      ];

      const csvContent =
        '\uFEFF' +
        rows
          .map((row) =>
            row
              .map((val) => `"${String(val ?? '').replace(/"/g, '""')}"`)
              .join(',')
          )
          .join('\n');

      const blob = new Blob([csvContent], { type: 'text/csv;charset=utf-8;' });
      const url = URL.createObjectURL(blob);
      const link = document.createElement('a');
      link.setAttribute('href', url);
      const cleanScope = dateFilterLabel.replace(/\s+/g, '_');
      const filename = `Payments_Report_${cleanScope}_${new Date().toISOString().split('T')[0]}_${Date.now()}.csv`;
      link.setAttribute('download', filename);
      document.body.appendChild(link);
      link.click();
      document.body.removeChild(link);
      URL.revokeObjectURL(url);
      showToast('success', `📥 Payments Report CSV (${dateFilterLabel}) downloaded successfully!`);
    } catch (err: any) {
      console.error('Failed to export CSV:', err);
      showToast('error', 'Failed to export CSV: ' + (err?.message || 'Error'));
    }
  };

  // Export All Over Payment Reports - PDF
  const handleExportPDF = () => {
    try {
      const exportTargetPayments = isMethodFilterActive || discountFilter !== 'ALL' || searchQuery.trim()
        ? filteredPayments
        : dateFilteredPayments;

      const exportTargetPendingBills = activeTab === 'COMPLETED'
        ? []
        : (searchQuery.trim() ? displayedPendingBills : pendingBills);

      const totalEntries = exportTargetPayments.length + exportTargetPendingBills.length;
      if (totalEntries === 0) {
        showToast('error', `No billing or payment records found for ${dateFilterLabel.toLowerCase()} to export`);
        return;
      }

      const cashPayments = exportTargetPayments.filter((p) => (p.paymentMethod || '').toUpperCase().includes('CASH') && p.status === 'SUCCESS');
      const upiPayments = exportTargetPayments.filter((p) => (p.paymentMethod || '').toUpperCase().includes('UPI') && p.status === 'SUCCESS');
      const cardPayments = exportTargetPayments.filter((p) => (p.paymentMethod || '').toUpperCase().includes('CARD') && p.status === 'SUCCESS');

      const successfulPayments = exportTargetPayments.filter((p) => p.status === 'SUCCESS');
      const periodTotalCollected = successfulPayments.reduce((s, p) => s + (p.amount || 0), 0);

      const filename = exportPaymentsReportPdf({
        payments: exportTargetPayments,
        pendingBills: exportTargetPendingBills,
        settings,
        totalCollected: periodTotalCollected,
        todaySuccessfulPayments: successfulPayments,
        pendingAmount,
        pendingBillsCount: pendingBills.length,
        cashPayments,
        upiPayments,
        cardPayments,
        dateFilterLabel,
      });

      showToast('success', `📥 Payments Report (${dateFilterLabel}) PDF downloaded successfully! (${filename})`);
    } catch (err: any) {
      console.error('Failed to export PDF:', err);
      showToast('error', 'Failed to generate PDF: ' + (err?.message || 'Error'));
    }
  };

  // Helper: check if date falls in selected filter
  const isDateInFilter = (dateString?: string): boolean => {
    if (dateFilter === 'ALL') return true;
    if (!dateString) return false;
    let sanitized = dateString.replace(' ', 'T').replace(/(\.\d{3})\d+/, '$1');
    let date = new Date(sanitized);
    if (isNaN(date.getTime())) {
      date = new Date(dateString);
      if (isNaN(date.getTime())) return false;
    }

    const now = new Date();
    const startOfToday = new Date(now.getFullYear(), now.getMonth(), now.getDate(), 0, 0, 0, 0);
    const endOfToday = new Date(now.getFullYear(), now.getMonth(), now.getDate(), 23, 59, 59, 999);
    const targetKey = `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, '0')}-${String(date.getDate()).padStart(2, '0')}`;
    const todayKey = `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, '0')}-${String(now.getDate()).padStart(2, '0')}`;

    if (dateFilter === 'TODAY') {
      return targetKey === todayKey;
    }

    if (dateFilter === 'YESTERDAY') {
      const startOfYesterday = new Date(startOfToday);
      startOfYesterday.setDate(startOfYesterday.getDate() - 1);
      const endOfYesterday = new Date(endOfToday);
      endOfYesterday.setDate(endOfYesterday.getDate() - 1);
      return date >= startOfYesterday && date <= endOfYesterday;
    }

    if (dateFilter === 'THIS_WEEK') {
      // Week starting Monday
      const day = startOfToday.getDay();
      const diffToMonday = (day + 6) % 7;
      const startOfWeek = new Date(startOfToday);
      startOfWeek.setDate(startOfWeek.getDate() - diffToMonday);
      return date >= startOfWeek && date <= endOfToday;
    }

    if (dateFilter === 'THIS_MONTH') {
      const startOfMonth = new Date(now.getFullYear(), now.getMonth(), 1);
      return date >= startOfMonth && date <= endOfToday;
    }

    return true;
  };

  const dateFilterLabel = useMemo(() => {
    switch (dateFilter) {
      case 'TODAY':
        return 'Today';
      case 'YESTERDAY':
        return 'Yesterday';
      case 'THIS_WEEK':
        return 'This Week';
      case 'THIS_MONTH':
        return 'This Month';
      case 'ALL':
        return 'All Time';
      default:
        return 'Date Range';
    }
  }, [dateFilter]);

  // Payments filtered by Date Filter & Branch Isolation
  const dateFilteredPayments = useMemo(() => {
    return payments.filter((p) => {
      const pBranch = (p as any).branchId != null ? Number((p as any).branchId) : 1;
      return pBranch === effectiveBranchId && isDateInFilter(p.createdAt);
    });
  }, [payments, dateFilter, effectiveBranchId]);

  // KPIs
  const todaySuccessfulPayments = useMemo(() => {
    return dateFilteredPayments.filter((p) => p.status === 'SUCCESS');
  }, [dateFilteredPayments]);

  const totalCollected = useMemo(() => {
    return todaySuccessfulPayments.reduce((sum, p) => sum + p.amount, 0);
  }, [todaySuccessfulPayments]);

  const pendingBills = useMemo(() => {
    return bills.filter((b) => {
      const bBranch = (b as any).branchId != null ? Number((b as any).branchId) : 1;
      if (bBranch !== effectiveBranchId) return false;
      const isPending = b.status === 'BILL_REQUESTED' || (b.status as string) === 'PENDING';
      if (!isPending || (b.grandTotal || 0) <= 0) return false;
      if (dateFilter === 'TODAY' || dateFilter === 'ALL') return true;
      return isDateInFilter(b.createdAt);
    });
  }, [bills, dateFilter, effectiveBranchId]);

  const pendingAmount = useMemo(() => {
    return pendingBills.reduce((sum, b) => sum + b.grandTotal, 0);
  }, [pendingBills]);

  const animatedTotalCollected = useCountUp(totalCollected, 750);
  const animatedPendingAmount = useCountUp(pendingAmount, 700);

  // Auto-default: Fix pending bills as default if pending bills exist; if not pending then open all bills
  useEffect(() => {
    if (!loading) {
      if (pendingBills.length > 0) {
        if (!hasUserSelectedTab.current) {
          setActiveTab('PENDING');
        }
      } else {
        // If all pending bills are cleared, open all bills
        if (activeTab === 'PENDING' || !hasUserSelectedTab.current) {
          setActiveTab('ALL');
        }
      }
    }
  }, [loading, pendingBills.length]);

  const displayedPendingBills = useMemo(() => {
    if (!searchQuery.trim()) return pendingBills;
    const q = searchQuery.toLowerCase();
    return pendingBills.filter(
      (b) =>
        b.billNumber?.toLowerCase().includes(q) ||
        b.orderNumber?.toLowerCase().includes(q) ||
        (b.tableNumber && b.tableNumber.toLowerCase().includes(q)) ||
        (b.customerName && b.customerName.toLowerCase().includes(q))
    );
  }, [pendingBills, searchQuery]);

  const billMap = useMemo(() => {
    const map = new Map<string, CafeBill>();
    bills.forEach((b) => {
      if (b.id) map.set(b.id, b);
      if (b.billNumber) map.set(b.billNumber, b);
    });
    return map;
  }, [bills]);

  const isMethodFilterActive = !selectedPaymentMethods.includes('ALL') && selectedPaymentMethods.length > 0;

  const handleToggleMethod = (id: string) => {
    if (id === 'ALL') {
      setSelectedPaymentMethods(['ALL']);
      return;
    }
    let updated = selectedPaymentMethods.filter((m) => m !== 'ALL');
    if (updated.includes(id)) {
      updated = updated.filter((m) => m !== id);
      if (updated.length === 0) {
        updated = ['ALL'];
      }
    } else {
      updated.push(id);
      if (['UPI', 'CASH', 'CARD'].every((m) => updated.includes(m))) {
        updated = ['ALL'];
      }
    }
    setSelectedPaymentMethods(updated);
  };

  const paymentMethodLabel = useMemo(() => {
    if (!isMethodFilterActive) return 'All Payment Methods';
    if (selectedPaymentMethods.length === 1) {
      const m = selectedPaymentMethods[0];
      if (m === 'UPI') return 'UPI / QR';
      if (m === 'CASH') return 'Cash';
      if (m === 'CARD') return 'Card / POS';
      return m;
    }
    return selectedPaymentMethods.map((m) => (m === 'UPI' ? 'UPI' : m === 'CASH' ? 'Cash' : m === 'CARD' ? 'Card' : m)).join(', ');
  }, [selectedPaymentMethods, isMethodFilterActive]);

  const discountLabel = useMemo(() => {
    if (discountFilter === 'WITH_DISCOUNT') return 'With Discount';
    if (discountFilter === 'NO_DISCOUNT') return 'Without Discount';
    return 'All Discounts';
  }, [discountFilter]);

  // Payment Filtering (Date Filter + Search + Payment Method Multi-Select + Discount)
  const filteredPayments = useMemo(() => {
    let list = dateFilteredPayments;
    // Multi-Select Filter by Payment Method (UPI, Cash, Card only)
    if (isMethodFilterActive) {
      list = list.filter((p) => {
        const method = (p.paymentMethod || '').toUpperCase();
        return selectedPaymentMethods.some((sm) => {
          if (sm === 'UPI') return method.includes('UPI') || method.includes('QR');
          if (sm === 'CASH') return method.includes('CASH');
          if (sm === 'CARD') return method.includes('CARD') || method.includes('POS');
          return method.includes(sm);
        });
      });
    }

    // Filter by Discount (With Discount vs Without Discount)
    if (discountFilter !== 'ALL') {
      list = list.filter((p) => {
        const b = billMap.get(p.billId) || billMap.get(p.billNumber);
        const hasDiscount = Boolean((b && (b.discountAmount || 0) > 0) || (p.notes && /discount/i.test(p.notes)));
        return discountFilter === 'WITH_DISCOUNT' ? hasDiscount : !hasDiscount;
      });
    }

    // Filter by Search Query
    if (searchQuery.trim()) {
      const q = searchQuery.toLowerCase();
      list = list.filter(
        (p) =>
          (p.paymentId && p.paymentId.toLowerCase().includes(q)) ||
          (p.billNumber && p.billNumber.toLowerCase().includes(q)) ||
          (p.orderNumber && p.orderNumber.toLowerCase().includes(q)) ||
          (p.tableNumber && p.tableNumber.toLowerCase().includes(q)) ||
          (p.customerName && p.customerName.toLowerCase().includes(q)) ||
          (p.transactionRef && p.transactionRef.toLowerCase().includes(q)) ||
          (p.notes && p.notes.toLowerCase().includes(q))
      );
    }




    return list;
  }, [dateFilteredPayments, isMethodFilterActive, selectedPaymentMethods, discountFilter, searchQuery, billMap]);

  // Pagination for Payments Table (Limit 30 per page)
  const [currentPage, setCurrentPage] = useState(1);
  const pageSize = 30;

  useEffect(() => {
    setCurrentPage(1);
  }, [selectedPaymentMethods, discountFilter, searchQuery, payments, activeTab]);

  const totalPages = Math.max(1, Math.ceil(filteredPayments.length / pageSize));
  const safeCurrentPage = Math.min(Math.max(1, currentPage), totalPages);
  const paginatedPayments = useMemo(() => {
    const start = (safeCurrentPage - 1) * pageSize;
    return filteredPayments.slice(start, start + pageSize);
  }, [filteredPayments, safeCurrentPage]);

  return (
    <div className="payments-container animate-fade-slide-up">
      {/* 1. Executive Header */}
      <CafePageHeader
        title={dict.payments.title}
        actions={
          <>

            <button
              type="button"
              onClick={handleRefresh}
              disabled={isRefreshing}
              className="cafe-btn cafe-btn--icon"
              title={isRefreshing ? (dict.common.loading || 'Refreshing...') : dict.common.refresh}
              aria-label="Refresh Payments"
            >
              <RefreshCw size={16} className={isRefreshing ? 'animate-spin' : ''} />
            </button>

            {/* Calendar / Date Filter Dropdown */}
            <div style={{ position: 'relative', zIndex: 60 }} ref={dateDropdownRef}>
              <button
                type="button"
                onClick={() => setShowDateDropdown((prev) => !prev)}
                className="cafe-btn cafe-btn--outline"
                style={{
                  display: 'inline-flex',
                  alignItems: 'center',
                  gap: '6px',
                  fontWeight: 600,
                  fontSize: '0.84rem',
                  padding: '7px 12px',
                  background: '#FFFFFF',
                  borderColor: showDateDropdown ? '#C18553' : undefined,
                }}
                title="Filter payments by date range"
              >
                <Calendar size={15} style={{ color: 'var(--apple-text-secondary)' }} />
                <span>{dateFilterLabel}</span>
                <ChevronDown
                  size={14}
                  style={{
                    transform: showDateDropdown ? 'rotate(180deg)' : 'none',
                    transition: 'transform 0.15s ease',
                    color: 'var(--apple-text-tertiary)',
                  }}
                />
              </button>

              {showDateDropdown && (
                <div
                  className="payments-dropdown-menu"
                  style={{
                    width: '160px',
                    position: 'absolute',
                    top: 'calc(100% + 4px)',
                    right: 0,
                    zIndex: 1000,
                    background: '#FFFFFF',
                    borderRadius: '8px',
                    boxShadow: '0 4px 16px rgba(0,0,0,0.12)',
                    border: '1px solid #E2E8F0',
                    padding: '4px',
                    display: 'flex',
                    flexDirection: 'column',
                    gap: '2px',
                  }}
                >
                  {(
                    [
                      { id: 'TODAY', label: 'Today' },
                      { id: 'YESTERDAY', label: 'Yesterday' },
                      { id: 'THIS_WEEK', label: 'This Week' },
                      { id: 'THIS_MONTH', label: 'This Month' },
                      { id: 'ALL', label: 'All Time' },
                    ] as const
                  ).map((opt) => {
                    const isSelected = dateFilter === opt.id;
                    return (
                      <button
                        key={opt.id}
                        type="button"
                        onClick={() => {
                          setDateFilter(opt.id);
                          setShowDateDropdown(false);
                          setCurrentPage(1);
                        }}
                        style={{
                          display: 'flex',
                          alignItems: 'center',
                          justifyContent: 'space-between',
                          width: '100%',
                          padding: '7px 10px',
                          border: 'none',
                          borderRadius: '6px',
                          background: isSelected ? '#FAF0E4' : 'transparent',
                          color: isSelected ? '#C18553' : '#332218',
                          fontSize: '0.82rem',
                          fontWeight: isSelected ? 600 : 500,
                          cursor: 'pointer',
                          textAlign: 'left',
                        }}
                      >
                        <span>{opt.label}</span>
                        {isSelected && <Check size={14} color="#C18553" />}
                      </button>
                    );
                  })}
                </div>
              )}
            </div>

            <div style={{ position: 'relative', zIndex: 60 }} ref={exportDropdownRef}>
              <button
                type="button"
                onClick={() => setShowExportMenu((prev) => !prev)}
                className="cafe-btn cafe-btn--primary"
                title="Export All Over Payment Reports"
              >
                <Download size={15} />
                <span>Export</span>
                <ChevronDown size={14} style={{ transform: showExportMenu ? 'rotate(180deg)' : 'none', transition: 'transform 0.15s ease' }} />
              </button>

              {showExportMenu && (
                <div className="payments-dropdown-menu" style={{ width: '220px' }}>
                  <button
                    type="button"
                    onClick={() => {
                      setShowExportMenu(false);
                      handleExportCSV();
                    }}
                    className="payments-dropdown-item"
                  >
                    <FileSpreadsheet size={16} color="#16A34A" />
                    <div>
                      <div style={{ fontWeight: 600 }}>Export CSV</div>
                      <div style={{ fontSize: '0.72rem', color: 'var(--apple-text-tertiary)' }}>All Over Payments (.csv)</div>
                    </div>
                  </button>

                  <button
                    type="button"
                    onClick={() => {
                      setShowExportMenu(false);
                      handleExportPDF();
                    }}
                    className="payments-dropdown-item"
                  >
                    <FileText size={16} color="#DC2626" />
                    <div>
                      <div style={{ fontWeight: 600 }}>Export PDF</div>
                      <div style={{ fontSize: '0.72rem', color: 'var(--apple-text-tertiary)' }}>All Over Payments (.pdf)</div>
                    </div>
                  </button>
                </div>
              )}
            </div>
          </>
        }
      />

      {/* 2. KPI Metrics Cards */}
      <CafeStatGrid minWidth="280px">
        <CafeStatCard
          style={{ cursor: 'pointer' }}
          onClick={() => {
            hasUserSelectedTab.current = true;
            setActiveTab('COMPLETED');
          }}
          label={dict.payments.totalCollections}
          value={`₹${animatedTotalCollected.toLocaleString('en-IN', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}`}
          variant="green"
          icon={<TrendingUp size={16} />}
        />

        <CafeStatCard
          style={{ cursor: 'pointer' }}
          onClick={() => {
            hasUserSelectedTab.current = true;
            setActiveTab('PENDING');
          }}
          label={dict.payments.dueCreditLedger}
          value={`₹${animatedPendingAmount.toLocaleString('en-IN', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}`}
          variant="amber"
          icon={<Clock size={16} />}
        />

        <CafeStatCard
          label="Active Payment Methods"
          value={`${availablePaymentMethods.length} Methods`}
          variant="blue"
          icon={<CreditCard size={16} />}
        />
      </CafeStatGrid>

      {/* 3. Navigation Tabs: Pending Bills vs All Bills vs Completed */}
      <div className="payments-tabs-bar animate-fade-slide-up">
        <button
          type="button"
          onClick={() => {
            hasUserSelectedTab.current = true;
            setActiveTab('PENDING');
          }}
          className={`payments-tab-btn ${activeTab === 'PENDING' ? 'payments-tab-btn--active payments-tab-btn--pending' : ''}`}
          title="View pending guest bills awaiting settlement"
        >
          <Clock size={15} />
          <span>Pending Bills</span>
          <span className={`payments-tab-badge ${activeTab === 'PENDING' ? 'payments-tab-badge--active' : 'payments-tab-badge--pending'}`}>
            {pendingBills.length}
          </span>
        </button>

        <button
          type="button"
          onClick={() => {
            hasUserSelectedTab.current = true;
            setActiveTab('ALL');
          }}
          className={`payments-tab-btn ${activeTab === 'ALL' ? 'payments-tab-btn--active' : ''}`}
          title="View all bills and transactions"
        >
          <FileText size={15} />
          <span>All Bills & Transactions</span>
          <span className={`payments-tab-badge ${activeTab === 'ALL' ? 'payments-tab-badge--active' : ''}`}>
            {dateFilteredPayments.length + pendingBills.length}
          </span>
        </button>

        <button
          type="button"
          onClick={() => {
            hasUserSelectedTab.current = true;
            setActiveTab('COMPLETED');
          }}
          className={`payments-tab-btn ${activeTab === 'COMPLETED' ? 'payments-tab-btn--active payments-tab-btn--completed' : ''}`}
          title="View settled and completed payments"
        >
          <CheckCircle size={15} />
          <span>Completed / Settled</span>
          <span className={`payments-tab-badge ${activeTab === 'COMPLETED' ? 'payments-tab-badge--active' : 'payments-tab-badge--success'}`}>
            {todaySuccessfulPayments.length}
          </span>
        </button>
      </div>

      {/* 4. Unpaid Bills Queue (Shown when on PENDING tab or when on ALL tab with pending bills) */}
      {(activeTab === 'PENDING' || (activeTab === 'ALL' && pendingBills.length > 0)) && (
        pendingBills.length > 0 ? (
          <div key={`queue-${dateFilter}`} className="payments-queue-card animate-fade-slide-up">
            <div className="payments-queue-header">
              <div>
                <h3 className="payments-queue-title">
                  <span>Unpaid Bills Queue ({displayedPendingBills.length})</span>
                </h3>
                <span style={{ fontSize: '0.80rem', color: 'var(--apple-text-secondary)' }}>
                  Click Collect to finalize payment and generate invoice
                </span>
              </div>
              <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
                <CafeSearchBar
                  placeholder="Filter pending bills..."
                  value={searchQuery}
                  onChange={setSearchQuery}
                  maxWidth="260px"
                />
              </div>
            </div>

            <div className="payments-queue-grid">
              {displayedPendingBills.map((b) => (
                <div key={b.id} className="payments-bill-tile">
                  <div>
                    <div className="payments-bill-tile__top">
                      <span className="payments-bill-tile__number">{b.billNumber}</span>
                      <span className="payments-bill-tile__badge">
                        {b.tableNumber ? `Table ${b.tableNumber}` : b.orderType || 'Counter'}
                      </span>
                    </div>
                    <div className="payments-bill-tile__meta">
                      Order #{b.orderNumber} • {b.items.length} items
                    </div>
                    <div className="payments-bill-tile__amount">
                      ₹{b.grandTotal.toFixed(2)}
                    </div>
                  </div>

                  <div className="payments-bill-tile__actions">
                    <button
                      onClick={() => openCollectModal(b)}
                      className="cafe-btn cafe-btn--pos cafe-btn--sm"
                      style={{ flex: 1 }}
                    >
                      Collect Payment
                    </button>
                    <button
                      onClick={() => viewReceiptForBill(b)}
                      className="cafe-btn cafe-btn--outline cafe-btn--sm"
                      title="Preview Invoice"
                    >
                      <FileText size={14} />
                    </button>
                  </div>
                </div>
              ))}
            </div>
          </div>
        ) : activeTab === 'PENDING' ? (
          <div className="payments-queue-card animate-fade-slide-up" style={{ textAlign: 'center', padding: '48px 24px' }}>
            <div style={{ display: 'inline-flex', alignItems: 'center', justifyContent: 'center', width: '56px', height: '56px', borderRadius: '50%', background: '#EDF3EC', marginBottom: '14px' }}>
              <CheckCircle size={28} color="#2A6836" />
            </div>
            <h3 style={{ fontSize: '1.15rem', fontWeight: 750, margin: '0 0 6px 0', color: 'var(--apple-text-primary)' }}>
              No Pending Bills
            </h3>
            <p style={{ fontSize: '0.86rem', color: 'var(--apple-text-secondary)', margin: '0 0 16px 0', maxWidth: '440px', marginLeft: 'auto', marginRight: 'auto' }}>
              All guest orders and bills for this period are settled. You're completely up to date!
            </p>
            <button
              type="button"
              onClick={() => {
                hasUserSelectedTab.current = true;
                setActiveTab('ALL');
              }}
              className="cafe-btn cafe-btn--primary"
              style={{ display: 'inline-flex', alignItems: 'center', gap: '6px', margin: '0 auto' }}
            >
              <FileText size={15} />
              <span>Open All Bills & Transactions</span>
            </button>
          </div>
        ) : null
      )}

      {/* 5. Main Payment History Table (Shown when on ALL or COMPLETED tab) */}
      {(activeTab === 'ALL' || activeTab === 'COMPLETED') && (
        <div key={`table-${dateFilter}-${searchQuery ? 's' : 'a'}-${selectedPaymentMethods.join('-')}-${discountFilter}-${currentPage}`} className="payments-table-card animate-fade-slide-up">
        {/* Controls Bar: Search Bar on Left, Filters on Right */}
        <div className="payments-toolbar">
          {/* Left Side: Search Bar */}
          <CafeSearchBar
            placeholder={dict.payments.searchPlaceholder}
            value={searchQuery}
            onChange={setSearchQuery}
            maxWidth="320px"
          />

          {/* Right Side: Filter Dropdowns (Payment Methods & Discount) */}
          <div className="payments-filter-group">
            {/* 1. Payment Method Multi-Select Dropdown */}
            <div ref={methodDropdownRef} style={{ position: 'relative', zIndex: 40 }}>
              <button
                type="button"
                onClick={() => {
                  setShowMethodDropdown((prev) => !prev);
                  setShowDiscountDropdown(false);
                }}
                className={`payments-filter-btn ${isMethodFilterActive ? 'payments-filter-btn--active' : ''}`}
                title="Filter by payment method(s)"
              >
                <span>{paymentMethodLabel}</span>
                {isMethodFilterActive && (
                  <span className="payments-filter-count-badge">
                    {selectedPaymentMethods.length}
                  </span>
                )}
                <ChevronDown
                  size={14}
                  style={{
                    color: 'var(--apple-text-tertiary)',
                    transform: showMethodDropdown ? 'rotate(180deg)' : 'none',
                    transition: 'transform 0.15s ease',
                  }}
                />
              </button>

              {showMethodDropdown && (
                <div className="payments-dropdown-menu">
                  <button
                    type="button"
                    onClick={() => handleToggleMethod('ALL')}
                    className={`payments-dropdown-item ${!isMethodFilterActive ? 'payments-dropdown-item--selected' : ''}`}
                  >
                    <span>All Payment Methods</span>
                    {!isMethodFilterActive && <Check size={14} color="var(--cafe-primary)" strokeWidth={2.5} />}
                  </button>

                  <div style={{ height: '1px', background: 'var(--apple-border)', margin: '2px 0' }} />

                  {[
                    { id: 'UPI', label: 'UPI / QR' },
                    { id: 'CASH', label: 'Cash' },
                    { id: 'CARD', label: 'Card' },
                  ].map((item) => {
                    const isSelected = selectedPaymentMethods.includes(item.id);
                    return (
                      <button
                        key={item.id}
                        type="button"
                        onClick={() => handleToggleMethod(item.id)}
                        className={`payments-dropdown-item ${isSelected ? 'payments-dropdown-item--selected' : ''}`}
                      >
                        <span>{item.label}</span>
                        {isSelected && <Check size={14} color="var(--cafe-primary)" strokeWidth={2.5} />}
                      </button>
                    );
                  })}
                </div>
              )}
            </div>

            {/* 2. Discount Multi-Select Dropdown */}
            <div ref={discountDropdownRef} style={{ position: 'relative', zIndex: 40 }}>
              <button
                type="button"
                onClick={() => {
                  setShowDiscountDropdown((prev) => !prev);
                  setShowMethodDropdown(false);
                }}
                className={`payments-filter-btn ${discountFilter !== 'ALL' ? 'payments-filter-btn--active' : ''}`}
                title="Filter by discount"
              >
                <span>{discountLabel}</span>
                <ChevronDown
                  size={14}
                  style={{
                    color: 'var(--apple-text-tertiary)',
                    transform: showDiscountDropdown ? 'rotate(180deg)' : 'none',
                    transition: 'transform 0.15s ease',
                  }}
                />
              </button>

              {showDiscountDropdown && (
                <div className="payments-dropdown-menu" style={{ minWidth: '170px' }}>
                  {[
                    { id: 'ALL', label: 'All Discounts' },
                    { id: 'WITH_DISCOUNT', label: 'With Discount' },
                    { id: 'NO_DISCOUNT', label: 'Without Discount' },
                  ].map((item) => {
                    const isSelected = discountFilter === item.id;
                    return (
                      <button
                        key={item.id}
                        type="button"
                        onClick={() => {
                          setDiscountFilter(item.id as any);
                          setShowDiscountDropdown(false);
                        }}
                        className={`payments-dropdown-item ${isSelected ? 'payments-dropdown-item--selected' : ''}`}
                      >
                        <span>{item.label}</span>
                        {isSelected && <Check size={14} color="var(--cafe-primary)" strokeWidth={2.5} />}
                      </button>
                    );
                  })}
                </div>
              )}
            </div>

            {/* Clear All Filters Button if active */}
            {(isMethodFilterActive || discountFilter !== 'ALL' || searchQuery.trim()) && (
              <button
                type="button"
                onClick={() => {
                  setSelectedPaymentMethods(['ALL']);
                  setDiscountFilter('ALL');
                  setSearchQuery('');
                }}
                className="cafe-btn cafe-btn--outline cafe-btn--sm"
              >
                <X size={12} />
                <span>Reset</span>
              </button>
            )}
          </div>
        </div>

        {/* Payments Table */}
        <CafeTable<CafePayment>
          data={filteredPayments}
          minWidth="1120px"
          emptyState={{
            icon: <ReceiptIndianRupee size={24} />,
            title: 'No payments recorded yet',
            description: 'Settled orders and customer payments will appear in this ledger immediately.',
          }}
          pagination={{
            pageSize: pageSize,
            currentPage: safeCurrentPage,
            totalItems: filteredPayments.length,
            onPageChange: setCurrentPage,
            showSummary: true,
          }}
          columns={[
            {
              id: 'receiptNo',
              header: dict.payments.receiptNo,
              width: '190px',
              sortable: true,
              sortKey: 'paymentId',
              render: (p) => (
                <div>
                  <span className="cafe-table-ref-code">{p.paymentId}</span>
                  <div style={{ fontSize: '0.78rem', color: 'var(--apple-text-secondary)', fontWeight: 500, marginTop: '4px', whiteSpace: 'nowrap' }}>
                    {new Date(p.createdAt).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}
                  </div>
                </div>
              ),
            },
            {
              id: 'orderRef',
              header: dict.payments.orderRef,
              width: '185px',
              sortable: true,
              sortKey: 'billNumber',
              render: (p) => (
                <div>
                  <div style={{ fontWeight: 700, color: 'var(--apple-text-primary)', fontSize: '0.90rem', whiteSpace: 'nowrap' }}>{p.billNumber}</div>
                  <div style={{ fontSize: '0.78rem', color: 'var(--apple-text-secondary)', fontWeight: 500, whiteSpace: 'nowrap' }}>
                    Order #{p.orderNumber}
                  </div>
                </div>
              ),
            },
            {
              id: 'customerTable',
              header: dict.payments.customerTable,
              width: '155px',
              render: (p) => (
                <div>
                  <span style={{ fontWeight: 700, color: 'var(--apple-text-primary)', fontSize: '0.90rem' }}>
                    {p.tableNumber ? `Table ${p.tableNumber}` : 'Takeaway / Counter'}
                  </span>
                  <div style={{ fontSize: '0.78rem', color: 'var(--apple-text-secondary)' }}>
                    {p.customerName || 'Walk-in'}
                  </div>
                </div>
              ),
            },
            {
              id: 'tenderMethod',
              header: dict.payments.tenderMethod,
              width: '150px',
              render: (p) => renderPaymentMethodTag(p.paymentMethod),
            },
            {
              id: 'paidAmount',
              header: dict.payments.paidAmount,
              width: '140px',
              align: 'right',
              sortable: true,
              sortKey: 'amount',
              render: (p) => (
                <span style={{ color: 'var(--apple-text-primary)', fontWeight: 750, fontSize: '0.92rem' }}>
                  ₹{p.amount?.toFixed(2)}
                </span>
              ),
            },
            {
              id: 'status',
              header: dict.payments.paymentStatus,
              width: '130px',
              align: 'center',
              render: (p) => {
                const isSuccess = p.status === 'SUCCESS';
                return (
                  <span
                    className={`cafe-badge-pill ${isSuccess ? 'cafe-badge-pill--success' : 'cafe-badge-pill--danger'}`}
                  >
                    {p.status}
                  </span>
                );
              },
            },
            {
              id: 'reference',
              header: 'Reference / Notes',
              width: '160px',
              render: (p) => (
                <span style={{ fontSize: '0.80rem', color: 'var(--apple-text-secondary)', fontFamily: 'var(--font-mono)' }}>
                  {p.transactionRef || '—'}
                </span>
              ),
            },
            {
              id: 'actions',
              header: dict.common.actions,
              width: '90px',
              align: 'right',
              render: (p) => (
                <div style={{ display: 'inline-flex', alignItems: 'center', gap: '6px' }}>
                  <button
                    onClick={() => viewReceiptForPayment(p)}
                    className="cafe-btn cafe-btn--outline cafe-btn--sm"
                    style={{ width: '32px', height: '32px', padding: 0, display: 'inline-flex', alignItems: 'center', justifyContent: 'center' }}
                    title="Print / View Official Tax Invoice"
                    aria-label="View Receipt"
                  >
                    <Printer size={14} />
                  </button>
                </div>
              ),
            },
          ]}
        />
      </div>
      )}

      {/* COLLECT PAYMENT MODAL */}
      <Modal
        isOpen={isCollectModalOpen}
        onClose={() => setIsCollectModalOpen(false)}
        maxWidth="640px"
        className="collect-payment-modal"
        title={selectedBillToPay ? `Settle Bill · ${selectedBillToPay.tableNumber ? `Table ${selectedBillToPay.tableNumber}` : selectedBillToPay.orderType || 'Order'}` : 'Collect Payment'}
      >
        {selectedBillToPay && (
          <div style={{ display: 'flex', flexDirection: 'column', gap: '18px' }}>
            {/* Bill Summary Banner */}
            <div className="payments-summary-banner">
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '10px', paddingBottom: '8px', borderBottom: '1px solid var(--apple-border, #EEDFCF)' }}>
                <div style={{ display: 'flex', alignItems: 'center', gap: '8px', flexWrap: 'wrap' }}>
                  <span style={{ fontWeight: 800, color: 'var(--apple-text-primary, #332218)', fontSize: '1.05rem' }}>
                    Invoice {selectedBillToPay.billNumber}
                  </span>
                  <span style={{ fontSize: '0.82rem', color: 'var(--apple-text-secondary, #64748B)' }}>
                    Order #{selectedBillToPay.orderNumber}
                  </span>
                </div>
                <span
                  style={{
                    backgroundColor: '#ECFDF5',
                    color: '#065F46',
                    padding: '3px 12px',
                    borderRadius: '20px',
                    fontSize: '0.74rem',
                    fontWeight: 750,
                    border: '1px solid #A7F3D0',
                    textTransform: 'uppercase',
                  }}
                >
                  {selectedBillToPay.orderType || (selectedBillToPay.tableNumber ? 'DINE-IN' : 'TAKEAWAY')}
                </span>
              </div>

              {/* Ordered Menu Items List */}
              <div
                style={{
                  background: 'var(--apple-surface, #FFFFFF)',
                  border: '1px solid var(--apple-border, #EEDFCF)',
                  borderRadius: '8px',
                  padding: '10px 12px',
                  marginBottom: '12px',
                }}
              >
                <div
                  style={{
                    display: 'flex',
                    justifyContent: 'space-between',
                    alignItems: 'center',
                    marginBottom: '8px',
                    paddingBottom: '6px',
                    borderBottom: '1px solid #F1ECE4',
                    fontSize: '0.76rem',
                    fontWeight: 700,
                    color: 'var(--apple-text-secondary, #6B5E55)',
                    textTransform: 'uppercase',
                    letterSpacing: '0.5px',
                  }}
                >
                  <span style={{ display: 'flex', alignItems: 'center', gap: '6px' }}>
                    <UtensilsCrossed size={13} color="#C18553" />
                    Ordered Items / Menu ({(selectedBillToPay.items || []).length})
                  </span>
                  <span>Amount</span>
                </div>

                <div
                  style={{
                    maxHeight: '145px',
                    overflowY: 'auto',
                    display: 'flex',
                    flexDirection: 'column',
                    gap: '6px',
                    paddingRight: '4px',
                  }}
                >
                  {selectedBillToPay.items && selectedBillToPay.items.length > 0 ? (
                    selectedBillToPay.items.map((item, idx) => (
                      <div
                        key={idx}
                        style={{
                          display: 'flex',
                          justifyContent: 'space-between',
                          alignItems: 'flex-start',
                          fontSize: '0.84rem',
                          padding: '4px 0',
                          borderBottom: idx !== (selectedBillToPay.items?.length || 1) - 1 ? '1px dashed #F5EFEB' : 'none',
                        }}
                      >
                        <div style={{ display: 'flex', flexDirection: 'column', gap: '2px' }}>
                          <div style={{ display: 'flex', alignItems: 'center', gap: '6px' }}>
                            <span
                              style={{
                                display: 'inline-flex',
                                alignItems: 'center',
                                justifyContent: 'center',
                                minWidth: '22px',
                                height: '20px',
                                padding: '0 5px',
                                background: '#F5EBE1',
                                color: '#332218',
                                borderRadius: '4px',
                                fontWeight: 750,
                                fontSize: '0.75rem',
                              }}
                            >
                              {item.quantity}×
                            </span>
                            <span style={{ fontWeight: 650, color: 'var(--apple-text-primary, #332218)' }}>
                              {translateDbText(item.itemName, language)}
                            </span>
                          </div>
                          {(item.variant || item.notes || item.specialInstructions) && (
                            <span style={{ fontSize: '0.74rem', color: '#8C7A6B', paddingLeft: '28px' }}>
                              {translateDbText(item.variant || item.notes || item.specialInstructions || '', language)}
                            </span>
                          )}
                        </div>
                        <div style={{ textAlign: 'right' }}>
                          <span style={{ fontWeight: 700, color: 'var(--apple-text-primary, #332218)' }}>
                            ₹{item.totalPrice != null ? item.totalPrice.toFixed(2) : (item.quantity * (item.unitPrice || 0)).toFixed(2)}
                          </span>
                          {item.quantity > 1 && item.unitPrice != null && (
                            <div style={{ fontSize: '0.7rem', color: '#9CA3AF' }}>
                              @ ₹{item.unitPrice.toFixed(2)}
                            </div>
                          )}
                        </div>
                      </div>
                    ))
                  ) : (
                    <div style={{ textAlign: 'center', padding: '12px', fontSize: '0.8rem', color: '#94A3B8' }}>
                      No items recorded for this bill
                    </div>
                  )}
                </div>
              </div>

              <div style={{ display: 'flex', flexDirection: 'column', gap: '5px', fontSize: '0.85rem' }}>
                <div style={{ display: 'flex', justifyContent: 'space-between', color: 'var(--apple-text-secondary)' }}>
                  <span>Subtotal ({(selectedBillToPay.items || []).length} items):</span>
                  <span>₹{selectedBillToPay.subtotal?.toFixed(2)}</span>
                </div>

                {computedModalBill && computedModalBill.discountAmount > 0 && (
                  <div style={{ display: 'flex', justifyContent: 'space-between', color: '#C43827', fontWeight: 700 }}>
                    <span>
                      Discount {computedModalBill.discountPercentage ? `(${computedModalBill.discountPercentage}%)` : ''}
                      {discountReason ? ` · ${discountReason}` : ''}:
                    </span>
                    <span>- ₹{computedModalBill.discountAmount.toFixed(2)}</span>
                  </div>
                )}

                {computedModalBill && computedModalBill.discountAmount > 0 && (
                  <div style={{ display: 'flex', justifyContent: 'space-between', color: 'var(--apple-text-secondary)', fontSize: '0.8rem' }}>
                    <span>Net Taxable Base:</span>
                    <span>₹{computedModalBill.taxable.toFixed(2)}</span>
                  </div>
                )}

                {computedModalBill && computedModalBill.gstRate > 0 && (
                  <div style={{ display: 'flex', justifyContent: 'space-between', color: 'var(--apple-text-secondary)' }}>
                    <span>GST ({computedModalBill.gstRate}%):</span>
                    <span>₹{computedModalBill.gstAmount.toFixed(2)}</span>
                  </div>
                )}

                {computedModalBill && computedModalBill.serviceChargeAmount > 0 && (
                  <div style={{ display: 'flex', justifyContent: 'space-between', color: 'var(--apple-text-secondary)' }}>
                    <span>Service Charge ({computedModalBill.serviceChargeRate}%):</span>
                    <span>₹{computedModalBill.serviceChargeAmount.toFixed(2)}</span>
                  </div>
                )}

                {computedModalBill && computedModalBill.roundOff !== 0 && (
                  <div style={{ display: 'flex', justifyContent: 'space-between', color: 'var(--apple-text-secondary)' }}>
                    <span>Round-Off:</span>
                    <span>₹{computedModalBill.roundOff.toFixed(2)}</span>
                  </div>
                )}

                <div
                  style={{
                    display: 'flex',
                    justifyContent: 'space-between',
                    fontWeight: 800,
                    fontSize: '1.25rem',
                    color: 'var(--apple-text-primary)',
                    borderTop: '1px dashed var(--apple-border)',
                    paddingTop: '8px',
                    marginTop: '4px',
                  }}
                >
                  <span>Grand Total Due:</span>
                  <span>₹{computedModalBill?.grandTotal?.toFixed(2)}</span>
                </div>
              </div>
            </div>

            {/* Special Discount Manager (Admin / Cashier) */}
            <div className="payments-discount-box">
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
                  <Tag size={16} color="#9B620C" />
                  <span style={{ fontWeight: 700, fontSize: '0.88rem', color: '#9B620C' }}>
                    Special Discount / Concession
                  </span>
                </div>
                {computedModalBill && computedModalBill.discountAmount > 0 && (
                  <span
                    style={{
                      background: '#FEF3C7',
                      color: '#92400E',
                      fontSize: '0.75rem',
                      fontWeight: 700,
                      padding: '2px 8px',
                      borderRadius: '20px',
                      border: '1px solid #FCD34D',
                    }}
                  >
                    - ₹{computedModalBill.discountAmount.toFixed(2)} Saved
                  </span>
                )}
              </div>

              {/* Mode Switcher + Value Input */}
              <div style={{ display: 'grid', gridTemplateColumns: '160px 1fr', gap: '10px' }}>
                <div
                  style={{
                    display: 'flex',
                    background: '#FEF3C7',
                    padding: '3px',
                    borderRadius: '8px',
                    border: '1px solid #FDE68A',
                  }}
                >
                  <button
                    type="button"
                    onClick={() => setDiscountType('PERCENT')}
                    style={{
                      flex: 1,
                      border: 'none',
                      padding: '6px',
                      borderRadius: '6px',
                      fontSize: '0.78rem',
                      fontWeight: 700,
                      cursor: 'pointer',
                      background: discountType === 'PERCENT' ? '#FFFFFF' : 'transparent',
                      color: discountType === 'PERCENT' ? '#92400E' : '#78350F',
                      boxShadow: discountType === 'PERCENT' ? '0 1px 2px rgba(0,0,0,0.06)' : 'none',
                    }}
                  >
                    % Percent
                  </button>
                  <button
                    type="button"
                    onClick={() => setDiscountType('FLAT')}
                    style={{
                      flex: 1,
                      border: 'none',
                      padding: '6px',
                      borderRadius: '6px',
                      fontSize: '0.78rem',
                      fontWeight: 700,
                      cursor: 'pointer',
                      background: discountType === 'FLAT' ? '#FFFFFF' : 'transparent',
                      color: discountType === 'FLAT' ? '#92400E' : '#78350F',
                      boxShadow: discountType === 'FLAT' ? '0 1px 2px rgba(0,0,0,0.06)' : 'none',
                    }}
                  >
                    ₹ Flat Amount
                  </button>
                </div>

                <div style={{ position: 'relative', display: 'flex', alignItems: 'center' }}>
                  <span
                    style={{
                      position: 'absolute',
                      left: '10px',
                      fontWeight: 800,
                      fontSize: '0.85rem',
                      color: '#92400E',
                    }}
                  >
                    {discountType === 'PERCENT' ? '%' : '₹'}
                  </span>
                  <input
                    type="number"
                    min="0"
                    max={discountType === 'PERCENT' ? 100 : selectedBillToPay.subtotal}
                    value={discountValue}
                    onChange={(e) => {
                      const raw = e.target.value;
                      const v = raw === '' ? '' : Math.max(0, Number(raw));
                      setDiscountValue(v);
                      if (v !== '') {
                        const dNum = Number(v);
                        if (discountType === 'PERCENT' && (dNum < 0 || dNum > 100)) {
                          setPaymentFormErrors((prev) => ({ ...prev, discount: 'Discount percentage must be between 0% and 100%.' }));
                        } else if (discountType === 'FLAT' && (dNum < 0 || dNum > selectedBillToPay.subtotal)) {
                          setPaymentFormErrors((prev) => ({ ...prev, discount: `Flat discount cannot exceed subtotal (₹${selectedBillToPay.subtotal.toFixed(2)}).` }));
                        } else {
                          setPaymentFormErrors((prev) => {
                            const c = { ...prev };
                            delete c.discount;
                            return c;
                          });
                        }
                      } else {
                        setPaymentFormErrors((prev) => {
                          const c = { ...prev };
                          delete c.discount;
                          return c;
                        });
                      }
                    }}
                    placeholder={discountType === 'PERCENT' ? 'e.g. 10 (for 10%)' : 'e.g. 50 (for ₹50 off)'}
                    className="input"
                    aria-invalid={!!paymentFormErrors.discount}
                    style={{
                      paddingLeft: '28px',
                      fontWeight: 700,
                      background: '#FFFFFF',
                      borderColor: paymentFormErrors.discount ? '#DC2626' : '#FCD34D',
                    }}
                  />
                </div>
                {paymentFormErrors.discount && (
                  <span style={{ color: '#DC2626', fontSize: '0.75rem', marginTop: '4px', display: 'flex', alignItems: 'center', gap: '4px' }}>
                    <AlertCircle size={12} /> {paymentFormErrors.discount}
                  </span>
                )}
              </div>

              {/* Quick Preset Buttons */}
              <div style={{ display: 'flex', gap: '6px', flexWrap: 'wrap', alignItems: 'center' }}>
                <span style={{ fontSize: '0.72rem', fontWeight: 700, color: '#B45309' }}>Quick:</span>
                {discountType === 'PERCENT'
                  ? [5, 10, 15, 20].map((p) => (
                      <button
                        key={p}
                        type="button"
                        onClick={() => setDiscountValue(p)}
                        className="cafe-btn cafe-btn--sm"
                        style={{
                          fontSize: '0.72rem',
                          height: '24px',
                          padding: '0 8px',
                          borderRadius: '6px',
                          background: discountValue === p ? '#92400E' : '#FFFFFF',
                          color: discountValue === p ? '#FFFFFF' : '#92400E',
                          border: '1px solid #FCD34D',
                          fontWeight: 700,
                        }}
                      >
                        {p}%
                      </button>
                    ))
                  : [25, 50, 100, 200].map((a) => (
                      <button
                        key={a}
                        type="button"
                        onClick={() => setDiscountValue(a)}
                        className="cafe-btn cafe-btn--sm"
                        style={{
                          fontSize: '0.72rem',
                          height: '24px',
                          padding: '0 8px',
                          borderRadius: '6px',
                          background: discountValue === a ? '#92400E' : '#FFFFFF',
                          color: discountValue === a ? '#FFFFFF' : '#92400E',
                          border: '1px solid #FCD34D',
                          fontWeight: 700,
                        }}
                      >
                        ₹{a}
                      </button>
                    ))}
                {discountValue !== '' && Number(discountValue) > 0 && (
                  <button
                    type="button"
                    onClick={() => {
                      setDiscountValue('');
                      setDiscountReason('');
                    }}
                    className="cafe-btn cafe-btn--sm"
                    style={{
                      fontSize: '0.72rem',
                      height: '24px',
                      padding: '0 8px',
                      borderRadius: '6px',
                      background: '#FEF2F2',
                      color: '#DC2626',
                      border: '1px solid #FECACA',
                      fontWeight: 700,
                    }}
                  >
                    Clear
                  </button>
                )}
              </div>

              {/* Discount Reason / Remarks */}
              <input
                type="text"
                value={discountReason}
                onChange={(e) => setDiscountReason(e.target.value)}
                placeholder="Reason (optional, e.g. Staff Courtesy, Loyal Customer, Festival Offer)"
                className="input"
                style={{
                  fontSize: '0.80rem',
                  padding: '6px 10px',
                  background: '#FFFFFF',
                  borderColor: '#FDE68A',
                }}
              />
            </div>

            {/* Payment Method Selector — Rendered as Interactive Tags */}
            <div>
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '8px' }}>
                <label className="form-label" style={{ fontWeight: 700, margin: 0, display: 'flex', alignItems: 'center', gap: '6px', color: 'var(--apple-text-primary)' }}>
                  <Tag size={16} color="var(--cafe-primary)" />
                  Select Payment Method Tag *
                </label>
                <span style={{ fontSize: '0.75rem', color: 'var(--apple-text-secondary)' }}>
                  Active tags from Cafe Settings
                </span>
              </div>

              {availablePaymentMethods.length === 0 ? (
                <div style={{ color: '#C43827', fontSize: '0.85rem', padding: '12px', background: '#FFEAE7', borderRadius: '8px', border: '1px solid #FFD2CC' }}>
                  No payment method tags are active in Cafe Settings. Please enable at least one tag in Settings.
                </div>
              ) : (
                <div
                  className="payments-tag-selector"
                  role="radiogroup"
                  aria-label="Payment Method Selection"
                >
                  {availablePaymentMethods.map((m) => {
                    const isSelected = selectedMethod === m.id;
                    return (
                      <button
                        key={m.id}
                        type="button"
                        role="radio"
                        aria-checked={isSelected}
                        onClick={() => setSelectedMethod(m.id)}
                        className={`payments-method-pill ${isSelected ? 'payments-method-pill--selected' : ''}`}
                      >
                        {m.icon}
                        <span>{m.label}</span>
                        {isSelected && <Check size={14} strokeWidth={2.5} />}
                      </button>
                    );
                  })}
                </div>
              )}
              {paymentFormErrors.method && (
                <span style={{ color: '#C43827', fontSize: '0.75rem', marginTop: '4px', display: 'flex', alignItems: 'center', gap: '4px' }}>
                  <AlertCircle size={12} /> {paymentFormErrors.method}
                </span>
              )}
            </div>

            {/* Dynamic UPI QR Standee Box when UPI is selected */}
            {selectedMethod === 'UPI' && computedModalBill && (
              <div
                style={{
                  background: '#F8F2EB',
                  border: '1.5px solid #DEC3AA',
                  borderRadius: '10px',
                  padding: '14px',
                  display: 'flex',
                  flexDirection: 'column',
                  alignItems: 'center',
                  gap: '10px',
                  textAlign: 'center',
                }}
              >
                <div style={{ display: 'flex', alignItems: 'center', gap: '8px', color: '#8C5B3D', fontWeight: 750, fontSize: '0.88rem' }}>
                  <QrCode size={18} />
                  <span>Scan Dynamic UPI QR</span>
                </div>

                {hasConfiguredUpi ? (
                  <>
                    <div
                      onClick={() => setIsQrZoomed(true)}
                      style={{
                        background: '#FFFFFF',
                        padding: '8px',
                        borderRadius: '10px',
                        border: '1.5px solid #DEC3AA',
                        boxShadow: '0 2px 6px rgba(51, 34, 24, 0.08)',
                        cursor: 'pointer',
                        position: 'relative',
                        transition: 'transform 0.15s ease',
                      }}
                      title="Click QR to enlarge fullscreen"
                    >
                      <img
                        src={`https://api.qrserver.com/v1/create-qr-code/?size=180x180&data=${encodeURIComponent(
                          `upi://pay?pa=${configuredUpiId}&pn=${encodeURIComponent(settings?.accountHolderName || settings?.restaurantName || 'Cafe')}&am=${computedModalBill.grandTotal.toFixed(2)}&cu=INR`
                        )}`}
                        alt="Counter UPI QR"
                        width={130}
                        height={130}
                        style={{ display: 'block' }}
                      />
                      <div
                        style={{
                          position: 'absolute',
                          bottom: '4px',
                          right: '4px',
                          backgroundColor: 'rgba(51, 34, 24, 0.85)',
                          color: '#FFFFFF',
                          borderRadius: '4px',
                          padding: '2px 4px',
                          display: 'flex',
                          alignItems: 'center',
                          gap: '2px',
                          fontSize: '0.62rem',
                        }}
                      >
                        <Maximize2 size={10} />
                      </div>
                    </div>

                    <button
                      type="button"
                      onClick={() => setIsQrZoomed(true)}
                      style={{
                        background: 'none',
                        border: 'none',
                        color: '#8C5B3D',
                        fontSize: '0.74rem',
                        fontWeight: 700,
                        cursor: 'pointer',
                        display: 'flex',
                        alignItems: 'center',
                        gap: '4px',
                        padding: 0,
                      }}
                    >
                      <Maximize2 size={11} />
                      <span>Click QR to Enlarge Fullscreen</span>
                    </button>

                    <div style={{ fontSize: '0.82rem', color: '#332218' }}>
                      <div>Pay Amount: <strong style={{ fontSize: '1rem', color: '#C18553' }}>₹{computedModalBill.grandTotal.toFixed(2)}</strong></div>
                      <div style={{ color: '#64748B', fontSize: '0.74rem', marginTop: '2px' }}>UPI ID: {configuredUpiId}</div>
                      {settings?.accountHolderName && (
                        <div style={{ color: '#64748B', fontSize: '0.72rem', marginTop: '1px' }}>Payee: {settings.accountHolderName}</div>
                      )}
                      {settings?.bankName && (
                        <div style={{ color: '#64748B', fontSize: '0.72rem', marginTop: '1px' }}>Bank: {settings.bankName}</div>
                      )}
                    </div>
                  </>
                ) : (
                  <div
                    style={{
                      padding: '16px 12px',
                      borderRadius: '10px',
                      background: '#FFF7ED',
                      border: '1.5px dashed #FDBA74',
                      display: 'flex',
                      flexDirection: 'column',
                      alignItems: 'center',
                      gap: '8px',
                      maxWidth: '280px',
                    }}
                  >
                    <AlertCircle size={28} color="#EA580C" />
                    <div style={{ fontWeight: 750, fontSize: '0.86rem', color: '#9A3412' }}>
                      Bank Details / UPI Not Set
                    </div>
                    <div style={{ fontSize: '0.75rem', color: '#7C2D12', lineHeight: 1.4 }}>
                      Customer QR payment enable करण्यासाठी Settings मध्ये जाऊन Bank Details आणि UPI ID भरा.
                    </div>
                    <button
                      type="button"
                      onClick={() => navigate('/cafe/settings?tab=bank')}
                      style={{
                        marginTop: '4px',
                        backgroundColor: '#EA580C',
                        color: '#FFFFFF',
                        border: 'none',
                        padding: '6px 14px',
                        borderRadius: '8px',
                        fontSize: '0.75rem',
                        fontWeight: 700,
                        cursor: 'pointer',
                        boxShadow: '0 2px 4px rgba(234, 88, 12, 0.2)',
                      }}
                    >
                      Configure Bank Details
                    </button>
                  </div>
                )}

                <div style={{ width: '100%', marginTop: '2px' }}>
                  <input
                    type="text"
                    className="input"
                    value={transactionRef}
                    onChange={(e) => setTransactionRef(e.target.value)}
                    placeholder="UPI Ref / UTR (Optional, e.g. 403928...)"
                    style={{ fontSize: '0.82rem', background: '#FFFFFF' }}
                  />
                </div>
              </div>
            )}

            <div className="form-group" style={{ marginBottom: 0 }}>
              <label className="form-label" style={{ fontSize: '0.78rem', color: 'var(--apple-text-secondary)' }}>Settlement Notes (Optional)</label>
              <input
                type="text"
                className="input"
                placeholder="e.g. Split with table guest, tips, etc."
                value={paymentNotes}
                onChange={(e) => setPaymentNotes(e.target.value)}
              />
            </div>

            <div className="modal-footer collect-payment-footer" style={{ margin: '8px -20px -20px -20px', padding: '16px 20px', borderTop: '1px solid var(--apple-border)' }}>
              <button
                type="button"
                onClick={() => setIsCollectModalOpen(false)}
                className="cafe-btn cafe-btn--outline"
                disabled={isProcessing}
              >
                Cancel
              </button>
              <button
                type="button"
                onClick={handleProcessPayment}
                className="cafe-btn cafe-btn--pos"
                disabled={isProcessing || availablePaymentMethods.length === 0}
                style={{ minWidth: '180px' }}
              >
                {isProcessing ? 'Processing...' : `Confirm & Settle (₹${selectedBillToPay.grandTotal})`}
              </button>
            </div>
          </div>
        )}
      </Modal>

      {/* Fullscreen Enlarged UPI QR Modal (Portaled to document.body on top of all modals) */}
      {isQrZoomed && computedModalBill && typeof document !== 'undefined' && createPortal(
        <div
          onClick={() => setIsQrZoomed(false)}
          style={{
            position: 'fixed',
            inset: 0,
            zIndex: 1000000,
            backgroundColor: 'rgba(15, 23, 42, 0.88)',
            backdropFilter: 'blur(6px)',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
            padding: '20px',
            animation: 'fadeIn 0.2s ease',
          }}
        >
          <div
            onClick={(e) => e.stopPropagation()}
            style={{
              width: '100%',
              maxWidth: '420px',
              backgroundColor: '#FFFFFF',
              borderRadius: '20px',
              padding: '24px',
              display: 'flex',
              flexDirection: 'column',
              alignItems: 'center',
              boxShadow: '0 25px 50px -12px rgba(0, 0, 0, 0.4)',
              position: 'relative',
              zIndex: 1000001,
            }}
          >
            {/* Header */}
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', width: '100%', marginBottom: '14px' }}>
              <div>
                <h3 style={{ margin: 0, fontSize: '1.15rem', fontWeight: 800, color: '#0F172A' }}>
                  {settings?.restaurantName || 'Cafe POS'} - UPI Pay
                </h3>
                <span style={{ fontSize: '0.75rem', color: '#64748B' }}>
                  Scan via GPay, PhonePe, Paytm, BHIM
                </span>
              </div>
              <button
                type="button"
                onClick={() => setIsQrZoomed(false)}
                style={{
                  width: '34px',
                  height: '34px',
                  borderRadius: '50%',
                  border: 'none',
                  backgroundColor: '#F1F5F9',
                  color: '#475569',
                  cursor: 'pointer',
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'center',
                }}
              >
                <X size={18} />
              </button>
            </div>

            {/* Amount Banner */}
            <div
              style={{
                width: '100%',
                backgroundColor: '#EFF6FF',
                border: '1.5px solid #BFDBFE',
                borderRadius: '12px',
                padding: '10px 16px',
                textAlign: 'center',
                marginBottom: '16px',
              }}
            >
              <div style={{ fontSize: '0.72rem', fontWeight: 700, color: '#1E40AF', textTransform: 'uppercase', letterSpacing: '0.5px' }}>
                Total Bill Amount
              </div>
              <div style={{ fontSize: '1.85rem', fontWeight: 900, color: '#1D4ED8', marginTop: '2px' }}>
                ₹{computedModalBill.grandTotal.toFixed(2)}
              </div>
            </div>

            {hasConfiguredUpi ? (
              <>
                {/* High-Res QR Image */}
                <div
                  style={{
                    padding: '14px',
                    backgroundColor: '#FFFFFF',
                    borderRadius: '16px',
                    border: '2px solid #E2E8F0',
                    boxShadow: '0 4px 12px rgba(0, 0, 0, 0.08)',
                    marginBottom: '16px',
                  }}
                >
                  <img
                    src={`https://api.qrserver.com/v1/create-qr-code/?size=340x340&data=${encodeURIComponent(
                      `upi://pay?pa=${configuredUpiId}&pn=${encodeURIComponent(settings?.accountHolderName || settings?.restaurantName || 'Cafe')}&am=${computedModalBill.grandTotal.toFixed(2)}&cu=INR`
                    )}`}
                    alt="Enlarged UPI QR"
                    width={270}
                    height={270}
                    style={{ display: 'block', borderRadius: '8px' }}
                  />
                </div>

                {/* Payee Info */}
                <div style={{ textAlign: 'center', marginBottom: '16px', width: '100%' }}>
                  <div style={{ fontSize: '0.88rem', color: '#475569' }}>
                    UPI ID: <strong style={{ color: '#0F172A' }}>{configuredUpiId}</strong>
                  </div>
                  {settings?.accountHolderName && (
                    <div style={{ fontSize: '0.80rem', color: '#64748B', marginTop: '3px' }}>
                      Payee: <strong>{settings.accountHolderName}</strong>
                    </div>
                  )}
                  {settings?.bankName && (
                    <div style={{ fontSize: '0.75rem', color: '#94A3B8', marginTop: '2px' }}>
                      Bank: {settings.bankName}
                    </div>
                  )}
                </div>
              </>
            ) : (
              <div
                style={{
                  padding: '24px 16px',
                  margin: '16px 0',
                  borderRadius: '16px',
                  background: '#FFF7ED',
                  border: '2px dashed #FDBA74',
                  display: 'flex',
                  flexDirection: 'column',
                  alignItems: 'center',
                  gap: '12px',
                  textAlign: 'center',
                }}
              >
                <AlertCircle size={44} color="#EA580C" />
                <div style={{ fontWeight: 800, fontSize: '1.05rem', color: '#9A3412' }}>
                  Bank Details / UPI Not Configured
                </div>
                <div style={{ fontSize: '0.82rem', color: '#7C2D12', maxWidth: '300px', lineHeight: 1.45 }}>
                  Customer QR payment enable करण्यासाठी कृपया Settings मध्ये जाऊन तुमचे Bank Details आणि UPI ID भरा.
                </div>
                <button
                  type="button"
                  onClick={() => {
                    setIsQrZoomed(false);
                    navigate('/cafe/settings?tab=bank');
                  }}
                  style={{
                    marginTop: '8px',
                    backgroundColor: '#EA580C',
                    color: '#FFFFFF',
                    border: 'none',
                    padding: '9px 20px',
                    borderRadius: '8px',
                    fontSize: '0.82rem',
                    fontWeight: 700,
                    cursor: 'pointer',
                    boxShadow: '0 2px 6px rgba(234, 88, 12, 0.25)',
                  }}
                >
                  Configure in Settings
                </button>
              </div>
            )}

            <button
              type="button"
              onClick={() => setIsQrZoomed(false)}
              className="cafe-btn cafe-btn--primary"
              style={{ width: '100%', padding: '12px', fontSize: '0.9rem', borderRadius: '10px' }}
            >
              Done / Close
            </button>
          </div>
        </div>,
        document.body
      )}

      {/* PRINT RECEIPT / TAX INVOICE MODAL */}
      <Modal
        isOpen={isReceiptModalOpen}
        onClose={() => setIsReceiptModalOpen(false)}
        className="receipt-modal"
        overlayClassName="receipt-print-overlay"
        title="Official Cafe Tax Invoice & Receipt"
      >
        {activeReceiptBill && (
          <div style={{ display: 'flex', flexDirection: 'column', gap: '16px', color: '#332218' }}>
            {Array.from({ length: Math.max(1, parseInt(settings?.receiptCopies || '1', 10) || 1) }).map((_, copyIdx, arr) => (
              <div
                key={copyIdx}
                id={copyIdx === 0 ? "printable-receipt" : undefined}
                className="printable-content receipt-copy-instance"
                style={{
                  border: '1px solid #CBD5E1',
                  borderRadius: '8px',
                  padding: '20px',
                  background: '#FFFFFF',
                  boxShadow: 'inset 0 0 10px rgba(0,0,0,0.02)',
                  marginBottom: arr.length > 1 && copyIdx < arr.length - 1 ? '16px' : 0,
                  pageBreakAfter: arr.length > 1 && copyIdx < arr.length - 1 ? 'always' : 'auto',
                }}
              >
                {arr.length > 1 && (
                  <div
                    style={{
                      textAlign: 'center',
                      fontSize: '0.72rem',
                      fontWeight: 800,
                      color: copyIdx === 0 ? '#4F46E5' : '#D97706',
                      background: copyIdx === 0 ? '#EEF2FF' : '#FEF3C7',
                      padding: '3px 8px',
                      borderRadius: '4px',
                      marginBottom: '10px',
                      letterSpacing: '0.05em',
                      textTransform: 'uppercase',
                    }}
                  >
                    {copyIdx === 0 ? '--- ORIGINAL (CUSTOMER COPY) ---' : '--- DUPLICATE (STORE / ACCOUNTS COPY) ---'}
                  </div>
                )}
              {/* Cafe Branding */}
              <div style={{ textAlign: 'center', borderBottom: '1px dashed #94A3B8', paddingBottom: '12px' }}>
                {settings?.logo && (
                  <img
                    src={settings.logo}
                    alt={settings?.restaurantName || 'Cafe Logo'}
                    style={{ maxHeight: '48px', maxWidth: '140px', objectFit: 'contain', margin: '0 auto 8px auto', display: 'block' }}
                  />
                )}
                <h2 style={{ fontSize: '1.25rem', fontWeight: 900, margin: '0 0 4px 0', letterSpacing: '-0.01em', textTransform: 'uppercase' }}>
                  {settings?.restaurantName || 'AJALKAR CAFE & BISTRO'}
                </h2>
                {settings?.receiptHeader && (
                  <div style={{ fontSize: '0.8rem', color: '#64748B', fontWeight: 600, marginTop: '2px', marginBottom: '4px' }}>
                    {settings.receiptHeader}
                  </div>
                )}
                {settings?.showAddressContact !== false && (
                  <>
                    <div style={{ fontSize: '0.78rem', color: '#64748B' }}>
                      {settings?.address || 'Main High Street, Pune'}{settings?.pin ? ` - ${settings.pin}` : ''}
                    </div>
                    <div style={{ fontSize: '0.78rem', color: '#64748B' }}>
                      Ph: {settings?.phone || '9876543210'}{settings?.email ? ` • Email: ${settings.email}` : ''}
                    </div>
                  </>
                )}
                {settings?.showGstin !== false && (settings?.gst || settings?.gstNumber) && (
                  <div style={{ fontSize: '0.78rem', color: '#334155', fontWeight: 700, marginTop: '2px' }}>
                    GSTIN: {settings?.gst || settings?.gstNumber}
                  </div>
                )}
              </div>

              {/* Bill Details */}
              <div
                style={{
                  display: 'flex',
                  justifyContent: 'space-between',
                  padding: '10px 0',
                  fontSize: '0.8rem',
                  borderBottom: '1px dashed #94A3B8',
                }}
              >
                <div>
                  <div><strong>Invoice:</strong> {activeReceiptBill.billNumber}</div>
                  <div><strong>Order:</strong> #{activeReceiptBill.orderNumber}</div>
                  <div><strong>Order Type:</strong> {activeReceiptBill.orderType || (activeReceiptBill.tableNumber ? 'DINE-IN' : 'TAKEAWAY')}</div>
                  {activeReceiptBill.tableNumber && (
                    <div><strong>Table:</strong> Table {activeReceiptBill.tableNumber}</div>
                  )}
                </div>
                <div style={{ textAlign: 'right' }}>
                  <div><strong>Date:</strong> {new Date(activeReceiptBill.createdAt).toLocaleDateString()}</div>
                  <div><strong>Time:</strong> {new Date(activeReceiptBill.createdAt).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}</div>
                  <div><strong>Customer:</strong> {activeReceiptBill.customerName || 'Guest'}</div>
                  {activeReceiptBill.customerPhone && (
                    <div><strong>Phone:</strong> {activeReceiptBill.customerPhone}</div>
                  )}
                </div>
              </div>

              {/* Items List */}
              <div style={{ padding: '12px 0', borderBottom: '1px dashed #94A3B8' }}>
                <div
                  style={{
                    display: 'grid',
                    gridTemplateColumns: 'minmax(0, 1fr) auto minmax(0, 1fr)',
                    alignItems: 'center',
                    gap: '12px',
                    fontWeight: 700,
                    fontSize: '0.82rem',
                    marginBottom: '8px',
                  }}
                >
                  <span style={{ textAlign: 'left' }}>ITEM</span>
                  <span style={{ textAlign: 'center' }}>QTY × PRICE</span>
                  <span style={{ textAlign: 'right' }}>TOTAL</span>
                </div>
                {activeReceiptBill.items?.map((item, idx) => (
                  <div
                    key={idx}
                    style={{
                      display: 'grid',
                      gridTemplateColumns: 'minmax(0, 1fr) auto minmax(0, 1fr)',
                      alignItems: 'center',
                      gap: '12px',
                      fontSize: '0.8rem',
                      marginBottom: '6px',
                    }}
                  >
                    <span style={{ textAlign: 'left', wordBreak: 'break-word' }}>{item.itemName}</span>
                    <span style={{ textAlign: 'center', color: '#64748B', whiteSpace: 'nowrap' }}>
                      {item.quantity} × ₹{item.unitPrice}
                    </span>
                    <span style={{ fontWeight: 600, textAlign: 'right', whiteSpace: 'nowrap' }}>
                      ₹{item.totalPrice?.toFixed(2)}
                    </span>
                  </div>
                ))}
              </div>

              {/* Total Calculation */}
              <div style={{ display: 'flex', flexDirection: 'column', gap: '4px', fontSize: '0.82rem', padding: '10px 0' }}>
                <div style={{ display: 'flex', justifyContent: 'space-between' }}>
                  <span>Subtotal:</span>
                  <span>₹{activeReceiptBill.subtotal?.toFixed(2)}</span>
                </div>

                {activeReceiptBill.discountAmount > 0 && (
                  <div
                    style={{
                      display: 'flex',
                      justifyContent: 'space-between',
                      color: '#B91C1C',
                      fontWeight: 700,
                      backgroundColor: '#FEF2F2',
                      padding: '2px 6px',
                      borderRadius: '4px',
                      margin: '2px 0',
                    }}
                  >
                    <span>
                      Discount {activeReceiptBill.discountPercentage ? `(${activeReceiptBill.discountPercentage}%)` : ''}
                      {activeReceiptBill.discountReason ? ` - ${activeReceiptBill.discountReason}` : ''}:
                    </span>
                    <span>- ₹{activeReceiptBill.discountAmount?.toFixed(2)}</span>
                  </div>
                )}

                {activeReceiptBill.discountAmount > 0 && (
                  <div style={{ display: 'flex', justifyContent: 'space-between', color: '#64748B', fontSize: '0.78rem' }}>
                    <span>Net Taxable Amount:</span>
                    <span>₹{Math.max(0, activeReceiptBill.subtotal - activeReceiptBill.discountAmount).toFixed(2)}</span>
                  </div>
                )}

                {settings?.showTaxBreakdown !== false && (activeReceiptBill.gstRate > 0 || (activeReceiptBill.gstAmount && activeReceiptBill.gstAmount > 0)) && (
                  <>
                    <div style={{ display: 'flex', justifyContent: 'space-between', color: '#64748B' }}>
                      <span>CGST ({(activeReceiptBill.gstRate ? activeReceiptBill.gstRate / 2 : 2.5)}%):</span>
                      <span>₹{(activeReceiptBill.gstAmount ? (activeReceiptBill.gstAmount / 2).toFixed(2) : '0.00')}</span>
                    </div>
                    <div style={{ display: 'flex', justifyContent: 'space-between', color: '#64748B' }}>
                      <span>SGST ({(activeReceiptBill.gstRate ? activeReceiptBill.gstRate / 2 : 2.5)}%):</span>
                      <span>₹{(activeReceiptBill.gstAmount ? (activeReceiptBill.gstAmount / 2).toFixed(2) : '0.00')}</span>
                    </div>
                  </>
                )}

                {activeReceiptBill.serviceChargeAmount > 0 && (
                  <div style={{ display: 'flex', justifyContent: 'space-between', color: '#64748B' }}>
                    <span>Service Charge ({activeReceiptBill.serviceChargeRate}%):</span>
                    <span>₹{activeReceiptBill.serviceChargeAmount?.toFixed(2)}</span>
                  </div>
                )}

                {activeReceiptBill.roundOff !== 0 && (
                  <div style={{ display: 'flex', justifyContent: 'space-between', color: '#64748B' }}>
                    <span>Round-Off:</span>
                    <span>{(activeReceiptBill.roundOff || 0) >= 0 ? '+' : ''}₹{activeReceiptBill.roundOff?.toFixed(2)}</span>
                  </div>
                )}

                <div
                  style={{
                    display: 'flex',
                    justifyContent: 'space-between',
                    fontWeight: 900,
                    fontSize: '1.15rem',
                    color: '#0F172A',
                    borderTop: '1px dashed #94A3B8',
                    paddingTop: '8px',
                    marginTop: '4px',
                  }}
                >
                  <span>GRAND TOTAL PAID:</span>
                  <span>₹{activeReceiptBill.grandTotal?.toFixed(2)}</span>
                </div>
              </div>

              {/* Payment Details if available */}
              {(activeReceiptPayment || activeReceiptBill.paymentMethod) && (
                <div
                  style={{
                    borderTop: '1px solid #E2E8F0',
                    paddingTop: '8px',
                    fontSize: '0.78rem',
                    color: '#475569',
                    background: '#F8FAFC',
                    padding: '10px',
                    borderRadius: '6px',
                    display: 'flex',
                    flexDirection: 'column',
                    gap: '4px',
                  }}
                >
                  <div style={{ display: 'flex', justifyContent: 'space-between' }}>
                    <span><strong>Payment Method:</strong> {activeReceiptPayment?.paymentMethod || activeReceiptBill.paymentMethod}</span>
                    <span style={{ color: '#059669', fontWeight: 800 }}>SUCCESS</span>
                  </div>
                  <div style={{ display: 'flex', justifyContent: 'space-between' }}>
                    <span><strong>Amount Paid:</strong></span>
                    <span style={{ fontWeight: 700 }}>₹{(activeReceiptPayment?.amount ?? activeReceiptBill.grandTotal)?.toFixed(2)}</span>
                  </div>
                  {activeReceiptPayment?.paymentMethod === 'CASH' && activeReceiptPayment?.tenderedAmount !== undefined && (
                    <>
                      <div style={{ display: 'flex', justifyContent: 'space-between' }}>
                        <span>Cash Tendered:</span>
                        <span>₹{activeReceiptPayment.tenderedAmount?.toFixed(2)}</span>
                      </div>
                      <div style={{ display: 'flex', justifyContent: 'space-between', color: '#059669', fontWeight: 700 }}>
                        <span>Change Returned:</span>
                        <span>₹{(activeReceiptPayment.changeAmount ?? Math.max(0, activeReceiptPayment.tenderedAmount - activeReceiptPayment.amount))?.toFixed(2)}</span>
                      </div>
                    </>
                  )}
                  {activeReceiptPayment?.transactionRef && (
                    <div style={{ fontSize: '0.75rem', color: '#64748B', marginTop: '2px' }}>
                      <strong>Txn Ref:</strong> {activeReceiptPayment.transactionRef}
                    </div>
                  )}
                  {activeReceiptPayment?.paymentId && (
                    <div style={{ fontSize: '0.75rem', color: '#64748B' }}>
                      <strong>Payment ID:</strong> {activeReceiptPayment.paymentId}
                    </div>
                  )}
                </div>
              )}

              {/* Footer text from Cafe Settings */}
              <div style={{ textAlign: 'center', marginTop: '14px', fontSize: '0.78rem', color: '#64748B', fontStyle: 'italic', padding: '4px 0' }}>
                "{settings?.receiptFooter || 'Thank you for dining with us! Please visit again.'}"
              </div>

              {settings?.website && (
                <div style={{ textAlign: 'center', fontSize: '0.72rem', color: '#94A3B8' }}>
                  {settings.website}
                </div>
              )}
            </div>
            ))}

            <div className="modal-footer" style={{ position: 'sticky', bottom: '-20px', margin: '16px -20px -20px -20px', padding: '14px 20px', backgroundColor: 'var(--apple-surface-secondary)', borderTop: '1px solid var(--apple-border)', zIndex: 10, display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: '8px' }}>
              <button
                type="button"
                onClick={() => activeReceiptBill && openShareInvoiceModal(activeReceiptBill, activeReceiptPayment)}
                className="cafe-btn cafe-btn--outline"
                style={{ display: 'inline-flex', alignItems: 'center', gap: '6px' }}
                title="Share Invoice Options"
              >
                <Share2 size={15} />
                <span>Share Invoice</span>
              </button>
              <button
                type="button"
                onClick={() => setIsReceiptModalOpen(false)}
                className="cafe-btn cafe-btn--outline"
              >
                Close
              </button>

              <div style={{ display: 'flex', gap: '8px', alignItems: 'center' }}>
                <button
                  type="button"
                  onClick={handleBrowserPrint}
                  className="cafe-btn cafe-btn--outline"
                  title="Open standard browser print dialog"
                >
                  <Printer size={15} />
                  <span>Browser Dialog</span>
                </button>

                <button
                  type="button"
                  onClick={handleDirectHardwarePrint}
                  disabled={isPrintingDirect}
                  className="cafe-btn cafe-btn--primary"
                  style={{
                    display: 'inline-flex',
                    alignItems: 'center',
                    gap: '6px',
                    background: '#16A34A',
                    borderColor: '#16A34A',
                    color: '#FFFFFF',
                  }}
                  title="Direct 1-Click print to physical thermal printer"
                >
                  <Zap size={15} />
                  <span>
                    {isPrintingDirect ? 'Printing...' : `Direct Thermal Print ${settings?.receiptCopies === '2' ? '(2 Copies)' : ''}`}
                  </span>
                </button>
              </div>
            </div>
          </div>
        )}
      </Modal>

      {/* SHARE INVOICE MODAL */}
      <Modal
        isOpen={Boolean(shareModalTarget)}
        onClose={() => setShareModalTarget(null)}
        title={`Share Invoice ${shareModalTarget?.bill?.billNumber ? `· ${shareModalTarget.bill.billNumber}` : ''}`}
        maxWidth="440px"
      >
        {shareModalTarget && (
          <div style={{ display: 'flex', flexDirection: 'column', gap: '16px', padding: '4px 0' }}>
            {/* Invoice Summary Card */}
            <div
              style={{
                background: '#FAF0E4',
                border: '1px solid #EEDFCF',
                borderRadius: '12px',
                padding: '12px 14px',
                display: 'flex',
                justifyContent: 'space-between',
                alignItems: 'center',
                gap: '12px',
              }}
            >
              <div>
                <div style={{ fontSize: '0.78rem', color: '#7B6252', fontWeight: 700 }}>
                  {shareModalTarget.bill.customerName || 'Walk-in Guest'}
                </div>
                <div style={{ fontSize: '0.96rem', fontWeight: 800, color: '#332218', marginTop: '2px' }}>
                  {shareModalTarget.bill.billNumber}
                </div>
              </div>
              <div style={{ textAlign: 'right' }}>
                <div style={{ fontSize: '0.74rem', color: '#7B6252', fontWeight: 600 }}>Total Amount</div>
                <div style={{ fontSize: '1.15rem', fontWeight: 800, color: '#C18553' }}>
                  ₹{Number(shareModalTarget.bill.grandTotal || 0).toFixed(2)}
                </div>
              </div>
            </div>

            {/* Optional Customer Mobile / WhatsApp Input */}
            <div>
              <label
                style={{
                  display: 'flex',
                  alignItems: 'center',
                  gap: '6px',
                  fontSize: '0.8rem',
                  fontWeight: 700,
                  color: '#332218',
                  marginBottom: '6px',
                }}
              >
                <Phone size={13} color="#C18553" />
                <span>Customer WhatsApp Number (optional)</span>
              </label>
              <input
                type="tel"
                value={sharePhoneInput}
                onChange={(e) => setSharePhoneInput(e.target.value)}
                placeholder="Enter 10-digit number or leave blank"
                style={{
                  width: '100%',
                  boxSizing: 'border-box',
                  padding: '10px 12px',
                  borderRadius: '10px',
                  border: '1.5px solid #EEDFCF',
                  background: '#FFFFFF',
                  color: '#332218',
                  fontSize: '0.9rem',
                  outline: 'none',
                }}
              />
            </div>

            {/* Share Options List */}
            <div style={{ display: 'flex', flexDirection: 'column', gap: '8px' }}>
              <button
                type="button"
                onClick={handleNativeShareInvoice}
                disabled={isSharingPdf}
                style={{
                  display: 'flex',
                  alignItems: 'center',
                  gap: '12px',
                  width: '100%',
                  padding: '12px 14px',
                  borderRadius: '10px',
                  border: '1.5px solid #C18553',
                  background: '#FAF0E4',
                  color: '#332218',
                  cursor: isSharingPdf ? 'not-allowed' : 'pointer',
                  textAlign: 'left',
                  fontWeight: 700,
                  fontSize: '0.9rem',
                }}
              >
                <div
                  style={{
                    width: '34px',
                    height: '34px',
                    borderRadius: '50%',
                    background: '#C18553',
                    color: '#FFFFFF',
                    display: 'inline-flex',
                    alignItems: 'center',
                    justifyContent: 'center',
                    flexShrink: 0,
                  }}
                >
                  <Share2 size={16} />
                </div>
                <div style={{ flex: 1 }}>
                  <div>{isSharingPdf ? 'Opening Share Sheet...' : 'Share Invoice'}</div>
                  <div style={{ fontSize: '0.75rem', color: '#7B6252', fontWeight: 500 }}>
                    Share PDF or receipt via system apps
                  </div>
                </div>
              </button>

              <button
                type="button"
                onClick={handleShareWhatsAppInvoice}
                style={{
                  display: 'flex',
                  alignItems: 'center',
                  gap: '12px',
                  width: '100%',
                  padding: '12px 14px',
                  borderRadius: '10px',
                  border: '1.5px solid #CCE6D1',
                  background: '#EDF5EE',
                  color: '#218653',
                  cursor: 'pointer',
                  textAlign: 'left',
                  fontWeight: 700,
                  fontSize: '0.9rem',
                }}
              >
                <div
                  style={{
                    width: '34px',
                    height: '34px',
                    borderRadius: '50%',
                    background: '#218653',
                    color: '#FFFFFF',
                    display: 'inline-flex',
                    alignItems: 'center',
                    justifyContent: 'center',
                    flexShrink: 0,
                  }}
                >
                  <MessageCircle size={16} />
                </div>
                <div style={{ flex: 1 }}>
                  <div>Share on WhatsApp</div>
                  <div style={{ fontSize: '0.75rem', color: '#2A6836', fontWeight: 500 }}>
                    {sharePhoneInput.trim() ? `Send bill to ${sharePhoneInput.trim()}` : 'Open WhatsApp & select contact'}
                  </div>
                </div>
              </button>

              <div style={{ display: 'flex', gap: '8px' }}>
                <button
                  type="button"
                  onClick={handleCopyInvoiceSummary}
                  className="cafe-btn cafe-btn--outline"
                  style={{ flex: 1, justifyContent: 'center', gap: '6px' }}
                >
                  <Copy size={15} />
                  <span>Copy Bill Text</span>
                </button>

                <button
                  type="button"
                  onClick={handleDownloadInvoicePdf}
                  className="cafe-btn cafe-btn--outline"
                  style={{ flex: 1, justifyContent: 'center', gap: '6px' }}
                >
                  <Download size={15} />
                  <span>Download PDF</span>
                </button>
              </div>
            </div>
          </div>
        )}
      </Modal>
    </div>
  );
};

export default Payments;