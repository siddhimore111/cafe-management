/**
 * Google Translate API & Multi-Language Localization Service
 * Translates UI data and database content into Marathi, Hindi, and English.
 * 
 * Supports:
 * 1. Official Google Cloud Translation API (when API Key is configured in settings or .env)
 * 2. High-performance client-side Google Translate endpoint fallback (works out of the box)
 * 3. Two-tiered persistent caching (In-Memory + LocalStorage) for instant offline response
 * 4. Reactive event dispatching (`google_translation_updated`) for real-time UI re-renders
 */

export type SupportedLanguage = 'English' | 'Hindi' | 'Marathi';

export const GOOGLE_TRANSLATE_API_KEY_STORAGE = 'ajalkar_google_translate_api_key';
export const GOOGLE_TRANSLATE_EVENT = 'google_translation_updated';
const CACHE_KEY_PREFIX = 'ajalkar_gt_cache_';

// Level 1: In-memory cache for ultra-fast synchronous lookups
const memoryCache: Record<string, Record<string, string>> = {
  hi: {},
  mr: {},
  en: {},
};

// Initialize memory cache from localStorage
function initMemoryCache() {
  try {
    ['hi', 'mr'].forEach((lang) => {
      const stored = localStorage.getItem(`${CACHE_KEY_PREFIX}${lang}`);
      if (stored) {
        memoryCache[lang] = JSON.parse(stored);
      }
    });
  } catch (e) {
    console.warn('Failed to load translation cache from localStorage:', e);
  }
}

initMemoryCache();

// Helper to save cache entry
function saveToCache(langCode: 'hi' | 'mr' | 'en', textKey: string, translated: string) {
  if (!memoryCache[langCode]) {
    memoryCache[langCode] = {};
  }
  memoryCache[langCode][textKey] = translated;

  try {
    localStorage.setItem(
      `${CACHE_KEY_PREFIX}${langCode}`,
      JSON.stringify(memoryCache[langCode])
    );
  } catch (e) {
    // If quota exceeded, clear old entries
    console.warn('LocalStorage quota issue saving translation cache:', e);
  }
}

/**
 * Get configured Google Cloud Translation API key from env or localStorage
 */
export function getGoogleTranslateApiKey(): string {
  try {
    const fromStorage = localStorage.getItem(GOOGLE_TRANSLATE_API_KEY_STORAGE);
    if (fromStorage && fromStorage.trim()) {
      return fromStorage.trim();
    }
  } catch {}

  const fromEnv = (import.meta as any).env?.VITE_GOOGLE_TRANSLATE_API_KEY;
  if (fromEnv && typeof fromEnv === 'string' && fromEnv.trim()) {
    return fromEnv.trim();
  }

  return '';
}

/**
 * Store Google Cloud Translation API key in localStorage
 */
export function setGoogleTranslateApiKey(key: string): void {
  try {
    localStorage.setItem(GOOGLE_TRANSLATE_API_KEY_STORAGE, key.trim());
    window.dispatchEvent(new CustomEvent('google_translate_key_changed', { detail: { apiKey: key.trim() } }));
  } catch {}
}

/**
 * Convert app language to standard ISO 639-1 code
 */
export function toLanguageCode(lang: SupportedLanguage | string): 'en' | 'hi' | 'mr' {
  if (lang === 'Hindi' || lang === 'hi') return 'hi';
  if (lang === 'Marathi' || lang === 'mr') return 'mr';
  return 'en';
}

// Queue for active in-flight translation promises to prevent duplicate network calls
const pendingRequests = new Map<string, Promise<string>>();

/**
 * Fetch translation from official Google Cloud Translation REST API
 */
async function fetchViaOfficialApi(text: string, targetCode: string, apiKey: string): Promise<string> {
  const url = `https://translation.googleapis.com/language/translate/v2?key=${encodeURIComponent(apiKey)}`;
  const response = await fetch(url, {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
    },
    body: JSON.stringify({
      q: text,
      target: targetCode,
      format: 'text',
    }),
  });

  if (!response.ok) {
    const errorData = await response.json().catch(() => ({}));
    throw new Error(errorData.error?.message || `Google Translate API HTTP error: ${response.status}`);
  }

  const data = await response.json();
  const result = data?.data?.translations?.[0]?.translatedText;
  if (!result) {
    throw new Error('No translation returned from Google Cloud API');
  }
  return result;
}

/**
 * Fetch translation from Google Translate public endpoint (fallback)
 */
async function fetchViaPublicEndpoint(text: string, targetCode: string): Promise<string> {
  const url = `https://translate.googleapis.com/translate_a/single?client=gtx&sl=auto&tl=${targetCode}&dt=t&q=${encodeURIComponent(
    text
  )}`;

  const response = await fetch(url);
  if (!response.ok) {
    throw new Error(`Google Translate public endpoint error: ${response.status}`);
  }

  const data = await response.json();
  if (Array.isArray(data) && Array.isArray(data[0])) {
    const combined = data[0].map((chunk: any) => chunk[0]).join('');
    if (combined) return combined;
  }

  throw new Error('Malformed response from Google Translate endpoint');
}

/**
 * Translate a single string into the target language using Google Translate
 */
