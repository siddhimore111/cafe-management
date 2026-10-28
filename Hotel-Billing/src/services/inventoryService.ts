import { delay } from './api';
import { ApiResponse, Product, StockMovement } from '../types';

const FALLBACK_PRODUCTS: Product[] = [
  { id: 1, businessId: 1, name: 'Basmati Rice (50kg Bag)', sku: 'SKU-RICE-01', category: 'Mess Groceries', sellingPrice: 3200, purchasePrice: 2800, stockQuantity: 18, minStockAlert: 5, unit: 'BAGS', active: true },
  { id: 2, businessId: 1, name: 'Fresh Paneer (1kg Block)', sku: 'SKU-DAIRY-01', category: 'Dairy & Kitchen', sellingPrice: 380, purchasePrice: 320, stockQuantity: 25, minStockAlert: 8, unit: 'KG', active: true },
  { id: 3, businessId: 1, name: 'Arabica Coffee Beans (1kg)', sku: 'SKU-COFFEE-01', category: 'Cafe Stock', sellingPrice: 1200, purchasePrice: 950, stockQuantity: 12, minStockAlert: 4, unit: 'KG', active: true },
  { id: 4, businessId: 1, name: 'Toor Dal (30kg Bag)', sku: 'SKU-DAL-01', category: 'Mess Groceries', sellingPrice: 4100, purchasePrice: 3700, stockQuantity: 8, minStockAlert: 3, unit: 'BAGS', active: true },
  { id: 5, businessId: 1, name: 'Cooking Sunflower Oil (15L Tin)', sku: 'SKU-OIL-01', category: 'Cooking Oils', sellingPrice: 2100, purchasePrice: 1850, stockQuantity: 2, minStockAlert: 4, unit: 'TINS', active: true },
];

export const inventoryService = {
  getProducts: async (businessId = 1, category?: string, lowStockOnly?: boolean): Promise<Product[]> => {
    try {
      await delay(300);
      throw new Error();
    } catch {
      return lowStockOnly ? FALLBACK_PRODUCTS.filter(p => p.stockQuantity <= p.minStockAlert) : FALLBACK_PRODUCTS;
    }
  },

  createProduct: async (product: Partial<Product>): Promise<Product> => {
    await delay(300);
    return {} as Product;
  },

  adjustStock: async (payload: { businessId?: number; productId: number; movementType: string; quantity: number; referenceId?: string; notes?: string }): Promise<StockMovement> => {
    await delay(300);
    return {} as StockMovement;
  },

  getMovements: async (businessId = 1): Promise<StockMovement[]> => {
    try {
      await delay(300);
      throw new Error();
    } catch {
      return [];
    }
  },
};
