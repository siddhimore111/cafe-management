import React, { useState } from 'react';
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

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');

    if (newPass.length < 4) {
      setError('Password/PIN must be at least 4 characters');
      return;
    }

    if (newPass !== confirmPass) {
      setError('New password and confirm password do not match');
      return;
    }

    setIsSubmitting(true);
    try {
      await onSubmit(currentPass, newPass);
      setCurrentPass('');
      setNewPass('');
      setConfirmPass('');
      onClose();
    } catch (err: any) {
      setError(err?.message || 'Failed to update password');
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <Modal isOpen={isOpen} onClose={onClose} title="Change Terminal Password / PIN">
      <form onSubmit={handleSubmit} style={{ display: 'flex', flexDirection: 'column', gap: '14px' }}>
        {error && (
          <div
            style={{
              padding: '8px 12px',
              borderRadius: '6px',
              background: '#FEE2E2',
              color: '#DC2626',
              fontSize: '0.8rem',
            }}
          >
            {error}
          </div>
        )}

        <div className="form-group" style={{ marginBottom: 0 }}>
          <label className="form-label">Current Password / PIN</label>
          <input
            type="password"
            required
            className="input"
            value={currentPass}
            onChange={(e) => setCurrentPass(e.target.value)}
            placeholder="Enter current password"
          />
        </div>

        <div className="form-group" style={{ marginBottom: 0 }}>
          <label className="form-label">New Password / PIN</label>
          <input
            type="password"
            required
            className="input"
            value={newPass}
            onChange={(e) => setNewPass(e.target.value)}
            placeholder="Min 4 characters"
          />
        </div>

        <div className="form-group" style={{ marginBottom: 0 }}>
          <label className="form-label">Confirm New Password / PIN</label>
          <input
            type="password"
            required
            className="input"
            value={confirmPass}
            onChange={(e) => setConfirmPass(e.target.value)}
            placeholder="Re-enter new password"
          />
        </div>

        <div className="modal-footer" style={{ margin: '8px -24px -24px -24px', padding: '16px 24px' }}>
          <button type="button" onClick={onClose} className="btn btn-secondary">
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
