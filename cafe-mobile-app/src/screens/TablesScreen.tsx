import { useAppTranslation } from '../i18n';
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
  Platform,
} from 'react-native';
import { useAuth } from '../context/AuthContext';
import { tableService, orderService } from '../services/cafeApi';
import { CafeTable, TableStatus } from '../types';
import { CafeHeader } from '../components/CafeHeader';
import { toast } from '../services/cafeToastService';
import { isNonEmpty, isValidPhone } from '../utils/validation';
import { TablesSkeleton } from '../components/CafeSkeleton';
import { COLORS, FONT_SIZES, RADIUS, SHADOWS, SPACING, TABLE_STATUS_COLOR } from '../theme/cafeTheme';
import { Feather } from '@expo/vector-icons';

import { useDynamicTranslate } from '../services/dynamicTranslateService';
import { useNavigation, useFocusEffect } from '@react-navigation/native';
import { GsapScreenWrapper, GsapAnimatedItem, GsapPressable, GsapPulse, GsapModalContent } from '../components/GsapScreenWrapper';

export const TablesScreen: React.FC = () => {
  const { businessId, token } = useAuth();
  const navigation = useNavigation<any>();
  const { t } = useAppTranslation();
  const { dt } = useDynamicTranslate();

  const [tables, setTables] = useState<CafeTable[]>([]);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [selectedSection, setSelectedSection] = useState<string>('ALL');

  // Table Quick Action Sheet State
  const [actionSheetVisible, setActionSheetVisible] = useState(false);
  const [activeActionTable, setActiveActionTable] = useState<CafeTable | null>(null);

  // Reservation Modal State
  const [reserveModalVisible, setReserveModalVisible] = useState(false);
  const [targetTable, setTargetTable] = useState<CafeTable | null>(null);
  const [guestName, setGuestName] = useState('');
  const [guestPhone, setGuestPhone] = useState('');
  const [guestCount, setGuestCount] = useState('2');
  const [reserveTime, setReserveTime] = useState('19:30');

  // Transfer / Merge Modal State
  const [transferModalVisible, setTransferModalVisible] = useState(false);
  const [transferTargetId, setTransferTargetId] = useState<number | null>(null);

  const loadTables = useCallback(async () => {
    try {
      const data = await tableService.getTables(businessId);
      setTables(data);
    } catch (e) {
      console.warn('Load tables failed', e);
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  }, [businessId]);

  useEffect(() => {
    loadTables();
  }, [loadTables, token]);

  useFocusEffect(
    useCallback(() => {
      loadTables();
    }, [loadTables])
  );

  const onRefresh = () => {
    setRefreshing(true);
    loadTables();
  };

  const sections = useMemo(() => {
    const s = new Set<string>();
    tables.forEach((t) => {
      if (t.section) s.add(t.section);
    });
    return ['ALL', ...Array.from(s)];
  }, [tables]);

  const filteredTables = useMemo(() => {
    return tables.filter((t) => {
      return selectedSection === 'ALL' || t.section === selectedSection;
    });
  }, [tables, selectedSection]);

  const counts = useMemo(() => {
    const available = tables.filter((t) => t.status === 'AVAILABLE').length;
    const occupied = tables.filter((t) => t.status === 'OCCUPIED' || t.status === 'BILLING').length;
    const reserved = tables.filter((t) => t.status === 'RESERVED').length;
    const cleaning = tables.filter((t) => t.status === 'CLEANING').length;
    return { available, occupied, reserved, cleaning };
  }, [tables]);

  const handleTableTap = (table: CafeTable) => {
    setActiveActionTable(table);
    setActionSheetVisible(true);
  };

  const submitReservation = async () => {
    if (!targetTable) {
      toast.warning('Please select a table to reserve.');
      return;
    }
    if (!isNonEmpty(guestName, 2)) {
      toast.warning('Guest name must be at least 2 characters.');
      return;
    }
    if (guestPhone.trim() && !isValidPhone(guestPhone)) {
      toast.warning('Please enter a valid 10-digit phone number.');
      return;
    }
    const guests = parseInt(guestCount, 10);
    if (isNaN(guests) || guests < 1 || guests > 50) {
      toast.warning('Guest count must be between 1 and 50.');
      return;
    }
    if (!reserveTime.trim()) {
      toast.warning('Please select a reservation time.');
      return;
    }

    try {
      await tableService.updateTableStatus(targetTable.id, 'RESERVED', {
        note: `Reserved for ${guestName.trim()} (${guestPhone.trim() || 'No Phone'}) at ${reserveTime}`,
        guests,
        time: reserveTime,
      });
      toast.saved(`Table ${targetTable.tableNumber} reserved`);
      setReserveModalVisible(false);
      setGuestName('');
      setGuestPhone('');
      loadTables();
    } catch (e: any) {
      toast.error(e.message || 'Reservation Failed');
    }
  };

  const submitTransfer = async () => {
    if (!targetTable || !transferTargetId) {
      toast.warning('Please select destination table.');
      return;
    }

    try {
      await tableService.transferTable(targetTable.id, transferTargetId);
      toast.edited(`Table ${targetTable.tableNumber} transferred`);
      setTransferModalVisible(false);
      setTransferTargetId(null);
      loadTables();
    } catch (e: any) {
      toast.error(e.message || 'Transfer Failed');
    }
  };

  return (
    <View style={styles.container}>
      <CafeHeader
        title="Table Layout"
        subtitle={`${tables.length} Tables • ${counts.occupied} Occupied • ${counts.available} Available`}
        rightAction={
          <TouchableOpacity onPress={onRefresh} style={styles.refreshBtn}>
            <Feather name="refresh-cw" size={18} color={COLORS.primary} />
          </TouchableOpacity>
        }
      />

      <GsapScreenWrapper duration={0.4} slideDistance={14}>
        {/* Section Filter Pills */}
      <View style={styles.sectionBar}>
        <ScrollView
          horizontal
          showsHorizontalScrollIndicator={false}
          style={{ flexGrow: 0 }}
          contentContainerStyle={{ alignItems: 'center' }}
        >
          {sections.map((sec) => (
            <GsapPressable
              key={sec}
              style={[styles.secPill, selectedSection === sec && styles.secPillActive]}
              onPress={() => setSelectedSection(sec)}
            >
              <Text style={[styles.secPillText, selectedSection === sec && styles.secPillTextActive]}>
                {sec === 'ALL' ? t('common.all') : dt(sec)}
              </Text>
            </GsapPressable>
          ))}
        </ScrollView>
      </View>

      {/* Tables Grid */}
      {loading ? (
        <TablesSkeleton />
      ) : filteredTables.length === 0 ? (
        <View style={styles.centerContainer}>
          <Feather name="grid" size={48} color={COLORS.textPlaceholder} />
          <Text style={styles.emptyTitle}>{t("No tables found")}</Text>
          <GsapPressable style={styles.retryBtn} onPress={loadTables}>
            <Text style={styles.retryBtnText}>{t("Reload Floor")}</Text>
          </GsapPressable>
        </View>
      ) : (
        <FlatList
          data={filteredTables}
          keyExtractor={(item) => String(item.id)}
          numColumns={2}
          contentContainerStyle={styles.gridContent}
          refreshControl={
            <RefreshControl refreshing={refreshing} onRefresh={onRefresh} tintColor={COLORS.primary} />
          }
          renderItem={({ item, index }) => {
            const meta = TABLE_STATUS_COLOR[item.status] || TABLE_STATUS_COLOR.AVAILABLE;
            const isOccupied = item.status === 'OCCUPIED' || item.status === 'BILLING';

            return (
              <GsapAnimatedItem index={index} style={{ flex: 1 }}>
                <GsapPressable
                  style={[
                    styles.tableCard,
                    SHADOWS.card,
                    { backgroundColor: COLORS.surface, borderColor: meta.border },
                  ]}
                  onPress={() => handleTableTap(item)}
                >
                  <View style={styles.cardTopRow}>
                    <Text style={styles.tableNumText}>{item.tableNumber}</Text>
                    <GsapPulse active={isOccupied}>
                      <View style={[styles.badgePill, { backgroundColor: meta.bg }]}>
                        <Text style={[styles.badgePillText, { color: meta.text }]}>{dt(item.status)}</Text>
                      </View>
                    </GsapPulse>
                  </View>

                  <View style={styles.cardMidRow}>
                    <View style={styles.metaRow}>
                      <Feather name="users" size={13} color={COLORS.textSecondary} />
                      <Text style={styles.metaText}>{item.seatingCapacity} Seats</Text>
                    </View>
                    <View style={styles.metaRow}>
                      <Feather name="map-pin" size={13} color={COLORS.textSecondary} />
                      <Text style={styles.metaText}>{dt(item.section || 'Main Hall')}</Text>
                    </View>
                  </View>

                  {isOccupied && item.currentOrderNumber ? (
                    <View style={styles.orderPill}>
                      <Feather name="shopping-bag" size={11} color={COLORS.secondary} />
                      <Text style={styles.orderPillText} numberOfLines={1}>
                        {item.currentOrderNumber}
                      </Text>
                    </View>
                  ) : item.status === 'RESERVED' ? (
                    <View style={[styles.orderPill, { backgroundColor: COLORS.infoBg }]}>
                      <Feather name="clock" size={11} color={COLORS.info} />
                      <Text style={[styles.orderPillText, { color: COLORS.info }]} numberOfLines={1}>
                        {item.time ? `@ ${item.time}` : 'Reserved'}
                      </Text>
                    </View>
                  ) : (
                    <View style={styles.tapActionRow}>
                      <Text style={styles.tapActionText}>{t("Tap to order")}</Text>
                      <Feather name="arrow-right" size={12} color={COLORS.primary} />
                    </View>
                  )}
                </GsapPressable>
              </GsapAnimatedItem>
            );
          }}
        />
      )}
      </GsapScreenWrapper>

      {/* Modern Cafe Table Action Bottom Sheet */}
      <Modal
        visible={actionSheetVisible}
        transparent
        animationType="fade"
        onRequestClose={() => setActionSheetVisible(false)}
      >
        <View style={styles.sheetOverlay}>
          <TouchableOpacity
            style={StyleSheet.absoluteFill}
            activeOpacity={1}
            onPress={() => setActionSheetVisible(false)}
          />
          <GsapModalContent visible={actionSheetVisible} style={styles.sheetContainer} slideFrom={130}>
            {/* Grab Handle */}
            <View style={styles.sheetGrabHandle} />

            {activeActionTable && (
              <>
                {/* Header Row */}
                <View style={styles.sheetHeader}>
                  <View style={styles.sheetHeaderLeft}>
                    <View style={styles.sheetTableIconBadge}>
                      <Feather name="grid" size={20} color={COLORS.textOnPrimary} />
                    </View>
                    <View style={{ flex: 1 }}>
                      <View style={{ flexDirection: 'row', alignItems: 'center', gap: 8, flexWrap: 'wrap' }}>
                        <Text style={styles.sheetTableTitle}>{t('Table')} {activeActionTable.tableNumber}</Text>
                        <View
                          style={[
                            styles.sheetStatusPill,
                            {
                              backgroundColor:
                                (TABLE_STATUS_COLOR[activeActionTable.status] || TABLE_STATUS_COLOR.AVAILABLE).bg,
                            },
                          ]}
                        >
                          <Text
                            style={[
                              styles.sheetStatusPillText,
                              {
                                color:
                                  (TABLE_STATUS_COLOR[activeActionTable.status] || TABLE_STATUS_COLOR.AVAILABLE).text,
                              },
                            ]}
                          >
                            {dt(activeActionTable.status)}
                          </Text>
                        </View>
                      </View>

                      {/* Meta chips */}
                      <View style={styles.sheetMetaRow}>
                        <View style={styles.sheetMetaChip}>
                          <Feather name="users" size={12} color={COLORS.textSecondary} />
                          <Text style={styles.sheetMetaChipText}>
                            {activeActionTable.seatingCapacity} {t('Seats')}
                          </Text>
                        </View>
                        <View style={styles.sheetMetaChip}>
                          <Feather name="map-pin" size={12} color={COLORS.textSecondary} />
                          <Text style={styles.sheetMetaChipText}>
                            {activeActionTable.section || 'Main Hall'}
                          </Text>
                        </View>
                      </View>
                    </View>
                  </View>

                  <TouchableOpacity
                    style={styles.sheetCloseBtn}
                    onPress={() => setActionSheetVisible(false)}
                    hitSlop={{ top: 8, bottom: 8, left: 8, right: 8 }}
                  >
                    <Feather name="x" size={18} color={COLORS.textSecondary} />
                  </TouchableOpacity>
                </View>

                {/* Status-specific Context Card & Actions */}
                {activeActionTable.status === 'AVAILABLE' && (
                  <View style={styles.sheetBody}>
                    <View style={styles.sheetInfoBox}>
                      <Feather name="check-circle" size={16} color={COLORS.success} />
                      <Text style={styles.sheetInfoText}>{t("Table is vacant and ready for guests.")}</Text>
                    </View>

                    <View style={styles.sheetActionsStack}>
                      <GsapPressable
                        style={[styles.sheetActionBtnPrimary, { backgroundColor: COLORS.primary }]}
                        onPress={() => {
                          const tbl = activeActionTable;
                          setActionSheetVisible(false);
                          navigation.navigate('POS', { selectedTable: tbl });
                        }}
                      >
                        <Feather name="coffee" size={18} color="#FFFFFF" />
                        <Text style={styles.sheetActionBtnPrimaryText}>{t("Take Order (Live POS)")}</Text>
                      </GsapPressable>

                      <GsapPressable
                        style={[styles.sheetActionBtnSecondary, { backgroundColor: COLORS.subtle }]}
                        onPress={() => {
                          const tbl = activeActionTable;
                          setActionSheetVisible(false);
                          setTargetTable(tbl);
                          setReserveModalVisible(true);
                        }}
                      >
                        <Feather name="calendar" size={18} color={COLORS.primary} />
                        <Text style={styles.sheetActionBtnSecondaryText}>{t("Reserve Table")}</Text>
                      </GsapPressable>
                    </View>
                  </View>
                )}

                {(activeActionTable.status === 'OCCUPIED' || activeActionTable.status === 'BILLING') && (
                  <View style={styles.sheetBody}>
                    <View style={[styles.sheetInfoBox, { backgroundColor: '#FFF6ED', borderColor: '#FDE4CE' }]}>
                      <Feather name="shopping-bag" size={16} color={COLORS.primary} />
                      <View style={{ flex: 1 }}>
                        <Text style={[styles.sheetInfoTitle, { color: COLORS.primary }]}>
                          {activeActionTable.currentOrderNumber
                            ? `Active Order: ${activeActionTable.currentOrderNumber}`
                            : 'Active Dining Order'}
                        </Text>
                        <Text style={styles.sheetInfoText}>
                          {activeActionTable.guests ? `${activeActionTable.guests} guests seated` : 'Dine-in order active'}
                        </Text>
                      </View>
                    </View>

                    <View style={styles.sheetActionsStack}>
                      <GsapPressable
                        style={[styles.sheetActionBtnPrimary, { backgroundColor: COLORS.primary }]}
                        onPress={() => {
                          const tbl = activeActionTable;
                          setActionSheetVisible(false);
                          navigation.navigate('POS', { selectedTable: tbl });
                        }}
                      >
                        <Feather name="plus-circle" size={18} color="#FFFFFF" />
                        <Text style={styles.sheetActionBtnPrimaryText}>{t("View / Add Items (POS)")}</Text>
                      </GsapPressable>

                      <View style={{ flexDirection: 'row', gap: 10 }}>
                        <GsapPressable
                          style={[styles.sheetActionBtnSecondary, { flex: 1, backgroundColor: COLORS.subtle }]}
                          onPress={() => {
                            const tbl = activeActionTable;
                            setActionSheetVisible(false);
                            setTargetTable(tbl);
                            setTransferModalVisible(true);
                          }}
                        >
                          <Feather name="shuffle" size={16} color={COLORS.primary} />
                          <Text style={styles.sheetActionBtnSecondaryText}>{t("Transfer Table")}</Text>
                        </GsapPressable>

                        <GsapPressable
                          style={[styles.sheetActionBtnSecondary, { flex: 1, backgroundColor: COLORS.successBg }]}
                          onPress={() => {
                            setActionSheetVisible(false);
                            navigation.navigate('Payments');
                          }}
                        >
                          <Feather name="credit-card" size={16} color={COLORS.success} />
                          <Text style={[styles.sheetActionBtnSecondaryText, { color: COLORS.success }]}>{t("Settle Bill")}</Text>
                        </GsapPressable>
                      </View>
                    </View>
                  </View>
                )}

                {activeActionTable.status === 'RESERVED' && (
                  <View style={styles.sheetBody}>
                    <View style={[styles.sheetInfoBox, { backgroundColor: COLORS.infoBg, borderColor: '#BFDBFE' }]}>
                      <Feather name="clock" size={16} color={COLORS.info} />
                      <View style={{ flex: 1 }}>
                        <Text style={[styles.sheetInfoTitle, { color: COLORS.info }]}>
                          {t("Reserved for")} {activeActionTable.note || t("Guest")}
                        </Text>
                        <Text style={styles.sheetInfoText}>
                          {t("Guests")}: {activeActionTable.guests || 2} • {activeActionTable.time ? `${t("Arrival Time")}: ${activeActionTable.time}` : t("Table on hold")}
                        </Text>
                      </View>
                    </View>

                    <View style={styles.sheetActionsStack}>
                      <GsapPressable
                        style={[styles.sheetActionBtnPrimary, { backgroundColor: COLORS.primary }]}
                        onPress={() => {
                          const tbl = activeActionTable;
                          setActionSheetVisible(false);
                          navigation.navigate('POS', { selectedTable: tbl });
                        }}
                      >
                        <Feather name="check-circle" size={18} color="#FFFFFF" />
                        <Text style={styles.sheetActionBtnPrimaryText}>{t("Seat Guests & Take Order")}</Text>
                      </GsapPressable>

                      <GsapPressable
                        style={[styles.sheetActionBtnSecondary, { backgroundColor: COLORS.errorBg }]}
                        onPress={async () => {
                          const tbl = activeActionTable;
                          setActionSheetVisible(false);
                          await tableService.updateTableStatus(tbl.id, 'AVAILABLE', { note: '' });
                          loadTables();
                        }}
                      >
                        <Feather name="x-circle" size={18} color={COLORS.error} />
                        <Text style={[styles.sheetActionBtnSecondaryText, { color: COLORS.error }]}>{t("Release Reservation")}</Text>
                      </GsapPressable>
                    </View>
                  </View>
                )}

                {activeActionTable.status === 'CLEANING' && (
                  <View style={styles.sheetBody}>
                    <View style={styles.sheetInfoBox}>
                      <Feather name="alert-circle" size={16} color="#6B7280" />
                      <Text style={styles.sheetInfoText}>{t("Table is being cleaned and prepared.")}</Text>
                    </View>

                    <View style={styles.sheetActionsStack}>
                      <GsapPressable
                        style={[styles.sheetActionBtnPrimary, { backgroundColor: COLORS.success }]}
                        onPress={async () => {
                          const tbl = activeActionTable;
                          setActionSheetVisible(false);
                          await tableService.completeCleaning(tbl.id);
                          loadTables();
                        }}
                      >
                        <Feather name="check" size={18} color="#FFFFFF" />
                        <Text style={styles.sheetActionBtnPrimaryText}>{t("Mark Clean & Available")}</Text>
                      </GsapPressable>
                    </View>
                  </View>
                )}
              </>
            )}
          </GsapModalContent>
        </View>
      </Modal>

      {/* Reserve Table Modal */}
      <Modal visible={reserveModalVisible} animationType="slide" transparent>
        <View style={styles.modalOverlay}>
          <View style={styles.modalBox}>
            <View style={styles.modalHeader}>
              <View>
                <Text style={styles.modalTitle}>{t("Reserve Table")} {targetTable?.tableNumber}</Text>
                <Text style={styles.modalSubtitle}>{targetTable?.seatingCapacity} {t("seats")} • {targetTable?.section}</Text>
              </View>
              <TouchableOpacity onPress={() => setReserveModalVisible(false)}>
                <Feather name="x" size={22} color={COLORS.textPrimary} />
              </TouchableOpacity>
            </View>

            <View style={styles.inputGroup}>
              <Text style={styles.inputLabel}>{t("Guest Name *")}</Text>
              <TextInput
                style={styles.textInput}
                placeholder="e.g. Rahul Sharma"
                placeholderTextColor={COLORS.textPlaceholder}
                value={guestName}
                onChangeText={setGuestName}
              />
            </View>

            <View style={styles.inputGroup}>
              <Text style={styles.inputLabel}>{t("Contact Phone")}</Text>
              <TextInput
                style={styles.textInput}
                placeholder="10-digit mobile number"
                placeholderTextColor={COLORS.textPlaceholder}
                keyboardType="phone-pad"
                value={guestPhone}
                onChangeText={setGuestPhone}
              />
            </View>

            <View style={styles.rowInputs}>
              <View style={[styles.inputGroup, { flex: 1 }]}>
                <Text style={styles.inputLabel}>{t("Guests")}</Text>
                <TextInput
                  style={styles.textInput}
                  keyboardType="numeric"
                  value={guestCount}
                  onChangeText={setGuestCount}
                />
              </View>
              <View style={[styles.inputGroup, { flex: 1 }]}>
                <Text style={styles.inputLabel}>{t("Time")}</Text>
                <TextInput
                  style={styles.textInput}
                  placeholder="19:30"
                  placeholderTextColor={COLORS.textPlaceholder}
                  value={reserveTime}
                  onChangeText={setReserveTime}
                />
              </View>
            </View>

            <TouchableOpacity style={styles.saveReserveBtn} onPress={submitReservation}>
              <Text style={styles.saveReserveText}>{t("Confirm Reservation")}</Text>
            </TouchableOpacity>
          </View>
        </View>
      </Modal>

      {/* Transfer Table Modal */}
      <Modal visible={transferModalVisible} animationType="slide" transparent>
        <View style={styles.modalOverlay}>
          <View style={styles.modalBox}>
            <View style={styles.modalHeader}>
              <View>
                <Text style={styles.modalTitle}>{t("Transfer Table")} {targetTable?.tableNumber}</Text>
                <Text style={styles.modalSubtitle}>{t("Move active order to another empty table")}</Text>
              </View>
              <TouchableOpacity onPress={() => setTransferModalVisible(false)}>
                <Feather name="x" size={22} color={COLORS.textPrimary} />
              </TouchableOpacity>
            </View>

            <Text style={[styles.inputLabel, { marginBottom: 8 }]}>{t("Select Destination Table:")}</Text>
            <ScrollView style={{ maxHeight: 200 }}>
              {tables
                .filter((tbl) => tbl.id !== targetTable?.id && tbl.status === 'AVAILABLE')
                .map((tbl) => (
                  <TouchableOpacity
                    key={tbl.id}
                    style={[
                      styles.transferOption,
                      transferTargetId === tbl.id && styles.transferOptionActive,
                    ]}
                    onPress={() => setTransferTargetId(tbl.id)}
                  >
                    <Text
                      style={[
                        styles.transferOptionText,
                        transferTargetId === tbl.id && styles.transferOptionTextActive,
                      ]}
                    >
                      {t("Table")} {tbl.tableNumber} ({tbl.seatingCapacity} {t("seats")}, {tbl.section})
                    </Text>
                  </TouchableOpacity>
                ))}
            </ScrollView>

            <TouchableOpacity
              style={[styles.saveReserveBtn, !transferTargetId && { opacity: 0.5 }]}
              disabled={!transferTargetId}
              onPress={submitTransfer}
            >
              <Text style={styles.saveReserveText}>{t("Execute Table Transfer")}</Text>
            </TouchableOpacity>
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
  emptyTitle: {
    fontSize: FONT_SIZES.md,
    fontWeight: '700',
    color: COLORS.textPrimary,
    marginTop: SPACING.md,
  },
  retryBtn: {
    marginTop: SPACING.md,
    backgroundColor: COLORS.primary,
    paddingHorizontal: SPACING.lg,
    paddingVertical: SPACING.sm,
    borderRadius: RADIUS.md,
  },
  retryBtnText: {
    color: COLORS.textOnPrimary,
    fontWeight: '700',
    fontSize: FONT_SIZES.xs,
  },
  refreshBtn: {
    padding: SPACING.sm,
    backgroundColor: COLORS.subtle,
    borderRadius: RADIUS.pill,
  },
  sectionBar: {
    backgroundColor: COLORS.surface,
    paddingHorizontal: SPACING.md,
    paddingVertical: SPACING.xs,
    borderBottomWidth: 1,
    borderBottomColor: COLORS.borderSubtle,
  },
  secPill: {
    paddingHorizontal: 14,
    paddingVertical: 5,
    borderRadius: RADIUS.pill,
    backgroundColor: COLORS.subtle,
    marginRight: 8,
  },
  secPillActive: {
    backgroundColor: COLORS.secondary,
  },
  secPillText: {
    fontSize: FONT_SIZES.xs,
    fontWeight: '700',
    color: COLORS.textSecondary,
  },
  secPillTextActive: {
    color: COLORS.textOnPrimary,
  },
  gridContent: {
    padding: SPACING.sm,
    paddingBottom: 100,
  },
  tableCard: {
    flex: 1,
    margin: SPACING.xs,
    borderRadius: RADIUS.lg,
    padding: SPACING.md,
    borderWidth: 1.5,
    minHeight: 110,
    justifyContent: 'space-between',
  },
  cardTopRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  tableNumText: {
    fontSize: FONT_SIZES.lg,
    fontWeight: '800',
    color: COLORS.textPrimary,
  },
  badgePill: {
    paddingHorizontal: 8,
    paddingVertical: 2,
    borderRadius: RADIUS.pill,
  },
  badgePillText: {
    fontSize: 9,
    fontWeight: '800',
    textTransform: 'uppercase',
  },
  cardMidRow: {
    flexDirection: 'row',
    gap: SPACING.md,
    marginVertical: 4,
  },
  metaRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
  },
  metaText: {
    fontSize: 11,
    color: COLORS.textSecondary,
    fontWeight: '600',
  },
  orderPill: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    backgroundColor: COLORS.subtle,
    paddingHorizontal: 8,
    paddingVertical: 4,
    borderRadius: RADIUS.sm,
  },
  orderPillText: {
    fontSize: 10,
    fontWeight: '700',
    color: COLORS.secondary,
  },
  tapActionRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
  },
  tapActionText: {
    fontSize: 11,
    color: COLORS.primary,
    fontWeight: '700',
  },
  modalOverlay: {
    flex: 1,
    backgroundColor: 'rgba(0,0,0,0.5)',
    justifyContent: 'center',
    padding: SPACING.lg,
  },
  modalBox: {
    backgroundColor: COLORS.surface,
    borderRadius: RADIUS.xl,
    padding: SPACING.lg,
  },
  modalHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'flex-start',
    marginBottom: SPACING.md,
  },
  modalTitle: {
    fontSize: FONT_SIZES.md,
    fontWeight: '800',
    color: COLORS.textPrimary,
  },
  modalSubtitle: {
    fontSize: FONT_SIZES.xs,
    color: COLORS.textSecondary,
    marginTop: 2,
  },
  inputGroup: {
    marginBottom: SPACING.sm,
  },
  inputLabel: {
    fontSize: FONT_SIZES.xs,
    fontWeight: '700',
    color: COLORS.textSecondary,
    marginBottom: 4,
  },
  textInput: {
    borderWidth: 1,
    borderColor: COLORS.border,
    borderRadius: RADIUS.md,
    paddingHorizontal: SPACING.md,
    paddingVertical: 8,
    fontSize: FONT_SIZES.sm,
    color: COLORS.textPrimary,
    backgroundColor: COLORS.canvas,
  },
  rowInputs: {
    flexDirection: 'row',
    gap: SPACING.md,
  },
  saveReserveBtn: {
    backgroundColor: COLORS.primary,
    paddingVertical: SPACING.md,
    borderRadius: RADIUS.lg,
    alignItems: 'center',
    marginTop: SPACING.md,
  },
  saveReserveText: {
    color: COLORS.textOnPrimary,
    fontWeight: '800',
    fontSize: FONT_SIZES.base,
  },
  transferOption: {
    paddingVertical: 10,
    paddingHorizontal: 12,
    borderWidth: 1,
    borderColor: COLORS.border,
    borderRadius: RADIUS.md,
    marginBottom: 6,
    backgroundColor: COLORS.canvas,
  },
  transferOptionActive: {
    backgroundColor: COLORS.secondary,
    borderColor: COLORS.secondary,
  },
  transferOptionText: {
    fontSize: FONT_SIZES.sm,
    fontWeight: '600',
    color: COLORS.textPrimary,
  },
  transferOptionTextActive: {
    color: COLORS.textOnPrimary,
  },
  /* Table Quick Action Bottom Sheet Styles */
  sheetOverlay: {
    flex: 1,
    backgroundColor: 'rgba(51, 34, 24, 0.45)', // Warm espresso tinted backdrop
    justifyContent: 'flex-end',
  },
  sheetContainer: {
    backgroundColor: COLORS.surface,
    borderTopLeftRadius: 24,
    borderTopRightRadius: 24,
    paddingHorizontal: SPACING.lg,
    paddingTop: SPACING.sm,
    paddingBottom: Platform.OS === 'ios' ? 38 : SPACING.xl,
    ...SHADOWS.card,
  },
  sheetGrabHandle: {
    width: 38,
    height: 4,
    borderRadius: 2,
    backgroundColor: '#E0D4C5',
    alignSelf: 'center',
    marginBottom: SPACING.md,
  },
  sheetHeader: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    justifyContent: 'space-between',
    paddingBottom: SPACING.md,
    borderBottomWidth: 1,
    borderBottomColor: COLORS.borderSubtle,
    marginBottom: SPACING.md,
  },
  sheetHeaderLeft: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
    flex: 1,
  },
  sheetTableIconBadge: {
    width: 44,
    height: 44,
    borderRadius: 12,
    backgroundColor: COLORS.primary,
    alignItems: 'center',
    justifyContent: 'center',
  },
  sheetTableTitle: {
    fontSize: FONT_SIZES.lg,
    fontWeight: '800',
    color: COLORS.textPrimary,
  },
  sheetStatusPill: {
    paddingHorizontal: 8,
    paddingVertical: 2,
    borderRadius: RADIUS.pill,
  },
  sheetStatusPillText: {
    fontSize: 10,
    fontWeight: '800',
    letterSpacing: 0.3,
  },
  sheetMetaRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    marginTop: 4,
  },
  sheetMetaChip: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
  },
  sheetMetaChipText: {
    fontSize: FONT_SIZES.xs,
    fontWeight: '600',
    color: COLORS.textSecondary,
  },
  sheetCloseBtn: {
    width: 32,
    height: 32,
    borderRadius: 16,
    backgroundColor: COLORS.subtle,
    alignItems: 'center',
    justifyContent: 'center',
    marginLeft: 8,
  },
  sheetBody: {
    gap: SPACING.md,
  },
  sheetInfoBox: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
    padding: SPACING.md,
    borderRadius: RADIUS.md,
    backgroundColor: COLORS.canvas,
    borderWidth: 1,
    borderColor: COLORS.border,
  },
  sheetInfoTitle: {
    fontSize: FONT_SIZES.sm,
    fontWeight: '800',
    marginBottom: 2,
  },
  sheetInfoText: {
    fontSize: FONT_SIZES.xs + 1,
    color: COLORS.textSecondary,
    lineHeight: 18,
    flex: 1,
  },
  sheetActionsStack: {
    gap: 10,
  },
  sheetActionBtnPrimary: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 8,
    paddingVertical: 14,
    borderRadius: RADIUS.lg,
  },
  sheetActionBtnPrimaryText: {
    fontSize: FONT_SIZES.sm + 1,
    fontWeight: '800',
    color: COLORS.textOnPrimary,
  },
  sheetActionBtnSecondary: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 8,
    paddingVertical: 12,
    borderRadius: RADIUS.lg,
  },
  sheetActionBtnSecondaryText: {
    fontSize: FONT_SIZES.sm,
    fontWeight: '800',
    color: COLORS.primary,
  },
});
