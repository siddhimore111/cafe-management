import React from 'react';
import { CafeSettingsConfig, CafeReceiptPreview } from '../../types';
import { Coffee } from 'lucide-react';

interface ReceiptPreviewProps {
  form: CafeSettingsConfig;
  paperSize: '80mm' | '58mm';
  orderMode: 'DINE_IN' | 'TAKEAWAY';
  onPaperSizeChange: (size: '80mm' | '58mm') => void;
  onOrderModeChange: (mode: 'DINE_IN' | 'TAKEAWAY') => void;
  t: any;
  customPreviewData?: CafeReceiptPreview | null;
}

export const ReceiptPreview: React.FC<ReceiptPreviewProps> = ({
  form,
  paperSize,
  orderMode,
  onPaperSizeChange,
  onOrderModeChange,
  t,
  customPreviewData,
}) => {
  const is80mm = paperSize === '80mm';

  // Sample items for preview
  const sampleItems = [
    { name: 'Artisan Cappuccino', qty: 2, price: 160, total: 320 },
    { name: 'Hazelnut Cold Brew', qty: 1, price: 180, total: 180 },
    { name: 'Almond Croissant', qty: 1, price: 120, total: 120 },
  ];

  const subtotal = 620;
  const gstRate = form.gstEnabled ? (form.gstRate || 5) : 0;
  const halfRate = form.splitGst ? (gstRate / 2) : 0;
  const totalTax = form.gstEnabled ? Number(((subtotal * gstRate) / 100).toFixed(2)) : 0;
  const cgstAmount = Number(((subtotal * halfRate) / 100).toFixed(2));
  const sgstAmount = Number(((subtotal * halfRate) / 100).toFixed(2));

  const serviceChargeRate = form.serviceChargeEnabled ? (form.serviceChargeRate || form.serviceCharge || 0) : 0;
  const serviceChargeAmount = orderMode === 'DINE_IN' ? Number(((subtotal * serviceChargeRate) / 100).toFixed(2)) : 0;

  const rawGrandTotal = subtotal + totalTax + serviceChargeAmount;
  const grandTotal = form.roundOff ? Math.round(rawGrandTotal) : rawGrandTotal;
  const roundOffAmount = Number((grandTotal - rawGrandTotal).toFixed(2));

  return (
    <div style={{ display: 'flex', flexDirection: 'column', alignItems: 'center', width: '100%', gap: '14px' }}>
      {/* Simulator Toolbar */}
      <div
        style={{
          width: '100%',
          display: 'flex',
          justifyContent: 'space-between',
          alignItems: 'center',
          flexWrap: 'wrap',
          gap: '8px',
          background: '#F1F5F9',
          padding: '6px 12px',
          borderRadius: '8px',
        }}
      >
        <div style={{ display: 'flex', alignItems: 'center', gap: '6px' }}>
          <span style={{ fontSize: '0.74rem', fontWeight: 700, color: '#475569' }}>Roll:</span>
          <div style={{ display: 'inline-flex', background: '#E2E8F0', padding: '2px', borderRadius: '6px' }}>
            <button
              type="button"
              onClick={() => onPaperSizeChange('80mm')}
              style={{
                border: 'none',
                padding: '3px 8px',
                borderRadius: '4px',
                fontSize: '0.72rem',
                fontWeight: 700,
                cursor: 'pointer',
                background: is80mm ? 'var(--apple-text-primary, #37352F)' : 'transparent',
                color: is80mm ? '#FFFFFF' : '#475569',
              }}
            >
              80mm
            </button>
            <button
              type="button"
              onClick={() => onPaperSizeChange('58mm')}
              style={{
                border: 'none',
                padding: '3px 8px',
                borderRadius: '4px',
                fontSize: '0.72rem',
                fontWeight: 700,
                cursor: 'pointer',
                background: !is80mm ? 'var(--apple-text-primary, #37352F)' : 'transparent',
                color: !is80mm ? '#FFFFFF' : '#475569',
              }}
            >
              58mm
            </button>
          </div>
        </div>

        <div style={{ display: 'flex', alignItems: 'center', gap: '6px' }}>
          <span style={{ fontSize: '0.74rem', fontWeight: 700, color: '#475569' }}>Mode:</span>
          <div style={{ display: 'inline-flex', background: '#E2E8F0', padding: '2px', borderRadius: '6px' }}>
            <button
              type="button"
              onClick={() => onOrderModeChange('DINE_IN')}
              style={{
                border: 'none',
                padding: '3px 8px',
                borderRadius: '4px',
                fontSize: '0.72rem',
                fontWeight: 700,
                cursor: 'pointer',
                background: orderMode === 'DINE_IN' ? 'var(--apple-text-primary, #37352F)' : 'transparent',
                color: orderMode === 'DINE_IN' ? '#FFFFFF' : '#475569',
              }}
            >
              Dine-In
            </button>
            <button
              type="button"
              onClick={() => onOrderModeChange('TAKEAWAY')}
              style={{
                border: 'none',
                padding: '3px 8px',
                borderRadius: '4px',
                fontSize: '0.72rem',
                fontWeight: 700,
                cursor: 'pointer',
                background: orderMode === 'TAKEAWAY' ? 'var(--apple-text-primary, #37352F)' : 'transparent',
                color: orderMode === 'TAKEAWAY' ? '#FFFFFF' : '#475569',
              }}
            >
              Takeaway
            </button>
          </div>
        </div>
      </div>

      {/* Realistic Printable Thermal Slip */}
      <div
        id="printable-receipt-slip"
        style={{
          width: '100%',
          maxWidth: is80mm ? '360px' : '280px',
          background: '#FFFFFF',
          borderRadius: '8px',
          border: '1px dashed #CBD5E1',
          padding: is80mm ? '20px 18px' : '16px 12px',
          boxShadow: '0 4px 16px rgba(0,0,0,0.06)',
          fontFamily: "'Courier New', Courier, monospace",
          color: '#1E293B',
          fontSize: is80mm ? '0.78rem' : '0.70rem',
          lineHeight: 1.35,
        }}
      >
        {/* Header */}
        <div style={{ textAlign: 'center', marginBottom: '8px' }}>
          {form.logo ? (
            <img
              src={form.logo}
              alt="Logo"
              style={{
                maxHeight: is80mm ? '42px' : '34px',
                maxWidth: '120px',
                objectFit: 'contain',
                margin: '0 auto 4px',
                display: 'block',
              }}
            />
          ) : (
            <div
              style={{
                width: '32px',
                height: '32px',
                borderRadius: '50%',
                background: '#F1F5F9',
                display: 'inline-flex',
                alignItems: 'center',
                justifyContent: 'center',
                marginBottom: '4px',
              }}
            >
              <Coffee size={16} color="#475569" />
            </div>
          )}

          <div style={{ fontWeight: 900, fontSize: is80mm ? '1.02rem' : '0.90rem', textTransform: 'uppercase' }}>
            {form.restaurantName || 'CAFE & BISTRO'}
          </div>

          {form.receiptHeader && (
            <div style={{ fontSize: is80mm ? '0.72rem' : '0.65rem', color: '#64748B', fontWeight: 600 }}>
              {form.receiptHeader}
            </div>
          )}

          {(form.showAddressContact ?? true) && (
            <div style={{ fontSize: is80mm ? '0.70rem' : '0.64rem', color: '#475569', marginTop: '3px' }}>
              <div>{form.address || 'High Street, City Center'} {form.pin ? `- ${form.pin}` : ''}</div>
              <div>Ph: {form.phone || '9876543210'}</div>
            </div>
          )}

          {(form.showGstin ?? true) && (form.gstNumber || form.gst) && (
            <div style={{ fontWeight: 700, fontSize: is80mm ? '0.72rem' : '0.65rem', marginTop: '2px' }}>
              GSTIN: {form.gstNumber || form.gst}
            </div>
          )}
        </div>

        {/* Separator */}
        <div style={{ borderTop: '1px dashed #94A3B8', margin: '8px 0' }} />

        {/* Bill Meta */}
        <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: is80mm ? '0.72rem' : '0.65rem' }}>
          <span>Bill: {form.invoicePrefix || 'INV'}-1004</span>
          <span>{orderMode === 'DINE_IN' ? 'Table T-04 (Dine-In)' : 'Takeaway (Parcel)'}</span>
        </div>
        <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: is80mm ? '0.72rem' : '0.65rem' }}>
          <span>{new Date().toLocaleDateString('en-IN', { day: '2-digit', month: 'short', year: 'numeric' })}</span>
          <span>Cashier: Admin</span>
        </div>

        {/* Separator */}
        <div style={{ borderTop: '1px dashed #94A3B8', margin: '8px 0' }} />

        {/* Table Items Header */}
        <div style={{ display: 'flex', justifyContent: 'space-between', fontWeight: 800, fontSize: is80mm ? '0.72rem' : '0.65rem' }}>
          <span>Item</span>
          <span>Qty x Price</span>
          <span>Amount</span>
        </div>

        {/* Items */}
        {sampleItems.map((it, i) => (
          <div key={i} style={{ display: 'flex', justifyContent: 'space-between', marginTop: '3px' }}>
            <span style={{ maxWidth: is80mm ? '150px' : '100px', overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>
              {it.name}
            </span>
            <span>{it.qty} x {it.price.toFixed(2)}</span>
            <span style={{ fontWeight: 700 }}>{it.total.toFixed(2)}</span>
          </div>
        ))}

        {/* Separator */}
        <div style={{ borderTop: '1px dashed #94A3B8', margin: '8px 0' }} />

        {/* Totals */}
        <div style={{ display: 'flex', justifyContent: 'space-between' }}>
          <span>Subtotal:</span>
          <span style={{ fontWeight: 700 }}>₹ {subtotal.toFixed(2)}</span>
        </div>

        {(form.showTaxBreakdown ?? true) && form.gstEnabled && (
          <>
            {form.splitGst ? (
              <>
                <div style={{ display: 'flex', justifyContent: 'space-between', color: '#475569' }}>
                  <span>CGST ({halfRate}%):</span>
                  <span>₹ {cgstAmount.toFixed(2)}</span>
                </div>
                <div style={{ display: 'flex', justifyContent: 'space-between', color: '#475569' }}>
                  <span>SGST ({halfRate}%):</span>
                  <span>₹ {sgstAmount.toFixed(2)}</span>
                </div>
              </>
            ) : (
              <div style={{ display: 'flex', justifyContent: 'space-between', color: '#475569' }}>
                <span>GST ({gstRate}%):</span>
                <span>₹ {totalTax.toFixed(2)}</span>
              </div>
            )}
          </>
        )}

        {serviceChargeAmount > 0 && (
          <div style={{ display: 'flex', justifyContent: 'space-between', color: '#475569' }}>
            <span>Service Charge ({serviceChargeRate}%):</span>
            <span>₹ {serviceChargeAmount.toFixed(2)}</span>
          </div>
        )}

        {form.roundOff && roundOffAmount !== 0 && (
          <div style={{ display: 'flex', justifyContent: 'space-between', color: '#475569' }}>
            <span>Round Off:</span>
            <span>{roundOffAmount >= 0 ? '+' : ''}{roundOffAmount.toFixed(2)}</span>
          </div>
        )}

        {/* Grand Total Bar */}
        <div
          style={{
            borderTop: '1.5px solid #1E293B',
            borderBottom: '1.5px solid #1E293B',
            padding: '5px 0',
            margin: '6px 0',
            display: 'flex',
            justifyContent: 'space-between',
            fontWeight: 900,
            fontSize: is80mm ? '0.94rem' : '0.84rem',
          }}
        >
          <span>NET PAYABLE:</span>
          <span>₹ {grandTotal.toFixed(2)}</span>
        </div>

        <div style={{ display: 'flex', justifyContent: 'space-between', color: '#475569', fontSize: '0.70rem' }}>
          <span>Payment Mode:</span>
          <span style={{ fontWeight: 700 }}>UPI / Dynamic QR</span>
        </div>

        {/* Separator */}
        <div style={{ borderTop: '1px dashed #94A3B8', margin: '8px 0' }} />

        {/* Footer */}
        <div style={{ textAlign: 'center', color: '#475569', fontStyle: 'italic', fontSize: is80mm ? '0.72rem' : '0.65rem' }}>
          "{form.receiptFooter || 'Thank you for dining with us! Please visit again.'}"
        </div>

        {form.website && (
          <div style={{ textAlign: 'center', color: '#64748B', fontSize: '0.65rem', marginTop: '2px' }}>
            {form.website}
          </div>
        )}

        {/* Barcode Simulator */}
        <div style={{ textAlign: 'center', marginTop: '8px' }}>
          <div style={{ height: '16px', display: 'flex', justifyContent: 'center', gap: '2px', opacity: 0.75 }}>
            {[3, 1, 2, 4, 1, 3, 2, 1, 4, 2, 3, 1, 2, 1, 3, 4, 2, 1, 3, 2].map((w, i) => (
              <div key={i} style={{ width: `${w}px`, height: '14px', background: '#1E293B' }} />
            ))}
          </div>
          <div style={{ fontSize: '0.60rem', color: '#94A3B8', letterSpacing: '1px', marginTop: '2px' }}>
            * {form.invoicePrefix || 'INV'}-1004 *
          </div>
        </div>
      </div>
    </div>
  );
};
