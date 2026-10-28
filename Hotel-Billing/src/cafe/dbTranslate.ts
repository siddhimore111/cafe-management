import { useState, useEffect } from 'react';
import { CafeLanguage, getStoredCafeLanguage, CAFE_LANGUAGE_EVENT } from './useCafeLanguage';
import {
  translateWithGoogle,
  getCachedGoogleTranslation,
  GOOGLE_TRANSLATE_EVENT,
} from '../services/googleTranslateService';

// Comprehensive dictionary for food items, categories, ingredients, table terms & cafe vocabulary
export const FOOD_GLOSSARY: Record<string, { hi: string; mr: string }> = {
  // Categories
  'hot coffee': { hi: 'हॉट कॉफ़ी', mr: 'गरम कॉफी' },
  'cold coffee': { hi: 'कोल्ड कॉफ़ी', mr: 'थंड कॉफी' },
  'coffee': { hi: 'कॉफ़ी', mr: 'कॉफी' },
  'tea': { hi: 'चाय', mr: 'चहा' },
  'chai': { hi: 'चाय', mr: 'चहा' },
  'sides': { hi: 'साइड्स / नाश्ता', mr: 'साइड्स / स्नॅक्स' },
  'sandwich': { hi: 'सैंडविच', mr: 'सँडविच' },
  'bakery': { hi: 'बेकरी', mr: 'बेकरी' },
  'desserts': { hi: 'मिठाई / डेसर्ट', mr: 'गोड पदार्थ / डेझर्ट' },
  'dessert': { hi: 'डेसर्ट', mr: 'डेझर्ट' },
  'pizza': { hi: 'पिज़्ज़ा', mr: 'पिझ्झा' },
  'main course': { hi: 'मुख्य भोजन', mr: 'मुख्य जेवण' },
  'beverages': { hi: 'पेय पदार्थ', mr: 'शीतपेये' },
  'shakes': { hi: 'मिल्कशेक', mr: 'मिल्कशेक' },
  'snacks': { hi: 'स्नैक्स', mr: 'नाश्ता' },
  'burger': { hi: 'बर्गर', mr: 'बर्गर' },
  'pasta': { hi: 'पास्ता', mr: 'पास्ता' },
  'starters': { hi: 'स्टार्टर्स', mr: 'स्टार्टर्स' },
  'mocktails': { hi: 'मॉकटेल', mr: 'मॉकटेल' },
  'smoothies': { hi: 'स्मूदी', mr: 'स्मूदी' },

  // Famous / Standard Menu Items
  'artisan cappuccino': { hi: 'कारीगर कैपुचीनो', mr: 'आर्टिसन कॅपुचिनो' },
  'cappuccino': { hi: 'कैपुचीनो', mr: 'कॅपुचिनो' },
  'hazelnut cold coffee': { hi: 'हेज़लनट कोल्ड कॉफ़ी', mr: 'हेझलनट कोल्ड कॉफी' },
  'peri peri french fries': { hi: 'पेरी पेरी फ्रेंच फ्राइज़', mr: 'पेरी पेरी फ्रेंच फ्राईज' },
  'french fries': { hi: 'फ्रेंच फ्राइज़', mr: 'फ्रेंच फ्राईज' },
  'paneer tikka sandwich': { hi: 'पनीर टिक्का सैंडविच', mr: 'पनीर टिक्का सँडविच' },
  'butter croissant': { hi: 'बटर क्रोइसैंट', mr: 'बटर क्रोइसाँ' },
  'cold brew': { hi: 'कोल्ड ब्रू कॉफ़ी', mr: 'कोल्ड ब्रू कॉफी' },
  'chocolate brownie': { hi: 'चॉकलेट ब्राउनी', mr: 'चॉकलेट ब्राउनी' },
  'farmhouse pizza': { hi: 'फार्महाउस पिज़्ज़ा', mr: 'फार्महाउस पिझ्झा' },
  'creamy alfredo pasta': { hi: 'क्रीमी अल्फ्रेडो पास्ता', mr: 'क्रीमी अल्फ्रेडो पास्ता' },
  'iced caramel macchiato': { hi: 'आइस्ड कारमेल मैकियाटो', mr: 'आईस्ड कारमेल मॅकिआटो' },
  'masala chai': { hi: 'मसाला चाय', mr: 'मसाला चहा' },
  'espresso': { hi: 'एस्प्रेसो', mr: 'एस्प्रेसो' },
  'cafe latte': { hi: 'कैफे लाट्टे', mr: 'कॅफे लाट्टे' },
  'latte': { hi: 'लाट्टे', mr: 'लाट्टे' },
  'americano': { hi: 'अमेरिकानो', mr: 'अमेरिकानो' },
  'flat white': { hi: 'फ्लैट व्हाइट', mr: 'फ्लॅट व्हाईट' },
  'hot chocolate': { hi: 'हॉट चॉकलेट', mr: 'गरम चॉकलेट' },
  'green tea': { hi: 'ग्रीन टी', mr: 'ग्रीन टी' },
  'lemon ice tea': { hi: 'लेमन आइस टी', mr: 'लिंबू आईस टी' },
  'veg cheese burger': { hi: 'वेज चीज़ बर्गर', mr: 'व्हेज चीज बर्गर' },
  'garlic bread': { hi: 'गार्लिक ब्रेड', mr: 'गार्लिक ब्रेड' },
  'margherita pizza': { hi: 'मार्गेरीटा पिज़्ज़ा', mr: 'मार्गेरिटा पिझ्झा' },
  'paneer pizza': { hi: 'पनीर पिज़्ज़ा', mr: 'पनीर पिझ्झा' },
  'cheese grilled sandwich': { hi: 'चीज़ ग्रिल्ड सैंडविच', mr: 'चीज ग्रिल्ड सँडविच' },
  'veg club sandwich': { hi: 'वेज क्लब सैंडविच', mr: 'व्हेज क्लब सँडविच' },
  'veg nuggets': { hi: 'वेज नगेट्स', mr: 'व्हेज नगेट्स' },
  'veg momos': { hi: 'वेज मोमोज़', mr: 'व्हेज मोमोज' },
  'spring roll': { hi: 'स्प्रिंग रोल', mr: 'स्प्रिंग रोल' },
  'paneer wrap': { hi: 'पनीर रैप', mr: 'पनीर रॅप' },
  'red velvet cake': { hi: 'रेड वेलवेट केक', mr: 'रेड वेल्व्हेट केक' },
  'chocochip cookie': { hi: 'चोकोचिप कुकी', mr: 'चोकोचिप कुकी' },

  // Statuses & Table Terms
  'dine_in': { hi: 'डाइन-इन', mr: 'डाईन-इन' },
  'dine in': { hi: 'डाइन-इन', mr: 'डाईन-इन' },
  'takeaway': { hi: 'टेकअवे / पार्सल', mr: 'टेकअवे / पार्सल' },
  'delivery': { hi: 'होम डिलीवरी', mr: 'होम डिलिव्हरी' },
  'available': { hi: 'उपलब्ध', mr: 'उपलब्ध' },
  'occupied': { hi: 'बैठे हुए / व्यस्त', mr: 'आरक्षित / व्यस्त' },
  'billed': { hi: 'बिल बन गया', mr: 'बिल तयार' },
  'billing': { hi: 'बिलिंग जारी', mr: 'बिलिंग सुरू' },
  'reserved': { hi: 'आरक्षित', mr: 'राखीव' },
  'cleaning': { hi: 'सफाई जारी', mr: 'स्वच्छता सुरू' },
  'out of service': { hi: 'सेवा से बाहर', mr: 'सेवेबाहेर' },
  'completed': { hi: 'संपन्न', mr: 'पूर्ण झाले' },
  'served': { hi: 'परोसा गया', mr: 'सर्व्ह केले' },
  'preparing': { hi: 'बन रहा है', mr: 'तयार होत आहे' },
  'ready': { hi: 'तैयार है', mr: 'तयार आहे' },
  'pending': { hi: 'लंबित', mr: 'प्रलंबित' },
  'paid': { hi: 'भुगतान हुआ', mr: 'भरणा झाला' },
  'unpaid': { hi: 'बकाया', mr: 'थकीत' },
  'cash': { hi: 'नकद', mr: 'रोख' },
  'card': { hi: 'कार्ड', mr: 'कार्ड' },
  'upi': { hi: 'यूपीआई', mr: 'यूपीआय' },
  'online': { hi: 'ऑनलाइन', mr: 'ऑनलाइन' },
  'main hall': { hi: 'मुख्य हॉल', mr: 'मुख्य हॉल' },
  'terrace': { hi: 'टेरेस / छत', mr: 'टेरेस' },
  'ac section': { hi: 'एसी सेक्शन', mr: 'एसी विभाग' },
  'balcony': { hi: 'बालकनी', mr: 'बाल्कनी' },
  'garden': { hi: 'बगीचा', mr: 'गार्डन / बाग' },
};

