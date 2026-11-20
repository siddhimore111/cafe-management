import React, { useState, useEffect, useCallback, useMemo, useRef } from 'react';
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
  TextInput,
  ScrollView,
} from 'react-native';
import { useAuth } from '../context/AuthContext';
<<<<<<< HEAD
import { kotService, settingsService, addSettingsChangeListener } from '../services/cafeApi';
import { useRealTimeSync } from '../services/realTimeSyncService';
import { CafeKOT, CafeSettingsConfig } from '../types';
import { CafeHeader } from '../components/CafeHeader';
=======
import { kotService, settingsService, addSettingsChangeListener, clearCafeApiCache } from '../services/cafeApi';
import { CafeKOT, CafeSettingsConfig } from '../types';
import { CafeHeader } from '../components/CafeHeader';
import { CafeRefreshButton } from '../components/CafeRefreshButton';
>>>>>>> 1a732d1a60104a2b1ebc50ad1e20c36d0db0ab69
import { toast } from '../services/cafeToastService';
import { COLORS, FONT_SIZES, RADIUS, SHADOWS, SPACING } from '../theme/cafeTheme';
import { Feather } from '@expo/vector-icons';
import { useNavigation, useFocusEffect } from '@react-navigation/native';
import { GsapScreenWrapper, GsapAnimatedItem, GsapPressable } from '../components/GsapScreenWrapper';
import { thermalPrinterManager } from '../services/thermalPrinterManager';
import { KitchenSkeleton } from '../components/CafeSkeleton';
import { useCafeLanguage } from '../utils/useCafeLanguage';

type StatusFilter = 'ALL' | 'PENDING' | 'PREPARING' | 'SERVED' | 'COMPLETED';
type OrderTypeFilter = 'ALL' | 'DINE_IN' | 'TAKEAWAY' | 'DELIVERY';

