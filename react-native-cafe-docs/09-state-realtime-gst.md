# 🔄 Part 9 — State Management, Real-time & GST Compliance

---

## 🏪 State Management (Redux Toolkit)

### Store Setup

```typescript
// src/store/index.ts
import { configureStore } from '@reduxjs/toolkit';
import authReducer from './authSlice';
import menuReducer from './menuSlice';
import orderReducer from './orderSlice';
import settingsReducer from './settingsSlice';
import tableReducer from './tableSlice';

export const store = configureStore({
  reducer: {
    auth: authReducer,
    menu: menuReducer,
    orders: orderReducer,
    settings: settingsReducer,
    tables: tableReducer,
  },
  middleware: (getDefaultMiddleware) =>
    getDefaultMiddleware({ serializableCheck: false }),
});

export type RootState = ReturnType<typeof store.getState>;
export type AppDispatch = typeof store.dispatch;
```

---

### Auth Slice

```typescript
// src/store/authSlice.ts
import { createSlice, createAsyncThunk } from '@reduxjs/toolkit';
import * as Keychain from 'react-native-keychain';
import { authApi } from '../api/authApi';

export const loginThunk = createAsyncThunk(
  'auth/login',
  async (credentials: { username: string; password: string }, { rejectWithValue }) => {
    try {
      const response = await authApi.login(credentials);
      // Securely store JWT
      await Keychain.setGenericPassword('token', response.token, { service: 'cafe_jwt' });
      return response;
    } catch (err: any) {
      return rejectWithValue(err.message);
    }
  }
);

export const logoutThunk = createAsyncThunk('auth/logout', async () => {
  await Keychain.resetGenericPassword({ service: 'cafe_jwt' });
});

const authSlice = createSlice({
  name: 'auth',
  initialState: {
    user: null as any,
    token: null as string | null,
    loading: false,
    error: null as string | null,
  },
  reducers: {},
  extraReducers: (builder) => {
    builder
      .addCase(loginThunk.pending, (state) => { state.loading = true; state.error = null; })
      .addCase(loginThunk.fulfilled, (state, action) => {
        state.loading = false;
        state.user = action.payload.user;
        state.token = action.payload.token;
      })
      .addCase(loginThunk.rejected, (state, action) => {
        state.loading = false;
        state.error = action.payload as string;
      })
      .addCase(logoutThunk.fulfilled, (state) => {
        state.user = null;
        state.token = null;
      });
  },
});

export default authSlice.reducer;
```

---

### Settings Slice

```typescript
// src/store/settingsSlice.ts
import { createSlice, createAsyncThunk } from '@reduxjs/toolkit';
import { settingsApi } from '../api/settingsApi';
import { CafeSettingsConfig } from '../types';

export const loadSettingsThunk = createAsyncThunk(
  'settings/load',
  async (businessId: number) => settingsApi.get(businessId)
);

const settingsSlice = createSlice({
  name: 'settings',
  initialState: {
    config: null as CafeSettingsConfig | null,
    loading: false,
  },
  reducers: {
    updateSettings: (state, action) => {
      if (state.config) {
        state.config = { ...state.config, ...action.payload };
      }
    },
  },
  extraReducers: (builder) => {
    builder
      .addCase(loadSettingsThunk.pending, (state) => { state.loading = true; })
      .addCase(loadSettingsThunk.fulfilled, (state, action) => {
        state.loading = false;
        state.config = action.payload;
      });
  },
});

export const { updateSettings } = settingsSlice.actions;
export default settingsSlice.reducer;
```

---

## ⏱️ Real-time Data Updates

### Strategy for React Native

| Web Approach | React Native Replacement |
|---|---|
| `window.addEventListener('cafe_data_updated')` | Redux `dispatch` + custom event emitter |
| `setInterval` 20s polling | Managed via `useFocusEffect` + `setInterval` |
| `document.hidden` check | `AppState.currentState === 'active'` |