// Common word substitutions for descriptions & sentences
const WORD_DICT: Record<string, { hi: string; mr: string }> = {
  'fresh': { hi: 'ताज़ा', mr: 'ताजे' },
  'freshly': { hi: 'ताज़ा', mr: 'ताजे' },
  'baked': { hi: 'बेक किया हुआ', mr: 'बेक केलेले' },
  'daily': { hi: 'रोज़ाना', mr: 'दररोज' },
  'crispy': { hi: 'कुरकुरा', mr: 'कुरकुरीत' },
  'salted': { hi: 'नमकीन', mr: 'खारट' },
  'with': { hi: 'के साथ', mr: 'सह' },
  'and': { hi: 'और', mr: 'आणि' },
  'hot': { hi: 'गर्म', mr: 'गरम' },
  'cold': { hi: 'ठंडा', mr: 'थंड' },
  'spicy': { hi: 'मसालेदार', mr: 'तिखट' },
  'sweet': { hi: 'मीठा', mr: 'गोड' },
  'rich': { hi: 'गाढ़ा और स्वादिष्ट', mr: 'घट्ट आणि स्वादिष्ट' },
  'creamy': { hi: 'मलाईदार', mr: 'क्रीमी' },
  'sauce': { hi: 'सॉस', mr: 'सॉस' },
  'cheese': { hi: 'चीज़', mr: 'चीज' },
  'crust': { hi: 'क्रस्ट', mr: 'क्रस्ट' },
  'espresso': { hi: 'एस्प्रेसो', mr: 'एस्प्रेसो' },
  'milk': { hi: 'दूध', mr: 'दूध' },
  'chocolate': { hi: 'चॉकलेट', mr: 'चॉकलेट' },
  'syrup': { hi: 'सिरप', mr: 'सिरप' },
  'special': { hi: 'विशेष', mr: 'खास' },
  'toast': { hi: 'टोस्ट', mr: 'टोस्ट' },
  'artisan': { hi: 'कारीगर', mr: 'आर्टिसन' },
  'sourdough': { hi: 'खट्टा आटा ब्रेड', mr: 'सोर्डो ब्रेड' },
  'charcoal': { hi: 'तंदूरी / चारकोल', mr: 'तंदूर / चारकोल' },
  'grilled': { hi: 'ग्रिल्ड', mr: 'ग्रिल्ड' },
  'table': { hi: 'टेबल', mr: 'टेबल' },
  'near': { hi: 'के पास', mr: 'जवळ' },
  'window': { hi: 'खिड़की', mr: 'खिडकी' },
};

