<<<<<<< HEAD
import React, { useState, useEffect, useMemo, useRef } from 'react';
import { useNavigate } from 'react-router-dom';
import { cafeService } from '../services/cafeService';
import { printBillHardware } from '../services/hardwarePrintService';
import { CafeSettingsConfig } from '../types';
import { CafeTable, CafeOrder } from '../types';
import { useToast } from '../context/ToastContext';
import { Modal } from '../common/Modal';
import {
  Grid,
  Users,
  Clock,
  Receipt,
  Sparkles,
  Search,
  Plus,
  RefreshCw,
  ShoppingBag,
  ArrowRight,
  Layers,
  Wrench,
  CheckCircle,
  AlertCircle,
  X,
  CreditCard,
  Utensils,
  ArrowRightLeft,
  ChevronDown,
  Check,
} from 'lucide-react';
import { useCafeLanguage } from './useCafeLanguage';
import { translateDbText } from './dbTranslate';
import { useTenant } from '../hooks/useTenant';
import { CafePageHeader, CafeAlertBanner, CafeStatCard, CafeStatGrid, CafeSearchBar } from './components';
import './TableLayout.css';

/**
 * Smooth ease-out cubic count-up animation hook for statistics counters
 */
const useCountUp = (endValue: number, duration = 650): number => {
  const [displayValue, setDisplayValue] = useState<number>(0);
  const prevEndRef = useRef<number>(0);

  useEffect(() => {
    if (typeof window !== 'undefined' && window.matchMedia('(prefers-reduced-motion: reduce)').matches) {
      setDisplayValue(endValue);
      prevEndRef.current = endValue;
      return;
    }

    const startValue = prevEndRef.current;
    const diff = endValue - startValue;
    if (diff === 0) {
      setDisplayValue(endValue);
      return;
    }

    let startTime: number | null = null;
    let frameId: number;

    const step = (timestamp: number) => {
      if (!startTime) startTime = timestamp;
      const progress = Math.min((timestamp - startTime) / duration, 1);
      // easeOutCubic: 1 - (1 - t)^3
      const ease = 1 - Math.pow(1 - progress, 3);
      setDisplayValue(Math.round(startValue + diff * ease));

      if (progress < 1) {
        frameId = requestAnimationFrame(step);
      } else {
        prevEndRef.current = endValue;
      }
    };

    frameId = requestAnimationFrame(step);
    return () => cancelAnimationFrame(frameId);
  }, [endValue, duration]);

  return displayValue;
};

