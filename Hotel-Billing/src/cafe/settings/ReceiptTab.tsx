import React, { useState } from 'react';
import { CafeSettingsConfig } from '../../types';
import { ReceiptPreview } from './ReceiptPreview';
import { Printer, Eye, HelpCircle } from 'lucide-react';

interface ReceiptTabProps {
  form: CafeSettingsConfig;
  onChange: (updates: Partial<CafeSettingsConfig>) => void;
  t: any;
  onOpenTestModal: () => void;
}

export const ReceiptTab: React.FC<ReceiptTabProps> = ({
  form,
  onChange,
  t,
  onOpenTestModal,
}) => {
  const paperSize = (form.paperWidth as '80mm' | '58mm') || '80mm';
  const [orderMode, setOrderMode] = useState<'DINE_IN' | 'TAKEAWAY'>('DINE_IN');

  const handlePaperSizeChange = (size: '80mm' | '58mm') => {
    onChange({ paperWidth: size });
  };

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: '22px' }}>
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: '10px' }}>
        <div>
          <h3 className="settings-panel-title">{t.tabReceipt || 'Receipt & Bill Design'}</h3>
          <p className="settings-panel-subtitle">
            {t.receiptSubtitle || 'Customize thermal paper format, invoice numbering, header/footer text, and inspect live preview.'}
          </p>
        </div>

        <button
          type="button"
          onClick={onOpenTestModal}
          className="btn btn-secondary btn-sm"
          style={{ display: 'flex', alignItems: 'center', gap: '6px' }}
        >
          <Printer size={14} />
          <span>Test Print Sample</span>
        </button>
      </div>

      {/* 2-Column Responsive Layout: Controls (Left) + Live Thermal Preview (Right) */}
      <div className="settings-split-grid">
        {/* Left Column: Form Controls */}
        <div style={{ display: 'flex', flexDirection: 'column', gap: '18px' }}>
          {/* Invoice Identifiers Card */}
          <div
            style={{
              padding: '18px',
              borderRadius: '12px',
              border: '1px solid var(--apple-border, #EEDFCF)',
              background: '#FFFFFF',
            }}
          >
            <div style={{ fontWeight: 700, fontSize: '0.92rem', color: '#1E293B', marginBottom: '14px' }}>
              Invoice Numbering Sequence
            </div>

            <div className="grid-2">
              <div className="form-group" style={{ marginBottom: 0 }}>
                <label className="form-label">{t.invoicePrefixLabel || 'Invoice Series Prefix'}</label>
                <input
                  type="text"
                  className="input"
                  value={form.invoicePrefix || 'INV'}
                  onChange={(e) => onChange({ invoicePrefix: e.target.value.toUpperCase() })}
                  placeholder="e.g. INV, BILL, CAFE"
                  maxLength={10}
                />
              </div>

              <div className="form-group" style={{ marginBottom: 0 }}>
                <label className="form-label">{t.nextInvoiceLabel || 'Next Invoice Number'}</label>
                <input
                  type="number"
                  className="input"
                  value={form.nextInvoice || 1004}
                  onChange={(e) => onChange({ nextInvoice: Number(e.target.value) })}
                  min={1}
                />
              </div>
            </div>
          </div>

          {/* Header & Footer Custom Text Card */}
          <div
            style={{
              padding: '18px',
              borderRadius: '12px',
              border: '1px solid var(--apple-border, #EEDFCF)',
              background: '#FFFFFF',
            }}
          >
            <div style={{ fontWeight: 700, fontSize: '0.92rem', color: '#1E293B', marginBottom: '14px' }}>
              Receipt Headers & Disclaimers
            </div>

            <div className="form-group">
              <label className="form-label">{t.receiptHeaderLabel || 'Welcome Tagline / Sub-Header'}</label>
              <input
                type="text"
                className="input"
                value={form.receiptHeader || ''}
                onChange={(e) => onChange({ receiptHeader: e.target.value })}
                placeholder="e.g. Welcome to AJALKAR Cafe & Bistro"
              />
            </div>

            <div className="form-group">
              <label className="form-label">{t.receiptFooterLabel || 'Footer Thank You Message'}</label>
              <input
                type="text"
                className="input"
                value={form.receiptFooter || ''}
                onChange={(e) => onChange({ receiptFooter: e.target.value })}
                placeholder="e.g. Thank you for dining with us! Please visit again."
              />
            </div>

            <div className="form-group" style={{ marginBottom: 0 }}>
              <label className="form-label">{t.declarationLabel || 'Statutory GST Declaration'}</label>
              <textarea
                className="input"
                rows={2}
                value={form.gstDeclaration || ''}
                onChange={(e) => onChange({ gstDeclaration: e.target.value })}
                placeholder="Certified that the particulars given above are true and correct."
                style={{ resize: 'vertical' }}
              />
            </div>
          </div>

          {/* Display Toggles Card */}
          <div
            style={{
              padding: '18px',
              borderRadius: '12px',
              border: '1px solid var(--apple-border, #EEDFCF)',
              background: '#FFFFFF',
              display: 'flex',
              flexDirection: 'column',
              gap: '12px',
            }}
          >
            <div style={{ fontWeight: 700, fontSize: '0.92rem', color: '#1E293B' }}>
              Visible Elements on Bill Printout
            </div>

            {[
              {
                key: 'showGstin',
                label: 'Print GSTIN Number',
                desc: 'Print business GST identification number on customer receipt',
                val: form.showGstin ?? true,
              },
              {
                key: 'showAddressContact',
                label: 'Print Contact Details & Address',
                desc: 'Print cafe street address, contact phone and email',
                val: form.showAddressContact ?? true,
              },
              {
                key: 'showTaxBreakdown',
                label: 'Detailed Tax Breakdown Table',
                desc: 'Show individual CGST & SGST percentage and tax amounts',
                val: form.showTaxBreakdown ?? true,
              },
            ].map((item) => (
              <div
                key={item.key}
                onClick={() => onChange({ [item.key]: !item.val })}
                style={{
                  display: 'flex',
                  justifyContent: 'space-between',
                  alignItems: 'center',
                  padding: '12px 14px',
                  borderRadius: '10px',
                  background: '#F8FAFC',
                  border: '1px solid #E2E8F0',
                  cursor: 'pointer',
                  userSelect: 'none',
                  transition: 'background 0.15s ease, border-color 0.15s ease',
                }}
              >
                <div>
                  <div style={{ fontWeight: 600, fontSize: '0.86rem', color: '#1E293B' }}>{item.label}</div>
                  <div style={{ fontSize: '0.74rem', color: '#64748B', marginTop: '2px' }}>{item.desc}</div>
                </div>

                {/* Mobile-Style On/Off Toggle Switch */}
                <div
                  style={{
                    position: 'relative',
                    width: '44px',
                    height: '24px',
                    borderRadius: '999px',
                    backgroundColor: item.val ? 'var(--primary, #C18553)' : '#CBD5E1',
                    transition: 'background-color 0.2s ease',
                    flexShrink: 0,
                    marginLeft: '14px',
                  }}
                >
                  <div
                    style={{
                      position: 'absolute',
                      top: '2px',
                      left: item.val ? '22px' : '2px',
                      width: '20px',
                      height: '20px',
                      borderRadius: '50%',
                      backgroundColor: '#FFFFFF',
                      boxShadow: '0 1px 3px rgba(0,0,0,0.25)',
                      transition: 'left 0.2s cubic-bezier(0.4, 0, 0.2, 1)',
                    }}
                  />
                </div>
              </div>
            ))}
          </div>
        </div>

        {/* Right Column: Live Sticky Simulator */}
        <div className="settings-preview-sidebar">
          <ReceiptPreview
            form={form}
            paperSize={paperSize}
            orderMode={orderMode}
            onPaperSizeChange={handlePaperSizeChange}
            onOrderModeChange={setOrderMode}
            t={t}
          />
        </div>
      </div>
    </div>
  );
};
