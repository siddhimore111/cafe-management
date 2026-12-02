import api, { delay } from './api';
import {
  CafeTable,
  CafeMenuItem,
  CafeOrder,
  CafeOrderItem,
  CafeKOT,
  CafeKOTItem,
  CafeBill,
  CafePayment,
  CafeSettingsConfig,
  CafePaymentMethodConfig,
  CafeReceiptItem,
  CafeReceiptPreview,
  CafeGstRate,
  CafeHsnCode,
  SalesGstReport,
  PurchaseGstReport,
  HsnSummaryReport,
  Gstr1PreparationReport,
  Gstr2bReconciliationReport,
  Gstr3bSummaryReport,
  CafeBranch,
} from '../types';

export const getTenantStorageKey = (bizId?: number): string => {
  const activeId = bizId != null && bizId > 0 ? bizId : getActiveBusinessId();
  return `AJALKAR_CAFE_SYSTEM_V4_BIZ_${activeId}`;
};

const LEGACY_STORAGE_KEY = 'AJALKAR_CAFE_SYSTEM_V4';

export const getActiveBusinessId = (): number => {
  try {
    const rawBiz = typeof window !== 'undefined' ? localStorage.getItem('ajalkar_business') : null;
    if (rawBiz) {
      const parsed = JSON.parse(rawBiz);
      if (parsed?.id) return Number(parsed.id);
    }
    const rawUser = typeof window !== 'undefined' ? localStorage.getItem('ajalkar_user') : null;
    if (rawUser) {
      const parsed = JSON.parse(rawUser);
      if (parsed?.businessId) return Number(parsed.businessId);
    }
  } catch {}
  return 1;
};

export const DEFAULT_CAFE_PAYMENT_METHODS: CafePaymentMethodConfig[] = [
  {
    id: 'cash',
    name: 'Cash',
    type: 'CASH',
    enabled: true,
    description: 'Direct physical currency tender at billing counter',
  },
  {
    id: 'upi',
    name: 'UPI / QR',
    type: 'UPI',
    enabled: true,
    description: 'Instant UPI dynamic or counter QR (GPay, PhonePe, Paytm, BHIM)',
  },
  {
    id: 'card',
    name: 'Card / POS',
    type: 'CARD',
    enabled: true,
    description: 'Debit & Credit card payments via POS terminal',
  },
];

export const DEFAULT_CAFE_SETTINGS: CafeSettingsConfig = {
  restaurantName: 'AJALKAR Cafe & Bistro',
  legalName: 'AJALKAR Hospitality Private Limited',
  tradeName: 'AJALKAR Cafe & Bistro',
  state: 'Maharashtra',
  stateCode: '27',
  registrationType: 'REGULAR',
  compositionRate: 1.0,
  logo: '',
  ownerName: 'Admin',
  phone: '9876543210',
  email: 'cafe@ajalkar.com',
  address: 'Main High Street, Pune',
  gst: '27ABCDE1234F1Z5',
  gstNumber: '27ABCDE1234F1Z5',
  pin: '411001',
  website: 'www.ajalkar.com',
  language: 'English',
  dateFormat: 'DD MMM YYYY',
  currency: 'INR (₹)',
  timezone: 'Asia/Kolkata',
  autoSave: true,

  // Tax & Charges
  gstEnabled: true,
  gstRate: 5,
  cgstRate: 2.5,
  sgstRate: 2.5,
  igstRate: 5,
  splitGst: true,
  gstType: 'CGST_SGST',
  taxInclusivePricing: false,
  serviceChargeEnabled: false,
  serviceCharge: 0,
  serviceChargeRate: 0,
  roundOff: true,

  // Receipt / Invoice
  invoicePrefix: 'INV',
  gstDeclaration: 'Certified that the particulars given above are true and correct.',
  invoiceFooterText: 'Thank you for your visit! Please visit again.',
  nextInvoice: 1004,
  receiptHeader: 'Welcome to AJALKAR Cafe & Bistro',
  receiptFooter: 'Thank you for dining with us! Please visit again.',
  showGstin: true,
  showAddressContact: true,
  showTaxBreakdown: true,

  // Printer
  receiptPrinter: 'Default Thermal (80mm)',
  kotPrinter: true,
  printReceiptOnPayment: false,
  printKotWhenSent: false,
  receiptCopies: '1',
  kotCopies: '1',
  paperWidth: '80mm',
  kotSoundAlert: true,

  // Payment Methods
  cashEnabled: true,
  upiEnabled: true,
  cardEnabled: true,
  walletEnabled: false,
  paymentMethods: ['Cash', 'UPI / QR', 'Card / POS'],
  onlinePaymentMethods: ['Cash', 'UPI / QR', 'Card / POS'],
  paymentMethodItems: DEFAULT_CAFE_PAYMENT_METHODS,

  // Bank Details
  bankName: '',
  accountHolderName: '',
  accountNumber: '',
  ifscCode: '',
  upiId: '',
  bankPhoneNumber: '',

  // Floor & Tables
  tablePrefix: 'T',
  totalTables: 12,
  defaultTableCapacity: 4,

  // Order / POS Preferences
  defaultOrderType: 'DINE_IN',
  dineInEnabled: true,
  takeawayEnabled: true,
  orderPrefix: 'ORD',
  hideOutOfStockInPos: false,
};

export const DEFAULT_MENU: CafeMenuItem[] = [
  {
    id: 1,
    businessId: 1,
    categoryName: 'Coffee',
    itemName: 'Artisan Cappuccino',
    description: 'Double shot espresso with silky microfoam and latte art',
    price: 160,
    vegetarian: true,
    preparationTimeMins: 4,
    available: true,
    image: 'https://images.unsplash.com/photo-1577968897966-3d4325b36b61?w=700&q=85',
  },
  {
    id: 2,
    businessId: 1,
    categoryName: 'Coffee',
    itemName: 'Hazelnut Cold Coffee',
    description: 'Rich espresso blended with hazelnut and creamy milk',
    price: 180,
    vegetarian: true,
    preparationTimeMins: 5,
    available: true,
    image: 'https://images.unsplash.com/photo-1461023058943-07fcbe16d735?w=700&q=85',
  },
  {
    id: 3,
    businessId: 1,
    categoryName: 'Sides & Snacks',
    itemName: 'Peri Peri French Fries',
    description: 'Crispy salted potato fries tossed in spicy peri-peri dust',
    price: 130,
    vegetarian: true,
    preparationTimeMins: 6,
    available: true,
    image: 'https://images.unsplash.com/photo-1573080496219-bb080dd4f877?w=700&q=85',
  },
  {
    id: 4,
    businessId: 1,
    categoryName: 'Sides & Snacks',
    itemName: 'French Fries',
    description: 'Golden crunchy salted French fries with tomato ketchup',
    price: 110,
    vegetarian: true,
    preparationTimeMins: 5,
    available: true,
    image: 'https://images.unsplash.com/photo-1573080496219-bb080dd4f877?w=700&q=85',
  },
  {
    id: 5,
    businessId: 1,
    categoryName: 'Sandwiches & Burgers',
    itemName: 'Paneer Tikka Sandwich',
    description: 'Charcoal grilled cottage cheese in artisan sourdough',
    price: 190,
    vegetarian: true,
    preparationTimeMins: 8,
    available: true,
    image: 'https://images.unsplash.com/photo-1528735602780-2552fd46c7af?w=700&q=85',
  },
  {
    id: 6,
    businessId: 1,
    categoryName: 'Bakery & Pastries',
    itemName: 'Butter Croissant',
    description: 'Flaky golden French butter pastry baked fresh daily',
    price: 120,
    vegetarian: true,
    preparationTimeMins: 2,
    available: true,
    image: 'https://images.unsplash.com/photo-1555507036-ab1f4038808a?w=700&q=85',
  },
  {
    id: 7,
    businessId: 1,
    categoryName: 'Coffee',
    itemName: 'Cold Brew',
    description: 'Slow steeped 18-hour single origin cold black coffee',
    price: 170,
    vegetarian: true,
    preparationTimeMins: 2,
    available: true,
    image: 'https://images.unsplash.com/photo-1517701604599-bb29b565090c?w=700&q=85',
  },
  {
    id: 8,
    businessId: 1,
    categoryName: 'Desserts',
    itemName: 'Chocolate Brownie',
    description: 'Warm fudge chocolate brownie with Belgian chocolate ganache',
    price: 160,
    vegetarian: true,
    preparationTimeMins: 3,
    available: true,
    image: 'https://images.unsplash.com/photo-1564355808539-22fda35bed7e?w=700&q=85',
  },
  {
    id: 9,
    businessId: 1,
    categoryName: 'Pizzas & Pastas',
    itemName: 'Farmhouse Pizza',
    description: 'Hand tossed crust with mozzarella, bell peppers, olives & corn',
    price: 280,
    vegetarian: true,
    preparationTimeMins: 14,
    available: true,
    image: 'https://images.unsplash.com/photo-1565299624946-b28f40a0ae38?w=700&q=85',
  },
  {
    id: 10,
    businessId: 1,
    categoryName: 'Pizzas & Pastas',
    itemName: 'Creamy Alfredo Pasta',
    description: 'Penne in rich parmesan herb cream sauce with garlic toast',
    price: 240,
    vegetarian: true,
    preparationTimeMins: 12,
    available: true,
    image: 'https://images.unsplash.com/photo-1473093295043-cdd812d0e601?w=700&q=85',
  },
  {
    id: 11,
    businessId: 1,
    categoryName: 'Coffee',
    itemName: 'Iced Caramel Macchiato',
    description: 'Layered espresso, vanilla syrup, cold milk and caramel drizzle',
    price: 195,
    vegetarian: true,
    preparationTimeMins: 4,
    available: true,
    image: 'https://images.unsplash.com/photo-1572490122747-3968b75cc699?w=700&q=85',
  },
  {
    id: 12,
    businessId: 1,
    categoryName: 'Tea & Beverages',
    itemName: 'Masala Chai',
    description: 'Authentic Indian spiced milk tea brewed with cardamom & ginger',
    price: 60,
    vegetarian: true,
    preparationTimeMins: 4,
    available: true,
    image: 'https://images.unsplash.com/photo-1544787219-7f47ccb76574?w=700&q=85',
  },
];

export const DEFAULT_TABLES: CafeTable[] = [
  { id: 1, businessId: 1, tableNumber: 'T1', seatingCapacity: 2, status: 'AVAILABLE', section: 'Main Hall' },
  { id: 2, businessId: 1, tableNumber: 'T2', seatingCapacity: 2, status: 'AVAILABLE', section: 'Main Hall' },
  { id: 3, businessId: 1, tableNumber: 'T3', seatingCapacity: 4, status: 'AVAILABLE', section: 'Main Hall' },
  { id: 4, businessId: 1, tableNumber: 'T4', seatingCapacity: 4, status: 'AVAILABLE', section: 'Main Hall' },
  { id: 5, businessId: 1, tableNumber: 'T5', seatingCapacity: 6, status: 'AVAILABLE', section: 'Main Hall' },
  { id: 6, businessId: 1, tableNumber: 'T6', seatingCapacity: 2, status: 'AVAILABLE', section: 'Main Hall' },
  { id: 7, businessId: 1, tableNumber: 'T7', seatingCapacity: 4, status: 'AVAILABLE', section: 'Main Hall' },
  { id: 8, businessId: 1, tableNumber: 'T8', seatingCapacity: 4, status: 'AVAILABLE', section: 'Main Hall' },
  { id: 9, businessId: 1, tableNumber: 'T9', seatingCapacity: 2, status: 'AVAILABLE', section: 'Main Hall' },
  { id: 10, businessId: 1, tableNumber: 'T10', seatingCapacity: 8, status: 'AVAILABLE', section: 'Main Hall' },
  { id: 11, businessId: 1, tableNumber: 'T11', seatingCapacity: 4, status: 'AVAILABLE', section: 'Main Hall' },
  { id: 12, businessId: 1, tableNumber: 'T12', seatingCapacity: 6, status: 'AVAILABLE', section: 'Main Hall' },
];

export const DEFAULT_ORDERS: CafeOrder[] = [];

export const DEFAULT_KOTS: CafeKOT[] = [];

export const DEFAULT_BILLS: CafeBill[] = [];

export const DEFAULT_PAYMENTS: CafePayment[] = [];

interface CafeSystemState {
  tables: CafeTable[];
  menuItems: CafeMenuItem[];
  orders: CafeOrder[];
  kots: CafeKOT[];
  bills: CafeBill[];
  payments: CafePayment[];
  settings: CafeSettingsConfig;
  nextKotSeq: number;
  nextOrderSeq: number;
}

const getInitialState = (bizId?: number): CafeSystemState => {
  const activeBizId = bizId != null && bizId > 0 ? bizId : getActiveBusinessId();
  const tenantKey = getTenantStorageKey(activeBizId);

  // Clear legacy mock data keys if present
  try {
    if (typeof localStorage !== 'undefined') {
      localStorage.removeItem('AJALKAR_CAFE_SYSTEM');
      localStorage.removeItem('AJALKAR_CAFE_SYSTEM_V2');
      localStorage.removeItem('AJALKAR_CAFE_SYSTEM_V3');
    }
  } catch {}

  try {
    let raw = localStorage.getItem(tenantKey);
    // Backward compatibility: If no tenant-specific key yet and activeBizId is demo business 1, check legacy key
    if (!raw && activeBizId === 1) {
      raw = localStorage.getItem(LEGACY_STORAGE_KEY);
    }
    if (raw) {
      const parsed = JSON.parse(raw);
      if (parsed && Array.isArray(parsed.tables)) {
        if (!Array.isArray(parsed.menuItems)) {
          parsed.menuItems = [];
        }
        let changed = false;
        if (Array.isArray(parsed.tables)) {
          parsed.tables = parsed.tables.map((t: any) => {
            if (t.status === 'CLEANING') {
              changed = true;
              return { ...t, status: 'AVAILABLE', currentOrderId: null, currentOrderNumber: null, note: null };
            }
            return t;
          });
        }
        parsed.menuItems = parsed.menuItems.map((m: any) => {
          let updated = { ...m };
          if (updated.image && updated.image.includes('photo-1576107232684-1279f3908594')) {
            changed = true;
            updated.image = 'https://images.unsplash.com/photo-1573080496219-bb080dd4f877?w=700&q=85';
          }
          const cat = (updated.categoryName || '').toLowerCase().trim();
          if (cat === 'hot coffee' || cat === 'cold coffee') {
            changed = true;
            updated.categoryName = 'Coffee';
          } else if (cat === 'tea') {
            changed = true;
            updated.categoryName = 'Tea & Beverages';
          } else if (cat === 'sandwich') {
            changed = true;
            updated.categoryName = 'Sandwiches & Burgers';
          } else if (cat === 'sides') {
            changed = true;
            updated.categoryName = 'Sides & Snacks';
          } else if (cat === 'pizza' || cat === 'main course') {
            changed = true;
            updated.categoryName = 'Pizzas & Pastas';
          } else if (cat === 'bakery') {
            changed = true;
            updated.categoryName = 'Bakery & Pastries';
          }
          return updated;
        });
        // Do not artificially override table statuses - backend database is single source of truth
        if (changed) {
          try {
            localStorage.setItem(tenantKey, JSON.stringify(parsed));
          } catch {}
        }
        return parsed;
      }
    }
  } catch {
    // fallback to defaults
  }

  // Multi-tenant isolation:
  // ONLY demo business 1 receives default demo menu items and demo tables.
  // Any newly registered user (bizId > 1) starts with COMPLETELY EMPTY data:
  // 0 menu items, 0 orders, 0 kots, 0 bills, 0 payments, 0 tables.
  const isDemoBiz = activeBizId === 1;

  const initialTables: CafeTable[] = isDemoBiz ? DEFAULT_TABLES : [];

  const initial: CafeSystemState = {
    tables: initialTables,
    menuItems: isDemoBiz ? DEFAULT_MENU : [],
    orders: [],
    kots: [],
    bills: [],
    payments: [],
    settings: isDemoBiz ? DEFAULT_CAFE_SETTINGS : {
      ...DEFAULT_CAFE_SETTINGS,
      restaurantName: 'My Cafe & Restaurant',
      legalName: 'My Cafe Enterprises',
      tradeName: 'My Cafe',
      ownerName: 'Admin / Owner',
      phone: '',
      email: '',
      address: 'Primary Location',
      gst: '',
      gstNumber: '',
      gstEnabled: false,
      bankName: '',
      accountHolderName: '',
      accountNumber: '',
      ifscCode: '',
      upiId: '',
      bankPhoneNumber: '',
    },
    nextKotSeq: 101,
    nextOrderSeq: 101,
  };

  try {
    localStorage.setItem(tenantKey, JSON.stringify(initial));
  } catch {}

  return initial;
};

