// Local Machine WiFi IP for Physical Phone & Emulator connectivity
// Note: Ensure both PC and Mobile are on the same WiFi network
const SERVER_IP = '192.168.1.47';

export const API_BASE_URL = `http://${SERVER_IP}:8080/api`;
export const APP_STORAGE_KEYS = {
  TOKEN: 'cafe_auth_token',
  USER: 'cafe_auth_user',
  LANGUAGE: 'cafe_selected_language',
};
