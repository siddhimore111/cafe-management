import { delay } from './api';
import { ApiResponse, Supplier } from '../types';

const FALLBACK_SUPPLIERS: Supplier[] = [
  { id: 1, businessId: 1, name: 'Kisan Agro Traders', company: 'Kisan Agro Products Pvt Ltd', phone: '9822114455', email: 'sales@kisanagro.com', address: 'Market Yard Gate 4, Gultekdi, Pune', gstNumber: '27AABCK1234F1Z5' },
  { id: 2, businessId: 1, name: 'Amul Dairy Distributors', company: 'Amul Milk & Dairy Supplies', phone: '9866778899', email: 'orders@amulpune.com', address: 'Swargate Industrial Estate, Pune', gstNumber: '27AABCA5678G2Z1' },
  { id: 3, businessId: 1, name: 'Lavazza & Coffee Craft Co', company: 'Coffee Craft Roasters', phone: '9844001122', email: 'supply@coffeecraft.in', address: 'Bandra West, Mumbai', gstNumber: '27AABCC9012H3Z8' },
];

export const supplierService = {
  getSuppliers: async (businessId = 1): Promise<Supplier[]> => {
    try {
      await delay(300);
      throw new Error();
    } catch {
      return FALLBACK_SUPPLIERS;
    }
  },

  createSupplier: async (supplier: Partial<Supplier>): Promise<Supplier> => {
    await delay(300);
    return {} as Supplier;
  },
};
