import React, { useState } from 'react';
import { Modal } from '../../common/Modal';
import { CafeSettingsConfig } from '../../types';
import { ReceiptPreview } from './ReceiptPreview';
import { Printer, ReceiptIndianRupee } from 'lucide-react';

interface PrinterTestModalProps {
  isOpen: boolean;
  onClose: () => void;
  form: CafeSettingsConfig;
  t: any;
}

export const PrinterTestModal: React.FC<PrinterTestModalProps> = ({
  isOpen,
  onClose,
  form,
  t,
}) => {
  const [testMode, setTestMode] = useState<'receipt' | 'diagnostic'>('receipt');
  const [paperSize, setPaperSize] = useState<'80mm' | '58mm'>('80mm');
  const [orderMode, setOrderMode] = useState<'DINE_IN' | 'TAKEAWAY'>('DINE_IN');

  const handlePrint = () => {
    window.print();
  };

  return (
    <Modal isOpen={isOpen} onClose={onClose} title="Thermal Hardware Print Test" maxWidth="520px">
      <div style={{ display: 'flex', flexDirection: 'column', gap: '16px' }}>
        {/* Mode Switcher */}
        <div
          className="no-print"
          style={{
            display: 'flex',
            background: '#F1F5F9',
            padding: '4px',
            borderRadius: '8px',
            gap: '4px',
          }}
        >
          <button
            type="button"
            onClick={() => setTestMode('receipt')}
            style={{
              flex: 1,
              padding: '8px',
              borderRadius: '6px',
              border: 'none',
              background: testMode === 'receipt' ? 'var(--apple-text-primary, #332218)' : 'transparent',
              color: testMode === 'receipt' ? '#FFFFFF' : '#475569',
              fontWeight: 700,
              fontSize: '0.80rem',
              cursor: 'pointer',
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center',
              gap: '6px',
            }}
          >
            <ReceiptIndianRupee size={14} />
            <span>Customer Sample Bill</span>
          </button>
          <button
            type="button"
            onClick={() => setTestMode('diagnostic')}
            style={{
              flex: 1,
              padding: '8px',
              borderRadius: '6px',
              border: 'none',
              background: testMode === 'diagnostic' ? 'var(--apple-text-primary, #332218)' : 'transparent',
              color: testMode === 'diagnostic' ? '#FFFFFF' : '#475569',
              fontWeight: 700,
              fontSize: '0.80rem',
              cursor: 'pointer',
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center',
              gap: '6px',
            }}
          >
            <Printer size={14} />
            <span>Hardware Diagnostic Slip</span>
          </button>
        </div>

        {/* Printable Area */}
        {testMode === 'receipt' ? (
          <ReceiptPreview
            form={form}
            paperSize={paperSize}
            orderMode={orderMode}
            onPaperSizeChange={setPaperSize}
            onOrderModeChange={setOrderMode}
            t={t}
          />
        ) : (
          <div
            id="printable-receipt-slip"
            style={{
              border: '1px solid #CBD5E1',
              borderRadius: '8px',
              padding: '20px',
              background: '#FFFFFF',
              fontFamily: 'monospace',
              maxWidth: '320px',
              margin: '0 auto',
              color: '#000000',
              fontSize: '11px',
              lineHeight: 1.5,
            }}
          >
            <div style={{ textAlign: 'center', borderBottom: '2px dashed #000', paddingBottom: '8px', marginBottom: '8px' }}>
              <div style={{ fontWeight: 900, fontSize: '13px' }}>*** PRINTER TEST SLIP ***</div>
              <div style={{ fontWeight: 700 }}>{form.restaurantName || 'CAFE & BISTRO'}</div>
              <div style={{ color: '#555' }}>{new Date().toLocaleString('en-IN')}</div>
            </div>

            <div style={{ borderBottom: '1px solid #000', paddingBottom: '6px', marginBottom: '6px' }}>
              <div><strong>Profile:</strong> {form.receiptPrinter || 'Default Thermal (80mm)'}</div>
              <div><strong>KOT Enabled:</strong> {form.kotPrinter ? 'YES' : 'NO'}</div>
              <div><strong>Status:</strong> ESC/POS READY</div>
              <div><strong>Encoding:</strong> UTF-8</div>
            </div>

            <div style={{ textAlign: 'center', borderBottom: '1px dashed #000', paddingBottom: '6px', marginBottom: '6px' }}>
              <div>- - - - FONT & ALIGNMENT TEST - - - -</div>
              <div>NORMAL / <b>BOLD</b> / <i>ITALIC</i></div>
              <div>================================</div>
              <div style={{ letterSpacing: '4px', fontWeight: 900, marginTop: '4px' }}>||||| | |||| |||||</div>
              <div style={{ fontSize: '10px' }}>* HARDWARE-OK *</div>
            </div>

            <div style={{ textAlign: 'center', fontSize: '10px', fontWeight: 600 }}>
              Hardware diagnostic passed. Ready for live POS billing & KOT printouts.
            </div>
          </div>
        )}

        <div className="modal-footer no-print" style={{ margin: '8px -24px -24px -24px', padding: '16px 24px' }}>
          <button type="button" onClick={onClose} className="btn btn-secondary no-print">
            Close
          </button>
          <button
            type="button"
            onClick={handlePrint}
            className="btn btn-cafe no-print"
            style={{ display: 'flex', alignItems: 'center', gap: '6px' }}
          >
            <Printer size={14} />
            <span>Print {testMode === 'receipt' ? 'ReceiptIndianRupee' : 'Diagnostic'}</span>
          </button>
        </div>
      </div>
    </Modal>
  );
};
