import React, { useRef, useState } from 'react';
import { CafeSettingsConfig } from '../../types';
import { INDIAN_STATES } from './constants';
<<<<<<< Updated upstream
import { Upload, X, Building, Phone, Mail, Globe, MapPin, AlertCircle } from 'lucide-react';
import { BankDetailsSection } from './BankDetailsSection';
import { useAuth } from '../../context/AuthContext';
import { isOwnerUser, isSingleUserUser, isBranchUser } from '../../routes/OwnerGuard';
=======
import { Upload, X, Building, Phone, Mail, Globe, MapPin, AlertCircle, Download, KeyRound, FileText, FileSpreadsheet, Send } from 'lucide-react';
import { api } from '../../services/api';
import { useAuth } from '../../context/AuthContext';
import {
  compileCafeOperationsBackupData,
  exportCafeOperationsBackupCsv,
  exportCafeOperationsBackupPdf,
} from '../../utils/cafeOperationsBackup';
>>>>>>> Stashed changes

interface BusinessTabProps {
  form: CafeSettingsConfig;
  onChange: (updates: Partial<CafeSettingsConfig>) => void;
  t: any;
  fieldErrors?: Record<string, string>;
<<<<<<< Updated upstream
  onSave?: (customForm?: CafeSettingsConfig) => Promise<void> | void;
  isSaving?: boolean;
=======
  onOpenPasswordModal?: () => void;
  showToast?: (type: 'success' | 'error' | 'info', msg: string) => void;
>>>>>>> Stashed changes
}

export const BusinessTab: React.FC<BusinessTabProps> = ({
  form,
  onChange,
  t,
  fieldErrors = {},
<<<<<<< Updated upstream
  onSave,
  isSaving = false,
}) => {
  const { user } = useAuth();
=======
  onOpenPasswordModal,
  showToast,
}) => {
  const { user, business, selectedBranchId } = useAuth();
>>>>>>> Stashed changes
  const fileInputRef = useRef<HTMLInputElement>(null);
  const [exportingBackupFormat, setExportingBackupFormat] = useState<'pdf' | 'csv' | null>(null);
  const [backupEmailSending, setBackupEmailSending] = useState(false);

  // User Management & RBAC rules for Bank Details:
  // - Single User and Central Admin / Owner can manage bank details
  // - Branch users and staff are strictly restricted
  const isOwner = isOwnerUser(user);
  const isSingleUser = isSingleUserUser(user);
  const isBranch = isBranchUser(user);
  const canManageBank = !isBranch;
  const isMultiUserNonAdmin = isBranch;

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

  const handleExportBackup = async (format: 'pdf' | 'csv') => {
    if (exportingBackupFormat) return;
    setExportingBackupFormat(format);
    try {
      showToast?.('info', `Compiling all cafe operations data for ${format.toUpperCase()} backup...`);
      const backupData = await compileCafeOperationsBackupData({
        formSettings: form,
        user,
        business,
        branchId: selectedBranchId ?? user?.branchId ?? null,
      });

      const filename =
        format === 'pdf'
          ? exportCafeOperationsBackupPdf(backupData)
          : exportCafeOperationsBackupCsv(backupData);

      showToast?.('success', `${filename} downloaded successfully!`);
    } catch (err: any) {
      showToast?.('error', err?.message || `Failed to export ${format.toUpperCase()} backup`);
    } finally {
      setExportingBackupFormat(null);
    }
  };

  const handleTriggerDailyBackupEmail = async () => {
    if (backupEmailSending) return;
    setBackupEmailSending(true);
    showToast?.('info', 'Compiling daily reports and dispatching backup emails with PDF & Excel attachments...');
    try {
      const res = await api.post('/cafe/reports/daily-backup/trigger');
      const data = res.data;
      const successCount = data?.successfulEmails ?? 0;
      showToast?.('success', `Daily Backup & Report successfully sent to ${successCount} user(s) with PDF and Excel attachments!`);
    } catch (err: any) {
      showToast?.('error', err?.response?.data?.message || err?.message || 'Failed to dispatch backup emails.');
    } finally {
      setBackupEmailSending(false);
    }
  };

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: '24px' }}>
      <div>
        <h3 className="settings-panel-title">{t.businessHeader || 'Business Profile & Brand Info'}</h3>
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
            {t.restaurantNameLabel || 'Business / Cafe Name'} *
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
          <label className="form-label">{t.ownerLabel || 'Username / Admin Name'}</label>
          <input
            type="text"
            className="input"
            value={form.ownerName || ''}
            onChange={(e) => onChange({ ownerName: e.target.value })}
            placeholder="e.g. Om Bharat More"
          />
        </div>
      </div>

      {/* Contact Details (Phone & Email as registered during sign-in) */}
      <div className="grid-2">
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
          <label className="form-label">{t.emailLabel || 'Email Address'}</label>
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
      </div>

      {/* Location & Address */}
      <div className="form-group">
        <label className="form-label">{t.addressLabel || 'Business Address'}</label>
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
      <div className="grid-2">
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