export const TableLayout: React.FC = () => {
  const navigate = useNavigate();
  const { showToast } = useToast();
  const { language, t: dict } = useCafeLanguage();
  const businessId = useTenant();

  const [tables, setTables] = useState<CafeTable[]>([]);
  const [orders, setOrders] = useState<CafeOrder[]>([]);
  const [settings, setSettings] = useState<CafeSettingsConfig | null>(null);
  const [loading, setLoading] = useState(true);
  const [backendConnected, setBackendConnected] = useState<boolean>(true);
  const [backendError, setBackendError] = useState<string | null>(null);
  const [isRefreshing, setIsRefreshing] = useState<boolean>(false);
  const isRefreshingRef = useRef<boolean>(false);

  // Filters & Search
  const [selectedSection, setSelectedSection] = useState<string>('ALL');
  const [statusFilter, setStatusFilter] = useState<string>('ALL');
  const [searchQuery, setSearchQuery] = useState<string>('');

  // Modals
  const [selectedTable, setSelectedTable] = useState<CafeTable | null>(null);
  const [isDetailModalOpen, setIsDetailModalOpen] = useState(false);
  const [isAddTableModalOpen, setIsAddTableModalOpen] = useState(false);
  const [isTransferModalOpen, setIsTransferModalOpen] = useState(false);
  const [transferTargetId, setTransferTargetId] = useState<string>('');

  // New Table Form State
  const [newTable, setNewTable] = useState({
    tableNumber: '',
    seatingCapacity: 4,
    section: 'Main Hall',
  });
  const [addTableErrors, setAddTableErrors] = useState<Record<string, string>>({});
  const [addTableTouched, setAddTableTouched] = useState<Record<string, boolean>>({});
  const [transferError, setTransferError] = useState<string>('');

  // Load live data from cafeService strictly from backend
  const loadData = async (): Promise<boolean> => {
    try {
      const [tableList, orderList] = await Promise.all([
        cafeService.getTables(businessId),
        cafeService.getOrders(businessId),
      ]);
      setTables(Array.isArray(tableList) ? tableList : []);
      setOrders(Array.isArray(orderList) ? orderList : []);
      setBackendConnected(true);
      setBackendError(null);

      // Refresh currently selected table modal if open
      setSelectedTable((prev) => {
        if (!prev) return null;
        return tableList.find((t) => t.id === prev.id) || prev;
      });
      return true;
    } catch (err: any) {
      console.error('Failed to load floor tables and orders:', err);
      const msg = err?.message || 'Backend server is not reachable on http://localhost:8080/api.';
      setBackendConnected(false);
      setBackendError(msg);
      setTables([]);
      setOrders([]);
      showToast('error', 'Backend disconnected! ' + msg);
      return false;
    } finally {
      setLoading(false);
    }
  };

  const handleRefresh = async () => {
    if (isRefreshing || isRefreshingRef.current) return;
    isRefreshingRef.current = true;
    setIsRefreshing(true);
    try {
      const ok = await loadData();
      if (ok) {
        showToast('success', 'Tables & floor layout refreshed');
      }
    } catch (err: any) {
      console.error('Failed to refresh tables', err);
      showToast('error', err?.message || 'Failed to refresh tables');
    } finally {
      setIsRefreshing(false);
      isRefreshingRef.current = false;
    }
  };

  useEffect(() => {
    loadData();

    // Event-based real-time reactivity
    const handleUpdate = () => {
      loadData();
    };
    window.addEventListener('cafe_data_updated', handleUpdate);

    // Polling safeguard to keep real-time live ticker in sync (only when visible)
    const interval = setInterval(() => {
      if (typeof document !== 'undefined' && document.hidden) return;
      loadData();
    }, 20000);

    return () => {
      window.removeEventListener('cafe_data_updated', handleUpdate);
      clearInterval(interval);
    };
  }, []);

  // Dropdown states for custom UI
  const [isSectionOpen, setIsSectionOpen] = useState<boolean>(false);
  const [isStatusOpen, setIsStatusOpen] = useState<boolean>(false);
  const sectionDropdownRef = useRef<HTMLDivElement>(null);
  const statusDropdownRef = useRef<HTMLDivElement>(null);

  // Close custom dropdowns on outside click
  useEffect(() => {
    const handleOutsideClick = (e: MouseEvent) => {
      if (sectionDropdownRef.current && !sectionDropdownRef.current.contains(e.target as Node)) {
        setIsSectionOpen(false);
      }
      if (statusDropdownRef.current && !statusDropdownRef.current.contains(e.target as Node)) {
        setIsStatusOpen(false);
      }
    };
    document.addEventListener('mousedown', handleOutsideClick);
    return () => document.removeEventListener('mousedown', handleOutsideClick);
  }, []);
  const sections = useMemo(() => {
    const list = Array.from(new Set(tables.map((t) => t.section?.trim()).filter(Boolean) as string[]));
    if (list.length <= 1) return list;
    return ['ALL', ...list];
  }, [tables]);

  // Section options strictly from existing tables (defaulting cleanly to 'Main Hall')
  const floorSections = useMemo(() => {
    const fromTables = Array.from(new Set(tables.map((t) => t.section?.trim()).filter(Boolean) as string[]));
    return fromTables.length > 0 ? fromTables : ['Main Hall'];
  }, [tables]);

  // Statistics
  const totalCount = tables.length;
  const availableCount = tables.filter((t) => t.status === 'AVAILABLE').length;
  const occupiedCount = tables.filter((t) => t.status === 'OCCUPIED').length;
  const billingCount = tables.filter((t) => t.status === 'BILLING' || t.status === 'BILLED').length;
  const cleaningCount = tables.filter((t) => t.status === 'CLEANING').length;
  const outOfServiceCount = tables.filter((t) => t.status === 'OUT_OF_SERVICE').length;
  const reservedCount = tables.filter((t) => t.status === 'RESERVED').length;

  // Smooth Count Animation for Stats Strip
  const animatedTotal = useCountUp(totalCount);
  const animatedAvailable = useCountUp(availableCount);
  const animatedOccupied = useCountUp(occupiedCount);
  const animatedBilled = useCountUp(billingCount);
  const animatedReserved = useCountUp(reservedCount);
  const animatedOutOfService = useCountUp(outOfServiceCount);

  // Find active order for a given table
  const getActiveOrderForTable = (table: CafeTable) => {
    return orders.find(
      (o) =>
        (o.tableId === table.id || (o.tableNumber && o.tableNumber.toUpperCase() === table.tableNumber.toUpperCase())) &&
        ['OPEN', 'PREPARING', 'READY', 'SERVED', 'BILL_REQUESTED'].includes(o.status.toUpperCase())
    );
  };

  // Count inactive tables (tables marked occupied/cleaning without any live active order)
  const ghostTables = useMemo(() => {
    return tables.filter(
      (t) => (t.status === 'CLEANING' || t.status === 'OCCUPIED' || t.status === 'BILLING') && !getActiveOrderForTable(t)
    );
  }, [tables, orders]);

  const handleResetGhostTables = async () => {
    if (ghostTables.length === 0) return;
    try {
      await Promise.all(
        ghostTables.map((t) => cafeService.updateTableStatus(t.id, 'AVAILABLE').catch(() => null))
      );
      showToast('success', `Reset ${ghostTables.length} inactive table(s) to Available.`);
      await loadData();
    } catch (err: any) {
      showToast('error', err?.message || 'Failed to reset tables');
    }
  };

  // Filtered Tables
  const filteredTables = useMemo(() => {
    return tables.filter((table) => {
      const matchesSection = selectedSection === 'ALL' || table.section.toUpperCase() === selectedSection.toUpperCase();
      const matchesStatus =
        statusFilter === 'ALL' ||
        table.status.toUpperCase() === statusFilter.toUpperCase() ||
        (statusFilter === 'BILLING' && table.status === 'BILLED');

      const matchesSearch =
        searchQuery.trim() === '' ||
        table.tableNumber.toLowerCase().includes(searchQuery.toLowerCase()) ||
        table.section.toLowerCase().includes(searchQuery.toLowerCase()) ||
        (table.note && table.note.toLowerCase().includes(searchQuery.toLowerCase())) ||
        (table.currentOrderNumber && table.currentOrderNumber.toLowerCase().includes(searchQuery.toLowerCase()));

      return matchesSection && matchesStatus && matchesSearch;
    });
  }, [tables, selectedSection, statusFilter, searchQuery]);

  // Table Actions
  const handleOpenPOS = (table: CafeTable) => {
    navigate(`/cafe/pos?table=${encodeURIComponent(table.tableNumber)}`);
  };

  const handleOpenTableDetails = (table: CafeTable) => {
    setSelectedTable(table);
    setIsDetailModalOpen(true);
  };

  const handleRequestBill = async (table: CafeTable) => {
    const activeOrder = getActiveOrderForTable(table);
    if (!activeOrder) {
      showToast('warning', `No active open order found for Table ${table.tableNumber}`);
      return;
    }

    try {
      const bill = await cafeService.requestBill(activeOrder.id);
      showToast('success', `Bill ${bill.billNumber} generated for Table ${table.tableNumber}!`);
      // If direct thermal printing is enabled, dispatch table pre-check immediately
      if (settings?.directPrintEnabled !== false && bill?.id) {
        const paperWidth = (settings?.paperWidth as any) || (settings?.receiptPrinter?.includes('58mm') ? '58mm' : '80mm');
        printBillHardware(bill.id, {
          printerName: settings?.receiptPrinter,
          paperWidth,
          copies: 1,
          cutPaper: settings?.cutPaper ?? true,
        }).then((pRes) => {
          if (pRes?.success) {
            showToast('success', `Pre-bill printed for Table ${table.tableNumber} on ${pRes.printerUsed || 'thermal printer'}`);
          }
        }).catch((e) => console.warn('Pre-bill print error:', e));
      }
      await loadData();
    } catch (err: any) {
      showToast('error', err?.message || 'Failed to request bill');
    }
  };

  const handleSettlePayment = (table: CafeTable) => {
    const activeOrder = getActiveOrderForTable(table);
    const billParam = activeOrder?.billId ? `billId=${activeOrder.billId}&` : '';
    navigate(`/cafe/payments?${billParam}table=${encodeURIComponent(table.tableNumber)}`);
  };

  const handleCompleteCleaning = async (tableId: number | string) => {
    try {
      await cafeService.completeCleaning(tableId);
      showToast('success', `Table cleaned & marked Available!`);
      await loadData();
    } catch (err: any) {
      showToast('error', err?.message || 'Failed to complete cleaning');
    }
  };

  const handleUpdateStatus = async (tableId: number | string, newStatus: string, extraNote?: string) => {
    try {
      await cafeService.updateTableStatus(tableId, newStatus, { note: extraNote });
      showToast('success', `Table status updated to ${newStatus}`);
      await loadData();
    } catch (err: any) {
      showToast('error', err?.message || 'Failed to update table status');
    }
  };

  const validateNewTable = (data: typeof newTable) => {
    const errs: Record<string, string> = {};
    const tableNum = (data.tableNumber || '').trim();
    if (!tableNum) {
      errs.tableNumber = 'Table number is required (e.g. T15, VIP-1).';
    } else if (tableNum.length < 1 || tableNum.length > 10) {
      errs.tableNumber = 'Table number must be between 1 and 10 characters.';
    } else if (!/^[A-Za-z0-9\-_]+$/.test(tableNum)) {
      errs.tableNumber = 'Table number can only contain letters, numbers, hyphens, and underscores.';
    } else if (tables.some((t) => t.tableNumber.trim().toUpperCase() === tableNum.toUpperCase())) {
      errs.tableNumber = `Table "${tableNum}" already exists! Please enter a unique table identifier.`;
    }

    const cap = Number(data.seatingCapacity);
    if (!cap || isNaN(cap) || cap < 1 || cap > 50) {
      errs.seatingCapacity = 'Seating capacity must be between 1 and 50 seats.';
    }

    if (!data.section || !data.section.trim()) {
      errs.section = 'Floor / Section selection is required.';
    }

    return errs;
  };

  const handleCreateTable = async (e: React.FormEvent) => {
    e.preventDefault();
    setAddTableTouched({ tableNumber: true, seatingCapacity: true, section: true });
    const errs = validateNewTable(newTable);
    if (Object.keys(errs).length > 0) {
      setAddTableErrors(errs);
      showToast('error', Object.values(errs)[0]);
      return;
    }

    setAddTableErrors({});
    const tableNum = newTable.tableNumber.trim();
    try {
      await cafeService.createTable({
        businessId,
        tableNumber: tableNum,
        seatingCapacity: Number(newTable.seatingCapacity) || 4,
        section: newTable.section || 'Main Hall',
        status: 'AVAILABLE',
      });
      showToast('success', `Table ${tableNum} added to ${newTable.section}!`);
      setIsAddTableModalOpen(false);
      setNewTable({ tableNumber: '', seatingCapacity: 4, section: 'Main Hall' });
      setAddTableErrors({});
      setAddTableTouched({});
      await loadData();
    } catch (err: any) {
      showToast('error', err?.message || 'Failed to create table');
    }
  };

  const handleTransferTable = async () => {
    if (!selectedTable) return;
    if (!transferTargetId) {
      setTransferError('Please select a destination table.');
      showToast('error', 'Please select a destination table');
      return;
    }
    setTransferError('');

    const target = tables.find(
      (t) =>
        t.tableNumber.toUpperCase() === transferTargetId.toUpperCase() ||
        t.id === Number(transferTargetId)
    );
    if (!target) {
      setTransferError('Target table not found or unavailable.');
      showToast('error', 'Target table not found');
      return;
    }

    const activeOrder = getActiveOrderForTable(selectedTable);
    if (!activeOrder) {
      showToast('warning', 'No active order to transfer');
      return;
    }

    try {
      await cafeService.transferTable(selectedTable.id, target.id);
      showToast('success', `Transferred Order ${activeOrder.orderNumber} from ${selectedTable.tableNumber} to ${target.tableNumber}!`);
      setIsTransferModalOpen(false);
      setIsDetailModalOpen(false);
      setTransferTargetId('');
      setTransferError('');
      await loadData();
    } catch (err: any) {
      showToast('error', err?.message || 'Failed to transfer table');
    }
  };

  // Status Styling Configuration
  const getStatusBadge = (status: string) => {
    switch (status.toUpperCase()) {
      case 'AVAILABLE':
        return { label: 'Available', bg: '#EDF3EC', text: '#2A6836', border: '#D3E5D2' };
      case 'OCCUPIED':
        return { label: 'Occupied', bg: '#FBEDD6', text: '#9B620C', border: '#F3DCB4' };
      case 'BILLING':
      case 'BILLED':
        return { label: 'Billing', bg: '#FFEAE7', text: '#C43827', border: '#FFD2CC' };
      case 'CLEANING':
        return { label: 'Cleaning', bg: '#FAF0E4', text: '#7B6252', border: '#EEDFCF' };
      case 'RESERVED':
        return { label: 'Reserved', bg: '#E7F3F8', text: '#205E85', border: '#CFE6F2' };
      case 'OUT_OF_SERVICE':
      default:
        return { label: 'Out of Service', bg: '#FAF0E4', text: '#7B6252', border: '#EEDFCF' };
    }
  };

  const activeSelectedOrder = selectedTable ? getActiveOrderForTable(selectedTable) : null;

  return (
    <div className="cafe-floor-container">
      {/* 0. BACKEND ERROR ALERT BANNER */}
      {backendError && (
        <CafeAlertBanner
          variant="error"
          title="Connection Error"
          message={backendError}
          onRetry={handleRefresh}
          isRetrying={isRefreshing}
          action={
            ghostTables.length > 0 ? (
              <button
                type="button"
                onClick={handleResetGhostTables}
                className="btn btn-sm btn-outline"
                style={{
                  height: '32px',
                  borderRadius: '6px',
                  fontSize: '0.78rem',
                  fontWeight: 600,
                  color: '#15803D',
                  borderColor: '#BBF7D0',
                  backgroundColor: '#F0FDF4',
                  padding: '0 12px',
                  display: 'inline-flex',
                  alignItems: 'center',
                  gap: '6px',
                }}
                title="Reset tables marked occupied/cleaning that have no active orders"
              >
                <Sparkles size={13} color="#15803D" />
                <span>Clear Inactive ({ghostTables.length})</span>
              </button>
            ) : undefined
          }
        />
      )}

      {/* 1. HEADER SECTION */}
      <CafePageHeader
        title={dict.tables.title}
        subtitle={dict.tables.subtitle}
        actions={
          <>

            <button
              type="button"
              onClick={handleRefresh}
              disabled={isRefreshing}
              aria-label="Refresh Tables & Floor Layout"
              className="cafe-btn cafe-btn--outline"
              style={{ height: '36px' }}
            >
              <RefreshCw size={14} className={isRefreshing ? 'animate-spin' : ''} />
              <span>{isRefreshing ? dict.common.loading || 'Refreshing...' : dict.common.refresh}</span>
            </button>

            <button
              type="button"
              onClick={() => setIsAddTableModalOpen(true)}
              className="cafe-btn cafe-btn--primary"
              style={{ height: '36px' }}
            >
              <Plus size={15} strokeWidth={2.4} />
              <span>{dict.tables.addTableBtn.replace(/^\+\s*/, '')}</span>
            </button>

            <button
              type="button"
              onClick={() => navigate('/cafe/kitchen')}
              className="cafe-btn cafe-btn--outline"
              style={{ height: '36px' }}
            >
              <Utensils size={14} color="#C18553" />
              <span>{dict.kitchen.title}</span>
            </button>

            <button
              type="button"
              onClick={() => navigate('/cafe/pos')}
              className="cafe-btn cafe-btn--pos"
              style={{ height: '36px' }}
            >
              <ShoppingBag size={15} />
              <span>{dict.dashboard.openLivePosBtn}</span>
              <ArrowRight size={14} />
            </button>
          </>
        }
      />

      {/* 2. STATS & METRICS STRIP (Clickable Quick-Filters) */}
      <CafeStatGrid minWidth={140} gap="12px">
        {[
          { key: 'ALL', label: dict.tables.allTables, count: animatedTotal, variant: 'neutral' as const },
          { key: 'AVAILABLE', label: dict.tables.available, count: animatedAvailable, variant: 'green' as const },
          { key: 'OCCUPIED', label: dict.tables.occupied, count: animatedOccupied, variant: 'amber' as const },
          { key: 'BILLING', label: dict.tables.billed, count: animatedBilled, variant: 'blue' as const },
          { key: 'RESERVED', label: dict.tables.reserved, count: animatedReserved, variant: 'purple' as const },
          { key: 'OUT_OF_SERVICE', label: dict.tables.outOfService || (language === 'Hindi' ? 'सेवा से बाहर' : language === 'Marathi' ? 'सेवेबाहेर' : 'Out of Service'), count: animatedOutOfService, variant: 'neutral' as const },
        ].map((stat) => {
          const isActive = statusFilter === stat.key;
          return (
            <CafeStatCard
              key={stat.label}
              label={stat.label}
              value={stat.count}
              variant={stat.variant}
              interactive
              onClick={() => setStatusFilter(stat.key)}
              style={isActive ? { borderColor: 'var(--cafe-primary, #C18553)', boxShadow: '0 0 0 1.5px var(--cafe-primary, #C18553)' } : undefined}
            />
          );
        })}
      </CafeStatGrid>

      {/* 3. CONTROLS: SEARCH ON LEFT, STATUS & SECTION DROPDOWNS ON RIGHT WITH SPACE BETWEEN */}
      <div className="cafe-floor-controls-bar">
        {/* Left: Search Bar */}
        <div className="cafe-floor-search-area">
          <CafeSearchBar
            placeholder={dict.tables.searchPlaceholder}
            value={searchQuery}
            onChange={setSearchQuery}
            maxWidth="280px"
          />
        </div>

        {/* Right: Section & Status Dropdowns */}
        <div className="cafe-floor-status-area">
          {sections.length > 1 && (
            <div className="cafe-custom-dropdown" ref={sectionDropdownRef}>
              <button
                type="button"
                className={`cafe-custom-dropdown-trigger ${isSectionOpen ? 'open' : ''}`}
                onClick={() => {
                  setIsSectionOpen(!isSectionOpen);
                  setIsStatusOpen(false);
                }}
                aria-expanded={isSectionOpen}
                aria-label="Filter by Section"
              >
                <span className="cafe-custom-dropdown-title">
                  {selectedSection === 'ALL' ? dict.tables.allSections : selectedSection}
                </span>
                <ChevronDown size={14} className={`cafe-custom-dropdown-arrow ${isSectionOpen ? 'rotated' : ''}`} />
              </button>

              {isSectionOpen && (
                <div className="cafe-custom-dropdown-menu">
                  {sections.map((sec) => {
                    const isSelected = selectedSection === sec;
                    const count = sec === 'ALL'
                      ? tables.length
                      : tables.filter((t) => t.section?.toUpperCase() === sec.toUpperCase()).length;
                    return (
                      <button
                        key={sec}
                        type="button"
                        className={`cafe-custom-dropdown-item ${isSelected ? 'selected' : ''}`}
                        onClick={() => {
                          setSelectedSection(sec);
                          setIsSectionOpen(false);
                        }}
                      >
                        <span className="cafe-custom-dropdown-item-text">
                          {sec === 'ALL' ? dict.tables.allSections : sec}
                        </span>
                        <div className="cafe-custom-dropdown-item-meta">
                          <span className="cafe-custom-dropdown-badge">{count}</span>
                          {isSelected && <Check size={14} className="cafe-custom-dropdown-check" />}
                        </div>
                      </button>
                    );
                  })}
                </div>
              )}
            </div>
          )}

          {/* Status Custom Dropdown */}
          <div className="cafe-custom-dropdown" ref={statusDropdownRef}>
            <button
              type="button"
              className={`cafe-custom-dropdown-trigger ${isStatusOpen ? 'open' : ''}`}
              onClick={() => {
                setIsStatusOpen(!isStatusOpen);
                setIsSectionOpen(false);
              }}
              aria-expanded={isStatusOpen}
              aria-label="Filter by Status"
            >
              <span className="cafe-custom-dropdown-title">
                {statusFilter === 'ALL'
                  ? dict.tables.allStatuses
                  : statusFilter === 'AVAILABLE'
                  ? dict.tables.available
                  : statusFilter === 'OCCUPIED'
                  ? dict.tables.occupied
                  : statusFilter === 'BILLING'
                  ? dict.tables.billed
                  : statusFilter === 'CLEANING'
                  ? dict.tables.cleaning
                  : statusFilter === 'RESERVED'
                  ? dict.tables.reserved
                  : 'Out of Service'}
              </span>
              <ChevronDown size={14} className={`cafe-custom-dropdown-arrow ${isStatusOpen ? 'rotated' : ''}`} />
            </button>

            {isStatusOpen && (
              <div className="cafe-custom-dropdown-menu">
                {[
                  { id: 'ALL', label: dict.tables.allStatuses, count: tables.length },
                  { id: 'AVAILABLE', label: dict.tables.available, count: availableCount },
                  { id: 'OCCUPIED', label: dict.tables.occupied, count: occupiedCount },
                  { id: 'BILLING', label: dict.tables.billed, count: billingCount },
                  { id: 'CLEANING', label: dict.tables.cleaning, count: cleaningCount },
                  { id: 'RESERVED', label: dict.tables.reserved, count: reservedCount },
                  { id: 'OUT_OF_SERVICE', label: 'Out of Service', count: outOfServiceCount },
                ].map((st) => {
                  const isSelected = statusFilter === st.id;
                  return (
                    <button
                      key={st.id}
                      type="button"
                      className={`cafe-custom-dropdown-item ${isSelected ? 'selected' : ''}`}
                      onClick={() => {
                        setStatusFilter(st.id);
                        setIsStatusOpen(false);
                      }}
                    >
                      <span className="cafe-custom-dropdown-item-text">{st.label}</span>
                      <div className="cafe-custom-dropdown-item-meta">
                        <span className="cafe-custom-dropdown-badge">{st.count}</span>
                        {isSelected && <Check size={14} className="cafe-custom-dropdown-check" />}
                      </div>
                    </button>
                  );
                })}
              </div>
            )}
          </div>
        </div>
      </div>

      {/* 4. INTERACTIVE TABLE GRID */}
      {loading ? (
        <div
          style={{
            display: 'grid',
            gridTemplateColumns: 'repeat(auto-fill, minmax(min(100%, 280px), 1fr))',
            gap: '16px',
          }}
        >
          {[1, 2, 3, 4, 5, 6].map((k) => (
            <div
              key={k}
              style={{
                backgroundColor: '#FFFFFF',
                borderRadius: '14px',
                border: '1px solid rgba(0, 0, 0, 0.06)',
                padding: '20px',
                height: '170px',
                display: 'flex',
                flexDirection: 'column',
                justifyContent: 'space-between',
                opacity: 0.6,
              }}
            >
              <div style={{ display: 'flex', justifyContent: 'space-between' }}>
                <div style={{ width: '60px', height: '24px', backgroundColor: '#F3F4F6', borderRadius: '6px' }} />
                <div style={{ width: '80px', height: '22px', backgroundColor: '#F3F4F6', borderRadius: '8px' }} />
              </div>
              <div style={{ width: '100px', height: '16px', backgroundColor: '#F3F4F6', borderRadius: '4px' }} />
              <div style={{ width: '100%', height: '36px', backgroundColor: '#F3F4F6', borderRadius: '6px' }} />
            </div>
          ))}
        </div>
      ) : filteredTables.length === 0 ? (
        <div
          style={{
            backgroundColor: '#FFFFFF',
            padding: '48px 24px',
            borderRadius: '14px',
            textAlign: 'center',
            border: '1px dashed #EEDFCF',
            color: '#64748B',
          }}
        >
          <Grid size={40} style={{ opacity: 0.35, marginBottom: '12px', color: 'var(--text-primary, #332218)' }} />
          <h3 style={{ margin: '0 0 6px', color: '#332218', fontFamily: "'Outfit', sans-serif" }}>
            No Tables Found
          </h3>
          <p style={{ margin: 0, fontSize: '0.88rem' }}>
            No tables match your selected section or status filters.
          </p>
          <button
            type="button"
            onClick={() => {
              setSelectedSection('ALL');
              setStatusFilter('ALL');
              setSearchQuery('');
            }}
            style={{
              marginTop: '16px',
              padding: '8px 18px',
              borderRadius: '8px',
              border: '1px solid #EEDFCF',
              backgroundColor: '#FFFFFF',
              color: '#332218',
              fontSize: '0.82rem',
              fontWeight: 650,
              cursor: 'pointer',
              transition: 'all 0.15s ease',
            }}
          >
            Clear Filters
          </button>
        </div>
      ) : (
        <div
          style={{
            display: 'grid',
            gridTemplateColumns: 'repeat(auto-fill, minmax(min(100%, 280px), 1fr))',
            gap: '16px',
          }}
        >
          {filteredTables.map((table) => {
            const badge = getStatusBadge(table.status);
            const activeOrder = getActiveOrderForTable(table);
            const isAvail = table.status === 'AVAILABLE';
            const isOcc = table.status === 'OCCUPIED';
            const isBilling = table.status === 'BILLING' || table.status === 'BILLED';
            const isCleaning = table.status === 'CLEANING';
            const isReserved = table.status === 'RESERVED';
            const isOut = table.status === 'OUT_OF_SERVICE';

            const accentColor = isAvail
              ? '#16A34A'
              : isOcc
              ? '#D97706'
              : isCleaning
              ? '#0D9488'
              : isBilling
              ? '#C18553'
              : isReserved
              ? '#7C3AED'
              : '#94A3B8';

            const elapsedMins = activeOrder?.createdAt
              ? Math.max(0, Math.floor((Date.now() - new Date(activeOrder.createdAt).getTime()) / 60000))
              : null;
            const isOverdue = (isOcc || isBilling) && elapsedMins !== null && elapsedMins >= 45;

            const tableShape =
              table.seatingCapacity <= 2
                ? 'Round 2-Seat'
                : table.seatingCapacity <= 4
                ? 'Square 4-Seat'
                : 'Booth 6-Seat';

            return (
              <div
                key={table.id}
                role="button"
                tabIndex={0}
                aria-label={`Table ${table.tableNumber}, ${table.seatingCapacity} seats, ${table.status}`}
                onClick={() => handleOpenTableDetails(table)}
                onKeyDown={(e) => {
                  if (e.key === 'Enter' || e.key === ' ') {
                    e.preventDefault();
                    handleOpenTableDetails(table);
                  }
                }}
                className={`cafe-floor-card-item ${isOverdue ? 'cafe-table-overdue-pulse' : ''}`}
              >
                {/* 1. Header: Table Number & Capacity left, Status Pill right */}
                <div>
                  <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start' }}>
                    <div>
                      <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
                        <span
                          style={{
                            fontSize: '1.2rem',
                            fontWeight: 700,
                            color: '#22201D',
                            letterSpacing: '-0.02em',
                          }}
                        >
                          {table.tableNumber}
                        </span>
                        <span
                          style={{
                            fontSize: '0.74rem',
                            color: '#7B6252',
                            fontWeight: 500,
                          }}
                        >
                          • {tableShape}
                        </span>
                        {elapsedMins !== null && (
                          <span
                            className={`cafe-table-time-tag ${isOverdue ? 'overdue' : ''}`}
                            title={`Session duration: ${elapsedMins}m${isOverdue ? ' (Overdue > 45m)' : ''}`}
                          >
                            <Clock size={11} strokeWidth={2.2} />
                            <span>{elapsedMins}m</span>
                          </span>
                        )}
                      </div>
                      <div style={{ fontSize: '0.78rem', color: '#9B9A97', marginTop: '2px', fontWeight: 500 }}>
                        {translateDbText(table.section, language)}
                      </div>
                    </div>

                    {/* Clean Status Pill, soft tint, no harsh border or dot */}
                    <div
                      style={{
                        display: 'inline-flex',
                        alignItems: 'center',
                        padding: '4px 9px',
                        borderRadius: '9999px',
                        backgroundColor: badge.bg,
                        color: badge.text,
                        fontSize: '0.72rem',
                        fontWeight: 600,
                        letterSpacing: '0.02em',
                      }}
                    >
                      <span>{translateDbText(table.status, language) || badge.label}</span>
                    </div>
                  </div>

                  {/* 2. Middle Content: Integrated session metrics without artificial nested boxes */}
                  {(isOcc || isBilling) && activeOrder ? (
                    <div style={{ margin: '14px 0 8px' }}>
                      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'baseline' }}>
                        <span style={{ fontSize: '0.82rem', fontWeight: 600, color: '#332218' }}>
                          {activeOrder.orderNumber}
                        </span>
                        <strong
                          style={{
                            fontSize: '1.15rem',
                            fontWeight: 700,
                            color: isBilling ? '#8C5B3D' : '#B45309',
                            fontVariantNumeric: 'tabular-nums',
                          }}
                        >
                          ₹{activeOrder.totalAmount}
                        </strong>
                      </div>
                      <div style={{ fontSize: '0.74rem', color: '#7B6252', marginTop: '3px' }}>
                        {activeOrder.items?.length || 0} items • {table.guests || table.seatingCapacity} guests
                      </div>
                    </div>
                  ) : isOcc && !activeOrder ? (
                    <div
                      style={{
                        margin: '14px 0 8px',
                        display: 'flex',
                        alignItems: 'center',
                        gap: '6px',
                        color: '#B45309',
                        fontSize: '0.78rem',
                        fontWeight: 500,
                      }}
                    >
                      <Clock size={13} color="#B45309" style={{ flexShrink: 0 }} />
                      <span>Seated (No active ticket)</span>
                    </div>
                  ) : isReserved && table.note ? (
                    <div
                      style={{
                        margin: '14px 0 8px',
                        fontSize: '0.76rem',
                        color: '#6D28D9',
                        fontWeight: 500,
                      }}
                    >
                      {table.note}
                    </div>
                  ) : isCleaning ? (
                    <div
                      style={{
                        margin: '14px 0 8px',
                        display: 'flex',
                        alignItems: 'center',
                        gap: '6px',
                        color: '#0F766E',
                        fontSize: '0.78rem',
                        fontWeight: 500,
                      }}
                    >
                      <Sparkles size={13} color="#0F766E" style={{ flexShrink: 0 }} />
                      <span>Needs sanitization</span>
                    </div>
                  ) : (
                    /* Natural breathing space for ready tables */
                    <div style={{ height: '24px' }} />
                  )}
                </div>

                {/* 3. Action Buttons - Solid, tactile product controls without wireframe borders */}
                <div
                  style={{
                    paddingTop: '12px',
                    borderTop: '1px solid #FAF0E4',
                    display: 'flex',
                    gap: '8px',
                    marginTop: 'auto',
                  }}
                  onClick={(e) => e.stopPropagation()}
                >
                  {isAvail ? (
                    <button
                      type="button"
                      onClick={() => handleOpenPOS(table)}
                      style={{
                        width: '100%',
                        height: '34px',
                        borderRadius: '6px',
                        border: 'none',
                        backgroundColor: '#C18553',
                        color: '#FFFFFF',
                        fontSize: '0.82rem',
                        fontWeight: 600,
                        cursor: 'pointer',
                        display: 'flex',
                        alignItems: 'center',
                        justifyContent: 'center',
                        gap: '6px',
                        transition: 'background-color 0.15s ease',
                      }}
                      onMouseEnter={(e) => { e.currentTarget.style.backgroundColor = '#A5663D'; }}
                      onMouseLeave={(e) => { e.currentTarget.style.backgroundColor = '#C18553'; }}
                    >
                      <Plus size={14} />
                      <span>Start Order</span>
                    </button>
                  ) : isOcc ? (
                    activeOrder ? (
                      <>
                        <button
                          type="button"
                          onClick={() => handleOpenPOS(table)}
                          style={{
                            flex: 1,
                            height: '34px',
                            borderRadius: '6px',
                            border: 'none',
                            backgroundColor: '#F7F7F5',
                            color: '#332218',
                            fontSize: '0.80rem',
                            fontWeight: 600,
                            cursor: 'pointer',
                            display: 'flex',
                            alignItems: 'center',
                            justifyContent: 'center',
                            gap: '5px',
                            transition: 'background-color 0.15s ease',
                          }}
                          onMouseEnter={(e) => { e.currentTarget.style.backgroundColor = '#EBEBE9'; }}
                          onMouseLeave={(e) => { e.currentTarget.style.backgroundColor = '#F7F7F5'; }}
                        >
                          <ShoppingBag size={13} />
                          <span>POS</span>
                        </button>
                        <button
                          type="button"
                          onClick={() => handleRequestBill(table)}
                          style={{
                            flex: 1,
                            height: '34px',
                            borderRadius: '6px',
                            border: 'none',
                            backgroundColor: '#FAF0E4',
                            color: '#C18553',
                            fontSize: '0.80rem',
                            fontWeight: 600,
                            cursor: 'pointer',
                            display: 'flex',
                            alignItems: 'center',
                            justifyContent: 'center',
                            gap: '5px',
                            transition: 'background-color 0.15s ease',
                          }}
                          onMouseEnter={(e) => { e.currentTarget.style.backgroundColor = '#F2E0CD'; }}
                          onMouseLeave={(e) => { e.currentTarget.style.backgroundColor = '#FAF0E4'; }}
                        >
                          <Receipt size={13} />
                          <span>Bill</span>
                        </button>
                      </>
                    ) : (
                      <>
                        <button
                          type="button"
                          onClick={() => handleOpenPOS(table)}
                          style={{
                            flex: 1,
                            height: '34px',
                            borderRadius: '6px',
                            border: 'none',
                            backgroundColor: '#C18553',
                            color: '#FFFFFF',
                            fontSize: '0.80rem',
                            fontWeight: 600,
                            cursor: 'pointer',
                            display: 'flex',
                            alignItems: 'center',
                            justifyContent: 'center',
                            gap: '4px',
                            transition: 'background-color 0.15s ease',
                          }}
                          onMouseEnter={(e) => { e.currentTarget.style.backgroundColor = '#A5663D'; }}
                          onMouseLeave={(e) => { e.currentTarget.style.backgroundColor = '#C18553'; }}
                        >
                          <Plus size={13} />
                          <span>Order</span>
                        </button>
                        <button
                          type="button"
                          onClick={() => handleUpdateStatus(table.id, 'AVAILABLE')}
                          style={{
                            flex: 1,
                            height: '34px',
                            borderRadius: '6px',
                            border: 'none',
                            backgroundColor: '#F7F7F5',
                            color: '#332218',
                            fontSize: '0.80rem',
                            fontWeight: 600,
                            cursor: 'pointer',
                            display: 'flex',
                            alignItems: 'center',
                            justifyContent: 'center',
                            gap: '4px',
                            transition: 'background-color 0.15s ease',
                          }}
                          onMouseEnter={(e) => { e.currentTarget.style.backgroundColor = '#EBEBE9'; }}
                          onMouseLeave={(e) => { e.currentTarget.style.backgroundColor = '#F7F7F5'; }}
                        >
                          <span>Avail</span>
                        </button>
                      </>
                    )
                  ) : isBilling ? (
                    <button
                      type="button"
                      onClick={() => handleSettlePayment(table)}
                      style={{
                        width: '100%',
                        height: '34px',
                        borderRadius: '6px',
                        border: 'none',
                        backgroundColor: '#16A34A',
                        color: '#FFFFFF',
                        fontSize: '0.82rem',
                        fontWeight: 600,
                        cursor: 'pointer',
                        display: 'flex',
                        alignItems: 'center',
                        justifyContent: 'center',
                        gap: '6px',
                        transition: 'background-color 0.15s ease',
                      }}
                      onMouseEnter={(e) => { e.currentTarget.style.backgroundColor = '#15803D'; }}
                      onMouseLeave={(e) => { e.currentTarget.style.backgroundColor = '#16A34A'; }}
                    >
                      <CreditCard size={14} />
                      <span>Settle & Pay Bill</span>
                    </button>
                  ) : isCleaning ? (
                    <button
                      type="button"
                      onClick={() => handleUpdateStatus(table.id, 'AVAILABLE')}
                      style={{
                        width: '100%',
                        height: '34px',
                        borderRadius: '6px',
                        border: 'none',
                        backgroundColor: '#F0FDFA',
                        color: '#0F766E',
                        fontSize: '0.80rem',
                        fontWeight: 600,
                        cursor: 'pointer',
                        display: 'flex',
                        alignItems: 'center',
                        justifyContent: 'center',
                        gap: '6px',
                        transition: 'background-color 0.15s ease',
                      }}
                      onMouseEnter={(e) => { e.currentTarget.style.backgroundColor = '#CCFBF1'; }}
                      onMouseLeave={(e) => { e.currentTarget.style.backgroundColor = '#F0FDFA'; }}
                    >
                      <Sparkles size={14} />
                      <span>Mark Cleaned</span>
                    </button>
                  ) : (
                    <button
                      type="button"
                      onClick={() => handleUpdateStatus(table.id, 'AVAILABLE')}
                      style={{
                        width: '100%',
                        height: '34px',
                        borderRadius: '6px',
                        border: 'none',
                        backgroundColor: '#F7F7F5',
                        color: '#332218',
                        fontSize: '0.80rem',
                        fontWeight: 600,
                        cursor: 'pointer',
                        transition: 'background-color 0.15s ease',
                      }}
                      onMouseEnter={(e) => { e.currentTarget.style.backgroundColor = '#EBEBE9'; }}
                      onMouseLeave={(e) => { e.currentTarget.style.backgroundColor = '#F7F7F5'; }}
                    >
                      <span>Make Available</span>
                    </button>
                  )}
                </div>
              </div>
            );
          })}
        </div>
      )}

      {/* ========================================================= */}
      {/* MODAL 1: TABLE DETAILS & ORDER ACTION SHEET               */}
      {/* ========================================================= */}
      <Modal
        isOpen={isDetailModalOpen}
        onClose={() => setIsDetailModalOpen(false)}
        title={selectedTable ? `Table ${selectedTable.tableNumber} Management` : 'Table Details'}
        maxWidth="640px"
      >
        {selectedTable && (
          <div style={{ display: 'flex', flexDirection: 'column', gap: '16px' }}>
            {/* Top Table Summary */}
            <div
              style={{
                display: 'flex',
                justifyContent: 'space-between',
                alignItems: 'center',
                padding: '14px 18px',
                borderRadius: '14px',
                backgroundColor: 'rgba(0, 0, 0, 0.03)',
              }}
            >
              <div>
                <span style={{ fontSize: '1.3rem', fontWeight: 900 }}>{selectedTable.tableNumber}</span>
                <span style={{ fontSize: '0.84rem', color: '#6E6E73', marginLeft: '10px' }}>
                  {selectedTable.section} • {selectedTable.seatingCapacity} Seats
                </span>
              </div>
              <span
                style={{
                  fontSize: '0.8rem',
                  fontWeight: 800,
                  padding: '4px 12px',
                  borderRadius: '8px',
                  ...getStatusBadge(selectedTable.status),
                }}
              >
                {selectedTable.status}
              </span>
            </div>

            {/* Quick Status Override Dropdown */}
            <div style={{ display: 'flex', alignItems: 'center', gap: '10px' }}>
              <label style={{ fontSize: '0.82rem', fontWeight: 700, color: '#6E6E73' }}>
                Change Table Status:
              </label>
              <select
                value={selectedTable.status}
                onChange={(e) => {
                  const targetStatus = e.target.value;
                  if (activeSelectedOrder && (selectedTable.status === 'OCCUPIED' || selectedTable.status === 'BILLING') && targetStatus === 'AVAILABLE') {
                    const confirmClear = window.confirm(
                      `Table ${selectedTable.tableNumber} has an active order (${activeSelectedOrder.orderNumber} for ₹${activeSelectedOrder.totalAmount}). Are you sure you want to mark it Available without settling payment?`
                    );
                    if (!confirmClear) return;
                  }
                  handleUpdateStatus(selectedTable.id, targetStatus);
                }}
                style={{
                  flex: 1,
                  padding: '7px 12px',
                  borderRadius: '8px',
                  border: '1px solid rgba(0, 0, 0, 0.12)',
                  fontSize: '0.82rem',
                  fontWeight: 650,
                  outline: 'none',
                }}
              >
                <option value="AVAILABLE">AVAILABLE (Open for Guests)</option>
                <option value="OCCUPIED">OCCUPIED (Active Dining)</option>
                <option value="BILLING">BILLING (Bill Requested)</option>
                <option value="CLEANING">CLEANING (Sanitization Needed)</option>
                <option value="RESERVED">RESERVED</option>
                <option value="OUT_OF_SERVICE">OUT OF SERVICE (Maintenance)</option>
              </select>
            </div>

            {/* Active Order Details if Dining */}
            {activeSelectedOrder ? (
              <div
                style={{
                  border: '1px solid rgba(0, 0, 0, 0.08)',
                  borderRadius: '14px',
                  padding: '16px',
                  backgroundColor: '#FFFFFF',
                }}
              >
                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '12px' }}>
                  <div>
                    <h4 style={{ margin: 0, fontSize: '0.98rem', fontWeight: 800 }}>
                      Active Ticket: {activeSelectedOrder.orderNumber}
                    </h4>
                    <span style={{ fontSize: '0.76rem', color: '#86868B' }}>
                      Started {new Date(activeSelectedOrder.createdAt).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })} • Type: {activeSelectedOrder.orderType}
                    </span>
                  </div>
                  <span style={{ fontSize: '0.8rem', fontWeight: 800, color: '#C45500', backgroundColor: '#FFF1E6', padding: '3px 8px', borderRadius: '6px' }}>
                    {activeSelectedOrder.status}
                  </span>
                </div>

                {/* Items List */}
                <div style={{ maxHeight: '180px', overflowY: 'auto', display: 'flex', flexDirection: 'column', gap: '6px', marginBottom: '12px' }}>
                  {activeSelectedOrder.items?.map((item, idx) => (
                    <div
                      key={idx}
                      style={{
                        display: 'flex',
                        justifyContent: 'space-between',
                        fontSize: '0.84rem',
                        padding: '4px 0',
                        borderBottom: '1px solid rgba(0, 0, 0, 0.04)',
                      }}
                    >
                      <span>
                        <strong style={{ color: '#E06A26' }}>{item.quantity}x</strong> {item.itemName}
                      </span>
                      <strong>₹{item.totalPrice}</strong>
                    </div>
                  ))}
                </div>

                {/* Order Totals */}
                <div
                  style={{
                    paddingTop: '10px',
                    borderTop: '1px solid rgba(0, 0, 0, 0.08)',
                    display: 'flex',
                    justifyContent: 'space-between',
                    alignItems: 'center',
                  }}
                >
                  <span style={{ fontSize: '0.84rem', color: '#6E6E73' }}>
                    Subtotal: ₹{activeSelectedOrder.subtotal} + Tax: ₹{activeSelectedOrder.taxAmount}
                  </span>
                  <div style={{ fontSize: '1.25rem', fontWeight: 900, color: '#1D1D1F' }}>
                    Total: ₹{activeSelectedOrder.totalAmount}
                  </div>
                </div>
              </div>
            ) : (
              <div
                style={{
                  padding: '24px',
                  borderRadius: '14px',
                  backgroundColor: 'rgba(0, 0, 0, 0.02)',
                  textAlign: 'center',
                  color: '#86868B',
                  fontSize: '0.88rem',
                }}
              >
                No active food order on this table currently.
              </div>
            )}

            {/* Modal Actions */}
            <div style={{ display: 'flex', gap: '10px', flexWrap: 'wrap', marginTop: '6px' }}>
              <button
                type="button"
                onClick={() => {
                  setIsDetailModalOpen(false);
                  handleOpenPOS(selectedTable);
                }}
                style={{
                  flex: 1,
                  minWidth: '160px',
                  padding: '11px 16px',
                  borderRadius: '12px',
                  border: 'none',
                  background: 'linear-gradient(135deg, #E06A26 0%, #C45500 100%)',
                  color: '#FFFFFF',
                  fontWeight: 700,
                  fontSize: '0.86rem',
                  cursor: 'pointer',
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'center',
                  gap: '6px',
                }}
              >
                <ShoppingBag size={15} />
                Open Live POS Terminal
              </button>

              {activeSelectedOrder && (
                <>
                  <button
                    type="button"
                    onClick={() => {
                      handleRequestBill(selectedTable);
                    }}
                    style={{
                      padding: '11px 16px',
                      borderRadius: '12px',
                      border: '1px solid rgba(126, 34, 206, 0.3)',
                      backgroundColor: '#F3E8FF',
                      color: '#7E22CE',
                      fontWeight: 750,
                      fontSize: '0.86rem',
                      cursor: 'pointer',
                      display: 'flex',
                      alignItems: 'center',
                      gap: '6px',
                    }}
                  >
                    <Receipt size={15} />
                    Request Bill
                  </button>

                  <button
                    type="button"
                    onClick={() => {
                      setIsDetailModalOpen(false);
                      handleSettlePayment(selectedTable);
                    }}
                    style={{
                      padding: '11px 16px',
                      borderRadius: '12px',
                      border: 'none',
                      backgroundColor: '#332218',
                      color: '#FFFFFF',
                      fontWeight: 700,
                      fontSize: '0.86rem',
                      cursor: 'pointer',
                      display: 'flex',
                      alignItems: 'center',
                      gap: '6px',
                    }}
                  >
                    <CreditCard size={15} />
                    <span>Settle Payment</span>
                    <ArrowRight size={14} />
                  </button>

                  <button
                    type="button"
                    onClick={() => setIsTransferModalOpen(true)}
                    style={{
                      padding: '11px 14px',
                      borderRadius: '12px',
                      border: '1px solid rgba(0, 0, 0, 0.1)',
                      backgroundColor: '#FFFFFF',
                      color: '#1D1D1F',
                      fontWeight: 650,
                      fontSize: '0.84rem',
                      cursor: 'pointer',
                      display: 'flex',
                      alignItems: 'center',
                      gap: '6px',
                    }}
                  >
                    <ArrowRightLeft size={14} />
                    Move Table
                  </button>
                </>
              )}

              {selectedTable.status === 'CLEANING' && (
                <button
                  type="button"
                  onClick={() => {
                    handleCompleteCleaning(selectedTable.id);
                    setIsDetailModalOpen(false);
                  }}
                  style={{
                    padding: '11px 18px',
                    borderRadius: '12px',
                    border: 'none',
                    backgroundColor: '#0F766E',
                    color: '#FFFFFF',
                    fontWeight: 750,
                    fontSize: '0.86rem',
                    cursor: 'pointer',
                    display: 'flex',
                    alignItems: 'center',
                    gap: '6px',
                  }}
                >
                  <Sparkles size={15} />
                  Complete Cleaning & Set Available
                </button>
              )}
            </div>
          </div>
        )}
      </Modal>

      {/* ========================================================= */}
      {/* MODAL 2: ADD NEW TABLE MODAL                              */}
      {/* ========================================================= */}
      <Modal
        isOpen={isAddTableModalOpen}
        onClose={() => {
          setIsAddTableModalOpen(false);
          setAddTableErrors({});
          setAddTableTouched({});
        }}
        title="Add New Dining Table"
      >
        <form onSubmit={handleCreateTable} noValidate style={{ display: 'flex', flexDirection: 'column', gap: '14px' }}>
          <div>
            <label style={{ display: 'block', fontSize: '0.82rem', fontWeight: 700, marginBottom: '6px' }}>
              Table Number <span style={{ color: '#DC2626' }}>*</span>
            </label>
            <input
              type="text"
              required
              placeholder={`e.g. T${tables.length + 1}, VIP-1, P1`}
              value={newTable.tableNumber}
              onChange={(e) => {
                const val = e.target.value;
                setNewTable({ ...newTable, tableNumber: val });
                if (addTableTouched.tableNumber) {
                  const tableNum = val.trim();
                  if (!tableNum) {
                    setAddTableErrors((prev) => ({ ...prev, tableNumber: 'Table number is required (e.g. T15, VIP-1).' }));
                  } else if (!/^[A-Za-z0-9\-_]+$/.test(tableNum)) {
                    setAddTableErrors((prev) => ({ ...prev, tableNumber: 'Only letters, numbers, hyphens, and underscores are allowed.' }));
                  } else if (tables.some((t) => t.tableNumber.trim().toUpperCase() === tableNum.toUpperCase())) {
                    setAddTableErrors((prev) => ({ ...prev, tableNumber: `Table "${tableNum}" already exists! Please use a unique number.` }));
                  } else {
                    setAddTableErrors((prev) => {
                      const c = { ...prev };
                      delete c.tableNumber;
                      return c;
                    });
                  }
                } else if (addTableErrors.tableNumber && val.trim()) {
                  setAddTableErrors((prev) => {
                    const c = { ...prev };
                    delete c.tableNumber;
                    return c;
                  });
                }
              }}
              onBlur={() => {
                setAddTableTouched((prev) => ({ ...prev, tableNumber: true }));
                const tableNum = newTable.tableNumber.trim();
                if (!tableNum) {
                  setAddTableErrors((prev) => ({ ...prev, tableNumber: 'Table number is required (e.g. T15, VIP-1).' }));
                } else if (!/^[A-Za-z0-9\-_]+$/.test(tableNum)) {
                  setAddTableErrors((prev) => ({ ...prev, tableNumber: 'Only letters, numbers, hyphens, and underscores are allowed.' }));
                } else if (tables.some((t) => t.tableNumber.trim().toUpperCase() === tableNum.toUpperCase())) {
                  setAddTableErrors((prev) => ({ ...prev, tableNumber: `Table "${tableNum}" already exists! Please use a unique number.` }));
                }
              }}
              aria-invalid={!!addTableErrors.tableNumber}
              style={{
                width: '100%',
                padding: '9px 12px',
                borderRadius: '8px',
                border: addTableErrors.tableNumber ? '1.5px solid #DC2626' : '1px solid rgba(0, 0, 0, 0.12)',
                boxShadow: addTableErrors.tableNumber ? '0 0 0 1px #DC2626' : 'none',
                boxSizing: 'border-box',
                outline: 'none',
              }}
            />
            {addTableErrors.tableNumber && (
              <span style={{ color: '#DC2626', fontSize: '0.75rem', marginTop: '4px', display: 'flex', alignItems: 'center', gap: '4px' }}>
                <AlertCircle size={12} /> {addTableErrors.tableNumber}
              </span>
            )}
          </div>

          <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '12px' }}>
            <div>
              <label style={{ display: 'block', fontSize: '0.82rem', fontWeight: 700, marginBottom: '6px' }}>
                Seating Capacity <span style={{ color: '#DC2626' }}>*</span>
              </label>
              <select
                value={newTable.seatingCapacity}
                onChange={(e) => {
                  const val = Number(e.target.value);
                  setNewTable({ ...newTable, seatingCapacity: val });
                  if (addTableErrors.seatingCapacity && val >= 1 && val <= 50) {
                    setAddTableErrors((prev) => {
                      const c = { ...prev };
                      delete c.seatingCapacity;
                      return c;
                    });
                  }
                }}
                aria-invalid={!!addTableErrors.seatingCapacity}
                style={{
                  width: '100%',
                  padding: '9px 12px',
                  borderRadius: '8px',
                  border: addTableErrors.seatingCapacity ? '1.5px solid #DC2626' : '1px solid rgba(0, 0, 0, 0.12)',
                  boxSizing: 'border-box',
                  outline: 'none',
                }}
              >
                <option value={2}>2 Seats (Duo)</option>
                <option value={4}>4 Seats (Standard)</option>
                <option value={6}>6 Seats (Family)</option>
                <option value={8}>8 Seats (Group)</option>
                <option value={10}>10 Seats (Banquet / Long)</option>
                <option value={12}>12 Seats</option>
              </select>
              {addTableErrors.seatingCapacity && (
                <span style={{ color: '#DC2626', fontSize: '0.75rem', marginTop: '4px', display: 'flex', alignItems: 'center', gap: '4px' }}>
                  <AlertCircle size={12} /> {addTableErrors.seatingCapacity}
                </span>
              )}
            </div>

            <div>
              <label style={{ display: 'block', fontSize: '0.82rem', fontWeight: 700, marginBottom: '6px' }}>
                Floor / Section <span style={{ color: '#DC2626' }}>*</span>
              </label>
              <select
                value={newTable.section}
                onChange={(e) => {
                  const val = e.target.value;
                  setNewTable({ ...newTable, section: val });
                  if (addTableErrors.section && val.trim()) {
                    setAddTableErrors((prev) => {
                      const c = { ...prev };
                      delete c.section;
                      return c;
                    });
                  }
                }}
                aria-invalid={!!addTableErrors.section}
                style={{
                  width: '100%',
                  padding: '9px 12px',
                  borderRadius: '8px',
                  border: addTableErrors.section ? '1.5px solid #DC2626' : '1px solid rgba(0, 0, 0, 0.12)',
                  boxSizing: 'border-box',
                  outline: 'none',
                  backgroundColor: '#FFFFFF',
                  color: '#1D1D1F',
                  fontWeight: 550,
                  fontSize: '0.85rem',
                  cursor: 'pointer',
                }}
              >
                {floorSections.map((sec) => (
                  <option key={sec} value={sec}>
                    {sec}
                  </option>
                ))}
              </select>
              {addTableErrors.section && (
                <span style={{ color: '#DC2626', fontSize: '0.75rem', marginTop: '4px', display: 'flex', alignItems: 'center', gap: '4px' }}>
                  <AlertCircle size={12} /> {addTableErrors.section}
                </span>
              )}
            </div>
          </div>

          <div style={{ display: 'flex', gap: '10px', marginTop: '10px' }}>
            <button
              type="button"
              onClick={() => {
                setIsAddTableModalOpen(false);
                setAddTableErrors({});
                setAddTableTouched({});
              }}
              style={{
                flex: 1,
                padding: '10px',
                borderRadius: '8px',
                border: '1px solid rgba(0, 0, 0, 0.1)',
                backgroundColor: '#FFFFFF',
                color: '#1D1D1F',
                cursor: 'pointer',
                fontWeight: 650,
              }}
            >
              Cancel
            </button>
            <button
              type="submit"
              style={{
                flex: 1,
                padding: '10px',
                borderRadius: '8px',
                border: 'none',
                backgroundColor: 'var(--primary, #C18553)',
                color: '#FFFFFF',
                cursor: 'pointer',
                fontWeight: 700,
              }}
            >
              Create Table
            </button>
          </div>
        </form>
      </Modal>

      {/* ========================================================= */}
      {/* MODAL 3: TRANSFER / MOVE TABLE MODAL                      */}
      {/* ========================================================= */}
      <Modal
        isOpen={isTransferModalOpen}
        onClose={() => {
          setIsTransferModalOpen(false);
          setTransferTargetId('');
          setTransferError('');
        }}
        title={selectedTable ? `Move Table ${selectedTable.tableNumber}` : 'Move Table'}
      >
        <div style={{ display: 'flex', flexDirection: 'column', gap: '14px' }}>
          <p style={{ margin: 0, fontSize: '0.86rem', color: '#6E6E73' }}>
            Transfer active order from <strong>Table {selectedTable?.tableNumber}</strong> to an available dining table:
          </p>

          <div>
            <label style={{ display: 'block', fontSize: '0.82rem', fontWeight: 700, marginBottom: '6px' }}>
              Select Destination Table: <span style={{ color: '#DC2626' }}>*</span>
            </label>
            <select
              value={transferTargetId}
              onChange={(e) => {
                setTransferTargetId(e.target.value);
                if (transferError && e.target.value) {
                  setTransferError('');
                }
              }}
              aria-invalid={!!transferError}
              style={{
                width: '100%',
                padding: '9px 12px',
                borderRadius: '8px',
                border: transferError ? '1.5px solid #DC2626' : '1px solid rgba(0, 0, 0, 0.12)',
                boxShadow: transferError ? '0 0 0 1px #DC2626' : 'none',
                outline: 'none',
              }}
            >
              <option value="">-- Choose an Available Table --</option>
              {tables
                .filter((t) => t.status === 'AVAILABLE' && t.id !== selectedTable?.id)
                .map((t) => (
                  <option key={t.id} value={t.tableNumber}>
                    {t.tableNumber} ({t.seatingCapacity} Seats - {t.section})
                  </option>
                ))}
            </select>
            {transferError && (
              <span style={{ color: '#DC2626', fontSize: '0.75rem', marginTop: '4px', display: 'flex', alignItems: 'center', gap: '4px' }}>
                <AlertCircle size={12} /> {transferError}
              </span>
            )}
          </div>

          <div style={{ display: 'flex', gap: '10px', marginTop: '10px' }}>
            <button
              type="button"
              onClick={() => {
                setIsTransferModalOpen(false);
                setTransferTargetId('');
                setTransferError('');
              }}
              style={{
                flex: 1,
                padding: '10px',
                borderRadius: '8px',
                border: '1px solid rgba(0, 0, 0, 0.1)',
                backgroundColor: '#FFFFFF',
                color: '#1D1D1F',
                cursor: 'pointer',
                fontWeight: 650,
              }}
            >
              Cancel
            </button>
            <button
              type="button"
              disabled={!transferTargetId}
              onClick={handleTransferTable}
              style={{
                flex: 1,
                padding: '10px',
                borderRadius: '8px',
                border: 'none',
                backgroundColor: '#332218',
                color: '#FFFFFF',
                cursor: transferTargetId ? 'pointer' : 'not-allowed',
                opacity: transferTargetId ? 1 : 0.5,
                fontWeight: 700,
              }}
            >
              Confirm Transfer
            </button>
          </div>
        </div>
      </Modal>
    </div>
  );
};

