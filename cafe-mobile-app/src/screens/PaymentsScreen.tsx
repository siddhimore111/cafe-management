import React, { useState, useEffect, useCallback, useMemo } from 'react';
import {
  View,
  Text,
  StyleSheet,
  FlatList,
  TouchableOpacity,
  RefreshControl,
  ActivityIndicator,
  Modal,
  TextInput,
  Alert,
  ScrollView,
} from 'react-native';
import { useAuth } from '../context/AuthContext';
import { billService, settingsService, tableService, orderService, paymentService } from '../services/cafeApi';
import { CafeBill, CafeSettingsConfig, CafeTable, CafeOrder } from '../types';
import { CafeHeader } from '../components/CafeHeader';
import { COLORS, FONT_SIZES, RADIUS, SHADOWS, SPACING } from '../theme/cafeTheme';
import { Feather } from '@expo/vector-icons';
import { useNavigation } from '@react-navigation/native';
import { GsapScreenWrapper, GsapAnimatedItem, GsapPressable, GsapPulse } from '../components/GsapScreenWrapper';
import { SettleBillModal } from '../components/SettleBillModal';
import { ThermalReceiptModal } from '../components/ThermalReceiptModal';

export const PaymentsScreen: React.FC = () => {
  const navigation = useNavigation<any>();
  const { businessId, token } = useAuth();
  const [bills, setBills] = useState<CafeBill[]>([]);
  const [settings, setSettings] = useState<CafeSettingsConfig | null>(null);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);

  // Filters
  const [filterStatus, setFilterStatus] = useState<'ALL' | 'PAID' | 'PENDING'>('ALL');
  const [searchQuery, setSearchQuery] = useState('');

  // Settlement & Receipt Modal State
  const [selectedBillToPay, setSelectedBillToPay] = useState<CafeBill | null>(null);
  const [receiptBill, setReceiptBill] = useState<CafeBill | null>(null);
  const [paymentInfo, setPaymentInfo] = useState<{
    method?: string;
    amount?: number;
    tendered?: number;
    change?: number;
    txnRef?: string;
  } | undefined>(undefined);

  const loadData = useCallback(async () => {
    try {
      const [billsData, settingsData, tablesData, ordersData] = await Promise.all([
        billService.getBills(businessId).catch(() => []),
        settingsService.getSettings(businessId).catch(() => null),
        tableService.getTables(businessId).catch(() => []),
        orderService.getOrders(businessId).catch(() => []),
      ]);

      if (settingsData) setSettings(settingsData);

      const existingBills: CafeBill[] = Array.isArray(billsData) ? [...billsData] : [];
      const billOrderIdSet = new Set(existingBills.map((b) => String(b.orderId)));
      const billOrderNumSet = new Set(
        existingBills.map((b) => b.orderNumber?.toUpperCase()).filter(Boolean)
      );

      // Find all active orders not yet completed/paid
      const activeOrders = (ordersData || []).filter((ord: CafeOrder) => {
        const st = ord.status?.toUpperCase();
        return st !== 'PAID' && st !== 'COMPLETED' && st !== 'CANCELLED';
      });

      // Find all occupied or billing tables
      const occupiedTables = (tablesData || []).filter(
        (t: CafeTable) => t.status === 'OCCUPIED' || t.status === 'BILLING'
      );

      const syntheticBills: CafeBill[] = [];

      // 1. Process occupied tables so their bills always appear in pending
      for (const t of occupiedTables) {
        // Find matching active order for this table
        const matchingOrder = activeOrders.find(
          (o) =>
            (t.currentOrderId && o.id === t.currentOrderId) ||
            (t.currentOrderNumber && o.orderNumber?.toUpperCase() === t.currentOrderNumber.toUpperCase()) ||
            (o.tableId && o.tableId === t.id) ||
            (o.tableNumber && o.tableNumber.toUpperCase() === t.tableNumber.toUpperCase())
        );

        if (matchingOrder) {
          const existing = existingBills.find(
            (b) =>
              String(b.orderId) === String(matchingOrder.id) ||
              b.orderNumber?.toUpperCase() === matchingOrder.orderNumber?.toUpperCase()
          );

          if (existing) {
            if (!existing.tableNumber) existing.tableNumber = t.tableNumber;
          } else {
            const subtotal = matchingOrder.subtotal || matchingOrder.totalAmount || 0;
            const gstAmount = matchingOrder.taxAmount || Number((subtotal * 0.05).toFixed(2));
            const grandTotal = matchingOrder.totalAmount || Number((subtotal + gstAmount).toFixed(2));

            syntheticBills.push({
              id: `pending_order_${matchingOrder.id}`,
              businessId,
              billNumber: `BILL-${matchingOrder.orderNumber || t.tableNumber}`,
              orderId: matchingOrder.id,
              orderNumber: matchingOrder.orderNumber || `ORD-${matchingOrder.id}`,
              tableId: t.id,
              tableNumber: t.tableNumber,
              orderType: matchingOrder.orderType || 'DINE_IN',
              customerName: matchingOrder.customerName,
              customerPhone: matchingOrder.customerPhone,
              subtotal,
              taxableAmount: subtotal,
              gstRate: 5,
              gstAmount,
              serviceChargeRate: 0,
              serviceChargeAmount: 0,
              discountAmount: matchingOrder.discountAmount || 0,
              roundOff: 0,
              grandTotal,
              status: 'PENDING',
              createdAt: matchingOrder.createdAt || new Date().toISOString(),
              items: matchingOrder.items || [],
            });
            billOrderIdSet.add(String(matchingOrder.id));
          }
        } else {
          // Table marked occupied without order record
          const existing = existingBills.find(
            (b) =>
              b.tableNumber?.toUpperCase() === t.tableNumber.toUpperCase() &&
              b.status !== 'PAID'
          );

          if (!existing) {
            syntheticBills.push({
              id: `pending_table_${t.id}`,
              businessId,
              billNumber: `BILL-TBL-${t.tableNumber}`,
              orderId: t.currentOrderId || t.id,
              orderNumber: t.currentOrderNumber || `TBL-${t.tableNumber}`,
              tableId: t.id,
              tableNumber: t.tableNumber,
              orderType: 'DINE_IN',
              subtotal: 0,
              taxableAmount: 0,
              gstRate: 5,
              gstAmount: 0,
              serviceChargeRate: 0,
              serviceChargeAmount: 0,
              discountAmount: 0,
              roundOff: 0,
              grandTotal: 0,
              status: 'PENDING',
              createdAt: new Date().toISOString(),
              items: [],
            });
          }
        }
      }

      // 2. Also check any other active takeaway/delivery orders without bills
      for (const ord of activeOrders) {
        if (!billOrderIdSet.has(String(ord.id)) && (!ord.orderNumber || !billOrderNumSet.has(ord.orderNumber.toUpperCase()))) {
          const subtotal = ord.subtotal || ord.totalAmount || 0;
          const gstAmount = ord.taxAmount || Number((subtotal * 0.05).toFixed(2));
          const grandTotal = ord.totalAmount || Number((subtotal + gstAmount).toFixed(2));

          syntheticBills.push({
            id: `pending_order_${ord.id}`,
            businessId,
            billNumber: `BILL-${ord.orderNumber || ord.id}`,
            orderId: ord.id,
            orderNumber: ord.orderNumber || `ORD-${ord.id}`,
            tableId: ord.tableId || null,
            tableNumber: ord.tableNumber || undefined,
            orderType: ord.orderType || 'TAKEAWAY',
            customerName: ord.customerName,
            customerPhone: ord.customerPhone,
            subtotal,
            taxableAmount: subtotal,
            gstRate: 5,
            gstAmount,
            serviceChargeRate: 0,
            serviceChargeAmount: 0,
            discountAmount: ord.discountAmount || 0,
            roundOff: 0,
            grandTotal,
            status: 'PENDING',
            createdAt: ord.createdAt || new Date().toISOString(),
            items: ord.items || [],
          });
        }
      }

      setBills([...syntheticBills, ...existingBills]);
    } catch (e) {
      console.warn('Failed to load bills', e);
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  }, [businessId]);

  useEffect(() => {
    loadData();
    const interval = setInterval(loadData, 10000);
    return () => clearInterval(interval);
  }, [loadData, token]);

  const onRefresh = () => {
    setRefreshing(true);
    loadData();
  };

  // KPI Calculations
  const metrics = useMemo(() => {
    const paidBills = bills.filter((b) => b.status === 'PAID');
    const totalCollected = paidBills.reduce((acc, b) => acc + (b.grandTotal || 0), 0);
    const cashTotal = paidBills
      .filter((b) => b.paymentMethod === 'CASH')
      .reduce((acc, b) => acc + (b.grandTotal || 0), 0);
    const upiTotal = paidBills
      .filter((b) => b.paymentMethod === 'UPI')
      .reduce((acc, b) => acc + (b.grandTotal || 0), 0);
    const pendingCount = bills.filter((b) => b.status !== 'PAID').length;

    return { totalCollected, cashTotal, upiTotal, pendingCount };
  }, [bills]);

  // Filtered Bills
  const filteredBills = useMemo(() => {
    return bills.filter((b) => {
      const isPaid = b.status === 'PAID';
      const matchStatus =
        filterStatus === 'ALL' ||
        (filterStatus === 'PAID' && isPaid) ||
        (filterStatus === 'PENDING' && !isPaid);

      const q = searchQuery.toLowerCase();
      const matchSearch =
        !q ||
        b.billNumber?.toLowerCase().includes(q) ||
        b.orderNumber?.toLowerCase().includes(q) ||
        (b.tableNumber && String(b.tableNumber).toLowerCase().includes(q));

      return matchStatus && matchSearch;
    });
  }, [bills, filterStatus, searchQuery]);

  // Handle Settle Click
  const handleOpenSettle = (bill: CafeBill) => {
    setSelectedBillToPay(bill);
  };

  const handleSettlementSuccess = (settledBill: CafeBill, payInfo: any) => {
    setSelectedBillToPay(null);
    setReceiptBill(null);
    setPaymentInfo(payInfo);
    loadData();
    Alert.alert('Payment Collected', `Bill ${settledBill.billNumber || settledBill.orderNumber || ''} settled successfully.`);
  };

  const handleViewReceipt = (bill: CafeBill) => {
    setReceiptBill(bill);
    setPaymentInfo({
      method: bill.paymentMethod || 'CASH',
      amount: bill.grandTotal,
    });
  };

  return (
    <View style={styles.container}>
      <CafeHeader
        title="Billing & Payments"
        subtitle={`Total Collected: ₹${Math.round(metrics.totalCollected).toLocaleString()} • ${metrics.pendingCount} Pending`}
        showPaymentBtn={false}
        rightAction={
          <TouchableOpacity onPress={onRefresh} style={styles.refreshBtn}>
            <Feather name="refresh-cw" size={18} color={COLORS.primary} />
          </TouchableOpacity>
        }
      />

      <GsapScreenWrapper duration={0.4} slideDistance={14}>
        {/* KPI Stats Bar */}
      <View style={styles.kpiBar}>
        <View style={styles.kpiCard}>
          <Text style={styles.kpiLabel}>Collected</Text>
          <Text style={styles.kpiValue}>₹{Math.round(metrics.totalCollected)}</Text>
        </View>
        <View style={styles.kpiCard}>
          <Text style={styles.kpiLabel}>Cash</Text>
          <Text style={[styles.kpiValue, { color: COLORS.success }]}>₹{Math.round(metrics.cashTotal)}</Text>
        </View>
        <View style={styles.kpiCard}>
          <Text style={styles.kpiLabel}>UPI</Text>
          <Text style={[styles.kpiValue, { color: COLORS.info }]}>₹{Math.round(metrics.upiTotal)}</Text>
        </View>
        <View style={styles.kpiCard}>
          <Text style={styles.kpiLabel}>Pending</Text>
          <Text style={[styles.kpiValue, { color: COLORS.error }]}>{metrics.pendingCount}</Text>
        </View>
      </View>

      {/* Search & Tabs Bar */}
      <View style={styles.searchBarWrap}>
        <View style={styles.searchBox}>
          <Feather name="search" size={16} color={COLORS.textPlaceholder} />
          <TextInput
            style={styles.searchInput}
            placeholder="Search Bill #, Order #, Table..."
            placeholderTextColor={COLORS.textPlaceholder}
            value={searchQuery}
            onChangeText={setSearchQuery}
          />
          {searchQuery ? (
            <TouchableOpacity onPress={() => setSearchQuery('')}>
              <Feather name="x" size={15} color={COLORS.textSecondary} />
            </TouchableOpacity>
          ) : null}
        </View>

        <View style={styles.tabRow}>
          {(['ALL', 'PENDING', 'PAID'] as const).map((tab) => (
            <TouchableOpacity
              key={tab}
              style={[styles.tabBtn, filterStatus === tab && styles.tabBtnActive]}
              onPress={() => setFilterStatus(tab)}
            >
              <Text style={[styles.tabBtnText, filterStatus === tab && styles.tabBtnTextActive]}>
                {tab}
              </Text>
            </TouchableOpacity>
          ))}
        </View>
      </View>

      {/* Bills List */}
      {loading && !refreshing ? (
        <View style={styles.centerContainer}>
          <ActivityIndicator size="large" color={COLORS.primary} />
          <Text style={styles.loadingText}>Loading bills...</Text>
        </View>
      ) : (
        <FlatList
          data={filteredBills}
          keyExtractor={(item) => String(item.id)}
          contentContainerStyle={styles.listContent}
          refreshControl={
            <RefreshControl refreshing={refreshing} onRefresh={onRefresh} tintColor={COLORS.primary} />
          }
          ListEmptyComponent={
            <View style={styles.emptyContainer}>
              <Feather name="file-text" size={44} color={COLORS.textPlaceholder} />
              <Text style={styles.emptyTitle}>No Bills Found</Text>
              <Text style={styles.emptySubtitle}>No matching billing records.</Text>
            </View>
          }
          renderItem={({ item, index }) => {
            const isPaid = item.status === 'PAID';

            return (
              <GsapAnimatedItem index={index}>
                <View style={[styles.billCard, SHADOWS.card]}>
                  <View style={styles.billCardHeader}>
                    <View>
                      <View style={{ flexDirection: 'row', alignItems: 'center', gap: 8 }}>
                        <Text style={styles.billNumber}>{item.billNumber || `Bill #${item.id}`}</Text>
                        <View
                          style={[
                            styles.statusBadge,
                            { backgroundColor: isPaid ? COLORS.successBg : COLORS.warningBg },
                          ]}
                        >
                          <Text
                            style={[
                              styles.statusBadgeText,
                              { color: isPaid ? COLORS.success : COLORS.warning },
                            ]}
                          >
                            {isPaid ? 'PAID' : 'PENDING'}
                          </Text>
                        </View>
                      </View>
                      <Text style={styles.billMeta}>
                        Order: {item.orderNumber} •{' '}
                        {item.tableNumber ? `Table ${item.tableNumber}` : item.orderType || 'Order'} •{' '}
                        {new Date(item.createdAt).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}
                      </Text>
                    </View>

                    <View style={{ alignItems: 'flex-end' }}>
                      <Text style={styles.billGrandTotal}>₹{Math.round(item.grandTotal)}</Text>
                      {item.gstAmount ? (
                        <Text style={styles.billTaxSub}>Incl. GST: ₹{Math.round(item.gstAmount)}</Text>
                      ) : null}
                    </View>
                  </View>

                  {/* Actions Row */}
                  <View style={styles.billActionRow}>
                    <GsapPressable
                      style={styles.btnSecondary}
                      onPress={() => handleViewReceipt(item)}
                    >
                      <Feather name="printer" size={15} color={COLORS.textSecondary} />
                      <Text style={styles.btnSecondaryText}>View Receipt</Text>
                    </GsapPressable>

                    {!isPaid ? (
                      <GsapPressable
                        style={styles.btnSettle}
                        onPress={() => handleOpenSettle(item)}
                      >
                        <Feather name="credit-card" size={15} color={COLORS.textOnPrimary} />
                        <Text style={styles.btnSettleText}>Collect Payment</Text>
                      </GsapPressable>
                    ) : (
                      <View style={styles.paidMethodBadge}>
                        <Feather
                          name={item.paymentMethod === 'UPI' ? 'smartphone' : item.paymentMethod === 'CASH' ? 'dollar-sign' : 'credit-card'}
                          size={13}
                          color={COLORS.success}
                        />
                        <Text style={styles.paidMethodText}>{item.paymentMethod || 'PAID'}</Text>
                      </View>
                    )}
                  </View>
                </View>
              </GsapAnimatedItem>
            );
          }}
        />
      )}
      </GsapScreenWrapper>

      {/* Settle Bill Modal */}
      {selectedBillToPay ? (
        <SettleBillModal
          visible={!!selectedBillToPay}
          bill={selectedBillToPay}
          settings={settings}
          businessId={businessId}
          onClose={() => setSelectedBillToPay(null)}
          onSuccess={handleSettlementSuccess}
        />
      ) : null}

      {/* Official Thermal Receipt & Tax Invoice Modal */}
      {receiptBill ? (
        <ThermalReceiptModal
          visible={!!receiptBill}
          bill={receiptBill}
          settings={settings}
          paymentInfo={paymentInfo}
          onClose={() => setReceiptBill(null)}
        />
      ) : null}
    </View>
  );
};

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: COLORS.canvas,
  },
  centerContainer: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    padding: SPACING.xl,
  },
  loadingText: {
    marginTop: SPACING.sm,
    fontSize: FONT_SIZES.sm,
    color: COLORS.textSecondary,
  },
  refreshBtn: {
    padding: SPACING.sm,
    backgroundColor: COLORS.subtle,
    borderRadius: RADIUS.pill,
  },
  kpiBar: {
    flexDirection: 'row',
    backgroundColor: COLORS.surface,
    paddingHorizontal: SPACING.md,
    paddingVertical: SPACING.sm,
    gap: SPACING.xs,
    borderBottomWidth: 1,
    borderBottomColor: COLORS.borderSubtle,
  },
  kpiCard: {
    flex: 1,
    backgroundColor: COLORS.subtle,
    paddingVertical: 8,
    paddingHorizontal: 6,
    borderRadius: RADIUS.md,
    alignItems: 'center',
  },
  kpiLabel: {
    fontSize: 10,
    fontWeight: '700',
    color: COLORS.textSecondary,
  },
  kpiValue: {
    fontSize: 13,
    fontWeight: '800',
    color: COLORS.textPrimary,
    marginTop: 2,
  },
  searchBarWrap: {
    backgroundColor: COLORS.surface,
    padding: SPACING.md,
    borderBottomWidth: 1,
    borderBottomColor: COLORS.borderSubtle,
    gap: SPACING.sm,
  },
  searchBox: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: COLORS.canvas,
    borderRadius: RADIUS.md,
    paddingHorizontal: SPACING.md,
    height: 40,
    borderWidth: 1,
    borderColor: COLORS.border,
  },
  searchInput: {
    flex: 1,
    marginLeft: 8,
    fontSize: FONT_SIZES.sm,
    color: COLORS.textPrimary,
  },
  tabRow: {
    flexDirection: 'row',
    gap: SPACING.xs,
  },
  tabBtn: {
    flex: 1,
    paddingVertical: 6,
    alignItems: 'center',
    borderRadius: RADIUS.md,
    backgroundColor: COLORS.subtle,
  },
  tabBtnActive: {
    backgroundColor: COLORS.primary,
  },
  tabBtnText: {
    fontSize: 11,
    fontWeight: '700',
    color: COLORS.textSecondary,
  },
  tabBtnTextActive: {
    color: COLORS.textOnPrimary,
  },
  listContent: {
    padding: SPACING.md,
    paddingBottom: 110,
  },
  billCard: {
    backgroundColor: COLORS.surface,
    borderRadius: RADIUS.lg,
    padding: SPACING.md,
    marginBottom: SPACING.md,
    borderWidth: 1,
    borderColor: COLORS.border,
  },
  billCardHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'flex-start',
    borderBottomWidth: 1,
    borderBottomColor: COLORS.borderSubtle,
    paddingBottom: SPACING.sm,
  },
  billNumber: {
    fontSize: FONT_SIZES.sm,
    fontWeight: '800',
    color: COLORS.textPrimary,
  },
  statusBadge: {
    paddingHorizontal: 7,
    paddingVertical: 2,
    borderRadius: RADIUS.pill,
  },
  statusBadgeText: {
    fontSize: 10,
    fontWeight: '800',
  },
  billMeta: {
    fontSize: 11,
    color: COLORS.textSecondary,
    marginTop: 3,
  },
  billGrandTotal: {
    fontSize: FONT_SIZES.md,
    fontWeight: '900',
    color: COLORS.textPrimary,
  },
  billTaxSub: {
    fontSize: 10,
    color: COLORS.textSecondary,
  },
  billActionRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingTop: SPACING.sm,
  },
  btnSecondary: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    backgroundColor: COLORS.subtle,
    paddingHorizontal: 12,
    paddingVertical: 7,
    borderRadius: RADIUS.md,
  },
  btnSecondaryText: {
    fontSize: 12,
    fontWeight: '700',
    color: COLORS.textSecondary,
  },
  btnSettle: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    backgroundColor: COLORS.primary,
    paddingHorizontal: 14,
    paddingVertical: 7,
    borderRadius: RADIUS.md,
  },
  btnSettleText: {
    fontSize: 12,
    fontWeight: '800',
    color: COLORS.textOnPrimary,
  },
  paidMethodBadge: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 5,
    backgroundColor: COLORS.successBg,
    paddingHorizontal: 10,
    paddingVertical: 5,
    borderRadius: RADIUS.pill,
  },
  paidMethodText: {
    fontSize: 11,
    fontWeight: '800',
    color: COLORS.success,
  },
  emptyContainer: {
    alignItems: 'center',
    justifyContent: 'center',
    paddingVertical: 70,
  },
  emptyTitle: {
    fontSize: FONT_SIZES.md,
    fontWeight: '800',
    color: COLORS.textPrimary,
    marginTop: SPACING.sm,
  },
  emptySubtitle: {
    fontSize: FONT_SIZES.xs,
    color: COLORS.textPlaceholder,
    marginTop: 2,
  },
  /* Settle Modal */
  modalOverlay: {
    flex: 1,
    backgroundColor: 'rgba(0,0,0,0.5)',
    justifyContent: 'center',
    alignItems: 'center',
    padding: SPACING.lg,
  },
  settleModal: {
    width: '100%',
    maxWidth: 390,
    backgroundColor: COLORS.surface,
    borderRadius: RADIUS.xl,
    padding: SPACING.lg,
    ...SHADOWS.card,
  },
  settleHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: SPACING.md,
  },
  settleTitle: {
    fontSize: FONT_SIZES.md,
    fontWeight: '800',
    color: COLORS.textPrimary,
  },
  settleSub: {
    fontSize: 11,
    color: COLORS.textSecondary,
    marginTop: 2,
  },
  closeBtn: {
    padding: 6,
    backgroundColor: COLORS.subtle,
    borderRadius: RADIUS.pill,
  },
  settleAmountBox: {
    alignItems: 'center',
    backgroundColor: COLORS.subtle,
    padding: SPACING.md,
    borderRadius: RADIUS.lg,
    marginBottom: SPACING.md,
  },
  settleAmountLabel: {
    fontSize: 11,
    fontWeight: '700',
    color: COLORS.textSecondary,
  },
  settleAmountVal: {
    fontSize: 26,
    fontWeight: '900',
    color: COLORS.primary,
    marginTop: 2,
  },
  methodTitle: {
    fontSize: 12,
    fontWeight: '800',
    color: COLORS.textPrimary,
    marginBottom: SPACING.xs,
  },
  methodRow: {
    flexDirection: 'row',
    gap: 6,
    marginBottom: SPACING.md,
  },
  methodBtn: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 4,
    paddingVertical: 8,
    borderRadius: RADIUS.md,
    backgroundColor: COLORS.subtle,
  },
  methodBtnActive: {
    backgroundColor: COLORS.primary,
  },
  methodText: {
    fontSize: 11,
    fontWeight: '800',
    color: COLORS.textSecondary,
  },
  methodTextActive: {
    color: COLORS.textOnPrimary,
  },
  cashBox: {
    marginBottom: SPACING.md,
  },
  inputLabel: {
    fontSize: 11,
    fontWeight: '700',
    color: COLORS.textSecondary,
    marginBottom: 4,
  },
  cashInput: {
    borderWidth: 1,
    borderColor: COLORS.border,
    borderRadius: RADIUS.md,
    paddingHorizontal: SPACING.md,
    paddingVertical: 8,
    fontSize: FONT_SIZES.md,
    fontWeight: '800',
    color: COLORS.textPrimary,
    backgroundColor: COLORS.canvas,
  },
  quickTenderRow: {
    flexDirection: 'row',
    gap: 8,
    marginTop: 6,
  },
  quickTenderBtn: {
    flex: 1,
    backgroundColor: COLORS.subtle,
    paddingVertical: 5,
    alignItems: 'center',
    borderRadius: RADIUS.sm,
    borderWidth: 1,
    borderColor: COLORS.borderSubtle,
  },
  quickTenderText: {
    fontSize: 11,
    fontWeight: '700',
    color: COLORS.secondary,
  },
  changeReturnRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginTop: SPACING.sm,
    paddingTop: SPACING.sm,
    borderTopWidth: 1,
    borderTopColor: COLORS.borderSubtle,
  },
  changeLabel: {
    fontSize: 12,
    fontWeight: '700',
    color: COLORS.textPrimary,
  },
  changeVal: {
    fontSize: 16,
    fontWeight: '900',
    color: COLORS.success,
  },
  upiBox: {
    backgroundColor: COLORS.subtle,
    padding: SPACING.md,
    borderRadius: RADIUS.md,
    marginBottom: SPACING.md,
    alignItems: 'center',
  },
  upiText: {
    fontSize: 11,
    color: COLORS.textSecondary,
    textAlign: 'center',
  },
  upiVpa: {
    fontSize: 12,
    fontWeight: '800',
    color: COLORS.info,
    marginTop: 4,
  },
  btnConfirmSettle: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 8,
    backgroundColor: COLORS.primary,
    paddingVertical: 12,
    borderRadius: RADIUS.md,
    marginTop: SPACING.xs,
  },
  btnConfirmSettleText: {
    fontSize: FONT_SIZES.sm,
    fontWeight: '800',
    color: COLORS.textOnPrimary,
  },
  /* Receipt Slip Styling */
  receiptPaper: {
    width: '100%',
    maxWidth: 360,
    backgroundColor: '#FFFDF9',
    borderRadius: RADIUS.lg,
    padding: SPACING.lg,
    borderWidth: 1,
    borderColor: '#E6D7C8',
    ...SHADOWS.card,
  },
  receiptCafeTitle: {
    fontSize: FONT_SIZES.md,
    fontWeight: '900',
    color: COLORS.primary,
    marginTop: 4,
  },
  receiptSub: {
    fontSize: 10,
    fontWeight: '700',
    color: COLORS.textSecondary,
  },
  dashedDivider: {
    width: '100%',
    borderStyle: 'dashed',
    borderBottomWidth: 1,
    borderBottomColor: '#B09A87',
    marginVertical: 8,
  },
  receiptRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    marginBottom: 4,
  },
  receiptLabel: {
    fontSize: 12,
    color: COLORS.textSecondary,
  },
  receiptVal: {
    fontSize: 12,
    fontWeight: '700',
    color: COLORS.textPrimary,
  },
  receiptModalActions: {
    flexDirection: 'row',
    gap: SPACING.md,
    marginTop: SPACING.md,
  },
  btnPrimary: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 6,
    backgroundColor: COLORS.primary,
    paddingVertical: 8,
    borderRadius: RADIUS.md,
  },
  btnPrimaryText: {
    fontSize: 12,
    fontWeight: '800',
    color: COLORS.textOnPrimary,
  },
});
