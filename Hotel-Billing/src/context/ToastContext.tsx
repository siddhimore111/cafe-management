import React, { createContext, useContext, useState, useCallback, useRef, useEffect } from 'react';
import {
  CafeToastContainer,
  CafeToastItem,
  ToastType,
  ToastAction,
  EVENT_CAFE_TOAST,
  EVENT_CAFE_DISMISS,
} from '../cafe/components/CafeToast';

interface ToastOptions {
  title?: string;
  description?: string;
  duration?: number;
  action?: ToastAction;
}

interface ToastContextType {
  showToast: (
    type: ToastType,
    message: string,
    options?: ToastOptions
  ) => void;
  dismissToast: (id: string) => void;
}

const ToastContext = createContext<ToastContextType | undefined>(undefined);

export const ToastProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const [toasts, setToasts] = useState<CafeToastItem[]>([]);
  const timeoutsRef = useRef<Map<string, ReturnType<typeof setTimeout>>>(new Map());

  const dismissToast = useCallback((id: string) => {
    const existingTimer = timeoutsRef.current.get(id);
    if (existingTimer) {
      clearTimeout(existingTimer);
      timeoutsRef.current.delete(id);
    }
    setToasts((prev) => prev.filter((t) => t.id !== id));
  }, []);

  const showToast = useCallback(
    (type: ToastType, message: string, options?: ToastOptions) => {
      const duration =
        options?.duration ??
        (options?.action ? 6000 : options?.description ? 4200 : 3200);
      const normalizedMessage = (message || '').trim();

      setToasts((prev) => {
        // Smart Deduplication: Check if identical toast is already active
        const existingIdx = prev.findIndex(
          (t) => t.type === type && t.message.toLowerCase() === normalizedMessage.toLowerCase()
        );

        if (existingIdx !== -1) {
          // Increment count & reset dismiss timer for existing toast
          const existing = prev[existingIdx];
          const timer = timeoutsRef.current.get(existing.id);
          if (timer) clearTimeout(timer);

          if (duration > 0) {
            timeoutsRef.current.set(
              existing.id,
              setTimeout(() => {
                dismissToast(existing.id);
              }, duration)
            );
          }

          const updated = [...prev];
          updated[existingIdx] = {
            ...existing,
            count: (existing.count || 1) + 1,
            title: options?.title || existing.title,
            description: options?.description || existing.description,
            action: options?.action || existing.action,
          };
          return updated;
        }

        // New unique toast
        const id = Math.random().toString(36).substring(2, 9);
        const newToast: CafeToastItem = {
          id,
          type,
          message: normalizedMessage,
          title: options?.title,
          description: options?.description,
          count: 1,
          duration,
          action: options?.action,
        };

        if (duration > 0) {
          timeoutsRef.current.set(
            id,
            setTimeout(() => {
              dismissToast(id);
            }, duration)
          );
        }

        // Keep maximum 4 toasts visible at a time
        const trimmed = prev.length >= 4 ? prev.slice(prev.length - 3) : prev;
        return [...trimmed, newToast];
      });
    },
    [dismissToast]
  );

  // Synchronize window custom events (e.g., toast.success(...)) with this provider
  useEffect(() => {
    const handleCustomToast = (event: Event) => {
      const customEvent = event as CustomEvent<CafeToastItem>;
      if (!customEvent.detail) return;
      const { type, message, title, description, duration, action } = customEvent.detail;
      showToast(type, message, { title, description, duration, action });
    };

    const handleCustomDismiss = (event: Event) => {
      const customEvent = event as CustomEvent<string>;
      if (customEvent.detail) {
        dismissToast(customEvent.detail);
      }
    };

    window.addEventListener(EVENT_CAFE_TOAST, handleCustomToast);
    window.addEventListener(EVENT_CAFE_DISMISS, handleCustomDismiss);

    return () => {
      window.removeEventListener(EVENT_CAFE_TOAST, handleCustomToast);
      window.removeEventListener(EVENT_CAFE_DISMISS, handleCustomDismiss);
    };
  }, [showToast, dismissToast]);

  return (
    <ToastContext.Provider value={{ showToast, dismissToast }}>
      {children}
      <CafeToastContainer toasts={toasts} onDismiss={dismissToast} position="top-right" />
    </ToastContext.Provider>
  );
};

export const useToast = () => {
  const context = useContext(ToastContext);
  if (!context) throw new Error('useToast must be used within a ToastProvider');
  return context;
};

// Also export as useCafeToast for explicit cafe imports
export const useCafeToast = useToast;

export default ToastProvider;
