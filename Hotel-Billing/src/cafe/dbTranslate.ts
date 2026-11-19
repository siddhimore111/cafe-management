import { useState, useEffect } from 'react';
import { CafeLanguage, getStoredCafeLanguage, CAFE_LANGUAGE_EVENT } from './useCafeLanguage';
import {
  translateWithGoogle,
  getCachedGoogleTranslation,
  GOOGLE_TRANSLATE_EVENT,
} from '../services/googleTranslateService';

// Comprehensive Indian Cafe, Restaurant, Bakery & POS Terminology Glossary
export const FOOD_GLOSSARY: Record<string, { hi: string; mr: string }> = {
  // --- Categories ---
  'all': { hi: 'सभी', mr: 'सर्व' },
  'all categories': { hi: 'सभी श्रेणियां', mr: 'सर्व वर्ग' },
  'coffee': { hi: 'कॉफ़ी', mr: 'कॉफी' },
  'tea & beverages': { hi: 'चाय व पेय पदार्थ', mr: 'चहा आणि शीतपेये' },
  'sandwiches & burgers': { hi: 'सैंडविच व बर्गर', mr: 'सँडविच आणि बर्गर' },
  'sides & snacks': { hi: 'साइड्स व स्नैक्स', mr: 'साइड्स आणि स्नॅक्स' },
  'pizzas & pastas': { hi: 'पिज़्ज़ा व पास्ता', mr: 'पिझ्झा आणि पास्ता' },
  'bakery & pastries': { hi: 'बेकरी व पेस्ट्री', mr: 'बेकरी आणि पेस्ट्री' },
  'hot coffee': { hi: 'कॉफ़ी', mr: 'कॉफी' },
  'cold coffee': { hi: 'कॉफ़ी', mr: 'कॉफी' },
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
  'pastas': { hi: 'पास्ता', mr: 'पास्ता' },
  'burger': { hi: 'बर्गर', mr: 'बर्गर' },
  'burgers': { hi: 'बर्गर', mr: 'बर्गर' },
  'main course': { hi: 'मुख्य भोजन', mr: 'मुख्य जेवण' },
  'beverages': { hi: 'पेय पदार्थ', mr: 'शीतपेये' },
  'drinks': { hi: 'पेय', mr: 'पेये' },
  'shakes': { hi: 'मिल्कशेक', mr: 'मिल्कशेक' },
  'milkshakes': { hi: 'मिल्कशेक', mr: 'मिल्कशेक' },
  'smoothies': { hi: 'स्मूदी', mr: 'स्मूदी' },
  'mocktails': { hi: 'मॉकटेल', mr: 'मॉकटेल' },
  'snacks': { hi: 'नाश्ता / स्नैक्स', mr: 'नाश्ता / स्नॅक्स' },
  'starters': { hi: 'स्टार्टर्स', mr: 'स्टार्टर्स' },
  'south indian': { hi: 'साउथ इंडियन', mr: 'दक्षिण भारतीय' },
  'chinese': { hi: 'चाइनीज', mr: 'चायनीज' },
  'thali': { hi: 'थाली भोजन', mr: 'थाळी जेवण' },
  'biryani': { hi: 'बिरयानी', mr: 'बिर्याणी' },
  'rice & noodles': { hi: 'चावल और नूडल्स', mr: 'भात आणि नूडल्स' },
  'breads': { hi: 'रोटी व नान', mr: 'रोटी व नान' },
  'ice cream': { hi: 'आइसक्रीम', mr: 'आईस्क्रीम' },
  'ice creams': { hi: 'आइसक्रीम', mr: 'आईस्क्रीम' },
  'soups': { hi: 'सूप', mr: 'सूप' },
  'salads': { hi: 'सलाद', mr: 'सॅलड' },
  'combos': { hi: 'कॉम्बो मील', mr: 'कॉम्बो जेवण' },

  // --- Hot Beverages & Coffee ---
  'espresso': { hi: 'एस्प्रेसो कॉफ़ी', mr: 'एस्प्रेसो कॉफी' },
  'americano': { hi: 'अमेरिकानो', mr: 'अमेरिकानो' },
  'cappuccino': { hi: 'कैपुचीनो', mr: 'कॅपुचिनो' },
  'artisan cappuccino': { hi: 'कारीगर कैपुचीनो', mr: 'आर्टिसन कॅपुचिनो' },
  'cafe latte': { hi: 'कैफे लाट्टे', mr: 'कॅफे लाट्टे' },
  'latte': { hi: 'लाट्टे', mr: 'लाट्टे' },
  'flat white': { hi: 'फ्लैट व्हाइट', mr: 'फ्लॅट व्हाईट' },
  'cafe mocha': { hi: 'कैफे मोका', mr: 'कॅफे मोका' },
  'hot chocolate': { hi: 'हॉट चॉकलेट', mr: 'गरम चॉकलेट' },
  'irish coffee': { hi: 'आयरिश कॉफ़ी', mr: 'आयरिश कॉफी' },
  'caramel macchiato': { hi: 'कारमेल मैकियाटो', mr: 'कारमेल मॅकिआटो' },
  'iced caramel macchiato': { hi: 'आइस्ड कारमेल मैकियाटो', mr: 'आईस्ड कारमेल मॅकिआटो' },
  'filter coffee': { hi: 'फ़िल्टर कॉफ़ी', mr: 'फिल्टर कॉफी' },
  'south indian filter coffee': { hi: 'दक्षिण भारतीय फ़िल्टर कॉफ़ी', mr: 'दक्षिण भारतीय फिल्टर कॉफी' },
  'masala chai': { hi: 'मसाला चाय', mr: 'मसाला चहा' },
  'adrak chai': { hi: 'अदरक चाय', mr: 'आले चहा' },
  'ginger tea': { hi: 'अदरक चाय', mr: 'आले चहा' },
  'elaichi chai': { hi: 'इलायची चाय', mr: 'वेलची चहा' },
  'cardamom tea': { hi: 'इलायची चाय', mr: 'वेलची चहा' },
  'green tea': { hi: 'ग्रीन टी', mr: 'ग्रीन टी' },
  'lemon tea': { hi: 'लेमन टी', mr: 'लिंबू चहा' },
  'black tea': { hi: 'ब्लैक टी', mr: 'काळी चहा' },
  'hot milk': { hi: 'गर्म दूध', mr: 'गरम दूध' },
  'turmeric milk': { hi: 'हल्दी दूध', mr: 'हळद दूध' },

  // --- Cold Beverages, Shakes & Coolers ---
  'cold brew': { hi: 'कोल्ड ब्रू कॉफ़ी', mr: 'कोल्ड ब्रू कॉफी' },
  'hazelnut cold coffee': { hi: 'हेज़लनट कोल्ड कॉफ़ी', mr: 'हेझलनट कोल्ड कॉफी' },
  'thick cold coffee': { hi: 'गाढ़ा कोल्ड कॉफ़ी', mr: 'घट्ट कोल्ड कॉफी' },
  'cold coffee with ice cream': { hi: 'आइसक्रीम कोल्ड कॉफ़ी', mr: 'आईस्क्रीम कोल्ड कॉफी' },
  'chocolate milkshake': { hi: 'चॉकलेट मिल्कशेक', mr: 'चॉकलेट मिल्कशेक' },
  'mango milkshake': { hi: 'मैंगो मिल्कशेक', mr: 'आंबा मिल्कशेक' },
  'strawberry milkshake': { hi: 'स्ट्रॉबेरी मिल्कशेक', mr: 'स्ट्रॉबेरी मिल्कशेक' },
  'oreo milkshake': { hi: 'ओरियो मिल्कशेक', mr: 'ओरियो मिल्कशेक' },
  'kitkat milkshake': { hi: 'किट-कैट मिल्कशेक', mr: 'किट-कॅट मिल्कशेक' },
  'vanilla milkshake': { hi: 'वैनिला मिल्कशेक', mr: 'व्हॅनिला मिल्कशेक' },
  'badam milk': { hi: 'बादाम शेक / दूध', mr: 'बदाम दूध' },
  'cold badam milk': { hi: 'ठंडा बादाम दूध', mr: 'थंड बदाम दूध' },
  'sweet lassi': { hi: 'मीठी लस्सी', mr: 'गोड लस्सी' },
  'mango lassi': { hi: 'मैंगो लस्सी', mr: 'आंबा लस्सी' },
  'buttermilk': { hi: 'छाछ / मट्ठा', mr: 'ताक' },
  'chaas': { hi: 'मसाला छाछ', mr: 'मसाला ताक' },
  'lemon iced tea': { hi: 'लेमन आइस टी', mr: 'लिंबू आईस टी' },
  'peach iced tea': { hi: 'पीच आइस टी', mr: 'पीच आईस टी' },
  'fresh lime soda': { hi: 'फ्रेश लाइम सोडा', mr: 'ताजे लिंबू सोडा' },
  'nimbu soda': { hi: 'नींबू सोडा', mr: 'लिंबू सोडा' },
  'virgin mojito': { hi: 'वर्जिन मोजितो', mr: 'व्हर्जिन मोहीतो' },
  'blue lagoon': { hi: 'ब्लू लगून मॉकटेल', mr: 'ब्लू लगून मॉकटेल' },
  'mineral water': { hi: 'मिनरल वाटर', mr: 'पाण्याची बाटली' },

  // --- Breakfast & Snacks ---
  'samosa': { hi: 'समोसा', mr: 'समोसा' },
  'samosa pav': { hi: 'समोसा पाव', mr: 'समोसा पाव' },
  'vada pav': { hi: 'वड़ा पाव', mr: 'वडा पाव' },
  'pav bhaji': { hi: 'पाव भाजी', mr: 'पाव भाजी' },
  'cheese pav bhaji': { hi: 'चीज़ पाव भाजी', mr: 'चीज पाव भाजी' },
  'extra pav': { hi: 'अतिरिक्त पाव', mr: 'जादा पाव' },
  'misal pav': { hi: 'मिसळ पाव', mr: 'मिसळ पाव' },
  'bun maska': { hi: 'बन मस्का', mr: 'बन मस्का' },
  'bun maska jam': { hi: 'बन मस्का जैम', mr: 'बन मस्का जॅम' },
  'poha': { hi: 'कांदा पोहा', mr: 'कांदे पोहे' },
  'upma': { hi: 'उपमा', mr: 'उपमा' },
  'sheera': { hi: 'शीरा / हलवा', mr: 'शिरा' },
  'french fries': { hi: 'फ्रेंच फ्राइज़', mr: 'फ्रेंच फ्राईज' },
  'peri peri french fries': { hi: 'पेरी पेरी फ्रेंच फ्राइज़', mr: 'पेरी पेरी फ्रेंच फ्राईज' },
  'peri peri fries': { hi: 'पेरी पेरी फ्राइज़', mr: 'पेरी पेरी फ्राईज' },
  'cheese fries': { hi: 'चीज़ फ्राइज़', mr: 'चीज फ्राईज' },
  'veg nuggets': { hi: 'वेज नगेट्स', mr: 'व्हेज नगेट्स' },
  'cheese corn balls': { hi: 'चीज़ कॉर्न बॉल्स', mr: 'चीज कॉर्न बॉल्स' },
  'spring roll': { hi: 'स्प्रिंग रोल', mr: 'स्प्रिंग रोल' },
  'veg momos': { hi: 'वेज मोमोज़', mr: 'व्हेज मोमोज' },
  'fried momos': { hi: 'फ्राइड मोमोज़', mr: 'तळलेले मोमोज' },
  'steamed momos': { hi: 'स्टीम्ड मोमोज़', mr: 'उकडलेले मोमोज' },
  'paneer momos': { hi: 'पनीर मोमोज़', mr: 'पनीर मोमोज' },
  'garlic bread': { hi: 'गार्लिक ब्रेड', mr: 'गार्लिक ब्रेड' },
  'cheese garlic bread': { hi: 'चीज़ गार्लिक ब्रेड', mr: 'चीज गार्लिक ब्रेड' },
  'chilli garlic toast': { hi: 'चिली गार्लिक टोस्ट', mr: 'चिली गार्लिक टोस्ट' },
  'butter toast': { hi: 'बटर टोस्ट', mr: 'बटर टोस्ट' },
  'bread butter': { hi: 'ब्रेड बटर', mr: 'ब्रेड बटर' },

  // --- South Indian ---
  'idli': { hi: 'इडली सांबर', mr: 'इडली सांबार' },
  'idli sambar': { hi: 'इडली सांबर', mr: 'इडली सांबार' },
  'medu vada': { hi: 'मेदू वड़ा सांबर', mr: 'मेदू वडा सांबार' },
  'vada sambar': { hi: 'वड़ा सांबर', mr: 'वडा सांबार' },
  'idli vada mix': { hi: 'इडली वड़ा मिक्स', mr: 'इडली वडा एकत्र' },
  'plain dosa': { hi: 'सादा डोसा', mr: 'साधा डोसा' },
  'masala dosa': { hi: 'मसाला डोसा', mr: 'मसाला डोसा' },
  'butter masala dosa': { hi: 'बटर मसाला डोसा', mr: 'बटर मसाला डोसा' },
  'cheese masala dosa': { hi: 'चीज़ मसाला डोसा', mr: 'चीज मसाला डोसा' },
  'paneer masala dosa': { hi: 'पनीर मसाला डोसा', mr: 'पनीर मसाला डोसा' },
  'mysore masala dosa': { hi: 'मैसूर मसाला डोसा', mr: 'म्हैसूर मसाला डोसा' },
  'onion uttappam': { hi: 'प्याज उत्तपम', mr: 'कांदा उत्तप्पा' },
  'tomato uttappam': { hi: 'टमाटर उत्तपम', mr: 'टोमॅटो उत्तप्पा' },
  'mix veg uttappam': { hi: 'मिक्स वेज उत्तपम', mr: 'मिश्र भाजी उत्तप्पा' },

  // --- Sandwiches & Burgers ---
  'veg sandwich': { hi: 'वेज सैंडविच', mr: 'व्हेज सँडविच' },
  'veg grilled sandwich': { hi: 'वेज ग्रिल्ड सैंडविच', mr: 'व्हेज ग्रिल्ड सँडविच' },
  'cheese grilled sandwich': { hi: 'चीज़ ग्रिल्ड सैंडविच', mr: 'चीज ग्रिल्ड सँडविच' },
  'veg cheese grilled sandwich': { hi: 'वेज चीज़ ग्रिल्ड सैंडविच', mr: 'व्हेज चीज ग्रिल्ड सँडविच' },
  'paneer tikka sandwich': { hi: 'पनीर टिक्का सैंडविच', mr: 'पनीर टिक्का सँडविच' },
  'corn cheese sandwich': { hi: 'कॉर्न चीज़ सैंडविच', mr: 'कॉर्न चीज सँडविच' },
  'bombay masala sandwich': { hi: 'बॉम्बे मसाला सैंडविच', mr: 'बॉम्बे मसाला सँडविच' },
  'veg club sandwich': { hi: 'वेज क्लब सैंडविच', mr: 'व्हेज क्लब सँडविच' },
  'veg burger': { hi: 'वेज बर्गर', mr: 'व्हेज बर्गर' },
  'veg cheese burger': { hi: 'वेज चीज़ बर्गर', mr: 'व्हेज चीज बर्गर' },
  'paneer burger': { hi: 'पनीर बर्गर', mr: 'पनीर बर्गर' },
  'crispy veg burger': { hi: 'कुरकुरा वेज बर्गर', mr: 'कुरकुरीत व्हेज बर्गर' },
  'veg wrap': { hi: 'वेज रैप', mr: 'व्हेज रॅप' },
  'paneer wrap': { hi: 'पनीर रैप', mr: 'पनीर रॅप' },
  'paneer kathi roll': { hi: 'पनीर काठी रोल', mr: 'पनीर काठी रोल' },

  // --- Pizzas & Pastas ---
  'margherita pizza': { hi: 'मार्गेरीटा पिज़्ज़ा', mr: 'मार्गेरिटा पिझ्झा' },
  'cheese pizza': { hi: 'चीज़ पिज़्ज़ा', mr: 'चीज पिझ्झा' },
  'farmhouse pizza': { hi: 'फार्महाउस पिज़्ज़ा', mr: 'फार्महाउस पिझ्झा' },
  'paneer pizza': { hi: 'पनीर पिज़्ज़ा', mr: 'पनीर पिझ्झा' },
  'paneer tikka pizza': { hi: 'पनीर टिक्का पिज़्ज़ा', mr: 'पनीर टिक्का पिझ्झा' },
  'corn cheese pizza': { hi: 'कॉर्न चीज़ पिज़्ज़ा', mr: 'कॉर्न चीज पिझ्झा' },
  'peri peri pizza': { hi: 'पेरी पेरी पिज़्ज़ा', mr: 'पेरी पेरी पिझ्झा' },
  'creamy alfredo pasta': { hi: 'क्रीमी अल्फ्रेडो पास्ता', mr: 'क्रीमी अल्फ्रेडो पास्ता' },
  'white sauce pasta': { hi: 'व्हाइट सॉस पास्ता', mr: 'व्हाईट सॉस पास्ता' },
  'red sauce pasta': { hi: 'रेड सॉस पास्ता', mr: 'रेड सॉस पास्ता' },
  'arrabbiata pasta': { hi: 'अराबीआटा पास्ता', mr: 'अराबियाटा पास्ता' },
  'pink sauce pasta': { hi: 'पिंक सॉस पास्ता', mr: 'पिंक सॉस पास्ता' },
  'cheese macaroni': { hi: 'चीज़ मैकरोनी', mr: 'चीज मॅकरोनी' },

  // --- Chinese & Starters ---
  'veg hakka noodles': { hi: 'वेज हक्का नूडल्स', mr: 'व्हेज हक्का नूडल्स' },
  'schezwan noodles': { hi: 'शेज़वान नूडल्स', mr: 'शेझवान नूडल्स' },
  'veg fried rice': { hi: 'वेज फ्राइड राइस', mr: 'व्हेज फ्राईड राईस' },
  'schezwan fried rice': { hi: 'शेज़वान फ्राइड राइस', mr: 'शेझवान फ्राईड राईस' },
  'veg manchurian': { hi: 'वेज मंचूरियन', mr: 'व्हेज मंचुरियन' },
  'gobi manchurian': { hi: 'गोभी मंचूरियन', mr: 'फ्लॉवर मंचुरियन' },
  'paneer chilli': { hi: 'पनीर चिली', mr: 'पनीर चिली' },
  'chilli paneer': { hi: 'चिली पनीर', mr: 'चिली पनीर' },
  'paneer 65': { hi: 'पनीर 65', mr: 'पनीर 65' },
  'veg crispy': { hi: 'वेज क्रिस्पी', mr: 'व्हेज क्रिस्पी' },
  'paneer tikka': { hi: 'पनीर टिक्का', mr: 'पनीर टिक्का' },
  'hara bhara kabab': { hi: 'हरा भरा कबाब', mr: 'हरा भरा कबाब' },

  // --- Main Course, Rice & Breads ---
  'dal fry': { hi: 'दाल फ्राई', mr: 'डाळ फ्राय' },
  'dal tadka': { hi: 'दाल तड़का', mr: 'डाळ तडका' },
  'dal makhani': { hi: 'दाल मखनी', mr: 'दाल मखनी' },
  'paneer butter masala': { hi: 'पनीर बटर मसाला', mr: 'पनीर बटर मसाला' },
  'kadhai paneer': { hi: 'कढ़ाई पनीर', mr: 'कढाई पनीर' },
  'shahi paneer': { hi: 'शाही पनीर', mr: 'शाही पनीर' },
  'palak paneer': { hi: 'पालक पनीर', mr: 'पालक पनीर' },
  'mix veg': { hi: 'मिक्स वेज', mr: 'मिश्र भाजी' },
  'chana masala': { hi: 'चना मसाला', mr: 'चना मसाला' },
  'veg biryani': { hi: 'वेज दम बिरयानी', mr: 'व्हेज दम बिर्याणी' },
  'paneer biryani': { hi: 'पनीर बिरयानी', mr: 'पनीर बिर्याणी' },
  'jeera rice': { hi: 'जीरा राइस', mr: 'जिरा राईस' },
  'steamed rice': { hi: 'सादा चावल', mr: 'साधा भात' },
  'tandoori roti': { hi: 'तंदूरी रोटी', mr: 'तंदूर रोटी' },
  'butter roti': { hi: 'बटर रोटी', mr: 'बटर रोटी' },
  'plain naan': { hi: 'सादा नान', mr: 'साधा नान' },
  'butter naan': { hi: 'बटर नान', mr: 'बटर नान' },
  'garlic naan': { hi: 'गार्लिक नान', mr: 'गार्लिक नान' },
  'aloo paratha': { hi: 'आलू पराठा', mr: 'बटाटा पराठा' },
  'paneer paratha': { hi: 'पनीर पराठा', mr: 'पनीर पराठा' },
  'plain paratha': { hi: 'सादा पराठा', mr: 'साधा पराठा' },
  'veg thali': { hi: 'वेज थाली', mr: 'व्हेज थाळी' },
  'special thali': { hi: 'स्पेशल थाली', mr: 'खास थाळी' },
  'curd': { hi: 'दही', mr: 'दही' },
  'boondi raita': { hi: 'बूंदी रायता', mr: 'बुंदी रायता' },
  'roasted papad': { hi: 'भुना हुआ पापड़', mr: 'भाजलेला पापड' },
  'fried papad': { hi: 'तला हुआ पापड़', mr: 'तळलेला पापड' },
  'masala papad': { hi: 'मसाला पापड़', mr: 'मसाला पापड' },

  // --- Desserts & Bakery ---
  'chocolate brownie': { hi: 'चॉकलेट ब्राउनी', mr: 'चॉकलेट ब्राउनी' },
  'sizzling brownie': { hi: 'सिज़लिंग ब्राउनी', mr: 'सिझलिंग ब्राउनी' },
  'gulab jamun': { hi: 'गुलाब जामुन', mr: 'गुलाबजाम' },
  'rasgulla': { hi: 'रसगुल्ला', mr: 'रसगुल्ला' },
  'vanilla ice cream': { hi: 'वैनिला आइसक्रीम', mr: 'व्हॅनिला आईस्क्रीम' },
  'chocolate ice cream': { hi: 'चॉकलेट आइसक्रीम', mr: 'चॉकलेट आईस्क्रीम' },
  'butterscotch ice cream': { hi: 'बटरस्कॉच आइसक्रीम', mr: 'बटरस्कॉच आईस्क्रीम' },
  'kulfi': { hi: 'मटका कुल्फी', mr: 'मटका कुल्फी' },
  'red velvet cake': { hi: 'रेड वेलवेट केक', mr: 'रेड वेल्व्हेट केक' },
  'black forest cake': { hi: 'ब्लैक फॉरेस्ट केक', mr: 'ब्लॅक फॉरेस्ट केक' },
  'butter croissant': { hi: 'बटर क्रोइसैंट', mr: 'बटर क्रोइसाँ' },
  'chocochip cookie': { hi: 'चोकोचिप कुकी', mr: 'चोकोचिप कुकी' },

  // --- Table, Floor & Sections ---
  'main hall': { hi: 'मुख्य हॉल', mr: 'मुख्य हॉल' },
  'ac hall': { hi: 'एसी हॉल', mr: 'एसी हॉल' },
  'ac section': { hi: 'एसी विभाग', mr: 'एसी विभाग' },
  'terrace': { hi: 'टेरेस / खुली छत', mr: 'टेरेस' },
  'rooftop': { hi: 'रूफटॉप', mr: 'रूफटॉप' },
  'balcony': { hi: 'बालकनी', mr: 'बाल्कनी' },
  'garden': { hi: 'बगीचा', mr: 'गार्डन / बाग' },
  'outdoor': { hi: 'खुला प्रांगण', mr: 'बाहेरचे आंगण' },
  'indoor': { hi: 'इनडोर कक्ष', mr: 'आतील कक्ष' },
  'family section': { hi: 'पारिवारिक कक्ष', mr: 'कौटुंबिक विभाग' },
  'vip lounge': { hi: 'वीआईपी लाउंज', mr: 'व्हीआयपी लाउंज' },
  'ground floor': { hi: 'भूतल (Ground)', mr: 'तळमजला (Ground)' },
  'first floor': { hi: 'प्रथम तल (1st)', mr: 'पहिला मजला (1st)' },
  'second floor': { hi: 'द्वितीय तल (2nd)', mr: 'दुसरा मजला (2nd)' },
  'counter': { hi: 'बिलिंग काउंटर', mr: 'बिलिंग काउंटर' },
  'barista': { hi: 'कॉफ़ी बार', mr: 'कॉफी बार' },
  'table': { hi: 'टेबल', mr: 'टेबल' },
  'tables': { hi: 'टेबल्स', mr: 'टेबल्स' },

  // --- Statuses & Orders ---
  'dine_in': { hi: 'डाइन-इन', mr: 'डाईन-इन' },
  'dine in': { hi: 'डाइन-इन', mr: 'डाईन-इन' },
  'takeaway': { hi: 'टेकअवे / पार्सल', mr: 'टेकअवे / पार्सल' },
  'delivery': { hi: 'होम डिलीवरी', mr: 'होम डिलिव्हरी' },
  'available': { hi: 'खाली / उपलब्ध', mr: 'उपलब्ध / मोकळे' },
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
  'success': { hi: 'सफल', mr: 'यशस्वी' },
  'failed': { hi: 'असफल', mr: 'अयशस्वी' },
  'cancelled': { hi: 'रद्द किया गया', mr: 'रद्द केले' },

  // --- Payment Methods & POS Terms ---
  'cash': { hi: 'नकद', mr: 'रोख' },
  'card': { hi: 'कार्ड स्वाइप', mr: 'कार्ड स्वाइप' },
  'upi': { hi: 'यूपीआई क्यूआर', mr: 'यूपीआय क्यूआर' },
  'online': { hi: 'ऑनलाइन भुगतान', mr: 'ऑनलाइन भरणा' },
  'wallet': { hi: 'डिजिटल वॉलेट', mr: 'डिजिटल वॉलेट' },
  'digital wallet': { hi: 'डिजिटल वॉलेट', mr: 'डिजिटल वॉलेट' },
  'split': { hi: 'विभाजित भुगतान', mr: 'विभागून भरणा' },
  'tax invoice': { hi: 'कर चालान (Tax Invoice)', mr: 'कर बीजक (Tax Invoice)' },
  'bill': { hi: 'बिल', mr: 'बिल' },
  'receipt': { hi: 'रसीद', mr: 'पावती' },
  'kot': { hi: 'केओटी (किचन टिकट)', mr: 'केओटी (किचन तिकीट)' },
  'subtotal': { hi: 'उप-कुल', mr: 'उप-एकूण' },
  'grand total': { hi: 'कुल योग', mr: 'एकूण रक्कम' },
  'total amount': { hi: 'कुल राशि', mr: 'एकूण रक्कम' },
  'discount': { hi: 'छूट', mr: 'सवलत' },
  'round off': { hi: 'पूर्णांक', mr: 'राउंड ऑफ' },
  'gst': { hi: 'जीएसटी (GST)', mr: 'जीएसटी (GST)' },
  'cgst': { hi: 'सीजीएसटी (CGST)', mr: 'सीजीएसटी (CGST)' },
  'sgst': { hi: 'एसजीएसटी (SGST)', mr: 'एसजीएसटी (SGST)' },
  'change': { hi: 'वापसी राशि', mr: 'परत रक्कम' },
  'tender': { hi: 'प्राप्त राशि', mr: 'मिळालेली रक्कम' },
  'customer': { hi: 'ग्राहक', mr: 'ग्राहक' },
  'guest': { hi: 'अतिथि', mr: 'पाहुणे' },
  'phone': { hi: 'फ़ोन नंबर', mr: 'फोन नंबर' },
  'time': { hi: 'समय', mr: 'वेळ' },
  'date': { hi: 'दिनांक', mr: 'तारीख' },
  'notes': { hi: 'टिप्पणी', mr: 'नोंद' },
  'special instructions': { hi: 'विशेष निर्देश', mr: 'खास सूचना' },
  'active order': { hi: 'सक्रिय ऑर्डर', mr: 'सक्रिय ऑर्डर' },
  'running tab': { hi: 'रनिंग बिल', mr: 'चालू बिल' },

  // --- Modifiers & Kitchen Instructions ---
  'less spicy': { hi: 'कम तीखा', mr: 'कमी तिखट' },
  'medium spicy': { hi: 'मध्यम तीखा', mr: 'मध्यम तिखट' },
  'extra spicy': { hi: 'बहुत तीखा', mr: 'जास्त तिखट' },
  'jain': { hi: 'जैन (बिना प्याज लहसुन)', mr: 'जैन (कांदा लसूण शिवाय)' },
  'no onion': { hi: 'बिना प्याज', mr: 'कांद्याशिवाय' },
  'no garlic': { hi: 'बिना लहसुन', mr: 'लसणाशिवाय' },
  'no sugar': { hi: 'बिना चीनी', mr: 'साखरेविना' },
  'sugar free': { hi: 'शुगर फ्री', mr: 'साखर मुक्त' },
  'extra cheese': { hi: 'अतिरिक्त चीज़', mr: 'जादा चीज' },
  'extra butter': { hi: 'अतिरिक्त बटर', mr: 'जादा बटर' },
  'hot': { hi: 'गर्म', mr: 'गरम' },
  'cold': { hi: 'ठंडा', mr: 'थंड' },
  'with ice': { hi: 'बर्फ़ के साथ', mr: 'बर्फासह' },
  'without ice': { hi: 'बिना बर्फ़', mr: 'बर्फाशिवाय' },
  'parcel': { hi: 'पार्सल', mr: 'पार्सल' },
  'pack': { hi: 'पैक करें', mr: 'पॅक करा' },
  'half': { hi: 'हाफ (आधा)', mr: 'हाफ (अर्धा)' },
  'full': { hi: 'फुल (पूरा)', mr: 'फुल (पूर्ण)' },
  'regular': { hi: 'साधारण', mr: 'साधारण' },
  'large': { hi: 'बड़ा', mr: 'मोठे' },
  'small': { hi: 'छोटा', mr: 'लहान' },
};

