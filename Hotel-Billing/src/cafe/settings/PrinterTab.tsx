import React, { useState, useEffect } from 'react';
import { CafeSettingsConfig } from '../../types';
import {
  Printer,
  RefreshCw,
  CheckCircle2,
  AlertCircle,
  Cpu,
  CreditCard,
  Zap,
  HelpCircle,
  Check,
  ChevronDown,
  ChevronUp,
  Flame,
  ChefHat,
  Volume2,
  Eye,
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

export const PrinterTab: React.FC<PrinterTabProps> = ({
  form,
  onChange,
  t,
  onOpenTestModal,
}) => {
  const [paperPreview, setPaperPreview] = useState<'80mm' | '58mm'>(
    form.paperWidth || (form.receiptPrinter?.includes('58mm') ? '58mm' : '80mm')
  );
  const [orderMode, setOrderMode] = useState<'DINE_IN' | 'TAKEAWAY'>('DINE_IN');
  const [previewDocType, setPreviewDocType] = useState<'RECEIPT' | 'KOT'>('RECEIPT');

  // Hardware scanner state
  const [printers, setPrinters] = useState<CafePrinterDevice[]>([]);
  const [isScanning, setIsScanning] = useState<boolean>(false);
  const [lastScanned, setLastScanned] = useState<Date | null>(null);
  const [testingPrinter, setTestingPrinter] = useState<string | null>(null);
  const [testingKot, setTestingKot] = useState<boolean>(false);
  const [testingDrawer, setTestingDrawer] = useState<boolean>(false);
  const [testNotification, setTestNotification] = useState<{ type: 'success' | 'error'; message: string } | null>(null);
  const [showTroubleshooter, setShowTroubleshooter] = useState<boolean>(false);
  const [isPairingBt, setIsPairingBt] = useState<boolean>(false);
  const [connectedBtDevice, setConnectedBtDevice] = useState<string | null>(bluetoothPrinterService.getConnectedPrinterName());

  const handlePairBluetoothThermalPrinter = async () => {
    setIsPairingBt(true);
    setTestNotification(null);
    try {
      const dev = await bluetoothPrinterService.requestDeviceAndConnect();
      setConnectedBtDevice(dev.name);
      setTestNotification({
        type: 'success',
        message: `Bluetooth Thermal Printer paired & connected: ${dev.name}!`,
      });
      // Optionally auto set as receipt & KOT printer name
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

  const handleTestBluetoothSlip = async () => {
    setIsPairingBt(true);
    setTestNotification(null);
    try {
      const builder = new EscPosBuilder(paperPreview);
      builder.init();
      builder.alignCenter().bold(true).doubleSize(true);
      builder.textLine(form.restaurantName || (form as any).cafeName || 'BLUETOOTH PRINTER TEST');
      builder.doubleSize(false).bold(false);
      builder.divider('=');
      builder.textLine(`Connected: ${bluetoothPrinterService.getConnectedPrinterName() || 'Thermal Printer'}`);
      builder.textLine(`Date: ${new Date().toLocaleString('en-IN')}`);
      builder.divider('-');
      builder.textLine('Bluetooth ESC/POS direct pairing OK!');
      builder.textLine('Kitchen KOT & Bills will print cleanly.');
      builder.feed((form as any).feedLines ?? 3);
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
        message: err?.message || 'Bluetooth test print failed.',
      });
    } finally {
      setIsPairingBt(false);
    }
  };

  const scanPrinters = async () => {
    setIsScanning(true);
    setTestNotification(null);
    try {
      const list = await getHardwarePrinters();
      setPrinters(list);
      setLastScanned(new Date());

      // If no receipt printer selected yet and a default printer exists, auto-select it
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

  const handleQuickTestPrint = async (printerName: string) => {
    setTestingPrinter(printerName);
    setTestNotification(null);
    try {
      const res = await triggerHardwareTestPrint({
        printerName,
        paperWidth: paperPreview,
        cutPaper: form.cutPaper ?? true,
      });

      if (res.success) {
        setTestNotification({
          type: 'success',
          message: `Test slip sent successfully to ${res.printerUsed || printerName}!`,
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
      setTestingPrinter(null);
    }
  };

  const handleTestKotSlipPrint = async () => {
    setTestingKot(true);
    setTestNotification(null);
    const targetPrinter = form.kotPrinterDevice || form.receiptPrinter;
    try {
      const res = await triggerHardwareTestPrint({
        printerName: targetPrinter,
        paperWidth: paperPreview,
        cutPaper: form.cutPaper ?? true,
      });

      if (res.success) {
        setTestNotification({
          type: 'success',
          message: `KOT sample ticket dispatched to ${res.printerUsed || targetPrinter || 'thermal printer'}!`,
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

    const handleTestCashDrawer = async (targetPrinter?: string) => {
    setTestingDrawer(true);
    setTestNotification(null);
    const printer = targetPrinter || form.receiptPrinter;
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

  const isKotAutoPrintActive = (form.printKotWhenSent ?? true) && (form.kotPrinter ?? true);

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: '22px' }}>
      {/* Header Panel */}
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: '10px' }}>
        <div>
          <h3 className="settings-panel-title" style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
            <span>{t.tabPrinter || 'Hardware & Printer Configuration'}</span>
            <span
              style={{
                fontSize: '0.72rem',
                padding: '2px 8px',
                borderRadius: '12px',
                background: printers.length > 0 ? '#DCFCE7' : '#FEE2E2',
                color: printers.length > 0 ? '#166534' : '#991B1B',
                fontWeight: 700,
                display: 'inline-flex',
                alignItems: 'center',
                gap: '4px',
              }}
            >
              <Cpu size={12} />
              {printers.length} OS Devices Found
            </span>
          </h3>
          <p className="settings-panel-subtitle">
            {t.printerSubtitle || 'Configure thermal receipt & KOT printers, roll width and auto-cut triggers.'}
          </p>
        </div>

        <div style={{ display: 'flex', gap: '8px', alignItems: 'center' }}>
          <button
            type="button"
            onClick={scanPrinters}
            disabled={isScanning}
            className="btn btn-secondary btn-sm"
            style={{ display: 'flex', alignItems: 'center', gap: '6px' }}
            title="Rescan Windows Print Spooler for newly plugged USB printers"
          >
            <RefreshCw size={13} className={isScanning ? 'animate-spin' : ''} />
            <span>{isScanning ? 'Scanning...' : 'Scan Hardware'}</span>
          </button>

          <button
            type="button"
            onClick={onOpenTestModal}
            className="btn btn-primary btn-sm"
            style={{ display: 'flex', alignItems: 'center', gap: '6px' }}
          >
            <Printer size={14} />
            <span>Launch Print Test</span>
          </button>
        </div>
      </div>

      {/* Test Notification Banner */}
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

      {/* 2-Column Split */}
      <div className="settings-split-grid">
        {/* Left Column: Hardware Cards & Action Management */}
        <div style={{ display: 'flex', flexDirection: 'column', gap: '18px' }}>
          {/* Web Bluetooth Thermal Printer Direct Pairing Card */}
          <div
            style={{
              padding: '18px 20px',
              borderRadius: '12px',
              border: '1.5px solid #BFDBFE',
              background: 'linear-gradient(135deg, #EFF6FF 0%, #FFFFFF 100%)',
              boxShadow: '0 2px 4px rgba(37,99,235,0.06)',
            }}
          >
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', gap: '12px', flexWrap: 'wrap' }}>
              <div>
                <div style={{ fontWeight: 800, fontSize: '0.96rem', color: '#1E3A8A', display: 'flex', alignItems: 'center', gap: '8px' }}>
                  <Zap size={18} color="#2563EB" />
                  <span>Bluetooth Thermal Printer (Direct Browser Pairing)</span>
                  <span style={{ fontSize: '0.68rem', padding: '2px 8px', borderRadius: '999px', background: '#DBEAFE', color: '#1E40AF', fontWeight: 700 }}>
                    Recommended
                  </span>
                </div>
                <div style={{ fontSize: '0.78rem', color: '#475569', marginTop: '4px', lineHeight: 1.4 }}>
                  Connect your Bluetooth POS printer (e.g., ManeMess, POS-58, POS-80, TVS, Epson). Instant 1-click printing without installing desktop drivers.
                </div>
                {connectedBtDevice && (
                  <div style={{ marginTop: '8px', display: 'inline-flex', alignItems: 'center', gap: '6px', fontSize: '0.76rem', background: '#DCFCE7', color: '#166534', padding: '3px 10px', borderRadius: '6px', fontWeight: 700 }}>
                    <CheckCircle2 size={13} />
                    <span>Connected Device: {connectedBtDevice}</span>
                  </div>
                )}
              </div>

              <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
                <button
                  type="button"
                  onClick={handlePairBluetoothThermalPrinter}
                  disabled={isPairingBt}
                  className="btn btn-sm"
                  style={{
                    background: '#2563EB',
                    color: '#FFFFFF',
                    border: 'none',
                    fontWeight: 700,
                    borderRadius: '8px',
                    padding: '8px 16px',
                    fontSize: '0.8rem',
                    display: 'flex',
                    alignItems: 'center',
                    gap: '6px',
                    cursor: isPairingBt ? 'not-allowed' : 'pointer',
                    boxShadow: '0 2px 6px rgba(37,99,235,0.25)',
                  }}
                  title="Open Bluetooth device selection dialog"
                >
                  <Zap size={14} className={isPairingBt ? 'animate-spin' : ''} />
                  <span>{isPairingBt ? 'Scanning Bluetooth...' : connectedBtDevice ? 'Re-Pair / Change Bluetooth Printer' : 'Pair Bluetooth Printer'}</span>
                </button>

                {connectedBtDevice && (
                  <button
                    type="button"
                    onClick={handleTestBluetoothSlip}
                    disabled={isPairingBt}
                    className="btn btn-secondary btn-sm"
                    style={{
                      background: '#FFFFFF',
                      border: '1px solid #CBD5E1',
                      color: '#0F172A',
                      fontWeight: 700,
                      borderRadius: '8px',
                      padding: '8px 14px',
                      fontSize: '0.8rem',
                      display: 'flex',
                      alignItems: 'center',
                      gap: '5px',
                    }}
                  >
                    <Printer size={13} />
                    <span>Test Slip</span>
                  </button>
                )}
              </div>
            </div>
          </div>

          {/* Physical Hardware Detection Card */}
          <div
            style={{
              padding: '20px',
              borderRadius: '12px',
              border: '1px solid #E2E8F0',
              background: '#FFFFFF',
              boxShadow: '0 1px 3px rgba(0,0,0,0.02)',
            }}
          >
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '14px' }}>
              <div>
                <div style={{ fontWeight: 700, fontSize: '0.96rem', color: '#0F172A', display: 'flex', alignItems: 'center', gap: '6px' }}>
                  <Cpu size={16} color="#3B82F6" />
                  <span>Detected Physical & Spooler Printers</span>
                </div>
                <div style={{ fontSize: '0.74rem', color: '#64748B', marginTop: '2px' }}>
                  {lastScanned ? `Last scanned at ${lastScanned.toLocaleTimeString()}` : 'Scans local Windows printers automatically'}
                </div>
              </div>

              <button
                type="button"
                onClick={() => setShowTroubleshooter(!showTroubleshooter)}
                style={{
                  background: 'transparent',
                  border: 'none',
                  color: '#2563EB',
                  fontSize: '0.76rem',
                  fontWeight: 600,
                  cursor: 'pointer',
                  display: 'flex',
                  alignItems: 'center',
                  gap: '4px',
                }}
              >
                <HelpCircle size={13} />
                <span>Printer not showing?</span>
                {showTroubleshooter ? <ChevronUp size={13} /> : <ChevronDown size={13} />}
              </button>
            </div>

            {/* Troubleshooting Drawer */}
            {showTroubleshooter && (
              <div
                style={{
                  marginBottom: '16px',
                  padding: '14px',
                  borderRadius: '8px',
                  background: '#F8FAFC',
                  border: '1px solid #E2E8F0',
                  fontSize: '0.8rem',
                  color: '#334155',
                  lineHeight: '1.5',
                }}
              >
                <div style={{ fontWeight: 700, color: '#0F172A', marginBottom: '6px' }}>
                  Quick Hardware Connection Checklist:
                </div>
                <ol style={{ margin: 0, paddingLeft: '18px', display: 'flex', flexDirection: 'column', gap: '4px' }}>
                  <li>
                    <strong>USB Cable & Power:</strong> Make sure the thermal printer's USB cable is firmly plugged into this PC and the printer power switch is ON.
                  </li>
                  <li>
                    <strong>Windows Printer Driver:</strong> Open <em>Windows Settings → Bluetooth & devices → Printers & scanners</em>. If your printer is listed there (e.g. <code>POS-80</code>, <code>TVS RP-3200</code>, or <code>Generic / Text Only</code>), click <strong>Scan Hardware</strong> above.
                  </li>
                  <li>
                    <strong>Virtual COM / POS Driver:</strong> Most thermal POS printers (Epson, TVS, Retsol, Xprinter) include a mini POS-80 driver CD/link. Installing it allows Windows to route print jobs directly.
                  </li>
                </ol>
              </div>
            )}

            {/* Printers List */}
            {printers.length === 0 ? (
              <div
                style={{
                  padding: '24px',
                  textAlign: 'center',
                  background: '#F8FAFC',
                  borderRadius: '8px',
                  border: '1px dashed #CBD5E1',
                }}
              >
                <AlertCircle size={28} color="#94A3B8" style={{ margin: '0 auto 8px' }} />
                <div style={{ fontWeight: 600, fontSize: '0.88rem', color: '#475569' }}>
                  {isScanning ? 'Scanning for connected devices...' : 'No printer devices detected yet'}
                </div>
                <div style={{ fontSize: '0.75rem', color: '#94A3B8', marginTop: '4px' }}>
                  Plug in your USB thermal receipt printer and click "Scan Hardware" to link it.
                </div>
              </div>
            ) : (
              <div style={{ display: 'flex', flexDirection: 'column', gap: '8px' }}>
                {printers.map((p) => {
                  const isCurrentReceipt = form.receiptPrinter === p.name;
                  const isCurrentKot = form.kotPrinterDevice === p.name;
                  const isTesting = testingPrinter === p.name;

                  return (
                    <div
                      key={p.name}
                      style={{
                        padding: '12px 14px',
                        borderRadius: '8px',
                        border: isCurrentReceipt || isCurrentKot
                          ? '1.5px solid #2563EB'
                          : '1px solid #E2E8F0',
                        background: isCurrentReceipt || isCurrentKot ? '#F0F7FF' : '#FFFFFF',
                        display: 'flex',
                        justifyContent: 'space-between',
                        alignItems: 'center',
                        gap: '10px',
                        transition: 'all 0.15s ease',
                      }}
                    >
                      <div style={{ display: 'flex', alignItems: 'center', gap: '10px', minWidth: 0 }}>
                        <div
                          style={{
                            width: '32px',
                            height: '32px',
                            borderRadius: '8px',
                            background: isCurrentReceipt ? '#DBEAFE' : isCurrentKot ? '#FEF3C7' : '#F1F5F9',
                            display: 'flex',
                            alignItems: 'center',
                            justifyContent: 'center',
                            flexShrink: 0,
                          }}
                        >
                          <Printer size={16} color={isCurrentReceipt ? '#2563EB' : isCurrentKot ? '#D97706' : '#64748B'} />
                        </div>

                        <div style={{ minWidth: 0 }}>
                          <div style={{ display: 'flex', alignItems: 'center', gap: '6px', flexWrap: 'wrap' }}>
                            <span style={{ fontWeight: 750, fontSize: '0.88rem', color: '#1E293B' }}>
                              {p.name}
                            </span>
                            {p.isDefault && (
                              <span
                                style={{
                                  fontSize: '0.65rem',
                                  padding: '1px 6px',
                                  borderRadius: '999px',
                                  background: '#FEF3C7',
                                  color: '#92400E',
                                  fontWeight: 700,
                                }}
                              >
                                Default OS
                              </span>
                            )}
                            {p.isThermalCandidate && (
                              <span
                                style={{
                                  fontSize: '0.65rem',
                                  padding: '1px 6px',
                                  borderRadius: '999px',
                                  background: '#DCFCE7',
                                  color: '#166534',
                                  fontWeight: 700,
                                }}
                              >
                                Thermal / POS
                              </span>
                            )}
                          </div>
                          <div style={{ fontSize: '0.72rem', color: '#64748B', display: 'flex', alignItems: 'center', gap: '6px', marginTop: '2px', flexWrap: 'wrap' }}>
                            <span style={{ width: '6px', height: '6px', borderRadius: '50%', background: '#10B981' }} />
                            <span>Ready in Spooler</span>
                            {isCurrentReceipt && <strong style={{ color: '#2563EB' }}>• Active Bill Device</strong>}
                            {isCurrentKot && <strong style={{ color: '#D97706' }}>• Active KOT Device</strong>}
                          </div>
                        </div>
                      </div>

                      {/* Action buttons */}
                      <div style={{ display: 'flex', alignItems: 'center', gap: '6px', flexShrink: 0, flexWrap: 'wrap' }}>
                        <button
                          type="button"
                          onClick={() => handleQuickTestPrint(p.name)}
                          disabled={isTesting}
                          className="btn btn-secondary btn-sm"
                          style={{ fontSize: '0.72rem', padding: '3px 8px', height: '28px', display: 'flex', alignItems: 'center', gap: '4px' }}
                          title="Print a diagnostic test slip to this printer"
                        >
                          <Zap size={11} color="#D97706" />
                          <span>{isTesting ? 'Sending...' : 'Test Slip'}</span>
                        </button>
                        <button
                          type="button"
                          onClick={() => handleTestCashDrawer(p.name)}
                          disabled={testingDrawer}
                          className="btn btn-secondary btn-sm"
                          style={{ fontSize: '0.72rem', padding: '3px 8px', height: '28px', display: 'flex', alignItems: 'center', gap: '4px' }}
                          title="Send RJ11 pulse to test cash drawer connected to this printer"
                        >
                          <CreditCard size={11} color="#16A34A" />
                          <span>{testingDrawer ? 'Pulsing...' : 'Drawer'}</span>
                        </button>

                        <button
                          type="button"
                          onClick={() => onChange({ receiptPrinter: p.name })}
                          className={`btn btn-sm ${isCurrentReceipt ? 'btn-primary' : 'btn-secondary'}`}
                          style={{ fontSize: '0.72rem', padding: '3px 9px', height: '28px', display: 'flex', alignItems: 'center', gap: '4px' }}
                          title="Assign as customer bill printer"
                        >
                          {isCurrentReceipt ? <Check size={11} /> : null}
                          <span>{isCurrentReceipt ? 'Bill Printer' : 'Set as Bill'}</span>
                        </button>

                        <button
                          type="button"
                          onClick={() => onChange({ kotPrinterDevice: p.name })}
                          className="btn btn-sm"
                          style={{
                            fontSize: '0.72rem',
                            padding: '3px 9px',
                            height: '28px',
                            display: 'flex',
                            alignItems: 'center',
                            gap: '4px',
                            background: isCurrentKot ? '#C18553' : '#F1F5F9',
                            color: isCurrentKot ? '#FFFFFF' : '#475569',
                            border: isCurrentKot ? '1px solid #A86D3E' : '1px solid #CBD5E1',
                            fontWeight: 650,
                          }}
                          title="Assign as kitchen KOT printer"
                        >
                          {isCurrentKot ? <Check size={11} /> : <Flame size={11} />}
                          <span>{isCurrentKot ? 'KOT Printer' : 'Set as KOT'}</span>
                        </button>
                      </div>
                    </div>
                  );
                })}
              </div>
            )}
          </div>

          {/* ========================================================================= */}
          {/* SEND KOT ACTION & KITCHEN PRINTER SETUP CARD                              */}
          {/* ========================================================================= */}
          <div
            style={{
              padding: '20px',
              borderRadius: '12px',
              border: isKotAutoPrintActive ? '1.5px solid #C18553' : '1px solid #E2E8F0',
              background: '#FFFFFF',
              boxShadow: '0 2px 8px rgba(0,0,0,0.03)',
            }}
          >
            {/* Card Header with Status Badge */}
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '16px', flexWrap: 'wrap', gap: '8px' }}>
              <div>
                <div style={{ fontWeight: 800, fontSize: '0.98rem', color: '#1E293B', display: 'flex', alignItems: 'center', gap: '8px' }}>
                  <Flame size={18} color="#C18553" />
                  <span>Send KOT Action & Kitchen Printer Setup</span>
                </div>
                <div style={{ fontSize: '0.74rem', color: '#64748B', marginTop: '2px' }}>
                  Manage what happens when the <strong>"Send KOT"</strong> button is clicked in Live POS.
                </div>
              </div>

              <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
                <span
                  style={{
                    fontSize: '0.72rem',
                    padding: '3px 10px',
                    borderRadius: '12px',
                    background: isKotAutoPrintActive ? '#DCFCE7' : '#F1F5F9',
                    color: isKotAutoPrintActive ? '#166534' : '#64748B',
                    fontWeight: 700,
                    display: 'inline-flex',
                    alignItems: 'center',
                    gap: '4px',
                  }}
                >
                  <span style={{ width: '6px', height: '6px', borderRadius: '50%', background: isKotAutoPrintActive ? '#16A34A' : '#94A3B8' }} />
                  {isKotAutoPrintActive ? 'Instant Auto-Print Active' : 'Manual Print Only'}
                </span>

                <button
                  type="button"
                  onClick={() => setPreviewDocType('KOT')}
                  className="btn btn-sm btn-outline"
                  style={{ fontSize: '0.72rem', padding: '3px 8px', height: '26px', display: 'inline-flex', alignItems: 'center', gap: '4px' }}
                  title="Show KOT slip in live preview pane"
                >
                  <Eye size={12} />
                  <span>Preview Ticket</span>
                </button>
              </div>
            </div>

            {/* Primary Action Switch: Auto-Print on "Send KOT" */}
            <div
              style={{
                padding: '14px 16px',
                borderRadius: '10px',
                background: isKotAutoPrintActive ? '#FFFBF5' : '#F8FAFC',
                border: isKotAutoPrintActive ? '1.5px solid #F6D8BC' : '1px solid #E2E8F0',
                display: 'flex',
                justifyContent: 'space-between',
                alignItems: 'center',
                marginBottom: '16px',
                transition: 'all 0.2s ease',
              }}
            >
              <div style={{ paddingRight: '12px' }}>
                <div style={{ fontWeight: 750, fontSize: '0.90rem', color: '#1E293B', display: 'flex', alignItems: 'center', gap: '6px' }}>
                  <ChefHat size={16} color="#C18553" />
                  <span>Auto-Print Thermal Ticket on "Send KOT" Click</span>
                </div>
                <div style={{ fontSize: '0.75rem', color: '#64748B', marginTop: '3px', lineHeight: 1.4 }}>
                  When Cashier or Waiter taps <strong>Send KOT</strong> in Live POS, automatically fires an ESC/POS print job to the assigned thermal printer without showing browser dialogs.
                </div>
              </div>

              <label
                style={{
                  position: 'relative',
                  display: 'inline-block',
                  width: '46px',
                  height: '24px',
                  flexShrink: 0,
                  cursor: 'pointer',
                }}
              >
                <input
                  type="checkbox"
                  checked={form.printKotWhenSent ?? true}
                  onChange={(e) => onChange({ printKotWhenSent: e.target.checked, kotPrinter: true })}
                  style={{ opacity: 0, width: 0, height: 0 }}
                />
                <span
                  style={{
                    position: 'absolute',
                    cursor: 'pointer',
                    top: 0,
                    left: 0,
                    right: 0,
                    bottom: 0,
                    backgroundColor: (form.printKotWhenSent ?? true) ? '#16A34A' : '#CBD5E1',
                    borderRadius: '24px',
                    transition: '0.2s',
                  }}
                >
                  <span
                    style={{
                      position: 'absolute',
                      content: '""',
                      height: '18px',
                      width: '18px',
                      left: (form.printKotWhenSent ?? true) ? '25px' : '3px',
                      bottom: '3px',
                      backgroundColor: 'white',
                      borderRadius: '50%',
                      transition: '0.2s',
                      boxShadow: '0 1px 3px rgba(0,0,0,0.2)',
                    }}
                  />
                </span>
              </label>
            </div>

            {/* Dedicated Device Selection & Quick Test Slip */}
            <div className="grid-2" style={{ marginBottom: '14px' }}>
              <div className="form-group" style={{ marginBottom: 0 }}>
                <label className="form-label" style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                  <span>Kitchen / KOT Thermal Device</span>
                  {form.kotPrinterDevice && (
                    <span style={{ fontSize: '0.68rem', color: '#16A34A', fontWeight: 700 }}>Dedicated Device</span>
                  )}
                </label>
                <div style={{ display: 'flex', gap: '8px' }}>
                  <select
                    className="select"
                    style={{ flex: 1 }}
                    value={form.kotPrinterDevice || ''}
                    onChange={(e) => onChange({ kotPrinterDevice: e.target.value })}
                  >
                    <option value="">Same as Bill Printer ({form.receiptPrinter || 'Default Spooler'})</option>
                    {printers.map((p) => (
                      <option key={p.name} value={p.name}>
                        {p.name} {p.isDefault ? '(Default Windows)' : ''}
                      </option>
                    ))}
                    {printers.length === 0 && (
                      <option value="Thermal POS-80">Standard Thermal 80mm</option>
                    )}
                  </select>

                  <button
                    type="button"
                    onClick={handleTestKotSlipPrint}
                    disabled={testingKot}
                    className="btn btn-secondary btn-sm"
                    style={{
                      whiteSpace: 'nowrap',
                      display: 'inline-flex',
                      alignItems: 'center',
                      gap: '4px',
                      fontSize: '0.74rem',
                      fontWeight: 700,
                      color: '#C18553',
                      borderColor: '#E8CFB8',
                    }}
                    title="Send a sample KOT ticket to verify thermal printer responsiveness"
                  >
                    <Zap size={12} color="#C18553" />
                    <span>{testingKot ? 'Printing...' : 'Test KOT'}</span>
                  </button>
                </div>
              </div>

              <div className="form-group" style={{ marginBottom: 0 }}>
                <label className="form-label">{t.kotCopiesLabel || 'KOT Print Copies'}</label>
                <select
                  className="select"
                  value={form.kotCopies || '1'}
                  onChange={(e) => onChange({ kotCopies: e.target.value })}
                >
                  <option value="1">1 Copy (Kitchen / Chef Only)</option>
                  <option value="2">2 Copies (Kitchen + Captain / Pantry)</option>
                  <option value="3">3 Copies (Kitchen + Bar + Cashier)</option>
                </select>
              </div>
            </div>

            {/* Additional KOT Options */}
            <div
              style={{
                display: 'grid',
                gridTemplateColumns: 'repeat(auto-fit, minmax(220px, 1fr))',
                gap: '10px',
                paddingTop: '10px',
                borderTop: '1px solid #F1F5F9',
              }}
            >
              <label
                style={{
                  display: 'flex',
                  alignItems: 'center',
                  gap: '8px',
                  fontSize: '0.80rem',
                  fontWeight: 600,
                  color: '#334155',
                  cursor: 'pointer',
                }}
              >
                <input
                  type="checkbox"
                  checked={form.cutPaper ?? true}
                  onChange={(e) => onChange({ cutPaper: e.target.checked })}
                  style={{ width: '16px', height: '16px' }}
                />
                <span>Auto-Cut Paper on KOT (ESC/POS)</span>
              </label>

              <label
                style={{
                  display: 'flex',
                  alignItems: 'center',
                  gap: '8px',
                  fontSize: '0.80rem',
                  fontWeight: 600,
                  color: '#334155',
                  cursor: 'pointer',
                }}
              >
                <input
                  type="checkbox"
                  checked={form.kotPrinter ?? true}
                  onChange={(e) => onChange({ kotPrinter: e.target.checked })}
                  style={{ width: '16px', height: '16px' }}
                />
                <span>Enable KOT Subsystem in POS</span>
              </label>

              <label
                style={{
                  display: 'flex',
                  alignItems: 'center',
                  gap: '8px',
                  fontSize: '0.80rem',
                  fontWeight: 600,
                  color: '#334155',
                  cursor: 'pointer',
                }}
              >
                <input
                  type="checkbox"
                  checked={form.kotSoundAlert ?? true}
                  onChange={(e) => onChange({ kotSoundAlert: e.target.checked })}
                  style={{ width: '16px', height: '16px' }}
                />
                <Volume2 size={14} color={(form.kotSoundAlert ?? true) ? '#16A34A' : '#94A3B8'} />
                <span>Play Sound Alert on Send KOT</span>
              </label>
            </div>
          </div>

          {/* Customer Receipt Printer Profile Card */}
          <div
            style={{
              padding: '20px',
              borderRadius: '12px',
              border: '1px solid var(--apple-border, #EEDFCF)',
              background: '#FFFFFF',
            }}
          >
            <div style={{ fontWeight: 700, fontSize: '0.96rem', color: '#1E293B', marginBottom: '14px' }}>
              Customer Bill Receipt Printer Settings
            </div>

            <div className="grid-2" style={{ marginBottom: '14px' }}>
              <div className="form-group" style={{ marginBottom: 0 }}>
                <label className="form-label">Selected Bill Hardware Printer</label>
                <select
                  className="select"
                  value={form.receiptPrinter || (printers[0]?.name ?? 'Default Thermal (80mm)')}
                  onChange={(e) => {
                    const val = e.target.value;
                    onChange({ receiptPrinter: val });
                    setPaperPreview(val.includes('58mm') ? '58mm' : '80mm');
                  }}
                >
                  {printers.map((p) => (
                    <option key={p.name} value={p.name}>
                      {p.name} {p.isDefault ? '(Default Windows)' : ''}
                    </option>
                  ))}
                  {printers.length === 0 && (
                    <>
                      <option value="Default Thermal (80mm)">Standard 80mm Roll (3-Inch Thermal)</option>
                      <option value="Thermal 58mm Compact">Compact 58mm Roll (2-Inch Thermal)</option>
                      <option value="Browser Print Dialog">Browser Native Dialog (A4 / Desktop)</option>
                    </>
                  )}
                </select>
              </div>

              <div className="form-group" style={{ marginBottom: 0 }}>
                <label className="form-label">Paper Width Profile</label>
                <select
                  className="select"
                  value={paperPreview}
                  onChange={(e) => {
                    const val = e.target.value as '80mm' | '58mm';
                    setPaperPreview(val);
                    onChange({ paperWidth: val });
                  }}
                >
                  <option value="80mm">Standard 80mm Roll (3-Inch POS Receipt)</option>
                  <option value="58mm">Compact 58mm Roll (2-Inch Handheld Receipt)</option>
                </select>
              </div>
            </div>

            <div className="grid-2">
              <div className="form-group" style={{ marginBottom: 0 }}>
                <label className="form-label">{t.receiptCopiesLabel || 'Receipt Print Copies'}</label>
                <select
                  className="select"
                  value={form.receiptCopies || '1'}
                  onChange={(e) => onChange({ receiptCopies: e.target.value })}
                >
                  <option value="1">1 Copy (Customer Receipt)</option>
                  <option value="2">2 Copies (Customer + Merchant Copy)</option>
                </select>
              </div>

              <div className="form-group" style={{ marginBottom: 0 }}>
                <label className="form-label">Auto Paper-Cut & Cash Drawer</label>
                <div style={{ display: 'flex', gap: '8px', marginTop: '4px' }}>
                  <label
                    style={{
                      display: 'flex',
                      alignItems: 'center',
                      gap: '6px',
                      fontSize: '0.8rem',
                      fontWeight: 600,
                      cursor: 'pointer',
                    }}
                  >
                    <input
                      type="checkbox"
                      checked={form.cutPaper ?? true}
                      onChange={(e) => onChange({ cutPaper: e.target.checked })}
                    />
                    <span>Cut Paper</span>
                  </label>

                  <label
                    style={{
                      display: 'flex',
                      alignItems: 'center',
                      gap: '6px',
                      fontSize: '0.8rem',
                      fontWeight: 600,
                      cursor: 'pointer',
                      marginLeft: '8px',
                    }}
                  >
                    <input
                      type="checkbox"
                      checked={form.openCashDrawer ?? false}
                      onChange={(e) => onChange({ openCashDrawer: e.target.checked })}
                    />
                    <span>Kick Cash Drawer</span>
                  </label>
                  <button
                    type="button"
                    onClick={() => handleTestCashDrawer()}
                    disabled={testingDrawer}
                    className="btn btn-secondary btn-sm"
                    style={{ fontSize: '0.72rem', padding: '2px 8px', height: '26px', display: 'inline-flex', alignItems: 'center', gap: '4px', marginLeft: 'auto' }}
                    title="Send a test RJ11 kick pulse to cash drawer"
                  >
                    <CreditCard size={12} color="#16A34A" />
                    <span>{testingDrawer ? 'Pulsing...' : 'Test Drawer Kick'}</span>
                  </button>
                </div>
              </div>
            </div>
          </div>

          {/* POS Automation & Silent 1-Click Print */}
          <div
            style={{
              padding: '20px',
              borderRadius: '12px',
              border: '1px solid var(--apple-border, #EEDFCF)',
              background: '#FFFFFF',
              display: 'flex',
              flexDirection: 'column',
              gap: '12px',
            }}
          >
            <div style={{ fontWeight: 700, fontSize: '0.96rem', color: '#1E293B' }}>
              Automation Rules & Silent POS Printing
            </div>

            {/* Direct Silent Thermal Print Toggle */}
            <label
              style={{
                display: 'flex',
                justifyContent: 'space-between',
                alignItems: 'center',
                padding: '12px 14px',
                borderRadius: '8px',
                background: form.directPrintEnabled ? '#F0FDF4' : '#F8FAFC',
                border: form.directPrintEnabled ? '1px solid #86EFAC' : '1px solid #E2E8F0',
                cursor: 'pointer',
              }}
            >
              <div>
                <div style={{ fontWeight: 700, fontSize: '0.88rem', color: '#0F172A', display: 'flex', alignItems: 'center', gap: '6px' }}>
                  <Zap size={14} color="#16A34A" />
                  <span>Direct Silent Thermal Print (Bypass Browser Dialog)</span>
                </div>
                <div style={{ fontSize: '0.74rem', color: '#64748B', marginTop: '2px' }}>
                  When clicking "Print Receipt" or "Send KOT" in POS, routes directly to the hardware spooler without showing the browser print popup.
                </div>
              </div>
              <input
                type="checkbox"
                checked={form.directPrintEnabled ?? true}
                onChange={(e) => onChange({ directPrintEnabled: e.target.checked })}
                style={{ width: '18px', height: '18px', marginLeft: '12px' }}
              />
            </label>

            {/* Auto Print on Payment Settlement */}
            <label
              style={{
                display: 'flex',
                justifyContent: 'space-between',
                alignItems: 'center',
                padding: '12px 14px',
                borderRadius: '8px',
                background: '#F8FAFC',
                border: '1px solid #E2E8F0',
                cursor: 'pointer',
              }}
            >
              <div>
                <div style={{ fontWeight: 600, fontSize: '0.86rem' }}>Auto-Print Receipt on Payment Settlement</div>
                <div style={{ fontSize: '0.72rem', color: '#64748B' }}>
                  Automatically triggers bill printout when cash/card/UPI payment is settled.
                </div>
              </div>
              <input
                type="checkbox"
                checked={form.printReceiptOnPayment ?? false}
                onChange={(e) => onChange({ printReceiptOnPayment: e.target.checked })}
                style={{ width: '16px', height: '16px', marginLeft: '12px' }}
              />
            </label>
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
              <span style={{ fontSize: '0.8rem', fontWeight: 700, color: '#334155', display: 'flex', alignItems: 'center', gap: '6px' }}>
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
              onPaperSizeChange={(val) => { setPaperPreview(val); onChange({ paperWidth: val }); }}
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
