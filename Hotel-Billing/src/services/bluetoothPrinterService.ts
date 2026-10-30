/**
 * Web Bluetooth Thermal Printer Service
 * Connects directly to thermal receipt printers via Web Bluetooth API (ESC/POS)
 * Supported in Chrome, Edge, Opera, Samsung Internet on Windows, macOS, Android, Linux.
 */

// Common Thermal Printer Bluetooth GATT Service UUIDs
const COMMON_PRINTER_SERVICES = [
  '6e400001-b5a3-f393-e0a9-e50e24dcca9e', // Nordic Semiconductor UART / ManeMess thermal chip
  '000018f0-0000-1000-8000-00805f9b34fb', // Standard POS print service
  'e7810a71-73ae-499d-8c15-faa9aef0c3f2', // Common Chinese/Xprinter thermal module
  '49535343-fe7d-4ae5-8fa9-9fafd205e455', // ISSC transparent UART service
  '0000ffe0-0000-1000-8000-00805f9b34fb', // HM-10 / CC2540 / Low energy serial
  '0000ff00-0000-1000-8000-00805f9b34fb', // Generic proprietary BLE serial
  '00001800-0000-1000-8000-00805f9b34fb', // Generic Access
  '00001801-0000-1000-8000-00805f9b34fb', // Generic Attribute
  '00001101-0000-1000-8000-00805f9b34fb', // Serial Port Profile (SPP)
];

// Common writable characteristic UUIDs
const COMMON_WRITE_CHARACTERISTICS = [
  '6e400002-b5a3-f393-e0a9-e50e24dcca9e', // Nordic UART TX (host write to printer)
  '00002af1-0000-1000-8000-00805f9b34fb',
  'bef8d6c9-9c21-4c9e-b632-bd5882100103',
  '49535343-1e4d-4bd9-ba61-23c647249616',
  '0000ffe1-0000-1000-8000-00805f9b34fb',
  '0000ff01-0000-1000-8000-00805f9b34fb',
  '0000ff02-0000-1000-8000-00805f9b34fb',
];

export interface BluetoothDeviceInfo {
  id: string;
  name: string;
  connected: boolean;
}

class BluetoothPrinterService {
  private device: any = null;
  private characteristic: any = null;
  private isConnecting: boolean = false;

  /**
   * Check if the current browser environment supports the Web Bluetooth API
   */
  public isSupported(): boolean {
    return typeof navigator !== 'undefined' && 'bluetooth' in navigator;
  }

  /**
   * Check whether a thermal printer is currently connected
   */
  public isConnected(): boolean {
    return Boolean(this.device && this.device.gatt && this.device.gatt.connected && this.characteristic);
  }

  /**
   * Get connected printer name if any
   */
  public getConnectedPrinterName(): string | null {
    if (this.isConnected() && this.device?.name) {
      return this.device.name;
    }
    return null;
  }

  /**
   * Trigger the browser's native Bluetooth Pair dialog and connect to the selected thermal printer.
   * This MUST be initiated by a user gesture (e.g. click).
   */
  public async requestDeviceAndConnect(): Promise<BluetoothDeviceInfo> {
    if (!this.isSupported()) {
      throw new Error('Web Bluetooth is not supported on this browser. Please use Google Chrome, Edge, or Opera.');
    }

    if (this.isConnecting) {
      throw new Error('Bluetooth connection already in progress...');
    }

    this.isConnecting = true;

    try {
      // Prompt user to select their bluetooth printer from the browser's pairing dialog
      // acceptAllDevices: true allows scanning all BLE devices nearby (e.g. ManeMess-Printer, POS-58, POS-80)
      const navBt = (navigator as any).bluetooth;
      const device = await navBt.requestDevice({
        acceptAllDevices: true,
        optionalServices: COMMON_PRINTER_SERVICES,
      });

      if (!device) {
        throw new Error('No Bluetooth device was selected.');
      }

      this.device = device;

      // Handle disconnect event
      device.addEventListener('gattserverdisconnected', () => {
        console.warn(`[BluetoothPrinter] Device ${device.name || 'Printer'} disconnected.`);
        this.characteristic = null;
      });

      // Connect to GATT Server
      const server = await device.gatt.connect();

      // Find writable characteristic
      this.characteristic = await this.findWritableCharacteristic(server);

      return {
        id: device.id,
        name: device.name || 'Bluetooth Thermal Printer',
        connected: true,
      };
    } finally {
      this.isConnecting = false;
    }
  }

  /**
   * Inspect available services and find the write characteristic
   */
  private async findWritableCharacteristic(server: any): Promise<any> {
    // 1. Try known printer services first
    for (const serviceUuid of COMMON_PRINTER_SERVICES) {
      try {
        const service = await server.getPrimaryService(serviceUuid);
        if (service) {
          const chars = await service.getCharacteristics();
          for (const char of chars) {
            if (char.properties.write || char.properties.writeWithoutResponse) {
              return char;
            }
          }
        }
      } catch {
        // service not found on this device, check next
      }
    }

    // 2. Try getting all primary services if available
    try {
      const allServices = await server.getPrimaryServices();
      for (const service of allServices) {
        const chars = await service.getCharacteristics();
        for (const char of chars) {
          if (char.properties.write || char.properties.writeWithoutResponse) {
            return char;
          }
        }
      }
    } catch (e) {
      console.warn('Could not query all primary services:', e);
    }

    throw new Error('Connected to Bluetooth device, but no writable print service characteristic was found. Please ensure your thermal printer supports BLE / POS profile.');
  }

