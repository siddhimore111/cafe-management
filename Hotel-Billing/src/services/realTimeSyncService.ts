/**
 * Centralized Real-Time Data Synchronization Service
 * Powered by Server-Sent Events (SSE), Fast Incremental Poll Fallback (/realtime/poll),
 * and Browser BroadcastChannel for sub-2-second cross-device synchronization.
 */

import { useEffect, useState, useRef } from 'react';
import api from './api';
import { getActiveBusinessId, invalidateSettingsCache } from './cafeService';

export interface RealTimeEvent {
  eventType:
    | 'BILL_CREATED'
    | 'BILL_UPDATED'
    | 'ORDER_CREATED'
    | 'ORDER_UPDATED'
    | 'KOT_CREATED'
    | 'KOT_UPDATED'
    | 'MENU_UPDATED'
    | 'SETTINGS_UPDATED'
    | 'EXPENSE_CREATED'
    | 'EXPENSE_DELETED'
    | 'PAYMENT_RECORDED'
    | 'TABLE_UPDATED'
    | 'TABLES_SEEDED'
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
  private wasDisconnected = false;
  private isConnecting = false;
  private reconnectTimer: any = null;
  private reconnectDelay = 3000;
  private maxReconnectDelay = 15000;
  private lastEvent: RealTimeEvent | null = null;

  // Fast /realtime/poll fallback state (guarantees <= 2s sync even if SSE is buffered or drops)
  private pollTimer: any = null;
  private isPolling = false;
  private lastPollTimestamp = 0;
  private processedEventKeys: Set<string> = new Set();
  private activeBizId: number = 1;
  private activeBranchId: number | string | null = null;

  constructor() {
    this.initBroadcastChannel();
    if (typeof window !== 'undefined') {
      window.addEventListener('storage', (e) => {
        if (
          e.key === 'ajalkar_token' ||
          e.key === 'ajalkar_selected_branch_id' ||
          e.key === 'ajalkar_business'
        ) {
          this.reconnect();
        }
      });
      window.addEventListener('cafe_branch_changed', () => {
        this.reconnect();
      });
      window.addEventListener('focus', () => {
        if (this.isConnected || this.hasToken()) {
          void this.pollEvents();
        }
      });
      document.addEventListener('visibilitychange', () => {
        if (!document.hidden && (this.isConnected || this.hasToken())) {
          void this.pollEvents();
        }
      });
    }
  }

