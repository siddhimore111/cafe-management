import React, { useState } from 'react';
import { Modal } from '../../common/Modal';
import { CafeSettingsConfig } from '../../types';
import { ReceiptPreview } from './ReceiptPreview';
<<<<<<< HEAD
import { Printer, Receipt, Zap, CheckCircle2, AlertCircle, Flame } from 'lucide-react';
import { triggerHardwareTestPrint, kickCashDrawerHardware } from '../../services/hardwarePrintService';
import { CreditCard } from 'lucide-react';
=======
import { Printer, ReceiptIndianRupee } from 'lucide-react';
>>>>>>> feature/report-analytics-module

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
  const [testMode, setTestMode] = useState<'receipt' | 'kot' | 'diagnostic' | 'drawer'>('receipt');
  const [paperSize, setPaperSize] = useState<'80mm' | '58mm'>(
    form.receiptPrinter?.includes('58mm') ? '58mm' : '80mm'
  );
  const [orderMode, setOrderMode] = useState<'DINE_IN' | 'TAKEAWAY'>('DINE_IN');
  const [isSendingHardware, setIsSendingHardware] = useState<boolean>(false);
  const [statusMsg, setStatusMsg] = useState<{ type: 'success' | 'error'; text: string } | null>(null);

  const handleBrowserPrint = () => {
    window.print();
  };

    const handleKickDrawerTest = async () => {
    setIsSendingHardware(true);
    setStatusMsg(null);
    try {
      const res = await kickCashDrawerHardware({ printerName: form.receiptPrinter });
      if (res.success) {
        setStatusMsg({
          type: 'success',
          text: `Cash drawer kick pulse sent successfully to: ${res.printerUsed || form.receiptPrinter || 'Default'}`,
        });
      } else {
        setStatusMsg({
          type: 'error',
          text: res.message || 'Cash drawer kick failed. Check RJ11 cable connection to receipt printer.',
        });
      }
    } catch (err: any) {
      setStatusMsg({
        type: 'error',
        text: err?.response?.data?.message || err?.message || 'Failed to dispatch drawer kick.',
      });
    } finally {
      setIsSendingHardware(false);
    }
  };

  const handleHardwareDirectPrint = async () => {
    setIsSendingHardware(true);
    setStatusMsg(null);
    try {
      const targetDevice = testMode === 'kot' ? (form.kotPrinterDevice || form.receiptPrinter) : form.receiptPrinter;
      const res = await triggerHardwareTestPrint({
        printerName: targetDevice,
        paperWidth: paperSize,
        cutPaper: form.cutPaper ?? true,
      });

      if (res.success) {
        setStatusMsg({
          type: 'success',
          text: `Slip printed successfully on hardware device: ${res.printerUsed || targetDevice || 'Default'}`,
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
    <Modal isOpen={isOpen} onClose={onClose} title="Thermal Hardware Print Test" maxWidth="560px">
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
<<<<<<< HEAD
            <Receipt size={14} />
            <span>Sample Bill</span>
=======
            <ReceiptIndianRupee size={14} />
            <span>Customer Sample Bill</span>
>>>>>>> feature/report-analytics-module
          </button>

          <button
            type="button"
            onClick={() => {
              setTestMode('kot');
              setStatusMsg(null);
            }}
            style={{
              flex: 1,
              padding: '8px',
              borderRadius: '6px',
              border: 'none',
              background: testMode === 'kot' ? '#C18553' : 'transparent',
              color: testMode === 'kot' ? '#FFFFFF' : '#475569',
              fontWeight: 700,
              fontSize: '0.80rem',
              cursor: 'pointer',
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center',
              gap: '6px',
            }}
          >
            <Flame size={14} />
            <span>Kitchen KOT</span>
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
            <Zap size={14} />
            <span>Alignment Slip</span>
          </button>
        </div>

        {/* Status notification */}
        {statusMsg && (
          <div
            style={{
              padding: '10px 14px',
              borderRadius: '8px',
              background: statusMsg.type === 'success' ? '#F0FDF4' : '#FEF2F2',
              border: `1px solid ${statusMsg.type === 'success' ? '#86EFAC' : '#FCA5A5'}`,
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

        {/* Target Info */}
        <div
          style={{
            padding: '10px 14px',
            borderRadius: '8px',
            background: '#F8FAFC',
            border: '1px solid #E2E8F0',
            fontSize: '0.80rem',
            color: '#475569',
            display: 'flex',
            justifyContent: 'space-between',
            alignItems: 'center',
          }}
        >
          <div>
            <strong>Target Device:</strong>{' '}
            <span style={{ color: '#0F172A', fontWeight: 700 }}>
              {testMode === 'kot' ? (form.kotPrinterDevice || form.receiptPrinter || 'Default Thermal') : (form.receiptPrinter || 'Default Thermal')}
            </span>
          </div>
          <div>
            <strong>Roll:</strong> {paperSize}
          </div>
        </div>

        {/* Slip Preview */}
        {testMode === 'diagnostic' ? (
          <div
            id="diagnostic-slip"
            style={{
              background: '#FFFFFF',
              border: '1px dashed #CBD5E1',
              borderRadius: '8px',
              padding: '20px',
              textAlign: 'center',
              fontFamily: "'Courier New', Courier, monospace",
              fontSize: '0.78rem',
              lineHeight: '1.4',
              color: '#1E293B',
              maxWidth: paperSize === '80mm' ? '360px' : '280px',
              margin: '0 auto',
            }}
          >
            <div style={{ fontWeight: 900, fontSize: '0.96rem' }}>*** ESC/POS HARDWARE TEST ***</div>
            <div style={{ margin: '6px 0', borderTop: '1px dashed #94A3B8' }} />
            <div>AJALKAR CAFE ENGINE</div>
            <div>STATUS: ONLINE / SPOOLER READY</div>
            <div style={{ margin: '6px 0', borderTop: '1px dashed #94A3B8' }} />
            <div>PAPER ROLL: {paperSize}</div>
            <div>MARGIN CHECK: |--------------------|</div>
            <div>AUTO-CUT: {form.cutPaper ? 'ENABLED' : 'DISABLED'}</div>
            <div style={{ margin: '6px 0', borderTop: '1px dashed #94A3B8' }} />
            <div style={{ fontSize: '0.70rem', color: '#64748B' }}>TIMESTAMP: {new Date().toLocaleString()}</div>
            <div style={{ marginTop: '8px', fontWeight: 800 }}>*** TEST PASS ***</div>
          </div>
        ) : (
          <ReceiptPreview
            form={form}
            paperSize={paperSize}
            orderMode={orderMode}
            onPaperSizeChange={setPaperSize}
            onOrderModeChange={setOrderMode}
            activeDocType={testMode === 'kot' ? 'KOT' : 'RECEIPT'}
            t={t}
          />
        )}

        {/* Actions Footer */}
        <div
          className="no-print"
          style={{
            display: 'flex',
            justifyContent: 'space-between',
            alignItems: 'center',
            marginTop: '8px',
            borderTop: '1px solid #E2E8F0',
            paddingTop: '14px',
          }}
        >
          <button type="button" onClick={onClose} className="btn btn-secondary btn-sm">
            Close
          </button>
<<<<<<< HEAD

          <div style={{ display: 'flex', gap: '8px' }}>
            <button
              type="button"
              onClick={handleBrowserPrint}
              className="btn btn-secondary btn-sm"
              style={{ display: 'inline-flex', alignItems: 'center', gap: '6px' }}
            >
              <Printer size={13} />
              <span>Browser Dialog</span>
            </button>

            <button
              type="button"
              onClick={handleHardwareDirectPrint}
              disabled={isSendingHardware}
              className="btn btn-primary btn-sm"
              style={{ display: 'inline-flex', alignItems: 'center', gap: '6px' }}
            >
              <Zap size={13} />
              <span>{isSendingHardware ? 'Printing...' : 'Direct Thermal Test'}</span>
            </button>
          </div>
=======
          <button
            type="button"
            onClick={handlePrint}
            className="btn btn-cafe no-print"
            style={{ display: 'flex', alignItems: 'center', gap: '6px' }}
          >
            <Printer size={14} />
            <span>Print {testMode === 'receipt' ? 'ReceiptIndianRupee' : 'Diagnostic'}</span>
          </button>
>>>>>>> feature/report-analytics-module
        </div>
      </div>
    </Modal>
  );
};