  /**
   * Disconnect the current Bluetooth printer
   */
  public disconnect(): void {
    try {
      if (this.device && this.device.gatt && this.device.gatt.connected) {
        this.device.gatt.disconnect();
      }
    } catch (err) {
      console.warn('Error disconnecting bluetooth printer:', err);
    } finally {
      this.device = null;
      this.characteristic = null;
    }
  }

  /**
   * Send raw byte buffer in chunks (BLE has MTU limits, usually ~20 to 100 bytes per chunk)
   */
  public async writeRaw(data: Uint8Array): Promise<void> {
    if (!this.isConnected()) {
      // Attempt reconnection if device object is present
      if (this.device && this.device.gatt) {
        const server = await this.device.gatt.connect();
        this.characteristic = await this.findWritableCharacteristic(server);
      } else {
        await this.requestDeviceAndConnect();
      }
    }

    if (!this.characteristic) {
      throw new Error('Bluetooth printer characteristic not found. Please re-pair the printer.');
    }

    const CHUNK_SIZE = 50; // Safe BLE MTU write size
    for (let i = 0; i < data.length; i += CHUNK_SIZE) {
      const chunk = data.slice(i, i + CHUNK_SIZE);
      if (this.characteristic.writeValueWithoutResponse) {
        await this.characteristic.writeValueWithoutResponse(chunk);
      } else {
        await this.characteristic.writeValue(chunk);
      }
      // Small pause to allow thermal printer buffer processing
      await new Promise((resolve) => setTimeout(resolve, 20));
    }
  }

  /**
   * Print plain text using ESC/POS formatting
   */
  public async printEscPos(commands: Uint8Array): Promise<void> {
    await this.writeRaw(commands);
  }
}

export const bluetoothPrinterService = new BluetoothPrinterService();

/**
 * ESC/POS Builder for 58mm / 80mm thermal receipts & KOTs
 */
export class EscPosBuilder {
  private buffer: number[] = [];
  private encoder = new TextEncoder();
  private width: number;

  constructor(paperWidth: '58mm' | '80mm' = '80mm') {
    this.width = paperWidth === '58mm' ? 32 : 48; // Typical characters per line
    this.init();
  }

  public init(): EscPosBuilder {
    // ESC @ : Initialize printer
    this.buffer.push(0x1b, 0x40);
    return this;
  }

  public alignCenter(): EscPosBuilder {
    // ESC a 1 : Align center
    this.buffer.push(0x1b, 0x61, 0x01);
    return this;
  }

  public alignLeft(): EscPosBuilder {
    // ESC a 0 : Align left
    this.buffer.push(0x1b, 0x61, 0x00);
    return this;
  }

  public alignRight(): EscPosBuilder {
    // ESC a 2 : Align right
    this.buffer.push(0x1b, 0x61, 0x02);
    return this;
  }

  public bold(enable: boolean = true): EscPosBuilder {
    // ESC E n : Bold mode
    this.buffer.push(0x1b, 0x45, enable ? 0x01 : 0x00);
    return this;
  }

  public doubleSize(enable: boolean = true): EscPosBuilder {
    // GS ! n : Double height + width
    this.buffer.push(0x1d, 0x21, enable ? 0x11 : 0x00);
    return this;
  }

  public text(str: string): EscPosBuilder {
    const encoded = this.encoder.encode(str);
    for (let i = 0; i < encoded.length; i++) {
      this.buffer.push(encoded[i]);
    }
    return this;
  }

  public textLine(str: string = ''): EscPosBuilder {
    this.text(str);
    this.buffer.push(0x0a); // LF
    return this;
  }

  public divider(char: string = '-'): EscPosBuilder {
    const line = char.repeat(this.width);
    return this.textLine(line);
  }

  public twoColumn(left: string, right: string): EscPosBuilder {
    const spaceCount = Math.max(1, this.width - left.length - right.length);
    const line = left + ' '.repeat(spaceCount) + right;
    return this.textLine(line);
  }

  public feed(lines: number = 3): EscPosBuilder {
    for (let i = 0; i < lines; i++) {
      this.buffer.push(0x0a);
    }
    return this;
  }

  public cut(): EscPosBuilder {
    // GS V 66 0 : Partial cut with feed
    this.buffer.push(0x1d, 0x56, 0x42, 0x00);
    return this;
  }

  public kickCashDrawer(): EscPosBuilder {
    // ESC p 0 25 250 : Drawer pulse
    this.buffer.push(0x1b, 0x70, 0x00, 0x19, 0xfa);
    return this;
  }

  public getBytes(): Uint8Array {
    return new Uint8Array(this.buffer);
  }
}
