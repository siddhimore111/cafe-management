import React, { useState, useEffect, useMemo, useRef } from 'react';
import { createPortal } from 'react-dom';
import { cafeService } from '../services/cafeService';
import { CafeKOT, CafeOrder, CafeSettingsConfig, CafePayment, CafeBill, CafeTable } from '../types';
import { useToast } from '../context/ToastContext';
import { useAuth } from '../context/AuthContext';
import { useTenant } from '../hooks/useTenant';
import { useNavigate } from 'react-router-dom';
import {
  Clock,
  Volume2,
  VolumeX,
  Search,
  Utensils,
  Printer,
  Flame,
  ShoppingBag,
  MapPin,
  Phone,
  User,
  CheckCircle2,
  RefreshCw,
  CreditCard,
  Banknote,
  Truck,
  AlertCircle,
  ChevronDown,
  Check,
} from 'lucide-react';
import { useCafeLanguage } from './useCafeLanguage';
import { translateDbText } from './dbTranslate';
import { CafeAlertBanner, CafeFilterTabs, CafeSearchBar, CafeEmptyState, CafeBadge } from './components';
import { printKotHardware } from '../services/hardwarePrintService';
import { bluetoothPrinterService } from '../services/bluetoothPrinterService';
import { printKotViaBluetooth } from '../services/bluetoothPrintSlipService';
import './KitchenKOT.css';

interface KitchenManagementProps {
  onNavigateSettings?: () => void;
}

