import React, { useState, useEffect } from 'react';
import { CafeSettingsConfig } from '../../types';
import {
  Printer,
  RefreshCw,
  CheckCircle2,
  AlertCircle,
  Cpu,
  Zap,
  Scissors,
  HelpCircle,
  Check,
  ChevronDown,
  ChevronUp,
} from 'lucide-react';
import { ReceiptPreview } from './ReceiptPreview';
import {
  getHardwarePrinters,
  triggerHardwareTestPrint,
  CafePrinterDevice,
} from '../../services/hardwarePrintService';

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
    form.receiptPrinter?.includes('58mm') ? '58mm' : '80mm'
  );
  const [orderMode, setOrderMode] = useState<'DINE_IN' | 'TAKEAWAY'>('DINE_IN');

  // Hardware scanner state
  const [printers, setPrinters] = useState<CafePrinterDevice[]>([]);
  const [isScanning, setIsScanning] = useState<boolean>(false);
  const [lastScanned, setLastScanned] = useState<Date | null>(null);
  const [testingPrinter, setTestingPrinter] = useState<string | null>(null);
  const [testNotification, setTestNotification] = useState<{ type: 'success' | 'error'; message: string } | null>(null);
  const [showTroubleshooter, setShowTroubleshooter] = useState<boolean>(false);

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

  const hasThermalCandidate = printers.some((p) => p.isThermalCandidate);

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
            {t.printerSubtitle || 'Live Windows spooler detection, ESC/POS hardware connectivity, paper width, and automated silent printing.'}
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
        {/* Left Column: Real Hardware Cards */}
        <div style={{ display: 'flex', flexDirection: 'column', gap: '18px' }}>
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
                        border: isCurrentReceipt
                          ? '1.5px solid #2563EB'
                          : '1px solid #E2E8F0',
                        background: isCurrentReceipt ? '#F0F7FF' : '#FFFFFF',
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
                            background: isCurrentReceipt ? '#DBEAFE' : '#F1F5F9',
                            display: 'flex',
                            alignItems: 'center',
                            justifyContent: 'center',
                            flexShrink: 0,
                          }}
                        >
                          <Printer size={16} color={isCurrentReceipt ? '#2563EB' : '#64748B'} />
                        </div>

                        <div style={{ minWidth: 0 }}>
                          <div style={{ display: 'flex', alignItems: 'center', gap: '6px', flexWrap: 'wrap' }}>
                            <span style={{ fontWeight: 700, fontSize: '0.88rem', color: '#1E293B' }}>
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
                          <div style={{ fontSize: '0.72rem', color: '#64748B', display: 'flex', alignItems: 'center', gap: '6px', marginTop: '2px' }}>
                            <span style={{ width: '6px', height: '6px', borderRadius: '50%', background: '#10B981' }} />
                            <span>Ready in Spooler</span>
                            {isCurrentReceipt && <strong style={{ color: '#2563EB' }}>• Active Receipt Device</strong>}
                            {isCurrentKot && <strong style={{ color: '#059669' }}>• Active KOT Device</strong>}
                          </div>
                        </div>
                      </div>

                      {/* Action buttons */}
                      <div style={{ display: 'flex', alignItems: 'center', gap: '6px', flexShrink: 0 }}>
                        <button
                          type="button"
                          onClick={() => handleQuickTestPrint(p.name)}
                          disabled={isTesting}
                          className="btn btn-secondary btn-sm"
                          style={{ fontSize: '0.74rem', padding: '4px 8px', height: '28px', display: 'flex', alignItems: 'center', gap: '4px' }}
                          title="Print a diagnostic test slip to this printer"
                        >
                          <Zap size={12} color="#D97706" />
                          <span>{isTesting ? 'Sending...' : 'Test Slip'}</span>
                        </button>

                        <button
                          type="button"
                          onClick={() => onChange({ receiptPrinter: p.name })}
                          className={`btn btn-sm ${isCurrentReceipt ? 'btn-primary' : 'btn-secondary'}`}
                          style={{ fontSize: '0.74rem', padding: '4px 10px', height: '28px', display: 'flex', alignItems: 'center', gap: '4px' }}
                        >
                          {isCurrentReceipt ? <Check size={12} /> : null}
                          <span>{isCurrentReceipt ? 'Selected' : 'Use as Bill Printer'}</span>
                        </button>
                      </div>
                    </div>
                  );
                })}
              </div>
            )}
          </div>

          {/* Customer Receipt Printer Profile Card */}
          <div
            style={{
              padding: '20px',
              borderRadius: '12px',
              border: '1px solid var(--apple-border, #E9E9E7)',
              background: '#FFFFFF',
            }}
          >
            <div style={{ fontWeight: 700, fontSize: '0.96rem', color: '#1E293B', marginBottom: '14px' }}>
              Customer Receipt Printer Settings
            </div>

            <div className="grid-2" style={{ marginBottom: '14px' }}>
              <div className="form-group" style={{ marginBottom: 0 }}>
                <label className="form-label">Selected Hardware Printer</label>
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
                </div>
              </div>
            </div>
          </div>

          {/* Kitchen KOT Printer Card */}
          <div
            style={{
              padding: '20px',
              borderRadius: '12px',
              border: '1px solid var(--apple-border, #E9E9E7)',
              background: '#FFFFFF',
            }}
          >
            <div style={{ fontWeight: 700, fontSize: '0.96rem', color: '#1E293B', marginBottom: '14px' }}>
              Kitchen Order Ticket (KOT) Setup
            </div>

            <div className="grid-2" style={{ marginBottom: '16px' }}>
              <div
                style={{
                  padding: '12px 14px',
                  borderRadius: '8px',
                  background: '#F8FAFC',
                  border: '1px solid #E2E8F0',
                  display: 'flex',
                  justifyContent: 'space-between',
                  alignItems: 'center',
                }}
              >
                <div>
                  <div style={{ fontWeight: 600, fontSize: '0.86rem' }}>Enable KOT Printing</div>
                  <div style={{ fontSize: '0.72rem', color: '#64748B' }}>Send physical tickets to the kitchen</div>
                </div>
                <input
                  type="checkbox"
                  checked={form.kotPrinter ?? true}
                  onChange={(e) => onChange({ kotPrinter: e.target.checked })}
                  style={{ width: '16px', height: '16px' }}
                />
              </div>

              <div
                style={{
                  padding: '12px 14px',
                  borderRadius: '8px',
                  background: '#F8FAFC',
                  border: '1px solid #E2E8F0',
                  display: 'flex',
                  justifyContent: 'space-between',
                  alignItems: 'center',
                }}
              >
                <div>
                  <div style={{ fontWeight: 600, fontSize: '0.86rem' }}>Auto-print on Order Punch</div>
                  <div style={{ fontSize: '0.72rem', color: '#64748B' }}>Fire KOT directly when sent</div>
                </div>
                <input
                  type="checkbox"
                  checked={form.printKotWhenSent ?? false}
                  onChange={(e) => onChange({ printKotWhenSent: e.target.checked })}
                  style={{ width: '16px', height: '16px' }}
                />
              </div>
            </div>

            <div className="grid-2">
              <div className="form-group" style={{ marginBottom: 0 }}>
                <label className="form-label">Dedicated Kitchen KOT Printer</label>
                <select
                  className="select"
                  value={form.kotPrinterDevice || form.receiptPrinter || (printers[0]?.name ?? '')}
                  onChange={(e) => onChange({ kotPrinterDevice: e.target.value })}
                >
                  <option value="">Same as Receipt Printer ({form.receiptPrinter || 'Default'})</option>
                  {printers.map((p) => (
                    <option key={p.name} value={p.name}>
                      {p.name}
                    </option>
                  ))}
                </select>
              </div>

              <div className="form-group" style={{ marginBottom: 0 }}>
                <label className="form-label">{t.kotCopiesLabel || 'KOT Print Copies'}</label>
                <select
                  className="select"
                  value={form.kotCopies || '1'}
                  onChange={(e) => onChange({ kotCopies: e.target.value })}
                >
                  <option value="1">1 Copy (Kitchen / Chef)</option>
                  <option value="2">2 Copies (Kitchen + Captain)</option>
                  <option value="3">3 Copies (Kitchen + Bar + Cashier)</option>
                </select>
              </div>
            </div>
          </div>

          {/* POS Automation & Silent 1-Click Print */}
          <div
            style={{
              padding: '20px',
              borderRadius: '12px',
              border: '1px solid var(--apple-border, #E9E9E7)',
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
                  When clicking "Print Receipt" in POS, sends directly to the hardware spooler without showing the browser print popup.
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
                <Printer size={14} color="#2563EB" />
                Live Thermal Simulation
              </span>
              <span
                style={{
                  fontSize: '0.7rem',
                  fontWeight: 700,
                  background: '#EDF3EC',
                  color: '#2A6836',
                  padding: '2px 8px',
                  borderRadius: '999px',
                }}
              >
                {paperPreview}
              </span>
            </div>

            <ReceiptPreview
              form={form}
              paperSize={paperPreview}
              orderMode={orderMode}
              onPaperSizeChange={setPaperPreview}
              onOrderModeChange={setOrderMode}
              t={t}
            />
          </div>
        </div>
      </div>
    </div>
  );
};
