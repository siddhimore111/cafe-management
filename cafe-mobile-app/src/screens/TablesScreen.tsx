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
  KeyboardAvoidingView,
} from 'react-native';
import { useAuth } from '../context/AuthContext';
<<<<<<< HEAD
import { tableService, orderService, billService } from '../services/cafeApi';
import { useRealTimeSync } from '../services/realTimeSyncService';
=======
import { tableService, orderService, clearCafeApiCache } from '../services/cafeApi';
>>>>>>> 1a732d1a60104a2b1ebc50ad1e20c36d0db0ab69
import { CafeTable, TableStatus } from '../types';
import { CafeHeader } from '../components/CafeHeader';
import { CafeRefreshButton } from '../components/CafeRefreshButton';
import { toast } from '../services/cafeToastService';
import { isNonEmpty, isValidPhone } from '../utils/validation';
import { TablesSkeleton } from '../components/CafeSkeleton';
import { COLORS, FONT_SIZES, RADIUS, SHADOWS, SPACING, TABLE_STATUS_COLOR } from '../theme/cafeTheme';
import { Feather } from '@expo/vector-icons';
import { LinearGradient } from 'expo-linear-gradient';
import { useNavigation, useFocusEffect } from '@react-navigation/native';
import { GsapScreenWrapper, GsapAnimatedItem, GsapPressable, GsapPulse, GsapModalContent } from '../components/GsapScreenWrapper';
import { useCafeLanguage } from '../utils/useCafeLanguage';

