import React, { useState, useEffect } from 'react';
import { CafeSettingsConfig } from '../../types';
import {
  Printer,
  RefreshCw,
  CheckCircle2,
  AlertCircle,
  CreditCard,
  Zap,
  Check,
  Flame,
  Coffee,
  Eye,
  Wifi,
  Bluetooth,
  HardDrive,
  Hash,
  Tag,
} from 'lucide-react';
import { ReceiptPreview } from './ReceiptPreview';
import {
  getHardwarePrinters,
  triggerHardwareTestPrint,
  kickCashDrawerHardware,
  CafePrinterDevice,
} from '../../services/hardwarePrintService';
import { bluetoothPrinterService, EscPosBuilder } from '../../services/bluetoothPrinterService';

interface PrinterTabProps {
  form: CafeSettingsConfig;
  onChange: (updates: Partial<CafeSettingsConfig>) => void;
  t: any;
  onOpenTestModal: () => void;
}

export type ThermalPrinterConnectionType = 'BLUETOOTH' | 'WIFI' | 'USB';

interface WifiPrinterConfig {
  ip: string;
  port: number;
  name: string;
  connected: boolean;
}

const STORAGE_KEY_CONNECTION_TYPE = '@cafe_web_printer_connection_type';
const STORAGE_KEY_WIFI_CONFIG = '@cafe_web_wifi_printer';
const STORAGE_KEY_BT_DEVICE = '@cafe_web_bluetooth_printer';

