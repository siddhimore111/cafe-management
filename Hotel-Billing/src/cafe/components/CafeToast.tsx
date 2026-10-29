import React, { useState, useEffect, useRef, useCallback, useMemo } from 'react';
import { CheckCircle2, AlertCircle, AlertTriangle, Info, X } from 'lucide-react';
import './CafeToast.css';

export const EVENT_CAFE_TOAST = 'cafe:toast';
export const EVENT_CAFE_DISMISS = 'cafe:toast-dismiss';

export type ToastType = 'success' | 'error' | 'warning' | 'info' | 'pending' | 'loading';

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
const PEEK = 12;
const SHRINK = 0.04;
const FADE = 0.16;
const GAP = 10;
const SWIPE_THRESHOLD = 50;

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
    duration: detail.duration ?? (detail.action ? 6000 : detail.description ? 4200 : 3200),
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
 * Glyph / Status Icon Badge
 */
const ToastGlyph: React.FC<{ type: ToastType }> = ({ type }) => {
  switch (type) {
    case 'loading':
    case 'pending':
      return (
        <span className="cafe-toast-glyph" aria-hidden="true">
          <div className="cafe-toast-spinner" />
        </span>
      );
    case 'success':
      return (
        <span className="cafe-toast-glyph" aria-hidden="true">
          <CheckCircle2 size={15} strokeWidth={2.6} />
        </span>
      );
    case 'error':
      return (
        <span className="cafe-toast-glyph" aria-hidden="true">
          <AlertCircle size={15} strokeWidth={2.4} />
        </span>
      );
    case 'warning':
      return (
        <span className="cafe-toast-glyph" aria-hidden="true">
          <AlertTriangle size={15} strokeWidth={2.4} />
        </span>
      );
    case 'info':
    default:
      return (
        <span className="cafe-toast-glyph" aria-hidden="true">
          <Info size={15} strokeWidth={2.4} />
        </span>
      );
  }
};

/**
 * Individual Toast Card (Pill Shaped React Product UI)
 */
export const CafeToast: React.FC<CafeToastProps> = ({ toast: item, onDismiss, behind = false }) => {
  const [isExiting, setIsExiting] = useState(false);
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

  const handleAction = useCallback(() => {
    if (item.action?.run) {
      item.action.run();
    } else if (item.action?.onClick) {
      item.action.onClick();
    }
    handleDismiss();
  }, [item.action, handleDismiss]);

  // Pointer drag gestures for mobile / mouse swipe dismissal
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

  const detailText = item.description || (item.title && item.title !== item.message ? item.message : undefined);
  const mainTitle = item.title || item.message;

  const dragStyle: React.CSSProperties = dragOffset
    ? {
        transform: `translateX(${dragOffset}px)`,
        opacity: Math.max(0.2, 1 - Math.abs(dragOffset) / 200),
        transition: 'none',
      }
    : {};

  return (
    <div
      ref={cardRef}
      role="status"
      aria-live="polite"
      onPointerDown={handlePointerDown}
      onPointerMove={handlePointerMove}
      onPointerUp={handlePointerUp}
      onPointerCancel={handlePointerUp}
      style={dragStyle}
      className={`cafe-toast-card cafe-toast-card--${item.type} ${
        detailText ? 'cafe-toast-card--has-detail' : ''
      } ${isExiting ? 'cafe-toast-card--exiting' : ''}`}
    >
      <ToastGlyph type={item.type} />

      <div className="cafe-toast-body">
        {item.title ? (
          <>
            <div className="cafe-toast-title">
              {item.title}
              {item.count && item.count > 1 && (
                <span className="cafe-toast-count-pill">×{item.count}</span>
              )}
            </div>
            <div className="cafe-toast-detail">{item.message}</div>
          </>
        ) : (
          <div className="cafe-toast-message">
            {item.message}
            {item.count && item.count > 1 && (
              <span className="cafe-toast-count-pill">×{item.count}</span>
            )}
          </div>
        )}
        {item.description && <div className="cafe-toast-detail">{item.description}</div>}
      </div>

      {item.action && (
        <button
          type="button"
          className="cafe-toast-action-btn"
          onClick={handleAction}
        >
          {item.action.label}
        </button>
      )}

      <button
        type="button"
        className="cafe-toast-close-btn"
        onClick={handleDismiss}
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
  position = 'top-right',
}) => {
  const [isHovered, setIsHovered] = useState(false);
  const [isFocused, setIsFocused] = useState(false);
  const cardRefs = useRef<Map<string, HTMLDivElement>>(new Map());
  const [cardHeights, setCardHeights] = useState<Record<string, number>>({});

  const isOpen = isHovered || isFocused;
  const isPiled = toasts.length > 1 && !isOpen;
  const isTop = position.startsWith('top');
  const dir = isTop ? 1 : -1;

  // Track heights of toasts for accurate fanning offsets
  useEffect(() => {
    const nextHeights: Record<string, number> = {};
    for (const toast of toasts) {
      const el = cardRefs.current.get(toast.id);
      if (el) {
        nextHeights[toast.id] = el.offsetHeight || 44;
      }
    }
    setCardHeights(nextHeights);
  }, [toasts]);

  // Reverse list so newest toast is on top
  const orderedToasts = useMemo(() => {
    return [...toasts].reverse();
  }, [toasts]);

  if (!toasts || toasts.length === 0) return null;

  return (
    <div
      className={`cafe-toast-viewport cafe-toast-viewport--${position}`}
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
          translateY = depth * PEEK * dir;
          scale = 1 - depth * SHRINK;
          opacity = index < DEPTH ? 1 - depth * FADE : 0;
        } else {
          // Fan mode (expanded list)
          let accumulatedY = 0;
          for (let i = 0; i < index; i++) {
            const id = orderedToasts[i]?.id;
            const h = (id && cardHeights[id]) || 46;
            accumulatedY += h + GAP;
          }
          translateY = accumulatedY * dir;
          scale = 1;
          opacity = 1;
        }

        const isBehind = isPiled && index > 0;

        return (
          <div
            key={toast.id}
            ref={(el) => {
              if (el) cardRefs.current.set(toast.id, el);
              else cardRefs.current.delete(toast.id);
            }}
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
