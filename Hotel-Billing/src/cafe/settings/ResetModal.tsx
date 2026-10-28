import React, { useState } from 'react';
import { Modal } from '../../common/Modal';
import { AlertTriangle } from 'lucide-react';

interface ResetModalProps {
  isOpen: boolean;
  onClose: () => void;
  onConfirmReset: () => Promise<void>;
}

export const ResetModal: React.FC<ResetModalProps> = ({
  isOpen,
  onClose,
  onConfirmReset,
}) => {
  const [isResetting, setIsResetting] = useState(false);

  const handleConfirm = async () => {
    setIsResetting(true);
    try {
      await onConfirmReset();
      onClose();
    } finally {
      setIsResetting(false);
    }
  };

  return (
    <Modal isOpen={isOpen} onClose={onClose} title="Factory Reset Cafe System Data?">
      <div style={{ display: 'flex', flexDirection: 'column', gap: '14px' }}>
        <div
          style={{
            display: 'flex',
            gap: '12px',
            padding: '12px',
            borderRadius: '8px',
            background: '#FEF2F2',
            border: '1px solid #FCA5A5',
          }}
        >
          <AlertTriangle size={24} color="#DC2626" style={{ flexShrink: 0 }} />
          <div style={{ fontSize: '0.84rem', color: '#991B1B', lineHeight: 1.45 }}>
            <strong>Warning:</strong> This will restore default cafe profile settings, starter menu catalog,
            and reset floor tables. Active orders will be cleared. This action cannot be undone.
          </div>
        </div>

        <p style={{ color: 'var(--apple-text-secondary, #787774)', fontSize: '0.84rem', margin: 0 }}>
          Are you sure you want to proceed with full cafe factory reset?
        </p>

        <div className="modal-footer" style={{ margin: '8px -24px -24px -24px', padding: '16px 24px' }}>
          <button type="button" onClick={onClose} className="btn btn-secondary">
            Cancel
          </button>
          <button
            type="button"
            disabled={isResetting}
            onClick={handleConfirm}
            className="btn"
            style={{ background: '#DC2626', color: '#FFFFFF', fontWeight: 800 }}
          >
            {isResetting ? 'Resetting...' : 'Confirm Factory Reset'}
          </button>
        </div>
      </div>
    </Modal>
  );
};
