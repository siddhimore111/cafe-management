/**
 * Centralized Real-Time Data Synchronization Service
 * Powered by Server-Sent Events (SSE) and Browser BroadcastChannel
 * Provides zero-latency, multi-branch bidirectional real-time synchronization.
 */

import { useEffect, useState, useRef } from 'react';

export interface RealTimeEvent {
  eventType:
    | 'BILL_CREATED'
    | 'BILL_UPDATED'
    | 'ORDER_CREATED'
    | 'ORDER_UPDATED'
    | 'MENU_UPDATED'
    | 'EXPENSE_CREATED'
    | 'EXPENSE_DELETED'
    | 'PAYMENT_RECORDED'
    | 'BRANCH_UPDATED'
    | 'BRANCH_STATUS_CHANGED'
    | 'INIT'
    | 'PING'
    | string;
  businessId: number;
  branchId?: number | null;
  branchName?: string;
  entityId?: string;
  action: 'CREATE' | 'UPDATE' | 'DELETE' | 'STATUS_CHANGE' | 'CONNECT' | string;
  timestamp: number;
  message?: string;
  payload?: any;
}

type EventCallback = (event: RealTimeEvent) => void;
type ConnectionStatusCallback = (isConnected: boolean) => void;

class RealTimeSyncManager {
  private eventSource: EventSource | null = null;
  private listeners: Map<string, Set<EventCallback>> = new Map();
  private wildcardListeners: Set<EventCallback> = new Set();
  private statusListeners: Set<ConnectionStatusCallback> = new Set();
  private broadcastChannel: BroadcastChannel | null = null;
  private isConnected = false;
  private reconnectTimer: any = null;
  private reconnectDelay = 2000;
  private maxReconnectDelay = 15000;
  private lastEvent: RealTimeEvent | null = null;

  constructor() {
    this.initBroadcastChannel();
    if (typeof window !== 'undefined') {
      window.addEventListener('storage', (e) => {
        if (e.key === 'ajalkar_token' || e.key === 'ajalkar_selected_branch_id') {
          this.reconnect();
        }
      });
      window.addEventListener('cafe_branch_changed', () => {
        this.reconnect();
      });
    }
  }

  private initBroadcastChannel() {
    if (typeof window === 'undefined' || !('BroadcastChannel' in window)) return;
    try {
      this.broadcastChannel = new BroadcastChannel('ajalkar_realtime_sync');
      this.broadcastChannel.onmessage = (event) => {
        if (event.data && typeof event.data === 'object' && event.data.eventType) {
          this.dispatchLocal(event.data as RealTimeEvent, false);
        }
      };
    } catch (e) {
      console.warn('[RealTime] BroadcastChannel initialization failed:', e);
    }
  }

  public connect(token?: string, businessId?: number, branchId?: number | null) {
    if (typeof window === 'undefined') return;

    if (this.eventSource) {
      this.eventSource.close();
      this.eventSource = null;
    }

    const savedToken = token || localStorage.getItem('ajalkar_token') || '';
    const bizId = businessId || 1;
    const isOwnerRoute = typeof window !== 'undefined' && window.location.pathname.startsWith('/owner');
    const brId = branchId !== undefined ? branchId : (isOwnerRoute ? null : localStorage.getItem('ajalkar_selected_branch_id'));

    // Build URL for SSE stream
    const baseUrl = import.meta.env.VITE_API_BASE_URL || '/api';
    const cleanBase = baseUrl.endsWith('/') ? baseUrl.slice(0, -1) : baseUrl;
    let url = `${cleanBase}/realtime/events?businessId=${bizId}`;
    if (brId != null && brId !== 'ALL' && brId !== 'all') {
      url += `&branchId=${brId}`;
    }
    if (savedToken) {
      url += `&token=${encodeURIComponent(savedToken)}`;
    }

    try {
      this.eventSource = new EventSource(url);

      this.eventSource.onopen = () => {
        this.isConnected = true;
        this.reconnectDelay = 2000;
        this.notifyStatus(true);
        console.log('[RealTime] Connected to Centralized Real-Time Stream via SSE');
      };

      this.eventSource.onerror = (err) => {
        this.isConnected = false;
        this.notifyStatus(false);
        if (this.eventSource) {
          this.eventSource.close();
          this.eventSource = null;
        }
        // Schedule reconnect with exponential backoff
        clearTimeout(this.reconnectTimer);
        this.reconnectTimer = setTimeout(() => {
          this.reconnectDelay = Math.min(this.reconnectDelay * 1.5, this.maxReconnectDelay);
          this.connect();
        }, this.reconnectDelay);
      };

      // Standard and custom events
      const eventTypes = [
        'INIT',
        'PING',
        'BILL_CREATED',
        'BILL_UPDATED',
        'ORDER_CREATED',
        'ORDER_UPDATED',
        'MENU_UPDATED',
        'EXPENSE_CREATED',
        'EXPENSE_DELETED',
        'PAYMENT_RECORDED',
        'TABLE_UPDATED',
        'TABLES_SEEDED',
        'BRANCH_UPDATED',
        'BRANCH_STATUS_CHANGED',
      ];

      eventTypes.forEach((type) => {
        this.eventSource?.addEventListener(type, (e: MessageEvent) => {
          try {
            const data = JSON.parse(e.data) as RealTimeEvent;
            this.dispatchLocal(data, true);
          } catch (parseErr) {
            // If data is plain string (like PING)
            if (type !== 'PING') {
              console.warn('[RealTime] Event parsing warning:', parseErr);
            }
          }
        });
      });

      // Default onmessage handler for unnamed events
      this.eventSource.onmessage = (e: MessageEvent) => {
        try {
          const data = JSON.parse(e.data) as RealTimeEvent;
          this.dispatchLocal(data, true);
        } catch {
          // ignore keepalive
        }
      };
    } catch (err) {
      console.warn('[RealTime] Error creating EventSource connection:', err);
    }
  }

