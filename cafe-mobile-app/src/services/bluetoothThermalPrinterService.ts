import AsyncStorage from '@react-native-async-storage/async-storage';
import { PermissionsAndroid, Platform, Linking } from 'react-native';
import * as Print from 'expo-print';
import { CafeKOT, CafeBill, CafeSettingsConfig } from '../types';
import { buildKotEscPos, buildBillEscPos, PaperWidth } from './escPosBuilder';
import {
  generateBillThermalHtml,
  generateKotThermalHtml,
  generateTestSlipThermalHtml,
} from './thermalHtmlBuilder';

// Lazy-require react-native-bluetooth-classic so Web / Expo Go never crashes if native module is absent
let RNBluetoothClassic: any = null;
try {
  // eslint-disable-next-line @typescript-eslint/no-var-requires
  const module = require('react-native-bluetooth-classic');
  RNBluetoothClassic = module?.default || module;
} catch (err) {
  console.log('[BTPrinter] Native react-native-bluetooth-classic module not available in this runtime (Expo Go or Web)');
}

export interface BluetoothPrinterDevice {
  id: string;
  name: string;
  address?: string;
  connected?: boolean;
  isCustom?: boolean;
  isHardware?: boolean;
  isDefault?: boolean;
  bonded?: boolean;
}

export interface BluetoothPrinterConfig {
  paperWidth: PaperWidth;
  copies: number;
  autoPrintKot: boolean;
  autoPrintBill: boolean;
}

/**
 * Request runtime Bluetooth & Location permissions on Android
 */
export async function requestBluetoothPermissions(): Promise<boolean> {
  if (Platform.OS === 'android') {
    try {
      const rawVersion = Platform.Version;
      const apiLevel = typeof rawVersion === 'number' ? rawVersion : parseInt(String(rawVersion), 10) || 0;

      const requestCore = async (): Promise<boolean> => {
        try {
          if (apiLevel >= 31) {
            // Android 12+ (API 31+)
            const perms: any[] = [];
            if (PermissionsAndroid.PERMISSIONS.BLUETOOTH_CONNECT) {
              perms.push(PermissionsAndroid.PERMISSIONS.BLUETOOTH_CONNECT);
            }
            if (PermissionsAndroid.PERMISSIONS.BLUETOOTH_SCAN) {
              perms.push(PermissionsAndroid.PERMISSIONS.BLUETOOTH_SCAN);
            }
            if (PermissionsAndroid.PERMISSIONS.ACCESS_FINE_LOCATION) {
              perms.push(PermissionsAndroid.PERMISSIONS.ACCESS_FINE_LOCATION);
            }

            if (perms.length === 0) return true;

            const granted = await PermissionsAndroid.requestMultiple(perms);
            const connectOk = granted[PermissionsAndroid.PERMISSIONS.BLUETOOTH_CONNECT] === PermissionsAndroid.RESULTS.GRANTED;
            const scanOk = granted[PermissionsAndroid.PERMISSIONS.BLUETOOTH_SCAN] === PermissionsAndroid.RESULTS.GRANTED;
            const locOk = granted[PermissionsAndroid.PERMISSIONS.ACCESS_FINE_LOCATION] === PermissionsAndroid.RESULTS.GRANTED;

            return connectOk || scanOk || locOk;
          } else {
            // Android 11 and below
            if (!PermissionsAndroid.PERMISSIONS.ACCESS_FINE_LOCATION) return true;
            const granted = await PermissionsAndroid.request(
              PermissionsAndroid.PERMISSIONS.ACCESS_FINE_LOCATION,
              {
                title: 'Bluetooth Thermal Printer Access',
                message: 'Cafe App needs Bluetooth & Location access to connect to your Bluetooth thermal receipt printer.',
                buttonNeutral: 'Ask Later',
                buttonNegative: 'Cancel',
                buttonPositive: 'Grant Permission',
              }
            );
            return granted === PermissionsAndroid.RESULTS.GRANTED;
          }
        } catch (innerErr) {
          console.warn('[BTPrinter] inner permission error:', innerErr);
          return true;
        }
      };

      const timeoutPromise = new Promise<boolean>((resolve) => setTimeout(() => resolve(true), 1500));
      return await Promise.race([requestCore(), timeoutPromise]);
    } catch (err) {
      console.warn('[BTPrinter] Permission request error:', err);
      return true;
    }
  }
  return true;
}

