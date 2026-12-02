import AsyncStorage from '@react-native-async-storage/async-storage';
import * as Print from 'expo-print';
import { Linking, Alert } from 'react-native';
import {
  bluetoothThermalService,
  BluetoothPrinterDevice,
  requestBluetoothPermissions,
} from './bluetoothThermalPrinterService';
import {
  printBillHardware,
  printKotHardware,
  triggerHardwareTestPrint,
} from './hardwarePrintService';
import {
  generateBillThermalHtml,
  generateKotThermalHtml,
  generateTestSlipThermalHtml,
} from './thermalHtmlBuilder';
import { buildBillEscPos, buildKotEscPos, PaperWidth } from './escPosBuilder';
import { CafeBill, CafeKOT, CafeSettingsConfig } from '../types';

export type ThermalPrinterConnectionType = 'BLUETOOTH' | 'WIFI' | 'USB';

export interface WifiPrinterConfig {
  ip: string;
  port: number;
  name: string;
  connected: boolean;
}

export interface UsbPrinterConfig {
  printerName: string;
  connected: boolean;
}

export interface UniversalPrinterConfig {
  connectionType: ThermalPrinterConnectionType;
  paperWidth: PaperWidth;
  copies: number;
  autoPrintBill: boolean;
  autoPrintKot: boolean;
  cutPaper: boolean;
  openCashDrawer: boolean;
  bluetooth: {
    deviceId?: string;
    deviceName?: string;
    address?: string;
    connected: boolean;
  };
  wifi: WifiPrinterConfig;
  usb: UsbPrinterConfig;
}

const STORAGE_KEY_UNIVERSAL_PRINTER = '@cafe_universal_thermal_printer_v2';

const DEFAULT_CONFIG: UniversalPrinterConfig = {
  connectionType: 'BLUETOOTH',
  paperWidth: '80mm',
  copies: 1,
  autoPrintBill: true,
  autoPrintKot: true,
  cutPaper: true,
  openCashDrawer: false,
  bluetooth: {
    deviceId: '',
    deviceName: '',
    address: '',
    connected: false,
  },
  wifi: {
    ip: '192.168.1.100',
    port: 9100,
    name: 'Counter Wi-Fi Thermal',
    connected: false,
  },
  usb: {
    printerName: 'Default System Thermal',
    connected: true,
  },
};

class ThermalPrinterManager {
  private config: UniversalPrinterConfig = { ...DEFAULT_CONFIG };
  private initialized: boolean = false;

  constructor() {
    this.init();
  }

  public async init(): Promise<UniversalPrinterConfig> {
    try {
      const stored = await AsyncStorage.getItem(STORAGE_KEY_UNIVERSAL_PRINTER);
      if (stored) {
        const parsed = JSON.parse(stored);
        this.config = {
          ...DEFAULT_CONFIG,
          ...parsed,
          bluetooth: { ...DEFAULT_CONFIG.bluetooth, ...(parsed.bluetooth || {}) },
          wifi: { ...DEFAULT_CONFIG.wifi, ...(parsed.wifi || {}) },
          usb: { ...DEFAULT_CONFIG.usb, ...(parsed.usb || {}) },
        };
      } else {
        // Fallback: check if bluetoothThermalService already had a saved device
        const btDevice = bluetoothThermalService.getConnectedPrinter();
        if (btDevice) {
          this.config.bluetooth = {
            deviceId: btDevice.id,
            deviceName: btDevice.name,
            address: btDevice.address,
            connected: Boolean(btDevice.connected),
          };
          this.config.connectionType = 'BLUETOOTH';
        }
      }
    } catch (e) {
      console.warn('[ThermalPrinterManager] Failed to load config from storage:', e);
    }
    this.initialized = true;
    return this.config;
  }

  public getConfig(): UniversalPrinterConfig {
    return { ...this.config };
  }

  public async updateConfig(partial: Partial<UniversalPrinterConfig>): Promise<UniversalPrinterConfig> {
    this.config = {
      ...this.config,
      ...partial,
      bluetooth: partial.bluetooth ? { ...this.config.bluetooth, ...partial.bluetooth } : this.config.bluetooth,
      wifi: partial.wifi ? { ...this.config.wifi, ...partial.wifi } : this.config.wifi,
      usb: partial.usb ? { ...this.config.usb, ...partial.usb } : this.config.usb,
    };

    // Keep bluetoothThermalService in sync
    if (partial.paperWidth || partial.copies) {
      await bluetoothThermalService.updateConfig({
        paperWidth: this.config.paperWidth,
        copies: this.config.copies,
        autoPrintBill: this.config.autoPrintBill,
        autoPrintKot: this.config.autoPrintKot,
      });
    }

    try {
      await AsyncStorage.setItem(STORAGE_KEY_UNIVERSAL_PRINTER, JSON.stringify(this.config));
    } catch (e) {
      console.warn('[ThermalPrinterManager] Failed to persist config:', e);
    }
    return this.config;
  }

