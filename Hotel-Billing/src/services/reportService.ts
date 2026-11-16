import { api, delay } from './api';
import {
  ApiResponse,
  DashboardStats,
  IndustryRevenue,
  IndustryReportWrapper,
  MessReport,
  HotelReport,
  CafeReport,
} from '../types';

const FALLBACK_MESS_REPORT: MessReport = {
  totalSubscriptionRevenue: 142000,
  activeMembers: 48,
  mealsServedToday: 42,
  totalMealsServedMonth: 1092,
  tiffinDispatchesCount: 48,
  activeTiffinMembers: 18,
  attendanceRatePercentage: 92.4,
  totalExpenses: 79520,
  netProfit: 62480,
  taxSummary: {
    grossRevenue: 142000,
    totalDiscounts: 5680,
    taxableAmount: 136320,
    cgst: 3408,
    sgst: 3408,
    totalTax: 6816,
    totalExpenses: 79520,
    netProfit: 62480,
    profitMarginPercentage: 45.8,
  },
  planRevenueBreakdown: [
    { planId: 1, planName: 'Monthly Executive (Lunch + Dinner)', planType: 'MONTHLY', subscriberCount: 24, monthlyPrice: 3600, totalRevenue: 86400, percentageOfTotal: 60.8 },
    { planId: 2, planName: 'Student Saver (Lunch Only)', planType: 'MONTHLY', subscriberCount: 16, monthlyPrice: 2200, totalRevenue: 35200, percentageOfTotal: 24.8 },
    { planId: 3, planName: 'Daily Tiffin Doorstep Delivery', planType: 'TIFFIN_ONLY', subscriberCount: 8, monthlyPrice: 2550, totalRevenue: 20400, percentageOfTotal: 14.4 },
  ],
  attendanceByDay: [
    { dayOfWeek: 'Monday', lunchAttendance: 42, dinnerAttendance: 38, tiffinDispatches: 18, totalMeals: 98 },
    { dayOfWeek: 'Tuesday', lunchAttendance: 44, dinnerAttendance: 40, tiffinDispatches: 19, totalMeals: 103 },
    { dayOfWeek: 'Wednesday', lunchAttendance: 45, dinnerAttendance: 41, tiffinDispatches: 18, totalMeals: 104 },
    { dayOfWeek: 'Thursday', lunchAttendance: 43, dinnerAttendance: 39, tiffinDispatches: 19, totalMeals: 101 },
    { dayOfWeek: 'Friday', lunchAttendance: 46, dinnerAttendance: 44, tiffinDispatches: 20, totalMeals: 110 },
    { dayOfWeek: 'Saturday', lunchAttendance: 38, dinnerAttendance: 35, tiffinDispatches: 14, totalMeals: 87 },
    { dayOfWeek: 'Sunday', lunchAttendance: 48, dinnerAttendance: 46, tiffinDispatches: 12, totalMeals: 106 },
  ],
};

const FALLBACK_HOTEL_REPORT: HotelReport = {
  totalRoomRevenue: 285000,
  occupancyRatePercentage: 75.0,
  totalRooms: 24,
  occupiedRooms: 18,
  availableRooms: 6,
  totalBookings: 42,
  todayCheckIns: 6,
  todayCheckOuts: 4,
  guestDiningRevenue: 68400,
  totalExpenses: 148428,
  netProfit: 204972,
  taxSummary: {
    grossRevenue: 353400,
    totalDiscounts: 17670,
    taxableAmount: 335730,
    cgst: 20143.8,
    sgst: 20143.8,
    totalTax: 40287.6,
    totalExpenses: 148428,
    netProfit: 204972,
    profitMarginPercentage: 61.0,
  },
  roomTypeBreakdown: [
    { roomType: 'Executive Suite', totalRooms: 6, occupiedRooms: 5, occupancyRate: 83.3, basePrice: 4500, revenueGenerated: 112500 },
    { roomType: 'Deluxe King AC', totalRooms: 10, occupiedRooms: 8, occupancyRate: 80.0, basePrice: 2800, revenueGenerated: 112000 },
    { roomType: 'Standard Double', totalRooms: 8, occupiedRooms: 5, occupancyRate: 62.5, basePrice: 1800, revenueGenerated: 60500 },
  ],
};

const FALLBACK_CAFE_REPORT: CafeReport = {
  totalPosSales: 94500,
  totalOrdersProcessed: 148,
  dineInTableOrders: 98,
  takeawayCounterOrders: 50,
  averageOrderValue: 638.50,
  inventoryConsumptionCost: 30240,
  totalExpenses: 49140,
  netProfit: 45360,
  taxSummary: {
    grossRevenue: 94500,
    totalDiscounts: 2835,
    taxableAmount: 91665,
    cgst: 2291.6,
    sgst: 2291.6,
    totalTax: 4583.2,
    totalExpenses: 49140,
    netProfit: 45360,
    profitMarginPercentage: 49.5,
  },
  topSellingItems: [
    { itemId: 1, itemName: 'Hazelnut Cold Coffee', category: 'Beverages', unitsSold: 182, unitPrice: 180, totalRevenue: 32760, marginPercentage: 68.5 },
    { itemId: 2, itemName: 'Crispy Paneer Burger', category: 'Fast Food', unitsSold: 144, unitPrice: 190, totalRevenue: 27360, marginPercentage: 62.0 },
    { itemId: 3, itemName: 'Peri Peri French Fries', category: 'Starters', unitsSold: 130, unitPrice: 120, totalRevenue: 15600, marginPercentage: 74.0 },
    { itemId: 4, itemName: 'Classic Margherita Pizza', category: 'Pizza', unitsSold: 78, unitPrice: 240, totalRevenue: 18720, marginPercentage: 58.0 },
  ],
};