// In-memory reference initialized from storage for active tenant
let state: CafeSystemState = getInitialState();

if (state.tables && Array.isArray(state.tables)) {
  let hasCleaning = false;
  state.tables = state.tables.map((t) => {
    if (t.status === 'CLEANING') {
      hasCleaning = true;
      return { ...t, status: 'AVAILABLE', currentOrderId: null, currentOrderNumber: null, note: null };
    }
    return t;
  });
  if (hasCleaning) {
    try {
      const tenantKey = getTenantStorageKey();
      localStorage.setItem(tenantKey, JSON.stringify(state));
    } catch {}
  }
}

let notifyTimeout: any = null;
const persistState = (notify = true) => {
  try {
    const tenantKey = getTenantStorageKey();
    localStorage.setItem(tenantKey, JSON.stringify(state));
  } catch (err) {
    console.error('Failed to persist cafe state', err);
  }
  // Only dispatch custom event for state-altering mutations, NEVER for read GET queries!
  if (notify) {
    if (notifyTimeout) clearTimeout(notifyTimeout);
    notifyTimeout = setTimeout(() => {
      window.dispatchEvent(new CustomEvent('cafe_data_updated', { detail: { timestamp: Date.now() } }));
    }, 150);
  }
};

// Listen to other tabs' changes for the active tenant
if (typeof window !== 'undefined') {
  window.addEventListener('storage', (e) => {
    const activeKey = getTenantStorageKey();
    if ((e.key === activeKey || e.key === LEGACY_STORAGE_KEY) && e.newValue) {
      try {
        state = JSON.parse(e.newValue);
        window.dispatchEvent(new CustomEvent('cafe_data_updated', { detail: { timestamp: Date.now() } }));
      } catch {}
    }
  });
}

/* ====================================================================
   CAFE SERVICE - SINGLE SOURCE OF TRUTH
   ==================================================================== */

const unwrapData = <T = any>(res: any): T | null => {
  if (!res || res.data === undefined || res.data === null) return null;
  if (res.data && typeof res.data === 'object' && 'data' in res.data && res.data.data !== undefined) {
    return res.data.data as T;
  }
  return res.data as T;
};

// Global in-flight request cache to deduplicate simultaneous requests across modules/components
const inFlightRequests = new Map<string, Promise<any>>();

export const clearInFlightRequests = (): void => {
  inFlightRequests.clear();
};

export const invalidateSettingsCache = (): void => {
  inFlightRequests.delete('settings');
};

const dedupeRequest = <T>(key: string, requestFn: () => Promise<T>): Promise<T> => {
  if (inFlightRequests.has(key)) {
    return inFlightRequests.get(key) as Promise<T>;
  }

  const promise = requestFn()
    .finally(() => {
      // Remove from in-flight cache shortly after completion
      setTimeout(() => {
        inFlightRequests.delete(key);
      }, 300);
    });

  inFlightRequests.set(key, promise);
  return promise;
};

export const resetCafeServiceState = (targetBizId?: number): void => {
  clearInFlightRequests();
  state = getInitialState(targetBizId);
  if (typeof window !== 'undefined') {
    window.dispatchEvent(new CustomEvent('cafe_data_updated', { detail: { timestamp: Date.now() } }));
  }
};