export const TablesScreen: React.FC = () => {
  const { businessId, token, user, selectedBranchId } = useAuth();
  const effectiveBranchId = useMemo(() => {
    if (user?.branchId != null) return Number(user.branchId);
    if (selectedBranchId != null) return Number(selectedBranchId);
    return 1;
  }, [user?.branchId, selectedBranchId]);
  const navigation = useNavigation<any>();
  const { language, tr, t, tDb } = useCafeLanguage();

  const [tables, setTables] = useState<CafeTable[]>(() => tableService.getInstantTables(businessId));
  const [loading, setLoading] = useState(() => tableService.getInstantTables(businessId).length === 0);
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
  const [reserveTime, setReserveTime] = useState('07:30 PM');
  const [guestNameError, setGuestNameError] = useState<string | null>(null);
  const [guestPhoneError, setGuestPhoneError] = useState<string | null>(null);
  const [reserveTimeError, setReserveTimeError] = useState<string | null>(null);
  const [timePickerVisible, setTimePickerVisible] = useState(false);
  const [selectedHour, setSelectedHour] = useState('07');
  const [selectedMinute, setSelectedMinute] = useState('30');
  const [selectedPeriod, setSelectedPeriod] = useState<'AM' | 'PM'>('PM');

  // Transfer / Merge Modal State
  const [transferModalVisible, setTransferModalVisible] = useState(false);
  const [transferTargetId, setTransferTargetId] = useState<number | null>(null);

  // Add Table Modal State
  const [addTableModalVisible, setAddTableModalVisible] = useState(false);
  const [newTableNumber, setNewTableNumber] = useState('');
  const [newTableCapacity, setNewTableCapacity] = useState('4');
  const [newTableSection, setNewTableSection] = useState('Main Hall');
  const [addTableSubmitting, setAddTableSubmitting] = useState(false);
  const [addTableError, setAddTableError] = useState<string | null>(null);

  const loadTables = useCallback(async () => {
    try {
      const [data, bills, orders] = await Promise.all([
        tableService.getTables(businessId, undefined, effectiveBranchId),
        billService.getBills(businessId, undefined, effectiveBranchId).catch(() => []),
        orderService.getOrders(businessId, undefined, undefined, effectiveBranchId).catch(() => []),
      ]);
      if (Array.isArray(data) && data.length > 0) {
        const reconciled = tableService.reconcileTables(businessId, bills, orders, effectiveBranchId);
        setTables(reconciled);
      }
    } catch (e) {
      console.warn('Load tables failed', e);
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  }, [businessId, effectiveBranchId]);

  useRealTimeSync(
    ['TABLE_UPDATED', 'TABLES_SEEDED', 'ORDER_CREATED', 'ORDER_UPDATED', 'BILL_CREATED', 'BILL_UPDATED', 'PAYMENT_RECORDED', 'BRANCH_UPDATED'],
    () => {
      loadTables();
    },
    [loadTables]
  );

  const handleOpenAddTable = () => {
    let maxNum = 0;
    tables.forEach((t) => {
      const match = (t.tableNumber || '').match(/\d+/);
      if (match) {
        const num = parseInt(match[0], 10);
        if (num > maxNum) maxNum = num;
      }
    });
    const nextTableNumber = `T-${maxNum + 1}`;
    setNewTableNumber(nextTableNumber);
    setNewTableCapacity('4');
    const defaultSec = selectedSection !== 'ALL' ? selectedSection : (sections.find((s) => s !== 'ALL') || 'Main Hall');
    setNewTableSection(defaultSec);
    setAddTableError(null);
    setAddTableModalVisible(true);
  };

  const handleSaveAddTable = async () => {
    const cleanNum = newTableNumber.trim();
    if (!cleanNum) {
      setAddTableError('Table number is required (e.g. T-11)');
      toast.warning('Please enter a table number.');
      return;
    }
    const exists = tables.some((t) => t.tableNumber?.toUpperCase() === cleanNum.toUpperCase());
    if (exists) {
      setAddTableError(`Table "${cleanNum}" already exists.`);
      toast.warning(`Table "${cleanNum}" already exists.`);
      return;
    }
    const cap = parseInt(newTableCapacity, 10);
    if (isNaN(cap) || cap < 1 || cap > 50) {
      setAddTableError('Capacity must be between 1 and 50 seats.');
      toast.warning('Please enter a valid seating capacity (1-50).');
      return;
    }

    setAddTableSubmitting(true);
    setAddTableError(null);
    try {
      await tableService.createTable({
        businessId,
        branchId: effectiveBranchId,
        tableNumber: cleanNum,
        seatingCapacity: cap,
        section: newTableSection.trim() || 'Main Hall',
        status: 'AVAILABLE',
      });
      toast.saved(`Table ${cleanNum} added successfully`);
      setAddTableModalVisible(false);
      await loadTables();
    } catch (err: any) {
      setAddTableError(err?.message || 'Failed to create table');
      toast.error('Failed to create table');
    } finally {
      setAddTableSubmitting(false);
    }
  };

  useFocusEffect(
    useCallback(() => {
      loadTables();
      const interval = setInterval(loadTables, 3500);
      return () => clearInterval(interval);
    }, [loadTables])
  );

  const onRefresh = async () => {
    setRefreshing(true);
    toast.info('Refreshing tables & layout...');
    try {
      clearCafeApiCache(businessId);
      await loadTables();
      toast.success('Tables & floor layout refreshed');
    } catch (err: any) {
      toast.error(err?.message || 'Failed to refresh tables');
    } finally {
      setRefreshing(false);
    }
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

  const quickTimeSlots = useMemo(() => {
    const slots: { label: string; value: string }[] = [];
    const now = new Date();

    const formatSlot = (d: Date) => {
      let h = d.getHours();
      let m = Math.ceil(d.getMinutes() / 15) * 15;
      if (m >= 60) {
        h += 1;
        m = 0;
      }
      const period = h >= 12 && h < 24 ? 'PM' : 'AM';
      let h12 = h % 12;
      if (h12 === 0) h12 = 12;
      return `${h12.toString().padStart(2, '0')}:${m.toString().padStart(2, '0')} ${period}`;
    };

    const addMins = (mins: number) => {
      const d = new Date(now.getTime() + mins * 60 * 1000);
      return formatSlot(d);
    };

    slots.push({ label: 'Now', value: formatSlot(now) });
    slots.push({ label: '+30m', value: addMins(30) });
    slots.push({ label: '+1h', value: addMins(60) });
    slots.push({ label: '+2h', value: addMins(120) });
    slots.push({ label: '1:00 PM', value: '01:00 PM' });
    slots.push({ label: '7:30 PM', value: '07:30 PM' });
    slots.push({ label: '8:30 PM', value: '08:30 PM' });
    slots.push({ label: '9:30 PM', value: '09:30 PM' });

    return slots;
  }, [reserveModalVisible]);

  const syncTimePicker = useCallback((val: string) => {
    const trimmed = (val || '').trim();
    const match = trimmed.match(/^(\d{1,2}):(\d{2})\s*(AM|PM)?$/i);
    if (match) {
      let h = parseInt(match[1], 10);
      const m = match[2];
      let p: 'AM' | 'PM' = 'PM';
      if (match[3]) {
        p = match[3].toUpperCase() as 'AM' | 'PM';
      } else if (h >= 12) {
        p = 'PM';
        if (h > 12) h -= 12;
      } else {
        p = 'AM';
        if (h === 0) h = 12;
      }
      setSelectedHour(h.toString().padStart(2, '0'));
      const minNum = parseInt(m, 10);
      let closestMin = '00';
      if (minNum >= 38) closestMin = '45';
      else if (minNum >= 23) closestMin = '30';
      else if (minNum >= 8) closestMin = '15';
      else closestMin = '00';
      setSelectedMinute(closestMin);
      setSelectedPeriod(p);
    } else {
      setSelectedHour('07');
      setSelectedMinute('30');
      setSelectedPeriod('PM');
    }
  }, []);

  const submitReservation = async () => {
    if (!targetTable) {
      toast.warning('Please select a table to reserve.');
      return;
    }

    const trimmedName = guestName.trim();
    if (!trimmedName) {
      setGuestNameError('Guest name is required');
      toast.warning('Please enter guest name.');
      return;
    }
    if (trimmedName.length < 2) {
      setGuestNameError('Name must be at least 2 characters');
      toast.warning('Guest name must be at least 2 characters.');
      return;
    }
    if (!/^[a-zA-Z\s]+$/.test(trimmedName)) {
      setGuestNameError('Name can only contain letters and spaces');
      toast.warning('Please enter a valid guest name (letters only).');
      return;
    }
    setGuestNameError(null);

    const cleanPhone = guestPhone.replace(/\D/g, '');
    if (!cleanPhone) {
      setGuestPhoneError('Contact phone number is required');
      toast.warning('Please enter customer phone number.');
      return;
    }
    if (cleanPhone.length !== 10) {
      setGuestPhoneError('Must be a 10-digit mobile number');
      toast.warning('Phone number must be exactly 10 digits.');
      return;
    }
    if (!/^[6-9]\d{9}$/.test(cleanPhone)) {
      setGuestPhoneError('Must start with 6, 7, 8, or 9');
      toast.warning('Mobile number must start with 6, 7, 8, or 9.');
      return;
    }
    setGuestPhoneError(null);

    const guests = parseInt(guestCount, 10);
    if (isNaN(guests) || guests < 1 || guests > 50) {
      toast.warning('Guest count must be between 1 and 50.');
      return;
    }
    const trimmedTime = reserveTime.trim();
    if (!trimmedTime) {
      setReserveTimeError('Reservation time is required');
      toast.warning('Please select a reservation time.');
      return;
    }
    const is24Hr = /^([01]?[0-9]|2[0-3]):[0-5][0-9]$/.test(trimmedTime);
    const is12Hr = /^(0?[1-9]|1[0-2]):[0-5][0-9]\s*(AM|PM)?$/i.test(trimmedTime);
    if (!is24Hr && !is12Hr) {
      setReserveTimeError('Invalid time format (e.g. 07:30 PM)');
      toast.warning('Please select a valid reservation time.');
      return;
    }
    setReserveTimeError(null);

    try {
      await tableService.updateTableStatus(targetTable.id, 'RESERVED', {
        note: `Reserved for ${trimmedName} (${cleanPhone}) at ${reserveTime}`,
        guests,
        time: reserveTime,
      });
      toast.saved(`Table ${targetTable.tableNumber} reserved for ${trimmedName}`);
      setReserveModalVisible(false);
      setTimePickerVisible(false);
      setGuestName('');
      setGuestPhone('');
      setGuestNameError(null);
      setGuestPhoneError(null);
      setReserveTimeError(null);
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
<<<<<<< HEAD
        title={tr('Tables')}
        subtitle={`${tables.length} ${tr('Tables')} • ${counts.occupied} ${tr('Occupied')} • ${counts.available} ${tr('Available')}`}
        rightAction={
          <View style={{ flexDirection: 'row', alignItems: 'center', gap: 8 }}>
            <TouchableOpacity onPress={handleOpenAddTable} style={styles.addTableBtn} activeOpacity={0.85}>
              <Feather name="plus" size={15} color="#FFFFFF" />
              <Text style={styles.addTableBtnText}>{tr('Add Table')}</Text>
            </TouchableOpacity>
            <TouchableOpacity onPress={onRefresh} style={styles.refreshBtn}>
              <Feather name="refresh-cw" size={18} color={COLORS.primary} />
            </TouchableOpacity>
          </View>
=======
        title="Table Layout"
        rightAction={
          <CafeRefreshButton
            refreshing={refreshing}
            onRefresh={onRefresh}
            accessibilityLabel="Refresh Table Layout"
          />
>>>>>>> 1a732d1a60104a2b1ebc50ad1e20c36d0db0ab69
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
                {sec === 'ALL' ? tr('All') : tDb(sec)}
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
          <Text style={styles.emptyTitle}>{tr('No tables found')}</Text>
          <GsapPressable style={styles.retryBtn} onPress={loadTables}>
            <Text style={styles.retryBtnText}>{tr('Reload Floor')}</Text>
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
            const isAvail = item.status === 'AVAILABLE';
            const statusDotColor = isAvail
              ? '#22C55E'
              : item.status === 'OCCUPIED'
              ? '#E07A28'
              : item.status === 'BILLING'
              ? '#C18553'
              : item.status === 'RESERVED'
              ? '#8B5CF6'
              : item.status === 'CLEANING'
              ? '#0D9488'
              : '#94A3B8';

            return (
              <GsapAnimatedItem index={index} style={{ flex: 1 }}>
                <GsapPressable
                  style={styles.tableCardContainer}
                  onPress={() => handleTableTap(item)}
                  activeOpacity={0.85}
                >
<<<<<<< HEAD
                  <View style={styles.cardTopRow}>
                    <Text style={styles.tableNumText}>{item.tableNumber}</Text>
                    <GsapPulse active={isOccupied}>
                      <View style={[styles.badgePill, { backgroundColor: meta.bg }]}>
                        <Text style={[styles.badgePillText, { color: meta.text }]}>{tr(item.status)}</Text>
=======
                  <LinearGradient
                    colors={['#FFFDFB', '#FDF2E8', '#F7DFCA']}
                    start={{ x: 0.05, y: 0.0 }}
                    end={{ x: 0.9, y: 1.0 }}
                    style={styles.tableCardGradient}
                  >
                    {/* Decorative subtle curved light sheen across top-right matching reference design */}
                    <View style={styles.cornerSheen} pointerEvents="none" />

                    {/* Top Right Status Dot (e.g. green for Available) */}
                    <View
                      style={[
                        styles.statusDot,
                        { backgroundColor: statusDotColor },
                      ]}
                    />

                    {/* Main Content: Left Details + Right Arrow Circle Button */}
                    <View style={styles.cardMainRow}>
                      {/* Left Column */}
                      <View style={styles.cardLeftCol}>
                        <Text style={styles.tableNumText} numberOfLines={1}>
                          {item.tableNumber}
                        </Text>

                        {/* Capacity Row */}
                        <View style={styles.metaRow}>
                          <Feather name="user" size={13} color="#332218" style={styles.metaIcon} />
                          <Text style={styles.metaText} numberOfLines={1}>
                            {item.seatingCapacity} Seats
                          </Text>
                        </View>

                        {/* Location / Section Row */}
                        <View style={styles.metaRow}>
                          <Feather name="map-pin" size={13} color="#332218" style={styles.metaIcon} />
                          <Text style={styles.metaText} numberOfLines={1}>
                            {item.section || 'Main Hall'}
                          </Text>
                        </View>
>>>>>>> 1a732d1a60104a2b1ebc50ad1e20c36d0db0ab69
                      </View>

<<<<<<< HEAD
                  <View style={styles.cardMidRow}>
                    <View style={styles.metaRow}>
                      <Feather name="users" size={13} color={COLORS.textSecondary} />
                      <Text style={styles.metaText}>{item.seatingCapacity} {tr('Seats')}</Text>
                    </View>
                    <View style={styles.metaRow}>
                      <Feather name="map-pin" size={13} color={COLORS.textSecondary} />
                      <Text style={styles.metaText}>{tDb(item.section || 'Main Hall')}</Text>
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
                        {item.time ? `@ ${item.time}` : tr('Reserved')}
                      </Text>
                    </View>
                  ) : (
                    <TouchableOpacity
                      style={styles.tapActionRow}
                      activeOpacity={0.7}
                      onPress={(e) => {
                        e.stopPropagation();
                        navigation.navigate('POS', { selectedTable: item, tableId: item.id, timestamp: Date.now() });
                      }}
                    >
                      <Text style={styles.tapActionText}>{tr('Order Now')}</Text>
                      <Feather name="arrow-right" size={12} color={COLORS.primary} />
                    </TouchableOpacity>
                  )}
=======
                      {/* Right Arrow Button: Circle with existing dark color #332218 and white right arrow */}
                      <TouchableOpacity
                        style={styles.arrowCircleBtn}
                        activeOpacity={0.75}
                        onPress={(e) => {
                          e.stopPropagation();
                          navigation.navigate('POS', { selectedTable: item, tableId: item.id, timestamp: Date.now() });
                        }}
                      >
                        <Feather name="arrow-right" size={17} color="#FFFFFF" strokeWidth={2.4} />
                      </TouchableOpacity>
                    </View>
                  </LinearGradient>
>>>>>>> 1a732d1a60104a2b1ebc50ad1e20c36d0db0ab69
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
                        <Text style={styles.sheetTableTitle}>{tr('Table')} {activeActionTable.tableNumber}</Text>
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
                            {tr(activeActionTable.status)}
                          </Text>
                        </View>
                      </View>

                      {/* Meta chips */}
                      <View style={styles.sheetMetaRow}>
                        <View style={styles.sheetMetaChip}>
                          <Feather name="users" size={12} color={COLORS.textSecondary} />
                          <Text style={styles.sheetMetaChipText}>
                            {activeActionTable.seatingCapacity} {tr('Seats')}
                          </Text>
                        </View>
                        <View style={styles.sheetMetaChip}>
                          <Feather name="map-pin" size={12} color={COLORS.textSecondary} />
                          <Text style={styles.sheetMetaChipText}>
                            {tDb(activeActionTable.section || 'Main Hall')}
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
                      <Text style={styles.sheetInfoText}>{tr('Table is vacant and ready for guests.')}</Text>
                    </View>

                    <View style={styles.sheetActionsStack}>
                      <GsapPressable
                        style={[styles.sheetActionBtnPrimary, { backgroundColor: COLORS.primary }]}
                        onPress={() => {
                          const tbl = activeActionTable;
                          setActionSheetVisible(false);
                          navigation.navigate('POS', { selectedTable: tbl, tableId: tbl?.id, timestamp: Date.now() });
                        }}
                      >
                        <Feather name="coffee" size={18} color="#FFFFFF" />
                        <Text style={styles.sheetActionBtnPrimaryText}>{tr('Order Now')} ({tr('Live POS')})</Text>
                      </GsapPressable>

                      <GsapPressable
                        style={[styles.sheetActionBtnSecondary, { backgroundColor: COLORS.subtle }]}
                        onPress={() => {
                          const tbl = activeActionTable;
                          setActionSheetVisible(false);
                          setTargetTable(tbl);
                          setGuestName('');
                          setGuestPhone('');
                          setGuestNameError(null);
                          setGuestPhoneError(null);
                          setReserveTimeError(null);
                          setTimePickerVisible(false);
                          setReserveModalVisible(true);
                        }}
                      >
                        <Feather name="calendar" size={18} color={COLORS.primary} />
                        <Text style={styles.sheetActionBtnSecondaryText}>{tr('Reserve Table')}</Text>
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
                            ? `${tr('Order')}: ${activeActionTable.currentOrderNumber}`
                            : tr('Active Dining Order')}
                        </Text>
                        <Text style={styles.sheetInfoText}>
                          {activeActionTable.guests ? `${activeActionTable.guests} ${tr('Guests')}` : tr('Dine-In')}
                        </Text>
                      </View>
                    </View>

                    <View style={styles.sheetActionsStack}>
                      <GsapPressable
                        style={[styles.sheetActionBtnPrimary, { backgroundColor: COLORS.primary }]}
                        onPress={() => {
                          const tbl = activeActionTable;
                          setActionSheetVisible(false);
                          navigation.navigate('POS', { selectedTable: tbl, tableId: tbl?.id, timestamp: Date.now() });
                        }}
                      >
                        <Feather name="plus-circle" size={18} color="#FFFFFF" />
                        <Text style={styles.sheetActionBtnPrimaryText}>{tr('View Order')} / {tr('Add')} (POS)</Text>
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
                          <Text style={styles.sheetActionBtnSecondaryText}>{tr('Transfer Table')}</Text>
                        </GsapPressable>

                        <GsapPressable
                          style={[styles.sheetActionBtnSecondary, { flex: 1, backgroundColor: COLORS.successBg }]}
                          onPress={() => {
                            setActionSheetVisible(false);
                            navigation.navigate('Payments');
                          }}
                        >
                          <Feather name="credit-card" size={16} color={COLORS.success} />
                          <Text style={[styles.sheetActionBtnSecondaryText, { color: COLORS.success }]}>{tr('Settle Bill')}</Text>
                        </GsapPressable>
                      </View>

                      <GsapPressable
                        style={[styles.sheetActionBtnSecondary, { backgroundColor: '#F0FDF4', borderColor: '#BBF7D0', borderWidth: 1 }]}
                        onPress={async () => {
                          const tbl = activeActionTable;
                          setActionSheetVisible(false);
                          await tableService.freeTable(tbl.id);
                          if (tbl.tableNumber) {
                            await tableService.freeTableByNumber(tbl.tableNumber, businessId);
                          }
                          toast.saved(`Table ${tbl.tableNumber} is now marked Available.`);
                          loadTables();
                        }}
                      >
                        <Feather name="check-circle" size={16} color="#16A34A" />
                        <Text style={[styles.sheetActionBtnSecondaryText, { color: '#16A34A', fontWeight: '700' }]}>{tr('Free Table / Mark Available')}</Text>
                      </GsapPressable>
                    </View>
                  </View>
                )}

                {activeActionTable.status === 'RESERVED' && (
                  <View style={styles.sheetBody}>
                    <View style={[styles.sheetInfoBox, { backgroundColor: COLORS.infoBg, borderColor: '#BFDBFE' }]}>
                      <Feather name="clock" size={16} color={COLORS.info} />
                      <View style={{ flex: 1 }}>
                        <Text style={[styles.sheetInfoTitle, { color: COLORS.info }]}>
                          Reserved for {activeActionTable.note || 'Guest'}
                        </Text>
                        <Text style={styles.sheetInfoText}>
                          Guests: {activeActionTable.guests || 2} • {activeActionTable.time ? `Arrival Time: ${activeActionTable.time}` : 'Table on hold'}
                        </Text>
                      </View>
                    </View>

                    <View style={styles.sheetActionsStack}>
                      <GsapPressable
                        style={[styles.sheetActionBtnPrimary, { backgroundColor: COLORS.primary }]}
                        onPress={() => {
                          const tbl = activeActionTable;
                          setActionSheetVisible(false);
                          navigation.navigate('POS', { selectedTable: tbl, tableId: tbl?.id, timestamp: Date.now() });
                        }}
                      >
                        <Feather name="check-circle" size={18} color="#FFFFFF" />
                        <Text style={styles.sheetActionBtnPrimaryText}>Seat Guests & Take Order</Text>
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
                        <Text style={[styles.sheetActionBtnSecondaryText, { color: COLORS.error }]}>Release Reservation</Text>
                      </GsapPressable>
                    </View>
                  </View>
                )}

                {activeActionTable.status === 'CLEANING' && (
                  <View style={styles.sheetBody}>
                    <View style={styles.sheetInfoBox}>
                      <Feather name="alert-circle" size={16} color="#6B7280" />
                      <Text style={styles.sheetInfoText}>Table is being cleaned and prepared.</Text>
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
                        <Text style={styles.sheetActionBtnPrimaryText}>Mark Clean & Available</Text>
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
                <Text style={styles.modalTitle}>Reserve Table {targetTable?.tableNumber}</Text>
                <Text style={styles.modalSubtitle}>{targetTable?.seatingCapacity} seats • {targetTable?.section}</Text>
              </View>
              <TouchableOpacity
                onPress={() => {
                  setReserveModalVisible(false);
                  setTimePickerVisible(false);
                  setGuestNameError(null);
                  setGuestPhoneError(null);
                  setReserveTimeError(null);
                }}
              >
                <Feather name="x" size={22} color={COLORS.textPrimary} />
              </TouchableOpacity>
            </View>

            <View style={styles.inputGroup}>
              <View style={styles.inputLabelRow}>
                <Text style={styles.inputLabel}>Guest Name *</Text>
                {guestNameError ? <Text style={styles.inlineErrorText}>{guestNameError}</Text> : null}
              </View>
              <TextInput
                style={[styles.textInput, !!guestNameError && styles.textInputError]}
                placeholder="e.g. Rahul Sharma"
                placeholderTextColor={COLORS.textPlaceholder}
                value={guestName}
                autoCapitalize="words"
                onChangeText={(text) => {
                  const lettersOnly = text.replace(/[^a-zA-Z\s]/g, '');
                  setGuestName(lettersOnly);
                  if (guestNameError) {
                    if (lettersOnly.trim().length >= 2 && /^[a-zA-Z\s]+$/.test(lettersOnly.trim())) {
                      setGuestNameError(null);
                    }
                  }
                }}
              />
            </View>

            <View style={styles.inputGroup}>
              <View style={styles.inputLabelRow}>
                <Text style={styles.inputLabel}>Contact Phone *</Text>
                {guestPhoneError ? <Text style={styles.inlineErrorText}>{guestPhoneError}</Text> : null}
              </View>
              <TextInput
                style={[styles.textInput, !!guestPhoneError && styles.textInputError]}
                placeholder="10-digit mobile number"
                placeholderTextColor={COLORS.textPlaceholder}
                keyboardType="phone-pad"
                maxLength={10}
                value={guestPhone}
                onChangeText={(text) => {
                  const cleaned = text.replace(/\D/g, '').slice(0, 10);
                  setGuestPhone(cleaned);
                  if (guestPhoneError) {
                    if (cleaned.length === 10 && /^[6-9]\d{9}$/.test(cleaned)) {
                      setGuestPhoneError(null);
                    }
                  }
                }}
              />
            </View>

            <View style={styles.rowInputs}>
              <View style={[styles.inputGroup, { flex: 1 }]}>
                <View style={styles.inputLabelRow}>
                  <Text style={styles.inputLabel}>Guests *</Text>
                </View>
                <TextInput
                  style={styles.textInput}
                  keyboardType="numeric"
                  maxLength={2}
                  value={guestCount}
                  onChangeText={(text) => setGuestCount(text.replace(/\D/g, ''))}
                />
              </View>
              <View style={[styles.inputGroup, { flex: 1.4 }]}>
                <View style={styles.inputLabelRow}>
                  <Text style={styles.inputLabel}>Time *</Text>
                  {reserveTimeError ? <Text style={styles.inlineErrorText}>{reserveTimeError}</Text> : null}
                </View>
                <TouchableOpacity
                  activeOpacity={0.7}
                  onPress={() => {
                    syncTimePicker(reserveTime);
                    setTimePickerVisible(true);
                  }}
                  style={[
                    styles.timeSelectorInput,
                    !!reserveTimeError && styles.textInputError,
                  ]}
                >
                  <Feather name="clock" size={15} color={COLORS.primary} style={{ marginRight: 6 }} />
                  <Text style={[styles.timeSelectorText, !reserveTime && { color: COLORS.textPlaceholder }]}>
                    {reserveTime || 'Select Time'}
                  </Text>
                  <Feather name="chevron-down" size={14} color={COLORS.textSecondary} style={{ marginLeft: 'auto' }} />
                </TouchableOpacity>
              </View>
            </View>

            {/* Quick Time Slots */}
            <View style={styles.quickTimeSection}>
              <Text style={styles.quickTimeLabel}>Quick Slots:</Text>
              <ScrollView
                horizontal
                showsHorizontalScrollIndicator={false}
                contentContainerStyle={styles.quickTimeScroll}
              >
                {quickTimeSlots.map((slot) => {
                  const isSelected = reserveTime === slot.value;
                  return (
                    <TouchableOpacity
                      key={slot.label}
                      activeOpacity={0.7}
                      style={[styles.quickTimeChip, isSelected && styles.quickTimeChipActive]}
                      onPress={() => {
                        setReserveTime(slot.value);
                        setReserveTimeError(null);
                      }}
                    >
                      <Text style={[styles.quickTimeChipText, isSelected && styles.quickTimeChipTextActive]}>
                        {slot.label}
                      </Text>
                    </TouchableOpacity>
                  );
                })}
              </ScrollView>
            </View>

            <TouchableOpacity style={styles.saveReserveBtn} onPress={submitReservation}>
              <Text style={styles.saveReserveText}>Confirm Reservation</Text>
            </TouchableOpacity>

            {/* Embedded Time Picker Dialog */}
            {timePickerVisible && (
              <View style={styles.timePickerOverlay}>
                <View style={styles.timePickerCard}>
                  {/* Header */}
                  <View style={styles.timePickerHeader}>
                    <View style={{ flexDirection: 'row', alignItems: 'center', gap: 6 }}>
                      <Feather name="clock" size={18} color={COLORS.primary} />
                      <Text style={styles.timePickerTitle}>Select Time</Text>
                    </View>
                    <TouchableOpacity
                      onPress={() => setTimePickerVisible(false)}
                      style={styles.timePickerCloseBtn}
                    >
                      <Feather name="x" size={18} color={COLORS.textPrimary} />
                    </TouchableOpacity>
                  </View>

                  {/* Big Digital Clock Display with AM/PM */}
                  <View style={styles.clockDisplayRow}>
                    <View style={styles.clockDigitBox}>
                      <Text style={styles.clockDigitText}>{selectedHour}</Text>
                      <Text style={styles.clockDigitSub}>HR</Text>
                    </View>
                    <Text style={styles.clockColon}>:</Text>
                    <View style={styles.clockDigitBox}>
                      <Text style={styles.clockDigitText}>{selectedMinute}</Text>
                      <Text style={styles.clockDigitSub}>MIN</Text>
                    </View>

                    <View style={styles.periodToggleBox}>
                      <TouchableOpacity
                        style={[styles.periodBtn, selectedPeriod === 'AM' && styles.periodBtnActive]}
                        onPress={() => setSelectedPeriod('AM')}
                      >
                        <Text style={[styles.periodBtnText, selectedPeriod === 'AM' && styles.periodBtnTextActive]}>
                          AM
                        </Text>
                      </TouchableOpacity>
                      <TouchableOpacity
                        style={[styles.periodBtn, selectedPeriod === 'PM' && styles.periodBtnActive]}
                        onPress={() => setSelectedPeriod('PM')}
                      >
                        <Text style={[styles.periodBtnText, selectedPeriod === 'PM' && styles.periodBtnTextActive]}>
                          PM
                        </Text>
                      </TouchableOpacity>
                    </View>
                  </View>

                  {/* Hours Grid */}
                  <Text style={styles.pickerSectionLabel}>Select Hour</Text>
                  <View style={styles.hoursGrid}>
                    {['01', '02', '03', '04', '05', '06', '07', '08', '09', '10', '11', '12'].map((h) => {
                      const isSel = selectedHour === h;
                      return (
                        <TouchableOpacity
                          key={h}
                          style={[styles.hourChip, isSel && styles.hourChipActive]}
                          onPress={() => setSelectedHour(h)}
                        >
                          <Text style={[styles.hourChipText, isSel && styles.hourChipTextActive]}>
                            {parseInt(h, 10)}
                          </Text>
                        </TouchableOpacity>
                      );
                    })}
                  </View>

                  {/* Minutes Grid */}
                  <Text style={styles.pickerSectionLabel}>Select Minutes</Text>
                  <View style={styles.minutesGrid}>
                    {['00', '15', '30', '45'].map((m) => {
                      const isSel = selectedMinute === m;
                      return (
                        <TouchableOpacity
                          key={m}
                          style={[styles.minChip, isSel && styles.minChipActive]}
                          onPress={() => setSelectedMinute(m)}
                        >
                          <Text style={[styles.minChipText, isSel && styles.minChipTextActive]}>
                            :{m}
                          </Text>
                        </TouchableOpacity>
                      );
                    })}
                  </View>

                  {/* Action Buttons */}
                  <View style={styles.timePickerActionRow}>
                    <TouchableOpacity
                      style={styles.timePickerCancelBtn}
                      onPress={() => setTimePickerVisible(false)}
                    >
                      <Text style={styles.timePickerCancelText}>Cancel</Text>
                    </TouchableOpacity>
                    <TouchableOpacity
                      style={styles.timePickerApplyBtn}
                      onPress={() => {
                        const formatted = `${selectedHour}:${selectedMinute} ${selectedPeriod}`;
                        setReserveTime(formatted);
                        setReserveTimeError(null);
                        setTimePickerVisible(false);
                      }}
                    >
                      <Feather name="check" size={16} color={COLORS.textOnPrimary} />
                      <Text style={styles.timePickerApplyText}>Confirm Time</Text>
                    </TouchableOpacity>
                  </View>
                </View>
              </View>
            )}
          </View>
        </View>
      </Modal>

      {/* Transfer Table Modal */}
      <Modal visible={transferModalVisible} animationType="slide" transparent>
        <View style={styles.modalOverlay}>
          <View style={styles.modalBox}>
            <View style={styles.modalHeader}>
              <View>
                <Text style={styles.modalTitle}>Transfer {targetTable?.tableNumber}</Text>
                <Text style={styles.modalSubtitle}>Move active order to another empty table</Text>
              </View>
              <TouchableOpacity onPress={() => setTransferModalVisible(false)}>
                <Feather name="x" size={22} color={COLORS.textPrimary} />
              </TouchableOpacity>
            </View>

            <Text style={[styles.inputLabel, { marginBottom: 8 }]}>Select Destination Table:</Text>
            <ScrollView style={{ maxHeight: 200 }}>
              {tables
                .filter((t) => t.id !== targetTable?.id && t.status === 'AVAILABLE')
                .map((t) => (
                  <TouchableOpacity
                    key={t.id}
                    style={[
                      styles.transferOption,
                      transferTargetId === t.id && styles.transferOptionActive,
                    ]}
                    onPress={() => setTransferTargetId(t.id)}
                  >
                    <Text
                      style={[
                        styles.transferOptionText,
                        transferTargetId === t.id && styles.transferOptionTextActive,
                      ]}
                    >
                      Table {t.tableNumber} ({t.seatingCapacity} seats, {t.section})
                    </Text>
                  </TouchableOpacity>
                ))}
            </ScrollView>

            <TouchableOpacity
              style={[styles.saveReserveBtn, !transferTargetId && { opacity: 0.5 }]}
              disabled={!transferTargetId}
              onPress={submitTransfer}
            >
              <Text style={styles.saveReserveText}>Execute Table Transfer</Text>
            </TouchableOpacity>
          </View>
        </View>
      </Modal>

      {/* Add Table Modal */}
      <Modal
        visible={addTableModalVisible}
        transparent
        animationType="fade"
        onRequestClose={() => {
          if (!addTableSubmitting) setAddTableModalVisible(false);
        }}
      >
        <KeyboardAvoidingView
          behavior={Platform.OS === 'ios' ? 'padding' : 'height'}
          style={styles.modalOverlay}
        >
          <View style={styles.addTableCard}>
            <View style={styles.modalHeader}>
              <View style={{ flexDirection: 'row', alignItems: 'center', gap: 8 }}>
                <View style={styles.addTableIconBadge}>
                  <Feather name="grid" size={18} color={COLORS.primary} />
                </View>
                <View>
                  <Text style={styles.modalTitle}>Add New Table</Text>
                  <Text style={styles.modalSubtitle}>Configure dining table number and seating</Text>
                </View>
              </View>
              <TouchableOpacity
                onPress={() => setAddTableModalVisible(false)}
                style={styles.sheetCloseBtn}
                disabled={addTableSubmitting}
              >
                <Feather name="x" size={18} color={COLORS.textPrimary} />
              </TouchableOpacity>
            </View>

            {addTableError ? (
              <View style={styles.formErrorBanner}>
                <Feather name="alert-circle" size={14} color={COLORS.error} />
                <Text style={styles.formErrorText}>{addTableError}</Text>
              </View>
            ) : null}

            {/* Table Number */}
            <View style={styles.formGroup}>
              <Text style={styles.formLabel}>Table Identifier / Number *</Text>
              <TextInput
                style={styles.formInput}
                placeholder="e.g. T-11 or Patio-02"
                placeholderTextColor={COLORS.textPlaceholder}
                value={newTableNumber}
                onChangeText={(t) => {
                  setNewTableNumber(t);
                  setAddTableError(null);
                }}
                autoCapitalize="characters"
              />
            </View>

            {/* Seating Capacity */}
            <View style={styles.formGroup}>
              <Text style={styles.formLabel}>Seating Capacity (Guests)</Text>
              <View style={styles.capacityRow}>
                {['2', '4', '6', '8', '10'].map((cap) => (
                  <TouchableOpacity
                    key={cap}
                    style={[
                      styles.capPill,
                      newTableCapacity === cap && styles.capPillActive,
                    ]}
                    onPress={() => setNewTableCapacity(cap)}
                  >
                    <Text
                      style={[
                        styles.capPillText,
                        newTableCapacity === cap && styles.capPillTextActive,
                      ]}
                    >
                      {cap} Seats
                    </Text>
                  </TouchableOpacity>
                ))}
              </View>
            </View>

            {/* Section */}
            <View style={styles.formGroup}>
              <Text style={styles.formLabel}>Dining Section</Text>
              <View style={styles.sectionSelectGrid}>
                {['Main Hall', 'Terrace', 'Patio', 'Private Dining'].map((sec) => (
                  <TouchableOpacity
                    key={sec}
                    style={[
                      styles.sectionSelectPill,
                      newTableSection === sec && styles.sectionSelectPillActive,
                    ]}
                    onPress={() => setNewTableSection(sec)}
                  >
                    <Text
                      style={[
                        styles.sectionSelectText,
                        newTableSection === sec && styles.sectionSelectTextActive,
                      ]}
                    >
                      {sec}
                    </Text>
                  </TouchableOpacity>
                ))}
              </View>
            </View>

            {/* Action Buttons */}
            <View style={styles.modalBtnRow}>
              <TouchableOpacity
                style={styles.modalCancelBtn}
                onPress={() => setAddTableModalVisible(false)}
                disabled={addTableSubmitting}
              >
                <Text style={styles.modalCancelText}>Cancel</Text>
              </TouchableOpacity>
              <TouchableOpacity
                style={[styles.modalSubmitBtn, addTableSubmitting && { opacity: 0.6 }]}
                onPress={handleSaveAddTable}
                disabled={addTableSubmitting}
              >
                {addTableSubmitting ? (
                  <ActivityIndicator size="small" color="#FFFFFF" />
                ) : (
                  <>
                    <Feather name="plus" size={16} color="#FFFFFF" />
                    <Text style={styles.modalSubmitText}>Create Table</Text>
                  </>
                )}
              </TouchableOpacity>
            </View>
          </View>
        </KeyboardAvoidingView>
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
    paddingHorizontal: 8,
    paddingTop: 8,
    paddingBottom: 110,
  },
  tableCardContainer: {
    flex: 1,
    margin: 5,
    borderRadius: 22,
    backgroundColor: '#FFFFFF',
    shadowColor: '#5C381E',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.08,
    shadowRadius: 6,
    elevation: 2,
  },
  tableCardGradient: {
    flex: 1,
    borderRadius: 22,
    borderWidth: 1,
    borderColor: '#EED9C7',
    paddingVertical: 13,
    paddingHorizontal: 15,
    overflow: 'hidden',
    position: 'relative',
    minHeight: 104,
    justifyContent: 'center',
  },
  cornerSheen: {
    position: 'absolute',
    top: -28,
    right: -24,
    width: 115,
    height: 115,
    borderRadius: 58,
    backgroundColor: 'rgba(255, 255, 255, 0.45)',
  },
  statusDot: {
    position: 'absolute',
    top: 10,
    right: 12,
    width: 7,
    height: 7,
    borderRadius: 3.5,
  },
  cardMainRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  cardLeftCol: {
    flex: 1,
    justifyContent: 'center',
    paddingRight: 6,
  },
  tableNumText: {
    fontSize: 22,
    fontWeight: '800',
    color: '#332218',
    letterSpacing: -0.4,
    marginBottom: 5,
  },
  metaRow: {
    flexDirection: 'row',
    alignItems: 'center',
    marginBottom: 3,
  },
  metaIcon: {
    marginRight: 6,
  },
  metaText: {
    fontSize: 12.5,
    fontWeight: '600',
    color: '#332218',
    letterSpacing: -0.1,
  },
  arrowCircleBtn: {
    width: 38,
    height: 38,
    borderRadius: 19,
    backgroundColor: '#332218', // Our signature dark color
    alignItems: 'center',
    justifyContent: 'center',
    shadowColor: '#332218',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.22,
    shadowRadius: 3,
    elevation: 2,
  },
  tableCard: {
    flex: 1,
    margin: 5,
    borderRadius: 22,
    padding: SPACING.md,
    minHeight: 104,
    justifyContent: 'center',
  },
  cardTopRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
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
    position: 'relative',
    overflow: 'hidden',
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
  inputLabelRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 4,
  },
  inlineErrorText: {
    fontSize: 10,
    fontWeight: '700',
    color: COLORS.error,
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
  textInputError: {
    borderColor: COLORS.error,
    borderWidth: 1.5,
    backgroundColor: '#FEF2F2',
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
  timeSelectorInput: {
    borderWidth: 1,
    borderColor: COLORS.border,
    borderRadius: RADIUS.md,
    paddingHorizontal: SPACING.md,
    paddingVertical: 9,
    backgroundColor: COLORS.canvas,
    flexDirection: 'row',
    alignItems: 'center',
  },
  timeSelectorText: {
    fontSize: FONT_SIZES.sm,
    fontWeight: '700',
    color: COLORS.textPrimary,
  },
  quickTimeSection: {
    marginVertical: SPACING.xs,
  },
  quickTimeLabel: {
    fontSize: 11,
    fontWeight: '700',
    color: COLORS.textSecondary,
    marginBottom: 4,
  },
  quickTimeScroll: {
    gap: 6,
    paddingVertical: 2,
  },
  quickTimeChip: {
    paddingHorizontal: 10,
    paddingVertical: 5,
    borderRadius: RADIUS.pill,
    backgroundColor: COLORS.canvas,
    borderWidth: 1,
    borderColor: COLORS.border,
  },
  quickTimeChipActive: {
    backgroundColor: COLORS.primary,
    borderColor: COLORS.primary,
  },
  quickTimeChipText: {
    fontSize: 11,
    fontWeight: '700',
    color: COLORS.textSecondary,
  },
  quickTimeChipTextActive: {
    color: COLORS.textOnPrimary,
  },
  timePickerOverlay: {
    position: 'absolute',
    top: 0,
    left: 0,
    right: 0,
    bottom: 0,
    backgroundColor: 'rgba(28, 20, 16, 0.72)',
    justifyContent: 'center',
    alignItems: 'center',
    padding: SPACING.sm,
    zIndex: 999,
  },
  timePickerCard: {
    backgroundColor: COLORS.surface,
    borderRadius: RADIUS.xl,
    padding: SPACING.md,
    width: '100%',
    ...SHADOWS.card,
    borderWidth: 1,
    borderColor: COLORS.border,
  },
  timePickerHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: SPACING.sm,
  },
  timePickerTitle: {
    fontSize: FONT_SIZES.sm + 1,
    fontWeight: '800',
    color: COLORS.textPrimary,
  },
  timePickerCloseBtn: {
    padding: 4,
  },
  clockDisplayRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: COLORS.canvas,
    paddingVertical: 8,
    paddingHorizontal: 12,
    borderRadius: RADIUS.lg,
    marginBottom: SPACING.sm,
    gap: 8,
  },
  clockDigitBox: {
    alignItems: 'center',
    minWidth: 44,
  },
  clockDigitText: {
    fontSize: 22,
    fontWeight: '800',
    color: COLORS.primary,
    letterSpacing: 1,
  },
  clockDigitSub: {
    fontSize: 9,
    fontWeight: '700',
    color: COLORS.textSecondary,
    marginTop: -2,
  },
  clockColon: {
    fontSize: 20,
    fontWeight: '800',
    color: COLORS.primary,
    marginBottom: 8,
  },
  periodToggleBox: {
    flexDirection: 'row',
    backgroundColor: COLORS.surface,
    borderRadius: RADIUS.sm,
    padding: 2,
    marginLeft: 6,
    borderWidth: 1,
    borderColor: COLORS.border,
  },
  periodBtn: {
    paddingHorizontal: 8,
    paddingVertical: 4,
    borderRadius: RADIUS.sm - 2,
  },
  periodBtnActive: {
    backgroundColor: COLORS.primary,
  },
  periodBtnText: {
    fontSize: 11,
    fontWeight: '800',
    color: COLORS.textSecondary,
  },
  periodBtnTextActive: {
    color: COLORS.textOnPrimary,
  },
  pickerSectionLabel: {
    fontSize: 10,
    fontWeight: '800',
    textTransform: 'uppercase',
    letterSpacing: 0.5,
    color: COLORS.textSecondary,
    marginBottom: 6,
    marginTop: 2,
  },
  hoursGrid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 6,
    marginBottom: SPACING.sm,
    justifyContent: 'center',
  },
  hourChip: {
    width: 34,
    height: 34,
    borderRadius: 17,
    backgroundColor: COLORS.canvas,
    alignItems: 'center',
    justifyContent: 'center',
    borderWidth: 1,
    borderColor: COLORS.border,
  },
  hourChipActive: {
    backgroundColor: COLORS.primary,
    borderColor: COLORS.primary,
  },
  hourChipText: {
    fontSize: 12,
    fontWeight: '700',
    color: COLORS.textPrimary,
  },
  hourChipTextActive: {
    color: COLORS.textOnPrimary,
  },
  minutesGrid: {
    flexDirection: 'row',
    gap: 6,
    marginBottom: SPACING.sm,
  },
  minChip: {
    flex: 1,
    paddingVertical: 7,
    borderRadius: RADIUS.md,
    backgroundColor: COLORS.canvas,
    alignItems: 'center',
    justifyContent: 'center',
    borderWidth: 1,
    borderColor: COLORS.border,
  },
  minChipActive: {
    backgroundColor: COLORS.primary,
    borderColor: COLORS.primary,
  },
  minChipText: {
    fontSize: 12,
    fontWeight: '700',
    color: COLORS.textPrimary,
  },
  minChipTextActive: {
    color: COLORS.textOnPrimary,
  },
  timePickerActionRow: {
    flexDirection: 'row',
    gap: 8,
    marginTop: 4,
  },
  timePickerCancelBtn: {
    flex: 1,
    paddingVertical: 9,
    borderRadius: RADIUS.md,
    backgroundColor: COLORS.canvas,
    alignItems: 'center',
    justifyContent: 'center',
    borderWidth: 1,
    borderColor: COLORS.border,
  },
  timePickerCancelText: {
    fontSize: FONT_SIZES.xs + 1,
    fontWeight: '700',
    color: COLORS.textSecondary,
  },
  timePickerApplyBtn: {
    flex: 1.5,
    flexDirection: 'row',
    paddingVertical: 9,
    borderRadius: RADIUS.md,
    backgroundColor: COLORS.primary,
    alignItems: 'center',
    justifyContent: 'center',
    gap: 6,
  },
  timePickerApplyText: {
    fontSize: FONT_SIZES.xs + 1,
    fontWeight: '800',
    color: COLORS.textOnPrimary,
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
  addTableBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 5,
    backgroundColor: COLORS.primary,
    paddingHorizontal: 12,
    paddingVertical: 7,
    borderRadius: RADIUS.pill,
  },
  addTableBtnText: {
    color: '#FFFFFF',
    fontWeight: '700',
    fontSize: 12,
  },
  addTableCard: {
    backgroundColor: COLORS.surface,
    borderRadius: RADIUS.xl,
    padding: SPACING.lg,
    maxHeight: '90%',
  },
  addTableIconBadge: {
    width: 36,
    height: 36,
    borderRadius: 18,
    backgroundColor: COLORS.subtle,
    alignItems: 'center',
    justifyContent: 'center',
  },
  formErrorBanner: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    backgroundColor: '#FEE2E2',
    padding: 10,
    borderRadius: RADIUS.md,
    marginBottom: SPACING.sm,
  },
  formErrorText: {
    color: COLORS.error,
    fontSize: 12,
    fontWeight: '600',
    flex: 1,
  },
  formGroup: {
    marginBottom: SPACING.md,
  },
  formLabel: {
    fontSize: 12,
    fontWeight: '700',
    color: COLORS.textPrimary,
    marginBottom: 6,
  },
  formInput: {
    backgroundColor: COLORS.canvas,
    borderWidth: 1,
    borderColor: COLORS.border,
    borderRadius: RADIUS.md,
    paddingHorizontal: 12,
    paddingVertical: 10,
    fontSize: 14,
    color: COLORS.textPrimary,
  },
  capacityRow: {
    flexDirection: 'row',
    gap: 8,
    flexWrap: 'wrap',
  },
  capPill: {
    paddingHorizontal: 12,
    paddingVertical: 8,
    borderRadius: RADIUS.pill,
    borderWidth: 1,
    borderColor: COLORS.border,
    backgroundColor: COLORS.canvas,
  },
  capPillActive: {
    backgroundColor: COLORS.primary,
    borderColor: COLORS.primary,
  },
  capPillText: {
    fontSize: 12,
    fontWeight: '600',
    color: COLORS.textSecondary,
  },
  capPillTextActive: {
    color: '#FFFFFF',
    fontWeight: '700',
  },
  sectionSelectGrid: {
    flexDirection: 'row',
    gap: 8,
    flexWrap: 'wrap',
  },
  sectionSelectPill: {
    paddingHorizontal: 12,
    paddingVertical: 8,
    borderRadius: RADIUS.md,
    borderWidth: 1,
    borderColor: COLORS.border,
    backgroundColor: COLORS.canvas,
  },
  sectionSelectPillActive: {
    backgroundColor: '#EFF6FF',
    borderColor: COLORS.primary,
  },
  sectionSelectText: {
    fontSize: 12,
    fontWeight: '600',
    color: COLORS.textSecondary,
  },
  sectionSelectTextActive: {
    color: COLORS.primary,
    fontWeight: '700',
  },
  modalBtnRow: {
    flexDirection: 'row',
    justifyContent: 'flex-end',
    gap: 10,
    marginTop: SPACING.sm,
    paddingTop: SPACING.md,
    borderTopWidth: 1,
    borderTopColor: COLORS.borderSubtle,
  },
  modalCancelBtn: {
    paddingHorizontal: 16,
    paddingVertical: 10,
    borderRadius: RADIUS.md,
    borderWidth: 1,
    borderColor: COLORS.border,
  },
  modalCancelText: {
    fontSize: 13,
    fontWeight: '600',
    color: COLORS.textSecondary,
  },
  modalSubmitBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    paddingHorizontal: 18,
    paddingVertical: 10,
    borderRadius: RADIUS.md,
    backgroundColor: COLORS.primary,
  },
  modalSubmitText: {
    fontSize: 13,
    fontWeight: '700',
    color: '#FFFFFF',
  },
});
