import i18n from 'i18next';
import { initReactI18next, useTranslation } from 'react-i18next';
import { useState, useEffect, useCallback } from 'react';
import AsyncStorage from '@react-native-async-storage/async-storage';
import * as Localization from 'expo-localization';

import en from './locales/en.json';
import hi from './locales/hi.json';
import mr from './locales/mr.json';
import { CAFE_TRANSLATIONS } from './translationsDictionary';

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

// Build flat dictionary resources for direct i18next key resolution
const hiMerged: Record<string, any> = { ...hi };
const mrMerged: Record<string, any> = { ...mr };
const enMerged: Record<string, any> = { ...en };

Object.entries(CAFE_TRANSLATIONS).forEach(([key, val]) => {
  hiMerged[key] = val.hi;
  mrMerged[key] = val.mr;
  enMerged[key] = key;
});

export const resources = {
  en: { translation: enMerged },
  hi: { translation: hiMerged },
  mr: { translation: mrMerged },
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

/**
 * Universal text translation engine:
 * Supports namespaced keys ("nav.dashboard"), exact phrases ("Store Profile"),
 * and strips/restores trailing punctuation (*, :, ...) for 100% match rate.
 */
export const translateText = (
  rawText: string | undefined | null,
  forceLang?: LanguageCode
): string => {
  if (!rawText) return '';
  const lang = forceLang || getCurrentLanguageCode();
  if (lang === 'en') return rawText;

  const trimmed = rawText.trim();
  if (!trimmed) return rawText;

  // 1. Check i18next standard lookup first (for dot notation like "common.save" or direct key)
  if (i18n.isInitialized) {
    const direct = i18n.t(trimmed, { lng: lang });
    if (direct && direct !== trimmed && typeof direct === 'string') {
      return direct;
    }
  }

  // 2. Check exact phrase in dictionary
  const exact = CAFE_TRANSLATIONS[trimmed];
  if (exact && exact[lang]) {
    return exact[lang];
  }

  // 3. Check lowercased phrase
  const lower = trimmed.toLowerCase();
  const lowerMatch = CAFE_TRANSLATIONS[lower];
  if (lowerMatch && lowerMatch[lang]) {
    return lowerMatch[lang];
  }

  // 4. Handle trailing punctuation: ' *', '*', ':', '...', etc.
  let suffix = '';
  let core = trimmed;

  if (core.endsWith(' *')) {
    suffix = ' *';
    core = core.slice(0, -2).trim();
  } else if (core.endsWith('*')) {
    suffix = ' *';
    core = core.slice(0, -1).trim();
  } else if (core.endsWith(':')) {
    suffix = ':';
    core = core.slice(0, -1).trim();
  } else if (core.endsWith('...')) {
    suffix = '...';
    core = core.slice(0, -3).trim();
  }

  if (suffix) {
    const coreMatch = CAFE_TRANSLATIONS[core] || CAFE_TRANSLATIONS[core.toLowerCase()];
    if (coreMatch && coreMatch[lang]) {
      return coreMatch[lang] + suffix;
    }
  }

  return rawText;
};

// Global shorthand for imperative code
export const t = translateText;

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

    // First installation: detect device locale via expo-localization
    try {
      const locales = Localization.getLocales();
      const code = locales?.[0]?.languageCode?.toLowerCase();
      let detected: LanguageCode = 'en';
      if (code === 'hi') detected = 'hi';
      else if (code === 'mr') detected = 'mr';

      await AsyncStorage.setItem(LANGUAGE_STORAGE_KEY, detected);
      await i18n.changeLanguage(detected);
      return detected;
    } catch (locErr) {
      console.warn('[i18n] Localization detection warning:', locErr);
    }
  } catch (e) {
    console.warn('[i18n] Failed to load stored language', e);
  }
  return 'en';
};

/**
 * React Hook for any component/screen to re-render automatically on language change
 * and translate both i18n dot-keys and raw English strings.
 */
export const useAppTranslation = () => {
  const { t: i18nTranslate } = useTranslation();
  const [currentLang, setCurrentLang] = useState<LanguageCode>(getCurrentLanguageCode());

  useEffect(() => {
    const handleLangChange = (lng: string) => {
      if (lng === 'en' || lng === 'hi' || lng === 'mr') {
        setCurrentLang(lng);
      }
    };
    i18n.on('languageChanged', handleLangChange);
    return () => {
      i18n.off('languageChanged', handleLangChange);
    };
  }, []);

  const translate = useCallback(
    (textOrKey: string | undefined | null, params?: Record<string, any>): string => {
      if (!textOrKey) return '';
      if (params) {
        // If parameters are provided, delegate to i18n.t
        return String(i18nTranslate(textOrKey, params));
      }
      return translateText(textOrKey, currentLang);
    },
    [currentLang, i18nTranslate]
  );

  return {
    t: translate,
    currentLang,
    languageName: CODE_TO_NAME_MAP[currentLang] || 'English',
    setLanguage: setAppLanguage,
    i18n,
  };
};

export { TrText } from '../components/TrText';
export default i18n;