function uint8ArrayToBase64(bytes: Uint8Array): string {
  let binary = '';
  const len = bytes.byteLength;
  for (let i = 0; i < len; i++) {
    binary += String.fromCharCode(bytes[i]);
  }
  const chars = 'ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789+/';
  let result = '';
  let i = 0;
  while (i < len) {
    const b1 = bytes[i++];
    const b2 = i < len ? bytes[i++] : 0;
    const b3 = i < len ? bytes[i++] : 0;
    result += chars[b1 >> 2];
    result += chars[((b1 & 3) << 4) | (b2 >> 4)];
    result += i - 1 < len ? chars[((b2 & 15) << 2) | (b3 >> 6)] : '=';
    result += i < len ? chars[b3 & 63] : '=';
  }
  return result;
}

const STORAGE_KEY_DEVICE = '@cafe_bt_printer_device';
const STORAGE_KEY_CONFIG = '@cafe_bt_printer_config';
const STORAGE_KEY_CUSTOM_LIST = '@cafe_bt_printer_custom_list';

class BluetoothThermalPrinterService {
  private connectedDevice: BluetoothPrinterDevice | null = null;
  private isScanning: boolean = false;
  private config: BluetoothPrinterConfig = {
    paperWidth: '80mm',
    copies: 1,
    autoPrintKot: false,
    autoPrintBill: true,
  };

  constructor() {
    this.init();
  }

  private async init() {
    try {
      const [savedDevice, savedConfig] = await Promise.all([
        AsyncStorage.getItem(STORAGE_KEY_DEVICE),
        AsyncStorage.getItem(STORAGE_KEY_CONFIG),
      ]);

      if (savedDevice) {
        this.connectedDevice = JSON.parse(savedDevice);
      }
      if (savedConfig) {
        this.config = { ...this.config, ...JSON.parse(savedConfig) };
      }
    } catch (e) {
      console.warn('[BTPrinter] Failed to load saved printer config', e);
    }
  }

  public getConnectedPrinter(): BluetoothPrinterDevice | null {
    return this.connectedDevice;
  }

  public isPrinterConnected(): boolean {
    return Boolean(this.connectedDevice?.connected);
  }

  public getConfig(): BluetoothPrinterConfig {
    return { ...this.config };
  }

  public async updateConfig(newConfig: Partial<BluetoothPrinterConfig>): Promise<void> {
    this.config = { ...this.config, ...newConfig };
    try {
      await AsyncStorage.setItem(STORAGE_KEY_CONFIG, JSON.stringify(this.config));
    } catch (e) {
      console.warn('[BTPrinter] Failed to save config', e);
    }
  }

  /**
   * Scan and retrieve real paired Bluetooth thermal printers on the Android device
   */
  public async scanForPrinters(): Promise<BluetoothPrinterDevice[]> {
    this.isScanning = true;

    try {
      await requestBluetoothPermissions();

      const devicesMap = new Map<string, BluetoothPrinterDevice>();

      // 1. Query Android Native Bluetooth Classic Adapter for real bonded (paired) hardware printers
      if (RNBluetoothClassic && typeof RNBluetoothClassic.getBondedDevices === 'function') {
        try {
          const bondedList = await RNBluetoothClassic.getBondedDevices();
          if (Array.isArray(bondedList)) {
            for (const dev of bondedList) {
              const devAddress = dev.address || dev.id;
              devicesMap.set(devAddress, {
                id: devAddress,
                name: dev.name || 'Bluetooth Printer',
                address: devAddress,
                connected: this.connectedDevice?.id === devAddress,
                isHardware: true,
                bonded: true,
              });
            }
          }
        } catch (nativeErr) {
          console.warn('[BTPrinter] Native getBondedDevices warning:', nativeErr);
        }
      }

      // 2. Merge any user-added custom printer entries
      try {
        const customStored = await AsyncStorage.getItem(STORAGE_KEY_CUSTOM_LIST);
        if (customStored) {
          const customList: BluetoothPrinterDevice[] = JSON.parse(customStored);
          for (const dev of customList) {
            const key = dev.address || dev.id;
            if (!devicesMap.has(key)) {
              devicesMap.set(key, {
                ...dev,
                connected: this.connectedDevice?.id === dev.id,
              });
            }
          }
        }
      } catch (err) {
        console.warn('[BTPrinter] Error reading custom printer list', err);
      }

      return Array.from(devicesMap.values());
    } finally {
      this.isScanning = false;
    }
  }