### Polling Hook with AppState

```typescript
// src/hooks/usePolling.ts
import { useEffect, useRef, useCallback } from 'react';
import { AppState, AppStateStatus } from 'react-native';

export const usePolling = (
  callback: () => void | Promise<void>,
  intervalMs: number,
  enabled = true
) => {
  const intervalRef = useRef<NodeJS.Timeout | null>(null);
  const appState = useRef<AppStateStatus>(AppState.currentState);

  const startPolling = useCallback(() => {
    if (intervalRef.current) clearInterval(intervalRef.current);
    intervalRef.current = setInterval(() => {
      if (appState.current === 'active') {
        callback();
      }
    }, intervalMs);
  }, [callback, intervalMs]);

  const stopPolling = useCallback(() => {
    if (intervalRef.current) {
      clearInterval(intervalRef.current);
      intervalRef.current = null;
    }
  }, []);

  useEffect(() => {
    if (!enabled) return;

    callback(); // Initial load
    startPolling();

    const subscription = AppState.addEventListener('change', (nextState) => {
      appState.current = nextState;
      if (nextState === 'active') {
        callback(); // Reload on app foreground
      }
    });

    return () => {
      stopPolling();
      subscription.remove();
    };
  }, [enabled, startPolling]);

  return { startPolling, stopPolling };
};

// Usage in KitchenScreen:
// usePolling(loadKOTs, 15000);
```

---

## 🧾 GST / Tax Calculations

The app handles Indian GST (Goods & Services Tax) compliance:

### GST Logic

```typescript
// src/utils/gstCalculations.ts

export interface GSTBreakdown {
  subtotal: number;
  taxableAmount: number;
  cgstRate: number;
  cgstAmount: number;
  sgstRate: number;
  sgstAmount: number;
  igstRate: number;
  igstAmount: number;
  totalGst: number;
  serviceChargeAmount: number;
  discountAmount: number;
  roundOff: number;
  grandTotal: number;
}

export const calculateGST = (params: {
  items: { price: number; quantity: number; taxRate: number; taxInclusive: boolean }[];
  serviceChargeRate: number;   // % e.g. 5
  discountAmount: number;
  isInterState: boolean;       // true → IGST, false → CGST+SGST
  roundOff: boolean;
}): GSTBreakdown => {
  let subtotal = 0;
  let taxableAmount = 0;
  let totalGst = 0;

  params.items.forEach((item) => {
    const lineTotal = item.price * item.quantity;
    if (item.taxInclusive) {
      // Extract tax from inclusive price
      const base = lineTotal / (1 + item.taxRate / 100);
      subtotal += base;
      taxableAmount += base;
      totalGst += lineTotal - base;
    } else {
      subtotal += lineTotal;
      taxableAmount += lineTotal;
      totalGst += lineTotal * (item.taxRate / 100);
    }
  });

  const serviceChargeAmount = taxableAmount * (params.serviceChargeRate / 100);
  taxableAmount += serviceChargeAmount - params.discountAmount;

  const cgstRate = params.isInterState ? 0 : totalGst / taxableAmount * 100 / 2;
  const sgstRate = cgstRate;
  const igstRate = params.isInterState ? totalGst / taxableAmount * 100 : 0;

  const cgstAmount = params.isInterState ? 0 : totalGst / 2;
  const sgstAmount = cgstAmount;
  const igstAmount = params.isInterState ? totalGst : 0;

  const rawTotal = taxableAmount + totalGst;
  const roundOff = params.roundOff ? Math.round(rawTotal) - rawTotal : 0;
  const grandTotal = rawTotal + roundOff;

  return {
    subtotal,
    taxableAmount,
    cgstRate,
    cgstAmount,
    sgstRate,
    sgstAmount,
    igstRate,
    igstAmount,
    totalGst,
    serviceChargeAmount,
    discountAmount: params.discountAmount,
    roundOff,
    grandTotal,
  };
};
```

