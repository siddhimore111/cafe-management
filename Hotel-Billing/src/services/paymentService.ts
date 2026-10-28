import { delay } from './api';
import { ApiResponse, Payment } from '../types';

const FALLBACK_PAYMENTS: Payment[] = [
  { id: 1, businessId: 1, invoiceId: 1, invoiceNumber: 'INV-2026-0801', customerId: 1, customerName: 'Amit Deshmukh', amount: 3780, paymentMethod: 'UPI', transactionRef: 'UPI/2026/89412', paymentDate: '2026-08-12', status: 'SUCCESS' },
  { id: 2, businessId: 1, invoiceId: 2, invoiceNumber: 'INV-2026-0802', customerId: 3, customerName: 'Vikram Mehta', amount: 5992, paymentMethod: 'CREDIT_CARD', transactionRef: 'TXN/CARD/45129', paymentDate: '2026-08-14', status: 'SUCCESS' },
  { id: 3, businessId: 1, invoiceId: 3, invoiceNumber: 'INV-2026-0803', customerId: 4, customerName: 'Pooja Nair', amount: 703.5, paymentMethod: 'CASH', transactionRef: 'POS-CASH-8812', paymentDate: '2026-08-16', status: 'SUCCESS' },
];

export const paymentService = {
  getPayments: async (businessId = 1, industryCode?: string): Promise<Payment[]> => {
    try {
      await delay(300);
      throw new Error();
    } catch {
      return FALLBACK_PAYMENTS;
    }
  },

  recordPayment: async (payload: Partial<Payment>): Promise<Payment> => {
    await delay(300);
    return {} as Payment;
  },
};