  public reconnect() {
    clearTimeout(this.reconnectTimer);
    this.connect();
  }

  public disconnect() {
    clearTimeout(this.reconnectTimer);
    if (this.eventSource) {
      this.eventSource.close();
      this.eventSource = null;
    }
    this.isConnected = false;
    this.notifyStatus(false);
  }

  public subscribe(eventType: string | string[], callback: EventCallback): () => void {
    const types = Array.isArray(eventType) ? eventType : [eventType];

    types.forEach((type) => {
      if (type === '*') {
        this.wildcardListeners.add(callback);
      } else {
        if (!this.listeners.has(type)) {
          this.listeners.set(type, new Set());
        }
        this.listeners.get(type)!.add(callback);
      }
    });

    // Auto-connect if not connected yet
    if (!this.eventSource && typeof window !== 'undefined') {
      this.connect();
    }

    return () => {
      types.forEach((type) => {
        if (type === '*') {
          this.wildcardListeners.delete(callback);
        } else {
          this.listeners.get(type)?.delete(callback);
        }
      });
    };
  }

  public onConnectionChange(callback: ConnectionStatusCallback): () => void {
    this.statusListeners.add(callback);
    callback(this.isConnected);
    return () => {
      this.statusListeners.delete(callback);
    };
  }

  public broadcast(event: RealTimeEvent) {
    // Local dispatch + broadcast to other tabs
    this.dispatchLocal(event, true);
  }

  private dispatchLocal(event: RealTimeEvent, forwardToChannel: boolean) {
    if (event.eventType === 'PING') return;

    this.lastEvent = event;

    // 1. Notify specific listeners
    const specific = this.listeners.get(event.eventType);
    if (specific) {
      specific.forEach((cb) => {
        try {
          cb(event);
        } catch (e) {
          console.error('[RealTime] Error in event listener callback:', e);
        }
      });
    }

    // 2. Notify wildcard listeners
    this.wildcardListeners.forEach((cb) => {
      try {
        cb(event);
      } catch (e) {
        console.error('[RealTime] Error in wildcard listener callback:', e);
      }
    });

    // 3. Forward to BroadcastChannel for cross-tab sync
    if (forwardToChannel && this.broadcastChannel) {
      try {
        this.broadcastChannel.postMessage(event);
      } catch (e) {
        console.warn('[RealTime] Cross-tab broadcast error:', e);
      }
    }

    // 4. Dispatch DOM custom event so all views listening for cafe_data_updated refresh
    if (typeof window !== 'undefined') {
      try {
        window.dispatchEvent(new CustomEvent('cafe_data_updated', { detail: event }));
      } catch (e) {
        // ignore
      }
    }
  }

  private notifyStatus(status: boolean) {
    this.statusListeners.forEach((cb) => {
      try {
        cb(status);
      } catch (e) {
        console.error('[RealTime] Error in connection status listener:', e);
      }
    });
  }

  public getConnectionState() {
    return {
      isConnected: this.isConnected,
      lastEvent: this.lastEvent,
    };
  }
}

export const realTimeSyncService = new RealTimeSyncManager();

/**
 * React hook to listen for real-time events across branches.
 * Automatically unsubscribes on unmount.
 */
export function useRealTimeSync(
  eventTypes: string | string[],
  callback: (event: RealTimeEvent) => void,
  deps: any[] = []
) {
  const cbRef = useRef(callback);
  cbRef.current = callback;

  useEffect(() => {
    const unsubscribe = realTimeSyncService.subscribe(eventTypes, (event) => {
      cbRef.current(event);
    });
    return () => {
      unsubscribe();
    };
  }, deps);
}

/**
 * React hook to observe connection status to the Centralized Real-Time Engine.
 */
export function useRealTimeConnectionStatus() {
  const [status, setStatus] = useState(() => realTimeSyncService.getConnectionState());

  useEffect(() => {
    const unsub = realTimeSyncService.onConnectionChange((isConnected) => {
      setStatus({
        isConnected,
        lastEvent: realTimeSyncService.getConnectionState().lastEvent,
      });
    });

    const unsubEvents = realTimeSyncService.subscribe('*', (lastEvent) => {
      setStatus((prev) => ({
        ...prev,
        lastEvent,
      }));
    });

    return () => {
      unsub();
      unsubEvents();
    };
  }, []);

  return status;
}
