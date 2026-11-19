import React, { useState, useEffect, useRef, useCallback, useMemo } from 'react';
import { Check, AlertCircle, AlertTriangle, Info, X } from 'lucide-react';
import { useCafeLanguage } from '../useCafeLanguage';
import './CafeToast.css';

export const EVENT_CAFE_TOAST = 'cafe:toast';
export const EVENT_CAFE_DISMISS = 'cafe:toast-dismiss';

export type ToastType = 'success' | 'error' | 'warning' | 'info' | 'pending' | 'loading' | 'default';

export type ToastPosition = 
  | 'top-center'
  | 'top-right'
  | 'top-left'
  | 'top-start'
  | 'top-end'
  | 'bottom-center'
  | 'bottom-right'
  | 'bottom-left'
  | 'bottom-start'
  | 'bottom-end';

export interface ToastAction {
  label: string;
  run?: () => void;
  onClick?: () => void;
}

export interface CafeToastItem {
  id: string;
  type: ToastType;
  message: string;
  title?: string;
  description?: string;
  count?: number;
  duration?: number;
  action?: ToastAction;
}

export interface CafeToastProps {
  toast: CafeToastItem;
  onDismiss: (id: string) => void;
  behind?: boolean;
}

// Stacking constants
const DEPTH = 3;
const PEEK = 9;
const SHRINK = 0.04;
const FADE = 0.16;
const GAP = 10;
const SWIPE_THRESHOLD = 40;

/**
 * Global toast emitter function matching the reference architecture.
 * Dispatch events across the browser window without requiring context hooks.
 */
let nextToastId = 0;

export function toast(input: string | (Partial<CafeToastItem> & { message: string })) {
  const detail = typeof input === 'string' ? { message: input, type: 'info' as ToastType } : input;
  const id = detail.id || `toast-${Date.now()}-${++nextToastId}`;
  const fullToast: CafeToastItem = {
    id,
    type: detail.type || 'info',
    message: detail.message,
    title: detail.title,
    description: detail.description,
    count: detail.count || 1,
    duration: detail.duration ?? (detail.action ? 6000 : 3000),
    action: detail.action,
  };

  if (typeof window !== 'undefined') {
    window.dispatchEvent(new CustomEvent(EVENT_CAFE_TOAST, { detail: fullToast }));
  }
  return id;
}

toast.success = (message: string, options?: Partial<CafeToastItem>) => 
  toast({ ...options, message, type: 'success' });

toast.error = (message: string, options?: Partial<CafeToastItem>) => 
  toast({ ...options, message, type: 'error' });

toast.warning = (message: string, options?: Partial<CafeToastItem>) => 
  toast({ ...options, message, type: 'warning' });

toast.info = (message: string, options?: Partial<CafeToastItem>) => 
  toast({ ...options, message, type: 'info' });

toast.loading = (message: string, options?: Partial<CafeToastItem>) => 
  toast({ ...options, message, type: 'loading', duration: 0 }); // 0 = indefinite until dismissed

toast.dismiss = (id: string) => {
  if (typeof window !== 'undefined') {
    window.dispatchEvent(new CustomEvent(EVENT_CAFE_DISMISS, { detail: id }));
  }
};

/**
 * Glyph / Status Icon Badge (1:1 with user reference images)
 */
const ToastGlyph: React.FC<{ type: ToastType }> = ({ type }) => {
  switch (type) {
    case 'loading':
    case 'pending':
      return <div className="cafe-toast-icon--spinner" aria-hidden="true" />;
    case 'success':
      // Blue solid circle with white checkmark (Image 3)
      return (
        <span className="cafe-toast-icon--success" aria-hidden="true">
          <Check size={12} strokeWidth={3.2} />
        </span>
      );
    case 'error':
      // Red outline circle with exclamation (Image 2)
      return (
        <span className="cafe-toast-icon--error" aria-hidden="true">
          <AlertCircle size={17} strokeWidth={2} />
        </span>
      );
    case 'warning':
      // Amber outline circle
      return (
        <span className="cafe-toast-icon--warning" aria-hidden="true">
          <AlertTriangle size={16} strokeWidth={2} />
        </span>
      );
    case 'info':
      // Blue outline circle with 'i' (Image 1)
      return (
        <span className="cafe-toast-icon--info" aria-hidden="true">
          <Info size={17} strokeWidth={2} />
        </span>
      );
    default:
      return null;
  }
};

/**
 * Individual Toast Pill Card (Exact Match with Reference Images)
 */