  /**
   * Set the active printer connection type (BLUETOOTH, WIFI, or USB)
   */
  public async setConnectionType(type: ThermalPrinterConnectionType): Promise<void> {
    await this.updateConfig({ connectionType: type });
  }

  /**
   * Save configured Bluetooth device
   */
  public async setBluetoothDevice(device: BluetoothPrinterDevice | null): Promise<void> {
    if (device) {
      await this.updateConfig({
        connectionType: 'BLUETOOTH',
        bluetooth: {
          deviceId: device.id,
          deviceName: device.name,
          address: device.address,
          connected: true,
        },
      });
      await bluetoothThermalService.connect(device);
    } else {
      await this.updateConfig({
        bluetooth: {
          deviceId: '',
          deviceName: '',
          address: '',
          connected: false,
        },
      });
      await bluetoothThermalService.disconnect();
    }
  }

  /**
   * Save configured Wi-Fi printer
   */
  public async setWifiPrinter(wifi: Partial<WifiPrinterConfig>): Promise<void> {
    await this.updateConfig({
      connectionType: 'WIFI',
      wifi: {
        ...this.config.wifi,
        ...wifi,
        connected: Boolean(wifi.ip && wifi.ip.trim()),
      },
    });
  }

  /**
   * Save configured USB / Host Spooler printer
   */
  public async setUsbPrinter(printerName: string): Promise<void> {
    await this.updateConfig({
      connectionType: 'USB',
      usb: {
        printerName,
        connected: Boolean(printerName && printerName.trim()),
      },
    });
  }

  /**
   * Summary of active configured printer for UI display
   */
  public getActivePrinterSummary(): {
    type: ThermalPrinterConnectionType;
    name: string;
    detail: string;
    isConfigured: boolean;
  } {
    const { connectionType, bluetooth, wifi, usb } = this.config;

    if (connectionType === 'BLUETOOTH') {
      const isConfigured = Boolean(bluetooth.deviceName || bluetoothThermalService.getConnectedPrinter());
      const name = bluetooth.deviceName || bluetoothThermalService.getConnectedPrinter()?.name || 'Bluetooth Printer';
      const detail = bluetooth.address || 'Wireless Bluetooth';
      return { type: 'BLUETOOTH', name, detail, isConfigured };
    }

    if (connectionType === 'WIFI') {
      const isConfigured = Boolean(wifi.ip && wifi.ip.trim());
      const name = wifi.name || 'Wi-Fi Thermal Printer';
      const detail = `${wifi.ip}:${wifi.port || 9100}`;
      return { type: 'WIFI', name, detail, isConfigured };
    }

    // USB
    const isConfigured = Boolean(usb.printerName && usb.printerName.trim());
    const name = usb.printerName || 'Default System Thermal';
    const detail = 'USB / Host POS Spooler';
    return { type: 'USB', name, detail, isConfigured };
  }

