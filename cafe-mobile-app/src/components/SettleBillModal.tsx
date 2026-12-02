import React, { useState, useEffect, useMemo } from 'react';
import AsyncStorage from '@react-native-async-storage/async-storage';
import {
  View,
  Text,
  StyleSheet,
  Modal,
  ScrollView,
  TouchableOpacity,
  TextInput,
  ActivityIndicator,
  Alert,
  Platform,
  Image,
} from 'react-native';
import { Feather } from '@expo/vector-icons';
import { CafeBill, CafeSettingsConfig, CafePaymentMethodConfig, PaymentMethod } from '../types';
import { COLORS, FONT_SIZES, RADIUS, SHADOWS, SPACING } from '../theme/cafeTheme';
import { billService, paymentService, tableService, orderService } from '../services/cafeApi';
import { GsapPressable } from './GsapScreenWrapper';
import { thermalPrinterManager } from '../services/thermalPrinterManager';
import { toast } from '../services/cafeToastService';
import { useAuth } from '../context/AuthContext';
import { useCafeLanguage } from '../utils/useCafeLanguage';

interface SettleBillModalProps {
  visible: boolean;
  bill: CafeBill | null;
  settings: CafeSettingsConfig | null;
  businessId?: number;
  onClose: () => void;
  onSuccess: (
    settledBill: CafeBill,
    paymentInfo: {
      method: string;
      amount: number;
      tendered?: number;
      change?: number;
      txnRef?: string;
    }
  ) => void;
  onPrint?: (
    bill: CafeBill,
    paymentInfo: {
      method: string;
      amount: number;
      tendered?: number;
      change?: number;
      txnRef?: string;
    }
  ) => void;
}