export const cafeService = {
  clearCache: (bizId?: number) => resetCafeServiceState(bizId),
  resetState: (bizId?: number) => resetCafeServiceState(bizId),
  // 1. TABLES
  getTables: async (_businessId = getActiveBusinessId(), _status?: string, branchId?: number): Promise<CafeTable[]> => {
    const activeBiz = getActiveBusinessId();
    const effBizId = _businessId || activeBiz;
    const cacheKey = `tables_${effBizId}_${_status || 'ALL'}_branch_${branchId ?? 'ALL'}`;
    return dedupeRequest(cacheKey, async () => {
      try {
        const res = await api.get('/cafe/tables', {
          params: {
            businessId: effBizId,
            status: _status && _status !== 'ALL' ? _status : undefined,
            branchId: branchId != null ? branchId : undefined,
          },
        });
        let data = unwrapData<CafeTable[]>(res);
        // If branch query returned 0 tables (e.g. branch doesn't have dedicated tables yet),
        // fallback to fetching all business tables configured in Settings
        if (branchId != null && (!Array.isArray(data) || data.length === 0)) {
          try {
            const fallbackRes = await api.get('/cafe/tables', {
              params: {
                businessId: effBizId,
                status: _status && _status !== 'ALL' ? _status : undefined,
              },
            });
            const fallbackData = unwrapData<CafeTable[]>(fallbackRes);
            if (Array.isArray(fallbackData) && fallbackData.length > 0) {
              data = fallbackData;
            }
          } catch (fbErr) {
            // ignore fallback error
          }
        }
        if (Array.isArray(data)) {
          // Convert any CLEANING status to AVAILABLE
          data = data.map((t) => (t.status === 'CLEANING' ? { ...t, status: 'AVAILABLE', currentOrderId: null, currentOrderNumber: null, note: null } : t));
          if (data.length === 0) {
            if (effBizId === activeBiz) {
              state.tables = [];
              persistState(false);
            }
            return [];
          }
          // Backend database is single source of truth for table status

          // Only update in-memory state if this query is for the active tenant
          if (effBizId === activeBiz) {
            state.tables = data;
            persistState(false);
          }
          let filtered = data;
          if (branchId != null) {
            const branchSpecific = filtered.filter((t) => ((t as any).branchId != null ? Number((t as any).branchId) : branchId) === Number(branchId));
            filtered = branchSpecific.length > 0 ? branchSpecific : [...data];
          }
          if (_status && _status !== 'ALL') {
            return filtered.filter((t) => t.status?.toUpperCase() === _status.toUpperCase());
          }
          return [...filtered];
        }
        return state.tables ? [...state.tables] : [];
      } catch (err: any) {
        console.warn('Backend getTables failed, using cached tables:', err?.message);
        let tenantTables = (state.tables || []).filter((t) => ((t as any).businessId != null ? (t as any).businessId === effBizId : effBizId === 1));
        let filtered = tenantTables;
        if (branchId != null) {
          const branchSpecific = filtered.filter((t) => ((t as any).branchId != null ? Number((t as any).branchId) : branchId) === Number(branchId));
          filtered = branchSpecific.length > 0 ? branchSpecific : filtered;
        }
        if (_status && _status !== 'ALL') {
          return filtered.filter((t) => t.status?.toUpperCase() === _status.toUpperCase());
        }
        return [...filtered];
      }
    });
  },

  getTableById: async (idOrNumber: number | string): Promise<CafeTable | undefined> => {
    const tableId = typeof idOrNumber === 'number' ? idOrNumber : state.tables.find(t => t.tableNumber.toUpperCase() === String(idOrNumber).toUpperCase())?.id;
    if (tableId) {
      try {
        const res = await api.get(`/cafe/tables/${tableId}`);
        const data = unwrapData<CafeTable>(res);
        if (data) {
          return data;
        }
      } catch {
        // Fallback
      }
    }
    await delay(20);
    return state.tables.find(
      (t) => t.id === Number(idOrNumber) || t.tableNumber.toUpperCase() === String(idOrNumber).toUpperCase()
    );
  },

  updateTableStatus: async (
    idOrNumber: number | string,
    status: 'AVAILABLE' | 'OCCUPIED' | 'BILLING' | 'CLEANING' | 'OUT_OF_SERVICE' | 'RESERVED' | string,
    extra?: Partial<CafeTable>
  ): Promise<CafeTable> => {
    const tableId = typeof idOrNumber === 'number' ? idOrNumber : state.tables.find(t => t.tableNumber.toUpperCase() === String(idOrNumber).toUpperCase())?.id;
    if (tableId) {
      try {
        const res = await api.put(`/cafe/tables/${tableId}/status`, {
          status,
          note: extra?.note,
          guests: extra?.guests,
          time: extra?.time,
        });
        const updated = unwrapData<CafeTable>(res);
        if (updated) {
          const idx = state.tables.findIndex((t) => t.id === updated.id);
          if (idx !== -1) state.tables[idx] = updated;
          persistState();
          if (typeof window !== 'undefined') {
            window.dispatchEvent(new CustomEvent('cafe_data_updated'));
          }
          return updated;
        }
      } catch (err: any) {
        console.error('Backend updateTableStatus failed:', err);
        throw new Error(err?.response?.data?.message || err?.message || 'Failed to update table status on backend');
      }
    }
    await delay(40);
    const index = state.tables.findIndex(
      (t) => t.id === Number(idOrNumber) || t.tableNumber.toUpperCase() === String(idOrNumber).toUpperCase()
    );
    if (index === -1) {
      throw new Error(`Table ${idOrNumber} not found`);
    }

    const normalizedStatus = status.toUpperCase();
    const currentTable = state.tables[index];
    if (normalizedStatus === 'AVAILABLE' && currentTable.currentOrderId) {
      const linkedOrder = state.orders.find((o) => o.id === currentTable.currentOrderId);
      if (linkedOrder && !['COMPLETED', 'CANCELLED'].includes(linkedOrder.status.toUpperCase())) {
        throw new Error(`Table ${currentTable.tableNumber} still has active order ${linkedOrder.orderNumber}`);
      }
    }

    const updated = {
      ...currentTable,
      status: normalizedStatus,
      ...extra,
    };

    // If making AVAILABLE, clear active order references
    if (normalizedStatus === 'AVAILABLE') {
      updated.currentOrderId = null;
      updated.currentOrderNumber = null;
      updated.guests = undefined;
      updated.note = undefined;
      updated.time = undefined;
    }

    state.tables[index] = updated;
    persistState();
    return updated;
  },

  createTable: async (table: Partial<CafeTable>): Promise<CafeTable> => {
    const payload = {
      businessId: table.businessId || getActiveBusinessId(),
      tableNumber: table.tableNumber,
      seatingCapacity: Number(table.seatingCapacity) || 4,
      section: table.section || 'Main Hall',
      status: table.status || 'AVAILABLE',
      ...table,
    };
    try {
      const res = await api.post('/cafe/tables', payload);
      const created = unwrapData<CafeTable>(res);
      if (created) {
        state.tables.push(created);
        state.settings.totalTables = state.tables.length;
        persistState();
        return created;
      }
    } catch (err: any) {
      console.warn('Backend createTable failed or network unavailable, saving locally:', err);
    }
    await delay(40);
    const newId = state.tables.length > 0 ? Math.max(...state.tables.map((t) => t.id)) + 1 : 1;
    const newTable: CafeTable = {
      id: newId,
      businessId: 1,
      tableNumber: table.tableNumber || `T${newId}`,
      seatingCapacity: table.seatingCapacity || 4,
      status: table.status || 'AVAILABLE',
      section: table.section || 'Main Hall',
      ...table,
    };
    state.tables.push(newTable);
    state.settings.totalTables = state.tables.length;
    persistState();
    return newTable;
  },

  transferTable: async (sourceTableId: number | string, targetTableId: number | string): Promise<CafeTable> => {
    const sId = typeof sourceTableId === 'number' ? sourceTableId : state.tables.find(t => t.tableNumber.toUpperCase() === String(sourceTableId).toUpperCase())?.id;
    const tId = typeof targetTableId === 'number' ? targetTableId : state.tables.find(t => t.tableNumber.toUpperCase() === String(targetTableId).toUpperCase())?.id;
    if (sId && tId) {
      try {
        const res = await api.put(`/cafe/tables/${sId}/transfer`, { targetTableId: tId });
        const updated = unwrapData<CafeTable>(res);
        if (updated) {
          await cafeService.getTables();
          await cafeService.getOrders();
          return updated;
        }
        throw new Error('Incomplete response received from table transfer service');
      } catch (err: any) {
        console.error('Backend transferTable failed:', err);
        throw new Error(err?.response?.data?.message || err?.message || 'Failed to transfer table on backend');
      }
    }
    const sTable = state.tables.find(t => t.id === sId);
    const tTable = state.tables.find(t => t.id === tId);
    if (!sTable || !tTable) throw new Error('Table not found');
    const order = state.orders.find(o => o.tableId === sTable.id && ['OPEN', 'PREPARING', 'READY', 'SERVED', 'BILL_REQUESTED'].includes(o.status.toUpperCase()));
    if (order) {
      order.tableId = tTable.id;
      order.tableNumber = tTable.tableNumber;
    }
    tTable.status = 'OCCUPIED';
    tTable.currentOrderId = order?.id || null;
    tTable.currentOrderNumber = order?.orderNumber || null;
    tTable.guests = sTable.guests;
    tTable.time = 'Transferred';
    tTable.note = `Transferred from ${sTable.tableNumber}`;
    sTable.status = 'AVAILABLE';
    sTable.currentOrderId = null;
    sTable.currentOrderNumber = null;
    sTable.note = null;
    sTable.guests = null;
    sTable.time = null;
    persistState();
    return tTable;
  },

  mergeTables: async (primaryTableId: number | string, secondaryTableId: number | string): Promise<CafeTable> => {
    const pId = typeof primaryTableId === 'number' ? primaryTableId : state.tables.find(t => t.tableNumber.toUpperCase() === String(primaryTableId).toUpperCase())?.id;
    const sId = typeof secondaryTableId === 'number' ? secondaryTableId : state.tables.find(t => t.tableNumber.toUpperCase() === String(secondaryTableId).toUpperCase())?.id;
    if (pId && sId) {
      try {
        const res = await api.put(`/cafe/tables/${pId}/merge`, { targetTableId: sId });
        const updated = unwrapData<CafeTable>(res);
        if (updated) {
          await cafeService.getTables();
          await cafeService.getOrders();
          return updated;
        }
        throw new Error('Incomplete response received from table merge service');
      } catch (err: any) {
        console.error('Backend mergeTables failed:', err);
        throw new Error(err?.response?.data?.message || err?.message || 'Failed to merge tables on backend');
      }
    }
    const pTable = state.tables.find(t => t.id === pId);
    const sTable = state.tables.find(t => t.id === sId);
    if (!pTable || !sTable) throw new Error('Table not found');
    sTable.status = 'OCCUPIED';
    sTable.currentOrderId = pTable.currentOrderId;
    sTable.currentOrderNumber = pTable.currentOrderNumber;
    sTable.note = `Merged with ${pTable.tableNumber}`;
    if (pTable.guests && sTable.guests) {
      pTable.guests = (pTable.guests || 2) + (sTable.guests || 2);
    }
    persistState();
    return sTable;
  },

  completeCleaning: async (idOrNumber: number | string): Promise<CafeTable> => {
    const tableId = typeof idOrNumber === 'number' ? idOrNumber : state.tables.find(t => t.tableNumber.toUpperCase() === String(idOrNumber).toUpperCase())?.id;
    if (tableId) {
      try {
        const res = await api.put(`/cafe/tables/${tableId}/clean`);
        const updated = unwrapData<CafeTable>(res);
        if (updated) {
          const idx = state.tables.findIndex((t) => t.id === updated.id);
          if (idx !== -1) state.tables[idx] = updated;
          persistState();
          if (typeof window !== 'undefined') {
            window.dispatchEvent(new CustomEvent('cafe_data_updated'));
          }
          return updated;
        }
      } catch {
        // Fallback
      }
    }
    return cafeService.updateTableStatus(idOrNumber, 'AVAILABLE');
  },

  deleteTable: async (idOrNumber: number | string): Promise<boolean> => {
    const tableId = typeof idOrNumber === 'number' ? idOrNumber : state.tables.find(t => t.tableNumber.toUpperCase() === String(idOrNumber).toUpperCase())?.id;
    if (tableId) {
      try {
        const res = await api.delete(`/cafe/tables/${tableId}`);
        if (res.status === 200 || res.status === 204 || res.data?.success) {
          const idx = state.tables.findIndex((t) => t.id === tableId);
          if (idx !== -1) state.tables.splice(idx, 1);
          state.settings.totalTables = state.tables.length;
          persistState();
          return true;
        }
      } catch (err: any) {
        console.warn('Backend deleteTable failed or network unavailable, removing locally:', err);
      }
    }
    await delay(40);
    const index = state.tables.findIndex(
      (t) => t.id === Number(idOrNumber) || t.tableNumber.toUpperCase() === String(idOrNumber).toUpperCase()
    );
    if (index === -1) throw new Error(`Table ${idOrNumber} not found`);
    const tbl = state.tables[index];
    if (tbl.status === 'OCCUPIED' || tbl.status === 'BILLING') {
      throw new Error(`Cannot delete Table ${tbl.tableNumber} while it is ${tbl.status}`);
    }
    state.tables.splice(index, 1);
    state.settings.totalTables = state.tables.length;
    persistState();
    return true;
  },

  syncTablesCount: async (targetCount: number, prefix: string = 'T'): Promise<CafeTable[]> => {
    try {
      const res = await api.post('/cafe/tables/sync-count', null, { params: { targetCount, prefix } });
      const data = unwrapData<CafeTable[]>(res);
      if (Array.isArray(data)) {
        state.tables = data;
        state.settings.totalTables = state.tables.length;
        persistState();
        return [...data];
      }
    } catch {
      // Fallback
    }
    await delay(40);
    const count = Math.max(1, Math.min(100, Number(targetCount) || 1));
    const currentCount = state.tables.length;
    if (count > currentCount) {
      for (let i = currentCount + 1; i <= count; i++) {
        const newId = state.tables.length > 0 ? Math.max(...state.tables.map((t) => t.id)) + 1 : 1;
        state.tables.push({
          id: newId,
          businessId: getActiveBusinessId(),
          tableNumber: `${prefix}${i}`,
          seatingCapacity: state.settings.defaultTableCapacity || 4,
          status: 'AVAILABLE',
          section: i > 8 ? 'Terrace' : 'Main Hall',
        });
      }
    } else if (count < currentCount) {
      let removeCount = currentCount - count;
      for (let i = state.tables.length - 1; i >= 0 && removeCount > 0; i--) {
        if (state.tables[i].status === 'AVAILABLE') {
          state.tables.splice(i, 1);
          removeCount--;
        }
      }
    }
    state.settings.totalTables = state.tables.length;
    persistState();
    return [...state.tables];
  },

  getMenuItems: async (_businessId = getActiveBusinessId(), category?: string, branchId?: number): Promise<CafeMenuItem[]> => {
    const cacheKey = `menu_${_businessId}_${category || 'ALL'}_branch_${branchId ?? 'ALL'}`;
    return dedupeRequest(cacheKey, async () => {
      try {
        const res = await api.get('/cafe/menu-items', {
          params: {
            businessId: _businessId,
            branchId: branchId != null ? branchId : undefined,
            category: category && category !== 'ALL' ? category : undefined,
          },
        });
        const data = unwrapData<CafeMenuItem[]>(res);
        if (Array.isArray(data)) {
          // Normalize categories and preserve any locally-created items so user NEVER loses their added items
          const existingLocalCreated = (state.menuItems || []).filter(
            (local) => ((local as any).businessId != null ? Number((local as any).businessId) === _businessId : _businessId === 1) &&
              !data.some((d) => d.id === local.id || (d.itemName.toLowerCase() === local.itemName.toLowerCase() && d.categoryName.toLowerCase() === local.categoryName.toLowerCase()))
          );
          const combined = [...data, ...existingLocalCreated];
          const sanitized = combined.map((item) => {
            let cat = item.categoryName || 'Coffee';
            const catLower = cat.toLowerCase().trim();
            if (catLower === 'hot coffee' || catLower === 'cold coffee') cat = 'Coffee';
            else if (catLower === 'tea') cat = 'Tea & Beverages';
            else if (catLower === 'sandwich') cat = 'Sandwiches & Burgers';
            else if (catLower === 'sides') cat = 'Sides & Snacks';
            else if (catLower === 'pizza' || catLower === 'main course') cat = 'Pizzas & Pastas';
            else if (catLower === 'bakery') cat = 'Bakery & Pastries';
            if (item.image && item.image.includes('photo-1576107232684-1279f3908594')) {
              item = { ...item, image: 'https://images.unsplash.com/photo-1573080496219-bb080dd4f877?w=700&q=85' };
            }
            if (typeof item.customizations === 'string') {
              try {
                item = { ...item, customizations: JSON.parse(item.customizations) };
              } catch {
                item = { ...item, customizations: [] };
              }
            }
            return { ...item, categoryName: cat };
          });
          state.menuItems = sanitized;
          persistState(false);
          if (category && category !== 'ALL') {
            return sanitized.filter((i) => i.categoryName?.toUpperCase() === category.toUpperCase());
          }
          return [...sanitized];
        }
        return state.menuItems ? [...state.menuItems] : [];
      } catch (err: any) {
        console.warn('Backend getMenuItems failed, using cached menu items:', err?.message);
        if (state.menuItems && state.menuItems.length > 0) {
          if (category && category !== 'ALL') {
            return state.menuItems.filter((i) => i.categoryName?.toUpperCase() === category.toUpperCase());
          }
          return [...state.menuItems];
        }
        throw new Error(err?.response?.data?.message || err?.message || 'Unable to connect to backend menu service');
      }
    });
  },

  getMenuItemById: async (id: number): Promise<CafeMenuItem | undefined> => {
    try {
      const res = await api.get(`/cafe/menu-items/${id}`);
      const data = unwrapData<CafeMenuItem>(res);
      if (data) {
        if (typeof data.customizations === 'string') {
          try {
            data.customizations = JSON.parse(data.customizations);
          } catch {}
        }
        return data;
      }
    } catch {}
    return state.menuItems.find((i) => i.id === id);
  },

  createMenuItem: async (item: Partial<CafeMenuItem>): Promise<CafeMenuItem> => {
    const rawCustomizations = item.customizations;
    const serializedCustomizations = Array.isArray(rawCustomizations) || (typeof rawCustomizations === 'object' && rawCustomizations !== null)
      ? JSON.stringify(rawCustomizations)
      : (typeof rawCustomizations === 'string' ? rawCustomizations : undefined);

    const activeBiz = getActiveBusinessId();
    const activeBranch = typeof window !== 'undefined' && localStorage.getItem('ajalkar_selected_branch_id')
      ? Number(localStorage.getItem('ajalkar_selected_branch_id'))
      : 1;

    const payload = {
      businessId: item.businessId || activeBiz,
      branchId: item.branchId || activeBranch,
      categoryName: item.categoryName || 'Coffee',
      itemName: item.itemName || 'New Item',
      description: item.description || '',
      price: Number(item.price) || 100,
      vegetarian: item.vegetarian ?? true,
      preparationTimeMins: item.preparationTimeMins || 5,
      available: item.available ?? true,
      image: item.image || 'https://images.unsplash.com/photo-1509042239860-f550ce710b93?w=700&q=85',
      hsnCode: item.hsnCode,
      hsnDescription: item.hsnDescription,
      taxRate: item.taxRate,
      taxPreference: item.taxPreference,
      taxInclusive: item.taxInclusive,
      ...item,
      customizations: serializedCustomizations,
    };
    try {
      const res = await api.post('/cafe/menu-items', payload);
      const created = unwrapData<CafeMenuItem>(res);
      if (created) {
        if (typeof created.customizations === 'string') {
          try {
            created.customizations = JSON.parse(created.customizations);
          } catch {}
        }
        inFlightRequests.clear();
        state.menuItems = [created, ...(state.menuItems || []).filter((m) => m.id !== created.id)];
        persistState();
        return created;
      }
      throw new Error('Incomplete response received from menu service');
    } catch (err: any) {
      console.warn('Backend createMenuItem failed, saving permanently to local state:', err);
      const newId = Date.now();
      const fallbackItem: CafeMenuItem = {
        id: newId,
        businessId: payload.businessId,
        branchId: payload.branchId || 1,
        categoryName: payload.categoryName,
        itemName: payload.itemName,
        description: payload.description,
        price: payload.price,
        vegetarian: payload.vegetarian,
        preparationTimeMins: payload.preparationTimeMins,
        available: payload.available,
        image: payload.image,
        hsnCode: payload.hsnCode,
        hsnDescription: payload.hsnDescription,
        taxRate: payload.taxRate,
        taxPreference: payload.taxPreference,
        taxInclusive: payload.taxInclusive,
        customizations: Array.isArray(rawCustomizations) ? rawCustomizations : [],
      };
      inFlightRequests.clear();
      state.menuItems = [fallbackItem, ...(state.menuItems || []).filter((m) => m.id !== fallbackItem.id)];
      persistState();
      return fallbackItem;
    }
  },

  updateMenuItem: async (id: number, updates: Partial<CafeMenuItem>): Promise<CafeMenuItem> => {
    const existing = state.menuItems.find((m) => m.id === id);
    const rawCustomizations = updates.customizations !== undefined ? updates.customizations : existing?.customizations;
    const serializedCustomizations = Array.isArray(rawCustomizations) || (typeof rawCustomizations === 'object' && rawCustomizations !== null)
      ? JSON.stringify(rawCustomizations)
      : (typeof rawCustomizations === 'string' ? rawCustomizations : undefined);

    const activeBiz = getActiveBusinessId();
    const activeBranch = typeof window !== 'undefined' && localStorage.getItem('ajalkar_selected_branch_id')
      ? Number(localStorage.getItem('ajalkar_selected_branch_id'))
      : 1;

    const fullPayload = {
      businessId: updates.businessId || existing?.businessId || activeBiz,
      branchId: updates.branchId !== undefined ? updates.branchId : (existing?.branchId ?? activeBranch),
      categoryName: updates.categoryName || existing?.categoryName || 'Coffee',
      itemName: String(updates.itemName ?? existing?.itemName ?? 'Item').trim(),
      description: updates.description !== undefined ? updates.description : (existing?.description || ''),
      price: Number(updates.price ?? existing?.price ?? 100),
      vegetarian: updates.vegetarian !== undefined ? Boolean(updates.vegetarian) : (existing?.vegetarian ?? true),
      preparationTimeMins: Number(updates.preparationTimeMins ?? existing?.preparationTimeMins ?? 5),
      available: updates.available !== undefined ? Boolean(updates.available) : (existing?.available ?? true),
      image: updates.image !== undefined ? updates.image : (existing?.image || ''),
      hsnCode: updates.hsnCode !== undefined ? updates.hsnCode : existing?.hsnCode,
      hsnDescription: updates.hsnDescription !== undefined ? updates.hsnDescription : existing?.hsnDescription,
      taxRate: updates.taxRate !== undefined ? updates.taxRate : existing?.taxRate,
      taxPreference: updates.taxPreference !== undefined ? updates.taxPreference : existing?.taxPreference,
      taxInclusive: updates.taxInclusive !== undefined ? updates.taxInclusive : existing?.taxInclusive,
      customizations: serializedCustomizations,
    };
    try {
      const res = await api.put(`/cafe/menu-items/${id}`, fullPayload);
      const updated = unwrapData<CafeMenuItem>(res);
      if (updated) {
        if (typeof updated.customizations === 'string') {
          try {
            updated.customizations = JSON.parse(updated.customizations);
          } catch {}
        }
        inFlightRequests.clear();
        const idx = state.menuItems.findIndex((m) => m.id === id);
        if (idx !== -1) {
          state.menuItems[idx] = updated;
        } else {
          state.menuItems.push(updated);
        }
        persistState();
        return updated;
      }
      throw new Error('Incomplete response received from menu service');
    } catch (err: any) {
      console.warn('Backend updateMenuItem failed, applying update locally:', err);
    }
    inFlightRequests.clear();
    const index = state.menuItems.findIndex((i) => i.id === id);
    if (index === -1) throw new Error(`Menu item ${id} not found`);

    const current = state.menuItems[index];
    const updated: CafeMenuItem = {
      ...current,
      ...updates,
      id: current.id,
      businessId: current.businessId,
      branchId: updates.branchId ?? current.branchId ?? 1,
      itemName: String(updates.itemName ?? current.itemName).trim(),
      categoryName: String(updates.categoryName ?? current.categoryName).trim(),
      price: Number(updates.price ?? current.price),
      preparationTimeMins: Number(updates.preparationTimeMins ?? current.preparationTimeMins),
      customizations: Array.isArray(rawCustomizations) ? rawCustomizations : (current.customizations || []),
    };

    if (!updated.itemName) throw new Error('Menu item name is required');
    if (!Number.isFinite(updated.price) || updated.price < 0) throw new Error('Menu item price must be 0 or greater');
    if (!Number.isFinite(updated.preparationTimeMins) || updated.preparationTimeMins < 0) {
      throw new Error('Preparation time must be 0 or greater');
    }

    state.menuItems[index] = updated;
    persistState();
    return { ...updated };
  },

  updateAvailability: async (id: number, available: boolean): Promise<CafeMenuItem> => {
    try {
      const res = await api.patch(`/cafe/menu-items/${id}/availability`, { available });
      const updated = unwrapData<CafeMenuItem>(res);
      if (updated) {
        inFlightRequests.clear();
        const idx = state.menuItems.findIndex((m) => m.id === id);
        if (idx !== -1) state.menuItems[idx] = updated;
        persistState();
        return updated;
      }
    } catch {}
    inFlightRequests.clear();
    return cafeService.updateMenuItem(id, { available });
  },

  deleteMenuItem: async (id: number): Promise<boolean> => {
    inFlightRequests.clear();
    try {
      await api.delete(`/cafe/menu-items/${id}`);
      state.menuItems = state.menuItems.filter((m) => m.id !== id);
      persistState();
      return true;
    } catch (err: any) {
      console.warn('Backend deleteMenuItem failed, removing locally:', err);
      state.menuItems = state.menuItems.filter((m) => m.id !== id);
      persistState();
      return true;
    }
  },

  // 3. ORDERS & KOTS
  getOrders: async (_businessId = getActiveBusinessId(), status?: string, branchId?: number): Promise<CafeOrder[]> => {
    const cacheKey = `orders_${_businessId}_${status || 'ALL'}_branch_${branchId ?? 'ALL'}`;
    return dedupeRequest(cacheKey, async () => {
      try {
        const res = await api.get('/cafe/orders', {
          params: {
            businessId: _businessId,
            status: status && status !== 'ALL' ? status : undefined,
            branchId: branchId != null ? branchId : undefined,
          },
        });
        const data = unwrapData<CafeOrder[]>(res);
        if (Array.isArray(data)) {
          const activeBiz = getActiveBusinessId();
          if (_businessId === activeBiz) {
            state.orders = data;
            persistState(false);
          }
          let filtered = data;
          if (branchId != null) {
            filtered = filtered.filter((o) => {
              const bId = (o as any).branchId != null ? Number((o as any).branchId) : branchId;
              return bId === Number(branchId);
            });
          }
          if (status && status !== 'ALL') {
            return filtered.filter((o) => o.status === status);
          }
          return [...filtered];
        }
        return state.orders ? state.orders.filter((o) => ((o as any).businessId != null ? Number((o as any).businessId) : 1) === _businessId) : [];
      } catch (err: any) {
        console.warn('Backend getOrders failed, using cached orders:', err?.message);
        if (state.orders) {
          let filtered = state.orders.filter((o) => ((o as any).businessId != null ? Number((o as any).businessId) : 1) === _businessId);
          if (branchId != null) {
            filtered = filtered.filter((o) => ((o as any).branchId != null ? Number((o as any).branchId) : 1) === Number(branchId));
          }
          if (status && status !== 'ALL') {
            return filtered.filter((o) => o.status === status);
          }
          return [...filtered];
        }
        return [];
      }
    });
  },

  getOrderById: async (orderId: number | string): Promise<CafeOrder | undefined> => {
    try {
      const res = await api.get(`/cafe/orders/${orderId}`);
      const data = unwrapData<CafeOrder>(res);
      if (data) {
        return data;
      }
    } catch {}
    return state.orders.find((o) => o.id === Number(orderId) || o.orderNumber === orderId);
  },

  getOrder: async (orderId: number | string): Promise<CafeOrder | undefined> => {
    return cafeService.getOrderById(orderId);
  },

  getOrderByTableId: async (tableIdOrNumber: number | string, branchId?: number): Promise<CafeOrder | undefined> => {
    const tableId = typeof tableIdOrNumber === 'number' ? tableIdOrNumber : state.tables.find(t => t.tableNumber.toUpperCase() === String(tableIdOrNumber).toUpperCase() && (branchId == null || ((t as any).branchId != null ? Number((t as any).branchId) : 1) === Number(branchId)))?.id;
    if (tableId) {
      try {
        const res = await api.get('/cafe/orders/by-table', { params: { tableId, branchId } });
        const data = unwrapData<CafeOrder>(res);
        if (data) {
          return data;
        }
      } catch {}
    }
    const table = state.tables.find(
      (t) => (t.id === Number(tableIdOrNumber) || t.tableNumber.toUpperCase() === String(tableIdOrNumber).toUpperCase()) &&
             (branchId == null || ((t as any).branchId != null ? Number((t as any).branchId) : 1) === Number(branchId))
    );
    if (!table) return undefined;

    // Search for active order for this table
    return state.orders.find(
      (o) =>
        (branchId == null || ((o as any).branchId != null ? Number((o as any).branchId) : 1) === Number(branchId)) &&
        ((table.currentOrderId && Number(o.id) === Number(table.currentOrderId)) ||
         (table.currentOrderNumber && String(o.orderNumber || '').trim().toUpperCase() === String(table.currentOrderNumber).trim().toUpperCase()) ||
         o.tableId === table.id ||
         (o.tableNumber && o.tableNumber.toUpperCase() === table.tableNumber.toUpperCase())) &&
        !['COMPLETED', 'CANCELLED', 'PAID'].includes(o.status.toUpperCase())
    );
  },

  createOrder: async (orderPayload: any): Promise<CafeOrder> => {
    const { order } = await cafeService.sendKOT({
      tableId: orderPayload.tableId,
      orderType: orderPayload.orderType || 'DINE_IN',
      items: orderPayload.items || [],
      notes: orderPayload.notes,
      customerName: orderPayload.customerName,
      customerPhone: orderPayload.customerPhone,
    });
    return order;
  },

  updateOrderStatus: async (orderId: number | string, status: string): Promise<CafeOrder> => {
    try {
      const res = await api.put(`/cafe/orders/${orderId}/status`, { status });
      const updated = unwrapData<CafeOrder>(res);
      if (updated) {
        const idx = state.orders.findIndex((o) => o.id === updated.id);
        if (idx !== -1) state.orders[idx] = updated;
        persistState();
        return updated;
      }
    } catch {}
    await delay(30);
    const index = state.orders.findIndex((o) => o.id === Number(orderId) || o.orderNumber === orderId);
    if (index === -1) throw new Error(`Order ${orderId} not found`);

    state.orders[index].status = status.toUpperCase();
    state.orders[index].updatedAt = new Date().toISOString();
    persistState();
    return state.orders[index];
  },

  /**
   * Main KOT Dispatch Workflow:
   * 1. Finds existing open/running order for table (if DINE_IN) or orderId (if TAKEAWAY/DELIVERY).
   * 2. If existing open order, appends new items and generates a NEW KOT linked to the SAME order.
   * 3. Updates or creates the SINGLE bill for this running order with all items from all KOTs.
   * 4. If no open order, creates a new order, first KOT, and initial bill.
   * 5. Updates table status to OCCUPIED for Dine-In.
   * 6. KOT is sent to Kitchen.
   */
  sendKOT: async (params: {
    branchId?: number | null;
    orderId?: number | null;
    existingOrderId?: number | null;
    tableId?: number | null;
    tableNumber?: string;
    orderType?: 'DINE_IN' | 'TAKEAWAY' | string;
    items: {
      menuItemId?: number;
      itemName: string;
      quantity: number;
      unitPrice?: number;
      notes?: string;
      variant?: string;
    }[];
    notes?: string;
    customerName?: string;
    customerPhone?: string;
    customerGstin?: string;
    priority?: 'High' | 'Medium' | 'Low';
  }): Promise<{ order: CafeOrder; kot: CafeKOT; bill: CafeBill; orderId: number; kotId: string; billId: string }> => {
    try {
      const res = await api.post('/cafe/orders/send-kot', params);
      const backendResp = unwrapData<any>(res);
      if (backendResp && backendResp.order && backendResp.kot) {
        const assignedBranchId = backendResp.order.branchId || params.branchId || 1;
        if (backendResp.order) backendResp.order.branchId = assignedBranchId;
        if (backendResp.bill) backendResp.bill.branchId = assignedBranchId;
        if (backendResp.kot) backendResp.kot.branchId = assignedBranchId;

        // Merge into local cache
        const ordIdx = state.orders.findIndex((o) => o.id === backendResp.order.id);
        if (ordIdx >= 0) state.orders[ordIdx] = backendResp.order;
        else state.orders.unshift(backendResp.order);

        const kotIdx = state.kots.findIndex((k) => k.id === backendResp.kot.id);
        if (kotIdx >= 0) state.kots[kotIdx] = backendResp.kot;
        else state.kots.unshift(backendResp.kot);

        const billIdx = state.bills.findIndex((b) => b.id === backendResp.bill.id);
        if (billIdx >= 0) state.bills[billIdx] = backendResp.bill;
        else state.bills.unshift(backendResp.bill);

        if (backendResp.order.tableId) {
          const tIdx = state.tables.findIndex((t) => t.id === backendResp.order.tableId);
          if (tIdx >= 0) {
            state.tables[tIdx] = {
              ...state.tables[tIdx],
              status: 'OCCUPIED',
              currentOrderId: backendResp.order.id,
              currentOrderNumber: backendResp.order.orderNumber,
            };
          }
        }
        persistState();
        return backendResp;
      }
      console.warn('Backend sendKOT response was incomplete, falling back to local offline mode');
    } catch (err: any) {
      if (err?.response && err.response.status >= 400 && err.response.status < 500) {
        throw new Error(err?.response?.data?.message || err?.message || 'KOT request rejected by server');
      }
      console.warn('Backend sendKOT failed, operating in offline/cached mode:', err?.message || err);
    }

    await delay(50);

    if (!params.items || params.items.length === 0) {
      throw new Error('Cannot send KOT with 0 items');
    }

    // Resolve table if applicable
    let targetTable: CafeTable | undefined;
    if (params.tableId) {
      targetTable = state.tables.find((t) => t.id === params.tableId);
    } else if (params.tableNumber && params.tableNumber.toUpperCase() !== 'TAKEAWAY') {
      targetTable = state.tables.find(
        (t) => t.tableNumber.toUpperCase() === params.tableNumber!.toUpperCase()
      );
    }

    const orderType = (params.orderType || (targetTable ? 'DINE_IN' : 'TAKEAWAY')).toUpperCase();
    const effectiveTableNumber = orderType === 'DINE_IN' && targetTable ? targetTable.tableNumber : 'Takeaway';
    const effectiveTableId = orderType === 'DINE_IN' && targetTable ? targetTable.id : null;

    let existingOrderIndex = -1;
    const targetOrderId = params.orderId || (params as any).existingOrderId;
    if (orderType === 'DINE_IN' && targetTable) {
      existingOrderIndex = state.orders.findIndex(
        (o) =>
          o.tableId === targetTable.id &&
          !['COMPLETED', 'CANCELLED', 'PAID'].includes(o.status.toUpperCase())
      );
    } else if (targetOrderId) {
      existingOrderIndex = state.orders.findIndex(
        (o) => o.id === Number(targetOrderId) && !['COMPLETED', 'CANCELLED', 'PAID'].includes(o.status.toUpperCase())
      );
    }

    // Generate KOT sequence
    const kotSeq = state.nextKotSeq++;
    const kotId = `KOT-${kotSeq}`;
    const kotNumber = `#K${kotSeq}`;

    // Map KOT items
    const kotItems: CafeKOTItem[] = params.items.map((it, idx) => ({
      id: `ki-${kotSeq}-${idx + 1}`,
      menuItemId: it.menuItemId,
      itemName: it.itemName,
      quantity: it.quantity,
      notes: it.notes,
      variant: it.variant,
    }));

    let currentOrder: CafeOrder;

    // Financial calculations helper respecting settings
    const calculateFinancials = (items: CafeOrderItem[]) => {
      const subtotal = Number(items.reduce((sum, item) => sum + Number(item.totalPrice || 0), 0).toFixed(2));
      const gstEnabled = state.settings.gstEnabled ?? true;
      const gstRate = gstEnabled ? Number(state.settings.gstRate ?? 5) : 0;
      const isTaxInclusive = state.settings.taxInclusivePricing ?? false;

      let baseAmount = subtotal;
      let gstAmount = 0;
      if (gstEnabled && gstRate > 0) {
        if (isTaxInclusive) {
          baseAmount = Number((subtotal / (1 + gstRate / 100)).toFixed(2));
          gstAmount = Number((subtotal - baseAmount).toFixed(2));
        } else {
          gstAmount = Number(((subtotal * gstRate) / 100).toFixed(2));
        }
      }

      const scEnabled = state.settings.serviceChargeEnabled ?? (Number(state.settings.serviceChargeRate ?? state.settings.serviceCharge ?? 0) > 0);
      const serviceChargeRate = scEnabled ? Number(state.settings.serviceChargeRate ?? state.settings.serviceCharge ?? 0) : 0;
      const serviceChargeAmount = Number(((baseAmount * serviceChargeRate) / 100).toFixed(2));

      const preRound = isTaxInclusive ? (subtotal + serviceChargeAmount) : (subtotal + gstAmount + serviceChargeAmount);
      const grandTotal = state.settings.roundOff ? Math.round(preRound) : Number(preRound.toFixed(2));
      const roundOffAmount = Number((grandTotal - preRound).toFixed(2));

      return { subtotal, gstRate, gstAmount, serviceChargeRate, serviceChargeAmount, roundOffAmount, grandTotal };
    };

    if (existingOrderIndex >= 0) {
      // Append to existing running order!
      currentOrder = state.orders[existingOrderIndex];

      const newOrderItems: CafeOrderItem[] = params.items.map((it: any, idx) => {
        const menuItemMatch = it.menuItemId ? state.menuItems.find((m) => m.id === it.menuItemId) : undefined;
        const uPrice = it.unitPrice ?? it.price ?? menuItemMatch?.price ?? 150;
        return {
          id: `oi-${currentOrder.id}-${currentOrder.items.length + idx + 1}`,
          menuItemId: it.menuItemId,
          itemName: it.itemName,
          quantity: it.quantity,
          unitPrice: uPrice,
          totalPrice: uPrice * it.quantity,
          specialInstructions: it.notes,
          notes: it.notes,
          variant: it.variant,
          kotId: kotId,
          status: 'PENDING',
        };
      });

      currentOrder.items = [...currentOrder.items, ...newOrderItems];
      currentOrder.kotIds = [...(currentOrder.kotIds || []), kotId];
      if (params.notes) {
        currentOrder.notes = currentOrder.notes ? `${currentOrder.notes}; ${params.notes}` : params.notes;
      }
      if (params.customerName) currentOrder.customerName = params.customerName;
      if (params.customerPhone) currentOrder.customerPhone = params.customerPhone;
      if (params.customerGstin) currentOrder.customerGstin = params.customerGstin;

      const fin = calculateFinancials(currentOrder.items);
      currentOrder.subtotal = fin.subtotal;
      currentOrder.taxAmount = fin.gstAmount;
      currentOrder.serviceChargeAmount = fin.serviceChargeAmount;
      currentOrder.roundOffAmount = fin.roundOffAmount;
      currentOrder.totalAmount = fin.grandTotal;
      currentOrder.status = 'OPEN'; // Keep open for running service
      currentOrder.updatedAt = new Date().toISOString();

      state.orders[existingOrderIndex] = currentOrder;
    } else {
      // Create Brand New Order!
      const orderSeq = state.nextOrderSeq++;
      const orderId = orderSeq;
      const orderPrefix = state.settings.orderPrefix || 'ORD';
      const orderNumber = `${orderPrefix}-${orderSeq}`;

      const orderItems: CafeOrderItem[] = params.items.map((it: any, idx) => {
        const menuItemMatch = it.menuItemId ? state.menuItems.find((m) => m.id === it.menuItemId) : undefined;
        const uPrice = it.unitPrice ?? it.price ?? menuItemMatch?.price ?? 150;
        return {
          id: `oi-${orderId}-${idx + 1}`,
          menuItemId: it.menuItemId,
          itemName: it.itemName,
          quantity: it.quantity,
          unitPrice: uPrice,
          totalPrice: uPrice * it.quantity,
          specialInstructions: it.notes,
          notes: it.notes,
          variant: it.variant,
          kotId: kotId,
          status: 'PENDING',
        };
      });

      const fin = calculateFinancials(orderItems);

      const effBranch = params.branchId || 1;
      currentOrder = {
        id: orderId,
        businessId: 1,
        branchId: effBranch,
        tableId: effectiveTableId,
        tableNumber: effectiveTableNumber,
        orderNumber,
        orderType,
        status: 'OPEN',
        subtotal: fin.subtotal,
        taxAmount: fin.gstAmount,
        discountAmount: 0,
        serviceChargeAmount: fin.serviceChargeAmount,
        roundOffAmount: fin.roundOffAmount,
        totalAmount: fin.grandTotal,
        notes: params.notes,
        customerName: params.customerName || (orderType === 'DINE_IN' ? `Table ${effectiveTableNumber} Guest` : 'Customer'),
        customerPhone: params.customerPhone,
        customerGstin: params.customerGstin,
        items: orderItems,
        kotIds: [kotId],
        createdAt: new Date().toISOString(),
        updatedAt: new Date().toISOString(),
      };

      state.orders.unshift(currentOrder);
    }

    // Create KOT record
    const newKOT: CafeKOT = {
      id: kotId,
      branchId: params.branchId || (currentOrder as any).branchId || 1,
      kotNumber,
      orderId: currentOrder.id,
      orderNumber: currentOrder.orderNumber,
      tableId: effectiveTableId,
      tableNumber: effectiveTableNumber,
      orderType: (orderType as any) || 'DINE_IN',
      status: 'PENDING',
      priority: params.priority || 'Medium',
      items: kotItems,
      notes: params.notes,
      station: 'Main Kitchen',
      customerName: currentOrder.customerName,
      customerPhone: currentOrder.customerPhone,
      createdAt: new Date().toISOString(),
    };

    state.kots.unshift(newKOT);

    // Synchronize or create the single BILL for this running order
    const fin = calculateFinancials(currentOrder.items);
    let billIndex = state.bills.findIndex(
      (b) => b.orderId === currentOrder.id && (b.status === 'BILL_REQUESTED' || b.id === currentOrder.billId)
    );

    let currentBill: CafeBill;
    if (billIndex >= 0) {
      currentBill = {
        ...state.bills[billIndex],
        branchId: state.bills[billIndex].branchId || params.branchId || (currentOrder as any).branchId || 1,
        orderType,
        tableId: effectiveTableId,
        tableNumber: effectiveTableNumber,
        customerName: currentOrder.customerName,
        customerPhone: currentOrder.customerPhone,
        items: currentOrder.items.map((item) => ({ ...item })),
        subtotal: fin.subtotal,
        gstRate: fin.gstRate,
        gstAmount: fin.gstAmount,
        serviceChargeRate: fin.serviceChargeRate,
        serviceChargeAmount: fin.serviceChargeAmount,
        roundOff: fin.roundOffAmount,
        grandTotal: fin.grandTotal,
      };
      state.bills[billIndex] = currentBill;
    } else {
      const invPrefix = state.settings.invoicePrefix || 'INV';
      const invNumber = Number(state.settings.nextInvoice || 1001);
      state.settings.nextInvoice = invNumber + 1;
      const billId = `${invPrefix}-${invNumber}`;

      currentBill = {
        id: billId,
        branchId: params.branchId || (currentOrder as any).branchId || 1,
        billNumber: billId,
        orderId: currentOrder.id,
        orderNumber: currentOrder.orderNumber,
        tableId: effectiveTableId,
        tableNumber: effectiveTableNumber,
        orderType,
        customerName: currentOrder.customerName,
        customerPhone: currentOrder.customerPhone,
        items: currentOrder.items.map((item) => ({ ...item })),
        subtotal: fin.subtotal,
        gstRate: fin.gstRate,
        gstAmount: fin.gstAmount,
        serviceChargeRate: fin.serviceChargeRate,
        serviceChargeAmount: fin.serviceChargeAmount,
        discountAmount: 0,
        roundOff: fin.roundOffAmount,
        grandTotal: fin.grandTotal,
        status: 'BILL_REQUESTED',
        createdAt: new Date().toISOString(),
      };
      state.bills.unshift(currentBill);
    }

    currentOrder.billId = currentBill.id;

    // Update table to OCCUPIED if Dine-In
    if (orderType === 'DINE_IN' && targetTable) {
      const tIndex = state.tables.findIndex((t) => t.id === targetTable!.id);
      if (tIndex >= 0) {
        state.tables[tIndex] = {
          ...state.tables[tIndex],
          status: 'OCCUPIED',
          currentOrderId: currentOrder.id,
          currentOrderNumber: currentOrder.orderNumber,
          guests: state.tables[tIndex].guests || 2,
          time: state.tables[tIndex].time || 'Just now',
        };
      }
    }

    persistState();
    return {
      order: currentOrder,
      kot: newKOT,
      bill: currentBill,
      orderId: currentOrder.id,
      kotId: newKOT.id,
      billId: currentBill.id,
    };
  },

  // 4. KOTs
  getKOTs: async (status?: string, branchId?: number): Promise<CafeKOT[]> => {
    const cacheKey = `kots_${status || 'ALL'}_branch_${branchId ?? 'ALL'}`;
    return dedupeRequest(cacheKey, async () => {
      try {
        const res = await api.get('/cafe/kots', {
          params: {
            status: status && status !== 'ALL' ? status : undefined,
            branchId: branchId != null ? branchId : undefined,
          },
        });
        const data = unwrapData<CafeKOT[]>(res);
        if (Array.isArray(data)) {
          state.kots = data;
          persistState(false);
          let filtered = data;
          if (branchId != null) {
            filtered = filtered.filter((k) => ((k as any).branchId != null ? Number((k as any).branchId) : 1) === Number(branchId));
          }
          if (status && status !== 'ALL') {
            return filtered.filter((k) => k.status === status);
          }
          return [...filtered];
        }
        return state.kots ? [...state.kots] : [];
      } catch (err: any) {
        console.warn('Backend getKOTs failed, using cached KOTs:', err?.message);
        if (state.kots) {
          let filtered = state.kots;
          if (branchId != null) {
            filtered = filtered.filter((k) => ((k as any).branchId != null ? Number((k as any).branchId) : 1) === Number(branchId));
          }
          if (status && status !== 'ALL') {
            return filtered.filter((k) => k.status === status);
          }
          return [...filtered];
        }
        return [];
      }
    });
  },

  getKOTById: async (id: string): Promise<CafeKOT | undefined> => {
    try {
      const res = await api.get(`/cafe/kots/${id}`);
      const data = unwrapData<CafeKOT>(res);
      if (data) {
        return data;
      }
    } catch {}
    return state.kots.find((k) => k.id === id || k.kotNumber === id);
  },

  updateKOTStatus: async (
    kotId: string,
    status: 'PENDING' | 'PREPARING' | 'READY' | 'SERVED' | 'CANCELLED' | string
  ): Promise<CafeKOT> => {
    try {
      const res = await api.put(`/cafe/kots/${kotId}/status`, { status });
      const updated = unwrapData<CafeKOT>(res);
      if (updated) {
        const idx = state.kots.findIndex((k) => k.id === updated.id);
        if (idx !== -1) state.kots[idx] = updated;
        persistState();
        return updated;
      }
      throw new Error('Incomplete response received from KOT service');
    } catch (err: any) {
      console.error('Backend updateKOTStatus failed:', err);
      throw new Error(err?.response?.data?.message || err?.message || 'Failed to update KOT status on backend');
    }
    await delay(30);
    const upper = status.toUpperCase() as CafeKOT['status'];
    const index = state.kots.findIndex((k) => k.id === kotId || k.kotNumber === kotId);
    if (index === -1) throw new Error(`KOT ${kotId} not found`);

    const kot = state.kots[index];
    kot.status = upper;
    if (upper === 'SERVED') {
      kot.servedAt = new Date().toISOString();
    }
    state.kots[index] = { ...kot };

    const orderIndex = state.orders.findIndex((o) => o.id === kot.orderId);
    if (orderIndex >= 0) {
      const order = state.orders[orderIndex];
      order.items = order.items.map((item) =>
        item.kotId === kot.id ? { ...item, status: upper } : item
      );
      order.updatedAt = new Date().toISOString();
      state.orders[orderIndex] = order;
    }

    persistState();
    return { ...state.kots[index] };
  },

  // 5. BILLING & INVOICES
  requestBill: async (orderIdOrTableId: number | string, branchId?: number): Promise<CafeBill> => {
    try {
      let resolvedOrderId: number | undefined;
      let resolvedTableId: number | undefined;
      let resolvedTableNumber: string | undefined;

      const parsedNum = Number(orderIdOrTableId);
      const isNumeric = !isNaN(parsedNum) && parsedNum > 0;

      if (isNumeric) {
        const matchedOrder = state.orders.find((o) => o.id === parsedNum && (branchId == null || ((o as any).branchId != null ? Number((o as any).branchId) : 1) === Number(branchId)));
        if (matchedOrder) {
          resolvedOrderId = matchedOrder.id;
        } else {
          const matchedTable = state.tables.find((t) => t.id === parsedNum && (branchId == null || ((t as any).branchId != null ? Number((t as any).branchId) : 1) === Number(branchId)));
          if (matchedTable) {
            resolvedTableId = matchedTable.id;
            resolvedTableNumber = matchedTable.tableNumber;
            if (matchedTable.currentOrderId) resolvedOrderId = matchedTable.currentOrderId;
          } else {
            resolvedOrderId = parsedNum;
          }
        }
      } else {
        const strVal = String(orderIdOrTableId).trim();
        const matchedTable = state.tables.find(
          (t) => t.tableNumber.toUpperCase() === strVal.toUpperCase() && (branchId == null || ((t as any).branchId != null ? Number((t as any).branchId) : 1) === Number(branchId))
        );
        if (matchedTable) {
          resolvedTableId = matchedTable.id;
          resolvedTableNumber = matchedTable.tableNumber;
          if (matchedTable.currentOrderId) resolvedOrderId = matchedTable.currentOrderId;
        } else {
          resolvedTableNumber = strVal;
        }
      }

      const res = await api.post('/cafe/bills/request', {
        orderId: resolvedOrderId,
        tableId: resolvedTableId,
        tableNumber: resolvedTableNumber,
        branchId: branchId != null ? branchId : undefined,
      });
      const bill = unwrapData<CafeBill>(res);
      if (bill) {
        if (branchId != null) bill.branchId = branchId;
        const bIdx = state.bills.findIndex((b) => b.id === bill.id);
        if (bIdx >= 0) state.bills[bIdx] = bill;
        else state.bills.unshift(bill);
        persistState();
        return bill;
      }
      throw new Error('Incomplete response received from billing service');
    } catch (err: any) {
      console.error('Backend requestBill failed:', err);
      throw new Error(err?.response?.data?.message || err?.message || 'Failed to request bill from backend');
    }

    await delay(40);

    let order: CafeOrder | undefined = state.orders.find(
      (o) => (o.id === Number(orderIdOrTableId) || o.orderNumber === orderIdOrTableId) &&
             (branchId == null || ((o as any).branchId != null ? Number((o as any).branchId) : 1) === Number(branchId))
    );
    if (!order) order = await cafeService.getOrderByTableId(orderIdOrTableId, branchId);
    if (!order) throw new Error(`Active order not found for ${orderIdOrTableId}`);
    if (order.status === 'COMPLETED' || order.status === 'CANCELLED') {
      throw new Error('This order is already completed or cancelled');
    }
    if (!order.items.length) throw new Error('Cannot request a bill for an empty order');

    const existingPaidBill = state.bills.find((b) => b.orderId === order!.id && b.status === 'PAID');
    if (existingPaidBill) throw new Error(`Bill ${existingPaidBill.billNumber} is already paid`);

    const subtotal = Number(order.items.reduce((sum, item) => sum + Number(item.totalPrice || 0), 0).toFixed(2));
    const discountAmount = Math.min(subtotal, Math.max(0, Number(order.discountAmount ?? 0)));
    const taxable = Math.max(0, subtotal - discountAmount);

    const gstEnabled = state.settings.gstEnabled ?? true;
    const gstRate = gstEnabled ? Number(state.settings.gstRate ?? 5) : 0;
    const gstAmount = Number(((taxable * gstRate) / 100).toFixed(2));

    const scEnabled = state.settings.serviceChargeEnabled ?? (Number(state.settings.serviceChargeRate ?? state.settings.serviceCharge ?? 0) > 0);
    const serviceChargeRate = scEnabled ? Number(state.settings.serviceChargeRate ?? state.settings.serviceCharge ?? 0) : 0;
    const serviceChargeAmount = Number(((taxable * serviceChargeRate) / 100).toFixed(2));

    const preRoundTotal = taxable + gstAmount + serviceChargeAmount;
    const grandTotal = state.settings.roundOff ? Math.round(preRoundTotal) : Number(preRoundTotal.toFixed(2));
    const roundOff = Number((grandTotal - preRoundTotal).toFixed(2));

    let billIndex = state.bills.findIndex((b) => b.orderId === order!.id && b.status === 'BILL_REQUESTED');
    let bill: CafeBill;
    const effBillBranch = branchId || (order as any).branchId || 1;
    if (billIndex >= 0) {
      bill = {
        ...state.bills[billIndex],
        branchId: state.bills[billIndex].branchId || effBillBranch,
        items: order.items.map((item) => ({ ...item })),
        subtotal,
        gstRate,
        gstAmount,
        serviceChargeRate,
        serviceChargeAmount,
        discountAmount: order.discountAmount ?? 0,
        roundOff,
        grandTotal,
        customerName: order.customerName,
        customerPhone: order.customerPhone,
      };
      state.bills[billIndex] = bill;
    } else {
      const invPrefix = state.settings.invoicePrefix || 'INV';
      const invNumber = Number(state.settings.nextInvoice || 1001);
      state.settings.nextInvoice = invNumber + 1;
      const billId = `${invPrefix}-${invNumber}`;
      bill = {
        id: billId,
        branchId: effBillBranch,
        billNumber: billId,
        orderId: order.id,
        orderNumber: order.orderNumber,
        tableId: order.tableId,
        tableNumber: order.tableNumber,
        orderType: order.orderType,
        customerName: order.customerName || (order.tableNumber ? `Table ${order.tableNumber} Guest` : 'Customer'),
        customerPhone: order.customerPhone,
        items: order.items.map((item) => ({ ...item })),
        subtotal,
        gstRate,
        gstAmount,
        serviceChargeRate,
        serviceChargeAmount,
        discountAmount: order.discountAmount ?? 0,
        roundOff,
        grandTotal,
        status: 'BILL_REQUESTED',
        createdAt: new Date().toISOString(),
      };
      state.bills.unshift(bill);
    }

    const orderIndex = state.orders.findIndex((o) => o.id === order!.id);
    if (orderIndex >= 0) {
      state.orders[orderIndex] = {
        ...state.orders[orderIndex],
        status: 'BILL_REQUESTED',
        billId: bill.id,
        subtotal,
        taxAmount: gstAmount,
        serviceChargeAmount,
        roundOffAmount: roundOff,
        totalAmount: grandTotal,
        updatedAt: new Date().toISOString(),
      };
    }

    if (order.tableId) {
      const tableIndex = state.tables.findIndex((t) => t.id === order!.tableId);
      if (tableIndex >= 0) {
        state.tables[tableIndex] = {
          ...state.tables[tableIndex],
          status: 'BILLING',
          currentOrderId: order.id,
          currentOrderNumber: order.orderNumber,
        };
      }
    }

    persistState();
    return { ...bill, items: bill.items.map((item) => ({ ...item })) };
  },

  getBills: async (status?: string, branchId?: number, businessId?: number): Promise<CafeBill[]> => {
    const effBizId = businessId != null ? businessId : getActiveBusinessId();
    const cacheKey = `bills_${status || 'ALL'}_branch_${branchId ?? 'ALL'}_biz_${effBizId}`;
    return dedupeRequest(cacheKey, async () => {
      try {
        const res = await api.get('/cafe/bills', {
          params: {
            status: status && status !== 'ALL' ? status : undefined,
            branchId: branchId != null ? branchId : undefined,
            businessId: effBizId,
          },
        });
        const data = unwrapData<CafeBill[]>(res);
        if (Array.isArray(data)) {
          const otherBizBills = (state.bills || []).filter((b) => {
            const bId = (b as any).businessId != null ? Number((b as any).businessId) : 1;
            return bId !== effBizId;
          });
          state.bills = [...otherBizBills, ...data];
          persistState(false);
          let filtered = data;
          if (branchId != null) {
            filtered = filtered.filter((b) => {
              const bId = (b as any).branchId != null ? Number((b as any).branchId) : 1;
              return bId === Number(branchId);
            });
          }
          if (status && status !== 'ALL') {
            return filtered.filter((b) => b.status === status);
          }
          return [...filtered];
        }
        return state.bills ? state.bills.filter((b) => ((b as any).businessId != null ? Number((b as any).businessId) : 1) === effBizId) : [];
      } catch (err: any) {
        console.warn('Backend getBills failed, using cached bills:', err?.message);
        if (state.bills) {
          let filtered = state.bills.filter((b) => ((b as any).businessId != null ? Number((b as any).businessId) : 1) === effBizId);
          if (branchId != null) {
            filtered = filtered.filter((b) => ((b as any).branchId != null ? Number((b as any).branchId) : 1) === Number(branchId));
          }
          if (status && status !== 'ALL') {
            return filtered.filter((b) => b.status === status);
          }
          return [...filtered];
        }
        return [];
      }
    });
  },

  getBillById: async (id: string): Promise<CafeBill | undefined> => {
    try {
      const res = await api.get(`/cafe/bills/${id}`);
      const data = unwrapData<CafeBill>(res);
      if (data) {
        return data;
      }
    } catch {}
    return state.bills.find((b) => b.id === id || b.billNumber === id);
  },

  getBill: async (id: string): Promise<CafeBill | undefined> => {
    return cafeService.getBillById(id);
  },

  getBillByOrderId: async (orderId: number): Promise<CafeBill | undefined> => {
    try {
      const res = await api.get(`/cafe/bills/order/${orderId}`);
      const data = unwrapData<CafeBill>(res);
      if (data) {
        return data;
      }
    } catch {}
    return state.bills.find((b) => b.orderId === orderId);
  },

  // 6. PAYMENTS
  getPayments: async (status?: string, branchId?: number, businessId?: number): Promise<CafePayment[]> => {
    const effBizId = businessId != null ? businessId : getActiveBusinessId();
    const cacheKey = `payments_${status || 'ALL'}_branch_${branchId ?? 'ALL'}_biz_${effBizId}`;
    return dedupeRequest(cacheKey, async () => {
      try {
        const res = await api.get('/cafe/payments', {
          params: {
            status: status && status !== 'ALL' ? status : undefined,
            branchId: branchId != null ? branchId : undefined,
            businessId: effBizId,
          },
        });
        const data = unwrapData<CafePayment[]>(res);
        if (Array.isArray(data)) {
          const otherBizPayments = (state.payments || []).filter((p) => {
            const pId = (p as any).businessId != null ? Number((p as any).businessId) : 1;
            return pId !== effBizId;
          });
          state.payments = [...otherBizPayments, ...data];
          persistState(false);
          let filtered = data;
          if (branchId != null) {
            filtered = filtered.filter((p) => {
              const bId = (p as any).branchId != null ? Number((p as any).branchId) : 1;
              return bId === Number(branchId);
            });
          }
          if (status && status !== 'ALL') {
            return filtered.filter((p) => p.status === status);
          }
          return [...filtered];
        }
        return state.payments ? state.payments.filter((p) => ((p as any).businessId != null ? Number((p as any).businessId) : 1) === effBizId) : [];
      } catch (err: any) {
        console.warn('Backend getPayments failed, using cached payments:', err?.message);
        if (state.payments) {
          let filtered = state.payments.filter((p) => ((p as any).businessId != null ? Number((p as any).businessId) : 1) === effBizId);
          if (branchId != null) {
            filtered = filtered.filter((p) => ((p as any).branchId != null ? Number((p as any).branchId) : 1) === Number(branchId));
          }
          if (status && status !== 'ALL') {
            return filtered.filter((p) => p.status === status);
          }
          return [...filtered];
        }
        return [];
      }
    });
  },

  applyBillDiscount: async (
    billId: string,
    discountAmount: number,
    discountPercentage?: number,
    discountReason?: string
  ): Promise<CafeBill> => {
    try {
      const res = await api.post(`/cafe/bills/${encodeURIComponent(billId)}/discount`, {
        discountAmount,
        discountPercentage,
        discountReason,
      });
      const data = unwrapData<CafeBill>(res);
      if (data) {
        const idx = state.bills.findIndex((b) => b.id === data.id);
        if (idx >= 0) state.bills[idx] = data;
        persistState();
        return data;
      }
    } catch {}

    const billIndex = state.bills.findIndex((b) => b.id === billId || b.billNumber === billId);
    if (billIndex === -1) throw new Error(`Bill ${billId} not found`);
    const bill = state.bills[billIndex];

    const subtotal = Number(bill.subtotal || 0);
    const discount = Math.min(subtotal, Math.max(0, Number(discountAmount) || 0));
    const taxable = Math.max(0, subtotal - discount);

    const gstRate = Number(bill.gstRate || 0);
    const gstAmount = Number(((taxable * gstRate) / 100).toFixed(2));

    const scRate = Number(bill.serviceChargeRate || 0);
    const serviceChargeAmount = Number(((taxable * scRate) / 100).toFixed(2));

    const preRoundTotal = taxable + gstAmount + serviceChargeAmount;
    const grandTotal = state.settings.roundOff ? Math.round(preRoundTotal) : Number(preRoundTotal.toFixed(2));
    const roundOff = Number((grandTotal - preRoundTotal).toFixed(2));

    const updatedBill: CafeBill = {
      ...bill,
      discountAmount: discount,
      discountPercentage,
      discountReason,
      gstAmount,
      serviceChargeAmount,
      roundOff,
      grandTotal,
    };

    state.bills[billIndex] = updatedBill;

    // Also sync to order
    const orderIndex = state.orders.findIndex((o) => o.id === bill.orderId);
    if (orderIndex >= 0) {
      state.orders[orderIndex] = {
        ...state.orders[orderIndex],
        discountAmount: discount,
        taxAmount: gstAmount,
        serviceChargeAmount,
        roundOffAmount: roundOff,
        totalAmount: grandTotal,
      };
    }

    persistState();
    return updatedBill;
  },

  /**
   * Process Successful Payment:
   * 1. Creates Payment record with status SUCCESS.
   * 2. Marks Bill = PAID.
   * 3. Marks Order = COMPLETED.
   * 4. Marks Table = CLEANING.
   */
  processPayment: async (params: {
    billId: string;
    branchId?: number;
    amount: number;
    tenderedAmount?: number;
    paymentMethod: 'CASH' | 'UPI' | 'CARD';
    transactionRef?: string;
    customerName?: string;
    notes?: string;
    discountAmount?: number;
    discountPercentage?: number;
    discountReason?: string;
    autoFreeTable?: boolean;
  }): Promise<{ payment: CafePayment; bill: CafeBill; order: CafeOrder; table?: CafeTable; status: string; paymentId: string; billId: string }> => {
    const normalizedMethod = (() => {
      const m = (params.paymentMethod || 'CASH').toUpperCase();
      if (m.includes('UPI') || m.includes('QR')) return 'UPI';
      if (m.includes('CARD') || m.includes('POS')) return 'CARD';
      return 'CASH';
    })();

    const payload = {
      ...params,
      branchId: params.branchId != null ? params.branchId : undefined,
      autoFreeTable: params.autoFreeTable ?? true,
      paymentMethod: normalizedMethod,
      idempotencyKey: `PAY-IDEM-${params.billId}-${Date.now()}`,
    };

    try {
      const res = await api.post('/cafe/payments/process', payload);
      const pResp = unwrapData<any>(res);
      if (pResp && pResp.payment && pResp.bill) {
        state.payments.unshift(pResp.payment);
        const bIdx = state.bills.findIndex((b) => b.id === pResp.bill.id);
        if (bIdx >= 0) state.bills[bIdx] = pResp.bill;
        const oIdx = state.orders.findIndex((o) => o.id === pResp.order.id);
        if (oIdx >= 0) state.orders[oIdx] = pResp.order;
        if (pResp.table) {
          const tIdx = state.tables.findIndex((t) => t.id === pResp.table.id);
          if (tIdx >= 0) state.tables[tIdx] = pResp.table;
        }
        inFlightRequests.clear();
        persistState();
        return pResp;
      }
      throw new Error('Incomplete settlement response received from backend payment service');
    } catch (err: any) {
      console.error('Backend processPayment failed:', err);
      throw new Error(err?.response?.data?.message || err?.message || 'Payment settlement failed on backend');
    }

    await delay(60);

    const billIndex = state.bills.findIndex((b) => b.id === params.billId || b.billNumber === params.billId);
    if (billIndex === -1) throw new Error(`Bill ${params.billId} not found`);
    const bill = state.bills[billIndex];
    if (bill.status !== 'BILL_REQUESTED') throw new Error(`Bill ${bill.billNumber} is not payable (status: ${bill.status})`);

    // Apply discount if supplied in params
    if (params.discountAmount !== undefined && params.discountAmount >= 0) {
      const subtotal = Number(bill.subtotal || 0);
      const discount = Math.min(subtotal, Math.max(0, Number(params.discountAmount)));
      const taxable = Math.max(0, subtotal - discount);

      const gstRate = Number(bill.gstRate || 0);
      const gstAmount = Number(((taxable * gstRate) / 100).toFixed(2));

      const scRate = Number(bill.serviceChargeRate || 0);
      const serviceChargeAmount = Number(((taxable * scRate) / 100).toFixed(2));

      const preRound = taxable + gstAmount + serviceChargeAmount;
      const gTotal = state.settings.roundOff ? Math.round(preRound) : Number(preRound.toFixed(2));
      const rOff = Number((gTotal - preRound).toFixed(2));

      bill.discountAmount = discount;
      bill.discountPercentage = params.discountPercentage;
      bill.discountReason = params.discountReason;
      bill.gstAmount = gstAmount;
      bill.serviceChargeAmount = serviceChargeAmount;
      bill.roundOff = rOff;
      bill.grandTotal = gTotal;
    }

    const orderIndex = state.orders.findIndex((o) => o.id === bill.orderId);
    if (orderIndex === -1) throw new Error(`Order ${bill.orderId} not found`);
    const order = state.orders[orderIndex];

    const amount = Number(params.amount);
    if (!Number.isFinite(amount) || Math.abs(amount - bill.grandTotal) > 0.01) {
      throw new Error(`Payment amount must equal the bill total of ₹${bill.grandTotal.toFixed(2)}`);
    }
    if (params.paymentMethod === 'CASH' && Number(params.tenderedAmount ?? amount) < bill.grandTotal) {
      throw new Error(`Cash tendered must be at least ₹${bill.grandTotal.toFixed(2)}`);
    }

    const methodsList = Array.isArray(state.settings.paymentMethods) ? state.settings.paymentMethods : [];
    const enabled: Record<string, boolean> = {
      CASH: state.settings.cashEnabled ?? (methodsList.length > 0 ? methodsList.includes('Cash') : true),
      UPI: state.settings.upiEnabled ?? (methodsList.length > 0 ? methodsList.includes('UPI') || methodsList.includes('UPI / QR') : true),
      CARD: state.settings.cardEnabled ?? (methodsList.length > 0 ? methodsList.includes('Card') || methodsList.includes('Card / POS') : true),
    };
    if (enabled[params.paymentMethod] === false) throw new Error(`${params.paymentMethod} payments are disabled in Cafe Settings`);

    const existingPayment = state.payments.find((p) => p.billId === bill.id && p.status === 'SUCCESS');
    if (existingPayment) throw new Error(`Bill ${bill.billNumber} is already paid by ${existingPayment.paymentId}`);

    const payId = `PAY-${Date.now().toString().slice(-8)}`;
    const txRef = params.transactionRef?.trim() || `${params.paymentMethod}-${Date.now().toString().slice(-8)}`;
    const now = new Date().toISOString();

    const tendered = params.paymentMethod === 'CASH' && params.tenderedAmount !== undefined ? Number(params.tenderedAmount) : undefined;
    const change = tendered !== undefined ? Math.max(0, tendered - amount) : undefined;

    const effPayBranch = params.branchId || bill.branchId || order.branchId || 1;
    const newPayment: CafePayment = {
      id: payId, paymentId: payId, branchId: effPayBranch, billId: bill.id, billNumber: bill.billNumber,
      orderId: order.id, orderNumber: order.orderNumber, tableId: order.tableId, tableNumber: order.tableNumber,
      customerName: params.customerName || bill.customerName || order.customerName, amount,
      paymentMethod: params.paymentMethod as CafePayment['paymentMethod'], transactionRef: txRef, status: 'SUCCESS',
      createdAt: now, completedAt: now, notes: params.notes,
      tenderedAmount: tendered, changeAmount: change,
    };
    state.payments.unshift(newPayment);

    const paidBill: CafeBill = { ...bill, branchId: effPayBranch, status: 'PAID', paidAt: now, paymentId: payId, paymentMethod: params.paymentMethod };
    state.bills[billIndex] = paidBill;

    const completedOrder: CafeOrder = { ...order, status: 'COMPLETED', updatedAt: now, billId: bill.id };
    state.orders[orderIndex] = completedOrder;

    let updatedTable: CafeTable | undefined;
    if (order.tableId) {
      const tableIndex = state.tables.findIndex((t) => t.id === order.tableId);
      if (tableIndex >= 0) {
        updatedTable = {
          ...state.tables[tableIndex],
          status: 'AVAILABLE',
          currentOrderId: null,
          currentOrderNumber: null,
          note: null,
          guests: null,
          time: null,
        };
        state.tables[tableIndex] = updatedTable;
      }
    }

    persistState();
    return {
      payment: { ...newPayment },
      bill: { ...paidBill, items: paidBill.items.map((item) => ({ ...item })) },
      order: { ...completedOrder, items: completedOrder.items.map((item) => ({ ...item })) },
      table: updatedTable,
      status: newPayment.status,
      paymentId: newPayment.id,
      billId: bill.id,
    };
  },

  // 7. SETTINGS
  getSettings: async (forceRefresh = false): Promise<CafeSettingsConfig> => {
    if (forceRefresh) {
      inFlightRequests.delete('settings');
    }
    return dedupeRequest('settings', async () => {
      try {
        const res = await api.get('/cafe/settings', {
          params: forceRefresh ? { _t: Date.now() } : undefined,
        });
        const data = unwrapData<CafeSettingsConfig>(res);
        if (data) {
          // Normalize currency if corrupted
          let currency = data.currency || state.settings?.currency || 'INR (₹)';
          if (currency.includes('?') || currency.includes('â') || currency.includes('INR') || currency.includes('₹')) {
            currency = 'INR (₹)';
          }

          const isLegacyDeprecated = (n: string, isCustom?: boolean) => {
            if (isCustom) return false;
            const l = (n || '').toLowerCase();
            return l.includes('wallet') || l.includes('due');
          };
          const getDefaultSlot = (nameOrId: string, isCustom?: boolean): 'cash' | 'upi' | 'card' | null => {
            const l = (nameOrId || '').trim().toLowerCase();
            if (l === 'cash' || l === 'upi' || l === 'card') return l;
            if (isCustom) return null;
            if (l === 'cash in till') return 'cash';
            if (l === 'upi / qr' || l === 'upi / qr code') return 'upi';
            if (l === 'card / pos' || l === 'card (pos machine)') return 'card';
            return null;
          };

          let paymentMethodItems: CafePaymentMethodConfig[] = [];
          let activeNames: string[] = [];
          let beCash = false;
          let beUpi = false;
          let beCard = false;

          if (Array.isArray(data.paymentMethodItems) && data.paymentMethodItems.length > 0) {
            // Backend persisted exact structured paymentMethodItems: use directly as single source of truth
            paymentMethodItems = data.paymentMethodItems
              .filter((m: any) => m && m.name && !isLegacyDeprecated(m.name || m.id, m.isCustom))
              .map((m: any) => ({ ...m, enabled: Boolean(m.enabled) }));
            activeNames = paymentMethodItems.filter((m) => m.enabled).map((m) => m.name);
            beCash = data.cashEnabled ?? paymentMethodItems.some((m) => m.enabled && getDefaultSlot(m.name || m.id, m.isCustom) === 'cash');
            beUpi = data.upiEnabled ?? paymentMethodItems.some((m) => m.enabled && getDefaultSlot(m.name || m.id, m.isCustom) === 'upi');
            beCard = data.cardEnabled ?? paymentMethodItems.some((m) => m.enabled && getDefaultSlot(m.name || m.id, m.isCustom) === 'card');
          } else {
            const rawBackendNames = Array.isArray(data.paymentMethods)
              ? data.paymentMethods
              : Array.isArray(data.onlinePaymentMethods)
              ? data.onlinePaymentMethods
              : null;
            const backendActive = (rawBackendNames || DEFAULT_CAFE_SETTINGS.paymentMethods || []).filter(
              (n) => !isLegacyDeprecated(n)
            );

            beCash = data.cashEnabled ?? (rawBackendNames ? backendActive.some((n) => getDefaultSlot(n) === 'cash') : true);
            beUpi = data.upiEnabled ?? (rawBackendNames ? backendActive.some((n) => getDefaultSlot(n) === 'upi') : true);
            beCard = data.cardEnabled ?? (rawBackendNames ? backendActive.some((n) => getDefaultSlot(n) === 'card') : true);

            const baseItems =
              state.settings?.paymentMethodItems && state.settings.paymentMethodItems.length > 0
                ? state.settings.paymentMethodItems
                : DEFAULT_CAFE_PAYMENT_METHODS;

            paymentMethodItems = baseItems
              .filter((m: any) => !isLegacyDeprecated(m.name || m.id, m.isCustom))
              .map((m: any) => {
                const slot = getDefaultSlot(m.id || m.name, m.isCustom);
                if (slot === 'cash') return { ...m, enabled: Boolean(beCash) };
                if (slot === 'upi') return { ...m, enabled: Boolean(beUpi) };
                if (slot === 'card') return { ...m, enabled: Boolean(beCard) };
                if (rawBackendNames) {
                  return {
                    ...m,
                    enabled: backendActive.some((n) => String(n).trim().toLowerCase() === String(m.name).trim().toLowerCase()),
                  };
                }
                return m;
              });

            // Append any active custom methods added from another client (e.g. Mobile)
            for (const name of backendActive) {
              const trimmed = String(name || '').trim();
              const lower = trimmed.toLowerCase();
              if (!trimmed || isLegacyDeprecated(lower, true)) continue;
              const nameSlot = getDefaultSlot(lower);
              const exists = paymentMethodItems.some((m: any) => {
                const itemSlot = getDefaultSlot(m.id || m.name, m.isCustom);
                if (nameSlot && itemSlot === nameSlot) return true;
                return String(m.name).trim().toLowerCase() === lower;
              });
              if (!exists) {
                paymentMethodItems.push({
                  id: `custom_${lower.replace(/[^a-z0-9]/g, '_')}`,
                  name: trimmed,
                  type: 'OTHER',
                  enabled: true,
                  isCustom: true,
                } as any);
              }
            }
            activeNames = paymentMethodItems.filter((m) => m.enabled).map((m) => m.name);
          }

          const rawBiz = typeof window !== 'undefined' ? localStorage.getItem('ajalkar_business') : null;
          const parsedBiz = rawBiz ? JSON.parse(rawBiz) : null;
          const activeBizId = getActiveBusinessId();
          const isDemoBiz = activeBizId === 1;

          const defaultFallbackSettings: CafeSettingsConfig = isDemoBiz ? DEFAULT_CAFE_SETTINGS : {
            ...DEFAULT_CAFE_SETTINGS,
            restaurantName: parsedBiz?.name || 'My Cafe & Restaurant',
            legalName: parsedBiz?.name || 'My Cafe Enterprises',
            tradeName: parsedBiz?.name || 'My Cafe',
            ownerName: parsedBiz?.ownerName || '',
            phone: '',
            email: '',
            address: 'Primary Location',
            gst: '',
            gstNumber: '',
            gstEnabled: false,
            bankName: '',
            accountHolderName: '',
            accountNumber: '',
            ifscCode: '',
            upiId: '',
            bankPhoneNumber: '',
          };

          const cleanData: Record<string, any> = {};
          for (const [k, v] of Object.entries(data)) {
            if (v !== null && v !== undefined) {
              cleanData[k] = v;
            }
          }

          const resolvedGstRate = Number(cleanData.gstRate ?? state.settings?.gstRate ?? 5);
          const resolvedScRate = Number(cleanData.serviceChargeRate ?? state.settings?.serviceChargeRate ?? 0);
          const resolvedGstin = cleanData.gstNumber ?? state.settings?.gstNumber ?? '';

          state.settings = {
            ...defaultFallbackSettings,
            ...state.settings,
            ...cleanData,
            currency,
            gstRate: resolvedGstRate,
            taxRate: resolvedGstRate,
            serviceChargeRate: resolvedScRate,
            serviceCharge: resolvedScRate,
            gstNumber: resolvedGstin,
            gst: resolvedGstin,
            cashEnabled: Boolean(beCash),
            upiEnabled: Boolean(beUpi),
            cardEnabled: Boolean(beCard),
            walletEnabled: false,
            paymentMethodItems,
            paymentMethods: activeNames,
            onlinePaymentMethods: activeNames,
          };
          persistState(false);
          return { ...state.settings };
        }
        return { ...state.settings };
      } catch (err: any) {
        console.warn('Backend getSettings failed, using cached settings:', err?.message);
        return { ...state.settings };
      }
    });
  },

  saveSettings: async (
    newSettings: Partial<CafeSettingsConfig>,
    backendPatch?: Partial<CafeSettingsConfig>
  ): Promise<CafeSettingsConfig> => {
    // 1. Optimistically update in-memory state immediately and schedule non-blocking persistence
    const prevSettings = state.settings;
    state.settings = { ...state.settings, ...newSettings };
    setTimeout(() => persistState(false), 0);

    // Send only changed fields over network (fallback strips unchanged base64 logo blobs)
    let networkPayload: Partial<CafeSettingsConfig> = backendPatch ? { ...backendPatch } : { ...newSettings };
    if (!backendPatch && networkPayload.logo && networkPayload.logo === prevSettings?.logo) {
      delete networkPayload.logo;
    }

    try {
      const res = await api.put('/cafe/settings', networkPayload, { timeout: 5000 });
      const data = unwrapData<CafeSettingsConfig>(res);
      if (data) {
        const resolvedItems =
          Array.isArray(data.paymentMethodItems) && data.paymentMethodItems.length > 0
            ? data.paymentMethodItems
            : newSettings.paymentMethodItems || state.settings.paymentMethodItems;
        const resolvedActive = Array.isArray(resolvedItems)
          ? resolvedItems.filter((m) => m.enabled).map((m) => m.name)
          : data.paymentMethods || data.onlinePaymentMethods || state.settings.paymentMethods;

        state.settings = {
          ...state.settings,
          ...data,
          ...newSettings,
          paymentMethodItems: resolvedItems,
          paymentMethods: resolvedActive,
          onlinePaymentMethods: resolvedActive,
        };
        setTimeout(() => persistState(false), 0);
      }
      return { ...state.settings };
    } catch (err: any) {
      console.warn('Backend saveSettings failed:', err?.message || err);
      throw err;
    }
  },

  // TENANT WORKSPACE MANAGEMENT
  loadTenantWorkspace: (businessId?: number, fresh = false): CafeSystemState => {
    clearInFlightRequests();
    const effBizId = businessId != null && businessId > 0 ? businessId : getActiveBusinessId();
    if (fresh) {
      state = getInitialState(effBizId);
    } else {
      const tenantKey = getTenantStorageKey(effBizId);
      try {
        const raw = localStorage.getItem(tenantKey);
        if (raw) {
          const parsed = JSON.parse(raw);
          if (parsed && Array.isArray(parsed.tables)) {
            state = parsed;
          } else {
            state = getInitialState(effBizId);
          }
        } else {
          state = getInitialState(effBizId);
        }
      } catch {
        state = getInitialState(effBizId);
      }
    }
    persistState(true);
    return state;
  },

  // RESET UTILITY
  resetAllData: async (): Promise<void> => {
    try {
      await api.post('/cafe/settings/reset');
    } catch {}
    const tenantKey = getTenantStorageKey();
    try {
      localStorage.removeItem(tenantKey);
    } catch {}
    state = getInitialState();
    persistState();
  },

  initializeNewUserWorkspace: (payload: {
    businessName: string;
    ownerName: string;
    mobile: string;
    email: string;
    address: string;
    city: string;
    state: string;
    gstin?: string;
    businessType?: string;
    businessId?: number;
    branchId?: number;
  }) => {
    const bizId = payload.businessId != null && payload.businessId > 0 ? payload.businessId : getActiveBusinessId();
    const branchId = payload.branchId != null && payload.branchId > 0 ? payload.branchId : 1;
    const tenantKey = getTenantStorageKey(bizId);

    try {
      localStorage.removeItem(tenantKey);
      localStorage.removeItem(`ajalkar_cafe_settings_biz_${bizId}`);
      localStorage.removeItem(`ajalkar_cafe_branches_biz_${bizId}`);
      localStorage.removeItem('ajalkar_cafe_deleted_branch_ids');
    } catch {}

    const freshSettings: CafeSettingsConfig = {
      ...DEFAULT_CAFE_SETTINGS,
      restaurantName: payload.businessName || 'My Cafe & Restaurant',
      legalName: `${payload.businessName || 'Business'} Enterprises`,
      tradeName: payload.businessName || 'My Cafe',
      ownerName: payload.ownerName || 'Admin / Owner',
      phone: payload.mobile || '',
      email: payload.email || '',
      address: payload.address || 'Primary Location',
      state: payload.state || 'Maharashtra',
      gst: payload.gstin || '',
      gstNumber: payload.gstin || '',
      gstEnabled: Boolean(payload.gstin),
    };

    // Clean tables for this new tenant
    const freshTables: CafeTable[] = Array.from({ length: 12 }, (_, i) => ({
      id: (bizId * 100) + (i + 1),
      businessId: bizId,
      branchId: branchId,
      tableNumber: `T${i + 1}`,
      seatingCapacity: i === 9 ? 8 : i % 2 === 0 ? 2 : 4,
      status: 'AVAILABLE',
      isOccupied: false,
      currentOrderId: undefined,
      guestCount: 0,
      section: 'Main Hall',
    }));

    const freshState: CafeSystemState = {
      tables: freshTables,
      menuItems: [], // STRICT: 0 menu items for newly registered user!
      orders: [],    // STRICT: 0 orders
      kots: [],      // STRICT: 0 KOTs
      bills: [],     // STRICT: 0 bills
      payments: [],  // STRICT: 0 payments
      settings: freshSettings,
      nextKotSeq: 101,
      nextOrderSeq: 101,
    };

    state = freshState;
    try {
      localStorage.setItem(tenantKey, JSON.stringify(freshState));
      localStorage.setItem(`ajalkar_cafe_settings_biz_${bizId}`, JSON.stringify(freshSettings));
      localStorage.setItem('ajalkar_cafe_settings', JSON.stringify(freshSettings));
      localStorage.setItem('ajalkar_owner_profile', JSON.stringify({
        brandName: payload.businessName,
        ownerName: payload.ownerName,
      }));
    } catch {}

    const initialBranches: CafeBranch[] = [
      {
        id: branchId,
        businessId: bizId,
        branchName: payload.businessType === 'MULTIPLE' ? `${payload.businessName} - Main Branch (HQ)` : payload.businessName,
        branchCode: 'HQ-01',
        address: payload.address || 'Primary Location',
        city: payload.city || 'Pune',
        state: payload.state || 'Maharashtra',
        phone: payload.mobile || '',
        managerName: payload.ownerName || 'Admin / Owner',
        status: 'ACTIVE',
        adminUsername: payload.email?.includes('@') ? payload.email.split('@')[0] : 'admin',
      },
    ];

    try {
      localStorage.setItem(`ajalkar_cafe_branches_biz_${bizId}`, JSON.stringify(initialBranches));
      localStorage.setItem('ajalkar_cafe_branches', JSON.stringify(initialBranches));
      localStorage.setItem('ajalkar_selected_branch_id', String(branchId));
    } catch {}

    clearInFlightRequests();
    persistState(true);
  },

  // 8. REPORTS & ANALYTICS
  getAnalytics: async (dateFilter = 'Today', startDate?: string, endDate?: string) => {
    try {
      const res = await api.get('/cafe/reports/analytics', { params: { dateFilter, startDate, endDate } });
      const data = unwrapData<any>(res);
      if (data) {
        return data;
      }
    } catch {}
    return null;
  },

  getReportsSummary: async (date?: string) => {
    try {
      const res = await api.get('/cafe/reports/summary', { params: { date } });
      const data = unwrapData<any>(res);
      if (data) {
        return data;
      }
    } catch {}
    return null;
  },

  getDashboardMetrics: async (businessId = getActiveBusinessId()) => {
    try {
      const res = await api.get('/cafe/dashboard', { params: { businessId } });
      const data = unwrapData<any>(res);
      if (data) {
        return data;
      }
    } catch (err: any) {
      console.warn('Backend getDashboardMetrics failed:', err);
    }
    return null;
  },

  // 9. RECEIPT PREVIEW (POWERED BY BACKEND API WITH LOCAL FALLBACK)
  getReceiptPreview: async (params?: { paperWidth?: string; orderType?: string; businessId?: number }): Promise<CafeReceiptPreview> => {
    const paperWidth = params?.paperWidth || '80mm';
    const orderType = params?.orderType || 'DINE_IN';
    try {
      const res = await api.get('/cafe/settings/receipt-preview', {
        params: {
          paperWidth,
          orderType,
          businessId: params?.businessId,
        },
      });
      const data = unwrapData<CafeReceiptPreview>(res);
      if (data) {
        return data;
      }
    } catch (err) {
      console.warn('Backend receipt preview fetch failed, using synchronized local preview:', err);
    }
    return buildLocalReceiptPreview(state.settings, paperWidth, orderType);
  },

  previewDraftReceipt: async (
    draftSettings: Partial<CafeSettingsConfig>,
    params?: { paperWidth?: string; orderType?: string; businessId?: number }
  ): Promise<CafeReceiptPreview> => {
    const paperWidth = params?.paperWidth || '80mm';
    const orderType = params?.orderType || 'DINE_IN';
    try {
      const res = await api.post('/cafe/settings/receipt-preview', draftSettings, {
        params: {
          paperWidth,
          orderType,
          businessId: params?.businessId,
        },
      });
      const data = unwrapData<CafeReceiptPreview>(res);
      if (data) {
        return data;
      }
    } catch (err) {
      console.warn('Backend draft receipt preview failed, using local simulation:', err);
    }
    const merged = { ...state.settings, ...draftSettings };
    return buildLocalReceiptPreview(merged, paperWidth, orderType);
  },

  getBillReceipt: async (billId: string, paperWidth = '80mm'): Promise<CafeReceiptPreview> => {
    try {
      const res = await api.get(`/cafe/bills/${billId}/receipt`, {
        params: { paperWidth },
      });
      const data = unwrapData<CafeReceiptPreview>(res);
      if (data) {
        return data;
      }
    } catch {
      // Quietly fall back to synchronized local receipt
    }
    const bill = state.bills.find((b) => b.id === billId || b.billNumber === billId);
    return buildLocalReceiptPreview(state.settings, paperWidth, bill?.orderType || 'DINE_IN');
  },

  getOrderReceipt: async (orderId: number | string, paperWidth = '80mm'): Promise<CafeReceiptPreview> => {
    try {
      const res = await api.get(`/cafe/bills/order/${orderId}/receipt`, {
        params: { paperWidth },
      });
      const data = unwrapData<CafeReceiptPreview>(res);
      if (data) {
        return data;
      }
    } catch {
      // Quietly fall back to synchronized local receipt
    }
    const order = state.orders.find((o) => o.id === Number(orderId) || o.orderNumber === String(orderId));
    return buildLocalReceiptPreview(state.settings, paperWidth, order?.orderType || 'DINE_IN');
  },

  // 14. GST TAX MASTER & HSN/SAC MASTER
  getTaxRates: async (businessId = getActiveBusinessId()): Promise<CafeGstRate[]> => {
    try {
      const res = await api.get('/cafe/gst/tax-rates', { params: { businessId } });
      const data = unwrapData<CafeGstRate[]>(res);
      if (Array.isArray(data)) return data;
      return [];
    } catch (err: any) {
      console.error('getTaxRates failed:', err);
      return [
        { id: 1, rateName: 'GST 0% (Exempt)', ratePercentage: 0, cgstPercentage: 0, sgstPercentage: 0, igstPercentage: 0, isActive: true },
        { id: 2, rateName: 'GST 5% (Restaurant Regular)', ratePercentage: 5, cgstPercentage: 2.5, sgstPercentage: 2.5, igstPercentage: 5, isDefault: true, isActive: true },
        { id: 3, rateName: 'GST 12% (Packaged Food/Beverages)', ratePercentage: 12, cgstPercentage: 6, sgstPercentage: 6, igstPercentage: 12, isActive: true },
        { id: 4, rateName: 'GST 18% (Outdoor Catering/Services)', ratePercentage: 18, cgstPercentage: 9, sgstPercentage: 9, igstPercentage: 18, isActive: true },
        { id: 5, rateName: 'GST 28% (Aerated Drinks/Luxury)', ratePercentage: 28, cgstPercentage: 14, sgstPercentage: 14, igstPercentage: 28, isActive: true },
      ];
    }
  },

  saveTaxRate: async (rate: Partial<CafeGstRate>): Promise<CafeGstRate> => {
    const res = await api.post('/cafe/gst/tax-rates', rate);
    const data = unwrapData<CafeGstRate>(res);
    return data || (rate as CafeGstRate);
  },

  deleteTaxRate: async (id: number): Promise<void> => {
    await api.delete(`/cafe/gst/tax-rates/${id}`);
  },

  getHsnCodes: async (businessId = getActiveBusinessId()): Promise<CafeHsnCode[]> => {
    try {
      const res = await api.get('/cafe/gst/hsn-codes', { params: { businessId } });
      const data = unwrapData<CafeHsnCode[]>(res);
      if (Array.isArray(data)) return data;
      return [];
    } catch (err: any) {
      console.error('getHsnCodes failed:', err);
      return [
        { id: 1, code: '996331', description: 'Restaurant service with air conditioning', categoryType: 'SERVICES', taxRate: 5, isActive: true },
        { id: 2, code: '996332', description: 'Takeaway food & takeaway counter service', categoryType: 'SERVICES', taxRate: 5, isActive: true },
        { id: 3, code: '996337', description: 'Outdoor catering service', categoryType: 'SERVICES', taxRate: 18, isActive: true },
        { id: 4, code: '210690', description: 'Food preparations not elsewhere specified', categoryType: 'GOODS', taxRate: 12, isActive: true },
        { id: 5, code: '220210', description: 'Aerated waters containing added sugar', categoryType: 'GOODS', taxRate: 28, isActive: true },
      ];
    }
  },

  saveHsnCode: async (code: Partial<CafeHsnCode> & { hsnCode?: string }): Promise<CafeHsnCode> => {
    const payload = {
      ...code,
      code: code.code || code.hsnCode,
      categoryType: code.categoryType || 'SERVICES',
      description: code.description || 'Food and beverage service',
      taxRate: code.taxRate !== undefined ? code.taxRate : 5.0,
      isActive: code.isActive !== undefined ? code.isActive : true,
      businessId: code.businessId || getActiveBusinessId(),
    };
    const res = await api.post('/cafe/gst/hsn-codes', payload);
    const data = unwrapData<CafeHsnCode>(res);
    return data || (payload as CafeHsnCode);
  },

  deleteHsnCode: async (id: number): Promise<void> => {
    await api.delete(`/cafe/gst/hsn-codes/${id}`);
  },

  // 15. GST REPORTS
  getSalesGstReport: async (params?: { businessId?: number; dateFilter?: string; startDate?: string; endDate?: string }): Promise<SalesGstReport> => {
    const res = await api.get('/cafe/reports/gst/sales', { params });
    return unwrapData<SalesGstReport>(res);
  },

  getPurchaseGstReport: async (params?: { businessId?: number; dateFilter?: string; startDate?: string; endDate?: string }): Promise<PurchaseGstReport> => {
    const res = await api.get('/cafe/reports/gst/purchases', { params });
    return unwrapData<PurchaseGstReport>(res);
  },

  getHsnSummaryReport: async (params?: { businessId?: number; dateFilter?: string; startDate?: string; endDate?: string }): Promise<HsnSummaryReport> => {
    const res = await api.get('/cafe/reports/gst/hsn-summary', { params });
    return unwrapData<HsnSummaryReport>(res);
  },

  getGstr1PreparationReport: async (params?: { businessId?: number; dateFilter?: string; startDate?: string; endDate?: string }): Promise<Gstr1PreparationReport> => {
    const res = await api.get('/cafe/reports/gst/gstr1', { params });
    return unwrapData<Gstr1PreparationReport>(res);
  },

  getGstr2bReconciliation: async (params?: { businessId?: number; dateFilter?: string; startDate?: string; endDate?: string }): Promise<Gstr2bReconciliationReport> => {
    const res = await api.get('/cafe/reports/gst/gstr2b-reconciliation', { params });
    return unwrapData<Gstr2bReconciliationReport>(res);
  },

  getGstr3bSummary: async (params?: { businessId?: number; dateFilter?: string; startDate?: string; endDate?: string }): Promise<Gstr3bSummaryReport> => {
    const res = await api.get('/cafe/reports/gst/gstr3b', { params });
    return unwrapData<Gstr3bSummaryReport>(res);
  },
};