export const KitchenKOT: React.FC<KitchenManagementProps> = () => {
  const businessId = useTenant();
  const navigate = useNavigate();
  const { showToast } = useToast();
  const { language, t: dict } = useCafeLanguage();
  const { user, selectedBranchId } = useAuth();
  const effectiveBranchId = useMemo(() => {
    if (selectedBranchId != null) return Number(selectedBranchId);
    if (user?.branchId != null) return Number(user.branchId);
    return 1;
  }, [user?.branchId, selectedBranchId]);

  const [tables, setTables] = useState<CafeTable[]>([]);
  const [kots, setKots] = useState<CafeKOT[]>([]);
  const [orders, setOrders] = useState<CafeOrder[]>([]);
  const [payments, setPayments] = useState<CafePayment[]>([]);
  const [bills, setBills] = useState<CafeBill[]>([]);
  const [settings, setSettings] = useState<CafeSettingsConfig | null>(null);
  const [loading, setLoading] = useState(true);
  const [isRefreshing, setIsRefreshing] = useState(false);
  const [backendConnected, setBackendConnected] = useState<boolean>(true);
  const [backendError, setBackendError] = useState<string | null>(null);

  // Sound notification
  const [soundOn, setSoundOn] = useState<boolean>(true);
  const previousKotIdsRef = useRef<Set<string>>(new Set());
  const isFirstLoadRef = useRef(true);

  // Persistent new KOT notification banner
  const [newKotCount, setNewKotCount] = useState<number>(0);
  const [showNewKotBanner, setShowNewKotBanner] = useState<boolean>(false);

  // Filters
  const [searchQuery, setSearchQuery] = useState<string>('');
  const [orderTypeFilter, setOrderTypeFilter] = useState<string>('ALL');
  const [isChannelDropdownOpen, setIsChannelDropdownOpen] = useState<boolean>(false);
  const channelDropdownRef = useRef<HTMLDivElement | null>(null);

  useEffect(() => {
    const handleOutside = (e: MouseEvent) => {
      if (channelDropdownRef.current && !channelDropdownRef.current.contains(e.target as Node)) {
        setIsChannelDropdownOpen(false);
      }
    };
    document.addEventListener('mousedown', handleOutside);
    return () => document.removeEventListener('mousedown', handleOutside);
  }, []);

  // Live clock for urgency timers - ticks every second
  const [clockTick, setClockTick] = useState<number>(0);
  useEffect(() => {
    const timer = setInterval(() => setClockTick((t) => t + 1), 1000);
    return () => clearInterval(timer);
  }, []);

  // Multi-tone kitchen alert chime — louder, lower frequency for noisy kitchen
  const playKitchenChime = () => {
    try {
      const AudioCtx = window.AudioContext || (window as any).webkitAudioContext;
      if (!AudioCtx) return;
      const ctx = new AudioCtx();

      // Play 3 ascending tones for better audibility in noisy kitchen
      const notes = [
        { freq: 523.25, start: 0,    duration: 0.25 },   // C5
        { freq: 659.25, start: 0.28, duration: 0.25 },   // E5
        { freq: 783.99, start: 0.56, duration: 0.35 },   // G5 (longer)
      ];

      notes.forEach(({ freq, start, duration }) => {
        const osc = ctx.createOscillator();
        const gain = ctx.createGain();
        osc.connect(gain);
        gain.connect(ctx.destination);
        osc.type = 'square'; // Square wave is louder & cuts through noise
        osc.frequency.setValueAtTime(freq, ctx.currentTime + start);
        gain.gain.setValueAtTime(0, ctx.currentTime + start);
        gain.gain.linearRampToValueAtTime(0.55, ctx.currentTime + start + 0.02); // Quick attack
        gain.gain.exponentialRampToValueAtTime(0.001, ctx.currentTime + start + duration);
        osc.start(ctx.currentTime + start);
        osc.stop(ctx.currentTime + start + duration);
      });
    } catch {}
  };

  const isRefreshingRef = useRef<boolean>(false);

  const loadData = async (): Promise<boolean> => {
    try {
      const [tableList, kotList, orderList, paymentList, billList, settingsData] = await Promise.all([
        cafeService.getTables(businessId, undefined, effectiveBranchId).catch(() => []),
        cafeService.getKOTs(undefined, effectiveBranchId),
        cafeService.getOrders(businessId, undefined, effectiveBranchId),
        cafeService.getPayments(undefined, effectiveBranchId).catch(() => []),
        cafeService.getBills(undefined, effectiveBranchId).catch(() => []),
        cafeService.getSettings(),
      ]);

      // Sound notification check on arrival of new KOTs
      if (soundOn && !isFirstLoadRef.current && kotList.length > 0) {
        const newKots = kotList.filter((k) => !previousKotIdsRef.current.has(k.id));
        const hasNewKot = newKots.length > 0;
        if (hasNewKot) {
          playKitchenChime();
          showToast('info', `${newKots.length} New KOT${newKots.length > 1 ? 's' : ''} received`);
          setNewKotCount((prev) => prev + newKots.length);
          setShowNewKotBanner(true);
        }
      }

      previousKotIdsRef.current = new Set(kotList.map((k) => k.id));
      isFirstLoadRef.current = false;

      setTables(Array.isArray(tableList) ? tableList : []);
      setKots(Array.isArray(kotList) ? kotList : []);
      setOrders(Array.isArray(orderList) ? orderList : []);
      setPayments(Array.isArray(paymentList) ? paymentList : []);
      setBills(Array.isArray(billList) ? billList : []);
      if (settingsData) setSettings(settingsData);
      setBackendConnected(true);
      setBackendError(null);
      return true;
    } catch (err: any) {
      setBackendConnected(false);
      const errMsg = err?.message || 'Failed to connect to backend server (http://localhost:8080/api). Live orders could not be refreshed.';
      setBackendError(errMsg);
      showToast('error', 'Backend disconnected: Failed to load kitchen KOT orders');
      return false;
    } finally {
      setLoading(false);
    }
  };

  const handleRefresh = async () => {
    if (loading || isRefreshing || isRefreshingRef.current) return;
    isRefreshingRef.current = true;
    setIsRefreshing(true);
    try {
      const ok = await loadData();
      if (ok) {
        showToast('success', 'Kitchen orders refreshed');
      }
    } catch (err: any) {
      console.error('Failed to refresh kitchen orders', err);
      showToast('error', err?.message || 'Failed to refresh kitchen orders');
    } finally {
      setIsRefreshing(false);
      isRefreshingRef.current = false;
    }
  };

  useEffect(() => {
    loadData();

    const handleUpdate = () => {
      loadData();
    };
    window.addEventListener('cafe_data_updated', handleUpdate);
    window.addEventListener('cafe_settings_updated', handleUpdate);

    // Live kitchen ticker polling safeguard (only when tab is visible)
    const interval = setInterval(() => {
      if (typeof document !== 'undefined' && document.hidden) return;
      loadData();
    }, 15000);

    return () => {
      window.removeEventListener('cafe_data_updated', handleUpdate);
      window.removeEventListener('cafe_settings_updated', handleUpdate);
      clearInterval(interval);
    };
  }, [soundOn]);

  // Elapsed minutes helper
  const getElapsedMins = (createdAt: string) => {
    if (!createdAt) return 0;
    const diffMs = Date.now() - new Date(createdAt).getTime();
    return Math.max(0, Math.floor(diffMs / 60000));
  };

  const formatElapsed = (createdAt: string): string => {
    if (!createdAt) return '—';
    const diffMs = Date.now() - new Date(createdAt).getTime();
    const totalSecs = Math.max(0, Math.floor(diffMs / 1000));
    const mins = Math.floor(totalSecs / 60);
    const secs = totalSecs % 60;
    if (mins < 1) return `${secs}s`;
    if (mins < 60) return `${mins}m ${secs.toString().padStart(2, '0')}s`;
    const hours = Math.floor(mins / 60);
    return `${hours}h ${(mins % 60)}m`;
  };

  // Set of all orders or bills whose payment has already been collected
  const paidOrderIdentifiers = useMemo(() => {
    const set = new Set<string>();

    // 1. From successful Payments
    payments
      .filter((p) => p.status === 'SUCCESS')
      .forEach((p) => {
        if (p.orderId) set.add(String(p.orderId));
        if (p.orderNumber) set.add(p.orderNumber.toUpperCase());
        if (p.billId) set.add(p.billId.toUpperCase());
      });

    // 2. From paid Bills
    bills
      .filter((b) => b.status === 'PAID')
      .forEach((b) => {
        if (b.orderId) set.add(String(b.orderId));
        if (b.orderNumber) set.add(b.orderNumber.toUpperCase());
      });

    // 3. From orders marked COMPLETED, PAID, or CANCELLED
    orders
      .filter((o) => ['COMPLETED', 'PAID', 'CANCELLED'].includes(o.status?.toUpperCase()))
      .forEach((o) => {
        set.add(String(o.id));
        if (o.orderNumber) set.add(o.orderNumber.toUpperCase());
      });

    return set;
  }, [payments, bills, orders]);

  // Map of table statuses by tableNumber and tableId
  const tableStatusMap = useMemo(() => {
    const map = new Map<string, string>();
    tables.forEach((t) => {
      if (t.id) map.set(String(t.id), t.status?.toUpperCase() || 'AVAILABLE');
      if (t.tableNumber) map.set(t.tableNumber.toUpperCase(), t.status?.toUpperCase() || 'AVAILABLE');
    });
    return map;
  }, [tables]);

  // Filter KOTs: only active kitchen tickets where:
  // 1. Not SERVED / CANCELLED
  // 2. Payment not collected
  // 3. For DINE_IN, the table MUST be OCCUPIED (if AVAILABLE, CLEANING, etc., receipt is removed)
  const filteredKOTs = useMemo(() => {
    return kots.filter((kot) => {
      // 1. Exclude already SERVED or CANCELLED tickets
      const s = kot.status?.toUpperCase();
      if (s === 'SERVED' || s === 'CANCELLED') {
        return false;
      }

      // 2. Strictly exclude if payment has already been collected for this order
      if (
        (kot.orderId && paidOrderIdentifiers.has(String(kot.orderId))) ||
        (kot.orderNumber && paidOrderIdentifiers.has(kot.orderNumber.toUpperCase()))
      ) {
        return false;
      }

      // 3. For Dine-in orders: Table MUST be in OCCUPIED status!
      // If table is AVAILABLE, CLEANING, or anything else, remove the receipt
      const normType = kot.orderType?.toUpperCase() || 'DINE_IN';
      if (normType === 'DINE_IN') {
        let currentTableStatus: string | undefined;
        if (kot.tableNumber) {
          currentTableStatus = tableStatusMap.get(kot.tableNumber.toUpperCase());
        }
        if (!currentTableStatus && kot.tableId) {
          currentTableStatus = tableStatusMap.get(String(kot.tableId));
        }

        // If table is found and NOT OCCUPIED (e.g. AVAILABLE, CLEANING, etc.), remove receipt
        if (currentTableStatus && currentTableStatus !== 'OCCUPIED') {
          return false;
        }
      }

      const q = searchQuery.toLowerCase().trim();
      const matchesSearch =
        q === '' ||
        kot.kotNumber.toLowerCase().includes(q) ||
        kot.id.toLowerCase().includes(q) ||
        kot.orderNumber.toLowerCase().includes(q) ||
        kot.tableNumber.toLowerCase().includes(q) ||
        (kot.customerName && kot.customerName.toLowerCase().includes(q)) ||
        kot.items.some((i) => i.itemName.toLowerCase().includes(q));

      const matchesType =
        orderTypeFilter === 'ALL' ||
        (orderTypeFilter === 'DINE_IN' && normType === 'DINE_IN') ||
        (orderTypeFilter === 'TAKEAWAY' && normType === 'TAKEAWAY') ||
        (orderTypeFilter === 'DELIVERY' && normType === 'DELIVERY');

      return matchesSearch && matchesType;
    });
  }, [kots, paidOrderIdentifiers, tableStatusMap, searchQuery, orderTypeFilter]);

  // Updating KOT status (PREPARING -> READY -> SERVED)
  const [updatingKotId, setUpdatingKotId] = useState<string | null>(null);

  const handleUpdateKotStatus = async (kotId: string, nextStatus: 'PREPARING' | 'READY' | 'SERVED') => {
    try {
      setUpdatingKotId(kotId);
      await cafeService.updateKOTStatus(kotId, nextStatus);
      showToast('success', `KOT status updated to ${nextStatus}!`);
      // Notify other views (POS, Floor Layout)
      window.dispatchEvent(new Event('cafe_data_updated'));
      await loadData();
    } catch (err: any) {
      showToast('error', err?.message || 'Failed to update KOT status');
    } finally {
      setUpdatingKotId(null);
    }
  };

  // Active KOT slip for printing
  const [printingKot, setPrintingKot] = useState<CafeKOT | null>(null);
  const [isPrintingBtKotId, setIsPrintingBtKotId] = useState<string | null>(null);

  const handlePrintKOT = async (kot: CafeKOT) => {
    setIsPrintingBtKotId(kot.id);
    // 1. If Web Bluetooth is available and preferred, prompt user for Bluetooth Thermal Printer permission & print
    if (bluetoothPrinterService.isSupported()) {
      try {
        const printerName = await printKotViaBluetooth(kot, settings);
        showToast('success', `KOT #${kot.kotNumber} printed successfully via Bluetooth (${printerName})!`);
        setIsPrintingBtKotId(null);
        return;
      } catch (btErr: any) {
        console.warn('Web Bluetooth KOT print error/cancelled:', btErr);
        if (btErr?.name === 'NotFoundError' || btErr?.message?.includes('User cancelled')) {
          showToast('info', 'Bluetooth printer selection was cancelled.');
          setIsPrintingBtKotId(null);
          return;
        }
      }
    }

    // 2. Fallback to OS direct hardware printer spooler
    try {
      const kotPrinterName = settings?.kotPrinterDevice || settings?.receiptPrinter;
      const paperWidth = (settings?.paperWidth as any) || ((kotPrinterName?.includes('58mm') || settings?.receiptPrinter?.includes('58mm')) ? '58mm' : '80mm');
      const copies = settings?.kotCopies ? parseInt(settings.kotCopies.replace(/\D/g, '')) || 1 : 1;

      const res = await printKotHardware(kot.orderId, {
        printerName: kotPrinterName,
        paperWidth,
        copies,
        cutPaper: settings?.cutPaper ?? true,
        kotId: kot.id,
        kotNumber: kot.kotNumber,
      });

      if (res?.success) {
        showToast('success', `KOT #${kot.kotNumber} printed to thermal printer (${res.printerUsed || 'Ready'})!`);
        setIsPrintingBtKotId(null);
        return;
      }
    } catch (err) {
      console.warn('Direct thermal print from kitchen screen unavailable, falling back to browser dialog:', err);
    } finally {
      setIsPrintingBtKotId(null);
    }

    // 3. Ultimate fallback: browser print
    setPrintingKot(kot);
  };

  useEffect(() => {
    if (!printingKot) return;

    const handleAfterPrint = () => {
      document.body.classList.remove('printing-kot');
      setPrintingKot(null);
    };
    window.addEventListener('afterprint', handleAfterPrint, { once: true });

    let printTimer: any = null;
    const animFrame = requestAnimationFrame(() => {
      document.body.classList.add('printing-kot');
      printTimer = setTimeout(() => {
        window.print();
      }, 120);
    });

    return () => {
      cancelAnimationFrame(animFrame);
      if (printTimer) clearTimeout(printTimer);
      window.removeEventListener('afterprint', handleAfterPrint);
    };
  }, [printingKot]);

  return (
    <>
    <div
      style={{
        minHeight: 'calc(100vh - 100px)',
        padding: '24px',
        color: 'var(--text-main)',
        display: 'flex',
        flexDirection: 'column',
        gap: '24px',
      }}
    >
      {/* Backend Disconnected Banner */}
      {!backendConnected && (
        <div
          role="alert"
          style={{
            padding: '12px 18px',
            borderRadius: '12px',
            backgroundColor: '#FEF2F2',
            border: '1px solid #FCA5A5',
            color: '#B91C1C',
            fontSize: '0.84rem',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'space-between',
            gap: '12px',
          }}
        >
          <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
            <AlertCircle size={18} />
            <span><strong>Backend Disconnected:</strong> {backendError || 'Unable to communicate with the cafe backend service on http://localhost:8080/api.'}</span>
          </div>
          <button
            type="button"
            onClick={handleRefresh}
            style={{
              padding: '6px 14px',
              backgroundColor: '#B91C1C',
              color: '#FFFFFF',
              border: 'none',
              borderRadius: '8px',
              cursor: 'pointer',
              fontWeight: 600,
              fontSize: '0.78rem',
            }}
          >
            Retry Connection
          </button>
        </div>
      )}

      {/* 1. Header Bar */}
      <div
        style={{
          display: 'flex',
          justifyContent: 'space-between',
          alignItems: 'center',
          flexWrap: 'wrap',
          gap: '16px',
        }}
      >
        <div>
          <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
            
            <h1 style={{ fontSize: '1.75rem', fontWeight: 800, margin: 0, color: '#332218' }}>
              {dict.kitchen.title}
            </h1>
         
          </div>
          <p style={{ color: '#64748B', fontSize: '0.875rem', margin: '4px 0 0 0' }}>
            {dict.kitchen.subtitle}
          </p>
        </div>

        {/* Action Controls */}
        <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>

          <button
            type="button"
            onClick={handleRefresh}
            disabled={loading || isRefreshing}
            className="btn btn-secondary btn-sm"
            aria-busy={isRefreshing}
            aria-label="Refresh kitchen orders"
            style={{
              display: 'inline-flex',
              alignItems: 'center',
              gap: '8px',
              fontWeight: 700,
              minHeight: '36px',
              padding: '0 16px',
              borderRadius: '8px',
              border: '1px solid #EEDFCF',
              background: '#FFFFFF',
              color: '#332218',
            }}
          >
            <RefreshCw size={15} className={isRefreshing ? 'animate-spin' : ''} />
            <span>{isRefreshing ? dict.common.loading : dict.common.refresh}</span>
          </button>
        </div>
      </div>

      {/* New KOT Persistent Banner */}
      {showNewKotBanner && (
        <CafeAlertBanner
          variant="success"
          icon={<span style={{ fontSize: '18px' }}>🔔</span>}
          title={`${newKotCount} New Order${newKotCount > 1 ? 's' : ''}`}
          message="received in kitchen. Click dismiss or scroll to inspect tickets."
          onDismiss={() => {
            setShowNewKotBanner(false);
            setNewKotCount(0);
          }}
        />
      )}

      {/* 2. Filter Bar: Search Bar on Left & Clean Dropdown on Right */}
      <div
        className="card"
        style={{
          padding: '12px 18px',
          display: 'flex',
          justifyContent: 'space-between',
          alignItems: 'center',
          flexWrap: 'wrap',
          gap: '14px',
          borderRadius: '12px',
          border: '1px solid #EEDFCF',
          background: '#FFFFFF',
        }}
      >
        {/* Left: Search Bar */}
        <CafeSearchBar
          value={searchQuery}
          onChange={setSearchQuery}
          placeholder={dict.kitchen.searchPlaceholder}
          maxWidth="320px"
        />

        {/* Right: Clean Channel / Order Type Dropdown */}
        <div ref={channelDropdownRef} style={{ position: 'relative' }}>
          <button
            type="button"
            onClick={() => setIsChannelDropdownOpen(!isChannelDropdownOpen)}
            style={{
              height: '38px',
              minWidth: '160px',
              padding: '0 12px',
              display: 'inline-flex',
              alignItems: 'center',
              justifyContent: 'space-between',
              gap: '10px',
              borderRadius: '8px',
              border: '1.5px solid #E2E8F0',
              backgroundColor: '#FFFFFF',
              color: '#1E293B',
              fontSize: '0.84rem',
              fontWeight: 650,
              cursor: 'pointer',
              outline: 'none',
              boxShadow: '0 1px 2px rgba(15, 15, 15, 0.04)',
              transition: 'all 0.16s ease',
            }}
          >
            <span>
              {orderTypeFilter === 'ALL'
                ? `${dict.kitchen.allOrders} (${kots.length})`
                : orderTypeFilter === 'DINE_IN'
                ? dict.kitchen.dineInOrders
                : orderTypeFilter === 'TAKEAWAY'
                ? dict.kitchen.takeawayOrders
                : dict.kitchen.deliveryOrders}
            </span>
            <ChevronDown
              size={15}
              style={{
                color: '#64748B',
                transition: 'transform 0.16s ease',
                transform: isChannelDropdownOpen ? 'rotate(180deg)' : 'none',
              }}
            />
          </button>

          {isChannelDropdownOpen && (
            <div
              style={{
                position: 'absolute',
                top: 'calc(100% + 4px)',
                right: 0,
                minWidth: '190px',
                background: '#FFFFFF',
                borderRadius: '9px',
                border: '1.5px solid #E2E8F0',
                boxShadow: '0 10px 25px -4px rgba(15, 23, 42, 0.12), 0 4px 8px -2px rgba(15, 23, 42, 0.06)',
                padding: '4px',
                zIndex: 100,
                display: 'flex',
                flexDirection: 'column',
                gap: '2px',
              }}
            >
              {[
                { id: 'ALL', label: dict.kitchen.allOrders, count: kots.length },
                {
                  id: 'DINE_IN',
                  label: dict.kitchen.dineInOrders,
                  count: kots.filter((k) => (k.orderType || '').toUpperCase() === 'DINE_IN' || !k.orderType).length,
                },
                {
                  id: 'TAKEAWAY',
                  label: dict.kitchen.takeawayOrders,
                  count: kots.filter((k) => (k.orderType || '').toUpperCase() === 'TAKEAWAY').length,
                },
                {
                  id: 'DELIVERY',
                  label: dict.kitchen.deliveryOrders,
                  count: kots.filter((k) => (k.orderType || '').toUpperCase() === 'DELIVERY').length,
                },
              ].map((opt) => {
                const isSelected = orderTypeFilter === opt.id;
                return (
                  <button
                    key={opt.id}
                    type="button"
                    onClick={() => {
                      setOrderTypeFilter(opt.id);
                      setIsChannelDropdownOpen(false);
                    }}
                    style={{
                      width: '100%',
                      padding: '8px 12px',
                      display: 'flex',
                      alignItems: 'center',
                      justifyContent: 'space-between',
                      borderRadius: '6px',
                      border: 'none',
                      backgroundColor: isSelected ? '#FAF0E4' : 'transparent',
                      color: isSelected ? 'var(--primary, #C18553)' : '#334155',
                      fontSize: '0.82rem',
                      fontWeight: isSelected ? 650 : 500,
                      cursor: 'pointer',
                      outline: 'none',
                      transition: 'background-color 0.12s ease',
                    }}
                    onMouseEnter={(e) => {
                      if (!isSelected) e.currentTarget.style.backgroundColor = '#F8FAFC';
                    }}
                    onMouseLeave={(e) => {
                      if (!isSelected) e.currentTarget.style.backgroundColor = 'transparent';
                    }}
                  >
                    <span>{opt.label}</span>
                    <span
                      style={{
                        fontSize: '0.74rem',
                        fontWeight: 650,
                        padding: '1px 7px',
                        borderRadius: '999px',
                        backgroundColor: isSelected ? 'rgba(51, 102, 204, 0.14)' : '#F1F5F9',
                        color: isSelected ? 'var(--primary, #C18553)' : '#64748B',
                      }}
                    >
                      {opt.count}
                    </span>
                  </button>
                );
              })}
            </div>
          )}
        </div>
      </div>

      {/* 3. KOT Cards Grid */}
      {loading ? (
        <div
          style={{
            display: 'grid',
            gridTemplateColumns: 'repeat(auto-fit, minmax(min(100%, 320px), 1fr))',
            gap: '16px',
            alignItems: 'stretch',
            width: '100%',
            minWidth: 0,
          }}
          aria-busy="true"
          aria-label="Loading kitchen tickets"
        >
          {[1, 2, 3].map((sk) => (
            <div
              key={sk}
              className="card"
              style={{
                height: '260px',
                padding: '16px',
                borderRadius: '12px',
                background: '#F7F6F3',
                border: '1px solid #EEDFCF',
                display: 'flex',
                flexDirection: 'column',
                gap: '16px',
                opacity: 0.7,
              }}
            >
              <div style={{ height: '32px', background: '#EEDFCF', borderRadius: '6px' }} />
              <div style={{ height: '48px', background: '#EEDFCF', borderRadius: '6px' }} />
              <div style={{ height: '80px', background: '#EEDFCF', borderRadius: '6px' }} />
              <div style={{ height: '32px', background: '#EEDFCF', borderRadius: '6px', marginTop: 'auto' }} />
            </div>
          ))}
        </div>
      ) : filteredKOTs.length === 0 ? (
        <CafeEmptyState
          icon={<CheckCircle2 size={26} color="#16A34A" />}
          title="Kitchen is all caught up"
          description="All orders are fulfilled. New incoming tickets will appear here automatically."
        />
      ) : (
        <div
          style={{
            display: 'grid',
            gridTemplateColumns: 'repeat(auto-fit, minmax(min(100%, 340px), 1fr))',
            gap: '16px',
            alignItems: 'stretch',
            width: '100%',
            minWidth: 0,
          }}
        >
          {filteredKOTs.map((kot) => {
            const elapsed = getElapsedMins(kot.createdAt);
            const isDineIn = kot.orderType?.toUpperCase() === 'DINE_IN';
            const isDelivery = kot.orderType?.toUpperCase() === 'DELIVERY';
            const isUrgent = elapsed >= 15 && elapsed <= 240;
            const isCritical = elapsed >= 25 && elapsed <= 240;
            // Reference clockTick to force re-render every second
            void clockTick;
            const currentStatus = (kot.status?.toUpperCase() || 'PENDING') as 'PENDING' | 'PREPARING' | 'READY' | 'SERVED';
            const isUpdating = updatingKotId === kot.id;

            return (
              <div
                key={kot.id}
                style={{
                  display: 'flex',
                  flexDirection: 'column',
                  justifyContent: 'space-between',
                  minWidth: 0,
                  boxSizing: 'border-box',
                  padding: '16px 18px',
                  borderRadius: '10px',
                  border: isCritical ? '2px solid #FCA5A5' : isUrgent ? '2px solid #FDE68A' : '1px solid rgba(0, 0, 0, 0.07)',
                  backgroundColor: isCritical ? '#FFFAFA' : isUrgent ? '#FFFDF0' : '#FFFFFF',
                  boxShadow: isCritical 
                    ? '0 0 0 3px rgba(220, 38, 38, 0.08), 0 1px 3px rgba(0, 0, 0, 0.04)' 
                    : isUrgent 
                    ? '0 0 0 3px rgba(217, 119, 6, 0.08), 0 1px 3px rgba(0, 0, 0, 0.04)'
                    : '0 1px 3px rgba(0, 0, 0, 0.04), 0 1px 2px rgba(0, 0, 0, 0.02)',
                  transition: 'transform 0.15s ease, box-shadow 0.15s ease',
                }}
                onMouseEnter={(e) => {
                  e.currentTarget.style.transform = 'translateY(-2px)';
                  e.currentTarget.style.boxShadow = '0 6px 16px rgba(0, 0, 0, 0.07), 0 1px 3px rgba(0, 0, 0, 0.03)';
                }}
                onMouseLeave={(e) => {
                  e.currentTarget.style.transform = 'translateY(0)';
                  e.currentTarget.style.boxShadow = '0 1px 3px rgba(0, 0, 0, 0.04), 0 1px 2px rgba(0, 0, 0, 0.02)';
                }}
              >
                <div style={{ minWidth: 0 }}>
                  {/* 1. Ticket Header: Table/Destination left, Status & Time right */}
                  <div
                    style={{
                      borderBottom: '1px solid #FAF0E4',
                      paddingBottom: '12px',
                      marginBottom: '12px',
                    }}
                  >
                    <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', gap: '8px' }}>
                      <div>
                        <div style={{ display: 'flex', alignItems: 'center', gap: '8px', flexWrap: 'wrap' }}>
                          <span
                            style={{
                              fontSize: '1.2rem',
                              fontWeight: 700,
                              color: '#22201D',
                              letterSpacing: '-0.01em',
                            }}
                          >
                            {isDineIn ? `Table ${kot.tableNumber || '—'}` : isDelivery ? 'Delivery' : 'Takeaway'}
                          </span>
                          <CafeBadge
                            variant={isDineIn ? 'gold' : isDelivery ? 'success' : 'info'}
                            size="sm"
                            pill={false}
                          >
                            {isDineIn ? 'DINE-IN' : isDelivery ? 'DELIVERY' : 'TAKEAWAY'}
                          </CafeBadge>
                        </div>
                        <div style={{ fontSize: '0.76rem', color: '#7B6252', marginTop: '3px', display: 'flex', gap: '6px', alignItems: 'center' }}>
                          <span style={{ fontWeight: 600 }}>{kot.kotNumber}</span>
                          <span>•</span>
                          <span>Order #{kot.orderNumber}</span>
                        </div>
                      </div>

                      {/* Right side: Status Tag & Time */}
                      <div style={{ display: 'flex', flexDirection: 'column', alignItems: 'flex-end', gap: '4px' }}>
                        <div
                          style={{
                            display: 'inline-flex',
                            alignItems: 'center',
                            gap: '5px',
                            padding: '3px 8px',
                            borderRadius: '9999px',
                            backgroundColor:
                              currentStatus === 'PREPARING'
                                ? '#FAF0E4'
                                : currentStatus === 'READY'
                                ? '#ECFDF5'
                                : '#F7F7F5',
                            color:
                              currentStatus === 'PREPARING'
                                ? '#8C5B3D'
                                : currentStatus === 'READY'
                                ? '#15803D'
                                : '#5A5A58',
                            fontSize: '0.72rem',
                            fontWeight: 600,
                          }}
                        >
                          <span
                            style={{
                              width: '6px',
                              height: '6px',
                              borderRadius: '50%',
                              backgroundColor:
                                currentStatus === 'PREPARING'
                                  ? '#C18553'
                                  : currentStatus === 'READY'
                                  ? '#16A34A'
                                  : '#94A3B8',
                              flexShrink: 0,
                            }}
                          />
                          <span>{currentStatus}</span>
                        </div>

                        <div
                          style={{
                            display: 'inline-flex',
                            alignItems: 'center',
                            gap: '4px',
                            fontSize: '0.72rem',
                            fontWeight: 700,
                            color: isCritical ? '#DC2626' : isUrgent ? '#D97706' : '#7B6252',
                            backgroundColor: isCritical ? '#FEF2F2' : isUrgent ? '#FFFBEB' : '#F7F7F5',
                            padding: '3px 8px',
                            borderRadius: '6px',
                            border: isCritical ? '1px solid #FECACA' : isUrgent ? '1px solid #FDE68A' : '1px solid transparent',
                          }}
                        >
                          <Clock size={11} />
                          <span>{formatElapsed(kot.createdAt)}</span>
                          {isCritical && <span style={{ fontSize: '0.65rem', fontWeight: 800 }}>⚠</span>}
                        </div>
                      </div>
                    </div>

                    {/* Delivery Details (if applicable) */}
                    {isDelivery && (kot.customerName || kot.deliveryAddress) && (
                      <div
                        style={{
                          fontSize: '0.76rem',
                          color: '#475569',
                          marginTop: '8px',
                          padding: '6px 8px',
                          borderRadius: '6px',
                          backgroundColor: '#F8FAFC',
                          border: '1px solid #E2E8F0',
                        }}
                      >
                        <div style={{ fontWeight: 600, color: '#1E293B' }}>
                          {kot.customerName} {kot.customerPhone ? `(${kot.customerPhone})` : ''}
                        </div>
                        {kot.deliveryAddress && <div>{kot.deliveryAddress}</div>}
                      </div>
                    )}

                    {kot.notes && (
                      <div
                        style={{
                          fontSize: '0.75rem',
                          color: '#92400E',
                          marginTop: '6px',
                          padding: '4px 8px',
                          borderRadius: '4px',
                          backgroundColor: '#FEF3C7',
                          border: '1px solid #FDE68A',
                          fontWeight: 600,
                        }}
                      >
                        {kot.notes}
                      </div>
                    )}
                  </div>

                  {/* 2. Items List */}
                  <div style={{ display: 'flex', flexDirection: 'column', gap: '8px', paddingBottom: '12px' }}>
                    <div
                      style={{
                        fontSize: '0.6875rem',
                        fontWeight: 700,
                        color: '#9B9A97',
                        textTransform: 'uppercase',
                        letterSpacing: '0.04em',
                      }}
                    >
                      {dict.kitchen.itemsList} ({kot.items?.length || 0})
                    </div>
                    {kot.items?.map((item, idx) => (
                      <div
                        key={idx}
                        style={{
                          padding: '4px 0',
                          borderBottom: idx < kot.items.length - 1 ? '1px dashed #FAF0E4' : 'none',
                        }}
                      >
                        <div style={{ display: 'flex', alignItems: 'flex-start', justifyContent: 'space-between', gap: '8px' }}>
                          <span style={{ fontWeight: 600, fontSize: '0.88rem', color: '#22201D', lineHeight: 1.3 }}>
                            <span style={{ color: '#C18553', fontWeight: 700, marginRight: '6px' }}>{item.quantity}×</span>
                            {translateDbText(item.itemName, language)}
                          </span>
                        </div>
                        {item.notes && (
                          <div
                            style={{
                              fontSize: '0.74rem',
                              color: '#B45309',
                              fontWeight: 500,
                              marginTop: '2px',
                              paddingLeft: '18px',
                              display: 'flex',
                              alignItems: 'center',
                              gap: '4px',
                            }}
                          >
                            <span style={{ opacity: 0.6 }}>↳</span>
                            <span>{translateDbText(item.notes, language)}</span>
                          </div>
                        )}
                      </div>
                    ))}
                  </div>
                </div>

                {/* 3. Bottom Actions: Print Slip */}
                <div
                  style={{
                    borderTop: '1px solid #FAF0E4',
                    paddingTop: '12px',
                    marginTop: 'auto',
                    display: 'flex',
                    justifyContent: 'flex-end',
                    alignItems: 'center',
                    gap: '8px',
                  }}
                >
                  <button
                    type="button"
                    onClick={() => handlePrintKOT(kot)}
                    disabled={isPrintingBtKotId === kot.id}
                    aria-label={`Print KOT slip for ${kot.kotNumber}`}
                    style={{
                      display: 'inline-flex',
                      alignItems: 'center',
                      justifyContent: 'center',
                      gap: '6px',
                      fontSize: '0.78rem',
                      fontWeight: 650,
                      padding: '0 14px',
                      height: '34px',
                      borderRadius: '6px',
                      border: '1px solid #E2E8F0',
                      backgroundColor: '#FFFFFF',
                      color: '#332218',
                      cursor: isPrintingBtKotId === kot.id ? 'not-allowed' : 'pointer',
                      transition: 'all 0.15s ease',
                      width: '100%',
                    }}
                    onMouseEnter={(e) => { e.currentTarget.style.backgroundColor = '#F7F7F5'; e.currentTarget.style.borderColor = '#CBD5E1'; }}
                    onMouseLeave={(e) => { e.currentTarget.style.backgroundColor = '#FFFFFF'; e.currentTarget.style.borderColor = '#E2E8F0'; }}
                    title="Print KOT Slip to Bluetooth Thermal Printer"
                  >
                    <Printer size={14} className={isPrintingBtKotId === kot.id ? 'animate-spin' : ''} />
                    <span>{isPrintingBtKotId === kot.id ? 'Connecting Printer...' : dict.kitchen.printSlip}</span>
                  </button>
                </div>
              </div>
            );
          })}
        </div>
      )}

    </div>
    {printingKot && createPortal(
      <div id="kot-print-root">
        {Array.from({ length: Math.max(1, parseInt(settings?.kotCopies || '1', 10) || 1) }).map((_, copyIdx, arr) => (
          <div
            key={copyIdx}
            id={copyIdx === 0 ? "printable-kot" : undefined}
            className="printable-content kot-printable kot-copy-instance"
            style={{
              marginBottom: arr.length > 1 && copyIdx < arr.length - 1 ? '16px' : 0,
              pageBreakAfter: arr.length > 1 && copyIdx < arr.length - 1 ? 'always' : 'auto',
            }}
          >
            {arr.length > 1 && (
              <div
                style={{
                  textAlign: 'center',
                  fontSize: '11px',
                  fontWeight: 900,
                  letterSpacing: '1px',
                  borderBottom: '1px solid #000',
                  paddingBottom: '3px',
                  marginBottom: '5px',
                }}
              >
                {copyIdx === 0 ? '--- KITCHEN MASTER COPY ---' : '--- EXPEDITE / BARISTA COPY ---'}
              </div>
            )}
            <div style={{ textAlign: 'center', borderBottom: '2px dashed #000', paddingBottom: '8px', marginBottom: '8px' }}>
              <h2 style={{ margin: 0, fontSize: '18px', fontWeight: 900 }}>KITCHEN ORDER TICKET (KOT)</h2>
              <div style={{ fontSize: '13px', fontWeight: 800, marginTop: '2px', textTransform: 'uppercase' }}>
                {settings?.restaurantName || 'AJALKAR CAFE & BISTRO'}
              </div>
              {settings?.receiptHeader && (
                <div style={{ fontSize: '10px', color: '#475569', marginTop: '1px' }}>
                  {settings.receiptHeader}
                </div>
              )}
              <div style={{ fontSize: '11px', marginTop: '3px' }}>
                {printingKot.createdAt
                  ? new Date(printingKot.createdAt).toLocaleString('en-IN', { dateStyle: 'medium', timeStyle: 'short' })
                  : ''}
              </div>
            </div>

            <div style={{ display: 'flex', justifyContent: 'space-between', borderBottom: '1px solid #000', paddingBottom: '6px', marginBottom: '8px', fontSize: '13px' }}>
              <div>
                <div><strong>KOT:</strong> {printingKot.kotNumber}</div>
                <div><strong>Order:</strong> #{printingKot.orderNumber}</div>
              </div>
              <div style={{ textAlign: 'right' }}>
                <strong style={{ fontSize: '15px' }}>
                  {printingKot.tableNumber ? `TABLE ${printingKot.tableNumber}` : printingKot.orderType || 'TAKEAWAY'}
                </strong>
                {printingKot.customerName && <div style={{ fontSize: '12px' }}>Guest: {printingKot.customerName}</div>}
                {printingKot.customerPhone && <div style={{ fontSize: '12px' }}>Phone: {printingKot.customerPhone}</div>}
              </div>
            </div>

            {printingKot.deliveryAddress && (
              <div style={{ borderBottom: '1px dashed #000', paddingBottom: '6px', marginBottom: '8px', fontSize: '12px' }}>
                <strong>Delivery:</strong> {printingKot.deliveryAddress}
              </div>
            )}

            <div style={{ borderBottom: '2px dashed #000', paddingBottom: '8px', marginBottom: '8px' }}>
              <div style={{ fontWeight: 800, fontSize: '12px', marginBottom: '6px' }}>ITEMS TO PREPARE</div>
              {printingKot.items.map((item, index) => (
                <div key={index} style={{ marginBottom: '6px', fontSize: '13px' }}>
                  <div style={{ display: 'flex', justifyContent: 'space-between', gap: '8px' }}>
                    <strong style={{ flex: 1 }}>{translateDbText(item.itemName, language)}</strong>
                    <strong>×{item.quantity}</strong>
                  </div>
                  {item.notes && <div style={{ fontSize: '11px', fontStyle: 'italic', paddingLeft: '8px' }}>NOTE: {translateDbText(item.notes, language)}</div>}
                </div>
              ))}
            </div>

            {printingKot.notes && (
              <div style={{ borderBottom: '1px dashed #000', paddingBottom: '6px', marginBottom: '6px', fontSize: '12px' }}>
                <strong>Kitchen Notes:</strong> {printingKot.notes}
              </div>
            )}

            <div style={{ textAlign: 'center', fontSize: '11px', fontWeight: 'bold', paddingTop: '4px' }}>
              {printingKot.items.reduce((sum, item) => sum + (item.quantity || 1), 0)} TOTAL ITEMS
            </div>
          </div>
        ))}
      </div>,
      document.body
    )}
    </>
  );
};

export default KitchenKOT;