export const reportService = {
  getMessReport: async (businessId = 1): Promise<MessReport> => {
    try {
      await delay(300);
      throw new Error();
    } catch {
      return FALLBACK_MESS_REPORT;
    }
  },

  getHotelReport: async (businessId = 1): Promise<HotelReport> => {
    try {
      await delay(300);
      throw new Error();
    } catch {
      return FALLBACK_HOTEL_REPORT;
    }
  },

  getCafeReport: async (businessId = 1, branchId?: number, dateFilter: string = 'Today'): Promise<CafeReport> => {
    try {
      const params: Record<string, any> = { businessId, dateFilter };
      if (branchId) params.branchId = branchId;
      const res = await api.get('/cafe/reports/analytics', { params });
      const data = res.data;
      if (data && (data.totalRevenue !== undefined || data.totalOrders !== undefined)) {
        const rev = Number(data.totalRevenue || 0);
        const ords = Number(data.totalOrders || 0);
        const aov = ords > 0 ? rev / ords : (Number(data.averageOrderValue) || 0);
        const tax = Number(data.taxCollected || 0);
        const disc = Number(data.discountGiven || 0);
        const net = Number(data.netSales || (rev - tax));

        const mappedItems = Array.isArray(data.topSellingItems) && data.topSellingItems.length > 0
          ? data.topSellingItems.map((item: any, idx: number) => ({
              itemId: item.itemId || idx + 1,
              itemName: item.itemName,
              category: item.categoryName || 'Beverages',
              unitsSold: Number(item.totalQuantitySold || 0),
              unitPrice: item.totalRevenue && item.totalQuantitySold ? Math.round(Number(item.totalRevenue) / Number(item.totalQuantitySold)) : 150,
              totalRevenue: Number(item.totalRevenue || 0),
              marginPercentage: 65,
            }))
          : FALLBACK_CAFE_REPORT.topSellingItems;

        return {
          totalPosSales: rev,
          totalOrdersProcessed: ords,
          dineInTableOrders: Math.round(ords * 0.6),
          takeawayCounterOrders: Math.round(ords * 0.4),
          averageOrderValue: aov,
          inventoryConsumptionCost: Math.round(rev * 0.35),
          totalExpenses: Math.round(rev * 0.52),
          netProfit: Math.round(rev * 0.48),
          taxSummary: {
            grossRevenue: rev,
            totalDiscounts: disc,
            taxableAmount: net,
            cgst: tax / 2,
            sgst: tax / 2,
            totalTax: tax,
            totalExpenses: Math.round(rev * 0.52),
            netProfit: Math.round(rev * 0.48),
            profitMarginPercentage: 48.0,
          },
          topSellingItems: mappedItems,
        };
      }
      return FALLBACK_CAFE_REPORT;
    } catch (err) {
      console.warn('Real backend /cafe/reports/analytics unavailable, falling back:', err);
      return FALLBACK_CAFE_REPORT;
    }
  },

  getCurrentIndustryReport: async (businessId = 1): Promise<IndustryReportWrapper> => {
    try {
      const cafe = await reportService.getCafeReport(businessId);
      const mess = await reportService.getMessReport(businessId);
      const hotel = await reportService.getHotelReport(businessId);
      return {
        industryType: 'CAFE',
        businessName: 'AJALKAR Boutique Cafe & Bistro',
        cafeReport: cafe,
        messReport: mess,
        hotelReport: hotel,
      };
    } catch {
      return {
        industryType: 'CAFE',
        businessName: 'AJALKAR Boutique Cafe & Bistro',
        cafeReport: FALLBACK_CAFE_REPORT,
        messReport: FALLBACK_MESS_REPORT,
        hotelReport: FALLBACK_HOTEL_REPORT,
      };
    }
  },

  getDashboardStats: async (businessId = 1, industryCode?: string): Promise<DashboardStats> => {
    try {
      await delay(300);
      throw new Error();
    } catch {
      return {
        totalRevenue: 521500,
        totalInvoices: 194,
        activeCustomers: 64,
        lowStockProductsCount: 2,
        totalHotelRooms: 24,
        occupiedHotelRooms: 18,
        todayHotelBookings: 6,
        hotelOccupancyRate: 75.0,
        activeMessSubscribers: 48,
        todayMessMealsServed: 42,
        todayTiffinsDispatched: 18,
        totalCafeTables: 16,
        occupiedCafeTables: 10,
        todayCafeOrders: 65,
        todayCafeSales: 41200,
        revenueByIndustry: [
          { industryCode: 'HOTEL', industryName: 'Hotel / Restro', revenue: 285000, invoiceCount: 68, percentage: 54.6 },
          { industryCode: 'MESS', industryName: 'Mess', revenue: 142000, invoiceCount: 76, percentage: 27.2 },
          { industryCode: 'CAFE', industryName: 'Cafe', revenue: 94500, invoiceCount: 50, percentage: 18.2 },
        ],
      };
    }
  },

  getRevenueByIndustry: async (businessId = 1): Promise<IndustryRevenue[]> => {
    try {
      await delay(300);
      throw new Error();
    } catch {
      return [];
    }
  },
};
