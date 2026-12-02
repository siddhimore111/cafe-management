import { Platform, NativeModules } from 'react-native';
import AsyncStorage from '@react-native-async-storage/async-storage';

// Current Machine WiFi IP for Physical Phone & Expo connectivity
export const DEFAULT_SERVER_IP = '192.168.1.79';

export const APP_STORAGE_KEYS = {
  TOKEN: 'cafe_auth_token',
  USER: 'cafe_auth_user',
  LANGUAGE: 'cafe_selected_language',
  SERVER_IP: 'cafe_custom_server_ip',
};

// Known stale or previous development IP addresses to auto-purge from AsyncStorage
export const STALE_SERVER_IPS = new Set([
  '192.168.1.71',
  '192.168.1.40',
  '172.20.10.2',
  '192.168.1.55',
  '192.168.1.56',
  '10.165.242.143',
  '192.168.1.39',
  '192.168.1.59',
  '192.168.1.73',
  '10.0.2.2',
]);

/**
 * Automatically inspects the React Native environment to discover the active host IP:
 * - On Web: uses window.location.hostname
 * - On Mobile (Expo/React Native dev mode): extracts the host IP from NativeModules.SourceCode.scriptURL
 *   (which is the Metro bundler server IP that the mobile app is actively communicating with)
 */
export const getAutoDetectedHost = (): string => {
  if (Platform.OS === 'web') {
    if (typeof window !== 'undefined' && window.location?.hostname) {
      return window.location.hostname;
    }
    return 'localhost';
  }

  try {
    const scriptURL = NativeModules?.SourceCode?.scriptURL;
    if (scriptURL && typeof scriptURL === 'string') {
      const match = scriptURL.match(/^https?:\/\/([^:/]+)/);
      if (match && match[1]) {
        const host = match[1];
        // On physical devices (iOS or Android), localhost / 127.0.0.1 is the device itself, NOT the PC backend!
        if (host === 'localhost' || host === '127.0.0.1') {
          return DEFAULT_SERVER_IP;
        }
        // Tunnel hostnames (exp.direct / ngrok) do not expose backend port 8080 directly
        if (host.includes('exp.direct') || host.includes('ngrok') || host.includes('.local')) {
          return DEFAULT_SERVER_IP;
        }
        if (!STALE_SERVER_IPS.has(host)) {
          return host;
        }
      }
    }
  } catch {
    // ignore
  }
  return DEFAULT_SERVER_IP;
};

export const getDefaultHost = (): string => {
  if (Platform.OS === 'web') {
    if (typeof window !== 'undefined' && window.location?.hostname) {
      return window.location.hostname;
    }
    return 'localhost';
  }
  const detected = getAutoDetectedHost();
  if (detected && !STALE_SERVER_IPS.has(detected) && detected !== 'localhost' && detected !== '127.0.0.1') {
    return detected;
  }
  return DEFAULT_SERVER_IP;
};

export const SERVER_IP = getDefaultHost();
export const API_BASE_URL = `http://${getDefaultHost()}:8080/api`;

let cachedServerUrl: string | null = null;

export const setCachedServerUrl = (url: string | null) => {
  cachedServerUrl = url;
};

/**
 * Dynamically resolves the active API base URL with instant in-memory caching.
 * Prioritizes user-configured server IP from AsyncStorage on mobile,
 * auto-purges stale/outdated IPs, and falls back to dynamic Metro host / active Wi-Fi IP.
 */
export const getServerUrl = async (forceRefresh = false): Promise<string> => {
  if (!forceRefresh && cachedServerUrl) {
    return cachedServerUrl;
  }

  try {
    if (Platform.OS === 'web') {
      const webHost = typeof window !== 'undefined' && window.location?.hostname ? window.location.hostname : 'localhost';
      cachedServerUrl = `http://${webHost}:8080/api`;
      return cachedServerUrl;
    }

    const custom = await AsyncStorage.getItem(APP_STORAGE_KEYS.SERVER_IP);
    if (custom && custom.trim()) {
      const trimmed = custom.trim();
      const isBadMobileHost =
        trimmed === 'localhost' ||
        trimmed === '127.0.0.1' ||
        trimmed.startsWith('localhost:') ||
        trimmed.startsWith('127.0.0.1:') ||
        trimmed.includes('exp.direct') ||
        trimmed.includes('ngrok') ||
        STALE_SERVER_IPS.has(trimmed);

      if (isBadMobileHost) {
        await AsyncStorage.removeItem(APP_STORAGE_KEYS.SERVER_IP);
      } else {
        const cleaned = trimmed.replace(/\/+$/, '');
        if (cleaned.startsWith('http://') || cleaned.startsWith('https://')) {
          cachedServerUrl = cleaned.endsWith('/api') ? cleaned : `${cleaned}/api`;
          return cachedServerUrl;
        }
        cachedServerUrl = `http://${cleaned}:8080/api`;
        return cachedServerUrl;
      }
    }
  } catch (e) {
    // fallback to default
  }

  cachedServerUrl = `http://${getDefaultHost()}:8080/api`;
  return cachedServerUrl;
};
