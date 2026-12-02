import React, { useState, useEffect, useCallback, useMemo } from 'react';
import { createPortal } from 'react-dom';
import { useNavigate } from 'react-router-dom';
import {
  Grid,
  Users,
  MapPin,
  Clock,
  Plus,
  RefreshCw,
  ShoppingBag,
  ArrowRight,
  CheckCircle,
  AlertCircle,
  X,
  CreditCard,
  Coffee,
  Calendar,
  PlusCircle,
  ArrowRightLeft,
  XCircle,
  Check,
  ChevronDown,
} from 'lucide-react';
import { cafeService } from '../services/cafeService';
import { CafeTable } from '../types';
import { useToast } from '../context/ToastContext';
import { useAuth } from '../context/AuthContext';
import { useTenant } from '../hooks/useTenant';
import { useCafeLanguage } from './useCafeLanguage';
import { CafePageHeader } from './components/CafePageHeader';
import { useRealTimeSync } from '../services/realTimeSyncService';
import './TableLayout.css';

// Status colors matching cafe-mobile-app / cafeTheme.ts
const TABLE_STATUS_COLOR: Record<string, { bg: string; text: string; border: string }> = {
  AVAILABLE: { bg: '#EDF5EE', text: '#218653', border: '#CCE6D1' },
  OCCUPIED: { bg: '#FAF0E4', text: '#8C5B3D', border: '#E8CFB8' },
  RESERVED: { bg: '#EFF6FF', text: '#2563EB', border: '#BFDBFE' },
  BILLING: { bg: '#FDF0EE', text: '#C74646', border: '#F8CAC4' },
  CLEANING: { bg: '#F3F4F6', text: '#6B7280', border: '#E5E7EB' },
  OUT_OF_SERVICE: { bg: '#F3F4F6', text: '#6B7280', border: '#E5E7EB' },
};