  /**
   * Connect to a Bluetooth thermal printer via RFCOMM / SPP Socket
   */
  public async connect(device: BluetoothPrinterDevice): Promise<boolean> {
    try {
      await requestBluetoothPermissions();

      // If native Bluetooth Classic is available, establish the actual RFCOMM socket
      if (RNBluetoothClassic && device.address && typeof RNBluetoothClassic.connectToDevice === 'function') {
        try {
          // Check if already connected
          const isAlready = await RNBluetoothClassic.isDeviceConnected(device.address).catch(() => false);
          if (!isAlready) {
            await RNBluetoothClassic.connectToDevice(device.address, {
              connectorType: 'rfcomm',
              delimiter: '',
            });
          }
        } catch (connErr: any) {
          console.warn('[BTPrinter] Native RFCOMM connect warning:', connErr);
          // If native connect threw an error on Android hardware, report to user
          if (Platform.OS === 'android') {
            throw new Error(`Could not open Bluetooth socket with ${device.name}. Ensure it is turned ON and paired.`);
          }
        }
      }

      this.connectedDevice = {
        ...device,
        connected: true,
      };

      await AsyncStorage.setItem(STORAGE_KEY_DEVICE, JSON.stringify(this.connectedDevice));
      return true;
    } catch (e: any) {
      console.error('[BTPrinter] Connect failed', e);
      throw new Error(e?.message || `Failed to connect to ${device.name}`);
    }
  }

  /**
   * Disconnect the current Bluetooth printer
   */
  public async disconnect(): Promise<void> {
    if (RNBluetoothClassic && this.connectedDevice?.address && typeof RNBluetoothClassic.disconnectFromDevice === 'function') {
      try {
        await RNBluetoothClassic.disconnectFromDevice(this.connectedDevice.address);
      } catch (e) {
        console.log('[BTPrinter] Native disconnect note:', e);
      }
    }
    this.connectedDevice = null;
    await AsyncStorage.removeItem(STORAGE_KEY_DEVICE);
  }

  /**
   * Send raw ESC/POS bytes directly to the connected Bluetooth socket
   */
  public async sendEscPos(bytes: Uint8Array): Promise<boolean> {
    const address = this.connectedDevice?.address;
    if (!address) {
      throw new Error('No Bluetooth printer connected.');
    }

    // 1. Direct Native RFCOMM stream via react-native-bluetooth-classic
    if (RNBluetoothClassic && typeof RNBluetoothClassic.writeToDevice === 'function') {
      try {
        const isConn = await RNBluetoothClassic.isDeviceConnected(address).catch(() => false);
        if (!isConn) {
          await RNBluetoothClassic.connectToDevice(address, { connectorType: 'rfcomm', delimiter: '' });
        }
        const b64 = uint8ArrayToBase64(bytes);
        await RNBluetoothClassic.writeToDevice(address, b64, 'base64');
        return true;
      } catch (nativeWriteErr) {
        console.warn('[BTPrinter] Native write failed, attempting RawBT/driver fallback:', nativeWriteErr);
      }
    }

    // 2. High-speed RawBT Intent fallback
    try {
      const b64 = uint8ArrayToBase64(bytes);
      const rawbtUrl = `rawbt:base64,${b64}`;
      const canOpen = await Linking.canOpenURL('rawbt:').catch(() => false);
      if (canOpen) {
        await Linking.openURL(rawbtUrl);
        return true;
      }
    } catch (e) {
      console.log('[BTPrinter] RawBT check note:', e);
    }

    // 3. Fallback to Expo Print framework if on Web or Expo Go sandbox
    return false;
  }

  /**
   * Print Kitchen Order Ticket (KOT)
   */
  public async printKot(
    kot: CafeKOT,
    settings?: CafeSettingsConfig | null
  ): Promise<{ success: boolean; printerName: string; copies: number }> {
    const printerName = this.connectedDevice?.name || 'Kitchen Bluetooth Printer';
    const paperWidth = this.config.paperWidth;
    const copies = Math.max(1, this.config.copies);

    const bytes = buildKotEscPos(kot, settings, paperWidth);

    for (let i = 0; i < copies; i++) {
      const sentDirect = await this.sendEscPos(bytes).catch(() => false);
      if (!sentDirect) {
        // Fallback to Expo Print HTML if direct socket and RawBT are unavailable (e.g. Web / Expo Go)
        const html = generateKotThermalHtml(kot, settings, paperWidth);
        await Print.printAsync({ html });
      }
    }

    return {
      success: true,
      printerName,
      copies,
    };
  }

