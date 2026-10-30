# 🌐 Part 7 — React Native API Service Layer

---

## Axios API Client

```typescript
// src/api/client.ts
import axios, { AxiosError, AxiosRequestConfig } from 'axios';
import * as Keychain from 'react-native-keychain';

export const API_BASE_URL = 'http://10.0.2.2:8080/api';
// Production: 'https://your-domain.com/api'

const apiClient = axios.create({
  baseURL: API_BASE_URL,
  timeout: 15000,
  headers: {
    'Content-Type': 'application/json',
    'Accept': 'application/json',
  },
});

// ─── Request Interceptor: Attach JWT ──────────────────────────────────
apiClient.interceptors.request.use(async (config) => {
  try {
    const credentials = await Keychain.getGenericPassword({ service: 'cafe_jwt' });
    if (credentials && credentials.password) {
      config.headers.Authorization = `Bearer ${credentials.password}`;
    }
  } catch (err) {
    console.warn('Keychain read failed:', err);
  }
  return config;
});

// ─── Response Interceptor: Handle 401/403 ────────────────────────────
apiClient.interceptors.response.use(
  (response) => response.data,
  async (error: AxiosError) => {
    if (error.response?.status === 401) {
      await Keychain.resetGenericPassword({ service: 'cafe_jwt' });
      // Dispatch logout action or navigate to login
      // navigationRef.current?.navigate('Login');
    }
    const message =
      (error.response?.data as any)?.message ||
      error.message ||
      'Network error. Please check your connection.';
    return Promise.reject(new Error(message));
  }
);

export default apiClient;
```

---

## Auth API

```typescript
// src/api/authApi.ts
import apiClient from './client';

export interface LoginRequest {
  username: string;
  password: string;
}

export interface AuthUser {
  id: number;
  username: string;
  fullName: string;
  role: string;
  businessId: number;
}

export interface LoginResponse {
  token: string;
  user: AuthUser;
}

export const authApi = {
  login: (data: LoginRequest): Promise<LoginResponse> =>
    apiClient.post('/auth/login', data),

  register: (data: {
    username: string;
    password: string;
    fullName?: string;
    role?: string;
    businessId?: number;
  }): Promise<LoginResponse> =>
    apiClient.post('/auth/register', data),

  getUsers: (businessId?: number): Promise<AuthUser[]> =>
    apiClient.get('/auth/users', { params: { businessId } }),
};
```

---

## Table API

```typescript
// src/api/tableApi.ts
import apiClient from './client';
import { CafeTable } from '../types';

export const tableApi = {
  getAll: (businessId?: number, status?: string): Promise<CafeTable[]> =>
    apiClient.get('/cafe/tables', { params: { businessId, status } }),

  getById: (id: number): Promise<CafeTable> =>
    apiClient.get(`/cafe/tables/${id}`),

  create: (data: {
    businessId: number;
    tableNumber: string;
    seatingCapacity: number;
    section: string;
  }): Promise<CafeTable> =>
    apiClient.post('/cafe/tables', data),

  updateStatus: (id: number, status: string, options?: {
    note?: string;
    guests?: number;
    time?: string;
  }): Promise<CafeTable> =>
    apiClient.put(`/cafe/tables/${id}/status`, { status, ...options }),

  transfer: (id: number, targetTableId: number): Promise<CafeTable> =>
    apiClient.put(`/cafe/tables/${id}/transfer`, { targetTableId }),

  merge: (id: number, targetTableId: number): Promise<CafeTable> =>
    apiClient.put(`/cafe/tables/${id}/merge`, { targetTableId }),

  completeCleaning: (id: number): Promise<CafeTable> =>
    apiClient.put(`/cafe/tables/${id}/clean`),

  syncCount: (businessId: number, targetCount: number, prefix = 'T'): Promise<CafeTable[]> =>
    apiClient.post('/cafe/tables/sync-count', null, {
      params: { businessId, targetCount, prefix }
    }),

  delete: (id: number): Promise<void> =>
    apiClient.delete(`/cafe/tables/${id}`),
};
```

---

## Menu API

