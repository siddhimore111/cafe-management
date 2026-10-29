import React, { useState } from 'react';
import { Modal } from '../../common/Modal';
import { CafeSettingsConfig } from '../../types';
import { ReceiptPreview } from './ReceiptPreview';
import { Printer, Receipt, Zap, CheckCircle2, AlertCircle } from 'lucide-react';
import { triggerHardwareTestPrint } from '../../services/hardwarePrintService';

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
  const [paperSize, setPaperSize] = useState<'80mm' | '58mm'>(
    form.receiptPrinter?.includes('58mm') ? '58mm' : '80mm'
  );
  const [orderMode, setOrderMode] = useState<'DINE_IN' | 'TAKEAWAY'>('DINE_IN');
  const [isSendingHardware, setIsSendingHardware] = useState<boolean>(false);
  const [statusMsg, setStatusMsg] = useState<{ type: 'success' | 'error'; text: string } | null>(null);

  const handleBrowserPrint = () => {
    window.print();
  };

  const handleHardwareDirectPrint = async () => {
    setIsSendingHardware(true);
    setStatusMsg(null);
    try {
      const res = await triggerHardwareTestPrint({
        printerName: form.receiptPrinter,
        paperWidth: paperSize,
        cutPaper: form.cutPaper ?? true,
      });

      if (res.success) {
        setStatusMsg({
          type: 'success',
          text: `Slip printed successfully on hardware device: ${res.printerUsed || form.receiptPrinter || 'Default'}`,
        });
      } else {
        setStatusMsg({
          type: 'error',
          text: res.message || 'Printer failed to print. Check connection and paper roll.',
        });
      }
    } catch (err: any) {
      setStatusMsg({
        type: 'error',
        text: err?.response?.data?.message || err?.message || 'Failed to dispatch hardware job.',
      });
    } finally {
      setIsSendingHardware(false);
    }
  };

  return (
    <Modal isOpen={isOpen} onClose={onClose} title="Thermal Hardware Print Test" maxWidth="540px">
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
            onClick={() => {
              setTestMode('receipt');
              setStatusMsg(null);
            }}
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
            <Receipt size={14} />
            <span>Customer Sample Bill</span>
          </button>
          <button
            type="button"
            onClick={() => {
              setTestMode('diagnostic');
              setStatusMsg(null);
            }}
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

        {/* Status notification */}
        {statusMsg && (
          <div
            className="no-print"
            style={{
              padding: '10px 14px',
              borderRadius: '6px',
              border: `1px solid ${statusMsg.type === 'success' ? '#86EFAC' : '#FCA5A5'}`,
              background: statusMsg.type === 'success' ? '#F0FDF4' : '#FEF2F2',
              color: statusMsg.type === 'success' ? '#166534' : '#991B1B',
              fontSize: '0.82rem',
              fontWeight: 600,
              display: 'flex',
              alignItems: 'center',
              gap: '8px',
            }}
          >
            {statusMsg.type === 'success' ? <CheckCircle2 size={16} /> : <AlertCircle size={16} />}
            <span>{statusMsg.text}</span>
          </div>
        )}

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
              <div><strong>Target Printer:</strong> {form.receiptPrinter || 'Default System Printer'}</div>
              <div><strong>Paper Profile:</strong> {paperSize}</div>
              <div><strong>KOT Enabled:</strong> {form.kotPrinter ? 'YES' : 'NO'}</div>
              <div><strong>Direct Spooling:</strong> {form.directPrintEnabled ? 'ENABLED' : 'MANUAL'}</div>
              <div><strong>Status:</strong> ESC/POS READY</div>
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

        {/* Modal Footer with Direct Print & Browser Print Buttons */}
        <div
          className="modal-footer no-print"
          style={{
            margin: '8px -24px -24px -24px',
            padding: '16px 24px',
            display: 'flex',
            justifyContent: 'space-between',
            alignItems: 'center',
            flexWrap: 'wrap',
            gap: '8px',
          }}
        >
          <button type="button" onClick={onClose} className="btn btn-secondary no-print">
            Close
          </button>

          <div style={{ display: 'flex', gap: '8px', alignItems: 'center' }}>
            <button
              type="button"
              onClick={handleBrowserPrint}
              className="btn btn-secondary no-print"
              style={{ display: 'flex', alignItems: 'center', gap: '6px', fontSize: '0.82rem' }}
              title="Open standard browser print dialog"
            >
              <Printer size={14} />
              <span>Browser Dialog</span>
            </button>

            <button
              type="button"
              onClick={handleHardwareDirectPrint}
              disabled={isSendingHardware}
              className="btn btn-primary no-print"
              style={{
                display: 'flex',
                alignItems: 'center',
                gap: '6px',
                fontSize: '0.82rem',
                background: '#16A34A',
                borderColor: '#16A34A',
                color: '#FFFFFF',
              }}
              title="Print directly to physical thermal printer (No popup dialog)"
            >
              <Zap size={14} />
              <span>{isSendingHardware ? 'Printing to Hardware...' : 'Direct Print to Hardware'}</span>
            </button>
          </div>
        </div>
      </div>
    </Modal>
  );
};
