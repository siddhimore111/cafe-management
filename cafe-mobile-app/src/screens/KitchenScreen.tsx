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
  Alert,
} from 'react-native';
import { useAuth } from '../context/AuthContext';
import { kotService, settingsService, addSettingsChangeListener, clearCafeApiCache } from '../services/cafeApi';
import { CafeKOT, CafeSettingsConfig } from '../types';
import { CafeHeader } from '../components/CafeHeader';
import { CafeRefreshButton } from '../components/CafeRefreshButton';
import { toast } from '../services/cafeToastService';
import { COLORS, FONT_SIZES, RADIUS, SHADOWS, SPACING } from '../theme/cafeTheme';
import { Feather } from '@expo/vector-icons';

import { useNavigation, useFocusEffect } from '@react-navigation/native';
import { GsapScreenWrapper, GsapAnimatedItem, GsapPressable, GsapPulse } from '../components/GsapScreenWrapper';
import { thermalPrinterManager } from '../services/thermalPrinterManager';
import { KitchenSkeleton } from '../components/CafeSkeleton';

export const KitchenScreen: React.FC = () => {
  const navigation = useNavigation<any>();
  const { businessId, token, user, selectedBranchId } = useAuth();
  const effectiveBranchId = useMemo(() => {
    if (user?.branchId != null) return Number(user.branchId);
    if (selectedBranchId != null) return Number(selectedBranchId);
    return 1;
  }, [user?.branchId, selectedBranchId]);
  const [kots, setKots] = useState<CafeKOT[]>([]);
  const [settings, setSettings] = useState<CafeSettingsConfig | null>(null);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);

  // Printing modal state
  const [printingKot, setPrintingKot] = useState<CafeKOT | null>(null);
  const [isSendingPrint, setIsSendingPrint] = useState(false);
  const [printerSummary, setPrinterSummary] = useState(thermalPrinterManager.getActivePrinterSummary());

  useFocusEffect(
    useCallback(() => {
      setPrinterSummary(thermalPrinterManager.getActivePrinterSummary());
    }, [])
  );

  const loadData = useCallback(async () => {
    try {
      const [kotData, settingsData] = await Promise.all([
        kotService.getKOTs(businessId, undefined, undefined, effectiveBranchId),
        settingsService.getSettings(businessId).catch(() => null),
      ]);
      // Exclude cancelled tickets
      setKots(kotData.filter((k) => k.status !== 'CANCELLED'));
      if (settingsData) setSettings(settingsData);
    } catch (e) {
      console.warn('Error loading KOTs', e);
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  }, [businessId]);

  useEffect(() => {
    loadData();
  }, [loadData, token]);

  useFocusEffect(
    useCallback(() => {
      loadData();
    }, [loadData])
  );

  useEffect(() => {
    const unsub = addSettingsChangeListener((newCfg) => {
      setSettings(newCfg);
    });
    return unsub;
  }, []);

  const onRefresh = async () => {
    setRefreshing(true);
    toast.info('Refreshing kitchen orders...');
    try {
      clearCafeApiCache(businessId);
      await loadData();
      toast.success('Kitchen orders refreshed');
    } catch (err: any) {
      toast.error(err?.message || 'Failed to refresh kitchen orders');
    } finally {
      setRefreshing(false);
    }
  };

  const handlePrintReceipt = (kot: CafeKOT) => {
    setPrintingKot(kot);
  };

  const handleConfirmPrint = async () => {
    if (!printingKot) return;

    setIsSendingPrint(true);
    try {
      const res = await thermalPrinterManager.printKot(printingKot, settings);
      const ticketNum = printingKot.kotNumber || printingKot.orderNumber || `KOT #${printingKot.id}`;

      if (res?.success) {
        Alert.alert(
          'KOT Printed ðŸ–¨ï¸',
          `Ticket ${ticketNum} dispatched to ${res.printerName}!`,
          [{ text: 'OK', onPress: () => setPrintingKot(null) }]
        );
      }
    } catch (err: any) {
      console.warn('Thermal KOT print error:', err);
      Alert.alert(
        'Print Error',
        err?.message || 'Failed to print KOT. Please check printer configuration in Settings.'
      );
    } finally {
      setIsSendingPrint(false);
    }
  };

  return (
    <View style={styles.container}>
      <CafeHeader
        title="Kitchen Orders (KOT)"
        rightAction={
          <CafeRefreshButton
            refreshing={refreshing}
            onRefresh={onRefresh}
            accessibilityLabel="Refresh Kitchen Orders"
          />
        }
      />

      <GsapScreenWrapper duration={0.4} slideDistance={14}>
        {loading && !refreshing ? (
          <KitchenSkeleton />
        ) : (
        <FlatList
          data={kots}
          keyExtractor={(item) => String(item.id)}
          contentContainerStyle={styles.listContent}
          refreshControl={
            <RefreshControl refreshing={refreshing} onRefresh={onRefresh} tintColor={COLORS.primary} />
          }
          ListEmptyComponent={
            <View style={styles.emptyWrap}>
              <View style={styles.emptyIconWrap}>
                <Feather name="check-circle" size={42} color={COLORS.success} />
              </View>
              <Text style={styles.emptyTitle}>Kitchen is Clear</Text>
              <Text style={styles.emptySubtitle}>No pending food or beverage orders.</Text>
            </View>
          }
          renderItem={({ item, index }) => {
            const itemCount = item.items?.reduce((sum, it) => sum + (it.quantity || 1), 0) || 0;

            return (
              <GsapAnimatedItem index={index}>
                <View style={[styles.kotCard, SHADOWS.card]}>
                  {/* Card Header */}
                  <View style={styles.cardHeader}>
                    <View style={{ flex: 1 }}>
                      <View style={styles.cardTitleRow}>
                        <Text style={styles.kotNumber}>
                          {item.orderNumber || `KOT #${item.id}`}
                        </Text>
                        {item.tableNumber ? (
                          <View style={styles.tableBadge}>
                            <Text style={styles.tableBadgeText}>Table {item.tableNumber}</Text>
                          </View>
                        ) : (
                          <View style={[styles.tableBadge, { backgroundColor: COLORS.infoBg }]}>
                            <Text style={[styles.tableBadgeText, { color: COLORS.info }]}>
                              {item.orderType || 'ORDER'}
                            </Text>
                          </View>
                        )}
                      </View>
                      <Text style={styles.kotMeta}>
                        Station: {item.station || 'KITCHEN'} •{' '}
                        {new Date(item.createdAt).toLocaleTimeString([], {
                          hour: '2-digit',
                          minute: '2-digit',
                        })}
                      </Text>
                    </View>

                    <View style={styles.itemCountBadge}>
                      <Text style={styles.itemCountText}>{itemCount} items</Text>
                    </View>
                  </View>

                  {/* Items List */}
                  <View style={styles.itemsList}>
                    {item.items?.map((it, idx) => (
                      <View key={idx} style={styles.itemRow}>
                        <View style={styles.itemQtyBox}>
                          <Text style={styles.itemQtyText}>{it.quantity}x</Text>
                        </View>
                        <View style={{ flex: 1 }}>
                          <Text style={styles.itemName}>{it.itemName}</Text>
                          {it.specialInstructions ? (
                            <Text style={styles.itemNote}>Note: {it.specialInstructions}</Text>
                          ) : null}
                        </View>
                      </View>
                    ))}
                  </View>

                  {/* Print KOT Action */}
                  <View style={styles.cardActions}>
                    <GsapPressable
                      style={styles.btnPrintReceipt}
                      onPress={() => handlePrintReceipt(item)}
                    >
                      <Feather name="printer" size={17} color={COLORS.textOnPrimary} />
                      <Text style={styles.btnPrintReceiptText}>Print KOT</Text>
                    </GsapPressable>
                  </View>
                </View>
              </GsapAnimatedItem>
            );
          }}
        />
      )}
      </GsapScreenWrapper>

      {/* Thermal Receipt Preview Modal */}
      <Modal
        visible={!!printingKot}
        transparent
        animationType="fade"
        onRequestClose={() => setPrintingKot(null)}
      >
        <View style={styles.modalOverlay}>
          <View style={styles.receiptPaper}>
            <View style={styles.receiptHeader}>
              <Feather name="printer" size={28} color={COLORS.primary} style={{ alignSelf: 'center' }} />
              <Text style={styles.receiptCafeTitle}>{settings?.restaurantName || 'CAFE MANAGEMENT'}</Text>
              <Text style={styles.receiptSub}>KITCHEN ORDER TICKET</Text>
              <View style={styles.dashedDivider} />
            </View>

            {printingKot && (
              <View style={styles.receiptBody}>
                <View style={styles.receiptMetaRow}>
                  <Text style={styles.receiptMetaLabel}>Ticket / Order:</Text>
                  <Text style={styles.receiptMetaValue}>
                    {printingKot.orderNumber || `KOT #${printingKot.id}`}
                  </Text>
                </View>
                <View style={styles.receiptMetaRow}>
                  <Text style={styles.receiptMetaLabel}>Table / Type:</Text>
                  <Text style={styles.receiptMetaValue}>
                    {printingKot.tableNumber ? `Table ${printingKot.tableNumber}` : printingKot.orderType}
                  </Text>
                </View>
                <View style={styles.receiptMetaRow}>
                  <Text style={styles.receiptMetaLabel}>Time:</Text>
                  <Text style={styles.receiptMetaValue}>
                    {new Date(printingKot.createdAt).toLocaleString()}
                  </Text>
                </View>
                <View style={styles.receiptMetaRow}>
                  <Text style={styles.receiptMetaLabel}>Station:</Text>
                  <Text style={styles.receiptMetaValue}>{printingKot.station || 'KITCHEN'}</Text>
                </View>

                <View style={styles.dashedDivider} />

                {/* Table Header */}
                <View style={styles.receiptTableHeader}>
                  <Text style={[styles.receiptTableHCol, { flex: 1 }]}>ITEM</Text>
                  <Text style={[styles.receiptTableHCol, { width: 45, textAlign: 'right' }]}>QTY</Text>
                </View>
                <View style={styles.solidDivider} />

                {/* Items */}
                {printingKot.items?.map((it, idx) => (
                  <View key={idx} style={styles.receiptItemRow}>
                    <View style={{ flex: 1, paddingRight: 6 }}>
                      <Text style={styles.receiptItemName}>{it.itemName}</Text>
                      {it.specialInstructions ? (
                        <Text style={styles.receiptItemNote}>* {it.specialInstructions}</Text>
                      ) : null}
                    </View>
                    <Text style={styles.receiptItemQty}>{it.quantity}</Text>
                  </View>
                ))}

                <View style={styles.dashedDivider} />
                <Text style={styles.receiptFooterText}>--- END OF TICKET ---</Text>
              </View>
            )}

            {/* Modal Actions */}
            <View style={{ gap: 8, marginTop: SPACING.md }}>
              <View style={styles.receiptActions}>
                <TouchableOpacity
                  style={styles.btnCancelReceipt}
                  onPress={() => setPrintingKot(null)}
                >
                  <Text style={styles.btnCancelReceiptText}>Close</Text>
                </TouchableOpacity>
                <TouchableOpacity
                  style={styles.btnConfirmPrint}
                  onPress={handleConfirmPrint}
                  disabled={isSendingPrint}
                >
                  {isSendingPrint ? (
                    <ActivityIndicator size="small" color="#FFFFFF" />
                  ) : (
                    <View style={styles.btnConfirmPrintInner}>
                      <Feather name="printer" size={16} color={COLORS.textOnPrimary} />
                      <Text style={styles.btnConfirmPrintText}>
                        Print KOT ({printerSummary.type === 'BLUETOOTH' ? 'BT' : printerSummary.type === 'WIFI' ? 'Wi-Fi' : 'USB'})
                      </Text>
                    </View>
                  )}
                </TouchableOpacity>
              </View>

              <View style={{ alignItems: 'center', marginTop: 4 }}>
                <Text style={{ fontSize: 11, color: '#8A7B70' }}>
                  Printer: <Text style={{ fontWeight: '700', color: COLORS.textPrimary }}>{printerSummary.name}</Text> ({printerSummary.detail})
                </Text>
              </View>
            </View>
          </View>
        </View>
      </Modal>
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
    fontSize: FONT_SIZES.sm,
    color: COLORS.textSecondary,
    marginTop: SPACING.sm,
  },
  refreshBtn: {
    padding: SPACING.sm,
    backgroundColor: COLORS.subtle,
    borderRadius: RADIUS.pill,
  },
  btHeaderBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 5,
    paddingVertical: 7,
    paddingHorizontal: 10,
    borderRadius: RADIUS.pill,
    backgroundColor: COLORS.subtle,
    borderWidth: 1,
    borderColor: COLORS.border,
  },
  btHeaderText: {
    fontSize: 12,
    fontWeight: '800',
    color: COLORS.primary,
  },
  listContent: {
    padding: SPACING.md,
    paddingBottom: 100,
  },
  kotCard: {
    backgroundColor: COLORS.surface,
    borderRadius: RADIUS.lg,
    padding: SPACING.lg,
    borderWidth: 1,
    borderColor: COLORS.border,
    marginBottom: SPACING.md,
  },
  cardHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'flex-start',
    borderBottomWidth: 1,
    borderBottomColor: COLORS.borderSubtle,
    paddingBottom: SPACING.sm,
  },
  cardTitleRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
  },
  kotNumber: {
    fontSize: FONT_SIZES.md,
    fontWeight: '800',
    color: COLORS.textPrimary,
  },
  tableBadge: {
    backgroundColor: COLORS.subtle,
    paddingHorizontal: 8,
    paddingVertical: 3,
    borderRadius: RADIUS.pill,
  },
  tableBadgeText: {
    fontSize: 11,
    fontWeight: '800',
    color: COLORS.secondary,
  },
  kotMeta: {
    fontSize: FONT_SIZES.xs,
    color: COLORS.textSecondary,
    marginTop: 4,
  },
  itemCountBadge: {
    backgroundColor: COLORS.subtle,
    paddingHorizontal: 8,
    paddingVertical: 3,
    borderRadius: RADIUS.pill,
    borderWidth: 1,
    borderColor: COLORS.borderSubtle,
  },
  itemCountText: {
    fontSize: 11,
    fontWeight: '700',
    color: COLORS.textSecondary,
  },
  itemsList: {
    marginVertical: SPACING.md,
    gap: 10,
  },
  itemRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: SPACING.sm,
  },
  itemQtyBox: {
    width: 28,
    height: 28,
    borderRadius: RADIUS.sm,
    backgroundColor: COLORS.subtle,
    alignItems: 'center',
    justifyContent: 'center',
  },
  itemQtyText: {
    fontSize: 12,
    fontWeight: '800',
    color: COLORS.primary,
  },
  itemName: {
    fontSize: FONT_SIZES.sm,
    fontWeight: '700',
    color: COLORS.textPrimary,
  },
  itemNote: {
    fontSize: FONT_SIZES.xs,
    color: COLORS.error,
    marginTop: 1,
  },
  cardActions: {
    borderTopWidth: 1,
    borderTopColor: COLORS.borderSubtle,
    paddingTop: SPACING.sm,
  },
  btnPrintReceipt: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: COLORS.primary,
    paddingVertical: 12,
    borderRadius: RADIUS.md,
    gap: 8,
    ...SHADOWS.card,
  },
  btnPrintReceiptText: {
    color: COLORS.textOnPrimary,
    fontWeight: '800',
    fontSize: FONT_SIZES.sm,
    letterSpacing: 0.3,
  },
  emptyWrap: {
    alignItems: 'center',
    justifyContent: 'center',
    paddingVertical: 80,
  },
  emptyIconWrap: {
    width: 72,
    height: 72,
    borderRadius: 36,
    backgroundColor: COLORS.successBg,
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: SPACING.md,
  },
  emptyTitle: {
    fontSize: FONT_SIZES.lg,
    fontWeight: '800',
    color: COLORS.textPrimary,
  },
  emptySubtitle: {
    fontSize: FONT_SIZES.xs,
    color: COLORS.textPlaceholder,
    marginTop: 4,
    textAlign: 'center',
  },
  /* Modal Receipt Styling */
  modalOverlay: {
    flex: 1,
    backgroundColor: 'rgba(0,0,0,0.6)',
    justifyContent: 'center',
    alignItems: 'center',
    padding: SPACING.lg,
  },
  receiptPaper: {
    width: '100%',
    maxWidth: 380,
    backgroundColor: '#FFFDF9',
    borderRadius: RADIUS.lg,
    padding: SPACING.lg,
    borderWidth: 1,
    borderColor: '#E6D7C8',
    ...SHADOWS.card,
  },
  receiptHeader: {
    alignItems: 'center',
    marginBottom: SPACING.sm,
  },
  receiptCafeTitle: {
    fontSize: FONT_SIZES.md,
    fontWeight: '900',
    color: COLORS.primary,
    marginTop: 6,
    letterSpacing: 0.5,
  },
  receiptSub: {
    fontSize: 11,
    fontWeight: '700',
    color: COLORS.textSecondary,
    marginTop: 2,
  },
  dashedDivider: {
    width: '100%',
    borderStyle: 'dashed',
    borderBottomWidth: 1,
    borderBottomColor: '#B09A87',
    marginVertical: 10,
  },
  solidDivider: {
    width: '100%',
    borderBottomWidth: 1,
    borderBottomColor: '#D4C2B0',
    marginBottom: 8,
  },
  receiptBody: {
    marginVertical: 4,
  },
  receiptMetaRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    marginBottom: 3,
  },
  receiptMetaLabel: {
    fontSize: 12,
    color: COLORS.textSecondary,
    fontWeight: '500',
  },
  receiptMetaValue: {
    fontSize: 12,
    color: COLORS.textPrimary,
    fontWeight: '700',
  },
  receiptTableHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    paddingBottom: 4,
  },
  receiptTableHCol: {
    fontSize: 11,
    fontWeight: '800',
    color: COLORS.textSecondary,
  },
  receiptItemRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'flex-start',
    marginBottom: 6,
  },
  receiptItemName: {
    fontSize: 13,
    fontWeight: '700',
    color: COLORS.textPrimary,
  },
  receiptItemNote: {
    fontSize: 10,
    color: COLORS.error,
    marginTop: 1,
  },
  receiptItemQty: {
    fontSize: 13,
    fontWeight: '800',
    color: COLORS.primary,
    width: 45,
    textAlign: 'right',
  },
  receiptFooterText: {
    fontSize: 10,
    fontWeight: '700',
    color: COLORS.textPlaceholder,
    textAlign: 'center',
    marginTop: 4,
  },
  receiptActions: {
    flexDirection: 'row',
    gap: SPACING.md,
    marginTop: SPACING.lg,
  },
  btnCancelReceipt: {
    flex: 1,
    paddingVertical: 10,
    borderRadius: RADIUS.md,
    backgroundColor: COLORS.subtle,
    alignItems: 'center',
  },
  btnCancelReceiptText: {
    fontSize: FONT_SIZES.sm,
    fontWeight: '700',
    color: COLORS.textSecondary,
  },
  btnConfirmPrint: {
    flex: 2,
    flexDirection: 'row',
    paddingVertical: 10,
    borderRadius: RADIUS.md,
    backgroundColor: COLORS.primary,
    alignItems: 'center',
    justifyContent: 'center',
  },
  btnConfirmPrintInner: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 6,
  },
  btnConfirmPrintText: {
    fontSize: FONT_SIZES.sm,
    fontWeight: '700',
    color: COLORS.textOnPrimary,
  },
});
