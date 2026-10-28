import { delay } from './api';
import { ApiResponse, MessPlan, MessCustomer, MessMenu, MessAttendance, MessOrder } from '../types';

const FALLBACK_PLANS: MessPlan[] = [
  {
    id: 1,
    businessId: 1,
    planName: 'Monthly Executive (Lunch + Dinner)',
    planType: 'MONTHLY',
    mealsIncluded: 'LUNCH, DINNER',
    price: 3600,
    validityDays: 30,
    totalMealsCount: 60,
    description: 'Unlimited pure veg/non-veg buffet dining with dessert on Sundays',
    active: true,
  },
  {
    id: 2,
    businessId: 1,
    planName: 'Student Saver (Lunch Only)',
    planType: 'MONTHLY',
    mealsIncluded: 'LUNCH_ONLY',
    price: 2200,
    validityDays: 30,
    totalMealsCount: 30,
    description: 'Daily lunch meal pass for students and college interns',
    active: true,
  },
  {
    id: 3,
    businessId: 1,
    planName: 'Daily Tiffin Doorstep Delivery',
    planType: 'TIFFIN_ONLY',
    mealsIncluded: 'LUNCH_ONLY',
    price: 2550,
    validityDays: 30,
    totalMealsCount: 26,
    description: 'Fresh hot insulated tiffin delivered to office or home doorstep',
    active: true,
  },
];

const FALLBACK_CUSTOMERS: MessCustomer[] = [
  {
    id: 1,
    businessId: 1,
    planId: 1,
    planName: 'Monthly Executive (Lunch + Dinner)',
    fullName: 'Amit Deshmukh',
    phone: '9823123456',
    email: 'amit.d@example.com',
    joinDate: '2026-08-12',
    endDate: '2026-09-11',
    remainingMeals: 52,
    tiffinEnabled: false,
    deliveryAddress: null as any,
    tiffinSlot: null as any,
    status: 'ACTIVE',
  },
  {
    id: 2,
    businessId: 1,
    planId: 3,
    planName: 'Daily Tiffin Doorstep Delivery',
    fullName: 'Sneha Kulkarni',
    phone: '9860123987',
    email: 'sneha.k@example.com',
    joinDate: '2026-08-15',
    endDate: '2026-09-14',
    remainingMeals: 24,
    tiffinEnabled: true,
    deliveryAddress: 'Tech Park Phase 1, Hinjawadi',
    tiffinSlot: 'LUNCH_ONLY',
    status: 'ACTIVE',
  },
  {
    id: 3,
    businessId: 1,
    planId: 1,
    planName: 'Monthly Executive (Lunch + Dinner)',
    fullName: 'Rahul Patil',
    phone: '9822456789',
    email: 'rahul.p@example.com',
    joinDate: '2026-08-10',
    endDate: '2026-09-09',
    remainingMeals: 48,
    tiffinEnabled: false,
    deliveryAddress: null as any,
    tiffinSlot: null as any,
    status: 'ACTIVE',
  },
];

