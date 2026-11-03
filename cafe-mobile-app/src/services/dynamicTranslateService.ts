import AsyncStorage from '@react-native-async-storage/async-storage';
import axios from 'axios';
import i18n, { getCurrentLanguageCode, LanguageCode, translateText } from '../i18n';

const DYNAMIC_CACHE_STORAGE_KEY = '@cafe_dynamic_translations_v2';

// ----------------------------------------------------------------------
// 1. Pre-seeded Curated Dictionary (0ms, 100% Offline, Exact Cafe Terms)
// ----------------------------------------------------------------------
const STATIC_CAFE_DICTIONARY: Record<string, { hi: string; mr: string }> = {
  // Common Categories
  'all': { hi: 'सभी', mr: 'सर्व' },
  'all items': { hi: 'सभी व्यंजन', mr: 'सर्व पदार्थ' },
  'category': { hi: 'श्रेणी', mr: 'वर्गवारी' },
  'beverages': { hi: 'पेय पदार्थ', mr: 'पेये' },
  'hot drinks': { hi: 'गर्म पेय', mr: 'गरम पेये' },
  'cold drinks': { hi: 'ठंडे पेय', mr: 'थंड पेये' },
  'tea & coffee': { hi: 'चाय और कॉफ़ी', mr: 'चहा आणि कॉफी' },
  'tea': { hi: 'चाय', mr: 'चहा' },
  'coffee': { hi: 'कॉफ़ी', mr: 'कॉफी' },
  'snacks': { hi: 'नाश्ता', mr: 'नाश्ता' },
  'breakfast': { hi: 'सुबह का नाश्ता', mr: 'सकाळचा नाश्ता' },
  'fast food': { hi: 'फास्ट फूड', mr: 'फास्ट फूड' },
  'starters': { hi: 'स्टार्टर्स', mr: 'स्टार्टर्स' },
  'main course': { hi: 'मुख्य भोजन', mr: 'मुख्य जेवण' },
  'desserts': { hi: 'मिठाइयां / डेज़र्ट', mr: 'मिठास / डेझर्ट' },
  'chinese': { hi: 'चाइनीज', mr: 'चायनीज' },
  'south indian': { hi: 'दक्षिण भारतीय', mr: 'दक्षिण भारतीय' },
  'north indian': { hi: 'उत्तर भारतीय', mr: 'उत्तर भारतीय' },
  'combos': { hi: 'कॉम्बो मील', mr: 'कॉम्बो' },
  'soups': { hi: 'सूप', mr: 'सूप' },
  'salads': { hi: 'सलाद', mr: 'सलाड' },
  'pizza': { hi: 'पिज़्ज़ा', mr: 'पिझ्झा' },
  'burger': { hi: 'बर्गर', mr: 'बर्गर' },
  'sandwiches': { hi: 'सैंडविच', mr: 'सँडविच' },
  'sandwich': { hi: 'सैंडविच', mr: 'सँडविच' },
  'pasta': { hi: 'पास्ता', mr: 'पास्ता' },
  'rice': { hi: 'चावल', mr: 'भात' },
  'biryani': { hi: 'बिरयानी', mr: 'बिर्याणी' },
  'noodles': { hi: 'नूडल्स', mr: 'नुडल्स' },
  'maggi': { hi: 'मैगी', mr: 'मॅगी' },
  'shakes': { hi: 'मिल्क शेक्स', mr: 'मिल्क शेक्स' },
  'mocktails': { hi: 'मॉकटेल्स', mr: 'मॉकटेल्स' },
  'ice cream': { hi: 'आइसक्रीम', mr: 'आईस्क्रीम' },
  'breads': { hi: 'रोटी / ब्रेड', mr: 'रोटी / ब्रेड' },

  // Common Dishes / Items
  'cold coffee': { hi: 'कोल्ड कॉफ़ी', mr: 'कोल्ड कॉफी' },
  'hot coffee': { hi: 'हॉट कॉफ़ी', mr: 'गरम कॉफी' },
  'masala chai': { hi: 'मसाला चाय', mr: 'मसाला चहा' },
  'special tea': { hi: 'स्पेशल चाय', mr: 'स्पेशल चहा' },
  'black tea': { hi: 'काली चाय', mr: 'काळी चहा' },
  'green tea': { hi: 'ग्रीन टी', mr: 'ग्रीन टी' },
  'cappuccino': { hi: 'कैपुचीनो', mr: 'कॅप्युचिनो' },
  'espresso': { hi: 'एस्प्रेसो', mr: 'एस्प्रेसो' },
  'latte': { hi: 'लाते कॉफ़ी', mr: 'लाते कॉफी' },
  'veg burger': { hi: 'वेज बर्गर', mr: 'व्हेज बर्गर' },
  'cheese burger': { hi: 'चीज़ बर्गर', mr: 'चीझ बर्गर' },
  'veg grilled sandwich': { hi: 'वेज ग्रिल्ड सैंडविच', mr: 'व्हेज ग्रिल्ड सँडविच' },
  'cheese sandwich': { hi: 'चीज़ सैंडविच', mr: 'चीझ सँडविच' },
  'french fries': { hi: 'फ्रेंच फ्राइज़', mr: 'फ्रेंच फ्राईज' },
  'peri peri fries': { hi: 'पेरी पेरी फ्राइज़', mr: 'पेरी पेरी फ्राईज' },
  'paneer chilli': { hi: 'पनीर चिली', mr: 'पनीर चिली' },
  'veg crispy': { hi: 'वेज क्रिस्पी', mr: 'व्हेज क्रिस्पी' },
  'veg manchurian': { hi: 'वेज मंचूरियन', mr: 'व्हेज मंचुरियन' },
  'hakka noodles': { hi: 'हक्का नूडल्स', mr: 'हक्का नुडल्स' },
  'fried rice': { hi: 'फ्राइड राइस', mr: 'फ्राईड राईस' },
  'margherita pizza': { hi: 'मार्गेरीटा पिज़्ज़ा', mr: 'मार्गेरिटा पिझ्झा' },
  'cheese corn pizza': { hi: 'चीज़ कॉर्न पिज़्ज़ा', mr: 'चीझ कॉर्न पिझ्झा' },
  'paneer butter masala': { hi: 'पनीर बटर मसाला', mr: 'पनीर बटर मसाला' },
  'dal tadka': { hi: 'दाल तड़का', mr: 'डाळ तडका' },
  'jeera rice': { hi: 'जीरा राइस', mr: 'जिरा राईस' },
  'roti': { hi: 'रोटी', mr: 'रोटी' },
  'butter naan': { hi: 'बटर नान', mr: 'बटर नान' },
  'mineral water': { hi: 'मिनरल वाटर', mr: 'पाण्याची बाटली' },

  // Table Statuses & Sections
  'available': { hi: 'खाली (Available)', mr: 'उपलब्ध (Available)' },
  'occupied': { hi: 'व्यस्त (Occupied)', mr: 'व्यस्त (Occupied)' },
  'reserved': { hi: 'आरक्षित (Reserved)', mr: 'राखीव (Reserved)' },
  'billing': { hi: 'बिलिंग जारी', mr: 'बिलिंग सुरू' },
  'cleaning': { hi: 'सफाई जारी', mr: 'स्वच्छता सुरू' },
  'dine_in': { hi: 'डाइन-इन', mr: 'हॉटेलमध्ये बसून' },
  'takeaway': { hi: 'पार्सल', mr: 'पार्सल' },
  'delivery': { hi: 'होम डिलीवरी', mr: 'डिलिव्हरी' },
  'dine in': { hi: 'डाइन-इन', mr: 'हॉटेलमध्ये बसून' },
  'ac hall': { hi: 'एसी हॉल', mr: 'एसी हॉल' },
  'main hall': { hi: 'मुख्य हॉल', mr: 'मुख्य हॉल' },
  'garden': { hi: 'गार्डन', mr: 'गार्डन' },
  'rooftop': { hi: 'रूफटॉप', mr: 'छतावरील / रूफटॉप' },
  'ground floor': { hi: 'ग्राउंड फ्लोर', mr: 'तळमजला' },
  'first floor': { hi: 'पहली मंजिल', mr: 'पहिला मजला' },
  'family section': { hi: 'पारिवारिक कक्ष', mr: 'कौटुंबिक विभाग' },

  // Payment Methods & Statuses
  'cash': { hi: 'नकद (Cash)', mr: 'रोख (Cash)' },
  'cash in till': { hi: 'गल्ले में नकद', mr: 'गल्ल्यातील रोख' },
  'upi': { hi: 'UPI / क्यूआर', mr: 'UPI / क्यूआर' },
  'upi / qr code': { hi: 'UPI / क्यूआर कोड', mr: 'UPI / क्यूआर कोड' },
  'card': { hi: 'कार्ड स्वाइप', mr: 'कार्ड स्वाइप' },
  'card (pos machine)': { hi: 'कार्ड मशीन', mr: 'कार्ड मशीन' },
  'wallet': { hi: 'डिजिटल वॉलेट', mr: 'डिजिटल वॉलेट' },
  'due': { hi: 'खाता / उधारी', mr: 'खाते / उधारी' },
  'paid': { hi: 'भुगतान प्राप्त', mr: 'जमा झाले' },
  'pending': { hi: 'बकाया / प्रतीक्षारत', mr: 'बाकी / प्रलंबित' },
  'refunded': { hi: 'रिफंड किया गया', mr: 'परत केले' },
};

