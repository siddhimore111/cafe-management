import i18n from 'i18next';
import { initReactI18next } from 'react-i18next';
import AsyncStorage from '@react-native-async-storage/async-storage';

import en from './locales/en.json';
import hi from './locales/hi.json';
import mr from './locales/mr.json';

export type SupportedLanguage = 'English' | 'Hindi' | 'Marathi';
export type LanguageCode = 'en' | 'hi' | 'mr';

export const LANGUAGE_STORAGE_KEY = '@cafe_app_language';

export const LANGUAGE_MAP: Record<SupportedLanguage, LanguageCode> = {
  English: 'en',
  Hindi: 'hi',
  Marathi: 'mr',
};

export const CODE_TO_NAME_MAP: Record<LanguageCode, SupportedLanguage> = {
  en: 'English',
  hi: 'Hindi',
  mr: 'Marathi',
};

export const AVAILABLE_LANGUAGES: {
  code: SupportedLanguage;
  langCode: LanguageCode;
  name: string;
  sub: string;
}[] = [
  { code: 'English', langCode: 'en', name: 'English', sub: 'Default' },
  { code: 'Hindi', langCode: 'hi', name: 'हिन्दी (Hindi)', sub: 'भारतीय भाषा' },
  { code: 'Marathi', langCode: 'mr', name: 'मराठी (Marathi)', sub: 'प्रादेशिक भाषा' },
];

export const resources = {
  en: { translation: en },
  hi: { translation: hi },
  mr: { translation: mr },
} as const;

// Initialize i18next
if (!i18n.isInitialized) {
  i18n
    .use(initReactI18next)
    .init({
      compatibilityJSON: 'v4',
      resources,
      lng: 'en',
      fallbackLng: 'en',
      interpolation: {
        escapeValue: false, // React already escapes values
      },
      react: {
        useSuspense: false,
      },
    })
    .catch((err) => {
      console.warn('[i18n] Initialization error:', err);
    });
}

/**
 * Changes active app language and saves preference to AsyncStorage
 */
export const setAppLanguage = async (
  lang: SupportedLanguage | LanguageCode
): Promise<LanguageCode> => {
  let targetCode: LanguageCode = 'en';

  if (lang === 'English' || lang === 'Hindi' || lang === 'Marathi') {
    targetCode = LANGUAGE_MAP[lang];
  } else if (lang === 'en' || lang === 'hi' || lang === 'mr') {
    targetCode = lang;
  }

  try {
    await AsyncStorage.setItem(LANGUAGE_STORAGE_KEY, targetCode);
    await i18n.changeLanguage(targetCode);
  } catch (e) {
    console.warn('[i18n] Failed to persist language', e);
    await i18n.changeLanguage(targetCode);
  }

  return targetCode;
};

/**
 * Restore saved language preference on app startup
 */
export const loadStoredLanguage = async (): Promise<LanguageCode> => {
  try {
    const saved = await AsyncStorage.getItem(LANGUAGE_STORAGE_KEY);
    if (saved && (saved === 'en' || saved === 'hi' || saved === 'mr')) {
      await i18n.changeLanguage(saved);
      return saved;
    }
  } catch (e) {
    console.warn('[i18n] Failed to load stored language', e);
  }
  return 'en';
};

/**
 * Gets the current language code ('en' | 'hi' | 'mr')
 */
export const getCurrentLanguageCode = (): LanguageCode => {
  const current = i18n.language;
  if (current === 'hi' || current === 'mr' || current === 'en') {
    return current;
  }
  return 'en';
};

/**
 * Gets the current language name ('English' | 'Hindi' | 'Marathi')
 */
export const getCurrentLanguageName = (): SupportedLanguage => {
  const code = getCurrentLanguageCode();
  return CODE_TO_NAME_MAP[code] || 'English';
};

export default i18n;
