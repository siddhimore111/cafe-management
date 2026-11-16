import { api } from './api';

export interface HourlyRushItem {
  timeRange: string;
  label: string;
  sales: number;
  orders: number;
  percentage: number;
  isPeak: boolean;
}

export interface ChannelDistributionItem {
  channel: string;
  orders: number;
  sales: number;
  percentage: number;
}

export interface PaymentTenderItem {
  name: string;
  code: string;
  amount: number;
  share: number;
  color: string;
}

export interface StarMenuItem {
  id: number;
  name: string;
  qty: number;
  revenue: number;
  category: string;
  trend: string;
}

export interface BranchComparisonItem {
  branchId: number;
  branchName: string;
  city: string;
  todaySales: number;
  orders: number;
  aov: number;
  sharePercent: number;
  status: string;
  growth: string;
}

export interface ExpenseVoucherItem {
  id: number;
  voucherCode: string;
  branchId: number;
  branchName: string;
  expenseDate: string;
  category: string;
  title: string;
  vendor: string;
  paymentMode: string;
  amount: number;
  notes: string;
}

export interface OwnerReportsResponse {
  totalGrossSales: number;
  netTaxableSales: number;
  totalOrders: number;
  averageTicket: number;
  taxCollected: number;
  cgst: number;
  sgst: number;
  discounts: number;
  totalItemsDispensed: number;
  operatingExpenses: number;
  netSurplus: number;
  salesGrowth: number;
  timeframe: string;
  selectedBranchId: string;
  selectedBranchName: string;
  hourlyDistribution: HourlyRushItem[];
  channelDistribution: ChannelDistributionItem[];
  paymentTenders: PaymentTenderItem[];
  starMenuItems: StarMenuItem[];
  branchComparisons: BranchComparisonItem[];
  expenses: ExpenseVoucherItem[];
}

export interface ExpenseCreateRequest {
  branchId: number;
  voucherCode?: string;
  expenseDate?: string;
  category: string;
  title: string;
  vendor?: string;
  paymentMode?: string;
  amount: number;
  notes?: string;
}

export const ownerReportService = {
  async getOwnerReports(
    businessId: number = 1,
    branchId: string = 'ALL',
    timeframe: string = 'Today',
    startDate?: string,
    endDate?: string
  ): Promise<OwnerReportsResponse> {
    try {
      const params: Record<string, any> = {
        businessId,
        branchId,
        timeframe,
      };
      if (startDate) params.startDate = startDate;
      if (endDate) params.endDate = endDate;

      const res = await api.get('/owner/reports', { params });
      if (res.data?.data) {
        return res.data.data;
      }
      return res.data;
    } catch (err) {
      console.warn('Backend /owner/reports call failed, falling back to local computation:', err);
      throw err;
    }
  },

  async getExpenses(businessId: number = 1, branchId?: number): Promise<ExpenseVoucherItem[]> {
    try {
      const params: Record<string, any> = { businessId };
      if (branchId) params.branchId = branchId;

      const res = await api.get('/owner/expenses', { params });
      return res.data?.data || res.data || [];
    } catch (err) {
      console.warn('Backend /owner/expenses fetch failed:', err);
      return [];
    }
  },

  async createExpense(req: ExpenseCreateRequest, businessId: number = 1): Promise<ExpenseVoucherItem | null> {
    try {
      const res = await api.post('/owner/expenses', req, { params: { businessId } });
      return res.data?.data || res.data || null;
    } catch (err) {
      console.error('Failed to create expense voucher:', err);
      throw err;
    }
  },

  async deleteExpense(id: number, businessId: number = 1): Promise<boolean> {
    try {
      const res = await api.delete(`/owner/expenses/${id}`, { params: { businessId } });
      return res.data?.data === true;
    } catch (err) {
      console.error('Failed to delete expense voucher:', err);
      return false;
    }
  },
};
