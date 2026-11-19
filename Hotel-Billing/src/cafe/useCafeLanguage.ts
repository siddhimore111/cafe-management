import { useState, useEffect, useCallback } from 'react';
import { cafeAppI18n, CafeLanguage, CafeAppDictionary, tr } from './cafeAppI18n';
import { translateDbText } from './dbTranslate';
import { GOOGLE_TRANSLATE_EVENT } from '../services/googleTranslateService';

export const CAFE_LANGUAGE_KEY = 'ajalkar_cafe_language';
export const CAFE_LANGUAGE_EVENT = 'cafe_language_changed';

export function getStoredCafeLanguage(): CafeLanguage {
  try {
    const val = localStorage.getItem(CAFE_LANGUAGE_KEY);
    if (val === 'Hindi' || val === 'Marathi' || val === 'English') {
      return val;
    }
  } catch {}
  return 'English';
}

export function setStoredCafeLanguage(lang: CafeLanguage): void {
  try {
    localStorage.setItem(CAFE_LANGUAGE_KEY, lang);
  } catch {}
  if (typeof window !== 'undefined') {
    window.dispatchEvent(new CustomEvent(CAFE_LANGUAGE_EVENT, { detail: { language: lang } }));
  }
}

export type { CafeLanguage };

export function useCafeLanguage() {
  const [language, setLanguageState] = useState<CafeLanguage>(getStoredCafeLanguage);
  const [, setTick] = useState(0);

  useEffect(() => {
    const handleCustomChange = (e: Event) => {
      const customEvent = e as CustomEvent<{ language?: CafeLanguage }>;
      const nextLang = customEvent.detail?.language || getStoredCafeLanguage();
      if (nextLang === 'Hindi' || nextLang === 'Marathi' || nextLang === 'English') {
        setLanguageState(nextLang);
      }
    };

    const handleStorageChange = (e: StorageEvent) => {
      if (e.key === CAFE_LANGUAGE_KEY && e.newValue) {
        if (e.newValue === 'Hindi' || e.newValue === 'Marathi' || e.newValue === 'English') {
          setLanguageState(e.newValue);
        }
      }
    };

    const handleGoogleUpdate = () => {
      // Re-render when background Google Translate resolves
      setTick((t) => t + 1);
    };

    window.addEventListener(CAFE_LANGUAGE_EVENT, handleCustomChange);
    window.addEventListener('storage', handleStorageChange);
    window.addEventListener(GOOGLE_TRANSLATE_EVENT, handleGoogleUpdate);

    return () => {
      window.removeEventListener(CAFE_LANGUAGE_EVENT, handleCustomChange);
      window.removeEventListener('storage', handleStorageChange);
      window.removeEventListener(GOOGLE_TRANSLATE_EVENT, handleGoogleUpdate);
    };
  }, []);

  const changeLanguage = useCallback((newLang: CafeLanguage) => {
    setStoredCafeLanguage(newLang);
    setLanguageState(newLang);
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
  };
}
