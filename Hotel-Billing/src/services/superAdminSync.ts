import { useEffect, useRef } from 'react';
import { SA_TOKEN_KEY, superAdminApi } from './superAdminApi';

export interface SuperAdminSyncDetail {
  eventType: string;
  timestamp: number;
  businessId?: number;
  businessName?: string;
  message?: string;
  [key: string]: any;
}

const SYNC_CHANNEL_NAME = 'ajalkar_realtime_sync';
const STORAGE_PING_KEY = 'ajalkar_sa_sync_ping';
const DOM_EVENT_NAME = 'superadmin_data_updated';

const RELEVANT_EVENTS = new Set([
  'BUSINESS_REGISTERED',
  'BUSINESS_UPDATED',
  'BRANCH_UPDATED',
  'BRANCH_STATUS_CHANGED',
  'SUBSCRIPTION_UPDATED',
  'PAYMENT_RECORDED',
  'USER_UPDATED',
  'BILL_CREATED',
  'BILL_UPDATED',
  'ORDER_CREATED',
  'ORDER_UPDATED',
  'SETTINGS_UPDATED',
  'FOCUS_REFRESH',
]);

/**
 * Broadcasts an instant cross-tab and in-tab sync signal to any open Super Admin view.
 */
export function notifySuperAdminSync(eventType: string, detail: Record<string, any> = {}) {
  if (typeof window === 'undefined') return;
  const payload: SuperAdminSyncDetail = {
    eventType,
    timestamp: Date.now(),
    ...detail,
  };

  try {
    window.dispatchEvent(new CustomEvent(DOM_EVENT_NAME, { detail: payload }));
  } catch {
    // ignore
  }

  if ('BroadcastChannel' in window) {
    try {
      const ch = new BroadcastChannel(SYNC_CHANNEL_NAME);
      ch.postMessage(payload);
      ch.close();
    } catch {
      // ignore
    }
  }

  try {
    localStorage.setItem(STORAGE_PING_KEY, JSON.stringify(payload));
  } catch {
    // ignore
  }
}

/**
 * Mounted once in SuperAdminLayout to receive backend SSE events, fast poll fallback,
 * BroadcastChannel messages, localStorage storage pings, and tab focus/visibility events.
 */
