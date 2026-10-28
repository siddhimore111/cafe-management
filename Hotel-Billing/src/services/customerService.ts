import { delay } from './api';
import { ApiResponse, Customer } from '../types';

const FALLBACK_CUSTOMERS: Customer[] = [
  { id: 1, businessId: 1, name: 'Amit Deshmukh', phone: '9823123456', email: 'amit.d@example.com', address: 'Flat 402, Shivajinagar, Pune', balance: 0, loyaltyPoints: 120 },
  { id: 2, businessId: 1, name: 'Sneha Kulkarni', phone: '9860123987', email: 'sneha.k@example.com', address: 'Tech Park Phase 1, Hinjawadi', balance: 0, loyaltyPoints: 85 },
  { id: 3, businessId: 1, name: 'Vikram Mehta', phone: '9822011223', email: 'vikram.m@example.com', address: 'Malabar Hill, Mumbai', balance: 0, loyaltyPoints: 240 },
  { id: 4, businessId: 1, name: 'Pooja Nair', phone: '9845012390', email: 'pooja.n@example.com', address: 'Koregaon Park, Pune', balance: 0, loyaltyPoints: 65 },
];

export const customerService = {
  getCustomers: async (businessId = 1, search?: string): Promise<Customer[]> => {
    try {
      await delay(300);
      throw new Error();
    } catch {
      return FALLBACK_CUSTOMERS;
    }
  },

  createCustomer: async (customer: Partial<Customer>): Promise<Customer> => {
    await delay(300);
    return {} as Customer;
  },
};