export async function translateWithGoogle(
  text: string | null | undefined,
  targetLang: SupportedLanguage
): Promise<string> {
  if (!text || typeof text !== 'string') return '';
  const trimmed = text.trim();
  if (!trimmed) return '';

  const targetCode = toLanguageCode(targetLang);
  if (targetCode === 'en') {
    return text;
  }

  const cacheKey = trimmed.toLowerCase();

  // 1. Check in-memory / local cache
  if (memoryCache[targetCode] && memoryCache[targetCode][cacheKey]) {
    return memoryCache[targetCode][cacheKey];
  }

  const requestKey = `${targetCode}:${cacheKey}`;

  // 2. Reuse in-flight request if already pending
  if (pendingRequests.has(requestKey)) {
    return pendingRequests.get(requestKey)!;
  }

  const translationPromise = (async () => {
    try {
      const apiKey = getGoogleTranslateApiKey();
      let translated = '';

      if (apiKey) {
        try {
          translated = await fetchViaOfficialApi(trimmed, targetCode, apiKey);
        } catch (apiErr) {
          console.warn('Google Cloud Translation API failed, falling back to public endpoint:', apiErr);
          translated = await fetchViaPublicEndpoint(trimmed, targetCode);
        }
      } else {
        translated = await fetchViaPublicEndpoint(trimmed, targetCode);
      }

      if (translated) {
        saveToCache(targetCode, cacheKey, translated);

        // Notify subscribers that a new translation has been retrieved
        if (typeof window !== 'undefined') {
          window.dispatchEvent(
            new CustomEvent(GOOGLE_TRANSLATE_EVENT, {
              detail: { key: cacheKey, targetLang, translated },
            })
          );
        }

        return translated;
      }
    } catch (err) {
      console.warn(`[GoogleTranslateService] Could not translate "${trimmed}":`, err);
    } finally {
      pendingRequests.delete(requestKey);
    }

    return trimmed;
  })();

  pendingRequests.set(requestKey, translationPromise);
  return translationPromise;
}

/**
 * Batch translate multiple strings efficiently
 */
export async function translateBatchWithGoogle(
  texts: string[],
  targetLang: SupportedLanguage
): Promise<string[]> {
  const targetCode = toLanguageCode(targetLang);
  if (targetCode === 'en') return texts;

  return Promise.all(texts.map((t) => translateWithGoogle(t, targetLang)));
}

/**
 * Synchronous cached lookup. If not in cache, returns text immediately
 * and kicks off a background translation so the next render has it.
 */
export function getCachedGoogleTranslation(
  text: string | null | undefined,
  targetLang: SupportedLanguage
): string {
  if (!text || typeof text !== 'string') return '';
  const trimmed = text.trim();
  if (!trimmed) return '';

  const targetCode = toLanguageCode(targetLang);
  if (targetCode === 'en') return text;

  const cacheKey = trimmed.toLowerCase();

  if (memoryCache[targetCode] && memoryCache[targetCode][cacheKey]) {
    return memoryCache[targetCode][cacheKey];
  }

  // Kick off background fetch so it gets cached and fires event
  translateWithGoogle(trimmed, targetLang).catch(() => {});

  return text;
}

/**
 * Test Google Translate API connection with sample strings
 */
export async function testGoogleTranslateConnection(customApiKey?: string): Promise<{
  success: boolean;
  message: string;
  source: 'official_api' | 'public_endpoint';
  sampleHi?: string;
  sampleMr?: string;
}> {
  const apiKey = (customApiKey !== undefined ? customApiKey : getGoogleTranslateApiKey()).trim();
  const testPhrase = 'Welcome to Ajalkar Cafe & Bistro';

  try {
    let sampleHi = '';
    let sampleMr = '';
    let source: 'official_api' | 'public_endpoint' = 'public_endpoint';

    if (apiKey) {
      try {
        sampleHi = await fetchViaOfficialApi(testPhrase, 'hi', apiKey);
        sampleMr = await fetchViaOfficialApi(testPhrase, 'mr', apiKey);
        source = 'official_api';
      } catch (err: any) {
        console.warn('API Key test failed, testing public endpoint:', err);
        sampleHi = await fetchViaPublicEndpoint(testPhrase, 'hi');
        sampleMr = await fetchViaPublicEndpoint(testPhrase, 'mr');
        source = 'public_endpoint';
      }
    } else {
      sampleHi = await fetchViaPublicEndpoint(testPhrase, 'hi');
      sampleMr = await fetchViaPublicEndpoint(testPhrase, 'mr');
      source = 'public_endpoint';
    }

    return {
      success: true,
      message:
        source === 'official_api'
          ? 'Google Cloud Translation API is connected and verified successfully!'
          : 'Google Translate endpoint is online and functioning smoothly!',
      source,
      sampleHi,
      sampleMr,
    };
  } catch (err: any) {
    return {
      success: false,
      message: err?.message || 'Failed to connect to Google Translate service.',
      source: 'public_endpoint',
    };
  }
}

/**
 * Get statistics about cached translations
 */
export function getTranslationCacheStats(): {
  countHi: number;
  countMr: number;
  total: number;
} {
  const countHi = Object.keys(memoryCache.hi || {}).length;
  const countMr = Object.keys(memoryCache.mr || {}).length;
  return {
    countHi,
    countMr,
    total: countHi + countMr,
  };
}

/**
 * Clear the translation cache
 */
export function clearTranslationCache(): void {
  memoryCache.hi = {};
  memoryCache.mr = {};
  try {
    localStorage.removeItem(`${CACHE_KEY_PREFIX}hi`);
    localStorage.removeItem(`${CACHE_KEY_PREFIX}mr`);
  } catch {}
}
