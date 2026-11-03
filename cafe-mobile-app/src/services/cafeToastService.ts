import { Feather } from '@expo/vector-icons';
import { translateText } from '../i18n';

export type ToastType =
  | 'success'
  | 'error'
  | 'warning'
  | 'info'
  | 'loading'
  | 'saved'
  | 'edited'
  | 'deleted';

export interface ToastAction {
  label: string;
  onPress?: () => void;
  run?: () => void;
}

export interface CafeToastItem {
  id: string;
  type: ToastType;
  message: string;
  title?: string;
  description?: string;
  count?: number;
  duration?: number; // In ms, 0 = indefinite
  action?: ToastAction;
  icon?: keyof typeof Feather.glyphMap;
  customColor?: string;
}

export interface ToastActionOptions extends Partial<Omit<CafeToastItem, 'type' | 'message'>> {
  onUndo?: () => void;
}

type ToastListener = (toasts: CafeToastItem[]) => void;

class CafeToastService {
  private listeners: Set<ToastListener> = new Set();
  private activeToasts: CafeToastItem[] = [];
  private timers: Map<string, any> = new Map();
  private nextId = 0;

  public subscribe(listener: ToastListener): () => void {
    this.listeners.add(listener);
    listener([...this.activeToasts]);
    return () => {
      this.listeners.delete(listener);
    };
  }

  private notify() {
    const copy = [...this.activeToasts];
    this.listeners.forEach((listener) => listener(copy));
  }

  public show(input: string | (Partial<CafeToastItem> & { message: string })): string {
    const detail = typeof input === 'string' ? { message: input, type: 'info' as ToastType } : input;
    const type = detail.type || 'info';
    const message = translateText(detail.message.trim());
    const title = detail.title ? translateText(detail.title) : undefined;
    const description = detail.description ? translateText(detail.description) : undefined;

    // Check for duplicate recent toast to increment count badge instead of spamming
    const existingIndex = this.activeToasts.findIndex(
      (t) => t.message === message && t.type === type && !t.action
    );

    if (existingIndex !== -1) {
      const existing = this.activeToasts[existingIndex];
      const updated: CafeToastItem = {
        ...existing,
        count: (existing.count || 1) + 1,
      };

      this.activeToasts[existingIndex] = updated;
      this.resetTimer(updated.id, detail.duration ?? 3200);
      this.notify();
      return updated.id;
    }

    const id = detail.id || `toast-${Date.now()}-${++this.nextId}`;
    const duration =
      detail.duration !== undefined
        ? detail.duration
        : detail.action
        ? 5500
        : type === 'loading'
        ? 0
        : 3200;

    const newToast: CafeToastItem = {
      id,
      type,
      message,
      title: detail.title,
      description: detail.description,
      count: detail.count || 1,
      duration,
      action: detail.action,
      icon: detail.icon,
      customColor: detail.customColor,
    };

    // Keep at most 3 in the stack
    if (this.activeToasts.length >= 3) {
      const removed = this.activeToasts.shift();
      if (removed) this.clearTimer(removed.id);
    }

    this.activeToasts.push(newToast);
    this.notify();

    if (duration > 0) {
      this.resetTimer(id, duration);
    }

    return id;
  }

  public dismiss(id?: string) {
    if (!id) {
      // Dismiss all
      this.timers.forEach((timer) => clearTimeout(timer));
      this.timers.clear();
      this.activeToasts = [];
      this.notify();
      return;
    }

    this.clearTimer(id);
    this.activeToasts = this.activeToasts.filter((t) => t.id !== id);
    this.notify();
  }

  private resetTimer(id: string, duration: number) {
    this.clearTimer(id);
    const timer = setTimeout(() => {
      this.dismiss(id);
    }, duration);
    this.timers.set(id, timer);
  }

  private clearTimer(id: string) {
    if (this.timers.has(id)) {
      clearTimeout(this.timers.get(id));
      this.timers.delete(id);
    }
  }

  // Standard toast variants
  public success(message: string, options?: Partial<CafeToastItem>) {
    return this.show({ ...options, message, type: 'success' });
  }