export const KitchenScreen: React.FC = () => {
  const navigation = useNavigation<any>();
  const { businessId, token, user, selectedBranchId } = useAuth();
  const { language, tr, t, tDb } = useCafeLanguage();
  const effectiveBranchId = useMemo(() => {
    if (user?.branchId != null) return Number(user.branchId);
    if (selectedBranchId != null) return Number(selectedBranchId);
    return 1;
  }, [user?.branchId, selectedBranchId]);

  const [kots, setKots] = useState<CafeKOT[]>([]);
  const [settings, setSettings] = useState<CafeSettingsConfig | null>(null);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);

  // Filters & Search
  const [statusFilter, setStatusFilter] = useState<StatusFilter>('ALL');
  const [orderTypeFilter, setOrderTypeFilter] = useState<OrderTypeFilter>('ALL');
  const [searchQuery, setSearchQuery] = useState('');
  const [soundOn, setSoundOn] = useState(true);

  // Status updating & Item checklist
  const [updatingKotId, setUpdatingKotId] = useState<string | null>(null);
  const [checkedItems, setCheckedItems] = useState<Record<string, boolean>>({});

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
      setKots(kotData.filter((k) => k.status !== 'CANCELLED'));
      if (settingsData) setSettings(settingsData);
    } catch (e) {
      console.warn('Error loading KOTs', e);
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  }, [businessId, effectiveBranchId]);

  useRealTimeSync(
    ['KOT_CREATED', 'KOT_UPDATED', 'ORDER_CREATED', 'ORDER_UPDATED', 'BILL_CREATED', 'BILL_UPDATED', 'BRANCH_UPDATED'],
    () => {
      loadData();
    },
    [loadData]
  );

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

  // Status Metrics
  const metrics = useMemo(() => {
    let pending = 0;
    let preparing = 0;
    let served = 0;
    let completed = 0;

    kots.forEach((k) => {
      const st = (k.status || 'PENDING').toUpperCase();
      if (st === 'PENDING') pending++;
      else if (st === 'PREPARING') preparing++;
      else if (st === 'SERVED' || st === 'READY') served++;
      else if (st === 'COMPLETED') completed++;
    });

    return { pending, preparing, served, completed, total: kots.length };
  }, [kots]);

  // Filtered KOTs
  const filteredKots = useMemo(() => {
    return kots.filter((k) => {
      const st = (k.status || 'PENDING').toUpperCase();

      // Status Filter
      if (statusFilter === 'PENDING' && st !== 'PENDING') return false;
      if (statusFilter === 'PREPARING' && st !== 'PREPARING') return false;
      if (statusFilter === 'SERVED' && st !== 'SERVED' && st !== 'READY') return false;
      if (statusFilter === 'COMPLETED' && st !== 'COMPLETED') return false;
      if (statusFilter === 'ALL' && st === 'COMPLETED') return false; // In ALL view, show active operational tickets

      // Order Type Filter
      if (orderTypeFilter !== 'ALL') {
        const oType = (k.orderType || 'DINE_IN').toUpperCase();
        if (oType !== orderTypeFilter) return false;
      }

      // Search Query
      if (searchQuery.trim()) {
        const q = searchQuery.toLowerCase().trim();
        const numMatch = (k.orderNumber || '').toLowerCase().includes(q) || (k.kotNumber || '').toLowerCase().includes(q) || String(k.id).includes(q);
        const tblMatch = (k.tableNumber || '').toLowerCase().includes(q);
        const itemMatch = k.items?.some((it) => it.itemName.toLowerCase().includes(q));
        if (!numMatch && !tblMatch && !itemMatch) return false;
      }

      return true;
    });
  }, [kots, statusFilter, orderTypeFilter, searchQuery]);

  // Status Advancement Handlers
  const handleStartPrep = async (kot: CafeKOT) => {
    try {
      setUpdatingKotId(kot.id);
      await kotService.updateStatus(kot.id, 'PREPARING');
      toast.saved(`Preparation started: ${kot.orderNumber || kot.kotNumber || `KOT #${kot.id}`}`);
      await loadData();
    } catch (e: any) {
      toast.error(e?.message || 'Failed to advance status');
    } finally {
      setUpdatingKotId(null);
    }
  };

  const handleMarkServed = async (kot: CafeKOT) => {
    try {
      setUpdatingKotId(kot.id);
      await kotService.updateStatus(kot.id, 'SERVED');
      toast.saved(`Marked Ready/Served: ${kot.orderNumber || kot.kotNumber || `KOT #${kot.id}`}`);
      await loadData();
    } catch (e: any) {
      toast.error(e?.message || 'Failed to advance status');
    } finally {
      setUpdatingKotId(null);
    }
  };

  const handleSettleBill = (kot: CafeKOT) => {
    navigation.navigate('Payments', {
      orderId: kot.orderId,
      tableNumber: kot.tableNumber,
      orderNumber: kot.orderNumber,
    });
  };

  // Toggle item checklist
  const toggleItemCheck = (kotId: string, itemIdx: number) => {
    const key = `${kotId}_${itemIdx}`;
    setCheckedItems((prev) => ({ ...prev, [key]: !prev[key] }));
  };

  // Format Elapsed Time
  const getElapsedInfo = (createdAt?: string) => {
    if (!createdAt) return { text: '—', isUrgent: false, isCritical: false };
    const diffMins = Math.max(0, Math.floor((Date.now() - new Date(createdAt).getTime()) / 60000));
    return {
      text: diffMins < 1 ? 'Just now' : `${diffMins}m ago`,
      isUrgent: diffMins >= 15 && diffMins < 25,
      isCritical: diffMins >= 25,
      mins: diffMins,
    };
  };

  // Thermal Printing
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
          'KOT Printed',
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
<<<<<<< HEAD
        title="Kitchen Display System (KDS)"
        subtitle={`${filteredKots.length} active tickets • ${metrics.pending} pending prep`}
        rightAction={
          <View style={{ flexDirection: 'row', alignItems: 'center', gap: 8 }}>
            <TouchableOpacity
              onPress={() => {
                setSoundOn((s) => !s);
                toast.saved(soundOn ? 'Kitchen chime muted' : 'Kitchen sound enabled');
              }}
              style={[styles.headerIconBtn, !soundOn && styles.headerIconBtnMuted]}
              activeOpacity={0.8}
            >
              <Feather name={soundOn ? 'volume-2' : 'volume-x'} size={17} color={soundOn ? COLORS.primary : COLORS.textPlaceholder} />
            </TouchableOpacity>
            <TouchableOpacity onPress={onRefresh} style={styles.headerIconBtn}>
              <Feather name="refresh-cw" size={17} color={COLORS.primary} />
            </TouchableOpacity>
          </View>
=======
        title="Kitchen Orders (KOT)"
        rightAction={
          <CafeRefreshButton
            refreshing={refreshing}
            onRefresh={onRefresh}
            accessibilityLabel="Refresh Kitchen Orders"
          />
>>>>>>> 1a732d1a60104a2b1ebc50ad1e20c36d0db0ab69
        }
      />

      <GsapScreenWrapper duration={0.35} slideDistance={10}>
        {/* Velocity Metric Summary Cards */}
        <View style={styles.metricsGrid}>
          <TouchableOpacity
            style={[styles.metricCard, statusFilter === 'PENDING' && styles.metricCardActivePending]}
            onPress={() => setStatusFilter(statusFilter === 'PENDING' ? 'ALL' : 'PENDING')}
            activeOpacity={0.8}
          >
            <View style={styles.metricCardHeader}>
              <Text style={styles.metricTitle}>Pending</Text>
              <View style={[styles.statusDot, { backgroundColor: '#F59E0B' }]} />
            </View>
            <Text style={[styles.metricValue, { color: '#D97706' }]}>{metrics.pending}</Text>
            <Text style={styles.metricSub}>Needs Action</Text>
          </TouchableOpacity>

          <TouchableOpacity
            style={[styles.metricCard, statusFilter === 'PREPARING' && styles.metricCardActivePrep]}
            onPress={() => setStatusFilter(statusFilter === 'PREPARING' ? 'ALL' : 'PREPARING')}
            activeOpacity={0.8}
          >
            <View style={styles.metricCardHeader}>
              <Text style={styles.metricTitle}>In Oven / Prep</Text>
              <View style={[styles.statusDot, { backgroundColor: COLORS.primary }]} />
            </View>
            <Text style={[styles.metricValue, { color: COLORS.primary }]}>{metrics.preparing}</Text>
            <Text style={styles.metricSub}>Active Cooking</Text>
          </TouchableOpacity>

          <TouchableOpacity
            style={[styles.metricCard, statusFilter === 'SERVED' && styles.metricCardActiveServed]}
            onPress={() => setStatusFilter(statusFilter === 'SERVED' ? 'ALL' : 'SERVED')}
            activeOpacity={0.8}
          >
            <View style={styles.metricCardHeader}>
              <Text style={styles.metricTitle}>Ready / Served</Text>
              <View style={[styles.statusDot, { backgroundColor: '#10B981' }]} />
            </View>
            <Text style={[styles.metricValue, { color: '#059669' }]}>{metrics.served}</Text>
            <Text style={styles.metricSub}>Ready for Bill</Text>
          </TouchableOpacity>

          <TouchableOpacity
            style={[styles.metricCard, statusFilter === 'COMPLETED' && styles.metricCardActiveCompleted]}
            onPress={() => setStatusFilter(statusFilter === 'COMPLETED' ? 'ALL' : 'COMPLETED')}
            activeOpacity={0.8}
          >
            <View style={styles.metricCardHeader}>
              <Text style={styles.metricTitle}>Completed</Text>
              <View style={[styles.statusDot, { backgroundColor: '#6B7280' }]} />
            </View>
            <Text style={[styles.metricValue, { color: '#4B5563' }]}>{metrics.completed}</Text>
            <Text style={styles.metricSub}>Settled Today</Text>
          </TouchableOpacity>
        </View>

        {/* Search & Channel Filter Bar */}
        <View style={styles.searchBarContainer}>
          <View style={styles.searchInputWrap}>
            <Feather name="search" size={16} color={COLORS.textPlaceholder} />
            <TextInput
              style={styles.searchInput}
              placeholder="Search by KOT #, table, or recipe..."
              placeholderTextColor={COLORS.textPlaceholder}
              value={searchQuery}
              onChangeText={setSearchQuery}
              autoCapitalize="none"
              clearButtonMode="while-editing"
            />
            {searchQuery.length > 0 && (
              <TouchableOpacity onPress={() => setSearchQuery('')}>
                <Feather name="x" size={16} color={COLORS.textPlaceholder} />
              </TouchableOpacity>
            )}
          </View>
        </View>

        {/* Status Filter Tabs Rail */}
        <View style={styles.filterRailWrap}>
          <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={styles.filterRail}>
            {(
              [
                { key: 'ALL', label: `${tr('Active')} (${metrics.pending + metrics.preparing + metrics.served})` },
                { key: 'PENDING', label: `${tr('Pending')} (${metrics.pending})` },
                { key: 'PREPARING', label: `${tr('Cooking')} (${metrics.preparing})` },
                { key: 'SERVED', label: `${tr('Served')} (${metrics.served})` },
                { key: 'COMPLETED', label: `${tr('Completed')} (${metrics.completed})` },
              ] as { key: StatusFilter; label: string }[]
            ).map((tab) => {
              const active = statusFilter === tab.key;
              return (
                <TouchableOpacity
                  key={tab.key}
                  style={[styles.filterChip, active && styles.filterChipActive]}
                  onPress={() => setStatusFilter(tab.key)}
                  activeOpacity={0.8}
                >
                  <Text style={[styles.filterChipText, active && styles.filterChipTextActive]}>
                    {tab.label}
                  </Text>
                </TouchableOpacity>
              );
            })}
          </ScrollView>
        </View>

        {/* Order Type Chips */}
        <View style={styles.orderTypeRail}>
          {(['ALL', 'DINE_IN', 'TAKEAWAY', 'DELIVERY'] as OrderTypeFilter[]).map((type) => {
            const active = orderTypeFilter === type;
            const label = type === 'ALL' ? tr('All') : type === 'DINE_IN' ? tr('Dine-In') : type === 'TAKEAWAY' ? tr('Takeaway') : tr('Delivery');
            return (
              <TouchableOpacity
                key={type}
                style={[styles.orderTypePill, active && styles.orderTypePillActive]}
                onPress={() => setOrderTypeFilter(type)}
                activeOpacity={0.8}
              >
                <Text style={[styles.orderTypePillText, active && styles.orderTypePillTextActive]}>
                  {label}
                </Text>
              </TouchableOpacity>
            );
          })}
        </View>

        {/* KOT Cards List */}
        {loading && !refreshing ? (
          <KitchenSkeleton />
        ) : (
          <FlatList
            data={filteredKots}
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
                <Text style={styles.emptyTitle}>{tr('Kitchen is Clear')}</Text>
                <Text style={styles.emptySubtitle}>
                  {statusFilter === 'ALL'
                    ? tr('No active kitchen tickets pending preparation.')
                    : `${tr('No matching items.')}`}
                </Text>
              </View>
            }
            renderItem={({ item, index }) => {
              const status = (item.status || 'PENDING').toUpperCase();
              const elapsed = getElapsedInfo(item.createdAt);
              const isUpdating = updatingKotId === item.id;

              return (
                <GsapAnimatedItem index={index}>
                  <View style={[styles.kotCard, SHADOWS.card]}>
                    {/* Header Row */}
                    <View style={styles.cardHeader}>
                      <View style={{ flex: 1 }}>
                        <View style={styles.cardTitleRow}>
                          <Text style={styles.kotNumber}>
                            {item.orderNumber || `KOT #${item.id}`}
                          </Text>
                          {item.tableNumber ? (
                            <View style={styles.tableBadge}>
                              <Feather name="grid" size={11} color={COLORS.secondary} />
                              <Text style={styles.tableBadgeText}>{tr('Table')} {item.tableNumber}</Text>
                            </View>
                          ) : (
                            <View style={[styles.tableBadge, { backgroundColor: COLORS.infoBg }]}>
                              <Feather name="shopping-bag" size={11} color={COLORS.info} />
                              <Text style={[styles.tableBadgeText, { color: COLORS.info }]}>
                                {tr(item.orderType || 'ORDER')}
                              </Text>
                            </View>
                          )}
                        </View>

                        {/* Station, Order Time & Elapsed Badge */}
                        <View style={styles.metaRow}>
                          <Text style={styles.kotMeta}>
                            {tr('Station')}: {tDb(item.station || 'KITCHEN')} •{' '}
                            {item.createdAt
                              ? new Date(item.createdAt).toLocaleTimeString([], {
                                  hour: '2-digit',
                                  minute: '2-digit',
                                })
                              : 'Just now'}
                          </Text>
                          <View
                            style={[
                              styles.timerBadge,
                              elapsed.isCritical
                                ? styles.timerBadgeCritical
                                : elapsed.isUrgent
                                ? styles.timerBadgeUrgent
                                : styles.timerBadgeNormal,
                            ]}
                          >
                            <Feather
                              name="clock"
                              size={10}
                              color={elapsed.isCritical ? '#DC2626' : elapsed.isUrgent ? '#D97706' : COLORS.textSecondary}
                            />
                            <Text
                              style={[
                                styles.timerBadgeText,
                                elapsed.isCritical
                                  ? styles.timerTextCritical
                                  : elapsed.isUrgent
                                  ? styles.timerTextUrgent
                                  : styles.timerTextNormal,
                              ]}
                            >
                              {elapsed.text}
                            </Text>
                          </View>
<<<<<<< HEAD
=======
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
>>>>>>> 1a732d1a60104a2b1ebc50ad1e20c36d0db0ab69
                        </View>
                      </View>

                      {/* Status Badge */}
                      <View
                        style={[
                          styles.statusBadge,
                          status === 'PENDING'
                            ? styles.statusBadgePending
                            : status === 'PREPARING'
                            ? styles.statusBadgePrep
                            : status === 'SERVED' || status === 'READY'
                            ? styles.statusBadgeServed
                            : styles.statusBadgeCompleted,
                        ]}
                      >
                        <Text
                          style={[
                            styles.statusBadgeText,
                            status === 'PENDING'
                              ? styles.statusTextPending
                              : status === 'PREPARING'
                              ? styles.statusTextPrep
                              : status === 'SERVED' || status === 'READY'
                              ? styles.statusTextServed
                              : styles.statusTextCompleted,
                          ]}
                        >
                          {tr(status === 'PREPARING' ? 'Cooking' : status)}
                        </Text>
                      </View>
                    </View>

                    {/* Customer or Barista Note Banner */}
                    {(item.notes || item.specialInstructions) ? (
                      <View style={styles.noteBanner}>
                        <Feather name="alert-triangle" size={13} color="#D97706" />
                        <Text style={styles.noteBannerText}>{tr('Notes')}: {item.notes || item.specialInstructions}</Text>
                      </View>
                    ) : null}

                    {/* Items Checklist List */}
                    <View style={styles.itemsList}>
                      {item.items?.map((it, idx) => {
                        const itemKey = `${item.id}_${idx}`;
                        const isChecked = checkedItems[itemKey];

                        return (
                          <TouchableOpacity
                            key={idx}
                            style={[styles.itemRow, isChecked && styles.itemRowChecked]}
                            onPress={() => toggleItemCheck(item.id, idx)}
                            activeOpacity={0.7}
                          >
                            {/* Checkbox indicator */}
                            <View style={[styles.checkCircle, isChecked && styles.checkCircleActive]}>
                              {isChecked ? <Feather name="check" size={12} color="#FFFFFF" /> : null}
                            </View>

                            <View style={styles.itemQtyBox}>
                              <Text style={styles.itemQtyText}>{it.quantity}x</Text>
                            </View>

                            <View style={{ flex: 1 }}>
                              <Text style={[styles.itemName, isChecked && styles.itemNameChecked]}>
                                {tDb(it.itemName)}
                              </Text>
                              {it.specialInstructions ? (
                                <Text style={styles.itemNote}>{tr('Notes')}: {it.specialInstructions}</Text>
                              ) : null}
                            </View>
                          </TouchableOpacity>
                        );
                      })}
                    </View>

                    {/* Card Actions: Primary Status Advance CTA + Thermal Print Button */}
                    <View style={styles.cardActionsRow}>
                      {/* Status Advance Action Button */}
                      {status === 'PENDING' && (
                        <TouchableOpacity
                          style={[styles.btnActionPrimary, styles.btnStartPrep, isUpdating && { opacity: 0.6 }]}
                          onPress={() => handleStartPrep(item)}
                          disabled={isUpdating}
                          activeOpacity={0.85}
                        >
                          {isUpdating ? (
                            <ActivityIndicator size="small" color="#FFFFFF" />
                          ) : (
                            <>
                              <Feather name="play" size={15} color="#FFFFFF" />
                              <Text style={styles.btnActionPrimaryText}>{tr('Mark Cooking')} →</Text>
                            </>
                          )}
                        </TouchableOpacity>
                      )}

                      {status === 'PREPARING' && (
                        <TouchableOpacity
                          style={[styles.btnActionPrimary, styles.btnMarkServed, isUpdating && { opacity: 0.6 }]}
                          onPress={() => handleMarkServed(item)}
                          disabled={isUpdating}
                          activeOpacity={0.85}
                        >
                          {isUpdating ? (
                            <ActivityIndicator size="small" color="#FFFFFF" />
                          ) : (
                            <>
                              <Feather name="check-circle" size={15} color="#FFFFFF" />
                              <Text style={styles.btnActionPrimaryText}>{tr('Mark Ready')} / {tr('Served')} ✓</Text>
                            </>
                          )}
                        </TouchableOpacity>
                      )}

                      {(status === 'SERVED' || status === 'READY') && (
                        <TouchableOpacity
                          style={[styles.btnActionPrimary, styles.btnSettleBill]}
                          onPress={() => handleSettleBill(item)}
                          activeOpacity={0.85}
                        >
                          <Feather name="credit-card" size={15} color="#FFFFFF" />
                          <Text style={styles.btnActionPrimaryText}>{tr('Settle Bill')} ✓</Text>
                        </TouchableOpacity>
                      )}

                      {status === 'COMPLETED' && (
                        <View style={styles.completedBadgeWrap}>
                          <Feather name="check" size={14} color="#059669" />
                          <Text style={styles.completedBadgeText}>{tr('Completed')} & {tr('Paid')}</Text>
                        </View>
                      )}

                      {/* Print Ticket Button */}
                      <TouchableOpacity
                        style={styles.btnPrintSlip}
                        onPress={() => handlePrintReceipt(item)}
                        activeOpacity={0.7}
                      >
                        <Feather name="printer" size={15} color={COLORS.primary} />
                        <Text style={styles.btnPrintSlipText}>{tr('Print')} KOT</Text>
                      </TouchableOpacity>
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
  headerIconBtn: {
    padding: SPACING.sm,
    backgroundColor: COLORS.subtle,
    borderRadius: RADIUS.pill,
  },
  headerIconBtnMuted: {
    backgroundColor: '#F3F4F6',
  },
  metricsGrid: {
    flexDirection: 'row',
    paddingHorizontal: SPACING.md,
    paddingTop: SPACING.sm,
    gap: 8,
  },
  metricCard: {
    flex: 1,
    backgroundColor: COLORS.surface,
    padding: 10,
    borderRadius: RADIUS.md,
    borderWidth: 1,
    borderColor: COLORS.border,
    ...SHADOWS.card,
  },
  metricCardActivePending: {
    borderColor: '#D97706',
    backgroundColor: '#FFFBEB',
  },
  metricCardActivePrep: {
    borderColor: COLORS.primary,
    backgroundColor: '#FFF8F0',
  },
  metricCardActiveServed: {
    borderColor: '#10B981',
    backgroundColor: '#ECFDF5',
  },
  metricCardActiveCompleted: {
    borderColor: '#6B7280',
    backgroundColor: '#F9FAFB',
  },
  metricCardHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 4,
  },
  metricTitle: {
    fontSize: 10,
    fontWeight: '700',
    color: COLORS.textSecondary,
    textTransform: 'uppercase',
    letterSpacing: 0.4,
  },
  statusDot: {
    width: 6,
    height: 6,
    borderRadius: 3,
  },
  metricValue: {
    fontSize: 18,
    fontWeight: '900',
    letterSpacing: -0.5,
  },
  metricSub: {
    fontSize: 9,
    color: COLORS.textPlaceholder,
    marginTop: 2,
    fontWeight: '600',
  },
  searchBarContainer: {
    paddingHorizontal: SPACING.md,
    paddingTop: SPACING.sm,
  },
  searchInputWrap: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    backgroundColor: COLORS.surface,
    borderWidth: 1,
    borderColor: COLORS.border,
    borderRadius: RADIUS.md,
    paddingHorizontal: 12,
    paddingVertical: 8,
  },
  searchInput: {
    flex: 1,
    fontSize: 13,
    color: COLORS.textPrimary,
    padding: 0,
  },
  filterRailWrap: {
    marginTop: SPACING.sm,
  },
  filterRail: {
    paddingHorizontal: SPACING.md,
    gap: 8,
  },
  filterChip: {
    paddingHorizontal: 12,
    paddingVertical: 6,
    borderRadius: RADIUS.pill,
    backgroundColor: COLORS.surface,
    borderWidth: 1,
    borderColor: COLORS.border,
  },
  filterChipActive: {
    backgroundColor: COLORS.primary,
    borderColor: COLORS.primary,
  },
  filterChipText: {
    fontSize: 11,
    fontWeight: '700',
    color: COLORS.textSecondary,
  },
  filterChipTextActive: {
    color: '#FFFFFF',
  },
  orderTypeRail: {
    flexDirection: 'row',
    paddingHorizontal: SPACING.md,
    marginTop: 6,
    gap: 6,
  },
  orderTypePill: {
    paddingHorizontal: 9,
    paddingVertical: 4,
    borderRadius: RADIUS.sm,
    backgroundColor: COLORS.canvas,
    borderWidth: 1,
    borderColor: COLORS.borderSubtle,
  },
  orderTypePillActive: {
    backgroundColor: COLORS.subtle,
    borderColor: COLORS.primary,
  },
  orderTypePillText: {
    fontSize: 10,
    fontWeight: '700',
    color: COLORS.textPlaceholder,
  },
  orderTypePillTextActive: {
    color: COLORS.primary,
  },
  listContent: {
    padding: SPACING.md,
    paddingBottom: 100,
  },
  kotCard: {
    backgroundColor: COLORS.surface,
    borderRadius: RADIUS.lg,
    padding: SPACING.md,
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
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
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
  metaRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
    marginTop: 4,
  },
  kotMeta: {
    fontSize: FONT_SIZES.xs,
    color: COLORS.textSecondary,
  },
  timerBadge: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    paddingHorizontal: 6,
    paddingVertical: 2,
    borderRadius: RADIUS.pill,
  },
  timerBadgeNormal: {
    backgroundColor: COLORS.subtle,
  },
  timerBadgeUrgent: {
    backgroundColor: '#FEF3C7',
    borderWidth: 1,
    borderColor: '#FCD34D',
  },
  timerBadgeCritical: {
    backgroundColor: '#FEE2E2',
    borderWidth: 1,
    borderColor: '#FCA5A5',
  },
  timerBadgeText: {
    fontSize: 10,
    fontWeight: '800',
  },
  timerTextNormal: {
    color: COLORS.textSecondary,
  },
  timerTextUrgent: {
    color: '#D97706',
  },
  timerTextCritical: {
    color: '#DC2626',
  },
  statusBadge: {
    paddingHorizontal: 10,
    paddingVertical: 4,
    borderRadius: RADIUS.pill,
  },
  statusBadgePending: {
    backgroundColor: '#FEF3C7',
  },
  statusBadgePrep: {
    backgroundColor: '#FFF8F0',
    borderWidth: 1,
    borderColor: '#FDE4CE',
  },
  statusBadgeServed: {
    backgroundColor: '#D1FAE5',
  },
  statusBadgeCompleted: {
    backgroundColor: '#F3F4F6',
  },
  statusBadgeText: {
    fontSize: 10,
    fontWeight: '800',
    letterSpacing: 0.4,
  },
  statusTextPending: {
    color: '#D97706',
  },
  statusTextPrep: {
    color: COLORS.primary,
  },
  statusTextServed: {
    color: '#059669',
  },
  statusTextCompleted: {
    color: '#6B7280',
  },
  noteBanner: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    backgroundColor: '#FFFBEB',
    padding: 8,
    borderRadius: RADIUS.sm,
    marginTop: SPACING.sm,
    borderWidth: 1,
    borderColor: '#FDE68A',
  },
  noteBannerText: {
    fontSize: 11,
    fontWeight: '600',
    color: '#B45309',
    flex: 1,
  },
  itemsList: {
    marginVertical: SPACING.sm,
    gap: 6,
  },
  itemRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: SPACING.sm,
    paddingVertical: 4,
    paddingHorizontal: 6,
    borderRadius: RADIUS.sm,
  },
  itemRowChecked: {
    backgroundColor: '#F9FAFB',
    opacity: 0.65,
  },
  checkCircle: {
    width: 20,
    height: 20,
    borderRadius: 10,
    borderWidth: 1.5,
    borderColor: COLORS.border,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: COLORS.surface,
  },
  checkCircleActive: {
    backgroundColor: '#10B981',
    borderColor: '#10B981',
  },
  itemQtyBox: {
    width: 26,
    height: 26,
    borderRadius: RADIUS.sm,
    backgroundColor: COLORS.subtle,
    alignItems: 'center',
    justifyContent: 'center',
  },
  itemQtyText: {
    fontSize: 11,
    fontWeight: '800',
    color: COLORS.primary,
  },
  itemName: {
    fontSize: FONT_SIZES.sm,
    fontWeight: '700',
    color: COLORS.textPrimary,
  },
  itemNameChecked: {
    textDecorationLine: 'line-through',
    color: COLORS.textPlaceholder,
  },
  itemNote: {
    fontSize: FONT_SIZES.xs,
    color: COLORS.error,
    marginTop: 1,
  },
  cardActionsRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    borderTopWidth: 1,
    borderTopColor: COLORS.borderSubtle,
    paddingTop: SPACING.sm,
    marginTop: SPACING.xs,
  },
  btnActionPrimary: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 6,
    paddingVertical: 10,
    borderRadius: RADIUS.md,
  },
  btnStartPrep: {
    backgroundColor: '#D97706',
  },
  btnMarkServed: {
    backgroundColor: '#059669',
  },
  btnSettleBill: {
    backgroundColor: COLORS.primary,
  },
  btnActionPrimaryText: {
    color: '#FFFFFF',
    fontWeight: '800',
    fontSize: 13,
  },
  completedBadgeWrap: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    backgroundColor: '#ECFDF5',
    paddingVertical: 8,
    paddingHorizontal: 12,
    borderRadius: RADIUS.md,
  },
  completedBadgeText: {
    fontSize: 12,
    fontWeight: '700',
    color: '#059669',
  },
  btnPrintSlip: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 5,
    paddingHorizontal: 12,
    paddingVertical: 9,
    borderRadius: RADIUS.md,
    backgroundColor: COLORS.subtle,
    borderWidth: 1,
    borderColor: COLORS.border,
  },
  btnPrintSlipText: {
    fontSize: 12,
    fontWeight: '700',
    color: COLORS.primary,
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