```typescript
// src/api/menuApi.ts
import apiClient from './client';
import { CafeMenuItem } from '../types';

export const menuApi = {
  getAll: (businessId?: number, category?: string): Promise<CafeMenuItem[]> =>
    apiClient.get('/cafe/menu-items', { params: { businessId, category } }),

  getById: (id: number): Promise<CafeMenuItem> =>
    apiClient.get(`/cafe/menu-items/${id}`),

  create: (data: Partial<CafeMenuItem>): Promise<CafeMenuItem> =>
    apiClient.post('/cafe/menu-items', data),

  update: (id: number, data: Partial<CafeMenuItem>): Promise<CafeMenuItem> =>
    apiClient.put(`/cafe/menu-items/${id}`, data),

  setAvailability: (id: number, available: boolean): Promise<CafeMenuItem> =>
    apiClient.patch(`/cafe/menu-items/${id}/availability`, { available }),

  delete: (id: number): Promise<void> =>
    apiClient.delete(`/cafe/menu-items/${id}`),
};
```

---

## Order API

```typescript
// src/api/orderApi.ts
import apiClient from './client';
import { CafeOrder, CafeKOT } from '../types';

export interface PlaceOrderRequest {
  businessId: number;
  tableId?: number;
  tableNumber?: string;
  orderType: 'DINE_IN' | 'TAKEAWAY' | 'DELIVERY';
  customerName?: string;
  customerPhone?: string;
  guests?: number;
  paymentMethod?: string;
  notes?: string;
  items: {
    menuItemId: number;
    itemName: string;
    quantity: number;
    specialInstructions?: string;
    notes?: string;
    variant?: string;
  }[];
}

export const orderApi = {
  getAll: (params?: {
    businessId?: number;
    status?: string;
    tableId?: number;
  }): Promise<CafeOrder[]> =>
    apiClient.get('/cafe/orders', { params }),

  getById: (id: number): Promise<CafeOrder> =>
    apiClient.get(`/cafe/orders/${id}`),

  getByTable: (tableId?: number, tableNumber?: string): Promise<CafeOrder | null> =>
    apiClient.get('/cafe/orders/by-table', { params: { tableId, tableNumber } })
      .catch(() => null),

  place: (data: PlaceOrderRequest): Promise<CafeOrder> =>
    apiClient.post('/cafe/orders', data),

  addRound: (orderId: number, items: PlaceOrderRequest['items']): Promise<CafeOrder> =>
    apiClient.post(`/cafe/orders/${orderId}/rounds`, { items }),

  sendKOT: (data: {
    businessId?: number;
    orderId?: number;
    tableNumber?: string;
    orderType?: string;
    items: PlaceOrderRequest['items'];
  }): Promise<{ kot: CafeKOT; order: CafeOrder }> =>
    apiClient.post('/cafe/orders/send-kot', data),

  updateStatus: (id: number, status: string): Promise<CafeOrder> =>
    apiClient.put(`/cafe/orders/${id}/status`, { status }),

  cancel: (id: number): Promise<CafeOrder> =>
    apiClient.put(`/cafe/orders/${id}/cancel`),
};
```

---

## KOT API

```typescript
// src/api/kotApi.ts
import apiClient from './client';
import { CafeKOT } from '../types';

export const kotApi = {
  getAll: (params?: {
    businessId?: number;
    station?: string;
    status?: string;
  }): Promise<CafeKOT[]> =>
    apiClient.get('/cafe/kots', { params }),

  getById: (id: string): Promise<CafeKOT> =>
    apiClient.get(`/cafe/kots/${id}`),

  updateStatus: (id: string, status: string): Promise<CafeKOT> =>
    apiClient.put(`/cafe/kots/${id}/status`, { status }),
};
```

---

## Bill API

