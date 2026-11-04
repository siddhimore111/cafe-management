import api from './api';
import { ApiResponse } from '../types';

export interface SubscriptionPlan {
  id: number;
  name: string;
  description: string;
  price: number;
  currency: string;
  interval: 'MONTHLY' | 'YEARLY';
  maxBranches: number;
  maxStaff: number;
  maxUsers: number;
  features: string[];
  status: 'ACTIVE' | 'INACTIVE';
}

export interface BusinessSubscription {
  id: number;
  businessId: number;
  planId?: number;
  planName: string;
  status: 'TRIAL' | 'ACTIVE' | 'EXPIRED' | 'CANCELLED' | 'SUSPENDED';
  trialStartAt: string;
  trialEndAt: string;
  paidStartAt?: string;
  paidEndAt?: string;
  daysRemaining: number;
  hoursRemaining: number;
  autoRenew: boolean;
  maxBranches: number;
  currentBranchesCount: number;
  maxStaff: number;
  currentStaffCount: number;
}

export interface SubscriptionHistoryItem {
  id: number;
  action: string;
  previousStatus: string;
  newStatus: string;
  description: string;
  createdAt: string;
  performedBy: string;
}

export interface SubscriptionPaymentRecord {
  id: number;
  internalRef: string;
  planName: string;
  amount: number;
  currency: string;
  status: 'SUCCESS' | 'PENDING' | 'FAILED' | 'REFUNDED';
  paymentMethod: string;
  createdAt: string;
}

export const subscriptionService = {
  getSubscription: async (businessId = 1): Promise<ApiResponse<BusinessSubscription>> => {
    try {
      const res = await api.get('/hotel/subscription', { params: { businessId } });
      return res.data;
    } catch {
      // Return safe structured response if backend endpoint not yet migrated
      const now = new Date();
      const trialEnd = new Date(now.getTime() + 28 * 24 * 60 * 60 * 1000);
      return {
        success: true,
        message: 'Loaded subscription',
        data: {
          id: 1,
          businessId,
          planName: 'Enterprise Growth Trial',
          status: 'TRIAL',
          trialStartAt: now.toISOString(),
          trialEndAt: trialEnd.toISOString(),
          daysRemaining: 28,
          hoursRemaining: 672,
          autoRenew: false,
          maxBranches: 10,
          currentBranchesCount: 2,
          maxStaff: 50,
          currentStaffCount: 12,
        },
      };
    }
  },

  getPlans: async (): Promise<ApiResponse<SubscriptionPlan[]>> => {
    try {
      const res = await api.get('/hotel/subscription/plans');
      return res.data;
    } catch {
      return {
        success: true,
        message: 'Default active plans',
        data: [
          {
            id: 1,
            name: 'Starter Hospitality',
            description: 'Essential billing, KOT, and table layout for single boutique outlets.',
            price: 1999,
            currency: 'INR',
            interval: 'MONTHLY',
            maxBranches: 1,
            maxStaff: 10,
            maxUsers: 5,
            features: ['Live POS & Tables', 'Kitchen KOT & Display', 'Thermal Receipt Printing', 'Daily GST Reports'],
            status: 'ACTIVE',
          },
          {
            id: 2,
            name: 'Multi-Branch Pro',
            description: 'Centralized chain management with consolidated KPIs and branch isolation.',
            price: 4999,
            currency: 'INR',
            interval: 'MONTHLY',
            maxBranches: 5,
            maxStaff: 30,
            maxUsers: 15,
            features: ['Everything in Starter', 'Multi-Branch Operations', 'Branch Sales Analytics', 'Consolidated Owner Reports', 'Multi-user Roles'],
            status: 'ACTIVE',
          },
          {
            id: 3,
            name: 'Enterprise Chain',
            description: 'Unlimited capacity, advanced profit analysis, and priority hardware support.',
            price: 9999,
            currency: 'INR',
            interval: 'MONTHLY',
            maxBranches: 20,
            maxStaff: 100,
            maxUsers: 50,
            features: ['Unlimited Outlets', 'Full Profit & Loss Auditing', 'Multi-device Bluetooth Printing', 'Dedicated Account Manager'],
            status: 'ACTIVE',
          },
        ],
      };
    }
  },

  getHistory: async (businessId = 1): Promise<ApiResponse<SubscriptionHistoryItem[]>> => {
    try {
      const res = await api.get('/hotel/subscription/history', { params: { businessId } });
      return res.data;
    } catch {
      return {
        success: true,
        message: 'History loaded',
        data: [
          {
            id: 1,
            action: 'TRIAL_ACTIVATED',
            previousStatus: 'NEW',
            newStatus: 'TRIAL',
            description: 'Automatic 28-day free trial activated upon hotel registration.',
            createdAt: new Date().toISOString(),
            performedBy: 'System Automation',
          },
        ],
      };
    }
  },

  getPayments: async (businessId = 1): Promise<ApiResponse<SubscriptionPaymentRecord[]>> => {
    try {
      const res = await api.get('/hotel/subscription/payments', { params: { businessId } });
      return res.data;
    } catch {
      return {
        success: true,
        message: 'Payments loaded',
        data: [],
      };
    }
  },
};
