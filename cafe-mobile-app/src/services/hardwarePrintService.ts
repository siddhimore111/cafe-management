import apiClient from './apiClient';
import { CafePrinterDevice, HardwarePrintOptions, HardwarePrintResponse } from '../types';

/**
 * Fetch all installed physical and system printers recognized by the host OS via backend.
 */
export const getHardwarePrinters = async (): Promise<CafePrinterDevice[]> => {
  try {
    const res = await apiClient.get<CafePrinterDevice[]>('/cafe/hardware/printers');
    return res.data || [];
  } catch (error) {
    console.warn('Failed to query hardware printers from backend:', error);
    return [];
  }
};

/**
 * Trigger an instant hardware print test slip.
 */
export const triggerHardwareTestPrint = async (
  options?: HardwarePrintOptions,
  businessId = 1
): Promise<HardwarePrintResponse> => {
  const res = await apiClient.post<HardwarePrintResponse>(
    '/cafe/hardware/test-print',
    options || {},
    { params: { businessId } }
  );
  return res.data;
};

/**
 * Print official tax invoice / bill directly to thermal receipt printer via backend hardware spooler.
 */
export const printBillHardware = async (
  billId: string,
  options?: HardwarePrintOptions,
  businessId = 1
): Promise<HardwarePrintResponse> => {
  const res = await apiClient.post<HardwarePrintResponse>(
    `/cafe/hardware/print/bill/${billId}`,
    options || {},
    { params: { businessId } }
  );
  return res.data;
};

/**
 * Print Kitchen Order Ticket (KOT) directly to the thermal kitchen printer by Order ID via backend hardware spooler.
 */
export const printKotHardware = async (
  orderId: number | string,
  options?: HardwarePrintOptions,
  businessId = 1
): Promise<HardwarePrintResponse> => {
  const res = await apiClient.post<HardwarePrintResponse>(
    `/cafe/hardware/print/kot/${orderId}`,
    options || {},
    { params: { businessId } }
  );
  return res.data;
};

export const hardwarePrintService = {
  getPrinters: getHardwarePrinters,
  testPrint: triggerHardwareTestPrint,
  printBill: printBillHardware,
  printKot: printKotHardware,
};

export default hardwarePrintService;