```typescript
// src/api/billApi.ts
import apiClient from './client';
import { CafeBill } from '../types';

export const billApi = {
  getAll: (businessId?: number, status?: string): Promise<CafeBill[]> =>
    apiClient.get('/cafe/bills', { params: { businessId, status } }),

  getById: (id: string): Promise<CafeBill> =>
    apiClient.get(`/cafe/bills/${id}`),

  getByOrder: (orderId: number): Promise<CafeBill> =>
    apiClient.get(`/cafe/bills/order/${orderId}`),

  request: (data: { orderId: number; tableNumber?: string }): Promise<CafeBill> =>
    apiClient.post('/cafe/bills/request', data),

  generate: (orderId: number): Promise<CafeBill> =>
    apiClient.post('/cafe/bills/generate', { orderId }),

  applyDiscount: (id: string, discountAmount: number, discountReason?: string): Promise<CafeBill> =>
    apiClient.post(`/cafe/bills/${id}/discount`, { discountAmount, discountReason }),

  pay: (id: string, paymentMethod: string): Promise<CafeBill> =>
    apiClient.post(`/cafe/bills/${id}/pay`, { paymentMethod }),

  getReceipt: (id: string, paperWidth = '80mm') =>
    apiClient.get(`/cafe/bills/${id}/receipt`, { params: { paperWidth } }),

  getOrderReceipt: (orderId: number, paperWidth = '80mm') =>
    apiClient.get(`/cafe/bills/order/${orderId}/receipt`, { params: { paperWidth } }),
};
```

---

## Payment API

```typescript
// src/api/paymentApi.ts
import apiClient from './client';
import { CafePayment } from '../types';

export const paymentApi = {
  getAll: (businessId?: number, status?: string): Promise<CafePayment[]> =>
    apiClient.get('/cafe/payments', { params: { businessId, status } }),

  getById: (id: string): Promise<CafePayment> =>
    apiClient.get(`/cafe/payments/${id}`),

  process: (data: {
    businessId?: number;
    orderId?: number;
    billId?: string;
    amount: number;
    paymentMethod: string;
    transactionRef?: string;
  }): Promise<{ success: boolean; paymentId: string; message: string }> =>
    apiClient.post('/cafe/payments/process', data),
};
```

---

## Settings API

```typescript
// src/api/settingsApi.ts
import apiClient from './client';
import { CafeSettingsConfig } from '../types';

export const settingsApi = {
  get: (businessId?: number): Promise<CafeSettingsConfig> =>
    apiClient.get('/cafe/settings', { params: { businessId } }),

  update: (businessId: number, data: Partial<CafeSettingsConfig>): Promise<CafeSettingsConfig> =>
    apiClient.put('/cafe/settings', data, { params: { businessId } }),

  getReceiptPreview: (businessId?: number, paperWidth = '80mm', orderType = 'DINE_IN') =>
    apiClient.get('/cafe/settings/receipt-preview', {
      params: { businessId, paperWidth, orderType }
    }),
};
```

---

## Reports API

```typescript
// src/api/reportsApi.ts
import apiClient from './client';

export const reportsApi = {
  getAnalytics: (params: {
    businessId?: number;
    dateFilter?: string;
    startDate?: string;
    endDate?: string;
  }) => apiClient.get('/cafe/reports/analytics', { params }),

  getZReport: (businessId?: number, date?: string) =>
    apiClient.get('/cafe/reports/z-report', { params: { businessId, date } }),

  getSalesGst: (params: object) =>
    apiClient.get('/cafe/reports/gst/sales', { params }),

  getPurchaseGst: (params: object) =>
    apiClient.get('/cafe/reports/gst/purchases', { params }),

  getHsnSummary: (params: object) =>
    apiClient.get('/cafe/reports/gst/hsn-summary', { params }),

  getGstr1: (params: object) =>
    apiClient.get('/cafe/reports/gst/gstr1', { params }),

  getGstr2b: (params: object) =>
    apiClient.get('/cafe/reports/gst/gstr2b-reconciliation', { params }),

  getGstr3b: (params: object) =>
    apiClient.get('/cafe/reports/gst/gstr3b', { params }),
};
```

---

## Error Handling Pattern

```typescript
// src/hooks/useApi.ts
import { useState, useCallback } from 'react';

export function useApi<T>(apiCall: (...args: any[]) => Promise<T>) {
  const [data, setData] = useState<T | null>(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const execute = useCallback(async (...args: any[]) => {
    setLoading(true);
    setError(null);
    try {
      const result = await apiCall(...args);
      setData(result);
      return result;
    } catch (err: any) {
      const msg = err?.message || 'Something went wrong';
      setError(msg);
      throw err;
    } finally {
      setLoading(false);
    }
  }, [apiCall]);

  return { data, loading, error, execute };
}

// Usage in component:
// const { data: tables, loading, execute: loadTables } = useApi(tableApi.getAll);
// await loadTables({ businessId: 1 });
```
