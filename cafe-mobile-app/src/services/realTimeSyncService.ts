/**
 * Centralized Real-Time Data Synchronization Service for Cafe Mobile
 * Provides multi-branch real-time event distribution and listener management.
 * Matches Hotel-Billing/src/services/realTimeSyncService.ts 1:1.
 */

import { useEffect, useState, useRef } from 'react';
import { AppState } from 'react-native';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { getServerUrl, APP_STORAGE_KEYS } from '../config/api';
import apiClient from './apiClient';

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

const REALTIME_RECONNECTED_EVENT = '__REALTIME_RECONNECTED__';

type EventCallback = (event: RealTimeEvent) => void;
type ConnectionStatusCallback = (isConnected: boolean) => void;

class MobileRealTimeSyncManager {
  private listeners: Map<string, Set<EventCallback>> = new Map();
  private wildcardListeners: Set<EventCallback> = new Set();
  private statusListeners: Set<ConnectionStatusCallback> = new Set();
  private cacheInvalidators: Set<(businessId?: number) => void> = new Set();
  private isConnected = false;
  private pollInterval: any = null;
  private appStateSubscription: any = null;
  private lastEvent: RealTimeEvent | null = null;
  private businessId: number = 1;
  private branchId: number | null = null;
  private lastTimestamp: number = 0;
  private isPolling = false;
  private pollConsecutiveFailures = 0;
  private processedEventKeys: Set<string> = new Set();

  public registerCacheInvalidator(callback: (businessId?: number) => void): () => void {
    this.cacheInvalidators.add(callback);
    return () => {
      this.cacheInvalidators.delete(callback);
    };
  }

  private invalidateCaches(businessId?: number) {
    this.cacheInvalidators.forEach((cb) => {
      try {
        cb(businessId);
      } catch (e) {
        console.warn('[RealTime] Cache invalidator error:', e);
      }
    });
  }

  public dispatchReconnectSync() {
    this.invalidateCaches(this.businessId);
    const evt: RealTimeEvent = {
      eventType: REALTIME_RECONNECTED_EVENT,
      businessId: this.businessId,
      branchId: this.branchId,
      action: 'UPDATE',
      timestamp: Date.now(),
      message: 'Mobile sync reconnected',
    };
    const callbacks = this.listeners.get(REALTIME_RECONNECTED_EVENT);
    if (callbacks) {
      callbacks.forEach((cb) => {
        try {
          cb(evt);
        } catch (e) {
          console.error('[RealTime] Error in reconnect listener:', e);
        }
      });
    }
  }

  public async connect(token?: string, businessId?: number, branchId?: number | null) {
    this.businessId = businessId || 1;
    this.branchId = branchId !== undefined ? branchId : null;
    this.pollConsecutiveFailures = 0;
<<<<<<< Updated upstream

    // Seed lastTimestamp from backend clock so we don't replay up to 200 historical events on startup
    try {
      const statusRes = await apiClient.get('/realtime/status', {
        params: { businessId: this.businessId },
        timeout: 3000,
      });
      const serverTime = Number(statusRes.data?.serverTime || statusRes.data?.data?.serverTime);
      this.lastTimestamp = !isNaN(serverTime) && serverTime > 0 ? Math.max(0, serverTime - 2000) : Date.now() - 2000;
    } catch {
      this.lastTimestamp = Date.now() - 2000;
    }
=======
    this.lastTimestamp = Date.now() - 2000;
>>>>>>> Stashed changes

    this.isConnected = true;
    this.notifyStatus(true);

    // Non-blocking clock seed from backend so we never stall startup waiting on /realtime/status
    apiClient
      .get('/realtime/status', {
        params: { businessId: this.businessId },
        timeout: 2000,
      })
      .then((statusRes) => {
        const serverTime = Number(statusRes.data?.serverTime || statusRes.data?.data?.serverTime);
        if (!isNaN(serverTime) && serverTime > 0) {
          this.lastTimestamp = Math.max(0, serverTime - 2000);
        }
      })
      .catch(() => {});

    // Initial handshake ping
    this.dispatchLocal({
      eventType: 'INIT',
      businessId: this.businessId,
      branchId: this.branchId,
      action: 'CONNECT',
      timestamp: Date.now(),
      message: 'Mobile real-time sync connected',
    });

    if (this.pollInterval) {
      clearInterval(this.pollInterval);
      this.pollInterval = null;
    }

    if (this.appStateSubscription) {
      this.appStateSubscription.remove();
      this.appStateSubscription = null;
    }

    this.appStateSubscription = AppState.addEventListener('change', (nextState) => {
      if (nextState === 'active' && this.isConnected) {
        this.invalidateCaches(this.businessId);
        this.pollEvents().then(() => {
          this.dispatchReconnectSync();
        });
      }
    });

    // Trigger immediate poll
    this.pollEvents();

    // Start background sync polling every 1.5 seconds for instant two-way responsiveness
    this.pollInterval = setInterval(() => {
      this.pollEvents();
    }, 1500);
  }