export function useSuperAdminRealtimeEngine(onBusinessRegistered?: (detail: SuperAdminSyncDetail) => void) {
  const cbRef = useRef(onBusinessRegistered);
  cbRef.current = onBusinessRegistered;

  useEffect(() => {
    if (typeof window === 'undefined') return;

    let es: EventSource | null = null;
    let reconnectTimer: any = null;
    let pollTimer: any = null;
    let pollInFlight = false;
    let closed = false;
    let lastTimestamp = Date.now() - 2000;
    const seenKeys = new Set<string>();
    const notifiedBusinesses = new Set<string>();

    const emitUpdate = (raw: any, triggerToastIfNew = true) => {
      if (!raw || typeof raw !== 'object') return;
      const evtType = String(raw.eventType || raw.type || '').trim().toUpperCase();
      if (!evtType || evtType === 'PING' || evtType === 'INIT' || evtType === 'CONNECT') return;

      const ts = Number(raw.timestamp || raw.ts || Date.now());
      const entityKey = `${evtType}_${raw.entityId || raw.businessId || ''}_${ts}`;
      if (evtType !== 'FOCUS_REFRESH') {
        if (seenKeys.has(entityKey)) return;
        seenKeys.add(entityKey);
        if (seenKeys.size > 400) seenKeys.clear();
        if (ts > lastTimestamp) lastTimestamp = ts;
      }

      const detail: SuperAdminSyncDetail = {
        ...raw,
        eventType: evtType,
        timestamp: ts,
      };

      window.dispatchEvent(new CustomEvent(DOM_EVENT_NAME, { detail }));

      if (triggerToastIfNew && evtType === 'BUSINESS_REGISTERED') {
        const toastKey = String(raw.entityId || raw.businessId || raw.businessName || ts);
        if (!notifiedBusinesses.has(toastKey)) {
          notifiedBusinesses.add(toastKey);
          if (notifiedBusinesses.size > 200) notifiedBusinesses.clear();
          cbRef.current?.(detail);
        }
      }
    };

    // 1. BroadcastChannel (instant cross-tab sync in same browser)
    let channel: BroadcastChannel | null = null;
    if ('BroadcastChannel' in window) {
      try {
        channel = new BroadcastChannel(SYNC_CHANNEL_NAME);
        channel.onmessage = (e) => {
          const evtType = String(e.data?.eventType || '').toUpperCase();
          if (RELEVANT_EVENTS.has(evtType)) {
            emitUpdate(e.data, true);
          }
        };
      } catch {
        channel = null;
      }
    }

    // 2. localStorage storage event (instant cross-tab fallback)
    const onStorage = (e: StorageEvent) => {
      if (e.key === STORAGE_PING_KEY && e.newValue) {
        try {
          const parsed = JSON.parse(e.newValue);
          emitUpdate(parsed, true);
        } catch {
          // ignore
        }
      }
    };
    window.addEventListener('storage', onStorage);

    // 3. Focus / Visibility restore -> immediate silent refresh
    const onFocusOrVisible = () => {
      if (typeof document !== 'undefined' && document.hidden) return;
      emitUpdate({ eventType: 'FOCUS_REFRESH', timestamp: Date.now() }, false);
      void pollOnce();
    };
    window.addEventListener('focus', onFocusOrVisible);
    document.addEventListener('visibilitychange', onFocusOrVisible);

    // 4. Backend SSE connection with SA token
    const connectSse = () => {
      if (closed) return;
      const saToken = localStorage.getItem(SA_TOKEN_KEY);
      if (!saToken) return;

      if (es) {
        es.close();
        es = null;
      }

      const rawBase = import.meta.env.VITE_API_BASE_URL || '/api';
      const cleanBase = rawBase.endsWith('/') ? rawBase.slice(0, -1) : rawBase;
      const normalizedApi = cleanBase.endsWith('/api') ? cleanBase : `${cleanBase}/api`;
      const url = `${normalizedApi}/realtime/events?businessId=0&token=${encodeURIComponent(saToken)}`;

      try {
        es = new EventSource(url);
        const eventNames = [
          'BUSINESS_REGISTERED',
          'BUSINESS_UPDATED',
          'BRANCH_UPDATED',
          'BRANCH_STATUS_CHANGED',
          'SUBSCRIPTION_UPDATED',
          'PAYMENT_RECORDED',
          'USER_UPDATED',
          'BILL_CREATED',
          'ORDER_CREATED',
          'SETTINGS_UPDATED',
        ];
        eventNames.forEach((name) => {
          es?.addEventListener(name, (evt: MessageEvent) => {
            try {
              emitUpdate(JSON.parse(evt.data), true);
            } catch {
              // ignore
            }
          });
        });
        es.onmessage = (evt: MessageEvent) => {
          try {
            emitUpdate(JSON.parse(evt.data), true);
          } catch {
            // ignore
          }
        };
        es.onerror = () => {
          if (es) {
            es.close();
            es = null;
          }
          clearTimeout(reconnectTimer);
          if (!closed) {
            reconnectTimer = setTimeout(connectSse, 4000);
          }
        };
      } catch {
        // poll fallback handles sync cleanly
      }
    };

    // 5. Fast incremental backend poll fallback (catches events across browsers / devices within 2s)
    const pollOnce = async () => {
      if (closed || pollInFlight) return;
      if (typeof document !== 'undefined' && document.hidden) return;
      if (!localStorage.getItem(SA_TOKEN_KEY)) return;

      pollInFlight = true;
      try {
        const res = await superAdminApi.get('/realtime/poll', {
          params: { businessId: 0, since: Math.max(0, lastTimestamp - 4000) },
          timeout: 4000,
        });
        const events = Array.isArray(res.data?.data) ? res.data.data : [];
        for (const evt of events) {
          emitUpdate(evt, true);
        }
      } catch {
        // ignore transient poll failures
      } finally {
        pollInFlight = false;
      }
    };

    connectSse();
    pollTimer = setInterval(() => {
      void pollOnce();
    }, 2000);

    return () => {
      closed = true;
      clearTimeout(reconnectTimer);
      clearInterval(pollTimer);
      if (es) es.close();
      if (channel) channel.close();
      window.removeEventListener('storage', onStorage);
      window.removeEventListener('focus', onFocusOrVisible);
      document.removeEventListener('visibilitychange', onFocusOrVisible);
    };
  }, []);
}

/**
 * Hook for any Super Admin page to automatically refresh its data when a new
 * business registers or platform state updates (no manual refresh required).
 */
export function useSuperAdminLiveSync(refreshFn: () => void | Promise<void>, deps: any[] = []) {
  const fnRef = useRef(refreshFn);
  fnRef.current = refreshFn;

  useEffect(() => {
    if (typeof window === 'undefined') return;
    let debounceTimer: any = null;

    const handler = () => {
      clearTimeout(debounceTimer);
      debounceTimer = setTimeout(() => {
        void fnRef.current();
      }, 100);
    };

    window.addEventListener(DOM_EVENT_NAME, handler);
    return () => {
      clearTimeout(debounceTimer);
      window.removeEventListener(DOM_EVENT_NAME, handler);
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, deps);
}