// ----------------------------------------------------------------------
// 2. Memory Cache & Persistence
// ----------------------------------------------------------------------
const memoryCache = new Map<string, string>();
let isCacheLoaded = false;
let pendingSaveTimeout: any = null;

const listeners = new Set<() => void>();

const notifyListeners = () => {
  listeners.forEach((fn) => {
    try {
      fn();
    } catch {}
  });
};

const makeCacheKey = (text: string, lang: LanguageCode): string => {
  return `${lang}:::${text.trim().toLowerCase()}`;
};

/**
 * Load persisted dynamic translations from AsyncStorage into fast memory
 */
export const initDynamicTranslationCache = async (): Promise<void> => {
  if (isCacheLoaded) return;
  try {
    const raw = await AsyncStorage.getItem(DYNAMIC_CACHE_STORAGE_KEY);
    if (raw) {
      const parsed: Record<string, string> = JSON.parse(raw);
      Object.entries(parsed).forEach(([k, v]) => {
        memoryCache.set(k, v);
      });
    }
  } catch (e) {
    console.warn('[DynamicTranslate] Cache load error', e);
  } finally {
    isCacheLoaded = true;
  }
};

// Initial trigger
initDynamicTranslationCache();

const scheduleCacheSave = () => {
  if (pendingSaveTimeout) return;
  pendingSaveTimeout = setTimeout(async () => {
    pendingSaveTimeout = null;
    try {
      const obj: Record<string, string> = {};
      memoryCache.forEach((v, k) => {
        obj[k] = v;
      });
      await AsyncStorage.setItem(DYNAMIC_CACHE_STORAGE_KEY, JSON.stringify(obj));
    } catch (e) {
      console.warn('[DynamicTranslate] Cache save error', e);
    }
  }, 1500);
};

