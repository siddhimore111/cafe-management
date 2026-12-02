import React, { useState } from 'react';
import { CafeSettingsConfig, CafeReceiptPreview } from '../../types';
import { Coffee, Flame, Receipt } from 'lucide-react';

interface ReceiptPreviewProps {
  form: CafeSettingsConfig;
  paperSize: '80mm' | '58mm';
  orderMode: 'DINE_IN' | 'TAKEAWAY';
  onPaperSizeChange: (size: '80mm' | '58mm') => void;
  onOrderModeChange: (mode: 'DINE_IN' | 'TAKEAWAY') => void;
  t: any;
  customPreviewData?: CafeReceiptPreview | null;
  activeDocType?: 'RECEIPT' | 'KOT';
  onDocTypeChange?: (docType: 'RECEIPT' | 'KOT') => void;
}

export const ReceiptPreview: React.FC<ReceiptPreviewProps> = ({
  form,
  paperSize,
  orderMode,
  onPaperSizeChange,
  onOrderModeChange,
  t,
  customPreviewData,
  activeDocType,
  onDocTypeChange,
}) => {
  const [internalDocType, setInternalDocType] = useState<'RECEIPT' | 'KOT'>('RECEIPT');
  const currentDocType = activeDocType !== undefined ? activeDocType : internalDocType;
  const setDocType = onDocTypeChange || setInternalDocType;

  const is80mm = paperSize === '80mm';

  // Sample items for receipt preview
  const sampleItems = [
    { name: 'Artisan Cappuccino', qty: 2, price: 160, total: 320 },
    { name: 'Hazelnut Cold Brew', qty: 1, price: 180, total: 180 },
    { name: 'Almond Croissant', qty: 1, price: 120, total: 120 },
  ];

  // Sample items for KOT preview
  const sampleKotItems = [
    { name: 'Artisan Cappuccino', qty: 2, variant: 'Almond Milk, Extra Shot', note: 'Serve extra hot' },
    { name: 'Veg Grilled Sandwich', qty: 1, variant: 'Extra Mozzarella', note: 'Crispy toasted, less spicy' },
    { name: 'Peri Peri French Fries', qty: 1, variant: 'Spicy Dip', note: 'Freshly fried' },
  ];

  const subtotal = 620;
  const isTaxBreakdownVisible = form.showTaxBreakdown ?? true;
  const effectiveGstRate = form.gstRate ? Number(form.gstRate) : 5;
  const totalTax = isTaxBreakdownVisible ? Number(((subtotal * effectiveGstRate) / 100).toFixed(2)) : 0;
  const halfRate = (form.splitGst !== false) ? (effectiveGstRate / 2) : effectiveGstRate;
  const cgstAmount = Number(((subtotal * (effectiveGstRate / 2)) / 100).toFixed(2));
  const sgstAmount = Number(((subtotal * (effectiveGstRate / 2)) / 100).toFixed(2));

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
          padding: '6px 10px',
          borderRadius: '8px',
        }}
      >
        {/* Document Type Switcher: Receipt vs KOT */}
        <div style={{ display: 'inline-flex', background: '#E2E8F0', padding: '2px', borderRadius: '6px' }}>
          <button
            type="button"
            onClick={() => setDocType('RECEIPT')}
            style={{
              border: 'none',
              padding: '4px 8px',
              borderRadius: '4px',
              fontSize: '0.72rem',
              fontWeight: 700,
              cursor: 'pointer',
              background: currentDocType === 'RECEIPT' ? '#1E293B' : 'transparent',
              color: currentDocType === 'RECEIPT' ? '#FFFFFF' : '#475569',
              display: 'inline-flex',
              alignItems: 'center',
              gap: '4px',
            }}
          >
            <Receipt size={12} />
            <span>Bill Receipt</span>
          </button>
          <button
            type="button"
            onClick={() => setDocType('KOT')}
            style={{
              border: 'none',
              padding: '4px 8px',
              borderRadius: '4px',
              fontSize: '0.72rem',
              fontWeight: 700,
              cursor: 'pointer',
              background: currentDocType === 'KOT' ? '#C18553' : 'transparent',
              color: currentDocType === 'KOT' ? '#FFFFFF' : '#475569',
              display: 'inline-flex',
              alignItems: 'center',
              gap: '4px',
            }}
          >
            <Flame size={12} />
            <span>Kitchen KOT</span>
          </button>
        </div>

        {/* Paper roll width */}
        <div style={{ display: 'flex', alignItems: 'center', gap: '4px' }}>
          <span style={{ fontSize: '0.70rem', fontWeight: 700, color: '#475569' }}>Roll:</span>
          <div style={{ display: 'inline-flex', background: '#E2E8F0', padding: '2px', borderRadius: '6px' }}>
            <button
              type="button"
              onClick={() => onPaperSizeChange('80mm')}
              style={{
                border: 'none',
                padding: '3px 7px',
                borderRadius: '4px',
                fontSize: '0.70rem',
                fontWeight: 700,
                cursor: 'pointer',
                background: is80mm ? '#1E293B' : 'transparent',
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
                padding: '3px 7px',
                borderRadius: '4px',
                fontSize: '0.70rem',
                fontWeight: 700,
                cursor: 'pointer',
                background: !is80mm ? '#1E293B' : 'transparent',
                color: !is80mm ? '#FFFFFF' : '#475569',
              }}
            >
              58mm
            </button>
          </div>
        </div>

        {/* Mode filter (for receipt) */}
        {currentDocType === 'RECEIPT' && (
          <div style={{ display: 'flex', alignItems: 'center', gap: '4px' }}>
            <span style={{ fontSize: '0.70rem', fontWeight: 700, color: '#475569' }}>Mode:</span>
            <div style={{ display: 'inline-flex', background: '#E2E8F0', padding: '2px', borderRadius: '6px' }}>
              <button
                type="button"
                onClick={() => onOrderModeChange('DINE_IN')}
                style={{
                  border: 'none',
                  padding: '3px 6px',
                  borderRadius: '4px',
                  fontSize: '0.70rem',
                  fontWeight: 700,
                  cursor: 'pointer',
                  background: orderMode === 'DINE_IN' ? '#1E293B' : 'transparent',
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
                  padding: '3px 6px',
                  borderRadius: '4px',
                  fontSize: '0.70rem',
                  fontWeight: 700,
                  cursor: 'pointer',
                  background: orderMode === 'TAKEAWAY' ? '#1E293B' : 'transparent',
                  color: orderMode === 'TAKEAWAY' ? '#FFFFFF' : '#475569',
                }}
              >
                Takeaway
              </button>
            </div>
          </div>
        )}
      </div>

      {/* Render selected Document simulation */}
      {currentDocType === 'KOT' ? (
        /* ================== KITCHEN KOT SLIP SIMULATION ================== */
        <div
          id="printable-kot-slip"
          style={{
            width: '100%',
            maxWidth: is80mm ? '360px' : '280px',
            background: '#FFFDF9',
            borderRadius: '8px',
            border: '1.5px dashed #C18553',
            padding: is80mm ? '20px 18px' : '16px 12px',
            boxShadow: '0 4px 16px rgba(193, 133, 83, 0.12)',
            fontFamily: "'Courier New', Courier, monospace",
            color: '#1E293B',
            fontSize: is80mm ? '0.80rem' : '0.72rem',
            lineHeight: 1.35,
          }}
        >
          {/* KOT Header */}
          <div style={{ textAlign: 'center', marginBottom: '8px' }}>
            <div style={{ fontWeight: 900, fontSize: is80mm ? '1.05rem' : '0.94rem', textTransform: 'uppercase', letterSpacing: '0.04em', color: '#1E293B' }}>
              {form.restaurantName || 'CAFE & BISTRO'}
            </div>
            <div
              style={{
                display: 'inline-block',
                fontWeight: 900,
                fontSize: is80mm ? '0.86rem' : '0.76rem',
                background: '#1E293B',
                color: '#FFFFFF',
                padding: '2px 8px',
                borderRadius: '4px',
                marginTop: '4px',
                letterSpacing: '0.06em',
              }}
            >
              KITCHEN ORDER TICKET
            </div>
          </div>

          <div style={{ borderTop: '1px dashed #94A3B8', margin: '8px 0' }} />

          {/* Large Table & KOT Info */}
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', fontSize: is80mm ? '0.86rem' : '0.78rem' }}>
            <span style={{ fontWeight: 900, color: '#0F172A' }}>
              TABLE: {orderMode === 'DINE_IN' ? 'T-04' : 'TAKEAWAY'}
            </span>
            <span style={{ fontWeight: 900, color: '#C18553', fontSize: is80mm ? '0.92rem' : '0.82rem' }}>
              KOT #K-102
            </span>
          </div>

          <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: is80mm ? '0.72rem' : '0.65rem', color: '#64748B', marginTop: '2px' }}>
            <span>Order #ORD-104</span>
            <span>{new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}</span>
          </div>

          <div style={{ borderTop: '1px dashed #94A3B8', margin: '8px 0' }} />

          {/* Items Header */}
          <div style={{ display: 'flex', justifyContent: 'space-between', fontWeight: 800, fontSize: is80mm ? '0.74rem' : '0.66rem', color: '#475569' }}>
            <span>ITEM NAME</span>
            <span>QTY</span>
          </div>

          <div style={{ borderTop: '1px dashed #CBD5E1', margin: '4px 0 6px 0' }} />

          {/* KOT Items List */}
          <div style={{ display: 'flex', flexDirection: 'column', gap: '8px' }}>
            {sampleKotItems.map((item, idx) => (
              <div key={idx} style={{ borderBottom: idx < sampleKotItems.length - 1 ? '1px dotted #E2E8F0' : 'none', paddingBottom: '6px' }}>
                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start' }}>
                  <span style={{ fontWeight: 800, fontSize: is80mm ? '0.86rem' : '0.76rem', color: '#0F172A' }}>
                    {item.name}
                  </span>
                  <span style={{ fontWeight: 900, fontSize: is80mm ? '0.90rem' : '0.80rem', color: '#0F172A', whiteSpace: 'nowrap', marginLeft: '8px' }}>
                    x{item.qty}
                  </span>
                </div>

                {item.variant && (
                  <div style={{ fontSize: is80mm ? '0.70rem' : '0.63rem', color: '#64748B', marginTop: '1px' }}>
                    • {item.variant}
                  </div>
                )}

                {item.note && (
                  <div style={{ fontSize: is80mm ? '0.70rem' : '0.63rem', color: '#C2410C', fontWeight: 700, fontStyle: 'italic', marginTop: '1px' }}>
                    Note: {item.note}
                  </div>
                )}
              </div>
            ))}
          </div>

          <div style={{ borderTop: '1px dashed #94A3B8', margin: '10px 0 6px' }} />

          {/* Special Instructions & Footer */}
          <div style={{ textAlign: 'center', fontSize: is80mm ? '0.68rem' : '0.60rem', color: '#64748B', fontStyle: 'italic' }}>
            *** DISPATCHED TO KITCHEN THERMAL PRINTER ***
          </div>
          <div style={{ textAlign: 'center', fontSize: is80mm ? '0.65rem' : '0.58rem', color: '#94A3B8', marginTop: '2px' }}>
            Auto-printed via POS Send KOT Action
          </div>
        </div>
      ) : (
        /* ================== TAX INVOICE RECEIPT SIMULATION ================== */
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
          </div>

          {/* Separator */}
          <div style={{ borderTop: '1px dashed #94A3B8', margin: '8px 0' }} />

          {/* Table Items Header */}
          <div
            style={{
              display: 'grid',
              gridTemplateColumns: 'minmax(0, 1fr) auto minmax(0, 1fr)',
              alignItems: 'center',
              gap: '8px',
              fontWeight: 800,
              fontSize: is80mm ? '0.72rem' : '0.65rem',
            }}
          >
            <span style={{ textAlign: 'left' }}>Item</span>
            <span style={{ textAlign: 'center' }}>Qty x Price</span>
            <span style={{ textAlign: 'right' }}>Amount</span>
          </div>

          {/* Items */}
          {sampleItems.map((it, i) => (
            <div
              key={i}
              style={{
                display: 'grid',
                gridTemplateColumns: 'minmax(0, 1fr) auto minmax(0, 1fr)',
                alignItems: 'center',
                gap: '8px',
                marginTop: '3px',
              }}
            >
              <span
                style={{
                  textAlign: 'left',
                  maxWidth: is80mm ? '150px' : '100px',
                  overflow: 'hidden',
                  textOverflow: 'ellipsis',
                  whiteSpace: 'nowrap',
                }}
              >
                {it.name}
              </span>
              <span style={{ textAlign: 'center', whiteSpace: 'nowrap' }}>
                {it.qty} x {it.price.toFixed(2)}
              </span>
              <span style={{ textAlign: 'right', fontWeight: 700, whiteSpace: 'nowrap' }}>
                {it.total.toFixed(2)}
              </span>
            </div>
          ))}

          {/* Separator */}
          <div style={{ borderTop: '1px dashed #94A3B8', margin: '8px 0' }} />

          {/* Totals */}
          <div style={{ display: 'flex', justifyContent: 'space-between' }}>
            <span>Subtotal:</span>
            <span style={{ fontWeight: 700 }}>₹ {subtotal.toFixed(2)}</span>
          </div>

          {isTaxBreakdownVisible && (
            <>
              {form.splitGst !== false ? (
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
                  <span>GST ({effectiveGstRate}%):</span>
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
      )}
    </div>
  );
};
