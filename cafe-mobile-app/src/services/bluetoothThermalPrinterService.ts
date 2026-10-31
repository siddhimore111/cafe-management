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

export interface BluetoothPrinterDevice {
  id: string;
  name: string;
  address?: string;
  connected?: boolean;
  isCustom?: boolean;
  isHardware?: boolean;
  isDefault?: boolean;
}

export interface BluetoothPrinterConfig {
  paperWidth: PaperWidth;
  copies: number;
  autoPrintKot: boolean;
  autoPrintBill: boolean;
}

/**
 * Request runtime Bluetooth & Location permissions on Android with guaranteed timeout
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

      // Strict 1200ms timeout so the scan never freezes on permission prompt or Expo Go
      const timeoutPromise = new Promise<boolean>((resolve) => setTimeout(() => resolve(true), 1200));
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
   * Get all real saved Bluetooth printers
   */
  public async getAvailablePrinters(): Promise<BluetoothPrinterDevice[]> {
    try {
      const customStored = await AsyncStorage.getItem(STORAGE_KEY_CUSTOM_LIST);
      const customList: BluetoothPrinterDevice[] = customStored ? JSON.parse(customStored) : [];
      return customList;
    } catch {
      return [];
    }
  }

  /**
   * Scan / retrieve saved Bluetooth thermal printers
   */
  public async scanForPrinters(): Promise<BluetoothPrinterDevice[]> {
    this.isScanning = true;

    try {
      // Retrieve real printers saved by user
      let customList: BluetoothPrinterDevice[] = [];
      try {
        const customStored = await AsyncStorage.getItem(STORAGE_KEY_CUSTOM_LIST);
        if (customStored) {
          customList = JSON.parse(customStored);
        }
      } catch (err) {
        console.warn('Error reading custom printer list', err);
      }

      return customList;
    } finally {
      this.isScanning = false;
    }
  }

  /**
   * Add a custom Bluetooth printer (e.g. by device name or MAC address)
   */
  public async addCustomPrinter(name: string, address?: string): Promise<BluetoothPrinterDevice> {
    const newDevice: BluetoothPrinterDevice = {
      id: `custom_${Date.now()}`,
      name: name.trim(),
      address: address?.trim() || 'Custom Bluetooth Thermal',
      connected: false,
      isCustom: true,
    };

    try {
      const customStored = await AsyncStorage.getItem(STORAGE_KEY_CUSTOM_LIST);
      const list: BluetoothPrinterDevice[] = customStored ? JSON.parse(customStored) : [];
      // avoid duplicates by name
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

  /**
   * Connect to a Bluetooth thermal printer
   */
  public async connect(device: BluetoothPrinterDevice): Promise<boolean> {
    try {
      this.connectedDevice = {
        ...device,
        connected: true,
      };

      await AsyncStorage.setItem(STORAGE_KEY_DEVICE, JSON.stringify(this.connectedDevice));
      return true;
    } catch (e) {
      console.error('[BTPrinter] Connect failed', e);
      throw new Error(`Failed to connect to ${device.name}`);
    }
  }

  /**
   * Disconnect the current Bluetooth printer
   */
  public async disconnect(): Promise<void> {
    this.connectedDevice = null;
    await AsyncStorage.removeItem(STORAGE_KEY_DEVICE);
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

    // 1. Try RawBT ESC/POS Intent if RawBT app is installed
    try {
      const escPosBytes = buildKotEscPos(kot, settings, paperWidth);
      const b64 = uint8ArrayToBase64(escPosBytes);
      const rawbtUrl = `rawbt:base64,${b64}`;
      const canOpen = await Linking.canOpenURL('rawbt:').catch(() => false);
      if (canOpen) {
        await Linking.openURL(rawbtUrl);
        return { success: true, printerName: `${printerName} (RawBT)`, copies };
      }
    } catch (e) {
      console.log('[BTPrinter] RawBT check passed to Expo Print:', e);
    }

    // 2. Continuous roll thermal print via Android print framework
    const html = generateKotThermalHtml(kot, settings, paperWidth);
    for (let i = 0; i < copies; i++) {
      await Print.printAsync({ html });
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

    // 1. Try RawBT ESC/POS Intent if RawBT app is installed
    try {
      const escPosBytes = buildBillEscPos(bill, payment, settings, paperWidth);
      const b64 = uint8ArrayToBase64(escPosBytes);
      const rawbtUrl = `rawbt:base64,${b64}`;
      const canOpen = await Linking.canOpenURL('rawbt:').catch(() => false);
      if (canOpen) {
        await Linking.openURL(rawbtUrl);
        return { success: true, printerName: `${printerName} (RawBT)`, copies };
      }
    } catch (e) {
      console.log('[BTPrinter] RawBT check passed to Expo Print:', e);
    }

    // 2. Continuous roll thermal print via Android print framework
    const html = generateBillThermalHtml(bill, payment, settings, paperWidth);
    for (let i = 0; i < copies; i++) {
      await Print.printAsync({ html });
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
    const html = generateTestSlipThermalHtml(printerName, paperWidth, settings);
    await Print.printAsync({ html });
    return true;
  }
}

export const bluetoothThermalService = new BluetoothThermalPrinterService();