export const CafeToast: React.FC<CafeToastProps> = ({ toast: item, onDismiss, behind = false }) => {
  const [isExiting, setIsExiting] = useState(false);
  const { tr } = useCafeLanguage();
  const cardRef = useRef<HTMLDivElement>(null);
  const dragStartRef = useRef<{ x: number; y: number } | null>(null);
  const [dragOffset, setDragOffset] = useState(0);

  const handleDismiss = useCallback(() => {
    if (isExiting) return;
    setIsExiting(true);
    setTimeout(() => {
      onDismiss(item.id);
    }, 200);
  }, [isExiting, item.id, onDismiss]);

  const handleAction = useCallback(
    (e: React.MouseEvent) => {
      e.stopPropagation();
      if (item.action?.run) {
        item.action.run();
      } else if (item.action?.onClick) {
        item.action.onClick();
      }
      handleDismiss();
    },
    [item.action, handleDismiss]
  );

  // Pointer drag gestures for swipe dismissal
  const handlePointerDown = (e: React.PointerEvent) => {
    if (behind) return;
    dragStartRef.current = { x: e.clientX, y: e.clientY };
  };

  const handlePointerMove = (e: React.PointerEvent) => {
    if (!dragStartRef.current || behind) return;
    const deltaX = e.clientX - dragStartRef.current.x;
    setDragOffset(deltaX);
  };

  const handlePointerUp = () => {
    if (!dragStartRef.current || behind) return;
    if (Math.abs(dragOffset) > SWIPE_THRESHOLD) {
      handleDismiss();
    }
    dragStartRef.current = null;
    setDragOffset(0);
  };

  const dragStyle: React.CSSProperties = dragOffset
    ? {
        transform: `translateX(${dragOffset}px)`,
        opacity: Math.max(0.2, 1 - Math.abs(dragOffset) / 180),
        transition: 'none',
      }
    : {};

  return (
    <div
      ref={cardRef}
      role="status"
      aria-live="polite"
      onClick={handleDismiss}
      onPointerDown={handlePointerDown}
      onPointerMove={handlePointerMove}
      onPointerUp={handlePointerUp}
      onPointerCancel={handlePointerUp}
      style={dragStyle}
      className={`cafe-toast-card ${isExiting ? 'cafe-toast-card--exiting' : ''}`}
    >
      <div className="cafe-toast-glyph-wrap">
        <ToastGlyph type={item.type} />
      </div>

      <span className="cafe-toast-message">{tr(item.message)}</span>

      {item.count && item.count > 1 && (
        <span className="cafe-toast-count-pill">×{item.count}</span>
      )}

      {item.action && (
        <button
          type="button"
          className="cafe-toast-action-btn"
          onClick={handleAction}
        >
          {tr(item.action.label)}
        </button>
      )}

      <button
        type="button"
        className="cafe-toast-close-btn"
        onClick={(e) => {
          e.stopPropagation();
          handleDismiss();
        }}
        aria-label="Dismiss notification"
      >
        <X size={13} strokeWidth={2.4} />
      </button>
    </div>
  );
};

export interface CafeToastContainerProps {
  toasts: CafeToastItem[];
  onDismiss: (id: string) => void;
  position?: ToastPosition;
}

/**
 * Toast Stack Deck with Dynamic Pile/Fan Slot transitions
 * - Closed: Smooth stack pile with scale and peek down.
 * - Hover / Focus: Smooth vertical fan-out to view and interact with all toasts.
 */
export const CafeToastContainer: React.FC<CafeToastContainerProps> = ({
  toasts,
  onDismiss,
}) => {
  const [isHovered, setIsHovered] = useState(false);
  const [isFocused, setIsFocused] = useState(false);

  const isOpen = isHovered || isFocused;
  const isPiled = toasts.length > 1 && !isOpen;

  // Reverse list so newest toast is on top
  const orderedToasts = useMemo(() => {
    return [...toasts].reverse();
  }, [toasts]);

  if (!toasts || toasts.length === 0) return null;

  return (
    <div
      className="cafe-toast-viewport cafe-toast-viewport--top-right"
      aria-label="Notifications"
      onPointerEnter={() => setIsHovered(true)}
      onPointerLeave={() => setIsHovered(false)}
      onFocus={() => setIsFocused(true)}
      onBlur={(e) => {
        if (!e.currentTarget.contains(e.relatedTarget)) {
          setIsFocused(false);
        }
      }}
    >
      {orderedToasts.map((toast, index) => {
        let translateY = 0;
        let scale = 1;
        let opacity = 1;
        const zIndex = 2147483640 + (orderedToasts.length - index);

        if (isPiled) {
          // Pile mode (stacked compact preview)
          const depth = Math.min(index, DEPTH - 1);
          translateY = depth * PEEK;
          scale = 1 - depth * SHRINK;
          opacity = index < DEPTH ? 1 - depth * FADE : 0;
        } else {
          // Fan mode (expanded list)
          translateY = index * 46;
          scale = 1;
          opacity = 1;
        }

        const isBehind = isPiled && index > 0;

        return (
          <div
            key={toast.id}
            className="cafe-toast-slot"
            style={{
              '--toast-y': `${translateY}px`,
              '--toast-scale': scale,
              opacity,
              zIndex,
              pointerEvents: isBehind ? 'none' : 'auto',
            } as React.CSSProperties}
          >
            <CafeToast toast={toast} onDismiss={onDismiss} behind={isBehind} />
          </div>
        );
      })}
    </div>
  );
};

export default CafeToast;
