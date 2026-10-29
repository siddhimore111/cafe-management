import api from './api';

export interface CafePrinterDevice {
  name: string;
  isDefault: boolean;
  status: 'READY' | 'ONLINE' | 'OFFLINE' | string;
  portName?: string;
  description?: string;
  isThermalCandidate?: boolean;
}

export interface HardwarePrintOptions {
  printerName?: string;
  copies?: number;
  paperWidth?: '80mm' | '58mm';
  cutPaper?: boolean;
  openCashDrawer?: boolean;
  kotId?: string;
  kotNumber?: string;
}

export interface HardwarePrintResponse {
  success: boolean;
  printerUsed: string;
  message: string;
  jobId?: string;
  timestamp?: string;
}

/**
 * Fetch all installed physical and system printers recognized by the host OS.
 */
export const getHardwarePrinters = async (): Promise<CafePrinterDevice[]> => {
  try {
    const res = await api.get<CafePrinterDevice[]>('/cafe/hardware/printers');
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
  options?: HardwarePrintOptions
): Promise<HardwarePrintResponse> => {
  const res = await api.post<HardwarePrintResponse>('/cafe/hardware/test-print', options || {});
  return res.data;
};

/**
 * Print official tax invoice / bill directly to thermal receipt printer.
 */
export const printBillHardware = async (
  billId: string,
  options?: HardwarePrintOptions
): Promise<HardwarePrintResponse> => {
  const res = await api.post<HardwarePrintResponse>(`/cafe/hardware/print/bill/${billId}`, options || {});
  return res.data;
};

/**
 * Print Kitchen Order Ticket (KOT) directly to the thermal kitchen printer by Order ID.
 */
export const printKotHardware = async (
  orderId: number | string,
  options?: HardwarePrintOptions
): Promise<HardwarePrintResponse> => {
  const res = await api.post<HardwarePrintResponse>(`/cafe/hardware/print/kot/${orderId}`, options || {});
  return res.data;
};

/**
 * Print a specific Kitchen Order Ticket (KOT) directly to the thermal kitchen printer by KOT ID.
 */
export const printKotTicketHardware = async (
  kotId: string,
  options?: HardwarePrintOptions
): Promise<HardwarePrintResponse> => {
  const res = await api.post<HardwarePrintResponse>(`/cafe/hardware/print/kot-ticket/${kotId}`, options || {});
  return res.data;
};

/**
 * Send an ESC/POS pulse to open / kick the connected cash drawer solenoid without paper printing.
 */
export const kickCashDrawerHardware = async (
  options?: HardwarePrintOptions
): Promise<HardwarePrintResponse> => {
  const res = await api.post<HardwarePrintResponse>('/cafe/hardware/kick-drawer', options || {});
  return res.data;
};
