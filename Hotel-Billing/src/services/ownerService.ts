import api from './api';
import { ApiResponse } from '../types';
import { getActiveBusinessId } from './cafeService';

export interface DashboardOverview {
  totalBranches: number;
  activeBranches: number;
  todayTotalSales: number;
  todayTotalOrders: number;
  monthlyTotalSales: number;
  collectedPayments: number;
  totalPurchases: number;
  estimatedGrossProfit: number;
  branchRankings: BranchSalesSummary[];
}

export interface BranchSalesSummary {
  branchId: number;
  branchName: string;
  city: string;
  status: string;
  totalSales: number;
  totalOrders: number;
  salesSharePercent: number;
}

export interface ProfitAnalysisResponse {
  totalRevenue: number;
  totalPurchases: number;
  estimatedGrossProfit: number;
  grossMarginPercent: number;
  branchBreakdown: {
    branchId: number;
    branchName: string;
    sales: number;
    purchaseCost: number;
    estimatedProfit: number;
  }[];
}

export interface PerformanceMetrics {
  avgBillValue: number;
  completedOrders: number;
  totalBills: number;
  activeTables: number;
  branchPerformance: {
    branchId: number;
    branchName: string;
    ordersCount: number;
    revenue: number;
    avgTicketSize: number;
  }[];
}

export const ownerService = {
  getDashboard: async (businessId?: number): Promise<ApiResponse<DashboardOverview>> => {
    const effId = businessId != null ? businessId : getActiveBusinessId();
    const res = await api.get('/owner/dashboard', { params: { businessId: effId } });
    return res.data;
  },

  getSales: async (businessId?: number): Promise<ApiResponse<BranchSalesSummary[]>> => {
    const effId = businessId != null ? businessId : getActiveBusinessId();
    const res = await api.get('/owner/sales', { params: { businessId: effId } });
    return res.data;
  },

  getProfitAnalysis: async (businessId?: number): Promise<ApiResponse<ProfitAnalysisResponse>> => {
    const effId = businessId != null ? businessId : getActiveBusinessId();
    const res = await api.get('/owner/profit-analysis', { params: { businessId: effId } });
    return res.data;
  },

  getBillingPerformance: async (businessId?: number): Promise<ApiResponse<PerformanceMetrics>> => {
    const effId = businessId != null ? businessId : getActiveBusinessId();
    const res = await api.get('/owner/billing-performance', { params: { businessId: effId } });
    return res.data;
  },
};
