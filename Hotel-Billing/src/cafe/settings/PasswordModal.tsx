import React, { useState } from 'react';
import { AlertCircle } from 'lucide-react';
import { Modal } from '../../common/Modal';

interface PasswordModalProps {
  isOpen: boolean;
  onClose: () => void;
  onSubmit: (currentPass: string, newPass: string) => Promise<void>;
}

export const PasswordModal: React.FC<PasswordModalProps> = ({
  isOpen,
  onClose,
  onSubmit,
}) => {
  const [currentPass, setCurrentPass] = useState('');
  const [newPass, setNewPass] = useState('');
  const [confirmPass, setConfirmPass] = useState('');
  const [error, setError] = useState('');
  const [isSubmitting, setIsSubmitting] = useState(false);

  const [fieldErrors, setFieldErrors] = useState<Record<string, string>>({});
  const [touched, setTouched] = useState<Record<string, boolean>>({});

  const validateField = (field: string, val: string, otherVal?: string) => {
    let err = '';
    if (field === 'currentPass') {
      if (!val) err = 'Current password is required.';
    } else if (field === 'newPass') {
      if (!val) {
        err = 'New password / PIN is required.';
      } else if (val.length < 4) {
        err = 'Password/PIN must be at least 4 characters.';
      } else if (confirmPass && val !== confirmPass) {
        setFieldErrors((prev) => ({ ...prev, confirmPass: 'Passwords do not match.' }));
      } else if (confirmPass && val === confirmPass) {
        setFieldErrors((prev) => {
          const c = { ...prev };
          delete c.confirmPass;
          return c;
        });
      }
    } else if (field === 'confirmPass') {
      const target = otherVal !== undefined ? otherVal : newPass;
      if (!val) {
        err = 'Please confirm your new password.';
      } else if (val !== target) {
        err = 'Passwords do not match.';
      }
    }

    setFieldErrors((prev) => {
      const c = { ...prev };
      if (err) c[field] = err;
      else delete c[field];
      return c;
    });
    return err;
  };

  const handleClose = () => {
    setCurrentPass('');
    setNewPass('');
    setConfirmPass('');
    setError('');
    setFieldErrors({});
    setTouched({});
    onClose();
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');
    setTouched({ currentPass: true, newPass: true, confirmPass: true });

    const eCurrent = validateField('currentPass', currentPass);
    const eNew = validateField('newPass', newPass);
    const eConfirm = validateField('confirmPass', confirmPass, newPass);

    if (eCurrent || eNew || eConfirm) {
      return;
    }

    setIsSubmitting(true);
    try {
      await onSubmit(currentPass, newPass);
      handleClose();
    } catch (err: any) {
      setError(err?.message || 'Failed to update password');
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <Modal isOpen={isOpen} onClose={handleClose} title="Change Terminal Password / PIN">
      <form onSubmit={handleSubmit} noValidate style={{ display: 'flex', flexDirection: 'column', gap: '14px' }}>
        {error && (
          <div
            style={{
              padding: '8px 12px',
              borderRadius: '6px',
              background: '#FEE2E2',
              color: '#DC2626',
              fontSize: '0.8rem',
              display: 'flex',
              alignItems: 'center',
              gap: '6px',
            }}
          >
            <AlertCircle size={14} />
            <span>{error}</span>
          </div>
        )}

        <div className="form-group" style={{ marginBottom: 0 }}>
          <label className="form-label">
            Current Password / PIN <span style={{ color: '#DC2626' }}>*</span>
          </label>
          <input
            type="password"
            required
            className="input"
            value={currentPass}
            onChange={(e) => {
              const val = e.target.value;
              setCurrentPass(val);
              if (touched.currentPass) validateField('currentPass', val);
            }}
            onBlur={() => {
              setTouched((prev) => ({ ...prev, currentPass: true }));
              validateField('currentPass', currentPass);
            }}
            aria-invalid={!!(touched.currentPass && fieldErrors.currentPass)}
            style={{
              borderColor: touched.currentPass && fieldErrors.currentPass ? '#DC2626' : undefined,
              boxShadow: touched.currentPass && fieldErrors.currentPass ? '0 0 0 1px #DC2626' : undefined,
            }}
            placeholder="Enter current password"
          />
          {touched.currentPass && fieldErrors.currentPass && (
            <span style={{ color: '#DC2626', fontSize: '0.74rem', marginTop: '4px', display: 'flex', alignItems: 'center', gap: '4px' }}>
              <AlertCircle size={12} /> {fieldErrors.currentPass}
            </span>
          )}
        </div>

        <div className="form-group" style={{ marginBottom: 0 }}>
          <label className="form-label">
            New Password / PIN <span style={{ color: '#DC2626' }}>*</span>
          </label>
          <input
            type="password"
            required
            className="input"
            value={newPass}
            onChange={(e) => {
              const val = e.target.value;
              setNewPass(val);
              if (touched.newPass) validateField('newPass', val);
            }}
            onBlur={() => {
              setTouched((prev) => ({ ...prev, newPass: true }));
              validateField('newPass', newPass);
            }}
            aria-invalid={!!(touched.newPass && fieldErrors.newPass)}
            style={{
              borderColor: touched.newPass && fieldErrors.newPass ? '#DC2626' : undefined,
              boxShadow: touched.newPass && fieldErrors.newPass ? '0 0 0 1px #DC2626' : undefined,
            }}
            placeholder="Min 4 characters"
          />
          {touched.newPass && fieldErrors.newPass && (
            <span style={{ color: '#DC2626', fontSize: '0.74rem', marginTop: '4px', display: 'flex', alignItems: 'center', gap: '4px' }}>
              <AlertCircle size={12} /> {fieldErrors.newPass}
            </span>
          )}
        </div>

        <div className="form-group" style={{ marginBottom: 0 }}>
          <label className="form-label">
            Confirm New Password / PIN <span style={{ color: '#DC2626' }}>*</span>
          </label>
          <input
            type="password"
            required
            className="input"
            value={confirmPass}
            onChange={(e) => {
              const val = e.target.value;
              setConfirmPass(val);
              if (touched.confirmPass) validateField('confirmPass', val);
            }}
            onBlur={() => {
              setTouched((prev) => ({ ...prev, confirmPass: true }));
              validateField('confirmPass', confirmPass);
            }}
            aria-invalid={!!(touched.confirmPass && fieldErrors.confirmPass)}
            style={{
              borderColor: touched.confirmPass && fieldErrors.confirmPass ? '#DC2626' : undefined,
              boxShadow: touched.confirmPass && fieldErrors.confirmPass ? '0 0 0 1px #DC2626' : undefined,
            }}
            placeholder="Re-enter new password"
          />
          {touched.confirmPass && fieldErrors.confirmPass && (
            <span style={{ color: '#DC2626', fontSize: '0.74rem', marginTop: '4px', display: 'flex', alignItems: 'center', gap: '4px' }}>
              <AlertCircle size={12} /> {fieldErrors.confirmPass}
            </span>
          )}
        </div>

        <div className="modal-footer" style={{ margin: '8px -24px -24px -24px', padding: '16px 24px' }}>
          <button type="button" onClick={handleClose} className="btn btn-secondary">
            Cancel
          </button>
          <button type="submit" disabled={isSubmitting} className="btn btn-cafe">
            {isSubmitting ? 'Updating...' : 'Update Password'}
          </button>
        </div>
      </form>
    </Modal>
  );
};
