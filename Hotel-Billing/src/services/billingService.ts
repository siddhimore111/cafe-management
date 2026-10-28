import { delay } from './api';
import { ApiResponse, Invoice } from '../types';

const FALLBACK_INVOICES: Invoice[] = [
  {
    id: 1,
    businessId: 1,
    industryId: 2,
    industryCode: 'MESS',
    industryName: 'Mess',
    customerName: 'Amit Deshmukh',
    invoiceNumber: 'INV-2026-0801',
    subtotal: 3600,
    taxAmount: 180,
    discountAmount: 0,
    grandTotal: 3780,
    paidAmount: 3780,
    status: 'PAID',
    paymentMode: 'UPI',
    dueDate: '2026-08-12',
    items: [{ id: 1, description: 'Monthly Executive Mess Plan', quantity: 1, unitPrice: 3600, taxRate: 5, totalPrice: 3780 }],
    createdAt: '2026-08-12T10:00:00',
  },
  {
    id: 2,
    businessId: 1,
    industryId: 1,
    industryCode: 'HOTEL',
    industryName: 'Hotel / Restro',
    customerName: 'Vikram Mehta',
    invoiceNumber: 'INV-2026-0802',
    subtotal: 5600,
    taxAmount: 672,
    discountAmount: 280,
    grandTotal: 5992,
    paidAmount: 5992,
    status: 'PAID',
    paymentMode: 'CREDIT_CARD',
    dueDate: '2026-08-14',
    items: [{ id: 2, description: 'Deluxe King AC (2 Nights)', quantity: 2, unitPrice: 2800, taxRate: 12, totalPrice: 5992 }],
    createdAt: '2026-08-14T11:30:00',
  },
  {
    id: 3,
    businessId: 1,
    industryId: 3,
    industryCode: 'CAFE',
    industryName: 'Cafe',
    customerName: 'Pooja Nair',
    invoiceNumber: 'INV-2026-0803',
    subtotal: 670,
    taxAmount: 33.5,
    discountAmount: 0,
    grandTotal: 703.5,
    paidAmount: 703.5,
    status: 'PAID',
    paymentMode: 'CASH',
    dueDate: '2026-08-16',
    items: [
      { id: 3, description: 'Hazelnut Cold Coffee', quantity: 2, unitPrice: 180, taxRate: 5, totalPrice: 378 },
      { id: 4, description: 'Paneer Tikka Grilled Sandwich', quantity: 2, unitPrice: 155, taxRate: 5, totalPrice: 325.5 },
    ],
    createdAt: '2026-08-16T17:45:00',
  },
];

export const billingService = {
  getInvoices: async (businessId = 1, industryCode?: string, status?: string): Promise<Invoice[]> => {
    try {
      await delay(300);
      throw new Error();
    } catch {
      return industryCode ? FALLBACK_INVOICES.filter(i => i.industryCode === industryCode) : FALLBACK_INVOICES;
    }
  },

  getInvoiceById: async (id: number): Promise<Invoice> => {
    try {
      await delay(300);
      throw new Error();
    } catch {
      return FALLBACK_INVOICES[0];
    }
  },

  createInvoice: async (invoicePayload: any): Promise<Invoice> => {
    await delay(300);
    return {} as Invoice;
  },
};