  public updateBranch(branchId?: number | null) {
    this.branchId = branchId !== undefined ? branchId : null;
    this.lastTimestamp = Math.max(0, this.lastTimestamp - 5000);
    this.invalidateCaches(this.businessId);
    this.pollEvents();
  }

  private async pollEvents() {
    if (this.isPolling || !this.isConnected) return;
    this.isPolling = true;
    try {
      // Allow 5-second overlapping window against lastTimestamp to eliminate clock-skew drops
      const sinceParam = Math.max(0, this.lastTimestamp - 5000);
      const res = await apiClient.get('/realtime/poll', {
        params: {
          businessId: this.businessId,
          branchId: this.branchId != null ? this.branchId : undefined,
          since: sinceParam,
        },
        timeout: 4000,
      });

      const wasRecovering = this.pollConsecutiveFailures >= 2;
      this.pollConsecutiveFailures = 0;

      const events: RealTimeEvent[] = Array.isArray(res.data?.data)
        ? res.data.data
        : (Array.isArray(res.data) ? res.data : []);

      if (events.length > 0) {
        // Dedupe per eventKey AND keep only the latest event per eventType per poll batch to avoid reload storms
        const latestByType = new Map<string, RealTimeEvent>();
        for (const evt of events) {
          if (evt && typeof evt === 'object' && evt.timestamp) {
            const eventKey = `${evt.eventType}_${evt.entityId || ''}_${evt.timestamp}_${evt.action || ''}`;
            if (this.processedEventKeys.has(eventKey)) {
              continue;
            }
            this.processedEventKeys.add(eventKey);
            if (this.processedEventKeys.size > 500) {
              const first = this.processedEventKeys.values().next().value;
              if (first) this.processedEventKeys.delete(first);
            }

            if (evt.timestamp > this.lastTimestamp) {
              this.lastTimestamp = evt.timestamp;
            }
            if (evt.eventType && evt.eventType !== 'PING' && evt.eventType !== 'INIT') {
              latestByType.set(evt.eventType, evt);
            }
          }
        }

        if (latestByType.size > 0) {
          this.invalidateCaches(this.businessId);
          latestByType.forEach((evt) => this.dispatchLocal(evt));
        } else if (wasRecovering) {
          this.dispatchReconnectSync();
        }
      } else if (wasRecovering) {
        this.dispatchReconnectSync();
      }
    } catch {
      this.pollConsecutiveFailures += 1;
    } finally {
      this.isPolling = false;
    }
  }

  public disconnect() {
    this.isConnected = false;
    if (this.pollInterval) {
      clearInterval(this.pollInterval);
      this.pollInterval = null;
    }
    if (this.appStateSubscription) {
      this.appStateSubscription.remove();
      this.appStateSubscription = null;
    }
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

    return () => {
      types.forEach((type) => {
        if (type === '*') {
          this.wildcardListeners.delete(callback);
        } else {
          const set = this.listeners.get(type);
          if (set) {
            set.delete(callback);
            if (set.size === 0) {
              this.listeners.delete(type);
            }
          }
        }
      });
    };
  }

  public subscribeStatus(callback: ConnectionStatusCallback): () => void {
    this.statusListeners.add(callback);
    callback(this.isConnected);
    return () => this.statusListeners.delete(callback);
  }

  public dispatchLocal(event: RealTimeEvent) {
    this.lastEvent = event;
    if (event.eventType && event.eventType !== 'INIT' && event.eventType !== 'PING') {
      this.invalidateCaches(event.businessId || this.businessId);
    }
    const callbacks = this.listeners.get(event.eventType);
    if (callbacks) {
      callbacks.forEach((cb) => {
        try {
          cb(event);
        } catch (e) {
          console.error('[RealTime] Error in listener callback:', e);
        }
      });
    }

    this.wildcardListeners.forEach((cb) => {
      try {
        cb(event);
      } catch (e) {
        console.error('[RealTime] Error in wildcard listener:', e);
      }
    });
  }

  private notifyStatus(connected: boolean) {
    this.statusListeners.forEach((cb) => {
      try {
        cb(connected);
      } catch (e) {
        console.error('[RealTime] Error in status callback:', e);
      }
    });
  }

  public getIsConnected(): boolean {
    return this.isConnected;
  }

  public getLastEvent(): RealTimeEvent | null {
    return this.lastEvent;
  }
}

export const realTimeSyncService = new MobileRealTimeSyncManager();

export function useRealTimeSync(
  eventTypes: string | string[],
  onEvent: (event: RealTimeEvent) => void,
  dependencies: any[] = []
) {
  useEffect(() => {
    const rawTypes = Array.isArray(eventTypes) ? eventTypes : [eventTypes];
    const types = Array.from(new Set([...rawTypes, REALTIME_RECONNECTED_EVENT, 'INIT']));
    const unsubs = types.map((type) => realTimeSyncService.subscribe(type, onEvent));

    return () => {
      unsubs.forEach((unsub) => unsub());
    };
  }, dependencies);
}