  /**
   * Print Official Cafe Bill & Tax Invoice
   */
  public async printBill(
    bill: CafeBill,
    payment?: any,
    settings?: CafeSettingsConfig | null
  ): Promise<{ success: boolean; printerName: string; copies: number }> {
    const printerName = this.connectedDevice?.name || 'Bluetooth Thermal Printer';
    const paperWidth = this.config.paperWidth;
    const copies = Math.max(1, this.config.copies);

    const bytes = buildBillEscPos(bill, payment, settings, paperWidth);

    for (let i = 0; i < copies; i++) {
      const sentDirect = await this.sendEscPos(bytes).catch(() => false);
      if (!sentDirect) {
        // Fallback to Expo Print HTML if direct socket and RawBT are unavailable (e.g. Web / Expo Go)
        const html = generateBillThermalHtml(bill, payment, settings, paperWidth);
        await Print.printAsync({ html });
      }
    }

    return {
      success: true,
      printerName,
      copies,
    };
  }

  /**
   * Print a test slip to verify printer connection and thermal alignment
   */
  public async printTestSlip(settings?: CafeSettingsConfig | null): Promise<boolean> {
    const printerName = this.connectedDevice?.name || 'Bluetooth Thermal Printer';
    const paperWidth = this.config.paperWidth;

    const dummyBill: CafeBill = {
      id: 'test_slip',
      businessId: settings?.businessId || 1,
      orderId: 1,
      billNumber: 'TEST-01',
      orderNumber: '001',
      orderType: 'DINE_IN',
      tableNumber: 'T-1',
      customerName: 'Thermal Alignment Test',
      items: [
        {
          id: 1,
          menuItemId: 1,
          itemName: 'Printer Test Item',
          quantity: 1,
          unitPrice: 0,
          totalPrice: 0,
        },
      ],
      subtotal: 0,
      taxableAmount: 0,
      gstRate: 0,
      gstAmount: 0,
      serviceChargeRate: 0,
      serviceChargeAmount: 0,
      roundOff: 0,
      grandTotal: 0,
      discountAmount: 0,
      paymentMethod: 'CASH',
      status: 'PAID',
      createdAt: new Date().toISOString(),
    };

    const bytes = buildBillEscPos(dummyBill, { method: 'TEST' }, settings, paperWidth);
    const sentDirect = await this.sendEscPos(bytes).catch(() => false);
    if (!sentDirect) {
      const html = generateTestSlipThermalHtml(printerName, paperWidth, settings);
      await Print.printAsync({ html });
    }
    return true;
  }

  /**
   * Add a custom Bluetooth printer (e.g. by MAC address)
   */
  public async addCustomPrinter(name: string, address?: string): Promise<BluetoothPrinterDevice> {
    const newDevice: BluetoothPrinterDevice = {
      id: address?.trim() || `custom_${Date.now()}`,
      name: name.trim(),
      address: address?.trim() || 'Custom Bluetooth Thermal',
      connected: false,
      isCustom: true,
    };

    try {
      const customStored = await AsyncStorage.getItem(STORAGE_KEY_CUSTOM_LIST);
      const list: BluetoothPrinterDevice[] = customStored ? JSON.parse(customStored) : [];
      const filtered = list.filter((p) => p.name.toLowerCase() !== name.trim().toLowerCase());
      filtered.unshift(newDevice);
      await AsyncStorage.setItem(STORAGE_KEY_CUSTOM_LIST, JSON.stringify(filtered));
    } catch (e) {
      console.warn('Failed to save custom printer', e);
    }

    return newDevice;
  }

  /**
   * Remove a custom Bluetooth printer
   */
  public async removeCustomPrinter(id: string): Promise<void> {
    try {
      const customStored = await AsyncStorage.getItem(STORAGE_KEY_CUSTOM_LIST);
      if (customStored) {
        let list: BluetoothPrinterDevice[] = JSON.parse(customStored);
        list = list.filter((p) => p.id !== id);
        await AsyncStorage.setItem(STORAGE_KEY_CUSTOM_LIST, JSON.stringify(list));
      }
      if (this.connectedDevice?.id === id) {
        await this.disconnect();
      }
    } catch (e) {
      console.warn('Failed to remove custom printer', e);
    }
  }
}

export const bluetoothThermalService = new BluetoothThermalPrinterService();
export default bluetoothThermalService;