  private hasToken(): boolean {
    try {
      return Boolean(typeof localStorage !== 'undefined' && localStorage.getItem('ajalkar_token'));
    } catch {
      return false;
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

  public async connect(token?: string, businessId?: number, branchId?: number | null) {
    if (typeof window === 'undefined' || this.isConnecting) return;

    this.isConnecting = true;
    try {
      if (this.eventSource) {
        this.eventSource.close();
        this.eventSource = null;
      }

      const savedToken = token || localStorage.getItem('ajalkar_token') || '';
      const bizId = businessId || getActiveBusinessId();
      const isOwnerRoute = typeof window !== 'undefined' && window.location.pathname.startsWith('/owner');
      const brId =
        branchId !== undefined
          ? branchId
          : isOwnerRoute
          ? null
          : localStorage.getItem('ajalkar_selected_branch_id');

      this.activeBizId = bizId;
      this.activeBranchId = brId;

      if (!this.lastPollTimestamp) {
        this.lastPollTimestamp = Date.now() - 2000;
        try {
          const statusRes = await api.get('/realtime/status', { timeout: 2500 });
          const serverTime = Number(statusRes.data?.data?.serverTime || statusRes.data?.serverTime);
          if (!isNaN(serverTime) && serverTime > 0) {
            this.lastPollTimestamp = Math.max(0, serverTime - 2000);
          }
        } catch {
          // keep local clock baseline
        }
      }

      this.startPolling();

      // Build URL for SSE stream
      const baseUrl = import.meta.env.VITE_API_BASE_URL || '/api';
      const cleanBase = baseUrl.endsWith('/') ? baseUrl.slice(0, -1) : baseUrl;

      // For same-origin Vite dev proxy, check /actuator/health with tight timeout so offline/booting backend does not trigger browser EventSource 503 console spam
      if (cleanBase.startsWith('/')) {
        try {
          const healthRes = await fetch('/actuator/health', {
            cache: 'no-store',
            signal: typeof AbortSignal !== 'undefined' && AbortSignal.timeout ? AbortSignal.timeout(1500) : undefined,
          });
          if (healthRes.ok) {
            const healthData = await healthRes.json().catch(() => null);
            if (healthData && healthData.status !== 'UP') {
              this.isConnected = false;
              this.wasDisconnected = true;
              this.notifyStatus(false);
              clearTimeout(this.reconnectTimer);
              this.reconnectTimer = setTimeout(() => {
                this.reconnectDelay = Math.min(this.reconnectDelay * 1.5, this.maxReconnectDelay);
                void this.connect();
              }, healthData.status === 'STARTING' ? 2500 : this.reconnectDelay);
              return;
            }
          }
        } catch {
          // Proceed with EventSource attempt if health check itself fails
        }
      }

      let url = `${cleanBase}/realtime/events?businessId=${bizId}`;
      if (brId != null && brId !== 'ALL' && brId !== 'all') {
        url += `&branchId=${brId}`;
      }
      if (savedToken) {
        url += `&token=${encodeURIComponent(savedToken)}`;
      }

      this.eventSource = new EventSource(url);

      this.eventSource.onopen = () => {
        this.isConnected = true;
        this.reconnectDelay = 2000;
        this.notifyStatus(true);
        console.log('[RealTime] Connected to Centralized Real-Time Stream via SSE');
        if (this.wasDisconnected) {
          this.wasDisconnected = false;
          window.dispatchEvent(new CustomEvent('cafe_data_updated', { detail: { reconnected: true, timestamp: Date.now() } }));
        }
      };

      this.eventSource.onerror = (_err) => {
        this.isConnected = false;
        this.wasDisconnected = true;
        this.notifyStatus(false);
        if (this.eventSource) {
          this.eventSource.close();
          this.eventSource = null;
        }
        // Schedule reconnect with exponential backoff (poll safety-net keeps running at 2s)
        clearTimeout(this.reconnectTimer);
        this.reconnectTimer = setTimeout(() => {
          this.reconnectDelay = Math.min(this.reconnectDelay * 1.5, this.maxReconnectDelay);
          void this.connect();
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
        'KOT_CREATED',
        'KOT_UPDATED',
        'MENU_UPDATED',
        'SETTINGS_UPDATED',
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
    } finally {
      this.isConnecting = false;
    }
  }

  private startPolling() {
    if (this.pollTimer) {
      clearInterval(this.pollTimer);
    }
    this.pollTimer = setInterval(() => {
      void this.pollEvents();
    }, 1500);
  }

  private stopPolling() {
    if (this.pollTimer) {
      clearInterval(this.pollTimer);
      this.pollTimer = null;
    }
  }

  private async pollEvents() {
    if (this.isPolling || !this.hasToken()) return;
    if (typeof document !== 'undefined' && document.hidden) return;

    this.isPolling = true;
    try {
      const bizId = this.activeBizId || getActiveBusinessId();
      const sinceParam = Math.max(0, this.lastPollTimestamp - 5000);
      const res = await api.get('/realtime/poll', {
        params: {
          businessId: bizId,
          branchId:
            this.activeBranchId != null && this.activeBranchId !== 'ALL' && this.activeBranchId !== 'all'
              ? this.activeBranchId
              : undefined,
          since: sinceParam,
        },
        timeout: 4000,
      });

      const events: RealTimeEvent[] = Array.isArray(res.data?.data)
        ? res.data.data
        : Array.isArray(res.data)
        ? res.data
        : [];

      if (events.length > 0) {
        const latestByType = new Map<string, RealTimeEvent>();
        for (const evt of events) {
          if (!evt || typeof evt !== 'object' || !evt.timestamp) continue;
          if (evt.timestamp > this.lastPollTimestamp) {
            this.lastPollTimestamp = evt.timestamp;
          }
          const key = this.buildEventKey(evt);
          if (this.processedEventKeys.has(key)) continue;
          latestByType.set(String(evt.eventType || '').toUpperCase(), evt);
        }

        latestByType.forEach((evt) => {
          this.dispatchLocal(evt, true);
        });
      }
    } catch {
      // Transient polling errors are silently ignored; next tick retries in 2s
    } finally {
      this.isPolling = false;
    }
  }

  private buildEventKey(event: RealTimeEvent): string {
    const evtType = String(event.eventType || (event as any).type || '').trim().toUpperCase();
    return `${evtType}_${event.entityId || ''}_${event.timestamp || ''}_${event.action || ''}`;
  }

  public reconnect() {
    clearTimeout(this.reconnectTimer);
    void this.connect();
  }

  public disconnect() {
    clearTimeout(this.reconnectTimer);
    this.stopPolling();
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
      void this.connect();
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
    this.dispatchLocal(event, true);
  }

  private dispatchLocal(event: RealTimeEvent, forwardToChannel: boolean) {
    if (!event) return;
    const evtType = String(event.eventType || (event as any).type || '').trim().toUpperCase();
    if (!evtType || evtType === 'PING' || evtType === 'INIT' || evtType === 'CONNECT') {
      return;
    }

    // Deduplicate across SSE and fast Poll streams
    const key = this.buildEventKey(event);
    if (event.timestamp) {
      if (this.processedEventKeys.has(key)) {
        return;
      }
      this.processedEventKeys.add(key);
      if (this.processedEventKeys.size > 500) {
        this.processedEventKeys.clear();
      }
      if (event.timestamp > this.lastPollTimestamp) {
        this.lastPollTimestamp = event.timestamp;
      }
    }

    this.lastEvent = event;

    if (evtType === 'SETTINGS_UPDATED') {
      invalidateSettingsCache();
    }

    // 1. Notify specific listeners
    const specific = this.listeners.get(event.eventType || evtType);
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

    // 4. Dispatch DOM custom events for genuine data mutation events
    const DATA_MUTATION_EVENTS = new Set([
      'BILL_CREATED',
      'BILL_UPDATED',
      'ORDER_CREATED',
      'ORDER_UPDATED',
      'KOT_CREATED',
      'KOT_UPDATED',
      'MENU_UPDATED',
      'SETTINGS_UPDATED',
      'EXPENSE_CREATED',
      'EXPENSE_DELETED',
      'PAYMENT_RECORDED',
      'TABLE_UPDATED',
      'TABLES_SEEDED',
      'BRANCH_UPDATED',
      'BRANCH_STATUS_CHANGED',
    ]);

    if (DATA_MUTATION_EVENTS.has(evtType) && typeof window !== 'undefined') {
      try {
        window.dispatchEvent(new CustomEvent('cafe_data_updated', { detail: event }));
        if (evtType === 'SETTINGS_UPDATED') {
          window.dispatchEvent(new CustomEvent('cafe_settings_updated', { detail: event.payload }));
        }
      } catch {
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