<<<<<<< Updated upstream
      {/* Bank Details Section - Available for Single User & Central Admin / Owner */}
      {canManageBank && (
        <BankDetailsSection
          form={form}
          onChange={onChange}
          onSave={onSave}
          isSaving={isSaving}
          canManage={canManageBank}
          isMultiUserNonAdmin={isMultiUserNonAdmin}
        />
      )}
=======
      {/* Terminal Password */}
      <div
        style={{
          padding: '20px',
          borderRadius: '12px',
          border: '1px solid var(--apple-border, #EEDFCF)',
          background: '#FFFFFF',
          display: 'flex',
          justifyContent: 'space-between',
          alignItems: 'center',
          flexWrap: 'wrap',
          gap: '12px',
        }}
      >
        <div>
          <div style={{ display: 'flex', alignItems: 'center', gap: '8px', fontWeight: 700, fontSize: '0.94rem', color: '#1E293B' }}>
            <KeyRound size={18} color="#C18553" />
            <span>Terminal Manager PIN & Password</span>
          </div>
          <div style={{ fontSize: '0.76rem', color: '#64748B', marginTop: '3px' }}>
            Protects critical actions like deleting active orders, applying custom bill discounts, and voiding receipts.
          </div>
        </div>

        <button
          type="button"
          onClick={onOpenPasswordModal}
          className="btn btn-secondary btn-sm"
          style={{ fontWeight: 700 }}
        >
          Change Password
        </button>
      </div>

      {/* System Backup Export */}
      <div
        style={{
          padding: '20px',
          borderRadius: '12px',
          border: '1px solid var(--apple-border, #EEDFCF)',
          background: '#FFFFFF',
          display: 'flex',
          justifyContent: 'space-between',
          alignItems: 'center',
          flexWrap: 'wrap',
          gap: '12px',
        }}
      >
        <div>
          <div style={{ display: 'flex', alignItems: 'center', gap: '8px', fontWeight: 700, fontSize: '0.94rem', color: '#1E293B' }}>
            <Download size={18} color="#059669" />
            <span>Auto Backup & Operations Export</span>
          </div>
          <div style={{ fontSize: '0.76rem', color: '#64748B', marginTop: '3px' }}>
            Download a complete operations backup in PDF or CSV format (invoices, orders, payments, expenses, tables, menu, and GST reports).
          </div>
        </div>

        <div style={{ display: 'flex', alignItems: 'center', gap: '8px', flexWrap: 'wrap' }}>
          <button
            type="button"
            onClick={() => handleExportBackup('csv')}
            disabled={exportingBackupFormat !== null}
            className="btn btn-secondary btn-sm"
            style={{ fontWeight: 700, display: 'flex', alignItems: 'center', gap: '6px' }}
          >
            <FileSpreadsheet size={14} />
            <span>{exportingBackupFormat === 'csv' ? 'Exporting...' : 'Export CSV'}</span>
          </button>
          <button
            type="button"
            onClick={() => handleExportBackup('pdf')}
            disabled={exportingBackupFormat !== null}
            className="btn btn-primary btn-sm"
            style={{ fontWeight: 700, display: 'flex', alignItems: 'center', gap: '6px' }}
          >
            <FileText size={14} />
            <span>{exportingBackupFormat === 'pdf' ? 'Generating...' : 'Export PDF'}</span>
          </button>
          <button
            type="button"
            onClick={handleTriggerDailyBackupEmail}
            disabled={backupEmailSending}
            className="btn btn-sm"
            style={{
              fontWeight: 700,
              display: 'flex',
              alignItems: 'center',
              gap: '6px',
              backgroundColor: '#F0FDF4',
              color: '#15803D',
              border: '1px solid #BBF7D0',
            }}
            title="Email PDF & XLSX backup to registered users"
          >
            <Send size={14} color="#16A34A" />
            <span>{backupEmailSending ? 'Dispatching Emails...' : 'Send Daily Backup Email Now'}</span>
          </button>
        </div>
      </div>
>>>>>>> Stashed changes
    </div>
  );
};