  /**
   * Centralized Bill Printing:
   * Uses the configured printer automatically without requiring screens to prompt or pair.
   */
  public async printBill(
    bill: CafeBill,
    paymentInfo?: any,
    settings?: CafeSettingsConfig | null
  ): Promise<{ success: boolean; printerName: string; copies: number; message: string }> {
    const { connectionType, paperWidth, copies } = this.config;

    // 1. BLUETOOTH
    if (connectionType === 'BLUETOOTH') {
      const btDevice = bluetoothThermalService.getConnectedPrinter();
      const isConnected = Boolean(btDevice?.connected || (this.config.bluetooth.deviceName && this.config.bluetooth.connected));
      if (isConnected || btDevice) {
        try {
          await requestBluetoothPermissions();
          const res = await bluetoothThermalService.printBill(bill, paymentInfo, settings);
          return {
            success: res.success,
            printerName: res.printerName,
            copies: res.copies,
            message: `Invoice #${bill.billNumber} dispatched to ${res.printerName}`,
          };
        } catch (btErr) {
          console.warn('[ThermalPrinterManager] Bluetooth bill print failed, trying USB/system fallback:', btErr);
        }
      }
    }

    // 2. WI-FI / NETWORK PRINTER
    if (connectionType === 'WIFI') {
      const wifiIp = this.config.wifi.ip?.trim();
      if (!wifiIp) {
        throw new Error('Printer not connected. Please configure and save a Wi-Fi printer IP in Settings.');
      }
      const printerName = this.config.wifi.name || `Wi-Fi (${wifiIp})`;
      const html = generateBillThermalHtml(bill, paymentInfo, settings, paperWidth);

      // Check if RawBT network printing intent is available
      try {
        const escPosBytes = buildBillEscPos(bill, paymentInfo, settings, paperWidth);
        const b64 = this.uint8ArrayToBase64(escPosBytes);
        const rawbtUrl = `rawbt:base64,${b64}`;
        const canOpen = await Linking.canOpenURL('rawbt:').catch(() => false);
        if (canOpen) {
          await Linking.openURL(rawbtUrl);
          return {
            success: true,
            printerName: `${printerName} via RawBT`,
            copies,
            message: `Invoice #${bill.billNumber} dispatched to ${printerName}`,
          };
        }
      } catch (err) {
        console.log('[ThermalPrinterManager] Wi-Fi RawBT check passed to Expo Print:', err);
      }

      // Continuous roll thermal print via native print framework
      for (let i = 0; i < copies; i++) {
        await Print.printAsync({ html });
      }

      return {
        success: true,
        printerName,
        copies,
        message: `Invoice #${bill.billNumber} printed via ${printerName}`,
      };
    }

    // 3. USB / HOST POS SPOOLER
    if (connectionType === 'USB') {
      const printerName = this.config.usb.printerName || settings?.receiptPrinter || 'Default Thermal';
      try {
        const res = await printBillHardware(
          bill.id,
          {
            printerName,
            paperWidth,
            copies,
            cutPaper: this.config.cutPaper,
            openCashDrawer: this.config.openCashDrawer,
          },
          bill.businessId || 1
        );

        if (res?.success) {
          return {
            success: true,
            printerName: res.printerUsed || printerName,
            copies,
            message: `Invoice #${bill.billNumber} dispatched to ${res.printerUsed || printerName}`,
          };
        }
      } catch (e) {
        console.warn('[ThermalPrinterManager] USB backend print failed, falling back to Expo Print:', e);
      }

      // Fallback to Expo Print
      const html = generateBillThermalHtml(bill, paymentInfo, settings, paperWidth);
      for (let i = 0; i < copies; i++) {
        await Print.printAsync({ html });
      }

      return {
        success: true,
        printerName: `${printerName} (Thermal)`,
        copies,
        message: `Invoice #${bill.billNumber} printed`,
      };
    }

    throw new Error('Unsupported printer connection type');
  }

  /**
   * Centralized Kitchen Order Ticket (KOT) Printing:
   * Uses the configured printer automatically.
   */
  public async printKot(
    kot: CafeKOT,
    settings?: CafeSettingsConfig | null
  ): Promise<{ success: boolean; printerName: string; copies: number; message: string }> {
    const { connectionType, paperWidth, copies } = this.config;
    const kotTitle = kot.kotNumber || kot.orderNumber || `KOT #${kot.id}`;

    // 1. BLUETOOTH
    if (connectionType === 'BLUETOOTH') {
      const btDevice = bluetoothThermalService.getConnectedPrinter();
      const isConnected = Boolean(btDevice?.connected || (this.config.bluetooth.deviceName && this.config.bluetooth.connected));
      if (isConnected || btDevice) {
        try {
          await requestBluetoothPermissions();
          const res = await bluetoothThermalService.printKot(kot, settings);
          return {
            success: res.success,
            printerName: res.printerName,
            copies: res.copies,
            message: `Kitchen ticket ${kotTitle} dispatched to ${res.printerName}`,
          };
        } catch (btErr) {
          console.warn('[ThermalPrinterManager] Bluetooth KOT print failed, trying USB/system fallback:', btErr);
        }
      }
    }

    // 2. WI-FI
    if (connectionType === 'WIFI') {
      const wifiIp = this.config.wifi.ip?.trim();
      if (!wifiIp) {
        throw new Error('Printer not connected. Please configure and save a Wi-Fi printer IP in Settings.');
      }
      const printerName = this.config.wifi.name || `Kitchen Wi-Fi (${wifiIp})`;
      const html = generateKotThermalHtml(kot, settings, paperWidth);

      try {
        const escPosBytes = buildKotEscPos(kot, settings, paperWidth);
        const b64 = this.uint8ArrayToBase64(escPosBytes);
        const rawbtUrl = `rawbt:base64,${b64}`;
        const canOpen = await Linking.canOpenURL('rawbt:').catch(() => false);
        if (canOpen) {
          await Linking.openURL(rawbtUrl);
          return {
            success: true,
            printerName: `${printerName} via RawBT`,
            copies,
            message: `Ticket ${kotTitle} sent to ${printerName}`,
          };
        }
      } catch (e) {
        console.log('[ThermalPrinterManager] RawBT check passed to Expo Print:', e);
      }

      for (let i = 0; i < copies; i++) {
        await Print.printAsync({ html });
      }

      return {
        success: true,
        printerName,
        copies,
        message: `Ticket ${kotTitle} printed on ${printerName}`,
      };
    }

    // 3. USB
    if (connectionType === 'USB') {
      const resolvedKot = settings?.kotPrinterDevice === 'Same as Receipt Printer'
        ? (this.config.usb.printerName || settings?.receiptPrinter)
        : (settings?.kotPrinterDevice || this.config.usb.printerName);
      const targetKot: string = resolvedKot || 'Kitchen Printer';

      try {
        if (kot.orderId) {
          const res = await printKotHardware(
            kot.orderId,
            {
              printerName: targetKot,
              paperWidth,
              copies,
              cutPaper: this.config.cutPaper,
            },
            kot.businessId || 1
          );

          if (res?.success) {
            return {
              success: true,
              printerName: res.printerUsed || targetKot,
              copies,
              message: `Ticket ${kotTitle} dispatched to ${res.printerUsed || targetKot}`,
            };
          }
        }
      } catch (e) {
        console.warn('[ThermalPrinterManager] USB KOT print failed, falling back to Expo Print:', e);
      }

      const html = generateKotThermalHtml(kot, settings, paperWidth);
      for (let i = 0; i < copies; i++) {
        await Print.printAsync({ html });
      }

      return {
        success: true,
        printerName: `${targetKot} (Thermal)`,
        copies,
        message: `Ticket ${kotTitle} printed`,
      };
    }

    throw new Error('Unsupported printer connection type');
  }

