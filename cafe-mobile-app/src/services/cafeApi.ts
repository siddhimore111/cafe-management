import apiClient from './apiClient';
import {
  AuthUser,
  CafeBill,
  CafeKOT,
  CafeMenuItem,
  CafeOrder,
  CafePayment,
  CafeSettingsConfig,
  CafeTable,
} from '../types';

export const authService = {
  login: async (username: string, password: string): Promise<{ token: string; user: AuthUser }> => {
    const res = await apiClient.post('/auth/login', { username, password });
    return res.data;
  },
  register: async (data: { username: string; password: string; fullName?: string; role?: string; businessId?: number }) => {
    const res = await apiClient.post('/auth/register', data);
    return res.data;
  },
  getUsers: async (businessId?: number): Promise<AuthUser[]> => {
    const res = await apiClient.get('/auth/users', { params: { businessId } });
    return res.data;
  },
};

export const tableService = {
  getTables: async (businessId = 1, status?: string): Promise<CafeTable[]> => {
    const res = await apiClient.get('/cafe/tables', { params: { businessId, status } });
    return res.data;
  },
  updateTableStatus: async (
    tableId: number,
    status: string,
    extra?: { note?: string; guests?: number; time?: string }
  ): Promise<CafeTable> => {
    const res = await apiClient.put(`/cafe/tables/${tableId}/status`, { status, ...extra });
    return res.data;
  },
  transferTable: async (tableId: number, targetTableId: number): Promise<CafeTable> => {
    const res = await apiClient.put(`/cafe/tables/${tableId}/transfer`, { targetTableId });
    return res.data;
  },
  mergeTable: async (tableId: number, targetTableId: number): Promise<CafeTable> => {
    const res = await apiClient.put(`/cafe/tables/${tableId}/merge`, { targetTableId });
    return res.data;
  },
  completeCleaning: async (tableId: number): Promise<CafeTable> => {
    const res = await apiClient.put(`/cafe/tables/${tableId}/clean`);
    return res.data;
  },
  freeTable: async (tableId: number): Promise<CafeTable> => {
    const res = await apiClient.put(`/cafe/tables/${tableId}/status`, { status: 'AVAILABLE' });
    return res.data;
  },
  createTable: async (table: Partial<CafeTable>): Promise<CafeTable> => {
    const res = await apiClient.post('/cafe/tables', table);
    return res.data;
  },
  deleteTable: async (tableId: number): Promise<void> => {
    await apiClient.delete(`/cafe/tables/${tableId}`);
  },
  syncTablesCount: async (businessId = 1, targetCount: number, prefix = 'T'): Promise<CafeTable[]> => {
    const res = await apiClient.post('/cafe/tables/sync-count', null, {
      params: { businessId, targetCount, prefix },
    });
    return res.data;
  },
};

export const menuService = {
  getMenuItems: async (businessId = 1, category?: string): Promise<CafeMenuItem[]> => {
    const res = await apiClient.get('/cafe/menu-items', { params: { businessId, category } });
    return res.data;
  },
  updateAvailability: async (id: number, available: boolean): Promise<CafeMenuItem> => {
    const res = await apiClient.patch(`/cafe/menu-items/${id}/availability`, { available });
    return res.data;
  },
  createMenuItem: async (data: Partial<CafeMenuItem>): Promise<CafeMenuItem> => {
    const res = await apiClient.post('/cafe/menu-items', data);
    return res.data;
  },
  updateMenuItem: async (id: number, data: Partial<CafeMenuItem>): Promise<CafeMenuItem> => {
    const res = await apiClient.put(`/cafe/menu-items/${id}`, data);
    return res.data;
  },
  deleteMenuItem: async (id: number): Promise<void> => {
    await apiClient.delete(`/cafe/menu-items/${id}`);
  },
};

export const orderService = {
  getOrders: async (businessId = 1, status?: string, tableId?: number): Promise<CafeOrder[]> => {
    const res = await apiClient.get('/cafe/orders', { params: { businessId, status, tableId } });
    return res.data;
  },
  placeOrder: async (payload: {
    businessId: number;
    tableId?: number | null;
    tableNumber?: string | null;
    orderType: string;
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
  }): Promise<CafeOrder> => {
    const res = await apiClient.post('/cafe/orders', payload);
    return res.data;
  },
  sendKOT: async (payload: {
    businessId: number;
    orderId?: number;
    tableNumber?: string;
    orderType?: string;
    items: {
      menuItemId: number;
      itemName: string;
      quantity: number;
      specialInstructions?: string;
    }[];
  }) => {
    const res = await apiClient.post('/cafe/orders/send-kot', payload);
    return res.data;
  },
  updateStatus: async (orderId: number, status: string): Promise<CafeOrder> => {
    const res = await apiClient.put(`/cafe/orders/${orderId}/status`, { status });
    return res.data;
  },
  getOrderByTable: async (tableId?: number, tableNumber?: string): Promise<CafeOrder | null> => {
    const res = await apiClient.get('/cafe/orders/by-table', { params: { tableId, tableNumber } });
    return res.data;
  },
  addRound: async (orderId: number, items: any[]): Promise<CafeOrder> => {
    const res = await apiClient.post(`/cafe/orders/${orderId}/rounds`, { items });
    return res.data;
  },
  cancelOrder: async (orderId: number): Promise<CafeOrder> => {
    const res = await apiClient.put(`/cafe/orders/${orderId}/cancel`);
    return res.data;
  },
};