### HSN Codes Reference (Restaurant)
| HSN Code | Description | GST Rate |
|---|---|---|
| `996331` | Restaurant services (AC) | 5% (no ITC) |
| `996332` | Restaurant services (Non-AC) | 5% |
| `996334` | Catering services | 18% |
| `996335` | Room service | 18% |

---

## 🔐 Security Best Practices for React Native

### JWT Storage
```typescript
// ✅ CORRECT — Use Keychain (encrypted native storage)
import * as Keychain from 'react-native-keychain';
await Keychain.setGenericPassword('cafe_user', token, { service: 'cafe_jwt' });

// ❌ WRONG — Never store JWT in AsyncStorage (not encrypted)
// await AsyncStorage.setItem('token', token);
```

### Role-Based Access in RN

```typescript
// src/hooks/usePermission.ts
import { useSelector } from 'react-redux';
import { RootState } from '../store';

type UserRole = 'ADMIN' | 'OWNER' | 'MANAGER' | 'CAFE_ADMIN' | 'CASHIER' | 'KITCHEN';

export const usePermission = () => {
  const user = useSelector((state: RootState) => state.auth.user);
  const role = user?.role as UserRole;

  return {
    canManageMenu: ['ADMIN', 'OWNER', 'MANAGER', 'CAFE_ADMIN'].includes(role),
    canProcessPayment: ['ADMIN', 'OWNER', 'MANAGER', 'CAFE_ADMIN', 'CASHIER'].includes(role),
    canViewReports: ['ADMIN', 'OWNER', 'MANAGER', 'CAFE_ADMIN'].includes(role),
    canManageSettings: ['ADMIN', 'OWNER', 'CAFE_ADMIN'].includes(role),
    canUpdateKOT: ['ADMIN', 'OWNER', 'MANAGER', 'CAFE_ADMIN', 'KITCHEN'].includes(role),
    isAdmin: ['ADMIN', 'OWNER'].includes(role),
  };
};

// Usage:
// const { canManageMenu } = usePermission();
// {canManageMenu && <AddMenuItemButton />}
```

### CORS Note
> The backend allows all localhost origins during development. For production, set `FRONTEND_URL` to your app's server hostname. React Native apps don't need CORS (it's a browser-only concern) but API calls from devices connect directly.

---

## 📊 Analytics Computed Metrics

These are computed on the frontend (not from backend analytics endpoint):

```typescript
// Replicated from CafeDashboard.tsx for RN:

// 1. Today's Sales
const todaySales = payments
  .filter(p => p.status === 'SUCCESS' && isToday(p.completedAt || p.createdAt))
  .reduce((sum, p) => sum + p.amount, 0);

// 2. Active KOT count (exclude SERVED, CANCELLED, and paid orders)
const activeKots = kots.filter(kot => {
  if (['SERVED', 'CANCELLED'].includes(kot.status)) return false;
  if (paidOrderIds.has(String(kot.orderId))) return false;
  if (kot.orderType === 'DINE_IN') {
    const tStatus = tableStatusMap.get(kot.tableNumber);
    if (tStatus && tStatus !== 'OCCUPIED') return false;
  }
  return true;
});

// 3. Payment breakdown
const upiTotal = payments
  .filter(p => p.status === 'SUCCESS' && p.paymentMethod?.includes('UPI'))
  .reduce((sum, p) => sum + p.amount, 0);

// 4. 7-day trend
const sevenDayTrend = Array.from({ length: 7 }, (_, i) => {
  const date = subDays(new Date(), 6 - i);
  const dayKey = format(date, 'yyyy-MM-dd');
  const sales = payments
    .filter(p => p.status === 'SUCCESS' && format(new Date(p.completedAt || p.createdAt), 'yyyy-MM-dd') === dayKey)
    .reduce((sum, p) => sum + p.amount, 0);
  return { date: dayKey, label: i === 6 ? 'Today' : format(date, 'EEE d'), sales };
});
```
