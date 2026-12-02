import React, { useState, useMemo, useEffect } from 'react';
import { CafeSettingsConfig } from '../../types';
import { Building, User, CreditCard, Hash, Smartphone, QrCode, AlertCircle, CheckCircle2 } from 'lucide-react';
import { useToast } from '../../context/ToastContext';
import { cafeService } from '../../services/cafeService';

interface BankDetailsSectionProps {
  form: CafeSettingsConfig;
  onChange: (patch: Partial<CafeSettingsConfig>) => void;
  onSave?: (customForm?: CafeSettingsConfig) => Promise<void> | void;
  isSaving?: boolean;
  canManage: boolean; // True for Single User or Multi-User Admin/Owner
  isMultiUserNonAdmin?: boolean; // True if multi-user and current user is NOT admin
}

export const BankDetailsSection: React.FC<BankDetailsSectionProps> = ({
  form,
  onChange,
  onSave,
  isSaving = false,
  canManage,
  isMultiUserNonAdmin = false,
}) => {
  const { showToast } = useToast();

  // Local snapshot to enable "Reset Section"
  const [initialBankState, setInitialBankState] = useState({
    bankName: form.bankName || '',
    accountHolderName: form.accountHolderName || '',
    accountNumber: form.accountNumber || '',
    ifscCode: form.ifscCode || '',
    upiId: form.upiId || '',
    bankPhoneNumber: form.bankPhoneNumber || '',
  });

  const [localErrors, setLocalErrors] = useState<{
    bankName?: string;
    accountHolderName?: string;
    accountNumber?: string;
    ifscCode?: string;
    upiId?: string;
    bankPhoneNumber?: string;
  }>({});

  const [touched, setTouched] = useState<Record<string, boolean>>({});

  useEffect(() => {
    // Only capture initial state once when form loads with bank details
    if (!initialBankState.accountNumber && (form.accountNumber || form.upiId || form.bankName)) {
      setInitialBankState({
        bankName: form.bankName || '',
        accountHolderName: form.accountHolderName || '',
        accountNumber: form.accountNumber || '',
        ifscCode: form.ifscCode || '',
        upiId: form.upiId || '',
        bankPhoneNumber: form.bankPhoneNumber || '',
      });
    }
  }, [form.accountNumber, form.upiId, form.bankName]);

  // Validation rules
  const validateField = (field: string, value: string): string => {
    const val = (value || '').trim();
    if (!val) return ''; // Fields are optional individually unless saving a partial bank record

    switch (field) {
      case 'bankName':
        if (val.length < 2) return 'Bank name must be at least 2 characters';
        if (val.length > 100) return 'Bank name cannot exceed 100 characters';
        return '';
      case 'accountHolderName':
        if (!/^[a-zA-Z\s.]{2,70}$/.test(val)) {
          return 'Account holder name must contain only letters, dots and spaces (2-70 characters)';
        }
        return '';
      case 'accountNumber':
        if (!/^\d{9,18}$/.test(val)) {
          return 'Account number must be between 9 and 18 numeric digits';
        }
        return '';
      case 'ifscCode':
        if (!/^[A-Z]{4}0[A-Z0-9]{6}$/.test(val.toUpperCase())) {
          return 'Invalid IFSC Code (e.g. SBIN0001234 or HDFC0000123)';
        }
        return '';
      case 'upiId':
        if (!/^[a-zA-Z0-9.\-_]{2,256}@[a-zA-Z]{2,64}$/.test(val)) {
          return 'Invalid UPI ID / VPA format (e.g. name@bank or cafe@upi)';
        }
        return '';
      case 'bankPhoneNumber':
        const digits = val.replace(/\D/g, '');
        if (!/^[6-9]\d{9}$/.test(digits)) {
          return 'Bank registered phone number must be a valid 10-digit mobile number';
        }
        return '';
      default:
        return '';
    }
  };

  const handleFieldChange = (field: keyof typeof initialBankState, rawVal: string) => {
    let formatted = rawVal;
    if (field === 'ifscCode') {
      formatted = rawVal.toUpperCase();
    } else if (field === 'accountNumber') {
      formatted = rawVal.replace(/\D/g, '').slice(0, 18);
    } else if (field === 'bankPhoneNumber') {
      formatted = rawVal.replace(/\D/g, '').slice(0, 10);
    }

    onChange({ [field]: formatted });
    setTouched((prev) => ({ ...prev, [field]: true }));

    const error = validateField(field, formatted);
    setLocalErrors((prev) => ({ ...prev, [field]: error }));
  };

  const handleResetSection = () => {
    onChange({
      bankName: initialBankState.bankName,
      accountHolderName: initialBankState.accountHolderName,
      accountNumber: initialBankState.accountNumber,
      ifscCode: initialBankState.ifscCode,
      upiId: initialBankState.upiId,
      bankPhoneNumber: initialBankState.bankPhoneNumber,
    });
    setLocalErrors({});
    setTouched({});
    showToast('info', 'Bank details section reset to previous state');
  };

  const validateAll = (): boolean => {
    const errs: typeof localErrors = {};
    const bankFields = {
      bankName: form.bankName || '',
      accountHolderName: form.accountHolderName || '',
      accountNumber: form.accountNumber || '',
      ifscCode: form.ifscCode || '',
      upiId: form.upiId || '',
      bankPhoneNumber: form.bankPhoneNumber || '',
    };

    // Check if user has entered ANY bank detail
    const hasAnyBankDetail = Object.values(bankFields).some((v) => v.trim() !== '');

    if (hasAnyBankDetail) {
      if (!bankFields.bankName.trim()) errs.bankName = 'Bank name is required';
      else errs.bankName = validateField('bankName', bankFields.bankName);

      if (!bankFields.accountHolderName.trim()) errs.accountHolderName = 'Account holder name is required';
      else errs.accountHolderName = validateField('accountHolderName', bankFields.accountHolderName);

      if (!bankFields.accountNumber.trim()) errs.accountNumber = 'Account number is required';
      else errs.accountNumber = validateField('accountNumber', bankFields.accountNumber);

      if (!bankFields.ifscCode.trim()) errs.ifscCode = 'IFSC code is required';
      else errs.ifscCode = validateField('ifscCode', bankFields.ifscCode);

      if (!bankFields.upiId.trim()) errs.upiId = 'UPI ID / VPA is required';
      else errs.upiId = validateField('upiId', bankFields.upiId);

      if (!bankFields.bankPhoneNumber.trim()) errs.bankPhoneNumber = 'Bank phone number is required';
      else errs.bankPhoneNumber = validateField('bankPhoneNumber', bankFields.bankPhoneNumber);
    }

    const cleanErrs: typeof localErrors = {};
    let isValid = true;
    for (const [k, v] of Object.entries(errs)) {
      if (v) {
        cleanErrs[k as keyof typeof localErrors] = v;
        isValid = false;
      }
    }

    setLocalErrors(cleanErrs);
    setTouched({
      bankName: true,
      accountHolderName: true,
      accountNumber: true,
      ifscCode: true,
      upiId: true,
      bankPhoneNumber: true,
    });
    return isValid;
  };

  const handleSaveBankDetails = async () => {
    if (!canManage) {
      showToast('error', 'Only Admin / Owner can modify Bank Details.');
      return;
    }

    if (!validateAll()) {
      showToast('error', 'Please resolve all Bank Details validation errors before saving.');
      return;
    }

    try {
      if (onSave) {
        await onSave();
      } else {
        await cafeService.saveSettings(form);
      }
      setInitialBankState({
        bankName: form.bankName || '',
        accountHolderName: form.accountHolderName || '',
        accountNumber: form.accountNumber || '',
        ifscCode: form.ifscCode || '',
        upiId: form.upiId || '',
        bankPhoneNumber: form.bankPhoneNumber || '',
      });
      showToast('success', 'Bank Details updated successfully!');
    } catch (err: any) {
      showToast('error', err?.response?.data?.message || err?.message || 'Failed to save bank details.');
    }
  };

  // Profile completion calculation matching screenshot aesthetic
  const profileCompletion = useMemo(() => {
    const checks = [
      Boolean(form.restaurantName),
      Boolean(form.phone),
      Boolean(form.email),
      Boolean(form.address),
      Boolean(form.gstNumber || form.gst),
      Boolean(form.currency),
      Boolean(form.bankName),
      Boolean(form.accountHolderName),
      Boolean(form.accountNumber),
      Boolean(form.ifscCode),
      Boolean(form.upiId),
      Boolean(form.bankPhoneNumber),
    ];
    const filled = checks.filter(Boolean).length;
    return Math.min(100, Math.round((filled / checks.length) * 100));
  }, [form]);

  // If multi-user setup and non-admin, hide the section strictly per user instruction
  if (isMultiUserNonAdmin || !canManage) {
    return null;
  }

  return (
    <div
      style={{
        marginTop: '28px',
        padding: '24px 28px',
        backgroundColor: '#FFFFFF',
        borderRadius: '12px',
        border: '1px solid #E2E8F0',
        boxShadow: '0 1px 3px rgba(0, 0, 0, 0.04)',
      }}
    >
      {/* Header with Title, Optional Badge and Description */}
      <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: '4px' }}>
        <div style={{ display: 'flex', alignItems: 'center', gap: '10px' }}>
          <h3
            style={{
              margin: 0,
              fontSize: '1.25rem',
              fontWeight: 700,
              color: '#0F172A',
              letterSpacing: '-0.02em',
            }}
          >
            Bank Details
          </h3>
          <span
            style={{
              fontSize: '0.68rem',
              fontWeight: 700,
              color: '#64748B',
              backgroundColor: '#F1F5F9',
              border: '1px solid #CBD5E1',
              borderRadius: '4px',
              padding: '2px 8px',
              letterSpacing: '0.06em',
              textTransform: 'uppercase',
            }}
          >
            OPTIONAL
          </span>
        </div>
      </div>

      <p
        style={{
          margin: '0 0 20px 0',
          fontSize: '0.85rem',
          color: '#64748B',
          lineHeight: '1.4',
        }}
      >
        Bank account information for billing, payouts, and payment references.
      </p>

      {/* 2-Column Responsive Input Form matching Screenshot */}
      <div
        style={{
          display: 'grid',
          gridTemplateColumns: 'repeat(auto-fit, minmax(280px, 1fr))',
          columnGap: '24px',
          rowGap: '18px',
          marginBottom: '28px',
        }}
      >
        {/* 1. Bank Name */}
        <div>
          <label
            style={{
              display: 'block',
              fontSize: '0.82rem',
              fontWeight: 600,
              color: '#1E293B',
              marginBottom: '6px',
            }}
          >
            Bank Name
          </label>
          <input
            type="text"
            value={form.bankName || ''}
            onChange={(e) => handleFieldChange('bankName', e.target.value)}
            placeholder="e.g. HDFC Bank, SBI, ICICI"
            style={{
              width: '100%',
              padding: '10px 14px',
              fontSize: '0.9rem',
              borderRadius: '8px',
              border: `1px solid ${localErrors.bankName ? '#EF4444' : '#CBD5E1'}`,
              backgroundColor: '#FFFFFF',
              color: '#0F172A',
              outline: 'none',
              boxSizing: 'border-box',
              transition: 'border-color 0.15s ease',
            }}
          />
          {localErrors.bankName && (
            <div style={{ display: 'flex', alignItems: 'center', gap: '4px', color: '#DC2626', fontSize: '0.74rem', marginTop: '4px' }}>
              <AlertCircle size={12} />
              <span>{localErrors.bankName}</span>
            </div>
          )}
        </div>

        {/* 2. Account Holder Name */}
        <div>
          <label
            style={{
              display: 'block',
              fontSize: '0.82rem',
              fontWeight: 600,
              color: '#1E293B',
              marginBottom: '6px',
            }}
          >
            Account Holder Name
          </label>
          <input
            type="text"
            value={form.accountHolderName || ''}
            onChange={(e) => handleFieldChange('accountHolderName', e.target.value)}
            placeholder="e.g. Rahul Sharma / Business Name"
            style={{
              width: '100%',
              padding: '10px 14px',
              fontSize: '0.9rem',
              borderRadius: '8px',
              border: `1px solid ${localErrors.accountHolderName ? '#EF4444' : '#CBD5E1'}`,
              backgroundColor: '#FFFFFF',
              color: '#0F172A',
              outline: 'none',
              boxSizing: 'border-box',
              transition: 'border-color 0.15s ease',
            }}
          />
          {localErrors.accountHolderName && (
            <div style={{ display: 'flex', alignItems: 'center', gap: '4px', color: '#DC2626', fontSize: '0.74rem', marginTop: '4px' }}>
              <AlertCircle size={12} />
              <span>{localErrors.accountHolderName}</span>
            </div>
          )}
        </div>

        {/* 3. Account Number */}
        <div>
          <label
            style={{
              display: 'block',
              fontSize: '0.82rem',
              fontWeight: 600,
              color: '#1E293B',
              marginBottom: '6px',
            }}
          >
            Account Number
          </label>
          <input
            type="text"
            value={form.accountNumber || ''}
            onChange={(e) => handleFieldChange('accountNumber', e.target.value)}
            placeholder="e.g. 123456789012"
            maxLength={18}
            style={{
              width: '100%',
              padding: '10px 14px',
              fontSize: '0.9rem',
              borderRadius: '8px',
              border: `1px solid ${localErrors.accountNumber ? '#EF4444' : '#CBD5E1'}`,
              backgroundColor: '#FFFFFF',
              color: '#0F172A',
              outline: 'none',
              boxSizing: 'border-box',
              transition: 'border-color 0.15s ease',
            }}
          />
          {localErrors.accountNumber && (
            <div style={{ display: 'flex', alignItems: 'center', gap: '4px', color: '#DC2626', fontSize: '0.74rem', marginTop: '4px' }}>
              <AlertCircle size={12} />
              <span>{localErrors.accountNumber}</span>
            </div>
          )}
        </div>

        {/* 4. IFSC Code */}
        <div>
          <label
            style={{
              display: 'block',
              fontSize: '0.82rem',
              fontWeight: 600,
              color: '#1E293B',
              marginBottom: '6px',
            }}
          >
            IFSC Code
          </label>
          <input
            type="text"
            value={form.ifscCode || ''}
            onChange={(e) => handleFieldChange('ifscCode', e.target.value)}
            placeholder="e.g. HDFC0000123 / SBIN0001234"
            maxLength={11}
            style={{
              width: '100%',
              padding: '10px 14px',
              fontSize: '0.9rem',
              borderRadius: '8px',
              border: `1px solid ${localErrors.ifscCode ? '#EF4444' : '#CBD5E1'}`,
              backgroundColor: '#FFFFFF',
              color: '#0F172A',
              outline: 'none',
              boxSizing: 'border-box',
              letterSpacing: '0.04em',
              transition: 'border-color 0.15s ease',
            }}
          />
          {localErrors.ifscCode && (
            <div style={{ display: 'flex', alignItems: 'center', gap: '4px', color: '#DC2626', fontSize: '0.74rem', marginTop: '4px' }}>
              <AlertCircle size={12} />
              <span>{localErrors.ifscCode}</span>
            </div>
          )}
        </div>

        {/* 5. UPI ID / VPA */}
        <div>
          <label
            style={{
              display: 'block',
              fontSize: '0.82rem',
              fontWeight: 600,
              color: '#1E293B',
              marginBottom: '6px',
            }}
          >
            UPI ID / VPA
          </label>
          <input
            type="text"
            value={form.upiId || ''}
            onChange={(e) => handleFieldChange('upiId', e.target.value)}
            placeholder="e.g. cafe@upi / business@okaxis"
            style={{
              width: '100%',
              padding: '10px 14px',
              fontSize: '0.9rem',
              borderRadius: '8px',
              border: `1px solid ${localErrors.upiId ? '#EF4444' : '#CBD5E1'}`,
              backgroundColor: '#FFFFFF',
              color: '#0F172A',
              outline: 'none',
              boxSizing: 'border-box',
              transition: 'border-color 0.15s ease',
            }}
          />
          {localErrors.upiId && (
            <div style={{ display: 'flex', alignItems: 'center', gap: '4px', color: '#DC2626', fontSize: '0.74rem', marginTop: '4px' }}>
              <AlertCircle size={12} />
              <span>{localErrors.upiId}</span>
            </div>
          )}
        </div>

        {/* 6. Bank Registered Phone Number */}
        <div>
          <label
            style={{
              display: 'block',
              fontSize: '0.82rem',
              fontWeight: 600,
              color: '#1E293B',
              marginBottom: '6px',
            }}
          >
            Bank Registered Phone Number
          </label>
          <input
            type="text"
            value={form.bankPhoneNumber || ''}
            onChange={(e) => handleFieldChange('bankPhoneNumber', e.target.value)}
            placeholder="e.g. 9876543210"
            maxLength={10}
            style={{
              width: '100%',
              padding: '10px 14px',
              fontSize: '0.9rem',
              borderRadius: '8px',
              border: `1px solid ${localErrors.bankPhoneNumber ? '#EF4444' : '#CBD5E1'}`,
              backgroundColor: '#FFFFFF',
              color: '#0F172A',
              outline: 'none',
              boxSizing: 'border-box',
              transition: 'border-color 0.15s ease',
            }}
          />
          {localErrors.bankPhoneNumber && (
            <div style={{ display: 'flex', alignItems: 'center', gap: '4px', color: '#DC2626', fontSize: '0.74rem', marginTop: '4px' }}>
              <AlertCircle size={12} />
              <span>{localErrors.bankPhoneNumber}</span>
            </div>
          )}
        </div>
      </div>

      {/* Profile Completion Bar */}
      <div style={{ marginTop: '20px', marginBottom: '22px' }}>
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '8px' }}>
          <span style={{ fontSize: '0.76rem', color: '#64748B', fontWeight: 600 }}>Profile Completion</span>
          <span style={{ fontSize: '0.76rem', color: '#8B4513', fontWeight: 700 }}>{profileCompletion}%</span>
        </div>
        <div
          style={{
            width: '100%',
            height: '4px',
            backgroundColor: '#E2E8F0',
            borderRadius: '2px',
            overflow: 'hidden',
          }}
        >
          <div
            style={{
              width: `${profileCompletion}%`,
              height: '100%',
              backgroundColor: '#8B4513',
              transition: 'width 0.4s ease-in-out',
            }}
          />
        </div>
      </div>

      {/* Buttons (Reset Section & Save Changes) matching Screenshot */}
      <div style={{ display: 'flex', justifyContent: 'flex-end', alignItems: 'center', gap: '12px' }}>
        <button
          type="button"
          onClick={handleResetSection}
          disabled={isSaving}
          style={{
            padding: '9px 18px',
            fontSize: '0.85rem',
            fontWeight: 500,
            color: '#334155',
            backgroundColor: '#FFFFFF',
            border: '1px solid #CBD5E1',
            borderRadius: '8px',
            cursor: isSaving ? 'not-allowed' : 'pointer',
            transition: 'background-color 0.15s ease',
          }}
          onMouseEnter={(e) => ((e.currentTarget as HTMLElement).style.backgroundColor = '#F8FAFC')}
          onMouseLeave={(e) => ((e.currentTarget as HTMLElement).style.backgroundColor = '#FFFFFF')}
        >
          Reset Section
        </button>

        <button
          type="button"
          onClick={handleSaveBankDetails}
          disabled={isSaving}
          style={{
            padding: '9px 24px',
            fontSize: '0.85rem',
            fontWeight: 600,
            color: '#FFFFFF',
            backgroundColor: isSaving ? '#A0522D' : '#8B4513',
            border: 'none',
            borderRadius: '8px',
            cursor: isSaving ? 'not-allowed' : 'pointer',
            boxShadow: '0 1px 2px rgba(0, 0, 0, 0.08)',
            transition: 'background-color 0.15s ease',
          }}
          onMouseEnter={(e) => {
            if (!isSaving) (e.currentTarget as HTMLElement).style.backgroundColor = '#74380E';
          }}
          onMouseLeave={(e) => {
            if (!isSaving) (e.currentTarget as HTMLElement).style.backgroundColor = '#8B4513';
          }}
        >
          {isSaving ? 'Saving...' : 'Save Changes'}
        </button>
      </div>
    </div>
  );
};