export const PrinterTab: React.FC<PrinterTabProps> = ({
  form,
  onChange,
  t,
  onOpenTestModal,
}) => {
  // Connection protocol state
  const [connectionType, setConnectionType] = useState<ThermalPrinterConnectionType>(() => {
    try {
      const saved = localStorage.getItem(STORAGE_KEY_CONNECTION_TYPE);
      if (saved === 'BLUETOOTH' || saved === 'WIFI' || saved === 'USB') {
        return saved;
      }
    } catch {
      // fallback
    }
    return 'USB';
  });

  // Wi-Fi Configuration state
  const [wifiConfig, setWifiConfig] = useState<WifiPrinterConfig>(() => {
    try {
      const saved = localStorage.getItem(STORAGE_KEY_WIFI_CONFIG);
      if (saved) {
        return JSON.parse(saved);
      }
    } catch {
      // fallback
    }
    return {
      ip: '192.168.1.100',
      port: 9100,
      name: 'Counter Wi-Fi POS',
      connected: false,
    };
  });

  const [wifiIpInput, setWifiIpInput] = useState<string>(wifiConfig.ip);
  const [wifiPortInput, setWifiPortInput] = useState<string>(String(wifiConfig.port));
  const [wifiNameInput, setWifiNameInput] = useState<string>(wifiConfig.name);
  const [testingWifi, setTestingWifi] = useState<boolean>(false);

  // Bluetooth state
  const [isPairingBt, setIsPairingBt] = useState<boolean>(false);
  const [testingBt, setTestingBt] = useState<boolean>(false);
  const [connectedBtDevice, setConnectedBtDevice] = useState<string | null>(() => {
    return bluetoothPrinterService.getConnectedPrinterName() || localStorage.getItem(STORAGE_KEY_BT_DEVICE);
  });

  // USB Hardware scanner state
  const [printers, setPrinters] = useState<CafePrinterDevice[]>([]);
  const [isScanning, setIsScanning] = useState<boolean>(false);
  const [testingReceipt, setTestingReceipt] = useState<boolean>(false);
  const [testingKot, setTestingKot] = useState<boolean>(false);
  const [testingDrawer, setTestingDrawer] = useState<boolean>(false);

  // Notifications
  const [testNotification, setTestNotification] = useState<{ type: 'success' | 'error'; message: string } | null>(null);

  // Live Simulator state (Right column)
  const [paperPreview, setPaperPreview] = useState<'80mm' | '58mm'>(
    form.paperWidth || (form.receiptPrinter?.includes('58mm') ? '58mm' : '80mm')
  );
  useEffect(() => {
    if (form.paperWidth === '80mm' || form.paperWidth === '58mm') {
      setPaperPreview(form.paperWidth);
    }
  }, [form.paperWidth]);
  const [orderMode, setOrderMode] = useState<'DINE_IN' | 'TAKEAWAY'>('DINE_IN');
  const [previewDocType, setPreviewDocType] = useState<'RECEIPT' | 'KOT'>('RECEIPT');

  // Protocol selection handler
  const handleSelectConnectionType = (type: ThermalPrinterConnectionType) => {
    setConnectionType(type);
    try {
      localStorage.setItem(STORAGE_KEY_CONNECTION_TYPE, type);
    } catch (e) {
      console.warn('Failed to save connection type to storage:', e);
    }
    setTestNotification({
      type: 'success',
      message: `Active thermal printer switched to ${type === 'BLUETOOTH' ? 'Bluetooth' : type === 'WIFI' ? 'Wi-Fi / LAN' : 'USB / Spooler'}.`,
    });
  };

  // Bluetooth Pairing
  const handlePairBluetoothThermalPrinter = async () => {
    setIsPairingBt(true);
    setTestNotification(null);
    try {
      const dev = await bluetoothPrinterService.requestDeviceAndConnect();
      setConnectedBtDevice(dev.name);
      try {
        localStorage.setItem(STORAGE_KEY_BT_DEVICE, dev.name);
      } catch {}
      setTestNotification({
        type: 'success',
        message: `Bluetooth Thermal Printer paired & connected: ${dev.name}!`,
      });
      onChange({
        receiptPrinter: dev.name,
        kotPrinterDevice: dev.name,
      });
    } catch (err: any) {
      if (err?.name === 'NotFoundError' || err?.message?.includes('User cancelled')) {
        setTestNotification({
          type: 'error',
          message: 'Bluetooth device pairing dialog was cancelled.',
        });
      } else {
        setTestNotification({
          type: 'error',
          message: err?.message || 'Could not connect to Bluetooth Thermal Printer.',
        });
      }
    } finally {
      setIsPairingBt(false);
    }
  };

  // Test Bluetooth Print
  const handleTestBluetoothSlip = async () => {
    setTestingBt(true);
    setTestNotification(null);
    try {
      const builder = new EscPosBuilder(paperPreview);
      builder.init();
      builder.alignCenter().bold(true).doubleSize(true);
      builder.textLine(form.restaurantName || (form as any).cafeName || 'BLUETOOTH PRINTER TEST');
      builder.doubleSize(false).bold(false);
      builder.divider('=');
      builder.textLine(`Connected: ${bluetoothPrinterService.getConnectedPrinterName() || connectedBtDevice || 'Thermal Printer'}`);
      builder.textLine(`Date: ${new Date().toLocaleString('en-IN')}`);
      builder.divider('-');
      builder.textLine('Bluetooth ESC/POS direct pairing OK!');
      builder.textLine('Kitchen KOT & Bills will print cleanly.');
      builder.feed(3);
      if (form.cutPaper ?? true) {
        builder.cut();
      }
      await bluetoothPrinterService.printEscPos(builder.getBytes());
      setTestNotification({
        type: 'success',
        message: 'Bluetooth test slip dispatched successfully!',
      });
    } catch (err: any) {
      setTestNotification({
        type: 'error',
        message: err?.message || 'Bluetooth test print failed. Please check connection.',
      });
    } finally {
      setTestingBt(false);
    }
  };

  // Save Wi-Fi Printer Configuration
  const handleSaveWifiPrinter = () => {
    const cleanIp = wifiIpInput.trim();
    if (!cleanIp) {
      setTestNotification({
        type: 'error',
        message: 'Please enter a valid IP address for the Wi-Fi printer.',
      });
      return;
    }
    const portNum = parseInt(wifiPortInput, 10) || 9100;
    const cleanName = wifiNameInput.trim() || 'Counter Wi-Fi POS';
    const updated: WifiPrinterConfig = {
      ip: cleanIp,
      port: portNum,
      name: cleanName,
      connected: true,
    };
    setWifiConfig(updated);
    try {
      localStorage.setItem(STORAGE_KEY_WIFI_CONFIG, JSON.stringify(updated));
    } catch (e) {
      console.warn('Failed to save Wi-Fi config to storage:', e);
    }
    setTestNotification({
      type: 'success',
      message: `Wi-Fi printer configured: ${cleanIp}:${portNum} (${cleanName})`,
    });
  };

  // Test Wi-Fi Print
  const handleTestWifiPrinter = async () => {
    const cleanIp = wifiIpInput.trim();
    if (!cleanIp) {
      setTestNotification({
        type: 'error',
        message: 'Please configure and save a Wi-Fi printer IP first.',
      });
      return;
    }
    setTestingWifi(true);
    setTestNotification(null);
    try {
      const portNum = parseInt(wifiPortInput, 10) || 9100;
      const res = await triggerHardwareTestPrint({
        printerName: `${wifiNameInput || 'Wi-Fi Thermal'} (${cleanIp}:${portNum})`,
        paperWidth: paperPreview,
        cutPaper: form.cutPaper ?? true,
      });
      setTestNotification({
        type: 'success',
        message: res.message || `Test slip dispatched to Wi-Fi printer ${cleanIp}:${portNum}!`,
      });
    } catch (err: any) {
      setTestNotification({
        type: 'error',
        message: err?.response?.data?.message || err?.message || 'Failed to dispatch Wi-Fi test print.',
      });
    } finally {
      setTestingWifi(false);
    }
  };

  // Scan USB Hardware Printers
  const scanPrinters = async () => {
    setIsScanning(true);
    setTestNotification(null);
    try {
      const list = await getHardwarePrinters();
      setPrinters(list);
      if (!form.receiptPrinter && list.length > 0) {
        const defaultDevice = list.find((p) => p.isDefault) || list[0];
        onChange({ receiptPrinter: defaultDevice.name });
      }
    } catch (err: any) {
      console.error('Failed to scan physical printers:', err);
    } finally {
      setIsScanning(false);
    }
  };

  useEffect(() => {
    scanPrinters();
  }, []);

  // Quick Test Print for USB Receipt
  const handleTestReceiptPrinter = async () => {
    setTestingReceipt(true);
    setTestNotification(null);
    const targetPrinter = form.receiptPrinter || 'Default Thermal (80mm)';
    try {
      const res = await triggerHardwareTestPrint({
        printerName: targetPrinter,
        paperWidth: paperPreview,
        cutPaper: form.cutPaper ?? true,
      });
      if (res.success) {
        setTestNotification({
          type: 'success',
          message: `Test slip sent successfully to ${res.printerUsed || targetPrinter}!`,
        });
      } else {
        setTestNotification({
          type: 'error',
          message: res.message || 'Printer failed to respond. Check USB connection.',
        });
      }
    } catch (err: any) {
      setTestNotification({
        type: 'error',
        message: err?.response?.data?.message || err?.message || 'Print error: device unavailable.',
      });
    } finally {
      setTestingReceipt(false);
    }
  };

  // Test Kitchen KOT Printer
  const handleTestKotSlipPrint = async () => {
    setTestingKot(true);
    setTestNotification(null);
    const targetPrinter = form.kotPrinterDevice === 'Same as Receipt Printer'
      ? form.receiptPrinter
      : form.kotPrinterDevice || form.receiptPrinter || 'Default Thermal (80mm)';
    try {
      const res = await triggerHardwareTestPrint({
        printerName: targetPrinter,
        paperWidth: paperPreview,
        cutPaper: form.cutPaper ?? true,
      });
      if (res.success) {
        setTestNotification({
          type: 'success',
          message: `KOT sample ticket dispatched to ${res.printerUsed || targetPrinter || 'kitchen printer'}!`,
        });
      } else {
        setTestNotification({
          type: 'error',
          message: res.message || 'KOT printer failed to print.',
        });
      }
    } catch (err: any) {
      setTestNotification({
        type: 'error',
        message: err?.response?.data?.message || err?.message || 'Failed to dispatch KOT test print.',
      });
    } finally {
      setTestingKot(false);
    }
  };

  // Test Cash Drawer Pulse
  const handleTestCashDrawer = async () => {
    setTestingDrawer(true);
    setTestNotification(null);
    const printer = form.receiptPrinter;
    try {
      const res = await kickCashDrawerHardware({ printerName: printer });
      if (res.success) {
        setTestNotification({
          type: 'success',
          message: `Cash drawer pulse sent to ${res.printerUsed || printer || 'printer'}!`,
        });
      } else {
        setTestNotification({
          type: 'error',
          message: res.message || 'Cash drawer pulse failed. Check printer RJ11 connection.',
        });
      }
    } catch (err: any) {
      setTestNotification({
        type: 'error',
        message: err?.response?.data?.message || err?.message || 'Failed to pulse cash drawer.',
      });
    } finally {
      setTestingDrawer(false);
    }
  };

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: '22px' }}>
      {/* Top Header Section */}
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: '10px' }}>
        <div>
          <h3 className="settings-panel-title" style={{ display: 'flex', alignItems: 'center', gap: '8px', margin: 0 }}>
            <span>{t.tabPrinter || 'Hardware & Printer Configuration'}</span>
          </h3>