export const kotService = {
  getKOTs: async (businessId = 1, station?: string, status?: string): Promise<CafeKOT[]> => {
    const res = await apiClient.get('/cafe/kots', { params: { businessId, station, status } });
    return res.data;
  },
  updateStatus: async (kotId: string, status: string): Promise<CafeKOT> => {
    const res = await apiClient.put(`/cafe/kots/${kotId}/status`, { status });
    return res.data;
  },
};

export const dashboardService = {
  getMetrics: async (businessId = 1): Promise<any> => {
    const res = await apiClient.get('/cafe/dashboard', { params: { businessId } });
    return res.data;
  },
};

export const billService = {
  getBills: async (businessId = 1, status?: string): Promise<CafeBill[]> => {
    const res = await apiClient.get('/cafe/bills', { params: { businessId, status } });
    return res.data;
  },
  getBillById: async (id: string): Promise<CafeBill> => {
    const res = await apiClient.get(`/cafe/bills/${id}`);
    return res.data;
  },
  getBillByOrderId: async (orderId: number): Promise<CafeBill> => {
    const res = await apiClient.get(`/cafe/bills/order/${orderId}`);
    return res.data;
  },
  generateBill: async (orderId: number): Promise<CafeBill> => {
    const res = await apiClient.post('/cafe/bills/generate', { orderId });
    return res.data;
  },
  applyDiscount: async (billId: string, discountAmount: number, discountReason?: string): Promise<CafeBill> => {
    const res = await apiClient.post(`/cafe/bills/${billId}/discount`, { discountAmount, discountReason });
    return res.data;
  },
  payBill: async (billId: string, paymentMethod: string): Promise<CafeBill> => {
    const res = await apiClient.post(`/cafe/bills/${billId}/pay`, { paymentMethod });
    return res.data;
  },
  getReceiptPreview: async (billId: string, paperWidth = '80mm') => {
    const res = await apiClient.get(`/cafe/bills/${billId}/receipt`, { params: { paperWidth } });
    return res.data;
  },
};

export const paymentService = {
  getPayments: async (businessId = 1, status?: string): Promise<CafePayment[]> => {
    const res = await apiClient.get('/cafe/payments', { params: { businessId, status } });
    return res.data;
  },
  processPayment: async (payload: {
    businessId?: number;
    orderId?: number;
    billId?: string;
    amount: number;
    paymentMethod: string;
    transactionRef?: string;
    customerName?: string;
    notes?: string;
    discountAmount?: number;
    discountPercentage?: number;
    discountReason?: string;
  }) => {
    const res = await apiClient.post('/cafe/payments/process', payload);
    return res.data;
  },
};

export const settingsService = {
  getSettings: async (businessId = 1): Promise<CafeSettingsConfig> => {
    const res = await apiClient.get('/cafe/settings', { params: { businessId } });
    return res.data;
  },
  updateSettings: async (businessId = 1, config: Partial<CafeSettingsConfig>): Promise<CafeSettingsConfig> => {
    const res = await apiClient.put('/cafe/settings', config, { params: { businessId } });
    return res.data;
  },
};

export const reportsService = {
  getAnalytics: async (businessId = 1, dateFilter = 'Today', startDate?: string, endDate?: string) => {
    const res = await apiClient.get('/cafe/reports/analytics', { params: { businessId, dateFilter, startDate, endDate } });
    return res.data;
  },
  getSummary: async (businessId = 1, dateFilter = 'Today', startDate?: string, endDate?: string) => {
    const res = await apiClient.get('/cafe/reports/summary', { params: { businessId, dateFilter, startDate, endDate } });
    return res.data;
  },
  getZReport: async (businessId = 1, date?: string) => {
    const res = await apiClient.get('/cafe/reports/z-report', { params: { businessId, date } });
    return res.data;
  },
  getSalesGstReport: async (businessId = 1, dateFilter = 'Today', startDate?: string, endDate?: string) => {
    const res = await apiClient.get('/cafe/reports/gst/sales', { params: { businessId, dateFilter, startDate, endDate } });
    return res.data;
  },
  getPurchaseGstReport: async (businessId = 1, dateFilter = 'Today', startDate?: string, endDate?: string) => {
    const res = await apiClient.get('/cafe/reports/gst/purchases', { params: { businessId, dateFilter, startDate, endDate } });
    return res.data;
  },
  getHsnSummary: async (businessId = 1, dateFilter = 'Today', startDate?: string, endDate?: string) => {
    const res = await apiClient.get('/cafe/reports/gst/hsn-summary', { params: { businessId, dateFilter, startDate, endDate } });
    return res.data;
  },
  getGstr1: async (businessId = 1, dateFilter = 'Today', startDate?: string, endDate?: string) => {
    const res = await apiClient.get('/cafe/reports/gst/gstr1', { params: { businessId, dateFilter, startDate, endDate } });
    return res.data;
  },
  getGstr3b: async (businessId = 1, dateFilter = 'Today', startDate?: string, endDate?: string) => {
    const res = await apiClient.get('/cafe/reports/gst/gstr3b', { params: { businessId, dateFilter, startDate, endDate } });
    return res.data;
  },
};