// Common word substitutions for descriptions & sentence fragments
export const WORD_DICT: Record<string, { hi: string; mr: string }> = {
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
  'order': { hi: 'ऑर्डर', mr: 'ऑर्डर' },
  'served': { hi: 'परोसा गया', mr: 'वाढले' },
  'ready': { hi: 'तैयार', mr: 'तयार' },
  'pending': { hi: 'लंबित', mr: 'प्रलंबित' },
  'closed': { hi: 'बंद', mr: 'बंद' },
  'open': { hi: 'खुला', mr: 'उघडे' },
};

// Word-by-word sentence/phrase transliterator & dictionary replacer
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
 * Powered by the local hospitality glossary and automatic online translation
 * Translates dish names, categories, notes, table sections, or UI strings in real time.
 */
export function translateDbText(text: string | null | undefined, targetLang?: CafeLanguage): string {
  if (!text || typeof text !== 'string') return '';
  const lang = targetLang || getStoredCafeLanguage();
  if (lang === 'English') return text;

  const key = text.trim().toLowerCase();

  // 1. Level-1: Direct Zero-Latency Local Glossary Match (Fastest & 100% Offline Reliable)
  if (FOOD_GLOSSARY[key]) {
    return lang === 'Hindi' ? FOOD_GLOSSARY[key].hi : FOOD_GLOSSARY[key].mr;
  }

  // 2. Level-2: Check In-Memory / LocalStorage Google Translation Cache
  const cachedGoogle = getCachedGoogleTranslation(text, lang);
  if (cachedGoogle && cachedGoogle.toLowerCase() !== key) {
    return cachedGoogle;
  }

  // 3. Level-3: Fallback sentence/phrase dictionary while Google Translate runs in background
  const fallbackResult = translateSentence(text, lang as 'Hindi' | 'Marathi');
  return fallbackResult || text;
}

/**
 * Async translation function for explicit async operations (e.g. exporting reports or prefetching)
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
