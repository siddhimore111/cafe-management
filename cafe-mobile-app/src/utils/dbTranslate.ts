/**
 * Universal Database & Dynamic Content Translator for Cafe Mobile
 * Powered by local Indian hospitality glossary & dictionary replacer.
 * Translates dish names, categories, notes, table sections, and UI strings into Hindi or Marathi.
 */

export type CafeLanguage = 'English' | 'Hindi' | 'Marathi';

export const FOOD_GLOSSARY: Record<string, { hi: string; mr: string }> = {
  // Categories
  'all': { hi: 'सभी', mr: 'सर्व' },
  'all categories': { hi: 'सभी श्रेणियां', mr: 'सर्व वर्ग' },
  'hot coffee': { hi: 'हॉट कॉफ़ी', mr: 'गरम कॉफी' },
  'cold coffee': { hi: 'कोल्ड कॉफ़ी', mr: 'थंड कॉफी' },
  'coffee': { hi: 'कॉफ़ी', mr: 'कॉफी' },
  'tea': { hi: 'चाय', mr: 'चहा' },
  'chai': { hi: 'चाय', mr: 'चहा' },
  'sides': { hi: 'साइड्स / नाश्ता', mr: 'साइड्स / स्नॅक्स' },
  'sandwich': { hi: 'सैंडविच', mr: 'सँडविच' },
  'sandwiches': { hi: 'सैंडविच', mr: 'सँडविच' },
  'bakery': { hi: 'बेकरी', mr: 'बेकरी' },
  'desserts': { hi: 'मिठाई व डेसर्ट', mr: 'गोड पदार्थ व डेझर्ट' },
  'dessert': { hi: 'डेसर्ट', mr: 'डेझर्ट' },
  'pizza': { hi: 'पिज़्ज़ा', mr: 'पिझ्झा' },
  'pizzas': { hi: 'पिज़्ज़ा', mr: 'पिझ्झा' },
  'pasta': { hi: 'पास्ता', mr: 'पास्ता' },
  'burger': { hi: 'बर्गर', mr: 'बर्गर' },
  'main course': { hi: 'मुख्य भोजन', mr: 'मुख्य जेवण' },
  'beverages': { hi: 'पेय पदार्थ', mr: 'शीतपेये' },
  'drinks': { hi: 'पेय', mr: 'पेये' },
  'shakes': { hi: 'मिल्कशेक', mr: 'मिल्कशेक' },
  'snacks': { hi: 'नाश्ता / स्नैक्स', mr: 'नाश्ता / स्नॅक्स' },
  'starters': { hi: 'स्टार्टर्स', mr: 'स्टार्टर्स' },
  'south indian': { hi: 'साउथ इंडियन', mr: 'दक्षिण भारतीय' },
  'chinese': { hi: 'चाइनीज', mr: 'चायनीज' },
  'thali': { hi: 'थाली भोजन', mr: 'थाळी जेवण' },
  'biryani': { hi: 'बिरयानी', mr: 'बिर्याणी' },
  'ice cream': { hi: 'आइसक्रीम', mr: 'आईस्क्रीम' },
  'combos': { hi: 'कॉम्बो मील', mr: 'कॉम्बो जेवण' },

  // Dishes & Items
  'paneer': { hi: 'पनीर', mr: 'पनीर' },
  'paneer tikka': { hi: 'पनीर टिक्का', mr: 'पनीर टिक्का' },
  'paneer tikka masala': { hi: 'पनीर टिक्का मसाला', mr: 'पनीर टिक्का मसाला' },
  'special paneer tikka masala': { hi: 'स्पेशल पनीर टिक्का मसाला', mr: 'स्पेशल पनीर टिक्का मसाला' },
  'butter chicken': { hi: 'बटर चिकन', mr: 'बटर चिकन' },
  'cappuccino': { hi: 'कैपुचीनो', mr: 'कॅप्युचिनो' },
  'latte': { hi: 'लाते', mr: 'लाते' },
  'espresso': { hi: 'एस्प्रेसो', mr: 'एस्प्रेसो' },
  'americano': { hi: 'अमेरिकानो', mr: 'अमेरिकानो' },
  'mocha': { hi: 'मोका', mr: 'मोका' },
  'masala chai': { hi: 'मसाला चाय', mr: 'मसाला चहा' },
  'ginger chai': { hi: 'अदरक वाली चाय', mr: 'आलं चहा' },
  'green tea': { hi: 'ग्रीन टी', mr: 'ग्रीन टी' },
  'lemon tea': { hi: 'नींबू चाय', mr: 'लिंबू चहा' },
  'cold brew': { hi: 'कोल्ड ब्रू', mr: 'कोल्ड ब्रू' },
  'iced latte': { hi: 'आइस लाते', mr: 'आइस लाते' },
  'veg cheese grilled sandwich': { hi: 'वेज चीज़ ग्रिल्ड सैंडविच', mr: 'व्हेज चीज ग्रिल्ड सँडविच' },
  'french fries': { hi: 'फ्रेंच फ्राइज', mr: 'फ्रेंच फ्राईज' },
  'peri peri fries': { hi: 'पेरी पेरी फ्राइज', mr: 'पेरी पेरी फ्राईज' },
  'garlic bread': { hi: 'गार्लिक ब्रेड', mr: 'गार्लिक ब्रेड' },
  'chocolate brownie': { hi: 'चॉकलेट ब्राउनी', mr: 'चॉकलेट ब्राउनी' },
  'red velvet cake': { hi: 'रेड वेलवेट केक', mr: 'रेड वेलव्हेट केक' },
  'margherita pizza': { hi: 'मार्गराइट पिज़्ज़ा', mr: 'मार्गरिटा पिझ्झा' },
  'farmhouse pizza': { hi: 'फार्महाउस पिज़्ज़ा', mr: 'फार्महाउस पिझ्झा' },
  'white sauce pasta': { hi: 'व्हाइट सॉस पास्ता', mr: 'व्हाईट सॉस पास्ता' },
  'red sauce pasta': { hi: 'रेड सॉस पास्ता', mr: 'रेड सॉस पास्ता' },
  'veg burger': { hi: 'वेज बर्गर', mr: 'व्हेज बर्गर' },
  'crispy chicken burger': { hi: 'क्रिस्पी चिकन बर्गर', mr: 'क्रिस्पी चिकन बर्गर' },
  'dal makhani': { hi: 'दाल मखनी', mr: 'डाळ मखनी' },
  'dal tadka': { hi: 'दाल तड़का', mr: 'डाळ तडका' },
  'butter naan': { hi: 'बटर नान', mr: 'बटर नान' },
  'tandoori roti': { hi: 'तंदूरी रोटी', mr: 'तंदूर रोटी' },
  'jeera rice': { hi: 'जीरा राइस', mr: 'जिरे भात' },
  'veg biryani': { hi: 'वेज बिरयानी', mr: 'व्हेज बिर्याणी' },
  'chicken biryani': { hi: 'चिकन बिरयानी', mr: 'चिकन बिर्याणी' },
  'mango lassi': { hi: 'आम की लस्सी', mr: 'आंबा लस्सी' },
  'sweet lassi': { hi: 'मीठी लस्सी', mr: 'गोड लस्सी' },
  'gulab jamun': { hi: 'गुलाब जामुन', mr: 'गुलाबजाम' },
};