export function buildLocalReceiptPreview(
  settings: Partial<CafeSettingsConfig>,
  paperWidth = '80mm',
  orderType = 'DINE_IN'
): CafeReceiptPreview {
  const isDineIn = orderType === 'DINE_IN';
  const sampleItems: CafeReceiptItem[] = isDineIn
    ? [
        { itemName: 'Artisan Cappuccino', quantity: 2, unitPrice: 160, totalPrice: 320, hsnCode: '996331', taxRate: 5, taxableAmount: 320, cgstAmount: 8, sgstAmount: 8, notes: 'Oat Milk' },
        { itemName: 'Paneer Tikka Sandwich', quantity: 1, unitPrice: 190, totalPrice: 190, hsnCode: '996331', taxRate: 5, taxableAmount: 190, cgstAmount: 4.75, sgstAmount: 4.75 },
        { itemName: 'Blueberry Cheesecake', quantity: 1, unitPrice: 220, totalPrice: 220, hsnCode: '996331', taxRate: 5, taxableAmount: 220, cgstAmount: 5.5, sgstAmount: 5.5 },
      ]
    : [
        { itemName: 'Hazelnut Cold Coffee', quantity: 1, unitPrice: 180, totalPrice: 180, hsnCode: '996332', taxRate: 5, taxableAmount: 180, cgstAmount: 4.5, sgstAmount: 4.5 },
        { itemName: 'Peri Peri French Fries', quantity: 1, unitPrice: 130, totalPrice: 130, hsnCode: '996332', taxRate: 5, taxableAmount: 130, cgstAmount: 3.25, sgstAmount: 3.25 },
      ];

  const subtotal = sampleItems.reduce((acc, i) => acc + i.totalPrice, 0);
  const isGstEnabled = settings.gstEnabled !== false;
  const isComposition = settings.registrationType === 'COMPOSITION';
  const isSplitGst = settings.splitGst ?? true;
  const rawGstRate = isGstEnabled && !isComposition ? (settings.gstRate !== undefined ? Number(settings.gstRate) : 5) : 0;
  const cgstRate = isSplitGst ? rawGstRate / 2 : 0;
  const sgstRate = isSplitGst ? rawGstRate / 2 : 0;
  const igstRate = !isSplitGst ? rawGstRate : 0;

  const tax = isGstEnabled && !isComposition ? Math.round(((subtotal * rawGstRate) / 100) * 100) / 100 : 0;
  const cgstAmount = isSplitGst ? Math.round(((subtotal * cgstRate) / 100) * 100) / 100 : 0;
  const sgstAmount = isSplitGst ? Math.round(((subtotal * sgstRate) / 100) * 100) / 100 : 0;
  const igstAmount = !isSplitGst ? tax : 0;

  const serviceChargeRate = settings.serviceChargeEnabled
    ? Number(settings.serviceChargeRate ?? settings.serviceCharge ?? 5)
    : 0;
  const serviceChargeAmount = settings.serviceChargeEnabled
    ? Math.round(((subtotal * serviceChargeRate) / 100) * 100) / 100
    : 0;
  const rawTotal = subtotal + tax + serviceChargeAmount;
  const grandTotal = settings.roundOff !== false ? Math.round(rawTotal) : Math.round(rawTotal * 100) / 100;
  const roundOff = settings.roundOff !== false ? Math.round((grandTotal - rawTotal) * 100) / 100 : 0;

  const invoiceType = !isGstEnabled
    ? 'RETAIL_BILL'
    : isComposition
    ? 'BILL_OF_SUPPLY'
    : 'TAX_INVOICE';

  return {
    restaurantName: settings.restaurantName || 'AJALKAR Cafe & Bistro',
    legalName: settings.legalName || settings.restaurantName || 'AJALKAR Hospitality Private Limited',
    tradeName: settings.tradeName || settings.restaurantName || 'AJALKAR Cafe & Bistro',
    stateCode: settings.stateCode || '27',
    placeOfSupply: settings.state ? `${settings.stateCode || '27'} - ${settings.state}` : '27 - Maharashtra',
    registrationType: settings.registrationType || 'REGULAR',
    invoiceType,
    customerGstin: undefined,
    gstDeclaration: settings.gstDeclaration || 'Certified that the particulars given above are true and correct.',
    headerTagline: settings.receiptHeader || 'Specialty Coffee & Artisan Bakery',
    address: settings.address || 'Main High Street, Pune, MH 411001',
    phone: settings.phone || '+91 98765 43210',
    email: settings.email || 'cafe@ajalkar.com',
    website: settings.website || 'www.ajalkar.com',
    gstNumber: settings.gstNumber || settings.gst || '27ABCDE1234F1Z5',
    fssaiNumber: '11522026000492',
    wifiName: 'Ajalkar_Guest_5G',
    wifiPassword: 'coffeeandcode',
    paperWidth,
    orderType,
    receiptNumber: `${settings.invoicePrefix || 'INV'}-${new Date().toISOString().slice(0, 10).replace(/-/g, '')}-8821`,
    orderNumber: `ORD-${orderType === 'DINE_IN' ? '104' : '105'}`,
    tableNumber: isDineIn ? 'T4' : undefined,
    cashier: 'Pooja S.',
    customerName: isDineIn ? 'Amit Sharma' : 'Rahul V.',
    customerPhone: '+91 98200 11223',
    dateTime: new Date().toLocaleString('en-IN', { dateStyle: 'medium', timeStyle: 'short' }),
    items: sampleItems,
    subtotal,
    taxableAmount: subtotal,
    discountPercentage: 0,
    discountAmount: 0,
    serviceChargeRate,
    serviceChargeAmount,
    cgstRate,
    cgstAmount,
    sgstRate,
    sgstAmount,
    igstRate,
    igstAmount,
    totalTax: tax,
    roundOff,
    grandTotal,
    paymentMethod: 'UPI',
    paymentStatus: 'PAID',
    showLogo: true,
    showGstin: settings.showGstin ?? true,
    showAddress: settings.showAddressContact ?? true,
    showPhone: settings.showAddressContact ?? true,
    showEmail: settings.showAddressContact ?? true,
    showTaxBreakup: settings.showTaxBreakdown ?? true,
    showWifiDetails: true,
    showUpiQr: true,
    upiId: 'cafe.ajalkar@icici',
    footerMessage: settings.receiptFooter || 'Thank you for dining with us! Please visit again.',
    termsAndConditions: isComposition
      ? 'Composition taxable person, not eligible to collect tax on supplies.'
      : 'Goods once sold cannot be taken back. Subject to local jurisdiction.',
    poweredByText: 'Powered by AJALKAR Cloud POS',
  };
}
