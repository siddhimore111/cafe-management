import { Platform } from 'react-native';
import AsyncStorage from '@react-native-async-storage/async-storage';

// Local Machine WiFi IP for Physical Phone & Expo connectivity
// Note: Ensure both PC and Mobile are on the same WiFi network
export const DEFAULT_SERVER_IP = '192.168.1.79';

export const APP_STORAGE_KEYS = {
  TOKEN: 'cafe_auth_token',
  USER: 'cafe_auth_user',
  LANGUAGE: 'cafe_selected_language',
  SERVER_IP: 'cafe_custom_server_ip',
};

export const getDefaultHost = (): string => {
  if (Platform.OS === 'web') return 'localhost';
  return DEFAULT_SERVER_IP;
};

export const SERVER_IP = getDefaultHost();
export const API_BASE_URL = `http://${getDefaultHost()}:8080/api`;

/**
 * Dynamically resolves the active API base URL, prioritizing any user-configured server IP from AsyncStorage.
 */
export const getServerUrl = async (): Promise<string> => {
  try {
    const custom = await AsyncStorage.getItem(APP_STORAGE_KEYS.SERVER_IP);
    if (custom && custom.trim() && custom.trim() !== '192.168.1.59') {
      const cleaned = custom.trim().replace(/\/+$/, '');
      if (cleaned.startsWith('http://') || cleaned.startsWith('https://')) {
        return cleaned.endsWith('/api') ? cleaned : `${cleaned}/api`;
      }
      return `http://${cleaned}:8080/api`;
    }
  } catch (e) {
    // fallback to default
  }
  return `http://${getDefaultHost()}:8080/api`;
};