export const TableLayout: React.FC = () => {
  const navigate = useNavigate();
  const { showToast } = useToast();
  const { t: dict } = useCafeLanguage();
  const businessId = useTenant();
  const { user, selectedBranchId } = useAuth();

  const effectiveBranchId = useMemo(() => {
    if (selectedBranchId != null) return Number(selectedBranchId);
    if (user?.branchId != null) return Number(user.branchId);
    return undefined;
  }, [user?.branchId, selectedBranchId]);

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
  const [reserveTime, setReserveTime] = useState('07:30 PM');
  const [guestNameError, setGuestNameError] = useState<string | null>(null);
  const [guestPhoneError, setGuestPhoneError] = useState<string | null>(null);
  const [reserveTimeError, setReserveTimeError] = useState<string | null>(null);

  // Time Picker State
  const [timePickerVisible, setTimePickerVisible] = useState(false);
  const [selectedHour, setSelectedHour] = useState('07');
  const [selectedMinute, setSelectedMinute] = useState('30');
  const [selectedPeriod, setSelectedPeriod] = useState<'AM' | 'PM'>('PM');

  // Transfer Modal State
  const [transferModalVisible, setTransferModalVisible] = useState(false);
  const [transferTargetId, setTransferTargetId] = useState<number | null>(null);

  // Add Table Modal State
  const [addTableModalVisible, setAddTableModalVisible] = useState(false);
  const [newTableNumber, setNewTableNumber] = useState('');
  const [newTableCapacity, setNewTableCapacity] = useState('4');
  const [newTableSection, setNewTableSection] = useState('Main Hall');
  const [isCustomSection, setIsCustomSection] = useState(false);
  const [customSectionText, setCustomSectionText] = useState('');
  const [addTableSubmitting, setAddTableSubmitting] = useState(false);
  const [addTableError, setAddTableError] = useState<string | null>(null);

  // Load Tables
  const loadTables = useCallback(async () => {
    try {
      const data = await cafeService.getTables(businessId, undefined, effectiveBranchId);
      if (Array.isArray(data)) {
        const sanitized = data.map((t) => (t.status === 'CLEANING' ? { ...t, status: 'AVAILABLE' as const } : t));
        setTables(sanitized);
      }
    } catch (e: any) {
      console.warn('Load tables failed:', e);
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  }, [businessId, effectiveBranchId]);

  useEffect(() => {
    loadTables();

    const handleUpdate = () => {
      loadTables();
    };
    window.addEventListener('cafe_data_updated', handleUpdate);

    return () => {
      window.removeEventListener('cafe_data_updated', handleUpdate);
    };
  }, [loadTables]);

  useRealTimeSync(
    ['TABLE_UPDATED', 'TABLES_SEEDED', 'ORDER_CREATED', 'ORDER_UPDATED', 'KOT_CREATED', 'KOT_UPDATED', 'BILL_CREATED', 'BILL_UPDATED', 'PAYMENT_RECORDED', 'SETTINGS_UPDATED', 'BRANCH_UPDATED'],
    () => {
      loadTables();
    },
    [loadTables]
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
    const available = tables.filter((t) => t.status === 'AVAILABLE' || t.status === 'CLEANING').length;
    const occupied = tables.filter((t) => t.status === 'OCCUPIED' || t.status === 'BILLING' || t.status === 'BILLED').length;
    const reserved = tables.filter((t) => t.status === 'RESERVED').length;
    return { available, occupied, reserved };
  }, [tables]);

  const handleTableTap = (table: CafeTable) => {
    setActiveActionTable(table);
    setActionSheetVisible(true);
  };

  // Quick Time Slots generator matching mobile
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

  // Open Add Table Modal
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
    setIsCustomSection(false);
    setCustomSectionText('');
    setAddTableError(null);
    setAddTableModalVisible(true);
  };

  // Save Add Table
  const handleSaveAddTable = async () => {
    const cleanNum = newTableNumber.trim();
    if (!cleanNum) {
      setAddTableError('Table number is required (e.g. T-11)');
      showToast('warning', 'Please enter a table number.');
      return;
    }
    const exists = tables.some((t) => t.tableNumber?.toUpperCase() === cleanNum.toUpperCase());
    if (exists) {
      setAddTableError(`Table "${cleanNum}" already exists.`);
      showToast('warning', `Table "${cleanNum}" already exists.`);
      return;
    }
    const cap = parseInt(newTableCapacity, 10);
    if (isNaN(cap) || cap < 1 || cap > 50) {
      setAddTableError('Capacity must be between 1 and 50 seats.');
      showToast('warning', 'Please enter a valid seating capacity (1-50).');
      return;
    }

    const finalSection = (isCustomSection ? customSectionText.trim() : newTableSection.trim()) || 'Main Hall';

    setAddTableSubmitting(true);
    setAddTableError(null);
    try {
      await cafeService.createTable({
        businessId,
        branchId: effectiveBranchId,
        tableNumber: cleanNum,
        seatingCapacity: cap,
        section: finalSection,
        status: 'AVAILABLE',
      });
      showToast('success', `Table ${cleanNum} added successfully`);
      setAddTableModalVisible(false);
      await loadTables();
    } catch (err: any) {
      setAddTableError(err?.message || 'Failed to create table');
      showToast('error', 'Failed to create table');
    } finally {
      setAddTableSubmitting(false);
    }
  };

  // Submit Reservation
  const submitReservation = async () => {
    if (!targetTable) {
      showToast('warning', 'Please select a table to reserve.');
      return;
    }

    const trimmedName = guestName.trim();
    if (!trimmedName) {
      setGuestNameError('Guest name is required');
      showToast('warning', 'Please enter guest name.');
      return;
    }
    if (trimmedName.length < 2) {
      setGuestNameError('Name must be at least 2 characters');
      showToast('warning', 'Guest name must be at least 2 characters.');
      return;
    }
    if (!/^[a-zA-Z\s]+$/.test(trimmedName)) {
      setGuestNameError('Name can only contain letters and spaces');
      showToast('warning', 'Please enter a valid guest name (letters only).');
      return;
    }
    setGuestNameError(null);

    const cleanPhone = guestPhone.replace(/\D/g, '');
    if (!cleanPhone) {
      setGuestPhoneError('Contact phone number is required');
      showToast('warning', 'Please enter customer phone number.');
      return;
    }
    if (cleanPhone.length !== 10) {
      setGuestPhoneError('Must be a 10-digit mobile number');
      showToast('warning', 'Phone number must be exactly 10 digits.');
      return;
    }
    if (!/^[6-9]\d{9}$/.test(cleanPhone)) {
      setGuestPhoneError('Must start with 6, 7, 8, or 9');
      showToast('warning', 'Mobile number must start with 6, 7, 8, or 9.');
      return;
    }
    setGuestPhoneError(null);

    const guests = parseInt(guestCount, 10);
    if (isNaN(guests) || guests < 1 || guests > 50) {
      showToast('warning', 'Guest count must be between 1 and 50.');
      return;
    }
    const trimmedTime = reserveTime.trim();
    if (!trimmedTime) {
      setReserveTimeError('Reservation time is required');
      showToast('warning', 'Please select a reservation time.');
      return;
    }
    const is24Hr = /^([01]?[0-9]|2[0-3]):[0-5][0-9]$/.test(trimmedTime);
    const is12Hr = /^(0?[1-9]|1[0-2]):[0-5][0-9]\s*(AM|PM)?$/i.test(trimmedTime);
    if (!is24Hr && !is12Hr) {
      setReserveTimeError('Invalid time format (e.g. 07:30 PM)');
      showToast('warning', 'Please select a valid reservation time.');
      return;
    }
    setReserveTimeError(null);

    try {
      await cafeService.updateTableStatus(targetTable.id, 'RESERVED', {
        note: `Reserved for ${trimmedName} (${cleanPhone}) at ${reserveTime}`,
        guests,
        time: reserveTime,
      });
      showToast('success', `Table ${targetTable.tableNumber} reserved for ${trimmedName}`);
      setReserveModalVisible(false);
      setTimePickerVisible(false);
      setGuestName('');
      setGuestPhone('');
      setGuestNameError(null);
      setGuestPhoneError(null);
      setReserveTimeError(null);
      loadTables();
    } catch (e: any) {
      showToast('error', e.message || 'Reservation Failed');
    }
  };

  // Submit Transfer
  const submitTransfer = async () => {
    if (!targetTable || !transferTargetId) {
      showToast('warning', 'Please select destination table.');
      return;
    }

    try {
      await cafeService.transferTable(targetTable.id, transferTargetId);
      showToast('success', `Table ${targetTable.tableNumber} transferred`);
      setTransferModalVisible(false);
      setTransferTargetId(null);
      loadTables();
    } catch (e: any) {
      showToast('error', e.message || 'Transfer Failed');
    }
  };

  return (
    <div className="cafe-mobile-tables-container">
      {/* 1. Page Header Box */}
      <CafePageHeader
        title={dict.tables?.title || 'Table Floor & Seating Layout'}
        subtitle={`${tables.length} Tables • ${counts.occupied} Occupied • ${counts.available} Available`}
        actions={
          <>
            <button
              type="button"
              onClick={onRefresh}
              disabled={refreshing}
              className="cafe-btn cafe-btn--icon"
              title={refreshing ? (dict.common?.loading || 'Refreshing...') : (dict.common?.refresh || 'Refresh')}
              aria-label="Refresh Tables"
            >
              <RefreshCw size={16} className={refreshing ? 'animate-spin' : ''} />
            </button>
            <button
              type="button"
              onClick={handleOpenAddTable}
              className="cafe-btn cafe-btn--primary"
              aria-label="Add table"
              style={{ height: '36px' }}
            >
              <Plus size={16} />
              <span>{dict.tables?.addTableBtn?.replace(/^\+\s*/, '') || 'Add Table'}</span>
            </button>
          </>
        }
      />

      {/* 2. SECTION FILTER PILLS */}
      <div className="cafe-mobile-section-bar">
        {sections.map((sec) => (
          <button
            key={sec}
            type="button"
            className={`cafe-mobile-sec-pill ${selectedSection === sec ? 'active' : ''}`}
            onClick={() => setSelectedSection(sec)}
          >
            {sec === 'ALL' ? 'All' : sec}
          </button>
        ))}
      </div>

      {/* 3. TABLES GRID */}
      {loading ? (
        <div className="cafe-mobile-grid-content">
          {[1, 2, 3, 4, 5, 6].map((k) => (
            <div
              key={k}
              className="cafe-mobile-table-card"
              style={{
                borderColor: '#EEDFCF',
                opacity: 0.6,
                backgroundColor: '#FFFFFF',
              }}
            >
              <div style={{ display: 'flex', justifyContent: 'space-between' }}>
                <div style={{ width: '60px', height: '22px', backgroundColor: '#F3F4F6', borderRadius: '6px' }} />
                <div style={{ width: '75px', height: '20px', backgroundColor: '#F3F4F6', borderRadius: '9999px' }} />
              </div>
              <div style={{ width: '120px', height: '16px', backgroundColor: '#F3F4F6', borderRadius: '4px', margin: '14px 0' }} />
              <div style={{ width: '90px', height: '22px', backgroundColor: '#F3F4F6', borderRadius: '6px' }} />
            </div>
          ))}
        </div>
      ) : filteredTables.length === 0 ? (
        <div
          style={{
            flex: 1,
            display: 'flex',
            flexDirection: 'column',
            alignItems: 'center',
            justifyContent: 'center',
            padding: '60px 20px',
            textAlign: 'center',
            background: 'rgba(255, 255, 255, 0.6)',
            borderRadius: '16px',
            border: '1px dashed #EEDFCF',
            margin: '20px 0',
          }}
        >
          <div
            style={{
              width: '64px',
              height: '64px',
              borderRadius: '50%',
              backgroundColor: '#FDF7F2',
              border: '1px solid #EEDFCF',
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center',
              marginBottom: '16px',
            }}
          >
            <Grid size={32} color="#934B2D" style={{ opacity: 0.85 }} />
          </div>
          <h3 style={{ fontSize: '1.15rem', fontWeight: 700, margin: '0 0 6px', color: '#332218' }}>
            {selectedSection !== 'ALL' ? `No tables found in ${selectedSection}` : 'No tables found'}
          </h3>
          <p style={{ fontSize: '0.85rem', color: '#7B6252', margin: '0 0 20px', maxWidth: '320px' }}>
            {selectedSection !== 'ALL'
              ? 'Try selecting a different dining section or add a new table to this section.'
              : 'Add tables to start taking orders and managing seating arrangements.'}
          </p>
          <div style={{ display: 'flex', gap: '10px', alignItems: 'center', flexWrap: 'wrap', justifyContent: 'center' }}>
            <button
              type="button"
              className="cafe-mobile-btn-secondary"
              onClick={loadTables}
              style={{
                width: 'auto',
                display: 'inline-flex',
                alignItems: 'center',
                gap: '8px',
                padding: '9px 18px',
                borderRadius: '10px',
                fontWeight: 600,
                fontSize: '0.88rem',
              }}
            >
              <RefreshCw size={15} />
              <span>Reload Floor</span>
            </button>
            <button
              type="button"
              className="cafe-mobile-btn-primary"
              onClick={handleOpenAddTable}
              style={{
                width: 'auto',
                display: 'inline-flex',
                alignItems: 'center',
                gap: '8px',
                padding: '9px 18px',
                borderRadius: '10px',
                fontWeight: 600,
                fontSize: '0.88rem',
              }}
            >
              <Plus size={15} />
              <span>Add Table</span>
            </button>
          </div>
        </div>
      ) : (
        <div className="cafe-mobile-grid-content">
          {filteredTables.map((table) => {
            const displayStatus = table.status === 'CLEANING' ? 'AVAILABLE' : table.status;
            const statusKey = displayStatus || 'AVAILABLE';
            const meta = TABLE_STATUS_COLOR[statusKey] || TABLE_STATUS_COLOR.AVAILABLE;
            const isOccupied = statusKey === 'OCCUPIED' || statusKey === 'BILLING' || statusKey === 'BILLED';

            return (
              <div
                key={table.id}
                className="cafe-mobile-table-card"
                style={{ borderColor: meta.border }}
                onClick={() => handleTableTap(table.status === 'CLEANING' ? { ...table, status: 'AVAILABLE' } : table)}
              >
                {/* Top Row: Table number & Status Badge */}
                <div className="cafe-mobile-card-top">
                  <span className="cafe-mobile-table-num">{table.tableNumber}</span>
                  <div className="cafe-mobile-badge-pill" style={{ backgroundColor: meta.bg, color: meta.text }}>
                    {isOccupied && <span className="cafe-mobile-pulse-dot" />}
                    <span>{statusKey}</span>
                  </div>
                </div>

                {/* Mid Row: Seats & Section */}
                <div className="cafe-mobile-card-mid">
                  <div className="cafe-mobile-meta-row">
                    <Users size={13} color="#7B6252" />
                    <span>{table.seatingCapacity} Seats</span>
                  </div>
                  <div className="cafe-mobile-meta-row">
                    <MapPin size={13} color="#7B6252" />
                    <span>{table.section || 'Main Hall'}</span>
                  </div>
                </div>

                {/* Bottom Row: Dynamic pill / Take Order */}
                <div className="cafe-mobile-card-bottom">
                  {isOccupied && table.currentOrderNumber ? (
                    <div className="cafe-mobile-order-pill">
                      <ShoppingBag size={11} color="#8C5B3D" />
                      <span>{table.currentOrderNumber}</span>
                    </div>
                  ) : table.status === 'RESERVED' ? (
                    <div className="cafe-mobile-order-pill reserved">
                      <Clock size={11} color="#2563EB" />
                      <span>{table.time ? `@ ${table.time}` : 'Reserved'}</span>
                    </div>
                  ) : (
                    <button
                      type="button"
                      className="cafe-mobile-tap-action"
                      onClick={(e) => {
                        e.stopPropagation();
                        navigate(`/cafe/pos?table=${encodeURIComponent(table.tableNumber)}`);
                      }}
                    >
                      <span>Take Order</span>
                      <ArrowRight size={12} color="#C18553" />
                    </button>
                  )}
                </div>
              </div>
            );
          })}
        </div>
      )}

      {/* 4. MODERN CAFE TABLE ACTION BOTTOM SHEET (Modal on Web) */}
      {actionSheetVisible && activeActionTable && (
        <div
          className="cafe-mobile-sheet-overlay"
          onClick={() => setActionSheetVisible(false)}
        >
          <div
            className="cafe-mobile-sheet-container"
            onClick={(e) => e.stopPropagation()}
          >
            {/* Grab Handle */}
            <div className="cafe-mobile-sheet-grab" />

            {/* Header */}
            <div className="cafe-mobile-sheet-header">
              <div className="cafe-mobile-sheet-header-left">
                <div className="cafe-mobile-sheet-icon-badge">
                  <Grid size={20} color="#FFFFFF" />
                </div>
                <div style={{ flex: 1 }}>
                  <div className="cafe-mobile-sheet-title-row">
                    <h2 className="cafe-mobile-sheet-title">Table {activeActionTable.tableNumber}</h2>
                    <div
                      className="cafe-mobile-badge-pill"
                      style={{
                        backgroundColor: (TABLE_STATUS_COLOR[activeActionTable.status === 'CLEANING' ? 'AVAILABLE' : activeActionTable.status] || TABLE_STATUS_COLOR.AVAILABLE).bg,
                        color: (TABLE_STATUS_COLOR[activeActionTable.status === 'CLEANING' ? 'AVAILABLE' : activeActionTable.status] || TABLE_STATUS_COLOR.AVAILABLE).text,
                      }}
                    >
                      <span>{activeActionTable.status === 'CLEANING' ? 'AVAILABLE' : activeActionTable.status}</span>
                    </div>
                  </div>

                  {/* Meta Chips */}
                  <div className="cafe-mobile-sheet-meta-row">
                    <div className="cafe-mobile-sheet-meta-chip">
                      <Users size={12} color="#7B6252" />
                      <span>{activeActionTable.seatingCapacity} Seats</span>
                    </div>
                    <div className="cafe-mobile-sheet-meta-chip">
                      <MapPin size={12} color="#7B6252" />
                      <span>{activeActionTable.section || 'Main Hall'}</span>
                    </div>
                  </div>
                </div>
              </div>

              <button
                type="button"
                className="cafe-mobile-sheet-close-btn"
                onClick={() => setActionSheetVisible(false)}
              >
                <X size={18} />
              </button>
            </div>

            {/* Status-specific context & actions */}
            {(activeActionTable.status === 'AVAILABLE' || activeActionTable.status === 'CLEANING') && (
              <div className="cafe-mobile-sheet-body">
                <div className="cafe-mobile-sheet-actions-stack">
                  <button
                    type="button"
                    className="cafe-mobile-btn-primary"
                    onClick={() => {
                      setActionSheetVisible(false);
                      navigate(`/cafe/pos?table=${encodeURIComponent(activeActionTable.tableNumber)}`);
                    }}
                  >
                    <Coffee size={18} color="#FFFFFF" />
                    <span>Take Order (Live POS)</span>
                  </button>

                  <button
                    type="button"
                    className="cafe-mobile-btn-secondary"
                    onClick={() => {
                      setActionSheetVisible(false);
                      setTargetTable(activeActionTable);
                      setGuestName('');
                      setGuestPhone('');
                      setGuestNameError(null);
                      setGuestPhoneError(null);
                      setReserveTimeError(null);
                      setTimePickerVisible(false);
                      setReserveModalVisible(true);
                    }}
                  >
                    <Calendar size={18} color="#C18553" />
                    <span>Reserve Table</span>
                  </button>
                </div>
              </div>
            )}

            {(activeActionTable.status === 'OCCUPIED' || activeActionTable.status === 'BILLING' || activeActionTable.status === 'BILLED') && (
              <div className="cafe-mobile-sheet-body">
                <div
                  className="cafe-mobile-sheet-info-box"
                  style={{ backgroundColor: '#FFF6ED', borderColor: '#FDE4CE' }}
                >
                  <ShoppingBag size={16} color="#C18553" style={{ flexShrink: 0, marginTop: 2 }} />
                  <div style={{ flex: 1 }}>
                    <h4 className="cafe-mobile-sheet-info-title" style={{ color: '#C18553' }}>
                      {activeActionTable.currentOrderNumber
                        ? `Active Order: ${activeActionTable.currentOrderNumber}`
                        : 'Active Dining Order'}
                    </h4>
                    <p className="cafe-mobile-sheet-info-text">
                      {activeActionTable.guests ? `${activeActionTable.guests} guests seated` : 'Dine-in order active'}
                    </p>
                  </div>
                </div>

                <div className="cafe-mobile-sheet-actions-stack">
                  <button
                    type="button"
                    className="cafe-mobile-btn-primary"
                    onClick={() => {
                      setActionSheetVisible(false);
                      navigate(`/cafe/pos?table=${encodeURIComponent(activeActionTable.tableNumber)}`);
                    }}
                  >
                    <PlusCircle size={18} color="#FFFFFF" />
                    <span>View / Add Items (POS)</span>
                  </button>

                  <div style={{ display: 'flex', gap: '10px' }}>
                    <button
                      type="button"
                      className="cafe-mobile-btn-secondary"
                      style={{ flex: 1 }}
                      onClick={() => {
                        setActionSheetVisible(false);
                        setTargetTable(activeActionTable);
                        setTransferModalVisible(true);
                      }}
                    >
                      <ArrowRightLeft size={16} color="#C18553" />
                      <span>Transfer Table</span>
                    </button>

                    <button
                      type="button"
                      className="cafe-mobile-btn-secondary cafe-mobile-btn-success"
                      style={{ flex: 1 }}
                      onClick={() => {
                        setActionSheetVisible(false);
                        navigate(`/cafe/payments?table=${encodeURIComponent(activeActionTable.tableNumber)}`);
                      }}
                    >
                      <CreditCard size={16} color="#218653" />
                      <span>Settle Bill</span>
                    </button>
                  </div>
                </div>
              </div>
            )}

            {activeActionTable.status === 'RESERVED' && (
              <div className="cafe-mobile-sheet-body">
                <div
                  className="cafe-mobile-sheet-info-box"
                  style={{ backgroundColor: '#EFF6FF', borderColor: '#BFDBFE' }}
                >
                  <Clock size={16} color="#2563EB" style={{ flexShrink: 0, marginTop: 2 }} />
                  <div style={{ flex: 1 }}>
                    <h4 className="cafe-mobile-sheet-info-title" style={{ color: '#2563EB' }}>
                      Reserved for {activeActionTable.note || 'Guest'}
                    </h4>
                    <p className="cafe-mobile-sheet-info-text">
                      Guests: {activeActionTable.guests || 2} • {activeActionTable.time ? `Arrival Time: ${activeActionTable.time}` : 'Table on hold'}
                    </p>
                  </div>
                </div>

                <div className="cafe-mobile-sheet-actions-stack">
                  <button
                    type="button"
                    className="cafe-mobile-btn-primary"
                    onClick={() => {
                      setActionSheetVisible(false);
                      navigate(`/cafe/pos?table=${encodeURIComponent(activeActionTable.tableNumber)}`);
                    }}
                  >
                    <CheckCircle size={18} color="#FFFFFF" />
                    <span>Seat Guests & Take Order</span>
                  </button>

                  <button
                    type="button"
                    className="cafe-mobile-btn-secondary cafe-mobile-btn-danger"
                    onClick={async () => {
                      setActionSheetVisible(false);
                      await cafeService.updateTableStatus(activeActionTable.id, 'AVAILABLE', { note: '' });
                      showToast('success', `Reservation released for Table ${activeActionTable.tableNumber}`);
                      loadTables();
                    }}
                  >
                    <XCircle size={18} color="#C74646" />
                    <span>Release Reservation</span>
                  </button>
                </div>
              </div>
            )}
          </div>
        </div>
      )}

      {/* 5. RESERVE TABLE MODAL */}
      {reserveModalVisible &&
        createPortal(
          <div
            className="cafe-mobile-modal-overlay"
            style={{
              position: 'fixed',
              top: 0,
              left: 0,
              right: 0,
              bottom: 0,
              width: '100vw',
              height: '100vh',
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center',
              zIndex: 99999,
              backgroundColor: 'rgba(40, 24, 16, 0.55)',
              backdropFilter: 'blur(3px)',
              padding: '16px',
              boxSizing: 'border-box',
            }}
            onClick={(e) => {
              if (e.target === e.currentTarget) {
                setReserveModalVisible(false);
                setTimePickerVisible(false);
              }
            }}
          >
            <div
              className="cafe-mobile-modal-box"
              style={{
                margin: 'auto',
                maxHeight: '90vh',
                overflowY: 'auto',
                position: 'relative',
              }}
              onClick={(e) => e.stopPropagation()}
            >
            <div className="cafe-mobile-modal-header">
              <div>
                <h3 className="cafe-mobile-modal-title">Reserve Table {targetTable?.tableNumber}</h3>
                <p className="cafe-mobile-modal-subtitle">
                  {targetTable?.seatingCapacity} seats • {targetTable?.section}
                </p>
              </div>
              <button
                type="button"
                className="cafe-mobile-sheet-close-btn"
                onClick={() => {
                  setReserveModalVisible(false);
                  setTimePickerVisible(false);
                  setGuestNameError(null);
                  setGuestPhoneError(null);
                  setReserveTimeError(null);
                }}
              >
                <X size={18} />
              </button>
            </div>

            {/* Guest Name */}
            <div className="cafe-mobile-input-group">
              <div className="cafe-mobile-label-row">
                <label className="cafe-mobile-label">Guest Name *</label>
                {guestNameError && <span className="cafe-mobile-error-text">{guestNameError}</span>}
              </div>
              <input
                type="text"
                className={`cafe-mobile-input ${guestNameError ? 'error' : ''}`}
                placeholder="e.g. Rahul Sharma"
                value={guestName}
                onChange={(e) => {
                  const lettersOnly = e.target.value.replace(/[^a-zA-Z\s]/g, '');
                  setGuestName(lettersOnly);
                  if (guestNameError && lettersOnly.trim().length >= 2) {
                    setGuestNameError(null);
                  }
                }}
              />
            </div>

            {/* Contact Phone */}
            <div className="cafe-mobile-input-group">
              <div className="cafe-mobile-label-row">
                <label className="cafe-mobile-label">Contact Phone *</label>
                {guestPhoneError && <span className="cafe-mobile-error-text">{guestPhoneError}</span>}
              </div>
              <input
                type="tel"
                maxLength={10}
                className={`cafe-mobile-input ${guestPhoneError ? 'error' : ''}`}
                placeholder="10-digit mobile number"
                value={guestPhone}
                onChange={(e) => {
                  const cleaned = e.target.value.replace(/\D/g, '').slice(0, 10);
                  setGuestPhone(cleaned);
                  if (guestPhoneError && cleaned.length === 10 && /^[6-9]\d{9}$/.test(cleaned)) {
                    setGuestPhoneError(null);
                  }
                }}
              />
            </div>

            {/* Row: Guests & Time */}
            <div style={{ display: 'flex', gap: '10px' }}>
              <div className="cafe-mobile-input-group" style={{ flex: 1 }}>
                <label className="cafe-mobile-label">Guests *</label>
                <input
                  type="text"
                  maxLength={2}
                  className="cafe-mobile-input"
                  value={guestCount}
                  onChange={(e) => setGuestCount(e.target.value.replace(/\D/g, ''))}
                />
              </div>

              <div className="cafe-mobile-input-group" style={{ flex: 1.4 }}>
                <div className="cafe-mobile-label-row">
                  <label className="cafe-mobile-label">Time *</label>
                  {reserveTimeError && <span className="cafe-mobile-error-text">{reserveTimeError}</span>}
                </div>
                <div
                  className={`cafe-mobile-time-selector ${reserveTimeError ? 'error' : ''}`}
                  onClick={() => {
                    syncTimePicker(reserveTime);
                    setTimePickerVisible(true);
                  }}
                >
                  <div style={{ display: 'flex', alignItems: 'center', gap: '6px' }}>
                    <Clock size={15} color="#C18553" />
                    <span style={{ fontSize: '13px', fontWeight: 700, color: '#332218' }}>
                      {reserveTime || 'Select Time'}
                    </span>
                  </div>
                  <ChevronDown size={14} color="#7B6252" />
                </div>
              </div>
            </div>

            {/* Quick Time Slots */}
            <div className="cafe-mobile-quick-slots">
              <label className="cafe-mobile-label" style={{ display: 'block', marginBottom: '6px' }}>
                Quick Slots:
              </label>
              <div className="cafe-mobile-quick-scroll">
                {quickTimeSlots.map((slot) => {
                  const isSelected = reserveTime === slot.value;
                  return (
                    <button
                      key={slot.label}
                      type="button"
                      className={`cafe-mobile-time-chip ${isSelected ? 'active' : ''}`}
                      onClick={() => {
                        setReserveTime(slot.value);
                        setReserveTimeError(null);
                      }}
                    >
                      {slot.label}
                    </button>
                  );
                })}
              </div>
            </div>

            <button
              type="button"
              className="cafe-mobile-btn-primary"
              onClick={submitReservation}
            >
              Confirm Reservation
            </button>

            {/* Embedded Digital Time Picker Dialog */}
            {timePickerVisible && (
              <div className="cafe-mobile-time-dialog">
                <div className="cafe-mobile-time-card">
                  <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '10px' }}>
                    <div style={{ display: 'flex', alignItems: 'center', gap: '6px' }}>
                      <Clock size={16} color="#C18553" />
                      <span style={{ fontSize: '14px', fontWeight: 800 }}>Select Time</span>
                    </div>
                    <button
                      type="button"
                      style={{ background: 'none', border: 'none', cursor: 'pointer' }}
                      onClick={() => setTimePickerVisible(false)}
                    >
                      <X size={16} />
                    </button>
                  </div>

                  {/* Digital Clock Box */}
                  <div className="cafe-mobile-clock-row">
                    <div style={{ textAlign: 'center', minWidth: '40px' }}>
                      <div className="cafe-mobile-clock-digit">{selectedHour}</div>
                      <div style={{ fontSize: '9px', fontWeight: 700, color: '#7B6252' }}>HR</div>
                    </div>
                    <span style={{ fontSize: '20px', fontWeight: 800, color: '#C18553', marginBottom: '8px' }}>:</span>
                    <div style={{ textAlign: 'center', minWidth: '40px' }}>
                      <div className="cafe-mobile-clock-digit">{selectedMinute}</div>
                      <div style={{ fontSize: '9px', fontWeight: 700, color: '#7B6252' }}>MIN</div>
                    </div>

                    <div className="cafe-mobile-period-toggle">
                      <button
                        type="button"
                        className={`cafe-mobile-period-btn ${selectedPeriod === 'AM' ? 'active' : ''}`}
                        onClick={() => setSelectedPeriod('AM')}
                      >
                        AM
                      </button>
                      <button
                        type="button"
                        className={`cafe-mobile-period-btn ${selectedPeriod === 'PM' ? 'active' : ''}`}
                        onClick={() => setSelectedPeriod('PM')}
                      >
                        PM
                      </button>
                    </div>
                  </div>

                  {/* Hours Grid */}
                  <div style={{ fontSize: '10px', fontWeight: 800, textTransform: 'uppercase', color: '#7B6252', marginBottom: '6px' }}>
                    Select Hour
                  </div>
                  <div className="cafe-mobile-hours-grid">
                    {['01', '02', '03', '04', '05', '06', '07', '08', '09', '10', '11', '12'].map((h) => (
                      <button
                        key={h}
                        type="button"
                        className={`cafe-mobile-hour-chip ${selectedHour === h ? 'active' : ''}`}
                        onClick={() => setSelectedHour(h)}
                      >
                        {parseInt(h, 10)}
                      </button>
                    ))}
                  </div>

                  {/* Minutes Grid */}
                  <div style={{ fontSize: '10px', fontWeight: 800, textTransform: 'uppercase', color: '#7B6252', marginBottom: '6px' }}>
                    Select Minutes
                  </div>
                  <div className="cafe-mobile-minutes-grid">
                    {['00', '15', '30', '45'].map((m) => (
                      <button
                        key={m}
                        type="button"
                        className={`cafe-mobile-min-chip ${selectedMinute === m ? 'active' : ''}`}
                        onClick={() => setSelectedMinute(m)}
                      >
                        :{m}
                      </button>
                    ))}
                  </div>

                  {/* Action buttons */}
                  <div style={{ display: 'flex', gap: '8px' }}>
                    <button
                      type="button"
                      className="cafe-mobile-btn-secondary"
                      style={{ flex: 1, padding: '9px' }}
                      onClick={() => setTimePickerVisible(false)}
                    >
                      Cancel
                    </button>
                    <button
                      type="button"
                      className="cafe-mobile-btn-primary"
                      style={{ flex: 1.5, padding: '9px' }}
                      onClick={() => {
                        const formatted = `${selectedHour}:${selectedMinute} ${selectedPeriod}`;
                        setReserveTime(formatted);
                        setReserveTimeError(null);
                        setTimePickerVisible(false);
                      }}
                    >
                      <Check size={16} />
                      <span>Confirm Time</span>
                    </button>
                  </div>
                </div>
              </div>
            )}
          </div>
        </div>,
        document.body
      )}

      {/* 6. TRANSFER TABLE MODAL */}
      {transferModalVisible &&
        createPortal(
          <div
            className="cafe-mobile-modal-overlay"
            style={{
              position: 'fixed',
              top: 0,
              left: 0,
              right: 0,
              bottom: 0,
              width: '100vw',
              height: '100vh',
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center',
              zIndex: 99999,
              backgroundColor: 'rgba(40, 24, 16, 0.55)',
              backdropFilter: 'blur(3px)',
              padding: '16px',
              boxSizing: 'border-box',
            }}
            onClick={(e) => {
              if (e.target === e.currentTarget) {
                setTransferModalVisible(false);
              }
            }}
          >
            <div
              className="cafe-mobile-modal-box"
              style={{
                margin: 'auto',
                maxHeight: '90vh',
                overflowY: 'auto',
                position: 'relative',
              }}
              onClick={(e) => e.stopPropagation()}
            >
            <div className="cafe-mobile-modal-header">
              <div>
                <h3 className="cafe-mobile-modal-title">Transfer {targetTable?.tableNumber}</h3>
                <p className="cafe-mobile-modal-subtitle">Move active order to another empty table</p>
              </div>
              <button
                type="button"
                className="cafe-mobile-sheet-close-btn"
                onClick={() => setTransferModalVisible(false)}
              >
                <X size={18} />
              </button>
            </div>

            <label className="cafe-mobile-label" style={{ display: 'block', marginBottom: '8px' }}>
              Select Destination Table:
            </label>
            <div style={{ maxHeight: '200px', overflowY: 'auto', marginBottom: '14px' }}>
              {tables
                .filter((t) => t.id !== targetTable?.id && t.status === 'AVAILABLE')
                .map((t) => (
                  <div
                    key={t.id}
                    className={`cafe-mobile-transfer-item ${transferTargetId === t.id ? 'active' : ''}`}
                    onClick={() => setTransferTargetId(t.id)}
                  >
                    Table {t.tableNumber} ({t.seatingCapacity} seats, {t.section})
                  </div>
                ))}
              {tables.filter((t) => t.id !== targetTable?.id && t.status === 'AVAILABLE').length === 0 && (
                <p style={{ fontSize: '12px', color: '#7B6252', textAlign: 'center', padding: '16px 0' }}>
                  No available tables found for transfer.
                </p>
              )}
            </div>

            <button
              type="button"
              className="cafe-mobile-btn-primary"
              disabled={!transferTargetId}
              style={{ opacity: !transferTargetId ? 0.5 : 1 }}
              onClick={submitTransfer}
            >
              Execute Table Transfer
            </button>
          </div>
        </div>,
        document.body
      )}

      {/* 7. ADD TABLE MODAL */}
      {addTableModalVisible &&
        createPortal(
          <div
            className="cafe-mobile-modal-overlay"
            style={{
              position: 'fixed',
              top: 0,
              left: 0,
              right: 0,
              bottom: 0,
              width: '100vw',
              height: '100vh',
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center',
              zIndex: 99999,
              backgroundColor: 'rgba(40, 24, 16, 0.55)',
              backdropFilter: 'blur(3px)',
              padding: '16px',
              boxSizing: 'border-box',
            }}
            onClick={(e) => {
              if (e.target === e.currentTarget && !addTableSubmitting) {
                setAddTableModalVisible(false);
              }
            }}
          >
            <div
              className="cafe-mobile-modal-box"
              style={{
                margin: 'auto',
                maxHeight: '90vh',
                overflowY: 'auto',
                position: 'relative',
              }}
              onClick={(e) => e.stopPropagation()}
            >
            <div className="cafe-mobile-modal-header">
              <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
                <div className="cafe-mobile-sheet-icon-badge" style={{ width: '36px', height: '36px', borderRadius: '18px', backgroundColor: '#FAF0E4' }}>
                  <Grid size={18} color="#C18553" />
                </div>
                <div>
                  <h3 className="cafe-mobile-modal-title">Add New Table</h3>
                  <p className="cafe-mobile-modal-subtitle">Configure dining table number and seating</p>
                </div>
              </div>
              <button
                type="button"
                className="cafe-mobile-sheet-close-btn"
                onClick={() => setAddTableModalVisible(false)}
                disabled={addTableSubmitting}
              >
                <X size={18} />
              </button>
            </div>

            {addTableError && (
              <div
                style={{
                  display: 'flex',
                  alignItems: 'center',
                  gap: '6px',
                  backgroundColor: '#FEE2E2',
                  padding: '10px',
                  borderRadius: '8px',
                  marginBottom: '12px',
                  color: '#C74646',
                  fontSize: '12px',
                  fontWeight: 600,
                }}
              >
                <AlertCircle size={14} color="#C74646" />
                <span>{addTableError}</span>
              </div>
            )}

            {/* Table Identifier / Number */}
            <div className="cafe-mobile-input-group">
              <label className="cafe-mobile-label">Table Identifier / Number *</label>
              <input
                type="text"
                className="cafe-mobile-input"
                placeholder="e.g. T-11 or Patio-02"
                value={newTableNumber}
                onChange={(e) => {
                  setNewTableNumber(e.target.value.toUpperCase());
                  setAddTableError(null);
                }}
              />
            </div>

            {/* Seating Capacity */}
            <div className="cafe-mobile-input-group">
              <label className="cafe-mobile-label">Seating Capacity (Guests)</label>
              <div className="cafe-mobile-cap-row">
                {['2', '4', '6', '8', '10'].map((cap) => (
                  <button
                    key={cap}
                    type="button"
                    className={`cafe-mobile-cap-pill ${newTableCapacity === cap ? 'active' : ''}`}
                    onClick={() => setNewTableCapacity(cap)}
                  >
                    {cap} Seats
                  </button>
                ))}
              </div>
            </div>

            {/* Section */}
            <div className="cafe-mobile-input-group" style={{ marginBottom: '18px' }}>
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '6px' }}>
                <label className="cafe-mobile-label" style={{ marginBottom: 0 }}>Dining Section / Zone</label>
                {isCustomSection && (
                  <button
                    type="button"
                    onClick={() => {
                      setIsCustomSection(false);
                      setNewTableSection('Main Hall');
                    }}
                    style={{
                      background: 'none',
                      border: 'none',
                      color: 'var(--cafe-primary, #934B2D)',
                      fontSize: '0.78rem',
                      fontWeight: 600,
                      cursor: 'pointer',
                      textDecoration: 'underline',
                      padding: 0,
                    }}
                  >
                    ← Standard Sections
                  </button>
                )}
              </div>

              {!isCustomSection ? (
                <div className="cafe-mobile-sec-select-row" style={{ flexWrap: 'wrap', gap: '8px' }}>
                  {['Main Hall', 'AC Section', 'Terrace', 'Patio', 'Rooftop Lounge', 'Garden Area', 'Private Dining'].map((sec) => (
                    <button
                      key={sec}
                      type="button"
                      className={`cafe-mobile-sec-select-pill ${!isCustomSection && newTableSection === sec ? 'active' : ''}`}
                      onClick={() => {
                        setNewTableSection(sec);
                        setIsCustomSection(false);
                      }}
                    >
                      {sec}
                    </button>
                  ))}
                  <button
                    type="button"
                    className="cafe-mobile-sec-select-pill"
                    style={{
                      borderStyle: 'dashed',
                      borderColor: 'var(--cafe-primary, #934B2D)',
                      color: 'var(--cafe-primary, #934B2D)',
                      fontWeight: 600,
                    }}
                    onClick={() => {
                      setIsCustomSection(true);
                      setCustomSectionText('');
                    }}
                  >
                    + Custom Section...
                  </button>
                </div>
              ) : (
                <div>
                  <input
                    type="text"
                    className="cafe-mobile-input"
                    value={customSectionText}
                    onChange={(e) => setCustomSectionText(e.target.value)}
                    placeholder="e.g. 1st Floor, Balcony, Poolside"
                    autoFocus
                    style={{
                      borderColor: 'var(--cafe-primary, #934B2D)',
                      backgroundColor: '#FFFCF9',
                    }}
                  />
                  <span style={{ fontSize: '0.75rem', color: '#6B7280', marginTop: '4px', display: 'block' }}>
                    Type your custom section name above. It will be saved and grouped with this table.
                  </span>
                </div>
              )}
            </div>

            {/* Action buttons */}
            <div style={{ display: 'flex', justifyContent: 'flex-end', gap: '10px' }}>
              <button
                type="button"
                className="cafe-mobile-btn-secondary"
                style={{ width: 'auto', padding: '9px 16px' }}
                onClick={() => setAddTableModalVisible(false)}
                disabled={addTableSubmitting}
              >
                Cancel
              </button>
              <button
                type="button"
                className="cafe-mobile-btn-primary"
                style={{ width: 'auto', padding: '9px 20px' }}
                onClick={handleSaveAddTable}
                disabled={addTableSubmitting}
              >
                <Plus size={16} />
                <span>{addTableSubmitting ? 'Creating...' : 'Create Table'}</span>
              </button>
            </div>
          </div>
        </div>,
        document.body
      )}
    </div>
  );
};

export const TablesLayout = TableLayout;
export default TableLayout;