  /**
   * Centralized Test Slip Print:
   * Verifies printer alignment and character rendering for Bluetooth, Wi-Fi, or USB.
   */
  public async testPrint(
    overrideType?: ThermalPrinterConnectionType,
    settings?: CafeSettingsConfig | null
  ): Promise<{ success: boolean; printerName: string; message: string }> {
    const targetType = overrideType || this.config.connectionType;
    const paperWidth = this.config.paperWidth;

    if (targetType === 'BLUETOOTH') {
      const btDevice = bluetoothThermalService.getConnectedPrinter();
      const isConnected = Boolean(btDevice?.connected || (this.config.bluetooth.deviceName && this.config.bluetooth.connected));
      if (!isConnected && !btDevice) {
        throw new Error('Printer not connected. Please pair and connect a Bluetooth thermal printer in Settings.');
      }
      const printerName = this.config.bluetooth.deviceName || btDevice?.name || 'Bluetooth Printer';
      const html = generateTestSlipThermalHtml(printerName, paperWidth, settings);
      await Print.printAsync({ html });
      return {
        success: true,
        printerName,
        message: `Test slip dispatched to ${printerName}`,
      };
    }

    if (targetType === 'WIFI') {
      const wifiIp = this.config.wifi.ip?.trim();
      if (!wifiIp) {
        throw new Error('Printer not connected. Please configure and save a Wi-Fi printer IP in Settings.');
      }
      const printerName = this.config.wifi.name || `Wi-Fi Thermal (${wifiIp}:${this.config.wifi.port})`;
      const html = generateTestSlipThermalHtml(printerName, paperWidth, settings);
      await Print.printAsync({ html });
      return {
        success: true,
        printerName,
        message: `Test slip dispatched to ${printerName}`,
      };
    }

    // USB
    const usbPrinterName = this.config.usb.printerName?.trim();
    if (!usbPrinterName) {
      throw new Error('Printer not connected. Please select a USB / Counter printer in Settings.');
    }
    const printerName = usbPrinterName;
    try {
      const res = await triggerHardwareTestPrint(
        {
          printerName,
          paperWidth,
        },
        settings?.businessId || 1
      );
      return {
        success: true,
        printerName: res.printerUsed || printerName,
        message: res.message || `Test slip dispatched to ${res.printerUsed || printerName}`,
      };
    } catch (e: any) {
      // If hardware check failed or offline, rethrow with friendly message
      if (e?.message && (e.message.includes('not connected') || e.message.includes('offline') || e.message.includes('unavailable'))) {
        throw new Error(`Printer not connected: ${e.message}`);
      }
      // fallback if Expo print available
      const html = generateTestSlipThermalHtml(printerName, paperWidth, settings);
      await Print.printAsync({ html });
      return {
        success: true,
        printerName,
        message: `Test slip sent to ${printerName}`,
      };
    }
  }

  private uint8ArrayToBase64(bytes: Uint8Array): string {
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
}

export const thermalPrinterManager = new ThermalPrinterManager();
export default thermalPrinterManager;