  public error(message: string, options?: Partial<CafeToastItem>) {
    return this.show({ ...options, message, type: 'error' });
  }

  public warning(message: string, options?: Partial<CafeToastItem>) {
    return this.show({ ...options, message, type: 'warning' });
  }

  public info(message: string, options?: Partial<CafeToastItem>) {
    return this.show({ ...options, message, type: 'info' });
  }

  public loading(message: string, options?: Partial<CafeToastItem>) {
    return this.show({ ...options, message, type: 'loading', duration: 0 });
  }

  // =========================================================================
  // DEDICATED PRESETS FOR SAVE, DELETE, EDIT ACTIONS
  // =========================================================================

  /**
   * Save action feedback
   * e.g. toast.saved('Cappuccino') -> "Cappuccino saved successfully"
   */
  public saved(itemNameOrMessage: string, options?: Partial<CafeToastItem>) {
    const isFullMessage =
      itemNameOrMessage.toLowerCase().includes('saved') ||
      itemNameOrMessage.toLowerCase().includes('success') ||
      itemNameOrMessage.toLowerCase().includes('added');
    const message = isFullMessage ? itemNameOrMessage : `${itemNameOrMessage} saved successfully`;

    return this.show({
      icon: 'check',
      duration: 3000,
      ...options,
      message,
      type: 'saved',
    });
  }

  /**
   * Edit action feedback
   * e.g. toast.edited('Table 4') -> "Table 4 updated"
   */
  public edited(itemNameOrMessage: string, options?: Partial<CafeToastItem>) {
    const isFullMessage =
      itemNameOrMessage.toLowerCase().includes('updated') ||
      itemNameOrMessage.toLowerCase().includes('modified') ||
      itemNameOrMessage.toLowerCase().includes('saved') ||
      itemNameOrMessage.toLowerCase().includes('changed');
    const message = isFullMessage ? itemNameOrMessage : `${itemNameOrMessage} updated successfully`;

    return this.show({
      icon: 'edit-2',
      duration: 3200,
      ...options,
      message,
      type: 'edited',
    });
  }

  /**
   * Delete action feedback with optional one-tap Undo action
   * e.g. toast.deleted('Cold Brew', { onUndo: () => restoreDish() })
   */
  public deleted(itemNameOrMessage: string, options?: ToastActionOptions) {
    const isFullMessage =
      itemNameOrMessage.toLowerCase().includes('deleted') ||
      itemNameOrMessage.toLowerCase().includes('removed');
    const message = isFullMessage ? itemNameOrMessage : `${itemNameOrMessage} deleted`;

    let action = options?.action;
    if (!action && options?.onUndo) {
      action = {
        label: 'Undo',
        onPress: options.onUndo,
      };
    }

    return this.show({
      icon: 'trash-2',
      duration: action ? 5500 : 3200,
      ...options,
      message,
      action,
      type: 'deleted',
    });
  }
}

export const cafeToastService = new CafeToastService();

// Standalone function with bound helper properties (matching web `toast` API)
export const toast = Object.assign(
  (input: string | (Partial<CafeToastItem> & { message: string })) => cafeToastService.show(input),
  {
    success: (message: string, options?: Partial<CafeToastItem>) => cafeToastService.success(message, options),
    error: (message: string, options?: Partial<CafeToastItem>) => cafeToastService.error(message, options),
    warning: (message: string, options?: Partial<CafeToastItem>) => cafeToastService.warning(message, options),
    info: (message: string, options?: Partial<CafeToastItem>) => cafeToastService.info(message, options),
    loading: (message: string, options?: Partial<CafeToastItem>) => cafeToastService.loading(message, options),
    dismiss: (id?: string) => cafeToastService.dismiss(id),
    saved: (item: string, options?: Partial<CafeToastItem>) => cafeToastService.saved(item, options),
    edited: (item: string, options?: Partial<CafeToastItem>) => cafeToastService.edited(item, options),
    deleted: (item: string, options?: ToastActionOptions) => cafeToastService.deleted(item, options),
  }
);