// ----------------------------------------------------------------------
// 3. Free Online Translation Engine (Google Free Endpoint)
// ----------------------------------------------------------------------
const inFlightRequests = new Map<string, Promise<string>>();

/**
 * Translates a single text dynamically for free via Google public translation endpoint
 */
export const fetchFreeOnlineTranslation = async (
  text: string,
  targetLang: 'hi' | 'mr'
): Promise<string> => {
  const clean = text?.trim();
  if (!clean) return '';

  const cacheKey = makeCacheKey(clean, targetLang);

  // Check static dictionary first
  const dictMatch = STATIC_CAFE_DICTIONARY[clean.toLowerCase()];
  if (dictMatch && dictMatch[targetLang]) {
    return dictMatch[targetLang];
  }

  // Check memory cache
  if (memoryCache.has(cacheKey)) {
    return memoryCache.get(cacheKey)!;
  }

  // Check if already in flight
  if (inFlightRequests.has(cacheKey)) {
    return inFlightRequests.get(cacheKey)!;
  }

  const reqPromise = (async () => {
    try {
      const encoded = encodeURIComponent(clean);
      const url = `https://translate.googleapis.com/translate_a/single?client=gtx&sl=auto&tl=${targetLang}&dt=t&q=${encoded}`;

      const res = await axios.get(url, {
        timeout: 4000,
        headers: { 'Accept-Charset': 'utf-8' },
      });

      if (res.data && Array.isArray(res.data) && res.data[0]) {
        const translated = res.data[0].map((item: any) => item[0]).join('');
        if (translated) {
          memoryCache.set(cacheKey, translated);
          scheduleCacheSave();
          notifyListeners();
          return translated;
        }
      }
    } catch {
      // Network error or timeout - gracefully fallback
    } finally {
      inFlightRequests.delete(cacheKey);
    }
    return clean;
  })();

  inFlightRequests.set(cacheKey, reqPromise);
  return reqPromise;
};