// Memory Cache for dynamic translated items
const TRANSLATION_CACHE = new Map<string, { hi: string; mr: string }>();

// Simple client-side transliteration & word replacer for phrases
function translateSentence(text: string, lang: 'Hindi' | 'Marathi'): string {
  const words = text.split(/(\s+|,|\.|\/|-|\(|\))/);
  const translated = words.map((w) => {
    const clean = w.trim().toLowerCase();
    if (!clean) return w;
    if (WORD_DICT[clean]) {
      return lang === 'Hindi' ? WORD_DICT[clean].hi : WORD_DICT[clean].mr;
    }
    if (FOOD_GLOSSARY[clean]) {
      return lang === 'Hindi' ? FOOD_GLOSSARY[clean].hi : FOOD_GLOSSARY[clean].mr;
    }
    return w;
  });
  return translated.join('');
}

/**
 * Universal Database & Dynamic Content Translator
 * Powered by Local Hospitality Glossary + Google Translate API
 * Translates any dish name, category, note, table name, or UI string in real time.
 */
export function translateDbText(text: string | null | undefined, targetLang?: CafeLanguage): string {
  if (!text || typeof text !== 'string') return '';
  const lang = targetLang || getStoredCafeLanguage();
  if (lang === 'English') return text;

  const key = text.trim().toLowerCase();

  // 1. Level-1: Direct Zero-Latency Glossary Match
  if (FOOD_GLOSSARY[key]) {
    return lang === 'Hindi' ? FOOD_GLOSSARY[key].hi : FOOD_GLOSSARY[key].mr;
  }

  // 2. Level-2: In-Memory / LocalStorage Google Translation Cache Match
  const cachedGoogle = getCachedGoogleTranslation(text, lang);
  if (cachedGoogle && cachedGoogle.toLowerCase() !== key) {
    return cachedGoogle;
  }

  // 3. Level-3: Fallback sentence/phrase dictionary while Google Translate runs in background
  const fallbackResult = translateSentence(text, lang as 'Hindi' | 'Marathi');
  return fallbackResult || text;
}

