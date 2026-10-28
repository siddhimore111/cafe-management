import React, { useState } from 'react';
import { CafeSettingsConfig } from '../../types';
import { CreditCard, QrCode, Plus, Trash2, Check, AlertCircle } from 'lucide-react';

interface PaymentsTabProps {
  form: CafeSettingsConfig;
  onChange: (updates: Partial<CafeSettingsConfig>) => void;
  t: any;
  showToast: (type: 'success' | 'error' | 'info', msg: string) => void;
}

export const PaymentsTab: React.FC<PaymentsTabProps> = ({
  form,
  onChange,
  t,
  showToast,
}) => {
  const [customTagInput, setCustomTagInput] = useState('');

  // Active payment tags list
  const currentTags: string[] = (() => {
    if (Array.isArray(form.paymentMethods) && form.paymentMethods.length > 0) {
      return form.paymentMethods;
    }
    if (Array.isArray(form.onlinePaymentMethods) && form.onlinePaymentMethods.length > 0) {
      return form.onlinePaymentMethods;
    }
    const def: string[] = [];
    if (form.cashEnabled ?? true) def.push('Cash');
    if (form.upiEnabled ?? true) def.push('UPI / QR');
    if (form.cardEnabled ?? true) def.push('Card / POS');
    if (form.walletEnabled ?? true) def.push('Digital Wallet');
    return def;
  })();

  const toggleTag = (tagName: string, booleanKey?: 'cashEnabled' | 'upiEnabled' | 'cardEnabled' | 'walletEnabled') => {
    const isActive = currentTags.includes(tagName);
    let nextTags: string[];
    if (isActive) {
      if (currentTags.length <= 1) {
        showToast('error', 'At least one payment method tag must remain active.');
        return;
      }
      nextTags = currentTags.filter((t) => t !== tagName);
    } else {
      nextTags = [...currentTags, tagName];
    }

    const updates: Partial<CafeSettingsConfig> = {
      paymentMethods: nextTags,
      onlinePaymentMethods: nextTags,
    };

    if (booleanKey) {
      updates[booleanKey] = !isActive;
    } else if (tagName === 'Cash') {
      updates.cashEnabled = !isActive;
    } else if (tagName.includes('UPI') || tagName.includes('QR')) {
      updates.upiEnabled = !isActive;
    } else if (tagName.includes('Card') || tagName.includes('POS')) {
      updates.cardEnabled = !isActive;
    } else if (tagName.includes('Wallet')) {
      updates.walletEnabled = !isActive;
    }

    onChange(updates);
  };

  const handleAddCustom = (e: React.FormEvent) => {
    e.preventDefault();
    const tag = customTagInput.trim();
    if (!tag) return;
    if (currentTags.some((t) => t.toLowerCase() === tag.toLowerCase())) {
      showToast('error', `Payment tag "${tag}" is already added.`);
      return;
    }
    const nextTags = [...currentTags, tag];
    onChange({
      paymentMethods: nextTags,
      onlinePaymentMethods: nextTags,
    });
    setCustomTagInput('');
    showToast('success', `Added "${tag}" payment mode!`);
  };

  const handleRemoveCustom = (tag: string) => {
    if (currentTags.length <= 1) {
      showToast('error', 'At least one payment mode tag must remain active.');
      return;
    }
    const nextTags = currentTags.filter((t) => t !== tag);
    onChange({
      paymentMethods: nextTags,
      onlinePaymentMethods: nextTags,
    });
    showToast('info', `Removed "${tag}" payment mode.`);
  };

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: '22px' }}>
      <div>
        <h3 className="settings-panel-title">{t.tabPayments || 'Payment Modes & UPI QR'}</h3>
        <p className="settings-panel-subtitle">
          {t.paymentSubtitle || 'Manage tender options, counter UPI dynamic QR code, and custom settlement tags.'}
        </p>
      </div>

      {/* Counter Dynamic UPI Configuration Card */}
      <div
        style={{
          padding: '20px',
          borderRadius: '12px',
          border: '1px solid var(--apple-border, #E9E9E7)',
          background: '#FFFFFF',
        }}
      >
        <div style={{ display: 'flex', alignItems: 'center', gap: '12px', marginBottom: '14px' }}>
          <div
            style={{
              width: '38px',
              height: '38px',
              borderRadius: '10px',
              background: '#EFF6FF',
              color: '#2563EB',
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center',
            }}
          >
            <QrCode size={20} />
          </div>
          <div>
            <div style={{ fontWeight: 700, fontSize: '0.96rem', color: '#1E293B' }}>
              Counter UPI QR Code Setup
            </div>
            <div style={{ fontSize: '0.76rem', color: '#64748B' }}>
              Used by Live POS to render instant, bill-amount-encoded UPI QR codes on the cashier screen.
            </div>
          </div>
        </div>

        <div className="grid-2">
          <div className="form-group" style={{ marginBottom: 0 }}>
            <label className="form-label" style={{ fontWeight: 600 }}>
              Business UPI VPA / ID
            </label>
            <input
              type="text"
              className="input"
              value={form.upiId || ''}
              onChange={(e) => onChange({ upiId: e.target.value.trim() })}
              placeholder="e.g. ajalkarcafe@okhdfcbank or 9876543210@paytm"
            />
            <div style={{ fontSize: '0.72rem', color: '#64748B', marginTop: '4px' }}>
              Customers can scan and pay directly via GPay, PhonePe, Paytm, or BHIM.
            </div>
          </div>

          <div
            style={{
              padding: '12px 14px',
              borderRadius: '8px',
              background: '#F8FAFC',
              border: '1px solid #E2E8F0',
              display: 'flex',
              alignItems: 'center',
              gap: '10px',
            }}
          >
            <div style={{ flex: 1, fontSize: '0.78rem', color: '#475569' }}>
              <strong>Status:</strong>{' '}
              {form.upiId ? (
                <span style={{ color: '#15803D', fontWeight: 700 }}>
                  Active (QR will auto-generate in POS)
                </span>
              ) : (
                <span style={{ color: '#DC2626', fontWeight: 600 }}>
                  Not Configured (Enter UPI ID to enable QR)
                </span>
              )}
            </div>
          </div>
        </div>
      </div>

      {/* Standard Payment Modes Checklist */}
      <div
        style={{
          padding: '20px',
          borderRadius: '12px',
          border: '1px solid var(--apple-border, #E9E9E7)',
          background: '#FFFFFF',
        }}
      >
        <div style={{ fontWeight: 700, fontSize: '0.96rem', color: '#1E293B', marginBottom: '14px' }}>
          Standard Tender Methods
        </div>

        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(220px, 1fr))', gap: '12px' }}>
          {[
            { tag: 'Cash', key: 'cashEnabled', desc: 'Physical currency with quick cash tender' },
            { tag: 'UPI / QR', key: 'upiEnabled', desc: 'Instant UPI dynamic & counter QR' },
            { tag: 'Card / POS', key: 'cardEnabled', desc: 'Debit / Credit card swipe machines' },
            { tag: 'Digital Wallet', key: 'walletEnabled', desc: 'Paytm, AmazonPay, PhonePe wallet' },
          ].map((item) => {
            const active = currentTags.includes(item.tag);
            return (
              <div
                key={item.tag}
                onClick={() => toggleTag(item.tag, item.key as any)}
                style={{
                  padding: '14px',
                  borderRadius: '10px',
                  border: active ? '1.5px solid var(--apple-text-primary, #37352F)' : '1px solid #CBD5E1',
                  background: active ? '#FBFBFA' : '#FFFFFF',
                  cursor: 'pointer',
                  display: 'flex',
                  alignItems: 'flex-start',
                  gap: '10px',
                  transition: 'all 0.15s ease',
                }}
              >
                <div
                  style={{
                    width: '18px',
                    height: '18px',
                    borderRadius: '4px',
                    border: active ? 'none' : '1.5px solid #94A3B8',
                    background: active ? 'var(--apple-text-primary, #37352F)' : '#FFFFFF',
                    color: '#FFFFFF',
                    display: 'flex',
                    alignItems: 'center',
                    justifyContent: 'center',
                    marginTop: '2px',
                    flexShrink: 0,
                  }}
                >
                  {active && <Check size={12} strokeWidth={3} />}
                </div>
                <div>
                  <div style={{ fontWeight: 700, fontSize: '0.86rem', color: '#1E293B' }}>{item.tag}</div>
                  <div style={{ fontSize: '0.72rem', color: '#64748B', marginTop: '2px' }}>{item.desc}</div>
                </div>
              </div>
            );
          })}
        </div>
      </div>

      {/* Custom Payment Tags Management */}
      <div
        style={{
          padding: '20px',
          borderRadius: '12px',
          border: '1px solid var(--apple-border, #E9E9E7)',
          background: '#FFFFFF',
        }}
      >
        <div style={{ fontWeight: 700, fontSize: '0.96rem', color: '#1E293B' }}>
          Custom Payment Mode Tags
        </div>
        <p style={{ fontSize: '0.78rem', color: '#64748B', margin: '4px 0 16px' }}>
          Add aggregator, voucher, or credit channels (e.g. Zomato Pay, Swiggy Dineout, Sodexo, Khata/Credit, Cheque).
        </p>

        {/* Existing Custom Tags */}
        <div style={{ display: 'flex', flexWrap: 'wrap', gap: '8px', marginBottom: '16px' }}>
          {currentTags.map((tag) => {
            const isStandard = ['Cash', 'UPI / QR', 'Card / POS', 'Digital Wallet'].includes(tag);
            return (
              <span
                key={tag}
                style={{
                  display: 'inline-flex',
                  alignItems: 'center',
                  gap: '6px',
                  padding: '5px 12px',
                  borderRadius: '999px',
                  background: isStandard ? '#F1F5F9' : '#FEF3C7',
                  color: isStandard ? '#334155' : '#92400E',
                  border: isStandard ? '1px solid #E2E8F0' : '1px solid #FDE68A',
                  fontSize: '0.8rem',
                  fontWeight: 600,
                }}
              >
                <span>{tag}</span>
                {!isStandard && (
                  <button
                    type="button"
                    onClick={() => handleRemoveCustom(tag)}
                    style={{
                      background: 'transparent',
                      border: 'none',
                      color: '#B45309',
                      cursor: 'pointer',
                      display: 'flex',
                      alignItems: 'center',
                      padding: 0,
                    }}
                    title={`Remove ${tag}`}
                  >
                    <Trash2 size={12} />
                  </button>
                )}
              </span>
            );
          })}
        </div>

        {/* Add Tag Form */}
        <form onSubmit={handleAddCustom} style={{ display: 'flex', gap: '10px', maxWidth: '420px' }}>
          <input
            type="text"
            className="input"
            value={customTagInput}
            onChange={(e) => setCustomTagInput(e.target.value)}
            placeholder="e.g. Swiggy Dineout, Sodexo..."
            style={{ flex: 1 }}
          />
          <button type="submit" className="btn btn-cafe btn-sm" style={{ fontWeight: 700, padding: '0 16px' }}>
            <Plus size={14} />
            <span>Add Tag</span>
          </button>
        </form>
      </div>
    </div>
  );
};
