import React, { useState, useEffect } from 'react';
import { CheckCircle2, AlertCircle, AlertTriangle, Info, X } from 'lucide-react';
import './CafeToast.css';

export type ToastType = 'success' | 'error' | 'warning' | 'info';

export interface CafeToastItem {
  id: string;
  type: ToastType;
  message: string;
  title?: string;
  count?: number;
  duration?: number;
}

interface CafeToastProps {
  toast: CafeToastItem;
  onDismiss: (id: string) => void;
}

const DEFAULT_TITLES: Record<ToastType, string> = {
  success: 'Success',
  error: 'Error',
  warning: 'Attention',
  info: 'Notice',
};

export const CafeToast: React.FC<CafeToastProps> = ({ toast, onDismiss }) => {
  const [isExiting, setIsExiting] = useState(false);

  const handleClose = () => {
    setIsExiting(true);
    setTimeout(() => {
      onDismiss(toast.id);
    }, 200);
  };

  const renderIcon = () => {
    switch (toast.type) {
      case 'success':
        return <CheckCircle2 size={16} strokeWidth={2.4} />;
      case 'error':
        return <AlertCircle size={16} strokeWidth={2.4} />;
      case 'warning':
        return <AlertTriangle size={16} strokeWidth={2.4} />;
      case 'info':
      default:
        return <Info size={16} strokeWidth={2.4} />;
    }
  };

  return (
    <div
      role="status"
      aria-live="polite"
      className={`cafe-toast-card cafe-toast-card--${toast.type} ${isExiting ? 'cafe-toast-card--exiting' : ''}`}
    >
      <div className="cafe-toast-icon-wrap">{renderIcon()}</div>

      <div className="cafe-toast-content">
        {toast.title && <div className="cafe-toast-title">{toast.title}</div>}
        <div className="cafe-toast-message">
          {toast.message}
          {toast.count && toast.count > 1 && (
            <span className="cafe-toast-count-badge">×{toast.count}</span>
          )}
        </div>
      </div>

      <button
        type="button"
        className="cafe-toast-close-btn"
        onClick={handleClose}
        aria-label="Dismiss notification"
      >
        <X size={14} />
      </button>

      <div className="cafe-toast-progress-bar">
        <div className="cafe-toast-progress-fill" />
      </div>
    </div>
  );
};

export interface CafeToastContainerProps {
  toasts: CafeToastItem[];
  onDismiss: (id: string) => void;
}

export const CafeToastContainer: React.FC<CafeToastContainerProps> = ({ toasts, onDismiss }) => {
  if (!toasts || toasts.length === 0) return null;

  return (
    <div className="cafe-toast-viewport" aria-label="Notifications">
      {toasts.map((toast) => (
        <CafeToast key={toast.id} toast={toast} onDismiss={onDismiss} />
      ))}
    </div>
  );
};

export default CafeToast;