const FALLBACK_MENU: MessMenu[] = [
  { id: 1, businessId: 1, dayOfWeek: 'MONDAY', mealTime: 'LUNCH', itemsDescription: 'Paneer Butter Masala, Dal Tadka, Chapati, Jeera Rice, Salad', special: false },
  { id: 2, businessId: 1, dayOfWeek: 'MONDAY', mealTime: 'DINNER', itemsDescription: 'Aloo Gobi, Yellow Dal, Phulka Roti, Steamed Rice, Buttermilk', special: false },
  { id: 3, businessId: 1, dayOfWeek: 'TUESDAY', mealTime: 'LUNCH', itemsDescription: 'Veg Kolhapuri, Dal Fry, Roti, Rice, Gulab Jamun', special: false },
  { id: 4, businessId: 1, dayOfWeek: 'TUESDAY', mealTime: 'DINNER', itemsDescription: 'Mix Veg Curry, Dal Makhani, Paratha, Steamed Rice', special: false },
  { id: 5, businessId: 1, dayOfWeek: 'WEDNESDAY', mealTime: 'LUNCH', itemsDescription: 'Chole Masala, Bhature, Jeera Rice, Raita, Pickle', special: false },
  { id: 6, businessId: 1, dayOfWeek: 'WEDNESDAY', mealTime: 'DINNER', itemsDescription: 'Baingan Bharta, Tawa Roti, Rice, Curd', special: false },
  { id: 7, businessId: 1, dayOfWeek: 'THURSDAY', mealTime: 'LUNCH', itemsDescription: 'Palak Paneer, Moong Dal, Chapati, Peas Pulao', special: false },
  { id: 8, businessId: 1, dayOfWeek: 'THURSDAY', mealTime: 'DINNER', itemsDescription: 'Kadhi Pakora, Khichdi, Papad, Pickle', special: false },
  { id: 9, businessId: 1, dayOfWeek: 'FRIDAY', mealTime: 'LUNCH', itemsDescription: 'Rajma Masala, Steamed Rice, Roti, Salad', special: false },
  { id: 10, businessId: 1, dayOfWeek: 'FRIDAY', mealTime: 'DINNER', itemsDescription: 'Bhindi Fry, Dal Fry, Phulka, Rice, Kheer', special: false },
  { id: 11, businessId: 1, dayOfWeek: 'SATURDAY', mealTime: 'LUNCH', itemsDescription: 'Mushroom Masala, Dal Tadka, Butter Naan, Rice', special: false },
  { id: 12, businessId: 1, dayOfWeek: 'SATURDAY', mealTime: 'DINNER', itemsDescription: 'Matar Paneer, Roti, Pulao, Curd', special: false },
  { id: 13, businessId: 1, dayOfWeek: 'SUNDAY', mealTime: 'LUNCH', itemsDescription: 'Shahi Paneer / Chicken Sukka, Biryani, Raita, Sweet Gulab Jamun', special: true },
  { id: 14, businessId: 1, dayOfWeek: 'SUNDAY', mealTime: 'DINNER', itemsDescription: 'Special Pav Bhaji & Pulao Buffet', special: true },
];

export const messService = {
  isBackendConnected: false,
  moduleStatus: 'PROTOTYPE_PREVIEW' as const,

  getPlans: async (businessId = 1): Promise<MessPlan[]> => {
    await delay(100);
    return FALLBACK_PLANS;
  },

  createPlan: async (plan: Partial<MessPlan>): Promise<MessPlan> => {
    await delay(100);
    throw new Error('Mess Plan backend API is not yet connected in this release. Database persistence is unavailable.');
  },

  getCustomers: async (businessId = 1, status?: string, tiffinOnly?: boolean): Promise<MessCustomer[]> => {
    await delay(100);
    return tiffinOnly ? FALLBACK_CUSTOMERS.filter(c => c.tiffinEnabled) : FALLBACK_CUSTOMERS;
  },

  subscribe: async (payload: any): Promise<MessCustomer> => {
    await delay(100);
    throw new Error('Mess Customer subscription backend API is not yet connected in this release.');
  },

  updateCustomerStatus: async (id: number, status: string): Promise<MessCustomer> => {
    await delay(100);
    throw new Error('Mess Customer status backend API is not yet connected in this release.');
  },

  getWeeklyMenu: async (businessId = 1): Promise<MessMenu[]> => {
    await delay(100);
    return FALLBACK_MENU;
  },

  saveMenuItem: async (item: Partial<MessMenu>): Promise<MessMenu> => {
    await delay(100);
    throw new Error('Mess Weekly Menu backend API is not yet connected in this release.');
  },

  getAttendance: async (businessId = 1, date?: string): Promise<MessAttendance[]> => {
    await delay(100);
    return [
      { id: 1, businessId: 1, customerId: 1, customerName: 'Amit Deshmukh', customerPhone: '9823123456', attendanceDate: date || new Date().toISOString().split('T')[0], mealTime: 'LUNCH', status: 'PRESENT', createdAt: '2026-08-17T12:30:00' },
      { id: 2, businessId: 1, customerId: 2, customerName: 'Sneha Kulkarni', customerPhone: '9860123987', attendanceDate: date || new Date().toISOString().split('T')[0], mealTime: 'LUNCH', status: 'PACKED_TIFFIN', createdAt: '2026-08-17T12:45:00' },
    ];
  },

  markAttendance: async (payload: { customerId: number; mealTime: string; status?: string; businessId?: number; attendanceDate?: string }): Promise<MessAttendance> => {
    await delay(100);
    throw new Error('Mess Attendance backend API is not yet connected in this release.');
  },

  getOrders: async (businessId = 1, deliveryStatus?: string): Promise<MessOrder[]> => {
    await delay(100);
    return [];
  },

  updateOrderStatus: async (id: number, status: string): Promise<MessOrder> => {
    await delay(100);
    throw new Error('Mess Order delivery backend API is not yet connected in this release.');
  },
};