export const WORD_DICT: Record<string, { hi: string; mr: string }> = {
  'special': { hi: 'विशेष', mr: 'खास' },
  'veg': { hi: 'शाकाहारी', mr: 'शाकाहारी' },
  'non-veg': { hi: 'मांसाहारी', mr: 'मांसाहारी' },
  'chicken': { hi: 'चिकन', mr: 'चिकन' },
  'paneer': { hi: 'पनीर', mr: 'पनीर' },
  'cheese': { hi: 'चीज़', mr: 'चीज' },
  'butter': { hi: 'मक्खन', mr: 'लोणी' },
  'spicy': { hi: 'मसालेदार', mr: 'तिखट' },
  'sweet': { hi: 'मीठा', mr: 'गोड' },
  'crispy': { hi: 'कुरकुरा', mr: 'कुरकुरीत' },
  'grilled': { hi: 'ग्रिल्ड', mr: 'ग्रिल्ड' },
  'fried': { hi: 'तला हुआ', mr: 'तळलेले' },
  'roasted': { hi: 'भुना हुआ', mr: 'भाजलेले' },
  'hot': { hi: 'गरम', mr: 'गरम' },
  'cold': { hi: 'ठंडा', mr: 'थंड' },
  'fresh': { hi: 'ताज़ा', mr: 'ताजे' },
  'masala': { hi: 'मसाला', mr: 'मसाला' },
  'sauce': { hi: 'सॉस', mr: 'सॉस' },
  'roll': { hi: 'रोल', mr: 'रोल' },
  'bread': { hi: 'ब्रेड', mr: 'ब्रेड' },
  'rice': { hi: 'चावल', mr: 'भात' },
  'curry': { hi: 'करी / ग्रेवी', mr: 'रस्सा / ग्रेव्ही' },
  'soup': { hi: 'सूप', mr: 'सूप' },
  'salad': { hi: 'सलाद', mr: 'सॅलड' },
  'cake': { hi: 'केक', mr: 'केक' },
  'pie': { hi: 'पाई', mr: 'पाय' },
  'cookie': { hi: 'कुकी', mr: 'कुकी' },
  'shake': { hi: 'शेक', mr: 'शेक' },
  'tea': { hi: 'चाय', mr: 'चहा' },
  'coffee': { hi: 'कॉफ़ी', mr: 'कॉफी' },
  'water': { hi: 'पानी', mr: 'पाणी' },
  'table': { hi: 'टेबल', mr: 'टेबल' },
  'order': { hi: 'ऑर्डर', mr: 'ऑर्डर' },
};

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

export function translateDbText(text: string | null | undefined, targetLang: CafeLanguage = 'English'): string {
  if (!text || typeof text !== 'string') return '';
  if (targetLang === 'English') return text;

  const key = text.trim().toLowerCase();
  if (FOOD_GLOSSARY[key]) {
    return targetLang === 'Hindi' ? FOOD_GLOSSARY[key].hi : FOOD_GLOSSARY[key].mr;
  }

  const fallbackResult = translateSentence(text, targetLang as 'Hindi' | 'Marathi');
  return fallbackResult || text;
}
