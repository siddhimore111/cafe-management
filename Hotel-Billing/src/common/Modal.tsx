import React, { useEffect } from 'react';
import { createPortal } from 'react-dom';
import { X } from 'lucide-react';
import { useCafeLanguage } from '../cafe/useCafeLanguage';

interface ModalProps {
  isOpen: boolean;
  onClose: () => void;
  title: string;
  children: React.ReactNode;
  footer?: React.ReactNode;
  maxWidth?: string;
  className?: string;
  overlayClassName?: string;
}

export const Modal: React.FC<ModalProps> = ({
  isOpen,
  onClose,
  title,
  children,
  footer,
  maxWidth = '580px',
  className = '',
  overlayClassName = '',
}) => {
  const { tr } = useCafeLanguage();
  useEffect(() => {
    if (!isOpen) return;

    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        onClose();
      }
    };

    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [isOpen, onClose]);

  if (!isOpen) return null;

  const modalElement = (
    <div
      className={`modal-overlay ${overlayClassName}`.trim()}
      onClick={onClose}
      role="dialog"
      aria-modal="true"
    >
      <div
        className={`modal-content animate-fade-in ${className}`.trim()}
        style={{ maxWidth }}
        onClick={(e) => e.stopPropagation()}
      >
        <div className="modal-header" style={{ borderBottom: '1px solid var(--border-default, #EEDFCF)' }}>
          <h3 style={{ fontSize: '1.15rem', color: 'var(--text-primary, #332218)', fontWeight: 600, margin: 0 }}>{tr(title)}</h3>
          <button
            type="button"
            onClick={onClose}
            style={{
              background: '#FFFFFF',
              border: '1px solid var(--border-default, #EEDFCF)',
              width: '32px',
              height: '32px',
              borderRadius: '6px',
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center',
              cursor: 'pointer',
              color: '#475569',
              transition: 'all 0.15s ease',
              flexShrink: 0,
            }}
            onMouseEnter={(e) => {
              e.currentTarget.style.backgroundColor = 'var(--bg-secondary, #F7F7F5)';
              e.currentTarget.style.color = 'var(--text-primary, #37352F)';
            }}
            onMouseLeave={(e) => {
              e.currentTarget.style.backgroundColor = '#FFFFFF';
              e.currentTarget.style.color = 'var(--text-secondary, #787774)';
            }}
            title={tr('Close')}
          >
            <X size={16} />
          </button>
        </div>
        <div className="modal-body">{children}</div>
        {footer && <div className="modal-footer" style={{ borderTop: '1px solid var(--border-default, #EEDFCF)', backgroundColor: 'var(--surface-secondary, #FDF9F3)' }}>{footer}</div>}
      </div>
    </div>
  );

  return createPortal(modalElement, document.body);
};