// Also export TablesLayout as named alias for maximum compatibility
export const TablesLayout = TableLayout;
export default TableLayout;
=======
import React, { useState, useEffect, useMemo, useRef } from 'react';
import { useNavigate } from 'react-router-dom';
import { cafeService } from '../services/cafeService';
import { CafeTable, CafeOrder } from '../types';
import { useToast } from '../context/ToastContext';
import { Modal } from '../common/Modal';
import {
  Grid,
  Users,
  Clock,
  ReceiptIndianRupee,
  Sparkles,
  Search,
  Plus,
  RefreshCw,
  ShoppingBag,
  ArrowRight,
  Layers,
  Wrench,
  CheckCircle,
  AlertCircle,
  X,
  CreditCard,
  ArrowRightLeft,
  ChevronDown,
  Check,
} from 'lucide-react';
import { useCafeLanguage } from './useCafeLanguage';
import { translateDbText } from './dbTranslate';
import { useTenant } from '../hooks/useTenant';
import { CafePageHeader, CafeAlertBanner, CafeStatCard, CafeStatGrid, CafeSearchBar } from './components';
import './TableLayout.css';

/**
 * Smooth ease-out cubic count-up animation hook for statistics counters
 */
const useCountUp = (endValue: number, duration = 650): number => {
  const [displayValue, setDisplayValue] = useState<number>(0);
  const prevEndRef = useRef<number>(0);

  useEffect(() => {
    if (typeof window !== 'undefined' && window.matchMedia('(prefers-reduced-motion: reduce)').matches) {
      setDisplayValue(endValue);
      prevEndRef.current = endValue;
      return;
    }

    const startValue = prevEndRef.current;
    const diff = endValue - startValue;
    if (diff === 0) {
      setDisplayValue(endValue);
      return;
    }

    let startTime: number | null = null;
    let frameId: number;

    const step = (timestamp: number) => {
      if (!startTime) startTime = timestamp;
      const progress = Math.min((timestamp - startTime) / duration, 1);
      // easeOutCubic: 1 - (1 - t)^3
      const ease = 1 - Math.pow(1 - progress, 3);
      setDisplayValue(Math.round(startValue + diff * ease));

      if (progress < 1) {
        frameId = requestAnimationFrame(step);
      } else {
        prevEndRef.current = endValue;
      }
    };

    frameId = requestAnimationFrame(step);
    return () => cancelAnimationFrame(frameId);
  }, [endValue, duration]);

  return displayValue;
};

