import React from 'react';
import { CafeSettingsConfig } from '../../types';
import { Percent, Info, CheckCircle2 } from 'lucide-react';

interface TaxTabProps {
  form: CafeSettingsConfig;
  onChange: (updates: Partial<CafeSettingsConfig>) => void;
  t: any;
}

interface ToggleSwitchProps {
  checked: boolean;
  onToggle: (next: boolean) => void;
  activeColor?: string;
  ariaLabel: string;
}

/**
 * Mobile-aligned smooth sliding On/Off toggle switch.
 */
const ToggleSwitch: React.FC<ToggleSwitchProps> = ({
  checked,
  onToggle,
  activeColor = '#C18553',
  ariaLabel,
}) => (
  <button
    type="button"
    role="switch"
    aria-checked={checked}
    aria-label={ariaLabel}
    onClick={(e) => {
      e.stopPropagation();
      onToggle(!checked);
    }}
    style={{
      position: 'relative',
      width: '44px',
      height: '24px',
      borderRadius: '999px',
      border: 'none',
      padding: 0,
      backgroundColor: checked ? activeColor : '#CBD5E1',
      transition: 'background-color 0.2s ease',
      cursor: 'pointer',
      flexShrink: 0,
    }}
  >
    <span
      style={{
        position: 'absolute',
        top: '2px',
        left: checked ? '22px' : '2px',
        width: '20px',
        height: '20px',
        borderRadius: '50%',
        backgroundColor: '#FFFFFF',
        boxShadow: '0 1px 3px rgba(0,0,0,0.25)',
        transition: 'left 0.2s cubic-bezier(0.4, 0, 0.2, 1)',
      }}
    />
  </button>
);

const GST_PRESETS = [
  { label: '0% (Exempted)', rate: 0, cgst: 0, sgst: 0 },
  { label: '5% (Standard Cafe / Restaurant)', rate: 5, cgst: 2.5, sgst: 2.5 },
  { label: '12% (Packaged Goods / Bakery)', rate: 12, cgst: 6, sgst: 6 },
  { label: '18% (AC Dining & Catering)', rate: 18, cgst: 9, sgst: 9 },
  { label: '28% (Aerated Drinks)', rate: 28, cgst: 14, sgst: 14 },
];

