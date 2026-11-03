import { Alert } from 'react-native';
import { toast } from './cafeToastService';

export type AlertType = 'success' | 'error' | 'warning' | 'info';

export interface CafeAlertButton {
  text?: string;
  onPress?: () => void;
  style?: 'default' | 'cancel' | 'destructive';
}

export interface CafeAlertPayload {
  id: string;
  title: string;
  message?: string;
  type?: AlertType;
  buttons?: CafeAlertButton[];
  cancelable?: boolean;
}

type AlertListener = (payload: CafeAlertPayload | null) => void;

class CafeAlertService {
  private listener: AlertListener | null = null;
  private originalAlert = Alert.alert;
  private isPatched = false;

  public registerListener(listener: AlertListener) {
    this.listener = listener;
    this.patchReactNativeAlert();
  }

  public unregisterListener() {
    this.listener = null;
  }

  public show(
    title: string,
    message?: string,
    buttons?: CafeAlertButton[],
    options?: { cancelable?: boolean; type?: AlertType }
  ) {
    // Detect type intelligently if not explicitly given
    const detectedType = options?.type || this.detectType(title, message, buttons);

    // Route simple single-action success or save notifications to non-blocking toast
    const isSingleAction = !buttons || buttons.length <= 1;
    if (detectedType === 'success' && isSingleAction) {
      const text = message ? `${message}` : title;
      toast.saved(text);
      if (buttons && buttons[0]?.onPress) {
        buttons[0].onPress();
      }
      return;
    }

    if (
      isSingleAction &&
      (title.toLowerCase().includes('deleted') || (message && message.toLowerCase().includes('deleted')))
    ) {
      const text = message || title;
      toast.deleted(text);
      if (buttons && buttons[0]?.onPress) {
        buttons[0].onPress();
      }
      return;
    }

    const payload: CafeAlertPayload = {
      id: `alert_${Date.now()}_${Math.random().toString(36).substring(2, 6)}`,
      title: title || 'Notice',
      message: message || '',
      type: detectedType,
      buttons: buttons && buttons.length > 0 ? buttons : [{ text: 'OK', style: 'default' }],
      cancelable: options?.cancelable ?? true,
    };

    if (this.listener) {
      this.listener(payload);
    } else {
      // Fallback to native if modal not mounted
      this.originalAlert(title, message, buttons as any, options as any);
    }
  }

  public hide() {
    if (this.listener) {
      this.listener(null);
    }
  }

  private detectType(title = '', message = '', buttons?: CafeAlertButton[]): AlertType {
    const combined = `${title} ${message}`.toLowerCase();

    // Check for destructive button
    if (buttons?.some((b) => b.style === 'destructive' || b.text?.toLowerCase().includes('delete'))) {
      return 'warning';
    }

    // Success patterns
    if (
      combined.includes('saved') ||
      combined.includes('success') ||
      combined.includes('created') ||
      combined.includes('printed') ||
      combined.includes('connected') ||
      combined.includes('updated') ||
      combined.includes('settled') ||
      combined.includes('dispatched') ||
      combined.includes('complete')
    ) {
      return 'success';
    }

    // Error patterns
    if (
      combined.includes('error') ||
      combined.includes('failed') ||
      combined.includes('unable') ||
      combined.includes('invalid') ||
      combined.includes('denied') ||
      combined.includes('required') ||
      combined.includes('cannot') ||
      combined.includes('offline')
    ) {
      return 'error';
    }

    // Warning patterns
    if (
      combined.includes('warning') ||
      combined.includes('caution') ||
      combined.includes('disconnect') ||
      combined.includes('cancel') ||
      combined.includes('are you sure') ||
      combined.includes('pending')
    ) {
      return 'warning';
    }

    return 'info';
  }

  public patchReactNativeAlert() {
    if (this.isPatched) return;
    this.isPatched = true;

    // Globally intercept Alert.alert so all 108+ existing alert calls in all screens get the new themed UI
    Alert.alert = (
      title: string,
      message?: string,
      buttons?: CafeAlertButton[],
      options?: { cancelable?: boolean; onDismiss?: () => void }
    ) => {
      this.show(title, message, buttons, options);
    };
  }

  public restoreNativeAlert() {
    if (!this.isPatched) return;
    Alert.alert = this.originalAlert;
    this.isPatched = false;
  }
}

export const cafeAlertService = new CafeAlertService();
export const showCafeAlert = (
  title: string,
  message?: string,
  buttons?: CafeAlertButton[],
  options?: { cancelable?: boolean; type?: AlertType }
) => cafeAlertService.show(title, message, buttons, options);
