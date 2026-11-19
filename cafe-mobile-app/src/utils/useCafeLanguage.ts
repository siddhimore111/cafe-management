import { useState, useEffect, useCallback } from 'react';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { cafeAppI18n, CafeLanguage, CafeAppDictionary, tr } from './cafeAppI18n';
import { translateDbText } from './dbTranslate';

export const CAFE_LANGUAGE_KEY = '@cafe_app_language';

export type { CafeLanguage };

let inMemoryLang: CafeLanguage = 'English';
let hasLoaded = false;
const listeners = new Set<(lang: CafeLanguage) => void>();

// Pre-load from storage on app start
AsyncStorage.getItem(CAFE_LANGUAGE_KEY).then((val) => {
  if (val === 'Hindi' || val === 'Marathi' || val === 'English') {
    inMemoryLang = val;
    hasLoaded = true;
    listeners.forEach((cb) => cb(inMemoryLang));
  }
}).catch(() => {});

export async function getStoredCafeLanguage(): Promise<CafeLanguage> {
  if (hasLoaded) return inMemoryLang;
  try {
    const val = await AsyncStorage.getItem(CAFE_LANGUAGE_KEY);
    if (val === 'Hindi' || val === 'Marathi' || val === 'English') {
      inMemoryLang = val;
      hasLoaded = true;
      return val;
    }
  } catch {}
  return inMemoryLang;
}

export function getCachedLanguage(): CafeLanguage {
  return inMemoryLang;
}

export async function setStoredCafeLanguage(lang: CafeLanguage): Promise<void> {
  try {
    inMemoryLang = lang;
    hasLoaded = true;
    await AsyncStorage.setItem(CAFE_LANGUAGE_KEY, lang);
    listeners.forEach((cb) => cb(lang));
  } catch {}
}

export function useCafeLanguage() {
  const [language, setLanguageState] = useState<CafeLanguage>(inMemoryLang);

  useEffect(() => {
    let mounted = true;
    getStoredCafeLanguage().then((l) => {
      if (mounted) setLanguageState(l);
    });

    const handler = (newLang: CafeLanguage) => {
      if (mounted) setLanguageState(newLang);
    };
    listeners.add(handler);
    return () => {
      mounted = false;
      listeners.delete(handler);
    };
  }, []);

  const changeLanguage = useCallback(async (newLang: CafeLanguage) => {
    setLanguageState(newLang);
    await setStoredCafeLanguage(newLang);
  }, []);

  const t: CafeAppDictionary = cafeAppI18n[language] || cafeAppI18n.English;

  const translate = useCallback((text: string | null | undefined, overrideLang?: CafeLanguage): string => {
    return tr(text, overrideLang || language);
  }, [language]);

  const tDb = useCallback((text: string | null | undefined, overrideLang?: CafeLanguage): string => {
    return translateDbText(text, overrideLang || language);
  }, [language]);

  return {
    language,
    setLanguage: changeLanguage,
    changeLanguage,
    t,
    tr: translate,
    tText: translate,
    tDb,
    translate,
  };
}