<<<<<<< Updated upstream
          <p className="settings-panel-subtitle" style={{ margin: '4px 0 0 0' }}>
            {t.printerSubtitle || 'Configure thermal receipt & KOT printers, roll width and auto-cut triggers.'}
          </p>
=======
>>>>>>> Stashed changes
        </div>

        <div style={{ display: 'flex', gap: '8px', alignItems: 'center' }}>
          <button
            type="button"
            onClick={onOpenTestModal}
            className="btn btn-primary btn-sm"
            style={{
              display: 'flex',
              alignItems: 'center',
              gap: '6px',
              backgroundColor: '#C18553',
              borderColor: '#C18553',
              color: '#FFFFFF',
              fontWeight: 700,
              padding: '8px 14px',
              borderRadius: '8px',
            }}
          >
            <Printer size={14} />
            <span>Launch Print Test</span>
          </button>
        </div>
      </div>

      {/* Notification Banner */}
      {testNotification && (
        <div
          style={{
            padding: '12px 16px',
            borderRadius: '8px',
            border: `1px solid ${testNotification.type === 'success' ? '#86EFAC' : '#FCA5A5'}`,
            background: testNotification.type === 'success' ? '#F0FDF4' : '#FEF2F2',
            color: testNotification.type === 'success' ? '#166534' : '#991B1B',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'space-between',
            fontSize: '0.85rem',
            fontWeight: 600,
          }}
        >
          <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
            {testNotification.type === 'success' ? <CheckCircle2 size={16} /> : <AlertCircle size={16} />}
            <span>{testNotification.message}</span>
          </div>
          <button
            type="button"
            onClick={() => setTestNotification(null)}
            style={{ background: 'transparent', border: 'none', cursor: 'pointer', color: 'inherit', fontWeight: 700 }}
          >
            ✕
          </button>
        </div>
      )}

      {/* 2-Column Split: Config Left, Sticky Live Thermal Slip Simulator Right */}
      <div className="settings-split-grid">
        {/* Left Column: Mobile-Aligned Cohesive Cards */}
        <div style={{ display: 'flex', flexDirection: 'column', gap: '18px' }}>

          {/* CARD 1: Active Centralized Printer Status Banner */}
          <div
            style={{
              padding: '18px 20px',
              borderRadius: '12px',
              border: '1.5px solid #C18553',
              backgroundColor: '#FFFDF9',
              boxShadow: '0 2px 6px rgba(193, 133, 83, 0.08)',
            }}
          >
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
              <div style={{ display: 'flex', alignItems: 'center', gap: '12px', flex: 1, minWidth: 0 }}>
                <div
                  style={{
                    width: '42px',
                    height: '42px',
                    borderRadius: '50%',
                    backgroundColor: '#FAF0E4',
                    display: 'flex',
                    alignItems: 'center',
                    justifyContent: 'center',
                    flexShrink: 0,
                  }}
                >
                  {connectionType === 'BLUETOOTH' ? (
                    <Bluetooth size={20} color="#C18553" />
                  ) : connectionType === 'WIFI' ? (
                    <Wifi size={20} color="#C18553" />
                  ) : (
                    <HardDrive size={20} color="#C18553" />
                  )}
                </div>
                <div style={{ flex: 1, minWidth: 0 }}>
                  <div style={{ display: 'flex', alignItems: 'center', flexWrap: 'wrap', gap: '8px' }}>
                    <span style={{ fontSize: '1rem', fontWeight: 800, color: '#332218' }}>
                      {connectionType === 'BLUETOOTH'
                        ? 'Bluetooth Thermal'
                        : connectionType === 'WIFI'
                        ? 'Wi-Fi Network Thermal'
                        : 'USB / POS Hardware'}
                    </span>
                    <span
                      style={{
                        fontSize: '10px',
                        fontWeight: 800,
                        color: '#218653',
                        backgroundColor: '#EDF5EE',
                        border: '1px solid #C6E7CE',
                        padding: '2px 8px',
                        borderRadius: '999px',
                        letterSpacing: '0.4px',
                        whiteSpace: 'nowrap',
                        flexShrink: 0,
                      }}
                    >
                      ACTIVE DEFAULT
                    </span>
                  </div>
                  <div style={{ fontSize: '0.80rem', color: '#7C6757', marginTop: '3px' }}>
                    {connectionType === 'BLUETOOTH'
                      ? connectedBtDevice || 'No Bluetooth device paired'
                      : connectionType === 'WIFI'
                      ? `${wifiConfig.name} (${wifiConfig.ip}:${wifiConfig.port})`
                      : form.receiptPrinter || 'Default System Thermal'}
                  </div>
                </div>
              </div>
            </div>

            <div
              style={{
                backgroundColor: '#FAF0E4',
                padding: '10px 12px',
                borderRadius: '8px',
                marginTop: '14px',
                fontSize: '0.78rem',
                color: '#332218',
                lineHeight: 1.5,
              }}
            >
              <strong style={{ fontWeight: 800 }}>Centralized Architecture: </strong>
              All receipts from POS, Payments, and Kitchen KOT will automatically print using this active configuration. Other screens do not prompt or require reconnecting.
            </div>
          </div>

          {/* CARD 2: Connection Protocol Selection */}
          <div
            style={{
              padding: '20px',
              borderRadius: '12px',
              border: '1px solid #E2E8F0',
              backgroundColor: '#FFFFFF',
              boxShadow: '0 1px 3px rgba(0,0,0,0.03)',
            }}
          >
            <div style={{ fontWeight: 800, fontSize: '0.98rem', color: '#1E293B' }}>
              Connection Protocol
            </div>
            <div style={{ fontSize: '0.78rem', color: '#64748B', marginTop: '2px', marginBottom: '14px' }}>
              Choose how your thermal printer connects to the cafe management system:
            </div>

            <div style={{ display: 'grid', gridTemplateColumns: 'repeat(3, 1fr)', gap: '10px' }}>
              {[
                { id: 'BLUETOOTH' as const, label: 'Bluetooth', icon: Bluetooth, desc: 'Wireless Android / Web' },
                { id: 'WIFI' as const, label: 'Wi-Fi / LAN', icon: Wifi, desc: 'Port 9100 RAW' },
                { id: 'USB' as const, label: 'USB / Spooler', icon: HardDrive, desc: 'Cable / Host POS' },
              ].map((proto) => {
                const isSelected = connectionType === proto.id;
                const IconComponent = proto.icon;
                return (
                  <div
                    key={proto.id}
                    onClick={() => handleSelectConnectionType(proto.id)}
                    style={{
                      padding: '14px 10px',
                      borderRadius: '10px',
                      border: isSelected ? '2px solid #C18553' : '1.5px solid #E2E8F0',
                      backgroundColor: isSelected ? '#FAF0E4' : '#FFFFFF',
                      display: 'flex',
                      flexDirection: 'column',
                      alignItems: 'center',
                      justifyContent: 'center',
                      gap: '5px',
                      cursor: 'pointer',
                      transition: 'all 0.15s ease',
                      textAlign: 'center',
                    }}
                  >
                    <IconComponent size={20} color={isSelected ? '#C18553' : '#64748B'} />
                    <span style={{ fontSize: '0.84rem', fontWeight: 800, color: isSelected ? '#C18553' : '#1E293B' }}>
                      {proto.label}
                    </span>
                    <span style={{ fontSize: '0.68rem', color: isSelected ? '#A06739' : '#64748B' }}>
                      {proto.desc}
                    </span>
                  </div>
                );
              })}
            </div>
          </div>

          {/* CARD 3: Protocol-Specific Configuration */}

          {/* 3A: BLUETOOTH CONFIGURATION */}
          {connectionType === 'BLUETOOTH' && (
            <div
              style={{
                padding: '20px',
                borderRadius: '12px',
                border: '1px solid #E2E8F0',
                backgroundColor: '#FFFFFF',
                boxShadow: '0 1px 3px rgba(0,0,0,0.03)',
              }}
            >
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: '10px', marginBottom: '10px' }}>
                <div style={{ display: 'flex', alignItems: 'center', gap: '8px', flex: 1, minWidth: 0 }}>
                  <Bluetooth size={18} color="#C18553" style={{ flexShrink: 0 }} />
                  <span style={{ fontWeight: 800, fontSize: '0.96rem', color: '#1E293B', lineHeight: 1.3 }}>
                    Bluetooth Thermal Printer Setup
                  </span>
                </div>
                <span
                  style={{
                    fontSize: '10px',
                    fontWeight: 800,
                    letterSpacing: '0.4px',
                    color: connectedBtDevice ? '#218653' : '#C18553',
                    backgroundColor: connectedBtDevice ? '#EDF5EE' : '#FAF0E4',
                    border: `1px solid ${connectedBtDevice ? '#C6E7CE' : '#EED9C4'}`,
                    padding: '4px 10px',
                    borderRadius: '999px',
                    whiteSpace: 'nowrap',
                    flexShrink: 0,
                  }}
                >
                  {connectedBtDevice ? 'CONNECTED' : 'NOT PAIRED'}
                </span>
              </div>

              <div
                style={{
                  backgroundColor: '#FAF0E4',
                  padding: '12px 14px',
                  borderRadius: '10px',
                  margin: '10px 0 14px 0',
                }}
              >
                <div style={{ fontSize: '0.84rem', fontWeight: 700, color: '#332218' }}>
                  Paired Device:{' '}
                  <span style={{ fontWeight: 900, color: connectedBtDevice ? '#218653' : '#C18553' }}>
                    {connectedBtDevice || 'No Bluetooth printer paired'}
                  </span>
                </div>
                <div style={{ fontSize: '0.72rem', color: '#7C6757', marginTop: '3px' }}>
                  Web Bluetooth GATT (Direct Browser Pairing)
                </div>
              </div>

              <div style={{ display: 'flex', gap: '10px' }}>
                <button
                  type="button"
                  onClick={handlePairBluetoothThermalPrinter}
                  disabled={isPairingBt}
                  className="btn btn-primary btn-sm"
                  style={{
                    flex: 1,
                    display: 'flex',
                    alignItems: 'center',
                    justifyContent: 'center',
                    gap: '6px',
                    backgroundColor: '#C18553',
                    borderColor: '#C18553',
                    color: '#FFFFFF',
                    fontWeight: 800,
                    fontSize: '0.82rem',
                    padding: '10px 14px',
                    borderRadius: '8px',
                  }}
                >
                  <Bluetooth size={15} className={isPairingBt ? 'animate-spin' : ''} />
                  <span>
                    {isPairingBt
                      ? 'Scanning Bluetooth...'
                      : connectedBtDevice
                      ? 'Manage / Switch Printer'
                      : 'Pair & Scan Printer'}
                  </span>
                </button>

                <button
                  type="button"
                  onClick={handleTestBluetoothSlip}
                  disabled={testingBt}
                  className="btn btn-secondary btn-sm"
                  style={{
                    display: 'flex',
                    alignItems: 'center',
                    justifyContent: 'center',
                    gap: '6px',
                    backgroundColor: '#FFFFFF',
                    border: '1.5px solid #E2E8F0',
                    color: '#C18553',
                    fontWeight: 800,
                    fontSize: '0.82rem',
                    padding: '10px 16px',
                    borderRadius: '8px',
                  }}
                >
                  <Printer size={15} color="#C18553" />
                  <span>{testingBt ? 'Printing...' : 'Test Slip'}</span>
                </button>
              </div>
            </div>
          )}

          {/* 3B: WI-FI / LAN CONFIGURATION */}
          {connectionType === 'WIFI' && (
            <div
              style={{
                padding: '20px',
                borderRadius: '12px',
                border: '1px solid #E2E8F0',
                backgroundColor: '#FFFFFF',
                boxShadow: '0 1px 3px rgba(0,0,0,0.03)',
              }}
            >
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: '10px', marginBottom: '8px' }}>
                <div style={{ display: 'flex', alignItems: 'center', gap: '8px', flex: 1, minWidth: 0 }}>
                  <Wifi size={18} color="#C18553" style={{ flexShrink: 0 }} />
                  <span style={{ fontWeight: 800, fontSize: '0.96rem', color: '#1E293B', lineHeight: 1.3 }}>
                    Wi-Fi / LAN Network Thermal Printer
                  </span>
                </div>
                <span
                  style={{
                    fontSize: '10px',
                    fontWeight: 800,
                    letterSpacing: '0.4px',
                    color: wifiConfig.connected ? '#218653' : '#C18553',
                    backgroundColor: wifiConfig.connected ? '#EDF5EE' : '#FAF0E4',
                    border: `1px solid ${wifiConfig.connected ? '#C6E7CE' : '#EED9C4'}`,
                    padding: '4px 10px',
                    borderRadius: '999px',
                    whiteSpace: 'nowrap',
                    flexShrink: 0,
                  }}
                >
                  {wifiConfig.connected ? 'CONFIGURED' : 'UNSAVED'}
                </span>
              </div>

              <div style={{ fontSize: '0.78rem', color: '#64748B', lineHeight: 1.4, marginBottom: '14px' }}>
                Direct network printing via TCP Port 9100. Ideal for kitchen tickets and wireless counter billing without host PC dependencies.
              </div>

              <div style={{ display: 'flex', flexDirection: 'column', gap: '12px' }}>
                {/* Printer IP Address */}
                <div className="form-group" style={{ marginBottom: 0 }}>
                  <label className="form-label" style={{ fontWeight: 700, fontSize: '0.82rem' }}>
                    Printer IP Address *
                  </label>
                  <div style={{ position: 'relative' }}>
                    <Wifi size={16} color="#94A3B8" style={{ position: 'absolute', left: '12px', top: '50%', transform: 'translateY(-50%)' }} />
                    <input
                      type="text"
                      className="input"
                      value={wifiIpInput}
                      onChange={(e) => setWifiIpInput(e.target.value)}
                      placeholder="e.g. 192.168.1.100"
                      style={{ paddingLeft: '38px', borderRadius: '8px', fontSize: '0.84rem' }}
                    />
                  </div>
                  <div style={{ fontSize: '0.72rem', color: '#64748B', marginTop: '3px' }}>
                    Local LAN static IP address assigned to the thermal printer
                  </div>
                </div>

                {/* Port & Nickname */}
                <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '10px' }}>
                  <div className="form-group" style={{ marginBottom: 0 }}>
                    <label className="form-label" style={{ fontWeight: 700, fontSize: '0.82rem' }}>
                      Printer Port *
                    </label>
                    <div style={{ position: 'relative' }}>
                      <Hash size={16} color="#94A3B8" style={{ position: 'absolute', left: '12px', top: '50%', transform: 'translateY(-50%)' }} />
                      <input
                        type="text"
                        className="input"
                        value={wifiPortInput}
                        onChange={(e) => setWifiPortInput(e.target.value)}
                        placeholder="9100"
                        style={{ paddingLeft: '38px', borderRadius: '8px', fontSize: '0.84rem' }}
                      />
                    </div>
                    <div style={{ fontSize: '0.72rem', color: '#64748B', marginTop: '3px' }}>
                      Standard RAW ESC/POS port (usually 9100)
                    </div>
                  </div>

                  <div className="form-group" style={{ marginBottom: 0 }}>
                    <label className="form-label" style={{ fontWeight: 700, fontSize: '0.82rem' }}>
                      Printer Nickname
                    </label>
                    <div style={{ position: 'relative' }}>
                      <Tag size={16} color="#94A3B8" style={{ position: 'absolute', left: '12px', top: '50%', transform: 'translateY(-50%)' }} />
                      <input
                        type="text"
                        className="input"
                        value={wifiNameInput}
                        onChange={(e) => setWifiNameInput(e.target.value)}
                        placeholder="Counter Wi-Fi POS"
                        style={{ paddingLeft: '38px', borderRadius: '8px', fontSize: '0.84rem' }}
                      />
                    </div>
                    <div style={{ fontSize: '0.72rem', color: '#64748B', marginTop: '3px' }}>
                      Descriptive label for this printer
                    </div>
                  </div>
                </div>

                <div style={{ display: 'flex', gap: '10px', marginTop: '4px' }}>
                  <button
                    type="button"
                    onClick={handleSaveWifiPrinter}
                    className="btn btn-primary btn-sm"
                    style={{
                      flex: 1,
                      display: 'flex',
                      alignItems: 'center',
                      justifyContent: 'center',
                      gap: '6px',
                      backgroundColor: '#C18553',
                      borderColor: '#C18553',
                      color: '#FFFFFF',
                      fontWeight: 800,
                      fontSize: '0.82rem',
                      padding: '10px 14px',
                      borderRadius: '8px',
                    }}
                  >
                    <Check size={16} />
                    <span>Save Wi-Fi Printer</span>
                  </button>

                  <button
                    type="button"
                    onClick={handleTestWifiPrinter}
                    disabled={testingWifi}
                    className="btn btn-secondary btn-sm"
                    style={{
                      display: 'flex',
                      alignItems: 'center',
                      justifyContent: 'center',
                      gap: '6px',
                      backgroundColor: '#FFFFFF',
                      border: '1.5px solid #E2E8F0',
                      color: '#C18553',
                      fontWeight: 800,
                      fontSize: '0.82rem',
                      padding: '10px 16px',
                      borderRadius: '8px',
                    }}
                  >
                    <Printer size={15} color="#C18553" />
                    <span>{testingWifi ? 'Printing...' : 'Test Wi-Fi Print'}</span>
                  </button>
                </div>
              </div>
            </div>
          )}

          {/* 3C: USB / HOST POS CONFIGURATION */}
          {connectionType === 'USB' && (
            <div
              style={{
                padding: '20px',
                borderRadius: '12px',
                border: '1px solid #E2E8F0',
                backgroundColor: '#FFFFFF',
                boxShadow: '0 1px 3px rgba(0,0,0,0.03)',
              }}
            >
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: '10px', marginBottom: '6px' }}>
                <div style={{ display: 'flex', alignItems: 'center', gap: '8px', flex: 1, minWidth: 0 }}>
                  <HardDrive size={18} color="#C18553" style={{ flexShrink: 0 }} />
                  <span style={{ fontWeight: 800, fontSize: '0.96rem', color: '#1E293B', lineHeight: 1.3 }}>
                    Counter & Kitchen Hardware Printers
                  </span>
                </div>
                <button
                  type="button"
                  onClick={scanPrinters}
                  disabled={isScanning}
                  style={{
                    display: 'flex',
                    alignItems: 'center',
                    gap: '5px',
                    backgroundColor: '#FAF0E4',
                    border: '1px solid #EEDFCF',
                    color: '#C18553',
                    padding: '4px 10px',
                    borderRadius: '999px',
                    fontSize: '0.74rem',
                    fontWeight: 700,
                    cursor: 'pointer',
                    whiteSpace: 'nowrap',
                    flexShrink: 0,
                  }}
                >
                  <RefreshCw size={12} className={isScanning ? 'animate-spin' : ''} />
                  <span>{isScanning ? 'Scanning...' : 'Scan USB'}</span>
                </button>
              </div>

              <div style={{ fontSize: '0.78rem', color: '#64748B', marginBottom: '14px' }}>
                Printers connected via USB cable to the billing computer ({printers.length} detected).
              </div>

              {/* Customer Bill Receipt Printer Selection */}
              <div style={{ marginBottom: '14px' }}>
                <div style={{ fontSize: '0.82rem', fontWeight: 800, color: '#332218', marginBottom: '8px' }}>
                  Customer Bill Receipt Printer
                </div>
                <div style={{ display: 'flex', flexWrap: 'wrap', gap: '8px' }}>
                  <div
                    onClick={() => {
                      onChange({ receiptPrinter: 'Default Thermal (80mm)' });
                    }}
                    style={{
                      padding: '8px 14px',
                      borderRadius: '8px',
                      border:
                        !form.receiptPrinter || form.receiptPrinter === 'Default Thermal (80mm)'
                          ? '1.5px solid #C18553'
                          : '1px solid #E2E8F0',
                      backgroundColor:
                        !form.receiptPrinter || form.receiptPrinter === 'Default Thermal (80mm)'
                          ? '#FAF0E4'
                          : '#FFFFFF',
                      fontSize: '0.80rem',
                      fontWeight: 700,
                      color:
                        !form.receiptPrinter || form.receiptPrinter === 'Default Thermal (80mm)'
                          ? '#C18553'
                          : '#334155',
                      cursor: 'pointer',
                      transition: 'all 0.15s ease',
                    }}
                  >
                    Default System Thermal
                  </div>

                  {printers.map((p) => {
                    const isSelected = form.receiptPrinter === p.name;
                    return (
                      <div
                        key={p.name}
                        onClick={() => {
                          onChange({ receiptPrinter: p.name });
                        }}
                        style={{
                          padding: '8px 14px',
                          borderRadius: '8px',
                          border: isSelected ? '1.5px solid #C18553' : '1px solid #E2E8F0',
                          backgroundColor: isSelected ? '#FAF0E4' : '#FFFFFF',
                          fontSize: '0.80rem',
                          fontWeight: 700,
                          color: isSelected ? '#C18553' : '#334155',
                          cursor: 'pointer',
                          transition: 'all 0.15s ease',
                        }}
                      >
                        {p.name} {p.isDefault ? '★' : ''}
                      </div>
                    );
                  })}
                </div>
              </div>

              {/* Kitchen Order Ticket (KOT) Printer Selection */}
              <div style={{ marginBottom: '16px' }}>
                <div style={{ fontSize: '0.82rem', fontWeight: 800, color: '#332218', marginBottom: '8px' }}>
                  Kitchen Order Ticket (KOT) Printer
                </div>
                <div style={{ display: 'flex', flexWrap: 'wrap', gap: '8px' }}>
                  <div
                    onClick={() => {
                      onChange({ kotPrinterDevice: 'Same as Receipt Printer' });
                    }}
                    style={{
                      padding: '8px 14px',
                      borderRadius: '8px',
                      border:
                        !form.kotPrinterDevice || form.kotPrinterDevice === 'Same as Receipt Printer'
                          ? '1.5px solid #C18553'
                          : '1px solid #E2E8F0',
                      backgroundColor:
                        !form.kotPrinterDevice || form.kotPrinterDevice === 'Same as Receipt Printer'
                          ? '#FAF0E4'
                          : '#FFFFFF',
                      fontSize: '0.80rem',
                      fontWeight: 700,
                      color:
                        !form.kotPrinterDevice || form.kotPrinterDevice === 'Same as Receipt Printer'
                          ? '#C18553'
                          : '#334155',
                      cursor: 'pointer',
                      transition: 'all 0.15s ease',
                    }}
                  >
                    Same as Receipt Printer
                  </div>

                  {printers.map((p) => {
                    const isSelected = form.kotPrinterDevice === p.name;
                    return (
                      <div
                        key={p.name}
                        onClick={() => {
                          onChange({ kotPrinterDevice: p.name });
                        }}
                        style={{
                          padding: '8px 14px',
                          borderRadius: '8px',
                          border: isSelected ? '1.5px solid #C18553' : '1px solid #E2E8F0',
                          backgroundColor: isSelected ? '#FAF0E4' : '#FFFFFF',
                          fontSize: '0.80rem',
                          fontWeight: 700,
                          color: isSelected ? '#C18553' : '#334155',
                          cursor: 'pointer',
                          transition: 'all 0.15s ease',
                        }}
                      >
                        {p.name}
                      </div>
                    );
                  })}
                </div>
              </div>

              {/* Action Buttons Row */}
              <div style={{ display: 'grid', gridTemplateColumns: 'repeat(3, 1fr)', gap: '10px' }}>
                <button
                  type="button"
                  onClick={handleTestReceiptPrinter}
                  disabled={testingReceipt}
                  className="btn btn-primary btn-sm"
                  style={{
                    display: 'flex',
                    alignItems: 'center',
                    justifyContent: 'center',
                    gap: '6px',
                    backgroundColor: '#C18553',
                    borderColor: '#C18553',
                    color: '#FFFFFF',
                    fontWeight: 800,
                    fontSize: '0.80rem',
                    padding: '10px 12px',
                    borderRadius: '8px',
                  }}
                >
                  <Printer size={15} />
                  <span>{testingReceipt ? 'Printing...' : 'Test Receipt Printer'}</span>
                </button>

                <button
                  type="button"
                  onClick={handleTestKotSlipPrint}
                  disabled={testingKot}
                  className="btn btn-secondary btn-sm"
                  style={{
                    display: 'flex',
                    alignItems: 'center',
                    justifyContent: 'center',
                    gap: '6px',
                    backgroundColor: '#FFFFFF',
                    border: '1.5px solid #E2E8F0',
                    color: '#332218',
                    fontWeight: 800,
                    fontSize: '0.80rem',
                    padding: '10px 12px',
                    borderRadius: '8px',
                  }}
                >
                  <Flame size={15} color="#C18553" />
                  <span>{testingKot ? 'Printing...' : 'Test Kitchen Printer'}</span>
                </button>

                <button
                  type="button"
                  onClick={handleTestCashDrawer}
                  disabled={testingDrawer}
                  className="btn btn-secondary btn-sm"
                  style={{
                    display: 'flex',
                    alignItems: 'center',
                    justifyContent: 'center',
                    gap: '6px',
                    backgroundColor: '#FFFFFF',
                    border: '1.5px solid #E2E8F0',
                    color: '#332218',
                    fontWeight: 800,
                    fontSize: '0.80rem',
                    padding: '10px 12px',
                    borderRadius: '8px',
                  }}
                >
                  <CreditCard size={15} color="#16A34A" />
                  <span>{testingDrawer ? 'Pulsing...' : 'Test Cash Drawer'}</span>
                </button>
              </div>
            </div>
          )}

          {/* CARD 4: Universal Paper & Printing Preferences */}
          <div
            style={{
              padding: '20px',
              borderRadius: '12px',
              border: '1px solid #E2E8F0',
              backgroundColor: '#FFFFFF',
              boxShadow: '0 1px 3px rgba(0,0,0,0.03)',
            }}
          >
            <div style={{ fontWeight: 800, fontSize: '0.98rem', color: '#1E293B', marginBottom: '14px' }}>
              Paper & Printing Preferences
            </div>

            {/* Paper Roll Width */}
            <div style={{ fontSize: '0.82rem', fontWeight: 800, color: '#332218', marginBottom: '8px' }}>
              Paper Roll Width
            </div>
            <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '10px', marginBottom: '14px' }}>
              {[
                { id: '58mm' as const, label: '58mm (2-Inch Mini)', desc: 'Handheld / Compact POS' },
                { id: '80mm' as const, label: '80mm (3-Inch Standard)', desc: 'Standard Countertop POS' },
              ].map((p) => {
                const isSelected = (form.paperWidth || '80mm') === p.id;
                return (
                  <div
                    key={p.id}
                    onClick={() => {
                      onChange({ paperWidth: p.id });
                      setPaperPreview(p.id);
                    }}
                    style={{
                      padding: '12px',
                      borderRadius: '8px',
                      border: isSelected ? '1.5px solid #C18553' : '1px solid #E2E8F0',
                      backgroundColor: isSelected ? '#FAF0E4' : '#FFFFFF',
                      textAlign: 'center',
                      cursor: 'pointer',
                      transition: 'all 0.15s ease',
                    }}
                  >
                    <div style={{ fontSize: '0.84rem', fontWeight: 800, color: isSelected ? '#C18553' : '#1E293B' }}>
                      {p.label}
                    </div>
                    <div style={{ fontSize: '0.70rem', color: isSelected ? '#A06739' : '#64748B', marginTop: '2px' }}>
                      {p.desc}
                    </div>
                  </div>
                );
              })}
            </div>

            {/* Receipt Copies */}
            <div style={{ fontSize: '0.82rem', fontWeight: 800, color: '#332218', marginBottom: '8px' }}>
              Receipt Copies
            </div>
            <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '10px', marginBottom: '16px' }}>
              {[
                { id: '1', label: '1 Copy (Customer Bill)' },
                { id: '2', label: '2 Copies (Customer + Store Duplicate)' },
              ].map((c) => {
                const isSelected = (form.receiptCopies || '1') === c.id;
                return (
                  <div
                    key={c.id}
                    onClick={() => {
                      onChange({ receiptCopies: c.id });
                    }}
                    style={{
                      padding: '12px',
                      borderRadius: '8px',
                      border: isSelected ? '1.5px solid #C18553' : '1px solid #E2E8F0',
                      backgroundColor: isSelected ? '#FAF0E4' : '#FFFFFF',
                      textAlign: 'center',
                      fontSize: '0.84rem',
                      fontWeight: 800,
                      color: isSelected ? '#C18553' : '#1E293B',
                      cursor: 'pointer',
                      transition: 'all 0.15s ease',
                    }}
                  >
                    {c.label}
                  </div>
                );
              })}
            </div>

            {/* 6 Mobile-Style On/Off Switches */}
            <div style={{ display: 'flex', flexDirection: 'column', gap: '12px', borderTop: '1px solid #F1F5F9', paddingTop: '14px' }}>
              {[
                {
                  id: 'showReceiptOnPayment',
                  label: 'Show Receipt upon Settle (POS & Payments)',
                  desc: 'Controls whether the receipt modal popup is displayed right after bill settlement.',
                  val: form.showReceiptOnPayment ?? true,
                  toggle: () => onChange({ showReceiptOnPayment: !(form.showReceiptOnPayment ?? true) }),
                },
                {
                  id: 'printReceiptOnPayment',
                  label: 'Auto-Print Bill Upon Settle',
                  desc: 'Automatically prints customer tax invoice when bill is paid.',
                  val: Boolean(form.printReceiptOnPayment),
                  toggle: () => onChange({ printReceiptOnPayment: !form.printReceiptOnPayment }),
                },
                {
                  id: 'kotPrinter',
                  label: 'Enable Kitchen KOT Printing',
                  desc: 'Enables physical order ticket printing for chef/barista.',
                  val: Boolean(form.kotPrinter ?? true),
                  toggle: () => onChange({ kotPrinter: !(form.kotPrinter ?? true) }),
                },
                {
                  id: 'printKotWhenSent',
                  label: 'Auto-Print KOT on Order Place',
                  desc: 'Automatically prints KOT ticket the moment an order is confirmed.',
                  val: Boolean(form.printKotWhenSent ?? true),
                  toggle: () => onChange({ printKotWhenSent: !(form.printKotWhenSent ?? true), kotPrinter: true }),
                },
                {
                  id: 'cutPaper',
                  label: 'Auto-Cut Paper After Print',
                  desc: 'Sends ESC/POS guillotine paper cut signal to printer.',
                  val: Boolean(form.cutPaper ?? true),
                  toggle: () => onChange({ cutPaper: !(form.cutPaper ?? true) }),
                },
                {
                  id: 'openCashDrawer',
                  label: 'Open Cash Drawer on Settle',
                  desc: 'Sends solenoid electrical kick pulse to pop the cash drawer.',
                  val: Boolean(form.openCashDrawer),
                  toggle: () => onChange({ openCashDrawer: !form.openCashDrawer }),
                },
              ].map((sw) => (
                <div
                  key={sw.id}
                  onClick={sw.toggle}
                  style={{
                    display: 'flex',
                    alignItems: 'center',
                    justifyContent: 'space-between',
                    padding: '12px 14px',
                    borderRadius: '8px',
                    backgroundColor: sw.val ? '#FFFDF9' : '#F8FAFC',
                    border: sw.val ? '1px solid #F1DEC9' : '1px solid #E2E8F0',
                    cursor: 'pointer',
                    transition: 'all 0.15s ease',
                  }}
                >
                  <div style={{ flex: 1, paddingRight: '12px' }}>
                    <div style={{ fontSize: '0.84rem', fontWeight: 750, color: '#1E293B' }}>{sw.label}</div>
                    <div style={{ fontSize: '0.74rem', color: '#64748B', marginTop: '2px', lineHeight: 1.35 }}>{sw.desc}</div>
                  </div>

                  {/* Smooth Mobile-Style On/Off Toggle Switch */}
                  <div
                    style={{
                      position: 'relative',
                      width: '44px',
                      height: '24px',
                      borderRadius: '999px',
                      backgroundColor: sw.val ? '#C18553' : '#CBD5E1',
                      transition: 'background-color 0.2s ease',
                      flexShrink: 0,
                    }}
                  >
                    <div
                      style={{
                        position: 'absolute',
                        top: '3px',
                        left: sw.val ? '23px' : '3px',
                        width: '18px',
                        height: '18px',
                        borderRadius: '50%',
                        backgroundColor: '#FFFFFF',
                        boxShadow: '0 1px 3px rgba(0,0,0,0.25)',
                        transition: 'left 0.2s ease',
                      }}
                    />
                  </div>
                </div>
              ))}
            </div>
          </div>
        </div>

        {/* Right Column: Live Thermal Paper Simulation */}
        <div className="settings-preview-sidebar">
          <div
            style={{
              background: '#F8FAFC',
              borderRadius: '12px',
              border: '1px solid #E2E8F0',
              padding: '16px',
            }}
          >
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '12px' }}>
              <span style={{ fontSize: '0.8rem', fontWeight: 700, color: '#332218', display: 'flex', alignItems: 'center', gap: '6px' }}>
                <Printer size={14} color="#C18553" />
                Live Thermal Simulation
              </span>
              <span
                style={{
                  fontSize: '0.7rem',
                  fontWeight: 700,
                  background: previewDocType === 'KOT' ? '#FFF3E8' : '#EDF3EC',
                  color: previewDocType === 'KOT' ? '#C18553' : '#2A6836',
                  padding: '2px 8px',
                  borderRadius: '999px',
                }}
              >
                {previewDocType === 'KOT' ? 'KOT Slip' : 'Receipt'} · {paperPreview}
              </span>
            </div>

            <ReceiptPreview
              form={form}
              paperSize={paperPreview}
              orderMode={orderMode}
              onPaperSizeChange={(val) => {
                setPaperPreview(val);
                onChange({ paperWidth: val });
              }}
              onOrderModeChange={setOrderMode}
              activeDocType={previewDocType}
              onDocTypeChange={setPreviewDocType}
              t={t}
            />
          </div>
        </div>
      </div>
    </div>
  );
};