export const TableLayout: React.FC = () => {
  const navigate = useNavigate();
  const { showToast } = useToast();
  const { language, t: dict } = useCafeLanguage();
  const businessId = useTenant();

  const [tables, setTables] = useState<CafeTable[]>([]);
  const [orders, setOrders] = useState<CafeOrder[]>([]);
  const [loading, setLoading] = useState(true);
  const [backendConnected, setBackendConnected] = useState<boolean>(true);
  const [backendError, setBackendError] = useState<string | null>(null);
  const [isRefreshing, setIsRefreshing] = useState<boolean>(false);
  const isRefreshingRef = useRef<boolean>(false);

  // Filters & Search
  const [selectedSection, setSelectedSection] = useState<string>('ALL');
  const [statusFilter, setStatusFilter] = useState<string>('ALL');
  const [searchQuery, setSearchQuery] = useState<string>('');

  // Modals
  const [selectedTable, setSelectedTable] = useState<CafeTable | null>(null);
  const [isDetailModalOpen, setIsDetailModalOpen] = useState(false);
  const [isAddTableModalOpen, setIsAddTableModalOpen] = useState(false);
  const [isTransferModalOpen, setIsTransferModalOpen] = useState(false);
  const [transferTargetId, setTransferTargetId] = useState<string>('');

  // New Table Form State
  const [newTable, setNewTable] = useState({
    tableNumber: '',
    seatingCapacity: 4,
    section: 'Main Hall',
  });
  const [addTableErrors, setAddTableErrors] = useState<Record<string, string>>({});
  const [addTableTouched, setAddTableTouched] = useState<Record<string, boolean>>({});
  const [transferError, setTransferError] = useState<string>('');

  // Load live data from cafeService strictly from backend
  const loadData = async (): Promise<boolean> => {
    try {
      const [tableList, orderList] = await Promise.all([
        cafeService.getTables(businessId),
        cafeService.getOrders(businessId),
      ]);
      setTables(Array.isArray(tableList) ? tableList : []);
      setOrders(Array.isArray(orderList) ? orderList : []);
      setBackendConnected(true);
      setBackendError(null);

      // Refresh currently selected table modal if open
      setSelectedTable((prev) => {
        if (!prev) return null;
        return tableList.find((t) => t.id === prev.id) || prev;
      });
      return true;
    } catch (err: any) {
      console.error('Failed to load floor tables and orders:', err);
      const msg = err?.message || 'Backend server is not reachable on http://localhost:8080/api.';
      setBackendConnected(false);
      setBackendError(msg);
      setTables([]);
      setOrders([]);
      showToast('error', 'Backend disconnected! ' + msg);
      return false;
    } finally {
      setLoading(false);
    }
  };

  const handleRefresh = async () => {
    if (isRefreshing || isRefreshingRef.current) return;
    isRefreshingRef.current = true;
    setIsRefreshing(true);
    try {
      const ok = await loadData();
      if (ok) {
        showToast('success', 'Tables & floor layout refreshed');
      }
    } catch (err: any) {
      console.error('Failed to refresh tables', err);
      showToast('error', err?.message || 'Failed to refresh tables');
    } finally {
      setIsRefreshing(false);
      isRefreshingRef.current = false;
    }
  };

  useEffect(() => {
    loadData();

    // Event-based real-time reactivity
    const handleUpdate = () => {
      loadData();
    };
    window.addEventListener('cafe_data_updated', handleUpdate);

    // Polling safeguard to keep real-time live ticker in sync (only when visible)
    const interval = setInterval(() => {
      if (typeof document !== 'undefined' && document.hidden) return;
      loadData();
    }, 20000);

    return () => {
      window.removeEventListener('cafe_data_updated', handleUpdate);
      clearInterval(interval);
    };
  }, []);

  // Dropdown states for custom UI
  const [isSectionOpen, setIsSectionOpen] = useState<boolean>(false);
  const [isStatusOpen, setIsStatusOpen] = useState<boolean>(false);
  const sectionDropdownRef = useRef<HTMLDivElement>(null);
  const statusDropdownRef = useRef<HTMLDivElement>(null);

  // Close custom dropdowns on outside click
  useEffect(() => {
    const handleOutsideClick = (e: MouseEvent) => {
      if (sectionDropdownRef.current && !sectionDropdownRef.current.contains(e.target as Node)) {
        setIsSectionOpen(false);
      }
      if (statusDropdownRef.current && !statusDropdownRef.current.contains(e.target as Node)) {
        setIsStatusOpen(false);
      }
    };
    document.addEventListener('mousedown', handleOutsideClick);
    return () => document.removeEventListener('mousedown', handleOutsideClick);
  }, []);
  const sections = useMemo(() => {
    const list = Array.from(new Set(tables.map((t) => t.section?.trim()).filter(Boolean) as string[]));
    if (list.length <= 1) return list;
    return ['ALL', ...list];
  }, [tables]);

  // Section options strictly from existing tables (defaulting cleanly to 'Main Hall')
  const floorSections = useMemo(() => {
    const fromTables = Array.from(new Set(tables.map((t) => t.section?.trim()).filter(Boolean) as string[]));
    return fromTables.length > 0 ? fromTables : ['Main Hall'];
  }, [tables]);

  // Statistics
  const totalCount = tables.length;
  const availableCount = tables.filter((t) => t.status === 'AVAILABLE').length;
  const occupiedCount = tables.filter((t) => t.status === 'OCCUPIED').length;
  const billingCount = tables.filter((t) => t.status === 'BILLING' || t.status === 'BILLED').length;
  const cleaningCount = tables.filter((t) => t.status === 'CLEANING').length;
  const outOfServiceCount = tables.filter((t) => t.status === 'OUT_OF_SERVICE').length;
  const reservedCount = tables.filter((t) => t.status === 'RESERVED').length;

  // Smooth Count Animation for Stats Strip
  const animatedTotal = useCountUp(totalCount);
  const animatedAvailable = useCountUp(availableCount);
  const animatedOccupied = useCountUp(occupiedCount);
  const animatedBilled = useCountUp(billingCount);
  const animatedReserved = useCountUp(reservedCount);
  const animatedOutOfService = useCountUp(outOfServiceCount);

  // Find active order for a given table
  const getActiveOrderForTable = (table: CafeTable) => {
    return orders.find(
      (o) =>
        (o.tableId === table.id || (o.tableNumber && o.tableNumber.toUpperCase() === table.tableNumber.toUpperCase())) &&
        ['OPEN', 'PREPARING', 'READY', 'SERVED', 'BILL_REQUESTED'].includes(o.status.toUpperCase())
    );
  };

  // Count inactive tables (tables marked occupied/cleaning without any live active order)
  const ghostTables = useMemo(() => {
    return tables.filter(
      (t) => (t.status === 'CLEANING' || t.status === 'OCCUPIED' || t.status === 'BILLING') && !getActiveOrderForTable(t)
    );
  }, [tables, orders]);

  const handleResetGhostTables = async () => {
    if (ghostTables.length === 0) return;
    try {
      await Promise.all(
        ghostTables.map((t) => cafeService.updateTableStatus(t.id, 'AVAILABLE').catch(() => null))
      );
      showToast('success', `Reset ${ghostTables.length} inactive table(s) to Available.`);
      await loadData();
    } catch (err: any) {
      showToast('error', err?.message || 'Failed to reset tables');
    }
  };

  // Filtered Tables
  const filteredTables = useMemo(() => {
    return tables.filter((table) => {
      const matchesSection = selectedSection === 'ALL' || table.section.toUpperCase() === selectedSection.toUpperCase();
      const matchesStatus =
        statusFilter === 'ALL' ||
        table.status.toUpperCase() === statusFilter.toUpperCase() ||
        (statusFilter === 'BILLING' && table.status === 'BILLED');

      const matchesSearch =
        searchQuery.trim() === '' ||
        table.tableNumber.toLowerCase().includes(searchQuery.toLowerCase()) ||
        table.section.toLowerCase().includes(searchQuery.toLowerCase()) ||
        (table.note && table.note.toLowerCase().includes(searchQuery.toLowerCase())) ||
        (table.currentOrderNumber && table.currentOrderNumber.toLowerCase().includes(searchQuery.toLowerCase()));

      return matchesSection && matchesStatus && matchesSearch;
    });
  }, [tables, selectedSection, statusFilter, searchQuery]);

  // Table Actions
  const handleOpenPOS = (table: CafeTable) => {
    navigate(`/cafe/pos?table=${encodeURIComponent(table.tableNumber)}`);
  };

  const handleOpenTableDetails = (table: CafeTable) => {
    setSelectedTable(table);
    setIsDetailModalOpen(true);
  };

  const handleRequestBill = async (table: CafeTable) => {
    const activeOrder = getActiveOrderForTable(table);
    if (!activeOrder) {
      showToast('warning', `No active open order found for Table ${table.tableNumber}`);
      return;
    }

    try {
      const bill = await cafeService.requestBill(activeOrder.id);
      showToast('success', `Bill ${bill.billNumber} generated for Table ${table.tableNumber}!`);
      await loadData();
    } catch (err: any) {
      showToast('error', err?.message || 'Failed to request bill');
    }
  };

  const handleSettlePayment = (table: CafeTable) => {
    const activeOrder = getActiveOrderForTable(table);
    const billParam = activeOrder?.billId ? `billId=${activeOrder.billId}&` : '';
    navigate(`/cafe/payments?${billParam}table=${encodeURIComponent(table.tableNumber)}`);
  };

  const handleCompleteCleaning = async (tableId: number | string) => {
    try {
      await cafeService.completeCleaning(tableId);
      showToast('success', `Table cleaned & marked Available!`);
      await loadData();
    } catch (err: any) {
      showToast('error', err?.message || 'Failed to complete cleaning');
    }
  };

  const handleUpdateStatus = async (tableId: number | string, newStatus: string, extraNote?: string) => {
    try {
      await cafeService.updateTableStatus(tableId, newStatus, { note: extraNote });
      showToast('success', `Table status updated to ${newStatus}`);
      await loadData();
    } catch (err: any) {
      showToast('error', err?.message || 'Failed to update table status');
    }
  };

  const validateNewTable = (data: typeof newTable) => {
    const errs: Record<string, string> = {};
    const tableNum = (data.tableNumber || '').trim();
    if (!tableNum) {
      errs.tableNumber = 'Table number is required (e.g. T15, VIP-1).';
    } else if (tableNum.length < 1 || tableNum.length > 10) {
      errs.tableNumber = 'Table number must be between 1 and 10 characters.';
    } else if (!/^[A-Za-z0-9\-_]+$/.test(tableNum)) {
      errs.tableNumber = 'Table number can only contain letters, numbers, hyphens, and underscores.';
    } else if (tables.some((t) => t.tableNumber.trim().toUpperCase() === tableNum.toUpperCase())) {
      errs.tableNumber = `Table "${tableNum}" already exists! Please enter a unique table identifier.`;
    }

    const cap = Number(data.seatingCapacity);
    if (!cap || isNaN(cap) || cap < 1 || cap > 50) {
      errs.seatingCapacity = 'Seating capacity must be between 1 and 50 seats.';
    }

    if (!data.section || !data.section.trim()) {
      errs.section = 'Floor / Section selection is required.';
    }

    return errs;
  };

  const handleCreateTable = async (e: React.FormEvent) => {
    e.preventDefault();
    setAddTableTouched({ tableNumber: true, seatingCapacity: true, section: true });
    const errs = validateNewTable(newTable);
    if (Object.keys(errs).length > 0) {
      setAddTableErrors(errs);
      showToast('error', Object.values(errs)[0]);
      return;
    }

    setAddTableErrors({});
    const tableNum = newTable.tableNumber.trim();
    try {
      await cafeService.createTable({
        businessId,
        tableNumber: tableNum,
        seatingCapacity: Number(newTable.seatingCapacity) || 4,
        section: newTable.section || 'Main Hall',
        status: 'AVAILABLE',
      });
      showToast('success', `Table ${tableNum} added to ${newTable.section}!`);
      setIsAddTableModalOpen(false);
      setNewTable({ tableNumber: '', seatingCapacity: 4, section: 'Main Hall' });
      setAddTableErrors({});
      setAddTableTouched({});
      await loadData();
    } catch (err: any) {
      showToast('error', err?.message || 'Failed to create table');
    }
  };

  const handleTransferTable = async () => {
    if (!selectedTable) return;
    if (!transferTargetId) {
      setTransferError('Please select a destination table.');
      showToast('error', 'Please select a destination table');
      return;
    }
    setTransferError('');

    const target = tables.find(
      (t) =>
        t.tableNumber.toUpperCase() === transferTargetId.toUpperCase() ||
        t.id === Number(transferTargetId)
    );
    if (!target) {
      setTransferError('Target table not found or unavailable.');
      showToast('error', 'Target table not found');
      return;
    }

    const activeOrder = getActiveOrderForTable(selectedTable);
    if (!activeOrder) {
      showToast('warning', 'No active order to transfer');
      return;
    }

    try {
      await cafeService.transferTable(selectedTable.id, target.id);
      showToast('success', `Transferred Order ${activeOrder.orderNumber} from ${selectedTable.tableNumber} to ${target.tableNumber}!`);
      setIsTransferModalOpen(false);
      setIsDetailModalOpen(false);
      setTransferTargetId('');
      setTransferError('');
      await loadData();
    } catch (err: any) {
      showToast('error', err?.message || 'Failed to transfer table');
    }
  };

  // Status Styling Configuration
  const getStatusBadge = (status: string) => {
    switch (status.toUpperCase()) {
      case 'AVAILABLE':
        return { label: 'Available', bg: '#EDF3EC', text: '#2A6836', border: '#D3E5D2' };
      case 'OCCUPIED':
        return { label: 'Occupied', bg: '#FBEDD6', text: '#9B620C', border: '#F3DCB4' };
      case 'BILLING':
      case 'BILLED':
        return { label: 'Billing', bg: '#FFEAE7', text: '#C43827', border: '#FFD2CC' };
      case 'CLEANING':
        return { label: 'Cleaning', bg: '#FAF0E4', text: '#7B6252', border: '#EEDFCF' };
      case 'RESERVED':
        return { label: 'Reserved', bg: '#E7F3F8', text: '#205E85', border: '#CFE6F2' };
      case 'OUT_OF_SERVICE':
      default:
        return { label: 'Out of Service', bg: '#FAF0E4', text: '#7B6252', border: '#EEDFCF' };
    }
  };

  const activeSelectedOrder = selectedTable ? getActiveOrderForTable(selectedTable) : null;

  return (
    <div className="cafe-floor-container animate-fade-slide-up">
      {/* 0. BACKEND ERROR ALERT BANNER */}
      {backendError && (
        <CafeAlertBanner
          variant="error"
          title="Connection Error"
          message={backendError}
          onRetry={handleRefresh}
          isRetrying={isRefreshing}
          action={
            ghostTables.length > 0 ? (
              <button
                type="button"
                onClick={handleResetGhostTables}
                className="btn btn-sm btn-outline"
                style={{
                  height: '32px',
                  borderRadius: '6px',
                  fontSize: '0.78rem',
                  fontWeight: 600,
                  color: '#15803D',
                  borderColor: '#BBF7D0',
                  backgroundColor: '#F0FDF4',
                  padding: '0 12px',
                  display: 'inline-flex',
                  alignItems: 'center',
                  gap: '6px',
                }}
                title="Reset tables marked occupied/cleaning that have no active orders"
              >
                <Sparkles size={13} color="#15803D" />
                <span>Clear Inactive ({ghostTables.length})</span>
              </button>
            ) : undefined
          }
        />
      )}

      {/* 1. HEADER SECTION */}
      <CafePageHeader
        title={dict.tables.title}
        subtitle={dict.tables.subtitle}
        actions={
          <>
            <button
              type="button"
              onClick={handleRefresh}
              disabled={isRefreshing}
              aria-label="Refresh Tables & Floor Layout"
              className="cafe-btn cafe-btn--outline"
              style={{ height: '36px' }}
            >
              <RefreshCw size={14} className={isRefreshing ? 'animate-spin' : ''} />
              <span>{isRefreshing ? dict.common.loading || 'Refreshing...' : dict.common.refresh}</span>
            </button>

            <button
              type="button"
              onClick={() => setIsAddTableModalOpen(true)}
              className="cafe-btn cafe-btn--primary"
              style={{ height: '36px' }}
            >
              <Plus size={15} strokeWidth={2.4} />
              <span>{dict.tables.addTableBtn.replace(/^\+\s*/, '')}</span>
            </button>

            <button
              type="button"
              onClick={() => navigate('/cafe/pos')}
              className="cafe-btn cafe-btn--pos"
              style={{ height: '36px' }}
            >
              <ShoppingBag size={15} />
              <span>{dict.dashboard.openLivePosBtn}</span>
              <ArrowRight size={14} />
            </button>
          </>
        }
      />

      {/* 2. STATS & METRICS STRIP */}
      <CafeStatGrid minWidth={140} gap="12px">
        {[
          { label: dict.tables.allTables, count: animatedTotal, variant: 'neutral' as const },
          { label: dict.tables.available, count: animatedAvailable, variant: 'green' as const },
          { label: dict.tables.occupied, count: animatedOccupied, variant: 'amber' as const },
          { label: dict.tables.billed, count: animatedBilled, variant: 'blue' as const },
          { label: dict.tables.reserved, count: animatedReserved, variant: 'purple' as const },
          { label: 'Out of Service', count: animatedOutOfService, variant: 'neutral' as const },
        ].map((stat) => (
          <CafeStatCard
            key={stat.label}
            label={stat.label}
            value={stat.count}
            variant={stat.variant}
          />
        ))}
      </CafeStatGrid>

      {/* 3. CONTROLS: SEARCH ON LEFT, STATUS & SECTION DROPDOWNS ON RIGHT WITH SPACE BETWEEN */}
      <div className="cafe-floor-controls-bar">
        {/* Left: Search Bar */}
        <div className="cafe-floor-search-area">
          <CafeSearchBar
            placeholder={dict.tables.searchPlaceholder}
            value={searchQuery}
            onChange={setSearchQuery}
            maxWidth="280px"
          />
        </div>

        {/* Right: Section & Status Dropdowns */}
        <div className="cafe-floor-status-area">
          {sections.length > 1 && (
            <div className="cafe-custom-dropdown" ref={sectionDropdownRef}>
              <button
                type="button"
                className={`cafe-custom-dropdown-trigger ${isSectionOpen ? 'open' : ''}`}
                onClick={() => {
                  setIsSectionOpen(!isSectionOpen);
                  setIsStatusOpen(false);
                }}
                aria-expanded={isSectionOpen}
                aria-label="Filter by Section"
              >
                <span className="cafe-custom-dropdown-title">
                  {selectedSection === 'ALL' ? dict.tables.allSections : selectedSection}
                </span>
                <ChevronDown size={14} className={`cafe-custom-dropdown-arrow ${isSectionOpen ? 'rotated' : ''}`} />
              </button>

              {isSectionOpen && (
                <div className="cafe-custom-dropdown-menu">
                  {sections.map((sec) => {
                    const isSelected = selectedSection === sec;
                    const count = sec === 'ALL'
                      ? tables.length
                      : tables.filter((t) => t.section?.toUpperCase() === sec.toUpperCase()).length;
                    return (
                      <button
                        key={sec}
                        type="button"
                        className={`cafe-custom-dropdown-item ${isSelected ? 'selected' : ''}`}
                        onClick={() => {
                          setSelectedSection(sec);
                          setIsSectionOpen(false);
                        }}
                      >
                        <span className="cafe-custom-dropdown-item-text">
                          {sec === 'ALL' ? dict.tables.allSections : sec}
                        </span>
                        <div className="cafe-custom-dropdown-item-meta">
                          <span className="cafe-custom-dropdown-badge">{count}</span>
                          {isSelected && <Check size={14} className="cafe-custom-dropdown-check" />}
                        </div>
                      </button>
                    );
                  })}
                </div>
              )}
            </div>
          )}

          {/* Status Custom Dropdown */}
          <div className="cafe-custom-dropdown" ref={statusDropdownRef}>
            <button
              type="button"
              className={`cafe-custom-dropdown-trigger ${isStatusOpen ? 'open' : ''}`}
              onClick={() => {
                setIsStatusOpen(!isStatusOpen);
                setIsSectionOpen(false);
              }}
              aria-expanded={isStatusOpen}
              aria-label="Filter by Status"
            >
              <span className="cafe-custom-dropdown-title">
                {statusFilter === 'ALL'
                  ? dict.tables.allStatuses
                  : statusFilter === 'AVAILABLE'
                  ? dict.tables.available
                  : statusFilter === 'OCCUPIED'
                  ? dict.tables.occupied
                  : statusFilter === 'BILLING'
                  ? dict.tables.billed
                  : statusFilter === 'CLEANING'
                  ? dict.tables.cleaning
                  : statusFilter === 'RESERVED'
                  ? dict.tables.reserved
                  : 'Out of Service'}
              </span>
              <ChevronDown size={14} className={`cafe-custom-dropdown-arrow ${isStatusOpen ? 'rotated' : ''}`} />
            </button>

            {isStatusOpen && (
              <div className="cafe-custom-dropdown-menu">
                {[
                  { id: 'ALL', label: dict.tables.allStatuses, count: tables.length },
                  { id: 'AVAILABLE', label: dict.tables.available, count: availableCount },
                  { id: 'OCCUPIED', label: dict.tables.occupied, count: occupiedCount },
                  { id: 'BILLING', label: dict.tables.billed, count: billingCount },
                  { id: 'CLEANING', label: dict.tables.cleaning, count: cleaningCount },
                  { id: 'RESERVED', label: dict.tables.reserved, count: reservedCount },
                  { id: 'OUT_OF_SERVICE', label: 'Out of Service', count: outOfServiceCount },
                ].map((st) => {
                  const isSelected = statusFilter === st.id;
                  return (
                    <button
                      key={st.id}
                      type="button"
                      className={`cafe-custom-dropdown-item ${isSelected ? 'selected' : ''}`}
                      onClick={() => {
                        setStatusFilter(st.id);
                        setIsStatusOpen(false);
                      }}
                    >
                      <span className="cafe-custom-dropdown-item-text">{st.label}</span>
                      <div className="cafe-custom-dropdown-item-meta">
                        <span className="cafe-custom-dropdown-badge">{st.count}</span>
                        {isSelected && <Check size={14} className="cafe-custom-dropdown-check" />}
                      </div>
                    </button>
                  );
                })}
              </div>
            )}
          </div>
        </div>
      </div>

      {/* 4. INTERACTIVE TABLE GRID */}
      {loading ? (
        <div
          key={`floor-grid-${selectedSection}-${statusFilter}-${searchQuery ? 's' : 'a'}`}
          className="cafe-floor-grid animate-fade-slide-up"
          style={{
            display: 'grid',
            gridTemplateColumns: 'repeat(auto-fill, minmax(min(100%, 280px), 1fr))',
            gap: '16px',
          }}
        >
          {[1, 2, 3, 4, 5, 6].map((k) => (
            <div
              key={k}
              style={{
                backgroundColor: '#FFFFFF',
                borderRadius: '14px',
                border: '1px solid rgba(0, 0, 0, 0.06)',
                padding: '20px',
                height: '170px',
                display: 'flex',
                flexDirection: 'column',
                justifyContent: 'space-between',
                opacity: 0.6,
              }}
            >
              <div style={{ display: 'flex', justifyContent: 'space-between' }}>
                <div style={{ width: '60px', height: '24px', backgroundColor: '#F3F4F6', borderRadius: '6px' }} />
                <div style={{ width: '80px', height: '22px', backgroundColor: '#F3F4F6', borderRadius: '8px' }} />
              </div>
              <div style={{ width: '100px', height: '16px', backgroundColor: '#F3F4F6', borderRadius: '4px' }} />
              <div style={{ width: '100%', height: '36px', backgroundColor: '#F3F4F6', borderRadius: '6px' }} />
            </div>
          ))}
        </div>
      ) : filteredTables.length === 0 ? (
        <div
          style={{
            backgroundColor: '#FFFFFF',
            padding: '48px 24px',
            borderRadius: '14px',
            textAlign: 'center',
            border: '1px dashed #EEDFCF',
            color: '#64748B',
          }}
        >
          <Grid size={40} style={{ opacity: 0.35, marginBottom: '12px', color: 'var(--text-primary, #332218)' }} />
          <h3 style={{ margin: '0 0 6px', color: '#332218', fontFamily: "'Outfit', sans-serif" }}>
            No Tables Found
          </h3>
          <p style={{ margin: 0, fontSize: '0.88rem' }}>
            No tables match your selected section or status filters.
          </p>
          <button
            type="button"
            onClick={() => {
              setSelectedSection('ALL');
              setStatusFilter('ALL');
              setSearchQuery('');
            }}
            style={{
              marginTop: '16px',
              padding: '8px 18px',
              borderRadius: '8px',
              border: '1px solid #EEDFCF',
              backgroundColor: '#FFFFFF',
              color: '#332218',
              fontSize: '0.82rem',
              fontWeight: 650,
              cursor: 'pointer',
              transition: 'all 0.15s ease',
            }}
          >
            Clear Filters
          </button>
        </div>
      ) : (
        <div
          style={{
            display: 'grid',
            gridTemplateColumns: 'repeat(auto-fill, minmax(min(100%, 280px), 1fr))',
            gap: '16px',
          }}
        >
          {filteredTables.map((table) => {
            const badge = getStatusBadge(table.status);
            const activeOrder = getActiveOrderForTable(table);
            const isAvail = table.status === 'AVAILABLE';
            const isOcc = table.status === 'OCCUPIED';
            const isBilling = table.status === 'BILLING' || table.status === 'BILLED';
            const isCleaning = table.status === 'CLEANING';
            const isReserved = table.status === 'RESERVED';
            const isOut = table.status === 'OUT_OF_SERVICE';

            const accentColor = isAvail
              ? '#16A34A'
              : isOcc
              ? '#D97706'
              : isCleaning
              ? '#0D9488'
              : isBilling
              ? '#C18553'
              : isReserved
              ? '#7C3AED'
              : '#94A3B8';

            const elapsedMins = activeOrder?.createdAt
              ? Math.max(0, Math.floor((Date.now() - new Date(activeOrder.createdAt).getTime()) / 60000))
              : null;
            const isOverdue = (isOcc || isBilling) && elapsedMins !== null && elapsedMins >= 45;

            const tableShape =
              table.seatingCapacity <= 2
                ? 'Round 2-Seat'
                : table.seatingCapacity <= 4
                ? 'Square 4-Seat'
                : 'Booth 6-Seat';

            return (
              <div
                key={table.id}
                role="button"
                tabIndex={0}
                aria-label={`Table ${table.tableNumber}, ${table.seatingCapacity} seats, ${table.status}`}
                onClick={() => handleOpenTableDetails(table)}
                onKeyDown={(e) => {
                  if (e.key === 'Enter' || e.key === ' ') {
                    e.preventDefault();
                    handleOpenTableDetails(table);
                  }
                }}
                className={`cafe-floor-card-item ${isOverdue ? 'cafe-table-overdue-pulse' : ''}`}
              >
                {/* 1. Header: Table Number & Capacity left, Status Pill right */}
                <div>
                  <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start' }}>
                    <div>
                      <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
                        <span
                          style={{
                            fontSize: '1.2rem',
                            fontWeight: 700,
                            color: '#22201D',
                            letterSpacing: '-0.02em',
                          }}
                        >
                          {table.tableNumber}
                        </span>
                        <span
                          style={{
                            fontSize: '0.74rem',
                            color: '#7B6252',
                            fontWeight: 500,
                          }}
                        >
                          • {tableShape}
                        </span>
                        {elapsedMins !== null && (
                          <span
                            className={`cafe-table-time-tag ${isOverdue ? 'overdue' : ''}`}
                            title={`Session duration: ${elapsedMins}m${isOverdue ? ' (Overdue > 45m)' : ''}`}
                          >
                            <Clock size={11} strokeWidth={2.2} />
                            <span>{elapsedMins}m</span>
                          </span>
                        )}
                      </div>
                      <div style={{ fontSize: '0.78rem', color: '#9B9A97', marginTop: '2px', fontWeight: 500 }}>
                        {translateDbText(table.section, language)}
                      </div>
                    </div>

                    {/* Clean Status Pill, soft tint, no harsh border or dot */}
                    <div
                      className="cafe-table-status-pill"
                      style={{
                        display: 'inline-flex',
                        alignItems: 'center',
                        padding: '4px 9px',
                        borderRadius: '9999px',
                        backgroundColor: badge.bg,
                        color: badge.text,
                        fontSize: '0.72rem',
                        fontWeight: 600,
                        letterSpacing: '0.02em',
                      }}
                    >
                      <span>{translateDbText(table.status, language) || badge.label}</span>
                    </div>
                  </div>

                  {/* 2. Middle Content: Integrated session metrics without artificial nested boxes */}
                  {(isOcc || isBilling) && activeOrder ? (
                    <div style={{ margin: '14px 0 8px' }}>
                      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'baseline' }}>
                        <span style={{ fontSize: '0.82rem', fontWeight: 600, color: '#332218' }}>
                          {activeOrder.orderNumber}
                        </span>
                        <strong
                          style={{
                            fontSize: '1.15rem',
                            fontWeight: 700,
                            color: isBilling ? '#8C5B3D' : '#B45309',
                            fontVariantNumeric: 'tabular-nums',
                          }}
                        >
                          ₹{activeOrder.totalAmount}
                        </strong>
                      </div>
                      <div style={{ fontSize: '0.74rem', color: '#7B6252', marginTop: '3px' }}>
                        {activeOrder.items?.length || 0} items • {table.guests || table.seatingCapacity} guests
                      </div>
                    </div>
                  ) : isOcc && !activeOrder ? (
                    <div
                      style={{
                        margin: '14px 0 8px',
                        display: 'flex',
                        alignItems: 'center',
                        gap: '6px',
                        color: '#B45309',
                        fontSize: '0.78rem',
                        fontWeight: 500,
                      }}
                    >
                      <Clock size={13} color="#B45309" style={{ flexShrink: 0 }} />
                      <span>Seated (No active ticket)</span>
                    </div>
                  ) : isReserved && table.note ? (
                    <div
                      style={{
                        margin: '14px 0 8px',
                        fontSize: '0.76rem',
                        color: '#6D28D9',
                        fontWeight: 500,
                      }}
                    >
                      {table.note}
                    </div>
                  ) : isCleaning ? (
                    <div
                      style={{
                        margin: '14px 0 8px',
                        display: 'flex',
                        alignItems: 'center',
                        gap: '6px',
                        color: '#0F766E',
                        fontSize: '0.78rem',
                        fontWeight: 500,
                      }}
                    >
                      <Sparkles size={13} color="#0F766E" style={{ flexShrink: 0 }} />
                      <span>Needs sanitization</span>
                    </div>
                  ) : (
                    /* Natural breathing space for ready tables */
                    <div style={{ height: '24px' }} />
                  )}
                </div>

                {/* 3. Action Buttons - Solid, tactile product controls without wireframe borders */}
                <div
                  style={{
                    paddingTop: '12px',
                    borderTop: '1px solid #FAF0E4',
                    display: 'flex',
                    gap: '8px',
                    marginTop: 'auto',
                  }}
                  onClick={(e) => e.stopPropagation()}
                >
                  {isAvail ? (
                    <button
                      type="button"
                      onClick={() => handleOpenPOS(table)}
                      style={{
                        width: '100%',
                        height: '34px',
                        borderRadius: '6px',
                        border: 'none',
                        backgroundColor: '#C18553',
                        color: '#FFFFFF',
                        fontSize: '0.82rem',
                        fontWeight: 600,
                        cursor: 'pointer',
                        display: 'flex',
                        alignItems: 'center',
                        justifyContent: 'center',
                        gap: '6px',
                        transition: 'background-color 0.15s ease',
                      }}
                      onMouseEnter={(e) => { e.currentTarget.style.backgroundColor = '#A5663D'; }}
                      onMouseLeave={(e) => { e.currentTarget.style.backgroundColor = '#C18553'; }}
                    >
                      <Plus size={14} />
                      <span>Start Order</span>
                    </button>
                  ) : isOcc ? (
                    activeOrder ? (
                      <>
                        <button
                          type="button"
                          onClick={() => handleOpenPOS(table)}
                          style={{
                            flex: 1,
                            height: '34px',
                            borderRadius: '6px',
                            border: 'none',
                            backgroundColor: '#F7F7F5',
                            color: '#332218',
                            fontSize: '0.80rem',
                            fontWeight: 600,
                            cursor: 'pointer',
                            display: 'flex',
                            alignItems: 'center',
                            justifyContent: 'center',
                            gap: '5px',
                            transition: 'background-color 0.15s ease',
                          }}
                          onMouseEnter={(e) => { e.currentTarget.style.backgroundColor = '#EBEBE9'; }}
                          onMouseLeave={(e) => { e.currentTarget.style.backgroundColor = '#F7F7F5'; }}
                        >
                          <ShoppingBag size={13} />
                          <span>POS</span>
                        </button>
                        <button
                          type="button"
                          onClick={() => handleRequestBill(table)}
                          style={{
                            flex: 1,
                            height: '34px',
                            borderRadius: '6px',
                            border: 'none',
                            backgroundColor: '#FAF0E4',
                            color: '#C18553',
                            fontSize: '0.80rem',
                            fontWeight: 600,
                            cursor: 'pointer',
                            display: 'flex',
                            alignItems: 'center',
                            justifyContent: 'center',
                            gap: '5px',
                            transition: 'background-color 0.15s ease',
                          }}
                          onMouseEnter={(e) => { e.currentTarget.style.backgroundColor = '#F2E0CD'; }}
                          onMouseLeave={(e) => { e.currentTarget.style.backgroundColor = '#FAF0E4'; }}
                        >
                          <ReceiptIndianRupee size={13} />
                          <span>Bill</span>
                        </button>
                      </>
                    ) : (
                      <>
                        <button
                          type="button"
                          onClick={() => handleOpenPOS(table)}
                          style={{
                            flex: 1,
                            height: '34px',
                            borderRadius: '6px',
                            border: 'none',
                            backgroundColor: '#C18553',
                            color: '#FFFFFF',
                            fontSize: '0.80rem',
                            fontWeight: 600,
                            cursor: 'pointer',
                            display: 'flex',
                            alignItems: 'center',
                            justifyContent: 'center',
                            gap: '4px',
                            transition: 'background-color 0.15s ease',
                          }}
                          onMouseEnter={(e) => { e.currentTarget.style.backgroundColor = '#A5663D'; }}
                          onMouseLeave={(e) => { e.currentTarget.style.backgroundColor = '#C18553'; }}
                        >
                          <Plus size={13} />
                          <span>Order</span>
                        </button>
                        <button
                          type="button"
                          onClick={() => handleUpdateStatus(table.id, 'AVAILABLE')}
                          style={{
                            flex: 1,
                            height: '34px',
                            borderRadius: '6px',
                            border: 'none',
                            backgroundColor: '#F7F7F5',
                            color: '#332218',
                            fontSize: '0.80rem',
                            fontWeight: 600,
                            cursor: 'pointer',
                            display: 'flex',
                            alignItems: 'center',
                            justifyContent: 'center',
                            gap: '4px',
                            transition: 'background-color 0.15s ease',
                          }}
                          onMouseEnter={(e) => { e.currentTarget.style.backgroundColor = '#EBEBE9'; }}
                          onMouseLeave={(e) => { e.currentTarget.style.backgroundColor = '#F7F7F5'; }}
                        >
                          <span>Avail</span>
                        </button>
                      </>
                    )
                  ) : isBilling ? (
                    <button
                      type="button"
                      onClick={() => handleSettlePayment(table)}
                      style={{
                        width: '100%',
                        height: '34px',
                        borderRadius: '6px',
                        border: 'none',
                        backgroundColor: '#16A34A',
                        color: '#FFFFFF',
                        fontSize: '0.82rem',
                        fontWeight: 600,
                        cursor: 'pointer',
                        display: 'flex',
                        alignItems: 'center',
                        justifyContent: 'center',
                        gap: '6px',
                        transition: 'background-color 0.15s ease',
                      }}
                      onMouseEnter={(e) => { e.currentTarget.style.backgroundColor = '#15803D'; }}
                      onMouseLeave={(e) => { e.currentTarget.style.backgroundColor = '#16A34A'; }}
                    >
                      <CreditCard size={14} />
                      <span>Settle & Pay Bill</span>
                    </button>
                  ) : isCleaning ? (
                    <button
                      type="button"
                      onClick={() => handleUpdateStatus(table.id, 'AVAILABLE')}
                      style={{
                        width: '100%',
                        height: '34px',
                        borderRadius: '6px',
                        border: 'none',
                        backgroundColor: '#F0FDFA',
                        color: '#0F766E',
                        fontSize: '0.80rem',
                        fontWeight: 600,
                        cursor: 'pointer',
                        display: 'flex',
                        alignItems: 'center',
                        justifyContent: 'center',
                        gap: '6px',
                        transition: 'background-color 0.15s ease',
                      }}
                      onMouseEnter={(e) => { e.currentTarget.style.backgroundColor = '#CCFBF1'; }}
                      onMouseLeave={(e) => { e.currentTarget.style.backgroundColor = '#F0FDFA'; }}
                    >
                      <Sparkles size={14} />
                      <span>Mark Cleaned</span>
                    </button>
                  ) : (
                    <button
                      type="button"
                      onClick={() => handleUpdateStatus(table.id, 'AVAILABLE')}
                      style={{
                        width: '100%',
                        height: '34px',
                        borderRadius: '6px',
                        border: 'none',
                        backgroundColor: '#F7F7F5',
                        color: '#332218',
                        fontSize: '0.80rem',
                        fontWeight: 600,
                        cursor: 'pointer',
                        transition: 'background-color 0.15s ease',
                      }}
                      onMouseEnter={(e) => { e.currentTarget.style.backgroundColor = '#EBEBE9'; }}
                      onMouseLeave={(e) => { e.currentTarget.style.backgroundColor = '#F7F7F5'; }}
                    >
                      <span>Make Available</span>
                    </button>
                  )}
                </div>
              </div>
            );
          })}
        </div>
      )}

      {/* ========================================================= */}
      {/* MODAL 1: TABLE DETAILS & ORDER ACTION SHEET               */}
      {/* ========================================================= */}
      <Modal
        isOpen={isDetailModalOpen}
        onClose={() => setIsDetailModalOpen(false)}
        title={selectedTable ? `Table ${selectedTable.tableNumber} Management` : 'Table Details'}
        maxWidth="640px"
      >
        {selectedTable && (
          <div style={{ display: 'flex', flexDirection: 'column', gap: '16px' }}>
            {/* Top Table Summary */}
            <div
              style={{
                display: 'flex',
                justifyContent: 'space-between',
                alignItems: 'center',
                padding: '14px 18px',
                borderRadius: '14px',
                backgroundColor: 'rgba(0, 0, 0, 0.03)',
              }}
            >
              <div>
                <span style={{ fontSize: '1.3rem', fontWeight: 900 }}>{selectedTable.tableNumber}</span>
                <span style={{ fontSize: '0.84rem', color: '#6E6E73', marginLeft: '10px' }}>
                  {selectedTable.section} • {selectedTable.seatingCapacity} Seats
                </span>
              </div>
              <span
                style={{
                  fontSize: '0.8rem',
                  fontWeight: 800,
                  padding: '4px 12px',
                  borderRadius: '8px',
                  ...getStatusBadge(selectedTable.status),
                }}
              >
                {selectedTable.status}
              </span>
            </div>

            {/* Quick Status Override Dropdown */}
            <div style={{ display: 'flex', alignItems: 'center', gap: '10px' }}>
              <label style={{ fontSize: '0.82rem', fontWeight: 700, color: '#6E6E73' }}>
                Change Table Status:
              </label>
              <select
                value={selectedTable.status}
                onChange={(e) => {
                  const targetStatus = e.target.value;
                  if (activeSelectedOrder && (selectedTable.status === 'OCCUPIED' || selectedTable.status === 'BILLING') && targetStatus === 'AVAILABLE') {
                    const confirmClear = window.confirm(
                      `Table ${selectedTable.tableNumber} has an active order (${activeSelectedOrder.orderNumber} for ₹${activeSelectedOrder.totalAmount}). Are you sure you want to mark it Available without settling payment?`
                    );
                    if (!confirmClear) return;
                  }
                  handleUpdateStatus(selectedTable.id, targetStatus);
                }}
                style={{
                  flex: 1,
                  padding: '7px 12px',
                  borderRadius: '8px',
                  border: '1px solid rgba(0, 0, 0, 0.12)',
                  fontSize: '0.82rem',
                  fontWeight: 650,
                  outline: 'none',
                }}
              >
                <option value="AVAILABLE">AVAILABLE (Open for Guests)</option>
                <option value="OCCUPIED">OCCUPIED (Active Dining)</option>
                <option value="BILLING">BILLING (Bill Requested)</option>
                <option value="CLEANING">CLEANING (Sanitization Needed)</option>
                <option value="RESERVED">RESERVED</option>
                <option value="OUT_OF_SERVICE">OUT OF SERVICE (Maintenance)</option>
              </select>
            </div>

            {/* Active Order Details if Dining */}
            {activeSelectedOrder ? (
              <div
                style={{
                  border: '1px solid rgba(0, 0, 0, 0.08)',
                  borderRadius: '14px',
                  padding: '16px',
                  backgroundColor: '#FFFFFF',
                }}
              >
                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '12px' }}>
                  <div>
                    <h4 style={{ margin: 0, fontSize: '0.98rem', fontWeight: 800 }}>
                      Active Ticket: {activeSelectedOrder.orderNumber}
                    </h4>
                    <span style={{ fontSize: '0.76rem', color: '#86868B' }}>
                      Started {new Date(activeSelectedOrder.createdAt).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })} • Type: {activeSelectedOrder.orderType}
                    </span>
                  </div>
                  <span style={{ fontSize: '0.8rem', fontWeight: 800, color: '#C45500', backgroundColor: '#FFF1E6', padding: '3px 8px', borderRadius: '6px' }}>
                    {activeSelectedOrder.status}
                  </span>
                </div>

                {/* Items List */}
                <div style={{ maxHeight: '180px', overflowY: 'auto', display: 'flex', flexDirection: 'column', gap: '6px', marginBottom: '12px' }}>
                  {activeSelectedOrder.items?.map((item, idx) => (
                    <div
                      key={idx}
                      style={{
                        display: 'flex',
                        justifyContent: 'space-between',
                        fontSize: '0.84rem',
                        padding: '4px 0',
                        borderBottom: '1px solid rgba(0, 0, 0, 0.04)',
                      }}
                    >
                      <span>
                        <strong style={{ color: '#E06A26' }}>{item.quantity}x</strong> {item.itemName}
                      </span>
                      <strong>₹{item.totalPrice}</strong>
                    </div>
                  ))}
                </div>

                {/* Order Totals */}
                <div
                  style={{
                    paddingTop: '10px',
                    borderTop: '1px solid rgba(0, 0, 0, 0.08)',
                    display: 'flex',
                    justifyContent: 'space-between',
                    alignItems: 'center',
                  }}
                >
                  <span style={{ fontSize: '0.84rem', color: '#6E6E73' }}>
                    Subtotal: ₹{activeSelectedOrder.subtotal} + Tax: ₹{activeSelectedOrder.taxAmount}
                  </span>
                  <div style={{ fontSize: '1.25rem', fontWeight: 900, color: '#1D1D1F' }}>
                    Total: ₹{activeSelectedOrder.totalAmount}
                  </div>
                </div>
              </div>
            ) : (
              <div
                style={{
                  padding: '24px',
                  borderRadius: '14px',
                  backgroundColor: 'rgba(0, 0, 0, 0.02)',
                  textAlign: 'center',
                  color: '#86868B',
                  fontSize: '0.88rem',
                }}
              >
                No active food order on this table currently.
              </div>
            )}

            {/* Modal Actions */}
            <div style={{ display: 'flex', gap: '10px', flexWrap: 'wrap', marginTop: '6px' }}>
              <button
                type="button"
                onClick={() => {
                  setIsDetailModalOpen(false);
                  handleOpenPOS(selectedTable);
                }}
                style={{
                  flex: 1,
                  minWidth: '160px',
                  padding: '11px 16px',
                  borderRadius: '12px',
                  border: 'none',
                  background: 'linear-gradient(135deg, #E06A26 0%, #C45500 100%)',
                  color: '#FFFFFF',
                  fontWeight: 700,
                  fontSize: '0.86rem',
                  cursor: 'pointer',
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'center',
                  gap: '6px',
                }}
              >
                <ShoppingBag size={15} />
                Open Live POS Terminal
              </button>

              {activeSelectedOrder && (
                <>
                  <button
                    type="button"
                    onClick={() => {
                      handleRequestBill(selectedTable);
                    }}
                    style={{
                      padding: '11px 16px',
                      borderRadius: '12px',
                      border: '1px solid rgba(126, 34, 206, 0.3)',
                      backgroundColor: '#F3E8FF',
                      color: '#7E22CE',
                      fontWeight: 750,
                      fontSize: '0.86rem',
                      cursor: 'pointer',
                      display: 'flex',
                      alignItems: 'center',
                      gap: '6px',
                    }}
                  >
                    <ReceiptIndianRupee size={15} />
                    Request Bill
                  </button>

                  <button
                    type="button"
                    onClick={() => {
                      setIsDetailModalOpen(false);
                      handleSettlePayment(selectedTable);
                    }}
                    style={{
                      padding: '11px 16px',
                      borderRadius: '12px',
                      border: 'none',
                      backgroundColor: '#332218',
                      color: '#FFFFFF',
                      fontWeight: 700,
                      fontSize: '0.86rem',
                      cursor: 'pointer',
                      display: 'flex',
                      alignItems: 'center',
                      gap: '6px',
                    }}
                  >
                    <CreditCard size={15} />
                    <span>Settle Payment</span>
                    <ArrowRight size={14} />
                  </button>

                  <button
                    type="button"
                    onClick={() => setIsTransferModalOpen(true)}
                    style={{
                      padding: '11px 14px',
                      borderRadius: '12px',
                      border: '1px solid rgba(0, 0, 0, 0.1)',
                      backgroundColor: '#FFFFFF',
                      color: '#1D1D1F',
                      fontWeight: 650,
                      fontSize: '0.84rem',
                      cursor: 'pointer',
                      display: 'flex',
                      alignItems: 'center',
                      gap: '6px',
                    }}
                  >
                    <ArrowRightLeft size={14} />
                    Move Table
                  </button>
                </>
              )}

              {selectedTable.status === 'CLEANING' && (
                <button
                  type="button"
                  onClick={() => {
                    handleCompleteCleaning(selectedTable.id);
                    setIsDetailModalOpen(false);
                  }}
                  style={{
                    padding: '11px 18px',
                    borderRadius: '12px',
                    border: 'none',
                    backgroundColor: '#0F766E',
                    color: '#FFFFFF',
                    fontWeight: 750,
                    fontSize: '0.86rem',
                    cursor: 'pointer',
                    display: 'flex',
                    alignItems: 'center',
                    gap: '6px',
                  }}
                >
                  <Sparkles size={15} />
                  Complete Cleaning & Set Available
                </button>
              )}
            </div>
          </div>
        )}
      </Modal>

      {/* ========================================================= */}
      {/* MODAL 2: ADD NEW TABLE MODAL                              */}
      {/* ========================================================= */}
      <Modal
        isOpen={isAddTableModalOpen}
        onClose={() => {
          setIsAddTableModalOpen(false);
          setAddTableErrors({});
          setAddTableTouched({});
        }}
        title="Add New Dining Table"
      >
        <form onSubmit={handleCreateTable} noValidate style={{ display: 'flex', flexDirection: 'column', gap: '14px' }}>
          <div>
            <label style={{ display: 'block', fontSize: '0.82rem', fontWeight: 700, marginBottom: '6px' }}>
              Table Number <span style={{ color: '#DC2626' }}>*</span>
            </label>
            <input
              type="text"
              required
              placeholder={`e.g. T${tables.length + 1}, VIP-1, P1`}
              value={newTable.tableNumber}
              onChange={(e) => {
                const val = e.target.value;
                setNewTable({ ...newTable, tableNumber: val });
                if (addTableErrors.tableNumber && val.trim()) {
                  setAddTableErrors((prev) => {
                    const c = { ...prev };
                    delete c.tableNumber;
                    return c;
                  });
                }
              }}
              onBlur={() => {
                setAddTableTouched((prev) => ({ ...prev, tableNumber: true }));
                const tableNum = newTable.tableNumber.trim();
                if (!tableNum) {
                  setAddTableErrors((prev) => ({ ...prev, tableNumber: 'Table number is required (e.g. T15, VIP-1).' }));
                } else if (!/^[A-Za-z0-9\-_]+$/.test(tableNum)) {
                  setAddTableErrors((prev) => ({ ...prev, tableNumber: 'Only letters, numbers, hyphens, and underscores are allowed.' }));
                } else if (tables.some((t) => t.tableNumber.trim().toUpperCase() === tableNum.toUpperCase())) {
                  setAddTableErrors((prev) => ({ ...prev, tableNumber: `Table "${tableNum}" already exists! Please use a unique number.` }));
                }
              }}
              aria-invalid={!!addTableErrors.tableNumber}
              style={{
                width: '100%',
                padding: '9px 12px',
                borderRadius: '8px',
                border: addTableErrors.tableNumber ? '1.5px solid #DC2626' : '1px solid rgba(0, 0, 0, 0.12)',
                boxShadow: addTableErrors.tableNumber ? '0 0 0 1px #DC2626' : 'none',
                boxSizing: 'border-box',
                outline: 'none',
              }}
            />
            {addTableErrors.tableNumber && (
              <span style={{ color: '#DC2626', fontSize: '0.75rem', marginTop: '4px', display: 'flex', alignItems: 'center', gap: '4px' }}>
                <AlertCircle size={12} /> {addTableErrors.tableNumber}
              </span>
            )}
          </div>

          <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '12px' }}>
            <div>
              <label style={{ display: 'block', fontSize: '0.82rem', fontWeight: 700, marginBottom: '6px' }}>
                Seating Capacity <span style={{ color: '#DC2626' }}>*</span>
              </label>
              <select
                value={newTable.seatingCapacity}
                onChange={(e) => {
                  const val = Number(e.target.value);
                  setNewTable({ ...newTable, seatingCapacity: val });
                  if (addTableErrors.seatingCapacity && val >= 1 && val <= 50) {
                    setAddTableErrors((prev) => {
                      const c = { ...prev };
                      delete c.seatingCapacity;
                      return c;
                    });
                  }
                }}
                aria-invalid={!!addTableErrors.seatingCapacity}
                style={{
                  width: '100%',
                  padding: '9px 12px',
                  borderRadius: '8px',
                  border: addTableErrors.seatingCapacity ? '1.5px solid #DC2626' : '1px solid rgba(0, 0, 0, 0.12)',
                  boxSizing: 'border-box',
                  outline: 'none',
                }}
              >
                <option value={2}>2 Seats (Duo)</option>
                <option value={4}>4 Seats (Standard)</option>
                <option value={6}>6 Seats (Family)</option>
                <option value={8}>8 Seats (Group)</option>
                <option value={10}>10 Seats (Banquet / Long)</option>
                <option value={12}>12 Seats</option>
              </select>
              {addTableErrors.seatingCapacity && (
                <span style={{ color: '#DC2626', fontSize: '0.75rem', marginTop: '4px', display: 'flex', alignItems: 'center', gap: '4px' }}>
                  <AlertCircle size={12} /> {addTableErrors.seatingCapacity}
                </span>
              )}
            </div>

            <div>
              <label style={{ display: 'block', fontSize: '0.82rem', fontWeight: 700, marginBottom: '6px' }}>
                Floor / Section <span style={{ color: '#DC2626' }}>*</span>
              </label>
              <select
                value={newTable.section}
                onChange={(e) => {
                  const val = e.target.value;
                  setNewTable({ ...newTable, section: val });
                  if (addTableErrors.section && val.trim()) {
                    setAddTableErrors((prev) => {
                      const c = { ...prev };
                      delete c.section;
                      return c;
                    });
                  }
                }}
                aria-invalid={!!addTableErrors.section}
                style={{
                  width: '100%',
                  padding: '9px 12px',
                  borderRadius: '8px',
                  border: addTableErrors.section ? '1.5px solid #DC2626' : '1px solid rgba(0, 0, 0, 0.12)',
                  boxSizing: 'border-box',
                  outline: 'none',
                  backgroundColor: '#FFFFFF',
                  color: '#1D1D1F',
                  fontWeight: 550,
                  fontSize: '0.85rem',
                  cursor: 'pointer',
                }}
              >
                {floorSections.map((sec) => (
                  <option key={sec} value={sec}>
                    {sec}
                  </option>
                ))}
              </select>
              {addTableErrors.section && (
                <span style={{ color: '#DC2626', fontSize: '0.75rem', marginTop: '4px', display: 'flex', alignItems: 'center', gap: '4px' }}>
                  <AlertCircle size={12} /> {addTableErrors.section}
                </span>
              )}
            </div>
          </div>

          <div style={{ display: 'flex', gap: '10px', marginTop: '10px' }}>
            <button
              type="button"
              onClick={() => {
                setIsAddTableModalOpen(false);
                setAddTableErrors({});
                setAddTableTouched({});
              }}
              style={{
                flex: 1,
                padding: '10px',
                borderRadius: '8px',
                border: '1px solid rgba(0, 0, 0, 0.1)',
                backgroundColor: '#FFFFFF',
                color: '#1D1D1F',
                cursor: 'pointer',
                fontWeight: 650,
              }}
            >
              Cancel
            </button>
            <button
              type="submit"
              style={{
                flex: 1,
                padding: '10px',
                borderRadius: '8px',
                border: 'none',
                backgroundColor: 'var(--primary, #C18553)',
                color: '#FFFFFF',
                cursor: 'pointer',
                fontWeight: 700,
              }}
            >
              Create Table
            </button>
          </div>
        </form>
      </Modal>

      {/* ========================================================= */}
      {/* MODAL 3: TRANSFER / MOVE TABLE MODAL                      */}
      {/* ========================================================= */}
      <Modal
        isOpen={isTransferModalOpen}
        onClose={() => {
          setIsTransferModalOpen(false);
          setTransferTargetId('');
          setTransferError('');
        }}
        title={selectedTable ? `Move Table ${selectedTable.tableNumber}` : 'Move Table'}
      >
        <div style={{ display: 'flex', flexDirection: 'column', gap: '14px' }}>
          <p style={{ margin: 0, fontSize: '0.86rem', color: '#6E6E73' }}>
            Transfer active order from <strong>Table {selectedTable?.tableNumber}</strong> to an available dining table:
          </p>

          <div>
            <label style={{ display: 'block', fontSize: '0.82rem', fontWeight: 700, marginBottom: '6px' }}>
              Select Destination Table: <span style={{ color: '#DC2626' }}>*</span>
            </label>
            <select
              value={transferTargetId}
              onChange={(e) => {
                setTransferTargetId(e.target.value);
                if (transferError && e.target.value) {
                  setTransferError('');
                }
              }}
              aria-invalid={!!transferError}
              style={{
                width: '100%',
                padding: '9px 12px',
                borderRadius: '8px',
                border: transferError ? '1.5px solid #DC2626' : '1px solid rgba(0, 0, 0, 0.12)',
                boxShadow: transferError ? '0 0 0 1px #DC2626' : 'none',
                outline: 'none',
              }}
            >
              <option value="">-- Choose an Available Table --</option>
              {tables
                .filter((t) => t.status === 'AVAILABLE' && t.id !== selectedTable?.id)
                .map((t) => (
                  <option key={t.id} value={t.tableNumber}>
                    {t.tableNumber} ({t.seatingCapacity} Seats - {t.section})
                  </option>
                ))}
            </select>
            {transferError && (
              <span style={{ color: '#DC2626', fontSize: '0.75rem', marginTop: '4px', display: 'flex', alignItems: 'center', gap: '4px' }}>
                <AlertCircle size={12} /> {transferError}
              </span>
            )}
          </div>

          <div style={{ display: 'flex', gap: '10px', marginTop: '10px' }}>
            <button
              type="button"
              onClick={() => {
                setIsTransferModalOpen(false);
                setTransferTargetId('');
                setTransferError('');
              }}
              style={{
                flex: 1,
                padding: '10px',
                borderRadius: '8px',
                border: '1px solid rgba(0, 0, 0, 0.1)',
                backgroundColor: '#FFFFFF',
                color: '#1D1D1F',
                cursor: 'pointer',
                fontWeight: 650,
              }}
            >
              Cancel
            </button>
            <button
              type="button"
              disabled={!transferTargetId}
              onClick={handleTransferTable}
              style={{
                flex: 1,
                padding: '10px',
                borderRadius: '8px',
                border: 'none',
                backgroundColor: '#332218',
                color: '#FFFFFF',
                cursor: transferTargetId ? 'pointer' : 'not-allowed',
                opacity: transferTargetId ? 1 : 0.5,
                fontWeight: 700,
              }}
            >
              Confirm Transfer
            </button>
          </div>
        </div>
      </Modal>
    </div>
  );
};

// Also export TablesLayout as named alias for maximum compatibility
export const TablesLayout = TableLayout;
export default TableLayout;
>>>>>>> feature/report-analytics-module