/**
 * Prefetch translations for a list of strings (e.g. menu items list or categories)
 * This runs asynchronously in background so when user scrolls, translations are already cached!
 */
export const prefetchDynamicTranslations = async (
  texts: (string | undefined | null)[],
  targetLang?: 'hi' | 'mr'
): Promise<void> => {
  const lang = targetLang || (getCurrentLanguageCode() as 'hi' | 'mr');
  if (lang !== 'hi' && lang !== 'mr') return;

  const validTexts = Array.from(
    new Set(texts.map((t) => t?.trim()).filter((t): t is string => !!t && t.length > 0))
  );

  // Filter only those not yet in dictionary or cache
  const missing = validTexts.filter((t) => {
    const dict = STATIC_CAFE_DICTIONARY[t.toLowerCase()];
    if (dict && dict[lang]) return false;
    const key = makeCacheKey(t, lang);
    return !memoryCache.has(key);
  });

  if (missing.length === 0) return;

  // Process in batches of 4 to prevent rate-limit
  const BATCH_SIZE = 4;
  for (let i = 0; i < missing.length; i += BATCH_SIZE) {
    const chunk = missing.slice(i, i + BATCH_SIZE);
    await Promise.all(chunk.map((item) => fetchFreeOnlineTranslation(item, lang)));
  }
};

/**
 * Synchronous Dynamic Translation Function:
 * - If current language is English, returns original text.
 * - If translated in dictionary or cache, returns instantly (0ms).
 * - If not yet cached, returns original text immediately (no blank UI) AND schedules background translation!
 */
export const getDynamicTranslation = (
  text: string | undefined | null,
  forceLang?: LanguageCode
): string => {
  if (!text) return '';
  const lang: LanguageCode = forceLang || getCurrentLanguageCode();
  if (lang === 'en') return text;

  const clean = text.trim();
  const lower = clean.toLowerCase();

  // 1. Check curated dictionary
  const staticMatch = STATIC_CAFE_DICTIONARY[lower];
  if (staticMatch && staticMatch[lang]) {
    return staticMatch[lang];
  }

  // 1b. Check comprehensive app dictionary
  const appMatch = translateText(clean, lang);
  if (appMatch && appMatch !== clean) {
    return appMatch;
  }

  // 2. Check memory cache
  const cacheKey = makeCacheKey(clean, lang);
  if (memoryCache.has(cacheKey)) {
    return memoryCache.get(cacheKey)!;
  }

  // 3. Not cached yet -> Fire background translation and return original text for now
  fetchFreeOnlineTranslation(clean, lang);
  return clean;
};

// ----------------------------------------------------------------------
// 4. React Hook for React Native Screens
// ----------------------------------------------------------------------
import { useState, useEffect, useCallback } from 'react';

export const useDynamicTranslate = () => {
  const [currentLang, setCurrentLang] = useState<LanguageCode>(getCurrentLanguageCode());
  const [, setTick] = useState(0);

  useEffect(() => {
    const handleLanguageChange = (lng: string) => {
      if (lng === 'hi' || lng === 'mr' || lng === 'en') {
        setCurrentLang(lng);
      }
    };

    i18n.on('languageChanged', handleLanguageChange);

    const updateListener = () => {
      setTick((t) => t + 1);
    };
    listeners.add(updateListener);

    return () => {
      i18n.off('languageChanged', handleLanguageChange);
      listeners.delete(updateListener);
    };
  }, []);

  const dt = useCallback(
    (text: string | undefined | null): string => {
      return getDynamicTranslation(text, currentLang);
    },
    [currentLang]
  );

  const prefetch = useCallback(
    (texts: (string | undefined | null)[]) => {
      if (currentLang === 'hi' || currentLang === 'mr') {
        prefetchDynamicTranslations(texts, currentLang);
      }
    },
    [currentLang]
  );

  return {
    dt,
    prefetch,
    currentLang,
  };
};
