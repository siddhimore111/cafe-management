import React, { useState } from 'react';
import { CafeSettingsConfig } from '../../types';
import { Printer } from 'lucide-react';
import { ReceiptPreview } from './ReceiptPreview';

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

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: '22px' }}>
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: '10px' }}>
        <div>
          <h3 className="settings-panel-title">{t.tabPrinter || 'Hardware & Printer Configuration'}</h3>
          <p className="settings-panel-subtitle">
            {t.printerSubtitle || 'Configure thermal paper width, ESC/POS hardware, kitchen KOT automation, and print copy quantities.'}
          </p>
        </div>

        <button
          type="button"
          onClick={onOpenTestModal}
          className="btn btn-secondary btn-sm"
          style={{ display: 'flex', alignItems: 'center', gap: '6px' }}
        >
          <Printer size={14} />
          <span>Launch Print Test</span>
        </button>
      </div>

      {/* 2-Column Split: Hardware Settings on Left + Live Thermal / Status Simulator on Right */}
      <div className="settings-split-grid">
        {/* Left Column: Printer Hardware Options */}
        <div style={{ display: 'flex', flexDirection: 'column', gap: '18px' }}>
          {/* Main Thermal Receipt Printer Card */}
          <div
            style={{
              padding: '20px',
              borderRadius: '12px',
              border: '1px solid var(--apple-border, #EEDFCF)',
              background: '#FFFFFF',
            }}
          >
            <div style={{ fontWeight: 700, fontSize: '0.96rem', color: '#1E293B', marginBottom: '14px' }}>
              Customer Receipt Printer Profile
            </div>

            <div className="grid-2">
              <div className="form-group" style={{ marginBottom: 0 }}>
                <label className="form-label">{t.receiptPrinterProfileLabel || 'Thermal Paper Width Profile'}</label>
                <select
                  className="select"
                  value={form.receiptPrinter || 'Default Thermal (80mm)'}
                  onChange={(e) => {
                    const val = e.target.value;
                    onChange({ receiptPrinter: val });
                    setPaperPreview(val.includes('58mm') ? '58mm' : '80mm');
                  }}
                >
                  <option value="Default Thermal (80mm)">Standard 80mm Roll (3-Inch Thermal)</option>
                  <option value="Thermal 58mm Compact">Compact 58mm Roll (2-Inch Thermal / Handheld)</option>
                  <option value="Browser Print Dialog">Browser Native Dialog (A4 / Laser / Desktop)</option>
                </select>
              </div>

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
            </div>
          </div>

          {/* Kitchen KOT Printer Card */}
          <div
            style={{
              padding: '20px',
              borderRadius: '12px',
              border: '1px solid var(--apple-border, #EEDFCF)',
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

              <div className="form-group" style={{ marginBottom: 0 }}>
                <label className="form-label">{t.thermalCmdLabel || 'Thermal Command Set'}</label>
                <select className="select" defaultValue="ESC_POS">
                  <option value="ESC_POS">Standard ESC/POS (Epson / Star / TVS compatible)</option>
                  <option value="TEXT_RAW">Generic Raw Text</option>
                </select>
              </div>
            </div>
          </div>

          {/* POS Automation Triggers */}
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
              Automation Rules & Triggers
            </div>

            <label
              style={{
                display: 'flex',
                justifyContent: 'space-between',
                alignItems: 'center',
                padding: '10px 12px',
                borderRadius: '8px',
                background: '#F8FAFC',
                border: '1px solid #E2E8F0',
                cursor: 'pointer',
              }}
            >
              <div>
                <div style={{ fontWeight: 600, fontSize: '0.86rem' }}>Auto-Print Receipt on Payment Settlement</div>
                <div style={{ fontSize: '0.72rem', color: '#64748B' }}>
                  Automatically triggers receipt printing when bill is marked as paid in Live POS.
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