export const hardwarePrinterService = {
  getPrinters: async () => {
    const res = await apiClient.get('/cafe/hardware/printers');
    return res.data;
  },
  testPrint: async (businessId = 1, req?: any) => {
    const res = await apiClient.post('/cafe/hardware/test-print', req, { params: { businessId } });
    return res.data;
  },
  printBill: async (billId: string, businessId = 1, req?: any) => {
    const res = await apiClient.post(`/cafe/hardware/print/bill/${billId}`, req, { params: { businessId } });
    return res.data;
  },
  printKOT: async (orderId: number, businessId = 1, req?: any) => {
    const res = await apiClient.post(`/cafe/hardware/print/kot/${orderId}`, req, { params: { businessId } });
    return res.data;
  },
};

export const purchaseService = {
  getSummary: async (businessId = 1): Promise<any> => {
    const res = await apiClient.get('/cafe/purchase/summary', { params: { businessId } });
    return res.data;
  },
  getSuppliers: async (businessId = 1): Promise<import('../types').CafeSupplier[]> => {
    const res = await apiClient.get('/cafe/purchase/suppliers', { params: { businessId } });
    return res.data;
  },
  saveSupplier: async (supplier: Partial<import('../types').CafeSupplier>): Promise<import('../types').CafeSupplier> => {
    const res = await apiClient.post('/cafe/purchase/suppliers', supplier);
    return res.data;
  },
  deleteSupplier: async (id: number): Promise<void> => {
    await apiClient.delete(`/cafe/purchase/suppliers/${id}`);
  },
  getPurchaseOrders: async (businessId = 1): Promise<import('../types').CafePurchaseOrder[]> => {
    const res = await apiClient.get('/cafe/purchase/orders', { params: { businessId } });
    return res.data;
  },
  savePurchaseOrder: async (po: Partial<import('../types').CafePurchaseOrder>): Promise<import('../types').CafePurchaseOrder> => {
    const res = await apiClient.post('/cafe/purchase/orders', po);
    return res.data;
  },
  deletePurchaseOrder: async (id: number): Promise<void> => {
    await apiClient.delete(`/cafe/purchase/orders/${id}`);
  },
  updateOrderStatus: async (id: number, status: string): Promise<import('../types').CafePurchaseOrder> => {
    const res = await apiClient.put(`/cafe/purchase/orders/${id}/status`, { status });
    return res.data;
  },
  getGoodsReceipts: async (businessId = 1): Promise<import('../types').CafeGoodsReceipt[]> => {
    const res = await apiClient.get('/cafe/purchase/receipts', { params: { businessId } });
    return res.data;
  },
  saveGoodsReceipt: async (grn: Partial<import('../types').CafeGoodsReceipt>): Promise<import('../types').CafeGoodsReceipt> => {
    const res = await apiClient.post('/cafe/purchase/receipts', grn);
    return res.data;
  },
  getSupplierInvoices: async (businessId = 1): Promise<import('../types').CafeSupplierInvoice[]> => {
    const res = await apiClient.get('/cafe/purchase/invoices', { params: { businessId } });
    return res.data;
  },
  saveSupplierInvoice: async (invoice: Partial<import('../types').CafeSupplierInvoice>): Promise<import('../types').CafeSupplierInvoice> => {
    const res = await apiClient.post('/cafe/purchase/invoices', invoice);
    return res.data;
  },
  getPurchaseReturns: async (businessId = 1): Promise<import('../types').CafePurchaseReturn[]> => {
    const res = await apiClient.get('/cafe/purchase/returns', { params: { businessId } });
    return res.data;
  },
  savePurchaseReturn: async (ret: Partial<import('../types').CafePurchaseReturn>): Promise<import('../types').CafePurchaseReturn> => {
    const res = await apiClient.post('/cafe/purchase/returns', ret);
    return res.data;
  },
};