export const SettleBillModal: React.FC<SettleBillModalProps> = ({
  visible,
  bill,
  settings,
  businessId = 1,
  onClose,
  onSuccess,
  onPrint,
}) => {
  const { user, selectedBranchId } = useAuth();
  const { language, tr, tDb } = useCafeLanguage();
  const configuredUpiId = (settings?.upiId || '').trim();
  const hasConfiguredUpi = Boolean(configuredUpiId && configuredUpiId.includes('@'));
  // Discount State
  const [discountType, setDiscountType] = useState<'PERCENT' | 'FLAT'>('PERCENT');
  const [discountValue, setDiscountValue] = useState<string>('');
  const [discountReason, setDiscountReason] = useState<string>('');

  // Payment Method State (UPI as default)
  const [selectedMethod, setSelectedMethod] = useState<PaymentMethod>('UPI');
  const [cashTendered, setCashTendered] = useState<string>('');
  const [transactionRef, setTransactionRef] = useState<string>('');
  const [paymentNotes, setPaymentNotes] = useState<string>('');

  // Processing state
  const [isProcessing, setIsProcessing] = useState<boolean>(false);
  const [validationError, setValidationError] = useState<string>('');

  // Enlarged QR State
  const [isQrZoomed, setIsQrZoomed] = useState<boolean>(false);

  // Printing state
  const [isPrinting, setIsPrinting] = useState<boolean>(false);

  // Ordered Menu Items state (Web-parity)
  const [billItems, setBillItems] = useState<any[]>(bill?.items || []);

  useEffect(() => {
    if (bill) {
      if (Array.isArray(bill.items) && bill.items.length > 0) {
        setBillItems(bill.items);
      } else {
        const orderId = bill.orderId;
        const tableId = bill.tableId;
        const tableNumber = bill.tableNumber;

        if (orderId) {
          orderService
            .getOrders(businessId || 1)
            .then((orders) => {
              const matched = orders.find(
                (o) =>
                  String(o.id) === String(orderId) ||
                  (o.orderNumber && bill.orderNumber && o.orderNumber.toUpperCase() === bill.orderNumber.toUpperCase()) ||
                  (bill.tableNumber && o.tableNumber && o.tableNumber.toUpperCase() === bill.tableNumber.toUpperCase())
              );
              if (matched && Array.isArray(matched.items) && matched.items.length > 0) {
                setBillItems(matched.items);
              }
            })
            .catch(() => null);
        } else if (tableId || tableNumber) {
          orderService
            .getOrderByTable(tableId ? Number(tableId) : undefined, tableNumber || undefined)
            .then((ord) => {
              if (ord && Array.isArray(ord.items) && ord.items.length > 0) {
                setBillItems(ord.items);
              }
            })
            .catch(() => null);
        }
      }
    } else {
      setBillItems([]);
    }
  }, [bill, businessId]);

  // Reset or initialize when bill opens
  useEffect(() => {
    if (bill) {
      if (bill.discountPercentage && bill.discountPercentage > 0) {
        setDiscountType('PERCENT');
        setDiscountValue(String(bill.discountPercentage));
      } else if (bill.discountAmount && bill.discountAmount > 0) {
        setDiscountType('FLAT');
        setDiscountValue(String(bill.discountAmount));
      } else {
        setDiscountType('PERCENT');
        setDiscountValue('');
      }
      setDiscountReason(bill.discountReason || '');
      setSelectedMethod('UPI');
      setTransactionRef('');
      setPaymentNotes(bill.notes || '');
      setValidationError('');
    }
  }, [bill]);

  // Live Calculations factoring discount and settings
  const computed = useMemo(() => {
    if (!bill) {
      return {
        subtotal: 0,
        discountAmount: 0,
        taxable: 0,
        gstRate: 5,
        gstAmount: 0,
        serviceChargeAmount: 0,
        roundOff: 0,
        grandTotal: 0,
      };
    }

    let subtotal = Number(bill.subtotal || 0);
    if (subtotal <= 0 && billItems.length > 0) {
      subtotal = billItems.reduce(
        (acc, it) =>
          acc +
          (Number(it.totalPrice) ||
            Number(it.quantity || 1) * Number(it.unitPrice || it.price || 0)),
        0
      );
    }
    let discAmount = 0;
    const numVal = parseFloat(discountValue) || 0;

    if (numVal > 0) {
      if (discountType === 'PERCENT') {
        discAmount = Number(((subtotal * Math.min(100, numVal)) / 100).toFixed(2));
      } else {
        discAmount = Math.min(subtotal, numVal);
      }
    }

    const taxable = Math.max(0, subtotal - discAmount);
    const gstRate = bill.gstRate ?? (settings?.taxRate ?? 5);
    const gstAmount = Number(((taxable * gstRate) / 100).toFixed(2));

    const scRate = bill.serviceChargeRate ?? (settings?.serviceChargeEnabled ? settings?.serviceCharge || 0 : 0);
    const scAmount = Number(((taxable * scRate) / 100).toFixed(2));

    const preRound = taxable + gstAmount + scAmount;
    const isRoundOff = settings?.roundOff ?? true;
    const gTotal = isRoundOff ? Math.round(preRound) : Number(preRound.toFixed(2));
    const rOff = Number((gTotal - preRound).toFixed(2));

    return {
      subtotal,
      discountAmount: discAmount,
      taxable,
      gstRate,
      gstAmount,
      serviceChargeRate: scRate,
      serviceChargeAmount: scAmount,
      roundOff: rOff,
      grandTotal: gTotal,
    };
  }, [bill, discountType, discountValue, settings, billItems]);

  const [localPaymentMethods, setLocalPaymentMethods] = useState<CafePaymentMethodConfig[]>([]);

  // Load latest payment methods from local storage or settings prop
  useEffect(() => {
    if (visible) {
      if (Array.isArray(settings?.paymentMethodItems) && settings.paymentMethodItems.length > 0) {
        setLocalPaymentMethods(settings.paymentMethodItems);
      } else {
        AsyncStorage.getItem(`@cafe_payment_methods_${businessId || 1}`)
          .then((stored) => {
            if (stored) {
              try {
                const parsed = JSON.parse(stored);
                if (Array.isArray(parsed) && parsed.length > 0) {
                  setLocalPaymentMethods(parsed);
                }
              } catch {}
            }
          })
          .catch(() => null);
      }
    }
  }, [visible, settings?.paymentMethodItems, businessId]);

  const effectiveMethodItems = useMemo(() => {
    if (Array.isArray(settings?.paymentMethodItems) && settings.paymentMethodItems.length > 0) {
      return settings.paymentMethodItems;
    }
    if (localPaymentMethods.length > 0) {
      return localPaymentMethods;
    }
    return null;
  }, [settings?.paymentMethodItems, localPaymentMethods]);

  const availableMethods = useMemo(() => {
    if (effectiveMethodItems && effectiveMethodItems.length > 0) {
      const active = effectiveMethodItems.filter((m) => {
        if (!m.enabled) return false;
        if (m.isCustom) return true;
        const lower = (m.name || '').toLowerCase();
        return !(lower.includes('wallet') || lower.includes('due'));
      });
      if (active.length > 0) {
        return active.map((m) => {
          const lower = m.name.toLowerCase();
          let icon: keyof typeof Feather.glyphMap = 'tag';
          let methodId: string = m.id || m.name.toUpperCase().replace(/\s+/g, '_');
          if (lower.includes('cash')) {
            icon = 'dollar-sign';
          } else if (lower.includes('upi') || lower.includes('qr')) {
            icon = 'smartphone';
          } else if (lower.includes('card') || lower.includes('pos')) {
            icon = 'credit-card';
          }
          return { id: methodId, label: m.name, icon };
        });
      }
    }

    // Fallback 1: check settings.paymentMethods or settings.onlinePaymentMethods
    const legacy = settings?.paymentMethods || settings?.onlinePaymentMethods;
    if (Array.isArray(legacy) && legacy.length > 0) {
      const filteredLegacy = legacy.filter((name) => {
        const lower = (name || '').toLowerCase();
        return !(lower.includes('wallet') || lower.includes('due'));
      });
      if (filteredLegacy.length > 0) {
        return filteredLegacy.map((name) => {
          const lower = name.toLowerCase();
          let icon: keyof typeof Feather.glyphMap = 'tag';
          let methodId = name.toUpperCase().replace(/\s+/g, '_');
          if (lower.includes('cash')) icon = 'dollar-sign';
          else if (lower.includes('upi') || lower.includes('qr')) icon = 'smartphone';
          else if (lower.includes('card') || lower.includes('pos')) icon = 'credit-card';
          return { id: methodId, label: name, icon };
        });
      }
    }

    // Default fallback
    return [
      { id: 'CASH', label: 'Cash in Till', icon: 'dollar-sign' as const },
      { id: 'UPI', label: 'UPI / QR Code', icon: 'smartphone' as const },
      { id: 'CARD', label: 'Card (POS Machine)', icon: 'credit-card' as const },
    ];
  }, [effectiveMethodItems, settings?.paymentMethods, settings?.onlinePaymentMethods]);

  // Auto-select UPI by default, or fallback to first available method
  useEffect(() => {
    if (availableMethods.length > 0) {
      const isAvailable = availableMethods.some((m) => m.id === selectedMethod);
      if (!isAvailable) {
        const upi = availableMethods.find(
          (m) => m.id === 'UPI' || m.id.toUpperCase().includes('UPI')
        );
        if (upi) {
          setSelectedMethod(upi.id as PaymentMethod);
        } else {
          setSelectedMethod(availableMethods[0].id as PaymentMethod);
        }
      }
    }
  }, [availableMethods, selectedMethod]);

  const activeMethodObj = useMemo(() => {
    return availableMethods.find((m) => m.id === selectedMethod) || availableMethods[0];
  }, [availableMethods, selectedMethod]);

  const isCash = useMemo(() => {
    const idStr = String(selectedMethod || '').toUpperCase();
    const labelStr = String(activeMethodObj?.label || '').toUpperCase();
    return idStr.includes('CASH') || labelStr.includes('CASH');
  }, [selectedMethod, activeMethodObj]);

  const isUpi = useMemo(() => {
    const idStr = String(selectedMethod || '').toUpperCase();
    const labelStr = String(activeMethodObj?.label || '').toUpperCase();
    return idStr.includes('UPI') || idStr.includes('QR') || labelStr.includes('UPI') || labelStr.includes('QR');
  }, [selectedMethod, activeMethodObj]);

  // Set default cash tendered when computed total changes
  useEffect(() => {
    if (computed.grandTotal > 0 && (!cashTendered || isCash)) {
      setCashTendered(String(Math.ceil(computed.grandTotal)));
    }
  }, [computed.grandTotal, isCash]);

  // Change Return for Cash
  const changeReturn = useMemo(() => {
    if (!isCash) return 0;
    const tendered = parseFloat(cashTendered) || 0;
    return Math.max(0, tendered - computed.grandTotal);
  }, [isCash, cashTendered, computed.grandTotal]);

  const handleProcessPayment = async () => {
    if (!bill) return;

    // Validate Cash Tendered
    if (isCash) {
      const tendered = parseFloat(cashTendered) || 0;
      if (tendered < computed.grandTotal) {
        setValidationError(`Cash received (₹${tendered}) cannot be less than Grand Total (₹${computed.grandTotal}).`);
        return;
      }
    }

    // Validate Discount
    if (discountValue !== '' && parseFloat(discountValue) > 0) {
      const dNum = parseFloat(discountValue);
      if (discountType === 'PERCENT' && (dNum < 0 || dNum > 100)) {
        setValidationError('Discount percentage must be between 0% and 100%.');
        return;
      }
      if (discountType === 'FLAT' && (dNum < 0 || dNum > computed.subtotal)) {
        setValidationError(`Flat discount cannot exceed subtotal (₹${computed.subtotal.toFixed(2)}).`);
        return;
      }
    }

    setValidationError('');
    setIsProcessing(true);

    try {
      let activeBillId = String(bill.id || '');

      // Handle synthetic pending bill if needed
      if (!activeBillId || activeBillId.startsWith('pending_') || activeBillId.startsWith('bill_')) {
        try {
          if (bill.orderId) {
            const gen = await billService.generateBill(bill.orderId);
            if (gen && gen.id) {
              activeBillId = String(gen.id);
            }
          }
        } catch (e) {
          console.warn('Backend generateBill note:', e);
        }
      }

      const methodToSave = activeMethodObj?.label || selectedMethod;
      const normalizedMethod: PaymentMethod = (() => {
        const m = String(methodToSave || 'CASH').toUpperCase();
        if (m.includes('UPI') || m.includes('QR')) return 'UPI';
        if (m.includes('CARD') || m.includes('POS')) return 'CARD';
        return 'CASH';
      })();

      // 1. Process payment with full payload
      try {
        const effBranchId = (bill as any)?.branchId || (user as any)?.branchId || selectedBranchId || 1;
        await paymentService.processPayment({
          businessId,
          branchId: effBranchId,
          orderId: bill.orderId,
          billId: activeBillId,
          amount: computed.grandTotal,
          paymentMethod: normalizedMethod,
          transactionRef: transactionRef.trim() || undefined,
          customerName: bill.customerName || undefined,
          notes: paymentNotes.trim() || undefined,
          discountAmount: computed.discountAmount,
          discountPercentage: discountType === 'PERCENT' ? parseFloat(discountValue) || undefined : undefined,
          discountReason: discountReason.trim() || undefined,
          autoFreeTable: true,
        });
      } catch (payErr) {
        console.warn('processPayment fallback to payBill:', payErr);
        await billService.payBill(activeBillId, normalizedMethod).catch(() => null);
      }

      // 2. Free up table if occupied
      try {
        if (bill.tableId) {
          await tableService.freeTable(bill.tableId);
        }
        if (bill.tableNumber) {
          await tableService.freeTableByNumber(bill.tableNumber, businessId);
        }
        const instantTables = tableService.getInstantTables(businessId);
        const matchingTable = instantTables.find(
          (t) =>
            (bill.tableId && t.id === Number(bill.tableId)) ||
            (bill.tableNumber && t.tableNumber?.toUpperCase() === bill.tableNumber?.toUpperCase()) ||
            (bill.orderNumber && t.currentOrderNumber === bill.orderNumber) ||
            (bill.orderId && t.currentOrderId === Number(bill.orderId))
        );
        if (matchingTable) {
          await tableService.freeTable(matchingTable.id);
        }
      } catch (tableErr) {
        console.warn('Error freeing table after settlement:', tableErr);
      }

      const settledBillRecord: CafeBill = {
        ...bill,
        id: activeBillId,
        subtotal: computed.subtotal,
        discountAmount: computed.discountAmount,
        discountPercentage: discountType === 'PERCENT' ? parseFloat(discountValue) || undefined : undefined,
        discountReason: discountReason.trim() || undefined,
        taxableAmount: computed.taxable,
        gstAmount: computed.gstAmount,
        serviceChargeAmount: computed.serviceChargeAmount,
        roundOff: computed.roundOff,
        grandTotal: computed.grandTotal,
        paymentMethod: normalizedMethod,
        status: 'PAID',
        paidAt: new Date().toISOString(),
      };

      const paymentReceiptInfo = {
        method: methodToSave,
        amount: computed.grandTotal,
        tendered: isCash ? parseFloat(cashTendered) || computed.grandTotal : undefined,
        change: isCash ? changeReturn : undefined,
        txnRef: transactionRef.trim() || undefined,
      };

      // Auto-dispatch customer receipt to configured thermal printer if enabled
      if (settings?.printReceiptOnPayment && settledBillRecord?.id) {
        thermalPrinterManager.printBill(settledBillRecord, paymentReceiptInfo, settings).catch((err) => {
          console.warn('Auto print receipt failed:', err);
        });
      }

      onClose();
      onSuccess(settledBillRecord, paymentReceiptInfo);
    } catch (e: any) {
      toast.error(e.message || 'Payment recording failed.');
      onClose();
    } finally {
      setIsProcessing(false);
    }
  };

  const handlePrintBill = async () => {
    if (!bill) return;

    const methodToPrint = activeMethodObj?.label || selectedMethod;

    const currentPayInfo = {
      method: methodToPrint,
      amount: computed.grandTotal,
      tendered: isCash && cashTendered ? parseFloat(cashTendered) : undefined,
      change: isCash ? changeReturn : undefined,
      txnRef: transactionRef.trim() || undefined,
    };

    const billToPrint: CafeBill = {
      ...bill,
      subtotal: computed.subtotal,
      discountAmount: computed.discountAmount,
      discountPercentage: discountType === 'PERCENT' ? parseFloat(discountValue) || undefined : undefined,
      discountReason: discountReason.trim() || undefined,
      taxableAmount: computed.taxable,
      gstAmount: computed.gstAmount,
      serviceChargeAmount: computed.serviceChargeAmount,
      roundOff: computed.roundOff,
      grandTotal: computed.grandTotal,
      paymentMethod: selectedMethod,
    };

    if (onPrint) {
      onPrint(billToPrint, currentPayInfo);
      return;
    }

    setIsPrinting(true);
    try {
      const res = await thermalPrinterManager.printBill(
        billToPrint,
        currentPayInfo,
        settings
      );

      if (res?.success) {
        toast.saved(`Invoice #${bill.billNumber} printed on ${res.printerName}`);
      } else {
        toast.warning(res?.message || 'Printer failed to respond.');
      }
    } catch (e: any) {
      console.warn('Thermal print error:', e);
      toast.error(e?.message || 'Could not print receipt. Please check printer setup in Settings.');
    } finally {
      setIsPrinting(false);
    }
  };

  if (!bill) return null;

  return (
    <Modal visible={Boolean(visible && bill)} transparent animationType="slide" onRequestClose={onClose}>
      <View style={styles.modalOverlay}>
        <View style={styles.sheetContainer}>
          {/* Header */}
          <View style={styles.header}>
            <View>
              <Text style={styles.headerTitle}>
                {tr('Settle Bill')} · {bill.tableNumber ? `${tr('Table')} ${bill.tableNumber}` : tr(bill.orderType || 'Order')}
              </Text>
              <Text style={styles.headerSubtitle}>
                {tr('Invoice')} {bill.billNumber} • {tr('Order')} #{bill.orderNumber}
              </Text>
            </View>
            <TouchableOpacity onPress={onClose} style={styles.closeBtn}>
              <Feather name="x" size={20} color="#332218" />
            </TouchableOpacity>
          </View>

          <ScrollView showsVerticalScrollIndicator={false} contentContainerStyle={styles.scrollContent}>
            {/* Bill Summary Banner */}
            <View style={styles.summaryBanner}>
              {/* Invoice & Order Header Row */}
              <View style={styles.summaryHeaderRow}>
                <View style={{ flexDirection: 'row', alignItems: 'center', gap: 6 }}>
                  <Feather name="file-text" size={14} color="#5C4A3C" />
                  <Text style={styles.summaryInvoiceText}>
                    {tr('Invoice')} {bill.billNumber || bill.id}
                  </Text>
                </View>
                <Text style={styles.summaryOrderText}>
                  {tr('Order')} #{bill.orderNumber || bill.orderId}
                </Text>
              </View>

              {/* Ordered Menu Items List (Web-parity) */}
              {billItems.length > 0 ? (
                <View style={styles.billItemsBox}>
                  <View style={styles.billItemsHeader}>
                    <Text style={styles.billItemsHeading}>
                      {tr('Ordered Items')} ({billItems.length})
                    </Text>
                    <Text style={styles.billItemsHeadingAmt}>{tr('Price')}</Text>
                  </View>
                  <View style={styles.billItemsList}>
                    {billItems.map((item, idx) => {
                      const qty = item.quantity || 1;
                      const price = Number(
                        item.totalPrice ??
                          (item.unitPrice
                            ? item.unitPrice * qty
                            : item.price
                            ? item.price * qty
                            : 0)
                      );
                      const name = item.itemName || item.name || 'Menu Item';
                      const variant = item.variant ? ` (${item.variant})` : '';

                      return (
                        <View
                          key={item.id ? `bi_${item.id}_${idx}` : `item_${idx}`}
                          style={styles.billItemRow}
                        >
                          <View style={{ flex: 1, paddingRight: 8 }}>
                            <Text style={styles.billItemName} numberOfLines={1}>
                              <Text style={styles.billItemQty}>{qty}×</Text> {tDb(name)}
                              {variant}
                            </Text>
                            {item.specialInstructions || item.notes ? (
                              <Text style={styles.billItemNotes} numberOfLines={1}>
                                • {item.specialInstructions || item.notes}
                              </Text>
                            ) : null}
                          </View>
                          <Text style={styles.billItemPrice}>₹{price.toFixed(2)}</Text>
                        </View>
                      );
                    })}
                  </View>
                </View>
              ) : null}

              <View style={styles.summaryRow}>
                <Text style={styles.summaryLabel}>
                  {tr('Subtotal')} ({billItems.length > 0 ? billItems.length : (bill.items?.length || 1)} {tr('items')}):
                </Text>
                <Text style={styles.summaryVal}>₹{computed.subtotal.toFixed(2)}</Text>
              </View>

              {computed.discountAmount > 0 ? (
                <View style={[styles.summaryRow, { marginTop: 4 }]}>
                  <Text style={styles.discountLabel}>
                    {tr('Discount')} {discountType === 'PERCENT' ? `(${discountValue}%)` : `(${tr('Flat')})`}
                    {discountReason ? ` · ${discountReason}` : ''}:
                  </Text>
                  <Text style={styles.discountVal}>- ₹{computed.discountAmount.toFixed(2)}</Text>
                </View>
              ) : null}

              {computed.discountAmount > 0 ? (
                <View style={[styles.summaryRow, { marginTop: 2 }]}>
                  <Text style={styles.taxableLabel}>{tr('Net Taxable Base')}:</Text>
                  <Text style={styles.taxableVal}>₹{computed.taxable.toFixed(2)}</Text>
                </View>
              ) : null}

              {computed.gstRate > 0 ? (
                <View style={[styles.summaryRow, { marginTop: 4 }]}>
                  <Text style={styles.summarySubLabel}>{tr('GST')} ({computed.gstRate}%):</Text>
                  <Text style={styles.summarySubVal}>₹{computed.gstAmount.toFixed(2)}</Text>
                </View>
              ) : null}

              {computed.serviceChargeAmount > 0 ? (
                <View style={[styles.summaryRow, { marginTop: 4 }]}>
                  <Text style={styles.summarySubLabel}>{tr('Service Charge')} ({computed.serviceChargeRate}%):</Text>
                  <Text style={styles.summarySubVal}>₹{computed.serviceChargeAmount.toFixed(2)}</Text>
                </View>
              ) : null}

              {computed.roundOff !== 0 ? (
                <View style={[styles.summaryRow, { marginTop: 4 }]}>
                  <Text style={styles.summarySubLabel}>{tr('Round-Off')}:</Text>
                  <Text style={styles.summarySubVal}>
                    {computed.roundOff >= 0 ? '+' : ''}₹{computed.roundOff.toFixed(2)}
                  </Text>
                </View>
              ) : null}

              <View style={styles.dashedLine} />

              <View style={styles.grandTotalRow}>
                <Text style={styles.grandTotalLabel}>{tr('Grand Total Due')}:</Text>
                <Text style={styles.grandTotalVal}>₹{computed.grandTotal.toFixed(2)}</Text>
              </View>
            </View>

            {/* Special Discount Manager */}
            <View style={styles.discountManager}>
              <View style={styles.dmHeader}>
                <View style={styles.dmTitleRow}>
                  <Feather name="tag" size={16} color="#9B620C" />
                  <Text style={styles.dmTitle}>{tr('Special Discount / Concession')}</Text>
                </View>
                {computed.discountAmount > 0 ? (
                  <View style={styles.savedBadge}>
                    <Text style={styles.savedBadgeText}>- ₹{computed.discountAmount.toFixed(2)} {tr('Saved')}</Text>
                  </View>
                ) : null}
              </View>

              {/* Mode Switcher + Value Input */}
              <View style={styles.dmInputsRow}>
                <View style={styles.modeSwitchWrap}>
                  <TouchableOpacity
                    style={[styles.modeBtn, discountType === 'PERCENT' && styles.modeBtnActive]}
                    onPress={() => setDiscountType('PERCENT')}
                  >
                    <Text style={[styles.modeBtnText, discountType === 'PERCENT' && styles.modeBtnTextActive]}>
                      % {tr('Percent')}
                    </Text>
                  </TouchableOpacity>
                  <TouchableOpacity
                    style={[styles.modeBtn, discountType === 'FLAT' && styles.modeBtnActive]}
                    onPress={() => setDiscountType('FLAT')}
                  >
                    <Text style={[styles.modeBtnText, discountType === 'FLAT' && styles.modeBtnTextActive]}>₹ {tr('Flat')}</Text>
                  </TouchableOpacity>
                </View>

                <View style={styles.valueInputWrap}>
                  <Text style={styles.valuePrefix}>{discountType === 'PERCENT' ? '%' : '₹'}</Text>
                  <TextInput
                    style={styles.valueInput}
                    keyboardType="numeric"
                    placeholder={discountType === 'PERCENT' ? 'e.g. 10' : 'e.g. 50'}
                    placeholderTextColor="#A8998C"
                    value={discountValue}
                    onChangeText={setDiscountValue}
                  />
                </View>
              </View>

              {/* Quick Preset Buttons */}
              <View style={styles.presetsRow}>
                <Text style={styles.quickLabel}>{tr('Quick')}:</Text>
                {(discountType === 'PERCENT' ? [5, 10, 15, 20] : [25, 50, 100, 200]).map((val) => {
                  const isSelected = discountValue === String(val);
                  return (
                    <TouchableOpacity
                      key={val}
                      style={[styles.presetBtn, isSelected && styles.presetBtnActive]}
                      onPress={() => setDiscountValue(String(val))}
                    >
                      <Text style={[styles.presetBtnText, isSelected && styles.presetBtnTextActive]}>
                        {discountType === 'PERCENT' ? `${val}%` : `₹${val}`}
                      </Text>
                    </TouchableOpacity>
                  );
                })}
                {discountValue !== '' && parseFloat(discountValue) > 0 ? (
                  <TouchableOpacity
                    style={styles.clearBtn}
                    onPress={() => {
                      setDiscountValue('');
                      setDiscountReason('');
                    }}
                  >
                    <Text style={styles.clearBtnText}>{tr('Clear')}</Text>
                  </TouchableOpacity>
                ) : null}
              </View>

              {/* Reason / Remarks Input */}
              <TextInput
                style={styles.reasonInput}
                placeholder={tr("Reason (e.g. Loyal Customer, Staff Concession, Festival Offer)")}
                placeholderTextColor="#A8998C"
                value={discountReason}
                onChangeText={setDiscountReason}
              />
            </View>

            {/* Payment Method Selector */}
            <View style={styles.methodSection}>
              <View style={styles.methodTitleRow}>
                <Feather name="credit-card" size={16} color="#332218" />
                <Text style={styles.methodTitle}>{tr('Select Payment Method Tag *')}</Text>
              </View>

              <View style={styles.methodGrid}>
                {availableMethods.map((m) => {
                  const isSelected = selectedMethod === m.id;
                  return (
                    <TouchableOpacity
                      key={m.id}
                      style={[styles.methodTag, isSelected && styles.methodTagActive]}
                      onPress={() => setSelectedMethod(m.id as PaymentMethod)}
                    >
                      <Feather
                        name={m.icon}
                        size={15}
                        color={isSelected ? '#FFFFFF' : '#332218'}
                      />
                      <Text style={[styles.methodTagText, isSelected && styles.methodTagTextActive]}>
                        {tr(m.label)}
                      </Text>
                      {isSelected ? <Feather name="check" size={14} color="#FFFFFF" /> : null}
                    </TouchableOpacity>
                  );
                })}
              </View>
            </View>

            {/* Contextual Input Based on Method */}
            {isCash ? (
              <View style={styles.cashContextBox}>
                <Text style={styles.cashBoxLabel}>{tr('Cash Received')} (₹)</Text>
                <TextInput
                  style={styles.cashInput}
                  keyboardType="numeric"
                  value={cashTendered}
                  onChangeText={setCashTendered}
                  placeholder={tr("Enter cash received")}
                  placeholderTextColor="#A8998C"
                />

                {/* Quick Cash Presets */}
                <View style={styles.quickCashRow}>
                  {[
                    Math.ceil(computed.grandTotal),
                    Math.ceil(computed.grandTotal / 100) * 100,
                    500,
                    1000,
                  ]
                    .filter((v, i, a) => a.indexOf(v) === i && v >= Math.ceil(computed.grandTotal))
                    .slice(0, 4)
                    .map((val) => (
                      <TouchableOpacity
                        key={val}
                        style={styles.quickCashBtn}
                        onPress={() => setCashTendered(String(val))}
                      >
                        <Text style={styles.quickCashBtnText}>₹{val}</Text>
                      </TouchableOpacity>
                    ))}
                </View>

                {/* Change Return */}
                <View style={styles.changeReturnRow}>
                  <Text style={styles.changeReturnLabel}>{tr('Change to Return')}:</Text>
                  <Text style={styles.changeReturnVal}>₹{Math.round(changeReturn)}</Text>
                </View>
              </View>
            ) : isUpi ? (
              <View style={styles.upiContextBox}>
                <View style={styles.upiRow}>
                  <Feather name="smartphone" size={24} color="#1D4ED8" />
                  <View style={{ flex: 1 }}>
                    <Text style={styles.upiTitle}>{tr('Scan Dynamic UPI QR')}</Text>
                    {hasConfiguredUpi ? (
                      <>
                        <Text style={styles.upiSub}>
                          VPA: {configuredUpiId}
                        </Text>
                        {settings?.accountHolderName ? (
                          <Text style={[styles.upiSub, { color: '#475569', fontSize: 11, marginTop: 1 }]}>
                            Payee: {settings.accountHolderName}
                          </Text>
                        ) : null}
                        {settings?.bankName ? (
                          <Text style={[styles.upiSub, { color: '#64748B', fontSize: 10, marginTop: 1 }]}>
                            Bank: {settings.bankName}
                          </Text>
                        ) : null}
                      </>
                    ) : (
                      <Text style={[styles.upiSub, { color: '#EA580C', fontSize: 11 }]}>
                        {tr('UPI ID not configured')}
                      </Text>
                    )}
                  </View>
                </View>

                {hasConfiguredUpi ? (
                  <TouchableOpacity
                    activeOpacity={0.82}
                    onPress={() => setIsQrZoomed(true)}
                    style={{ alignItems: 'center', marginVertical: 6 }}
                  >
                    <View style={{
                      position: 'relative',
                      padding: 6,
                      backgroundColor: '#FFFFFF',
                      borderRadius: 10,
                      borderWidth: 1.5,
                      borderColor: '#BFDBFE',
                      shadowColor: '#1E3A8A',
                      shadowOffset: { width: 0, height: 2 },
                      shadowOpacity: 0.1,
                      shadowRadius: 4,
                      elevation: 2,
                    }}>
                      <Image
                        source={{
                          uri: `https://api.qrserver.com/v1/create-qr-code/?size=180x180&data=${encodeURIComponent(
                            `upi://pay?pa=${configuredUpiId}&pn=${encodeURIComponent(settings?.accountHolderName || settings?.restaurantName || 'Cafe')}&am=${computed.grandTotal.toFixed(2)}&cu=INR`
                          )}`,
                        }}
                        style={{ width: 130, height: 130, borderRadius: 6, backgroundColor: '#FFFFFF' }}
                        resizeMode="contain"
                      />
                      <View style={{
                        position: 'absolute',
                        bottom: 8,
                        right: 8,
                        backgroundColor: 'rgba(30, 58, 138, 0.85)',
                        borderRadius: 10,
                        padding: 4,
                      }}>
                        <Feather name="maximize-2" size={12} color="#FFFFFF" />
                      </View>
                    </View>
                    <View style={{ flexDirection: 'row', alignItems: 'center', gap: 4, marginTop: 4 }}>
                      <Feather name="zoom-in" size={12} color="#2563EB" />
                      <Text style={{ fontSize: 11, color: '#2563EB', fontWeight: '700' }}>
                        {tr('Tap QR to enlarge')}
                      </Text>
                    </View>
                  </TouchableOpacity>
                ) : (
                  <View style={{
                    padding: 12,
                    borderRadius: 10,
                    backgroundColor: '#FFF7ED',
                    borderWidth: 1,
                    borderColor: '#FDBA74',
                    borderStyle: 'dashed',
                    alignItems: 'center',
                    marginVertical: 6,
                    gap: 4,
                  }}>
                    <Feather name="alert-triangle" size={24} color="#EA580C" />
                    <Text style={{ fontSize: 12, fontWeight: '700', color: '#9A3412', textAlign: 'center' }}>
                      {tr('Bank Details / UPI Not Configured')}
                    </Text>
                    <Text style={{ fontSize: 11, color: '#7C2D12', textAlign: 'center', lineHeight: 15 }}>
                      {tr('Please configure your UPI ID & Bank Details in Settings to enable customer QR payments.')}
                    </Text>
                  </View>
                )}
                <TextInput
                  style={styles.refInput}
                  placeholder={tr("Txn / UPI UTR Ref (Optional)")}
                  placeholderTextColor="#A8998C"
                  value={transactionRef}
                  onChangeText={setTransactionRef}
                />
              </View>
            ) : (
              <View style={styles.cardContextBox}>
                <TextInput
                  style={styles.refInput}
                  placeholder={`${activeMethodObj?.label || 'Transaction'} Reference / Slip # (Optional)`}
                  placeholderTextColor="#A8998C"
                  value={transactionRef}
                  onChangeText={setTransactionRef}
                />
              </View>
            )}

            {/* Settlement Notes */}
            <View style={styles.notesBox}>
              <Text style={styles.notesLabel}>{tr('Settlement Notes (Optional)')}</Text>
              <TextInput
                style={styles.notesInput}
                placeholder={tr("e.g. Split with table guest, tips, discount note...")}
                placeholderTextColor="#A8998C"
                value={paymentNotes}
                onChangeText={setPaymentNotes}
              />
            </View>

            {/* Error message */}
            {validationError ? (
              <View style={styles.errorBanner}>
                <Feather name="alert-circle" size={14} color="#DC2626" />
                <Text style={styles.errorBannerText}>{validationError}</Text>
              </View>
            ) : null}
          </ScrollView>

          {/* Action Footer */}
          <View style={styles.footer}>
            <TouchableOpacity
              style={styles.printBtn}
              onPress={handlePrintBill}
              disabled={isProcessing || isPrinting}
              activeOpacity={0.8}
            >
              {isPrinting ? (
                <ActivityIndicator size="small" color="#332218" />
              ) : (
                <>
                  <Feather name="printer" size={16} color="#332218" />
                  <Text style={styles.printBtnText}>{tr('Print')}</Text>
                </>
              )}
            </TouchableOpacity>

            <GsapPressable
              style={styles.confirmBtn}
              onPress={handleProcessPayment}
              disabled={isProcessing}
            >
              {isProcessing ? (
                <ActivityIndicator color="#FFFFFF" size="small" />
              ) : (
                <>
                  <Feather name="check-circle" size={16} color="#FFFFFF" />
                  <Text style={styles.confirmBtnText}>
                    {tr('Confirm & Settle')} (₹{computed.grandTotal})
                  </Text>
                </>
              )}
            </GsapPressable>
          </View>
        </View>
      </View>

      {/* Enlarged Fullscreen UPI QR Modal */}
      <Modal
        visible={isQrZoomed}
        transparent
        animationType="fade"
        onRequestClose={() => setIsQrZoomed(false)}
      >
        <TouchableOpacity
          style={styles.qrZoomBackdrop}
          activeOpacity={1}
          onPress={() => setIsQrZoomed(false)}
        >
          <TouchableOpacity
            activeOpacity={1}
            style={styles.qrZoomCard}
            onPress={(e) => e.stopPropagation()}
          >
            <View style={styles.qrZoomHeader}>
              <View style={{ flex: 1 }}>
                <Text style={styles.qrZoomTitle}>{settings?.restaurantName || 'Cafe POS'}</Text>
                <Text style={styles.qrZoomSubtitle}>Scan via PhonePe, Google Pay, Paytm, BHIM</Text>
              </View>
              <TouchableOpacity
                onPress={() => setIsQrZoomed(false)}
                style={styles.qrZoomCloseBtn}
                hitSlop={{ top: 12, bottom: 12, left: 12, right: 12 }}
              >
                <Feather name="x" size={20} color="#334155" />
              </TouchableOpacity>
            </View>

            <View style={styles.qrZoomAmountBox}>
              <Text style={styles.qrZoomAmountLabel}>Amount to Pay</Text>
              <Text style={styles.qrZoomAmountVal}>₹{computed.grandTotal.toFixed(2)}</Text>
            </View>

            {hasConfiguredUpi ? (
              <>
                <View style={styles.qrZoomImageWrapper}>
                  <Image
                    source={{
                      uri: `https://api.qrserver.com/v1/create-qr-code/?size=320x320&data=${encodeURIComponent(
                        `upi://pay?pa=${configuredUpiId}&pn=${encodeURIComponent(settings?.accountHolderName || settings?.restaurantName || 'Cafe')}&am=${computed.grandTotal.toFixed(2)}&cu=INR`
                      )}`,
                    }}
                    style={styles.qrZoomImage}
                    resizeMode="contain"
                  />
                </View>

                <View style={styles.qrZoomDetailsBox}>
                  <Text style={styles.qrZoomVpaText}>
                    UPI ID: <Text style={{ fontWeight: '700', color: '#1E293B' }}>{configuredUpiId}</Text>
                  </Text>
                  {settings?.accountHolderName ? (
                    <Text style={styles.qrZoomPayeeText}>
                      Payee: <Text style={{ fontWeight: '600', color: '#334155' }}>{settings.accountHolderName}</Text>
                    </Text>
                  ) : null}
                  {settings?.bankName ? (
                    <Text style={styles.qrZoomBankText}>
                      Bank: {settings.bankName}
                    </Text>
                  ) : null}
                </View>
              </>
            ) : (
              <View style={{
                padding: 20,
                borderRadius: 14,
                backgroundColor: '#FFF7ED',
                borderWidth: 1.5,
                borderColor: '#FDBA74',
                borderStyle: 'dashed',
                alignItems: 'center',
                marginVertical: 16,
                gap: 8,
              }}>
                <Feather name="alert-triangle" size={36} color="#EA580C" />
                <Text style={{ fontSize: 14, fontWeight: '800', color: '#9A3412', textAlign: 'center' }}>
                  {tr('Bank Details / UPI Not Configured')}
                </Text>
                <Text style={{ fontSize: 12, color: '#7C2D12', textAlign: 'center', lineHeight: 17 }}>
                  {tr('Default QR is disabled. Please configure your UPI ID and Bank Details in Settings to enable dynamic customer QR payments.')}
                </Text>
              </View>
            )}

            <TouchableOpacity
              style={styles.qrZoomDismissBtn}
              onPress={() => setIsQrZoomed(false)}
            >
              <Feather name="check" size={16} color="#FFFFFF" style={{ marginRight: 6 }} />
              <Text style={styles.qrZoomDismissBtnText}>Done / Close</Text>
            </TouchableOpacity>
          </TouchableOpacity>
        </TouchableOpacity>
      </Modal>
    </Modal>
  );
};

const styles = StyleSheet.create({
  modalOverlay: {
    flex: 1,
    backgroundColor: 'rgba(26, 17, 12, 0.65)',
    justifyContent: 'flex-end',
  },
  sheetContainer: {
    backgroundColor: '#F8F6F2',
    borderTopLeftRadius: 24,
    borderTopRightRadius: 24,
    maxHeight: '92%',
    paddingBottom: Platform.OS === 'ios' ? 24 : 16,
  },
  header: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingHorizontal: 20,
    paddingVertical: 14,
    borderBottomWidth: 1,
    borderBottomColor: '#EBE3DA',
    backgroundColor: '#FFFFFF',
    borderTopLeftRadius: 24,
    borderTopRightRadius: 24,
  },
  headerTitle: {
    fontSize: 16,
    fontWeight: '800',
    color: '#332218',
  },
  headerSubtitle: {
    fontSize: 11,
    color: '#8A7B70',
    marginTop: 2,
  },
  closeBtn: {
    width: 32,
    height: 32,
    borderRadius: 16,
    backgroundColor: '#F2ECE4',
    alignItems: 'center',
    justifyContent: 'center',
  },
  scrollContent: {
    padding: 16,
    gap: 14,
  },
  summaryBanner: {
    backgroundColor: '#F5ECE3',
    borderRadius: 14,
    padding: 14,
    borderWidth: 1,
    borderColor: '#E6D7C8',
  },
  summaryHeaderRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 10,
    borderBottomWidth: 1,
    borderBottomColor: '#E6D7C8',
    paddingBottom: 8,
  },
  summaryInvoiceText: {
    fontSize: 13,
    fontWeight: '800',
    color: '#332218',
  },
  summaryOrderText: {
    fontSize: 11,
    fontWeight: '600',
    color: '#7A6B60',
  },
  billItemsBox: {
    backgroundColor: '#FFFFFF',
    borderRadius: 10,
    padding: 10,
    marginBottom: 10,
    borderWidth: 1,
    borderColor: '#E6D7C8',
  },
  billItemsHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 6,
    borderBottomWidth: 1,
    borderBottomColor: '#F2ECE4',
    paddingBottom: 4,
  },
  billItemsHeading: {
    fontSize: 11,
    fontWeight: '800',
    color: '#7A6B60',
    textTransform: 'uppercase',
    letterSpacing: 0.3,
  },
  billItemsHeadingAmt: {
    fontSize: 11,
    fontWeight: '800',
    color: '#7A6B60',
    textTransform: 'uppercase',
  },
  billItemsList: {
    gap: 5,
  },
  billItemRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  billItemName: {
    fontSize: 12,
    fontWeight: '600',
    color: '#332218',
  },
  billItemQty: {
    fontWeight: '800',
    color: COLORS.primary,
  },
  billItemNotes: {
    fontSize: 10,
    color: '#8A7B70',
    marginTop: 1,
  },
  billItemPrice: {
    fontSize: 12,
    fontWeight: '700',
    color: '#332218',
  },
  summaryRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  summaryLabel: {
    fontSize: 13,
    color: '#5C4A3C',
    fontWeight: '600',
  },
  summaryVal: {
    fontSize: 13,
    fontWeight: '700',
    color: '#332218',
  },
  discountLabel: {
    fontSize: 12,
    fontWeight: '700',
    color: '#C43827',
  },
  discountVal: {
    fontSize: 12,
    fontWeight: '800',
    color: '#C43827',
  },
  taxableLabel: {
    fontSize: 11,
    color: '#8A7B70',
  },
  taxableVal: {
    fontSize: 11,
    fontWeight: '600',
    color: '#5C4A3C',
  },
  summarySubLabel: {
    fontSize: 12,
    color: '#7A6B60',
  },
  summarySubVal: {
    fontSize: 12,
    color: '#5C4A3C',
    fontWeight: '600',
  },
  dashedLine: {
    height: 1,
    borderWidth: 1,
    borderColor: '#D4C7BA',
    borderStyle: 'dashed',
    marginVertical: 10,
  },
  grandTotalRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  grandTotalLabel: {
    fontSize: 15,
    fontWeight: '900',
    color: '#332218',
  },
  grandTotalVal: {
    fontSize: 19,
    fontWeight: '900',
    color: '#332218',
  },
  discountManager: {
    backgroundColor: '#FEF9F0',
    borderRadius: 14,
    padding: 14,
    borderWidth: 1,
    borderColor: '#FDE68A',
    gap: 10,
  },
  dmHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  dmTitleRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
  },
  dmTitle: {
    fontSize: 13,
    fontWeight: '800',
    color: '#92400E',
  },
  savedBadge: {
    backgroundColor: '#FEF3C7',
    paddingHorizontal: 8,
    paddingVertical: 2,
    borderRadius: 12,
    borderWidth: 1,
    borderColor: '#FCD34D',
  },
  savedBadgeText: {
    fontSize: 10,
    fontWeight: '800',
    color: '#92400E',
  },
  dmInputsRow: {
    flexDirection: 'row',
    gap: 10,
  },
  modeSwitchWrap: {
    flexDirection: 'row',
    backgroundColor: '#FEF3C7',
    borderRadius: 8,
    padding: 2,
    borderWidth: 1,
    borderColor: '#FDE68A',
    width: 140,
  },
  modeBtn: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    paddingVertical: 6,
    borderRadius: 6,
  },
  modeBtnActive: {
    backgroundColor: '#FFFFFF',
    ...SHADOWS.card,
  },
  modeBtnText: {
    fontSize: 11,
    fontWeight: '700',
    color: '#78350F',
  },
  modeBtnTextActive: {
    color: '#92400E',
  },
  valueInputWrap: {
    flex: 1,
    position: 'relative',
    justifyContent: 'center',
  },
  valuePrefix: {
    position: 'absolute',
    left: 10,
    fontSize: 13,
    fontWeight: '800',
    color: '#92400E',
    zIndex: 1,
  },
  valueInput: {
    backgroundColor: '#FFFFFF',
    borderWidth: 1,
    borderColor: '#FCD34D',
    borderRadius: 8,
    paddingHorizontal: 12,
    paddingLeft: 26,
    paddingVertical: 6,
    fontSize: 13,
    fontWeight: '700',
    color: '#332218',
  },
  presetsRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    flexWrap: 'wrap',
  },
  quickLabel: {
    fontSize: 11,
    fontWeight: '700',
    color: '#B45309',
  },
  presetBtn: {
    paddingHorizontal: 10,
    paddingVertical: 4,
    borderRadius: 6,
    backgroundColor: '#FFFFFF',
    borderWidth: 1,
    borderColor: '#FCD34D',
  },
  presetBtnActive: {
    backgroundColor: '#92400E',
    borderColor: '#92400E',
  },
  presetBtnText: {
    fontSize: 11,
    fontWeight: '700',
    color: '#92400E',
  },
  presetBtnTextActive: {
    color: '#FFFFFF',
  },
  clearBtn: {
    paddingHorizontal: 8,
    paddingVertical: 4,
    borderRadius: 6,
    backgroundColor: '#FEF2F2',
    borderWidth: 1,
    borderColor: '#FECACA',
  },
  clearBtnText: {
    fontSize: 11,
    fontWeight: '700',
    color: '#DC2626',
  },
  reasonInput: {
    backgroundColor: '#FFFFFF',
    borderWidth: 1,
    borderColor: '#FDE68A',
    borderRadius: 8,
    paddingHorizontal: 10,
    paddingVertical: 6,
    fontSize: 12,
    color: '#332218',
  },
  methodSection: {
    gap: 8,
  },
  methodTitleRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
  },
  methodTitle: {
    fontSize: 13,
    fontWeight: '800',
    color: '#332218',
  },
  methodGrid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 8,
  },
  methodTag: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    paddingHorizontal: 12,
    paddingVertical: 8,
    borderRadius: 10,
    backgroundColor: '#FFFFFF',
    borderWidth: 1.5,
    borderColor: '#E5DCD3',
  },
  methodTagActive: {
    backgroundColor: '#332218',
    borderColor: '#332218',
  },
  methodTagText: {
    fontSize: 12,
    fontWeight: '700',
    color: '#332218',
  },
  methodTagTextActive: {
    color: '#FFFFFF',
  },
  cashContextBox: {
    backgroundColor: '#FFFFFF',
    borderRadius: 12,
    padding: 12,
    borderWidth: 1,
    borderColor: '#EAE2D8',
    gap: 8,
  },
  cashBoxLabel: {
    fontSize: 12,
    fontWeight: '700',
    color: '#5C4A3C',
  },
  cashInput: {
    backgroundColor: '#FAF7F3',
    borderWidth: 1,
    borderColor: '#E0D6CB',
    borderRadius: 8,
    paddingHorizontal: 12,
    paddingVertical: 8,
    fontSize: 16,
    fontWeight: '800',
    color: '#332218',
  },
  quickCashRow: {
    flexDirection: 'row',
    gap: 8,
  },
  quickCashBtn: {
    flex: 1,
    backgroundColor: '#F5ECE3',
    paddingVertical: 6,
    alignItems: 'center',
    borderRadius: 6,
    borderWidth: 1,
    borderColor: '#E6D7C8',
  },
  quickCashBtnText: {
    fontSize: 11,
    fontWeight: '800',
    color: '#332218',
  },
  changeReturnRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingTop: 4,
    borderTopWidth: 1,
    borderTopColor: '#F2ECE4',
  },
  changeReturnLabel: {
    fontSize: 12,
    fontWeight: '700',
    color: '#5C4A3C',
  },
  changeReturnVal: {
    fontSize: 15,
    fontWeight: '900',
    color: '#059669',
  },
  upiContextBox: {
    backgroundColor: '#EFF6FF',
    borderRadius: 12,
    padding: 12,
    borderWidth: 1,
    borderColor: '#BFDBFE',
    gap: 8,
  },
  upiRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
  },
  upiTitle: {
    fontSize: 13,
    fontWeight: '800',
    color: '#1E40AF',
  },
  upiSub: {
    fontSize: 11,
    color: '#3B82F6',
    fontWeight: '600',
  },
  cardContextBox: {
    backgroundColor: '#FFFFFF',
    borderRadius: 12,
    padding: 12,
    borderWidth: 1,
    borderColor: '#EAE2D8',
  },
  refInput: {
    backgroundColor: '#FAF7F3',
    borderWidth: 1,
    borderColor: '#E0D6CB',
    borderRadius: 8,
    paddingHorizontal: 12,
    paddingVertical: 8,
    fontSize: 12,
    color: '#332218',
  },
  notesBox: {
    gap: 4,
  },
  notesLabel: {
    fontSize: 11,
    color: '#7A6B60',
    fontWeight: '600',
  },
  notesInput: {
    backgroundColor: '#FFFFFF',
    borderWidth: 1,
    borderColor: '#E5DCD3',
    borderRadius: 8,
    paddingHorizontal: 10,
    paddingVertical: 7,
    fontSize: 12,
    color: '#332218',
  },
  errorBanner: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    backgroundColor: '#FEE2E2',
    padding: 10,
    borderRadius: 8,
    borderWidth: 1,
    borderColor: '#FCA5A5',
  },
  errorBannerText: {
    flex: 1,
    fontSize: 11,
    fontWeight: '700',
    color: '#DC2626',
  },
  footer: {
    flexDirection: 'row',
    gap: 12,
    paddingHorizontal: 16,
    paddingTop: 12,
    borderTopWidth: 1,
    borderTopColor: '#EBE3DA',
    backgroundColor: '#FFFFFF',
  },
  printBtn: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 6,
    paddingVertical: 12,
    borderRadius: 12,
    borderWidth: 1.5,
    borderColor: '#E5DCD3',
    backgroundColor: '#FFFFFF',
  },
  printBtnText: {
    fontSize: 13,
    fontWeight: '800',
    color: '#332218',
  },
  confirmBtn: {
    flex: 2,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 6,
    paddingVertical: 12,
    borderRadius: 12,
    backgroundColor: '#332218',
  },
  confirmBtnText: {
    fontSize: 13,
    fontWeight: '800',
    color: '#FFFFFF',
  },
  qrZoomBackdrop: {
    flex: 1,
    backgroundColor: 'rgba(15, 23, 42, 0.85)',
    justifyContent: 'center',
    alignItems: 'center',
    padding: 20,
  },
  qrZoomCard: {
    width: '100%',
    maxWidth: 360,
    backgroundColor: '#FFFFFF',
    borderRadius: 20,
    padding: 20,
    alignItems: 'center',
    shadowColor: '#000000',
    shadowOffset: { width: 0, height: 10 },
    shadowOpacity: 0.25,
    shadowRadius: 20,
    elevation: 10,
  },
  qrZoomHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    width: '100%',
    marginBottom: 12,
  },
  qrZoomTitle: {
    fontSize: 16,
    fontWeight: '800',
    color: '#0F172A',
  },
  qrZoomSubtitle: {
    fontSize: 11,
    color: '#64748B',
    marginTop: 2,
  },
  qrZoomCloseBtn: {
    width: 32,
    height: 32,
    borderRadius: 16,
    backgroundColor: '#F1F5F9',
    alignItems: 'center',
    justifyContent: 'center',
  },
  qrZoomAmountBox: {
    width: '100%',
    backgroundColor: '#EFF6FF',
    borderWidth: 1,
    borderColor: '#BFDBFE',
    borderRadius: 12,
    paddingVertical: 10,
    paddingHorizontal: 16,
    alignItems: 'center',
    marginBottom: 16,
  },
  qrZoomAmountLabel: {
    fontSize: 11,
    fontWeight: '600',
    color: '#1E40AF',
    textTransform: 'uppercase',
    letterSpacing: 0.5,
  },
  qrZoomAmountVal: {
    fontSize: 26,
    fontWeight: '900',
    color: '#1D4ED8',
    marginTop: 2,
  },
  qrZoomImageWrapper: {
    padding: 12,
    backgroundColor: '#FFFFFF',
    borderRadius: 16,
    borderWidth: 2,
    borderColor: '#E2E8F0',
    shadowColor: '#000000',
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.08,
    shadowRadius: 8,
    elevation: 4,
    marginBottom: 16,
  },
  qrZoomImage: {
    width: 240,
    height: 240,
    borderRadius: 8,
    backgroundColor: '#FFFFFF',
  },
  qrZoomDetailsBox: {
    width: '100%',
    alignItems: 'center',
    marginBottom: 16,
  },
  qrZoomVpaText: {
    fontSize: 13,
    color: '#475569',
  },
  qrZoomPayeeText: {
    fontSize: 12,
    color: '#64748B',
    marginTop: 3,
  },
  qrZoomBankText: {
    fontSize: 11,
    color: '#94A3B8',
    marginTop: 2,
  },
  qrZoomDismissBtn: {
    width: '100%',
    backgroundColor: '#1E293B',
    paddingVertical: 12,
    borderRadius: 12,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
  },
  qrZoomDismissBtnText: {
    fontSize: 14,
    fontWeight: '700',
    color: '#FFFFFF',
  },
});