export const TaxTab: React.FC<TaxTabProps> = ({ form, onChange, t }) => {
  const isGstEnabled = form.gstEnabled ?? true;
  const isComposition = form.registrationType === 'COMPOSITION';

  const handlePresetSelect = (rate: number, cgst: number, sgst: number) => {
    onChange({
      gstRate: rate,
      cgstRate: cgst,
      sgstRate: sgst,
      igstRate: rate,
    });
  };

  const handleTotalGstChange = (rateNum: number) => {
    const half = Number((rateNum / 2).toFixed(2));
    onChange({
      gstRate: rateNum,
      cgstRate: form.splitGst ? half : 0,
      sgstRate: form.splitGst ? half : 0,
      igstRate: rateNum,
    });
  };

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: '22px' }}>
      <div>
        <h3 className="settings-panel-title">{t.taxHeader || 'GST & Tax Configuration'}</h3>
        <p className="settings-panel-subtitle">
          {t.taxSubtitle || 'Configure GST registration, CGST/SGST splitting, inclusive pricing, and service charge.'}
        </p>
      </div>

      {/* Master GST Switch Card */}
      <div
        style={{
          padding: '20px',
          borderRadius: '12px',
          border: '1px solid var(--apple-border, #EEDFCF)',
          background: '#FFFFFF',
        }}
      >
        <div
          onClick={() => onChange({ gstEnabled: !isGstEnabled })}
          style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: '14px', cursor: 'pointer' }}
        >
          <div style={{ display: 'flex', alignItems: 'center', gap: '14px' }}>
            <div
              style={{
                width: '40px',
                height: '40px',
                borderRadius: '10px',
                backgroundColor: isGstEnabled ? '#ECFDF5' : '#F1F5F9',
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'center',
                color: isGstEnabled ? '#059669' : '#64748B',
              }}
            >
              <Percent size={20} />
            </div>
            <div>
              <div style={{ fontWeight: 700, fontSize: '0.98rem', color: '#1E293B' }}>
                {t.gstEnableTitle || 'Enable GST Billing'}
              </div>
              <div style={{ fontSize: '0.78rem', color: 'var(--apple-text-secondary, #7B6252)' }}>
                {t.gstEnableDesc || 'When enabled, tax breakdown is applied to POS sales and printed on bills.'}
              </div>
            </div>
          </div>

          <ToggleSwitch
            checked={isGstEnabled}
            onToggle={(next) => onChange({ gstEnabled: next })}
            activeColor="#218653"
            ariaLabel="Enable GST Billing"
          />
        </div>

        {isGstEnabled && (
          <div style={{ marginTop: '20px', paddingTop: '16px', borderTop: '1px solid #F1F5F9' }}>
            {/* GSTIN & Registration Type */}
            <div className="grid-2">
              <div className="form-group">
                <label className="form-label">{t.gstNumberLabel || 'GSTIN Identification Number'}</label>
                <input
                  type="text"
                  className="input"
                  value={form.gstNumber || form.gst || ''}
                  onChange={(e) => {
                    const upper = e.target.value.toUpperCase();
                    onChange({ gstNumber: upper, gst: upper });
                  }}
                  placeholder="e.g. 27ABCDE1234F1Z5"
                  maxLength={15}
                  style={{ textTransform: 'uppercase', letterSpacing: '0.5px' }}
                />
                <div style={{ fontSize: '0.72rem', color: '#64748B', marginTop: '3px' }}>
                  15-character alphanumeric GST registration number
                </div>
              </div>

              <div className="form-group">
                <label className="form-label">{t.registrationTypeLabel || 'GST Registration Scheme'}</label>
                <select
                  className="select"
                  value={form.registrationType || 'REGULAR'}
                  onChange={(e) => {
                    const reg = e.target.value;
                    onChange({
                      registrationType: reg,
                      compositionRate: reg === 'COMPOSITION' ? 1.0 : form.compositionRate,
                      splitGst: reg !== 'COMPOSITION',
                    });
                  }}
                >
                  <option value="REGULAR">Regular Taxpayer (CGST + SGST with Input Credit)</option>
                  <option value="COMPOSITION">Composition Scheme (Flat rate, No Input Credit)</option>
                </select>
              </div>
            </div>

            {/* If Composition */}
            {isComposition ? (
              <div
                style={{
                  padding: '14px',
                  borderRadius: '10px',
                  background: '#FEF3C7',
                  border: '1px solid #FDE68A',
                  marginBottom: '16px',
                  display: 'flex',
                  gap: '12px',
                  alignItems: 'center',
                }}
              >
                <Info size={18} color="#B45309" />
                <div style={{ flex: 1, fontSize: '0.82rem', color: '#92400E' }}>
                  Under the Composition Scheme, restaurants typically pay a flat <strong>1% or 5%</strong> turnover tax.
                  Tax invoices will clearly state: <em>"Composition taxable person, not eligible to collect tax on supplies"</em>.
                </div>
              </div>
            ) : (
              <>
                {/* Standard Presets */}
                <div style={{ marginBottom: '18px' }}>
                  <label className="form-label" style={{ marginBottom: '8px', display: 'block' }}>
                    {t.gstPresetsTitle || 'Quick Standard GST Presets'}
                  </label>
                  <div style={{ display: 'flex', flexWrap: 'wrap', gap: '8px' }}>
                    {GST_PRESETS.map((p) => {
                      const isSelected = form.gstRate === p.rate;
                      return (
                        <button
                          key={p.rate}
                          type="button"
                          onClick={() => handlePresetSelect(p.rate, p.cgst, p.sgst)}
                          style={{
                            padding: '6px 12px',
                            borderRadius: '8px',
                            border: isSelected ? '1.5px solid var(--apple-text-primary, #332218)' : '1px solid #CBD5E1',
                            background: isSelected ? 'var(--apple-surface-inset, #FAF0E4)' : '#FFFFFF',
                            color: isSelected ? '#1E293B' : '#475569',
                            fontWeight: isSelected ? 700 : 500,
                            fontSize: '0.8rem',
                            cursor: 'pointer',
                            display: 'flex',
                            alignItems: 'center',
                            gap: '6px',
                          }}
                        >
                          {isSelected && <CheckCircle2 size={13} color="#059669" />}
                          <span>{p.label}</span>
                        </button>
                      );
                    })}
                  </div>
                </div>

                {/* Split GST & Rates Breakdown */}
                <div
                  style={{
                    padding: '14px 16px',
                    borderRadius: '10px',
                    background: '#F8FAFC',
                    border: '1px solid #E2E8F0',
                    marginBottom: '18px',
                  }}
                >
                  <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '12px' }}>
                    <div>
                      <div style={{ fontWeight: 700, fontSize: '0.88rem' }}>
                        {t.splitGstTitle || 'Split into CGST & SGST'}
                      </div>
                      <div style={{ fontSize: '0.74rem', color: '#64748B' }}>
                        Equally split central and state GST (e.g., 5% becomes 2.5% CGST + 2.5% SGST)
                      </div>
                    </div>
                    <ToggleSwitch
                      checked={form.splitGst ?? true}
                      onToggle={(nextSplit) => {
                        const half = Number(((form.gstRate || 0) / 2).toFixed(2));
                        onChange({
                          splitGst: nextSplit,
                          cgstRate: nextSplit ? half : 0,
                          sgstRate: nextSplit ? half : 0,
                        });
                      }}
                      ariaLabel="Split into CGST & SGST"
                    />
                  </div>

                  <div className="grid-3">
                    <div className="form-group" style={{ marginBottom: 0 }}>
                      <label className="form-label" style={{ fontSize: '0.76rem' }}>Total GST (%)</label>
                      <input
                        type="number"
                        step="0.1"
                        min="0"
                        max="100"
                        className="input"
                        value={form.gstRate ?? 5}
                        onChange={(e) => handleTotalGstChange(Number(e.target.value))}
                      />
                    </div>
                    <div className="form-group" style={{ marginBottom: 0 }}>
                      <label className="form-label" style={{ fontSize: '0.76rem' }}>CGST Rate (%)</label>
                      <input
                        type="number"
                        step="0.1"
                        min="0"
                        className="input"
                        value={form.cgstRate ?? 2.5}
                        disabled={form.splitGst ?? true}
                        onChange={(e) => onChange({ cgstRate: Number(e.target.value) })}
                      />
                    </div>
                    <div className="form-group" style={{ marginBottom: 0 }}>
                      <label className="form-label" style={{ fontSize: '0.76rem' }}>SGST Rate (%)</label>
                      <input
                        type="number"
                        step="0.1"
                        min="0"
                        className="input"
                        value={form.sgstRate ?? 2.5}
                        disabled={form.splitGst ?? true}
                        onChange={(e) => onChange({ sgstRate: Number(e.target.value) })}
                      />
                    </div>
                  </div>
                </div>
              </>
            )}
          </div>
        )}
      </div>

      {/* Tax Mode & Charges Card */}
      <div
        style={{
          padding: '20px',
          borderRadius: '12px',
          border: '1px solid var(--apple-border, #EEDFCF)',
          background: '#FFFFFF',
          display: 'flex',
          flexDirection: 'column',
          gap: '16px',
        }}
      >
        <div style={{ fontWeight: 700, fontSize: '0.98rem', color: '#1E293B' }}>
          Pricing Behavior & Additional Surcharges
        </div>

        {/* Tax Inclusive vs Exclusive */}
        <div
          onClick={() => onChange({ taxInclusivePricing: !(form.taxInclusivePricing ?? false) })}
          style={{
            display: 'flex',
            justifyContent: 'space-between',
            alignItems: 'center',
            gap: '14px',
            padding: '12px 14px',
            borderRadius: '10px',
            background: form.taxInclusivePricing ? '#FFFDF9' : '#F8FAFC',
            border: form.taxInclusivePricing ? '1px solid #F1DEC9' : '1px solid #E2E8F0',
            cursor: 'pointer',
            transition: 'all 0.15s ease',
          }}
        >
          <div style={{ flex: 1 }}>
            <div style={{ fontWeight: 700, fontSize: '0.86rem' }}>Tax Inclusive Menu Pricing</div>
            <div style={{ fontSize: '0.75rem', color: '#64748B' }}>
              When enabled, menu item prices already include GST. When disabled, GST is added on top at checkout.
            </div>
          </div>
          <ToggleSwitch
            checked={form.taxInclusivePricing ?? false}
            onToggle={(next) => onChange({ taxInclusivePricing: next })}
            ariaLabel="Tax Inclusive Menu Pricing"
          />
        </div>

        {/* Round Off */}
        <div
          onClick={() => onChange({ roundOff: !(form.roundOff ?? true) })}
          style={{
            display: 'flex',
            justifyContent: 'space-between',
            alignItems: 'center',
            gap: '14px',
            padding: '12px 14px',
            borderRadius: '10px',
            background: (form.roundOff ?? true) ? '#FFFDF9' : '#F8FAFC',
            border: (form.roundOff ?? true) ? '1px solid #F1DEC9' : '1px solid #E2E8F0',
            cursor: 'pointer',
            transition: 'all 0.15s ease',
          }}
        >
          <div style={{ flex: 1 }}>
            <div style={{ fontWeight: 700, fontSize: '0.86rem' }}>Round Off Final Bill Total</div>
            <div style={{ fontSize: '0.75rem', color: '#64748B' }}>
              Automatically rounds the final payable amount to the nearest whole Rupee (₹).
            </div>
          </div>
          <ToggleSwitch
            checked={form.roundOff ?? true}
            onToggle={(next) => onChange({ roundOff: next })}
            ariaLabel="Round Off Final Bill Total"
          />
        </div>

        {/* Service Charge */}
        <div
          style={{
            display: 'flex',
            justifyContent: 'space-between',
            alignItems: 'center',
            padding: '12px 14px',
            borderRadius: '10px',
            background: form.serviceChargeEnabled ? '#FFFDF9' : '#F8FAFC',
            border: form.serviceChargeEnabled ? '1px solid #F1DEC9' : '1px solid #E2E8F0',
            flexWrap: 'wrap',
            gap: '12px',
            transition: 'all 0.15s ease',
          }}
        >
          <div
            onClick={() => onChange({ serviceChargeEnabled: !(form.serviceChargeEnabled ?? false) })}
            style={{ flex: 1, minWidth: '200px', cursor: 'pointer' }}
          >
            <div style={{ fontWeight: 700, fontSize: '0.86rem' }}>Service Charge (Dine-in Surcharge)</div>
            <div style={{ fontSize: '0.75rem', color: '#64748B' }}>
              Optional percentage applied to dine-in orders for staff service.
            </div>
          </div>

          <div style={{ display: 'flex', alignItems: 'center', gap: '12px' }}>
            {form.serviceChargeEnabled && (
              <div style={{ display: 'flex', alignItems: 'center', gap: '4px' }}>
                <input
                  type="number"
                  min="0"
                  max="25"
                  step="0.5"
                  className="input"
                  style={{ width: '74px', padding: '4px 8px', fontSize: '0.85rem' }}
                  value={form.serviceChargeRate ?? form.serviceCharge ?? 0}
                  onChange={(e) => {
                    const rate = Number(e.target.value);
                    onChange({ serviceChargeRate: rate, serviceCharge: rate });
                  }}
                />
                <span style={{ fontSize: '0.82rem', fontWeight: 600 }}>%</span>
              </div>
            )}
            <ToggleSwitch
              checked={form.serviceChargeEnabled ?? false}
              onToggle={(next) => onChange({ serviceChargeEnabled: next })}
              ariaLabel="Service Charge (Dine-in Surcharge)"
            />
          </div>
        </div>
      </div>
    </div>
  );
};
