/**
 * Centralized Real-Time Data Synchronization Service for Cafe Mobile
 * Provides multi-branch real-time event distribution and listener management.
 * Matches Hotel-Billing/src/services/realTimeSyncService.ts 1:1.
 */

import { useEffect, useState, useRef } from 'react';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { getServerUrl, APP_STORAGE_KEYS } from '../config/api';
import apiClient from './apiClient';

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

class MobileRealTimeSyncManager {
  private listeners: Map<string, Set<EventCallback>> = new Map();
  private wildcardListeners: Set<EventCallback> = new Set();
  private statusListeners: Set<ConnectionStatusCallback> = new Set();
  private isConnected = false;
  private pollInterval: any = null;
  private lastEvent: RealTimeEvent | null = null;
  private businessId: number = 1;
  private branchId: number | null = null;
  private lastTimestamp: number = 0;
  private isPolling = false;

  public async connect(token?: string, businessId?: number, branchId?: number | null) {
    this.businessId = businessId || 1;
    this.branchId = branchId !== undefined ? branchId : null;
    this.lastTimestamp = Date.now() - 3000;

    this.isConnected = true;
    this.notifyStatus(true);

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

    // Trigger immediate poll
    this.pollEvents();

    // Start background sync polling every 2.5 seconds
    this.pollInterval = setInterval(() => {
      this.pollEvents();
    }, 2500);
  }

  public updateBranch(branchId?: number | null) {
    this.branchId = branchId !== undefined ? branchId : null;
    this.lastTimestamp = Date.now() - 2000;
    this.pollEvents();
  }

  private async pollEvents() {
    if (this.isPolling || !this.isConnected) return;
    this.isPolling = true;
    try {
      const res = await apiClient.get('/realtime/poll', {
        params: {
          businessId: this.businessId,
          branchId: this.branchId != null ? this.branchId : undefined,
          since: this.lastTimestamp,
        },
        timeout: 4000,
      });

      const events: RealTimeEvent[] = Array.isArray(res.data?.data)
        ? res.data.data
        : (Array.isArray(res.data) ? res.data : []);

      if (events.length > 0) {
        for (const evt of events) {
          if (evt && typeof evt === 'object' && evt.timestamp) {
            if (evt.timestamp > this.lastTimestamp) {
              this.lastTimestamp = evt.timestamp;
            }
            this.dispatchLocal(evt);
          }
        }
      }
    } catch {
      // background polling gracefully suppresses network errors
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
    const types = Array.isArray(eventTypes) ? eventTypes : [eventTypes];
    const unsubs = types.map((type) => realTimeSyncService.subscribe(type, onEvent));

    return () => {
      unsubs.forEach((unsub) => unsub());
    };
  }, dependencies);
}
