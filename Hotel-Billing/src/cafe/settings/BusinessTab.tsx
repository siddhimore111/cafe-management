import React, { useRef } from 'react';
import { CafeSettingsConfig } from '../../types';
import { INDIAN_STATES } from './constants';
import { Upload, X, Building, Phone, Mail, Globe, MapPin, AlertCircle } from 'lucide-react';

interface BusinessTabProps {
  form: CafeSettingsConfig;
  onChange: (updates: Partial<CafeSettingsConfig>) => void;
  t: any;
  fieldErrors?: Record<string, string>;
}

export const BusinessTab: React.FC<BusinessTabProps> = ({
  form,
  onChange,
  t,
  fieldErrors = {},
}) => {
  const fileInputRef = useRef<HTMLInputElement>(null);

  const handleStateChange = (stateName: string) => {
    const matched = INDIAN_STATES.find((s) => s.name === stateName);
    onChange({
      state: stateName,
      stateCode: matched ? matched.code : form.stateCode,
    });
  };

  const handleLogoUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    if (file.size > 2 * 1024 * 1024) {
      alert('Logo size must be less than 2MB');
      return;
    }
    const reader = new FileReader();
    reader.onload = () => {
      if (typeof reader.result === 'string') {
        onChange({ logo: reader.result });
      }
    };
    reader.readAsDataURL(file);
  };

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: '24px' }}>
      <div>
        <h3 className="settings-panel-title">{t.businessHeader || 'Business Profile & Brand Info'}</h3>
        <p className="settings-panel-subtitle">
          {t.businessSubtitle || 'Configure cafe identity, location, contacts and operational branding.'}
        </p>
      </div>

      {/* Brand Identity & Logo Card */}
      <div
        style={{
          padding: '20px',
          borderRadius: '12px',
          border: '1px solid var(--apple-border, #EEDFCF)',
          background: '#FAFAFA',
          display: 'flex',
          alignItems: 'center',
          gap: '20px',
          flexWrap: 'wrap',
        }}
      >
        <div style={{ position: 'relative' }}>
          {form.logo ? (
            <div
              style={{
                width: '84px',
                height: '84px',
                borderRadius: '12px',
                border: '1px solid #CBD5E1',
                overflow: 'hidden',
                background: '#FFFFFF',
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'center',
              }}
            >
              <img
                src={form.logo}
                alt="Cafe Logo"
                style={{ width: '100%', height: '100%', objectFit: 'contain' }}
              />
              <button
                type="button"
                onClick={() => onChange({ logo: '' })}
                style={{
                  position: 'absolute',
                  top: '-6px',
                  right: '-6px',
                  width: '22px',
                  height: '22px',
                  borderRadius: '50%',
                  background: '#EF4444',
                  color: '#FFFFFF',
                  border: 'none',
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'center',
                  cursor: 'pointer',
                  boxShadow: '0 2px 4px rgba(0,0,0,0.15)',
                }}
                title="Remove logo"
              >
                <X size={12} />
              </button>
            </div>
          ) : (
            <div
              onClick={() => fileInputRef.current?.click()}
              style={{
                width: '84px',
                height: '84px',
                borderRadius: '12px',
                border: '1.5px dashed #CBD5E1',
                background: '#FFFFFF',
                display: 'flex',
                flexDirection: 'column',
                alignItems: 'center',
                justifyContent: 'center',
                cursor: 'pointer',
                color: '#64748B',
                transition: 'border-color 0.15s ease',
              }}
            >
              <Upload size={20} />
              <span style={{ fontSize: '0.68rem', fontWeight: 600, marginTop: '4px' }}>Upload</span>
            </div>
          )}
          <input
            ref={fileInputRef}
            type="file"
            accept="image/*"
            style={{ display: 'none' }}
            onChange={handleLogoUpload}
          />
        </div>

        <div style={{ flex: 1, minWidth: '220px' }}>
          <div style={{ fontWeight: 700, fontSize: '0.92rem', color: '#1E293B' }}>
            {t.brandLogoTitle || 'Cafe Brand Logo'}
          </div>
          <div style={{ fontSize: '0.78rem', color: 'var(--apple-text-secondary, #7B6252)', marginTop: '2px' }}>
            {t.brandLogoDesc || 'Recommended 256x256 PNG or JPG. Used on bill receipts, reports and POS.'}
          </div>
          <div style={{ marginTop: '8px', display: 'flex', gap: '8px' }}>
            <button
              type="button"
              onClick={() => fileInputRef.current?.click()}
              className="btn btn-secondary btn-sm"
              style={{ fontSize: '0.75rem', padding: '4px 10px' }}
            >
              {form.logo ? 'Change Image' : 'Select File'}
            </button>
          </div>
        </div>
      </div>

      {/* Basic Profile Grid */}
      <div className="grid-2">
        <div className="form-group">
          <label className="form-label" style={{ fontWeight: 600 }}>
            {t.restaurantNameLabel || 'Cafe / Restaurant Display Name'} *
          </label>
          <div style={{ position: 'relative' }}>
            <input
              type="text"
              className="input"
              value={form.restaurantName || ''}
              onChange={(e) => onChange({ restaurantName: e.target.value })}
              placeholder="e.g. AJALKAR Cafe & Bistro"
              style={{ borderColor: fieldErrors.restaurantName ? '#DC2626' : undefined }}
            />
          </div>
          {fieldErrors.restaurantName && (
            <div style={{ color: '#DC2626', fontSize: '0.74rem', marginTop: '3px', display: 'flex', alignItems: 'center', gap: '4px' }}>
              <AlertCircle size={12} /> {fieldErrors.restaurantName}
            </div>
          )}
        </div>

        <div className="form-group">
          <label className="form-label">{t.ownerNameLabel || 'Owner / Manager Name'}</label>
          <input
            type="text"
            className="input"
            value={form.ownerName || ''}
            onChange={(e) => onChange({ ownerName: e.target.value })}
            placeholder="e.g. Om More"
          />
        </div>
      </div>

      <div className="grid-2">
        <div className="form-group">
          <label className="form-label">{t.legalNameLabel || 'Legal Entity Name (Registered)'}</label>
          <input
            type="text"
            className="input"
            value={form.legalName || ''}
            onChange={(e) => onChange({ legalName: e.target.value })}
            placeholder="e.g. AJALKAR Hospitality Private Limited"
          />
        </div>

        <div className="form-group">
          <label className="form-label">{t.tradeNameLabel || 'Trade Name (GST Portal)'}</label>
          <input
            type="text"
            className="input"
            value={form.tradeName || ''}
            onChange={(e) => onChange({ tradeName: e.target.value })}
            placeholder="e.g. AJALKAR Cafe & Bistro"
          />
        </div>
      </div>

      {/* Contact Details */}
      <div className="grid-3">
        <div className="form-group">
          <label className="form-label">{t.phoneLabel || 'Contact Phone Number'} *</label>
          <div style={{ position: 'relative' }}>
            <input
              type="tel"
              className="input"
              value={form.phone || ''}
              onChange={(e) => onChange({ phone: e.target.value })}
              placeholder="e.g. 9876543210"
              style={{ borderColor: fieldErrors.phone ? '#DC2626' : undefined }}
            />
          </div>
          {fieldErrors.phone && (
            <div style={{ color: '#DC2626', fontSize: '0.74rem', marginTop: '3px', display: 'flex', alignItems: 'center', gap: '4px' }}>
              <AlertCircle size={12} /> {fieldErrors.phone}
            </div>
          )}
        </div>

        <div className="form-group">
          <label className="form-label">{t.emailLabel || 'Official Email'}</label>
          <div style={{ position: 'relative' }}>
            <input
              type="email"
              className="input"
              value={form.email || ''}
              onChange={(e) => onChange({ email: e.target.value })}
              placeholder="e.g. cafe@ajalkar.com"
              style={{ borderColor: fieldErrors.email ? '#DC2626' : undefined }}
            />
          </div>
          {fieldErrors.email && (
            <div style={{ color: '#DC2626', fontSize: '0.74rem', marginTop: '3px', display: 'flex', alignItems: 'center', gap: '4px' }}>
              <AlertCircle size={12} /> {fieldErrors.email}
            </div>
          )}
        </div>

        <div className="form-group">
          <label className="form-label">{t.websiteLabel || 'Website / Social Link'}</label>
          <input
            type="text"
            className="input"
            value={form.website || ''}
            onChange={(e) => onChange({ website: e.target.value })}
            placeholder="e.g. www.ajalkarcafe.com"
          />
        </div>
      </div>

      {/* Location & Address */}
      <div className="form-group">
        <label className="form-label">{t.addressLabel || 'Premises / Street Address'}</label>
        <textarea
          className="input"
          rows={2}
          value={form.address || ''}
          onChange={(e) => onChange({ address: e.target.value })}
          placeholder="e.g. Shop 4 & 5, Crystal Plaza, Main High Street, Pune"
          style={{ resize: 'vertical' }}
        />
      </div>

      <div className="grid-3">
        <div className="form-group">
          <label className="form-label">{t.stateLabel || 'State / UT'}</label>
          <select
            className="select"
            value={form.state || 'Maharashtra'}
            onChange={(e) => handleStateChange(e.target.value)}
          >
            {INDIAN_STATES.map((s) => (
              <option key={s.code} value={s.name}>
                {s.name} ({s.code})
              </option>
            ))}
          </select>
        </div>

        <div className="form-group">
          <label className="form-label">{t.stateCodeLabel || 'GST State Code'}</label>
          <input
            type="text"
            className="input"
            value={form.stateCode || '27'}
            onChange={(e) => onChange({ stateCode: e.target.value })}
            placeholder="e.g. 27"
            maxLength={2}
          />
        </div>

        <div className="form-group">
          <label className="form-label">{t.pinLabel || 'Postal PIN Code'}</label>
          <input
            type="text"
            className="input"
            value={form.pin || ''}
            onChange={(e) => onChange({ pin: e.target.value })}
            placeholder="e.g. 411001"
            maxLength={6}
          />
        </div>
      </div>

      {/* Regional Formats */}
      <div className="grid-3">
        <div className="form-group">
          <label className="form-label">{t.currencyLabel || 'Currency Unit'}</label>
          <select
            className="select"
            value={(() => {
              const c = form.currency || '';
              if (c.includes('USD') || c.includes('$')) return 'USD ($)';
              if (c.includes('EUR') || c.includes('€')) return 'EUR (€)';
              if (c.includes('AED') || c.includes('د.إ')) return 'AED (د.إ)';
              return 'INR (₹)';
            })()}
            onChange={(e) => onChange({ currency: e.target.value })}
          >
            <option value="INR (₹)">Indian Rupee (₹)</option>
            <option value="USD ($)">US Dollar ($)</option>
            <option value="EUR (€)">Euro (€)</option>
            <option value="AED (د.إ)">UAE Dirham (AED)</option>
          </select>
        </div>

        <div className="form-group">
          <label className="form-label">{t.dateFormatLabel || 'Date Display Format'}</label>
          <select
            className="select"
            value={form.dateFormat || 'DD MMM YYYY'}
            onChange={(e) => onChange({ dateFormat: e.target.value })}
          >
            <option value="DD MMM YYYY">27 Oct 2026 (DD MMM YYYY)</option>
            <option value="DD/MM/YYYY">27/10/2026 (DD/MM/YYYY)</option>
            <option value="YYYY-MM-DD">2026-10-27 (YYYY-MM-DD)</option>
          </select>
        </div>

        <div className="form-group">
          <label className="form-label">{t.timezoneLabel || 'Operational Timezone'}</label>
          <select
            className="select"
            value={form.timezone || 'Asia/Kolkata'}
            onChange={(e) => onChange({ timezone: e.target.value })}
          >
            <option value="Asia/Kolkata">Asia/Kolkata (IST +5:30)</option>
            <option value="Asia/Dubai">Asia/Dubai (GST +4:00)</option>
            <option value="UTC">Coordinated Universal Time (UTC)</option>
          </select>
        </div>
      </div>
    </div>
  );
};