/**
 * Async Google Translate function for explicit async operations (e.g. exporting reports or prefetching)
 */
export async function translateDbTextAsync(
  text: string | null | undefined,
  targetLang?: CafeLanguage
): Promise<string> {
  if (!text || typeof text !== 'string') return '';
  const lang = targetLang || getStoredCafeLanguage();
  if (lang === 'English') return text;

  const key = text.trim().toLowerCase();
  if (FOOD_GLOSSARY[key]) {
    return lang === 'Hindi' ? FOOD_GLOSSARY[key].hi : FOOD_GLOSSARY[key].mr;
  }

  return translateWithGoogle(text, lang);
}

/**
 * React Hook for components that need automatic re-render when language changes
 * or when new Google Translate API translations arrive in the background.
 */
export function useDbTranslation() {
  const [lang, setLang] = useState<CafeLanguage>(getStoredCafeLanguage);
  const [, setTick] = useState(0);

  useEffect(() => {
    const handleLangChange = (e: Event) => {
      const customEvent = e as CustomEvent<{ language?: CafeLanguage }>;
      const nextLang = customEvent.detail?.language || getStoredCafeLanguage();
      setLang(nextLang);
    };

    const handleGoogleUpdate = () => {
      // Re-render when background Google Translate resolves
      setTick((prev) => prev + 1);
    };

    window.addEventListener(CAFE_LANGUAGE_EVENT, handleLangChange);
    window.addEventListener(GOOGLE_TRANSLATE_EVENT, handleGoogleUpdate);

    return () => {
      window.removeEventListener(CAFE_LANGUAGE_EVENT, handleLangChange);
      window.removeEventListener(GOOGLE_TRANSLATE_EVENT, handleGoogleUpdate);
    };
  }, []);

  return {
    lang,
    tDb: (text: string | null | undefined) => translateDbText(text, lang),
    tDbAsync: (text: string | null | undefined) => translateDbTextAsync(text, lang),
  };
}
