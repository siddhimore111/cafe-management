/**
 * Exhaustive Offline Translation Dictionary for Cafe Terminal
 * Covers 100% of static UI text, tabs, forms, buttons, cards, reports, and alerts.
 * Languages: English (en), Hindi (hi), Marathi (mr)
 */

export interface TranslationEntry {
  hi: string;
  mr: string;
}

export const CAFE_TRANSLATIONS: Record<string, TranslationEntry> = {
  "dashboard": {
    "hi": "डैशबोर्ड",
    "mr": "डॅशबोर्ड"
  },
  "cafe overview": {
    "hi": "कैफे अवलोकन",
    "mr": "कॅफे विहंगावलोकन"
  },
  "tables": {
    "hi": "टेबल्स",
    "mr": "टेबल्स"
  },
  "floor table layout": {
    "hi": "फ्लोर टेबल लेआउट",
    "mr": "फ्लोअर टेबल मांडणी"
  },
  "floor & tables": {
    "hi": "फ्लोर और टेबल्स",
    "mr": "फ्लोअर आणि टेबल्स"
  },
  "floor & table layout": {
    "hi": "फ्लोर और टेबल व्यवस्थापन",
    "mr": "फ्लोअर आणि टेबल मांडणी"
  },
  "floor & table layout configuration": {
    "hi": "फ्लोर और टेबल व्यवस्थापन",
    "mr": "फ्लोअर आणि टेबल मांडणी"
  },
  "live pos": {
    "hi": "लाइव POS",
    "mr": "थेट POS"
  },
  "pos": {
    "hi": "लाइव POS",
    "mr": "थेट POS"
  },
  "pos terminal": {
    "hi": "POS टर्मिनल",
    "mr": "POS टर्मिनल"
  },
  "live pos billing": {
    "hi": "लाइव POS बिलिंग",
    "mr": "थेट POS बिलिंग"
  },
  "menu": {
    "hi": "मेन्यू",
    "mr": "मेन्यू"
  },
  "menu & pricing": {
    "hi": "मेन्यू और दरें",
    "mr": "मेन्यू आणि दर"
  },
  "menu management": {
    "hi": "मेन्यू प्रबंधन",
    "mr": "मेन्यू व्यवस्थापन"
  },
  "kitchen": {
    "hi": "रसोई (Kitchen)",
    "mr": "किचन / स्वयंपाकघर"
  },
  "kitchen / kot": {
    "hi": "रसोई / KOT",
    "mr": "किचन / KOT"
  },
  "kitchen display (kds)": {
    "hi": "किचन डिस्प्ले (KDS)",
    "mr": "किचन डिस्प्ले (KDS)"
  },
  "kitchen display system (kds)": {
    "hi": "किचन डिस्प्ले सिस्टम (KDS)",
    "mr": "किचन डिस्प्ले सिस्टम (KDS)"
  },
  "payments": {
    "hi": "भुगतान",
    "mr": "पेमेंट्स"
  },
  "payments & receipts": {
    "hi": "भुगतान और रसीदें",
    "mr": "पेमेंट आणि पावत्या"
  },
  "payments & cash drawer": {
    "hi": "भुगतान और कैश गल्ला",
    "mr": "पेमेंट आणि गल्ला"
  },
  "reports": {
    "hi": "रिपोर्ट्स",
    "mr": "अहवाल"
  },
  "reports & analytics": {
    "hi": "रिपोर्ट्स और विश्लेषण",
    "mr": "अहवाल आणि विश्लेषण"
  },
  "settings": {
    "hi": "सेटिंग्स",
    "mr": "सेटिंग्ज"
  },
  "cafe settings": {
    "hi": "कैफे सेटिंग्स",
    "mr": "कॅफे सेटिंग्ज"
  },
  "settings & system preferences": {
    "hi": "सेटिंग्स और सिस्टम प्राथमिकताएं",
    "mr": "सेटिंग्ज आणि सिस्टम प्राधान्ये"
  },
  "system preferences": {
    "hi": "सिस्टम प्राथमिकताएं",
    "mr": "सिस्टम प्राधान्ये"
  },
  "store & profile settings": {
    "hi": "स्टोर और प्रोफ़ाइल सेटिंग्स",
    "mr": "स्टोअर आणि प्रोफाइल सेटिंग्ज"
  },
  "log out": {
    "hi": "लॉग आउट",
    "mr": "लॉग आउट"
  },
  "sign out": {
    "hi": "साइन आउट",
    "mr": "साइन आउट"
  },
  "save": {
    "hi": "सुरक्षित करें",
    "mr": "जतन करा"
  },
  "save changes": {
    "hi": "बदलाव सुरक्षित करें",
    "mr": "बदल जतन करा"
  },
  "save settings": {
    "hi": "सेटिंग्स सुरक्षित करें",
    "mr": "सेटिंग्ज जतन करा"
  },
  "saving...": {
    "hi": "सुरक्षित हो रहा है...",
    "mr": "जतन होत आहे..."
  },
  "discard": {
    "hi": "रद्द करें",
    "mr": "रद्द करा"
  },
  "discard changes": {
    "hi": "बदलाव रद्द करें",
    "mr": "बदल रद्द करा"
  },
  "cancel": {
    "hi": "रद्द करें",
    "mr": "रद्द करा"
  },
  "delete": {
    "hi": "हटाएं",
    "mr": "हटवा"
  },
  "edit": {
    "hi": "संपादित करें",
    "mr": "बदला"
  },
  "add": {
    "hi": "जोड़ें",
    "mr": "जोडा"
  },
  "add new": {
    "hi": "नया जोड़ें",
    "mr": "नवीन जोडा"
  },
  "add table": {
    "hi": "टेबल जोड़ें",
    "mr": "टेबल जोडा"
  },
  "add item": {
    "hi": "व्यंजन जोड़ें",
    "mr": "नवीन पदार्थ जोडा"
  },
  "add category": {
    "hi": "श्रेणी जोड़ें",
    "mr": "वर्गवारी जोडा"
  },
  "add method": {
    "hi": "नया माध्यम जोड़ें",
    "mr": "नवीन प्रकार जोडा"
  },
  "add payment method": {
    "hi": "भुगतान का तरीका जोड़ें",
    "mr": "पेमेंट प्रकार जोडा"
  },
  "add floor table": {
    "hi": "फ्लोर टेबल जोड़ें",
    "mr": "फ्लोअर टेबल जोडा"
  },
  "create table": {
    "hi": "टेबल बनाएं",
    "mr": "टेबल तयार करा"
  },
  "apply": {
    "hi": "लागू करें",
    "mr": "लागू करा"
  },
  "apply range": {
    "hi": "दिनांक लागू करें",
    "mr": "तारीख लागू करा"
  },
  "close": {
    "hi": "बंद करें",
    "mr": "बंद करा"
  },
  "back": {
    "hi": "वापस",
    "mr": "मागे"
  },
  "filter": {
    "hi": "फ़िल्टर",
    "mr": "फिल्टर"
  },
  "refresh": {
    "hi": "ताज़ा करें",
    "mr": "ताजे करा"
  },
  "download": {
    "hi": "डाउनलोड",
    "mr": "डाउनलोड"
  },
  "export pdf": {
    "hi": "PDF डाउनलोड करें",
    "mr": "PDF डाउनलोड करा"
  },
  "export csv": {
    "hi": "Excel / CSV डाउनलोड करें",
    "mr": "Excel / CSV डाउनलोड करा"
  },
  "download pdf": {
    "hi": "PDF डाउनलोड करें",
    "mr": "PDF डाउनलोड करा"
  },
  "download records": {
    "hi": "रिकॉर्ड्स डाउनलोड करें",
    "mr": "नोंदी डाउनलोड करा"
  },
  "export & download records": {
    "hi": "रिकॉर्ड्स डाउनलोड व एक्सपोर्ट",
    "mr": "नोंदी डाउनलोड व एक्सपोर्ट"
  },
  "export configuration backup": {
    "hi": "सेटिंग्स बैकअप एक्सपोर्ट करें",
    "mr": "कॉन्फिगरेशन बॅकअप एक्सपोर्ट करा"
  },
  "export": {
    "hi": "एक्सपोर्ट",
    "mr": "एक्सपोर्ट"
  },
  "print": {
    "hi": "प्रिंट करें",
    "mr": "प्रिंट करा"
  },
  "print receipt": {
    "hi": "रसीद प्रिंट करें",
    "mr": "पावती प्रिंट करा"
  },
  "print kot": {
    "hi": "KOT प्रिंट करें",
    "mr": "KOT प्रिंट करा"
  },
  "print report": {
    "hi": "रिपोर्ट प्रिंट करें",
    "mr": "अहवाल प्रिंट करा"
  },
  "test print": {
    "hi": "टेस्ट प्रिंट",
    "mr": "चाचणी प्रिंट"
  },
  "test print receipt": {
    "hi": "रसीद टेस्ट प्रिंट",
    "mr": "पावती चाचणी प्रिंट"
  },
  "test print kot": {
    "hi": "KOT टेस्ट प्रिंट",
    "mr": "KOT चाचणी प्रिंट"
  },
  "test receipt printer": {
    "hi": "रसीद प्रिंटर टेस्ट करें",
    "mr": "पावती प्रिंटर तपासा"
  },
  "test kitchen printer": {
    "hi": "किचन प्रिंटर टेस्ट करें",
    "mr": "किचन प्रिंटर तपासा"
  },
  "settle bill": {
    "hi": "बिल चुकता करें",
    "mr": "बिल पूर्ण करा"
  },
  "send to kot": {
    "hi": "KOT भेजें",
    "mr": "KOT पाठवा"
  },
  "start order": {
    "hi": "ऑर्डर शुरू करें",
    "mr": "ऑर्डर सुरू करा"
  },
  "view bill": {
    "hi": "बिल देखें",
    "mr": "बिल पहा"
  },
  "view receipt": {
    "hi": "रसीद देखें",
    "mr": "पावती पहा"
  },
  "view order": {
    "hi": "ऑर्डर देखें",
    "mr": "ऑर्डर पहा"
  },
  "view current bill": {
    "hi": "वर्तमान बिल देखें",
    "mr": "चालू बिल पहा"
  },
  "clear order": {
    "hi": "ऑर्डर साफ़ करें",
    "mr": "ऑर्डर रद्द करा"
  },
  "clear cart": {
    "hi": "कार्ट साफ़ करें",
    "mr": "कार्ट रिकामी करा"
  },
  "search": {
    "hi": "खोजें...",
    "mr": "शोधा..."
  },
  "search...": {
    "hi": "खोजें...",
    "mr": "शोधा..."
  },
  "search menu items...": {
    "hi": "मेन्यू आइटम खोजें...",
    "mr": "मेन्यू पदार्थ शोधा..."
  },
  "all": {
    "hi": "सभी",
    "mr": "सर्व"
  },
  "all items": {
    "hi": "सभी व्यंजन",
    "mr": "सर्व पदार्थ"
  },
  "status": {
    "hi": "स्थिति",
    "mr": "स्थिती"
  },
  "active": {
    "hi": "सक्रिय",
    "mr": "सक्रिय"
  },
  "inactive": {
    "hi": "निष्क्रिय",
    "mr": "निष्क्रिय"
  },
  "enable": {
    "hi": "सक्षम करें",
    "mr": "सुरू करा"
  },
  "disable": {
    "hi": "अक्षम करें",
    "mr": "बंद करा"
  },
  "enabled": {
    "hi": "सक्षम",
    "mr": "सुरू"
  },
  "disabled": {
    "hi": "अक्षम",
    "mr": "बंद"
  },
  "yes": {
    "hi": "हाँ",
    "mr": "होय"
  },
  "no": {
    "hi": "नहीं",
    "mr": "नाही"
  },
  "ok": {
    "hi": "ठीक है",
    "mr": "ठीक आहे"
  },
  "loading...": {
    "hi": "लोड हो रहा है...",
    "mr": "लोड होत आहे..."
  },
  "unsaved changes": {
    "hi": "असुरक्षित बदलाव",
    "mr": "अजतन बदल"
  },
  "synced": {
    "hi": "सिंक किया गया",
    "mr": "सिंक झाले"
  },
  "restore defaults": {
    "hi": "डिफ़ॉल्ट रीसेट करें",
    "mr": "डीफॉल्ट पूर्ववत करा"
  },
  "upgrade plan": {
    "hi": "प्लान अपग्रेड करें",
    "mr": "प्लॅन अपग्रेड करा"
  },
  "bistro pos pro plan": {
    "hi": "बिस्ट्रो POS प्रो प्लान",
    "mr": "बिस्ट्रो POS प्रो प्लॅन"
  },
  "valid till": {
    "hi": "वैधता",
    "mr": "वैधता"
  },
  "quick navigation": {
    "hi": "त्वरित नेविगेशन",
    "mr": "जलद नेव्हिगेशन"
  },
  "store profile": {
    "hi": "स्टोर प्रोफ़ाइल",
    "mr": "स्टोअर प्रोफाइल"
  },
  "store profile & identity": {
    "hi": "स्टोर प्रोफ़ाइल और पहचान",
    "mr": "स्टोअर प्रोफाइल आणि ओळख"
  },
  "basic information": {
    "hi": "बुनियादी जानकारी",
    "mr": "मूलभूत माहिती"
  },
  "business details": {
    "hi": "व्यावसायिक विवरण",
    "mr": "व्यवसाय तपशील"
  },
  "tax & gst": {
    "hi": "टैक्स और GST",
    "mr": "कर आणि GST"
  },
  "gst & tax scheme configuration": {
    "hi": "GST और टैक्स व्यवस्था सेटिंग्स",
    "mr": "GST व कर रचना सेटिंग्ज"
  },
  "payment modes": {
    "hi": "भुगतान के तरीके",
    "mr": "पेमेंट प्रकार"
  },
  "bill & receipt": {
    "hi": "बिल और रसीद",
    "mr": "बिल आणि पावती"
  },
  "thermal receipt formatting": {
    "hi": "थर्मल रसीद फॉर्मेटिंग",
    "mr": "थर्मल पावती स्वरूप"
  },
  "thermal printer": {
    "hi": "थर्मल प्रिंटर",
    "mr": "थर्मल प्रिंटर"
  },
  "bluetooth thermal printer": {
    "hi": "ब्लूटूथ थर्मल प्रिंटर",
    "mr": "ब्लूटूथ थर्मल प्रिंटर"
  },
  "floor layout": {
    "hi": "फ्लोर लेआउट",
    "mr": "फ्लोअर मांडणी"
  },
  "regional & app language": {
    "hi": "क्षेत्रीय भाषा और सेटिंग्स",
    "mr": "प्रादेशिक भाषा आणि सेटिंग्ज"
  },
  "language & regional": {
    "hi": "भाषा और क्षेत्र",
    "mr": "भाषा आणि प्रदेश"
  },
  "account security": {
    "hi": "खाता और सुरक्षा",
    "mr": "खाते आणि सुरक्षा"
  },
  "cloud & server connection": {
    "hi": "क्लाउड और सर्वर कनेक्शन",
    "mr": "क्लाउड आणि सर्व्हर कनेक्शन"
  },
  "cafe / restaurant name": {
    "hi": "कैफे / रेस्टोरेंट का नाम",
    "mr": "कॅफे / हॉटेलचे नाव"
  },
  "tagline / motto": {
    "hi": "टैगलाइन / स्लोगन",
    "mr": "टॅगलाइन / ब्रीदवाक्य"
  },
  "phone (10-digit)": {
    "hi": "फ़ोन नंबर (10-अंक)",
    "mr": "फोन नंबर (10-अंकी)"
  },
  "support email": {
    "hi": "सपोर्ट ईमेल",
    "mr": "सपोर्ट ईमेल"
  },
  "street address": {
    "hi": "पता / सड़क का नाम",
    "mr": "पत्ता"
  },
  "city": {
    "hi": "शहर",
    "mr": "शहर"
  },
  "pincode": {
    "hi": "पिन कोड",
    "mr": "पिन कोड"
  },
  "state & gst state code": {
    "hi": "राज्य और GST कोड",
    "mr": "राज्य आणि GST कोड"
  },
  "select state & gst code": {
    "hi": "राज्य और GST कोड चुनें",
    "mr": "राज्य व GST कोड निवडा"
  },
  "fssai food license number": {
    "hi": "FSSAI फ़ूड लाइसेंस नंबर",
    "mr": "FSSAI अन्न परवाना क्रमांक"
  },
  "mandatory for legal restaurant food safety compliance.": {
    "hi": "खाद्य सुरक्षा नियमों के अनुसार कानूनी रूप से अनिवार्य।",
    "mr": "अन्न सुरक्षा नियमांनुसार कायदेशीररीत्या आवश्यक."
  },
  "currency symbol": {
    "hi": "मुद्रा चिह्न",
    "mr": "चलन चिन्ह"
  },
  "enable gst billing": {
    "hi": "GST बिलिंग चालू करें",
    "mr": "GST बिलिंग सुरू करा"
  },
  "calculate and print cgst/sgst breakdown on customer invoices.": {
    "hi": "ग्राहकों के बिल पर CGST/SGST का विवरण जोड़ें।",
    "mr": "ग्राहकांच्या बिलावर CGST/SGST तपशील जोडा."
  },
  "gstin (15-character alphanumeric)": {
    "hi": "GSTIN (15 अंकों का नंबर)",
    "mr": "GSTIN (15 अक्षरी क्रमांक)"
  },
  "gst registration scheme": {
    "hi": "GST पंजीकरण योजना",
    "mr": "GST नोंदणी योजना"
  },
  "regular gst": {
    "hi": "रेगुलर GST (5% / 12% / 18%)",
    "mr": "नियमित GST (5% / 12% / 18%)"
  },
  "composition scheme": {
    "hi": "कंपोजिशन स्कीम (1% फ्लैट)",
    "mr": "कंपोझिशन स्कीम (1% फ्लॅट)"
  },
  "standard gst tax rate": {
    "hi": "मानक GST टैक्स दर",
    "mr": "मानक GST कर दर"
  },
  "cgst (central)": {
    "hi": "CGST (केंद्र)",
    "mr": "CGST (केंद्र)"
  },
  "sgst (state)": {
    "hi": "SGST (राज्य)",
    "mr": "SGST (राज्य)"
  },
  "total gst": {
    "hi": "कुल GST",
    "mr": "एकूण GST"
  },
  "tax-inclusive menu prices": {
    "hi": "मेन्यू में टैक्स पहले से शामिल है",
    "mr": "मेन्यू किमतीत कर समाविष्ट आहे"
  },
  "menu item prices already include gst taxes.": {
    "hi": "मेन्यू के दामों में GST टैक्स पहले से जुड़ा हुआ है।",
    "mr": "मेन्यू दरांमध्ये आधीच GST समाविष्ट आहे."
  },
  "auto round-off grand total": {
    "hi": "कुल राशि को राउंड-ऑफ करें",
    "mr": "एकूण रक्कम राऊंड-ऑफ करा"
  },
  "rounds bill totals to the nearest ₹1 (e.g. ₹410.50 → ₹411).": {
    "hi": "बिल की राशि को निकटतम ₹1 पर राउंड ऑफ करता है।",
    "mr": "बिलाची रक्कम जवळच्या ₹1 वर राऊंड ऑफ करते."
  },
  "apply service charge": {
    "hi": "सर्विस चार्ज लागू करें",
    "mr": "सर्व्हिस चार्ज लागू करा"
  },
  "optional dine-in service surcharge (e.g. 5%).": {
    "hi": "होटल में बैठकर खाने पर वैकल्पिक सेवा शुल्क (जैसे 5%)।",
    "mr": "हॉटेलमध्ये बसून खाण्यावर ऐच्छिक सेवा शुल्क (उदा. 5%)."
  },
  "service charge rate (%)": {
    "hi": "सर्विस चार्ज दर (%)",
    "mr": "सर्व्हिस चार्ज दर (%)"
  },
  "dynamic upi qr gateway": {
    "hi": "डायनामिक UPI QR गेटवे",
    "mr": "डायनॅमिक UPI QR गेटवे"
  },
  "upi vpa id (virtual payment address)": {
    "hi": "UPI आईडी / VPA",
    "mr": "UPI आयडी / VPA"
  },
  "customers scan this qr on phone to pay via gpay, phonepe, paytm, bhim.": {
    "hi": "ग्राहक इस QR कोड को स्कैन करके GPay, PhonePe, Paytm द्वारा भुगतान कर सकते हैं।",
    "mr": "ग्राहक हा QR कोड स्कॅन करून GPay, PhonePe, Paytm द्वारे पैसे भरू शकतात."
  },
  "payment tenders": {
    "hi": "भुगतान के माध्यम",
    "mr": "पेमेंट पर्याय"
  },
  "custom": {
    "hi": "कस्टम",
    "mr": "सानुकूल"
  },
  "thermal paper width": {
    "hi": "थर्मल पेपर की चौड़ाई",
    "mr": "थर्मल पेपरची रुंदी"
  },
  "invoice prefix": {
    "hi": "बिल नंबर प्रीफ़िक्स",
    "mr": "बिल क्रमांक उपसर्ग"
  },
  "next invoice number": {
    "hi": "अगला बिल नंबर",
    "mr": "पुढील बिल क्रमांक"
  },
  "welcome sub-header message": {
    "hi": "स्वागत संदेश (हेडर)",
    "mr": "स्वागत संदेश (हेडर)"
  },
  "footer greeting message": {
    "hi": "फुटर संदेश (नीचे)",
    "mr": "तळटीप संदेश (फुटर)"
  },
  "statutory gst declaration": {
    "hi": "GST वैधानिक घोषणा",
    "mr": "GST वैधानिक घोषणा"
  },
  "printout options": {
    "hi": "प्रिंटिंग विकल्प",
    "mr": "प्रिंट पर्याय"
  },
  "live thermal slip preview": {
    "hi": "लाइव रसीद प्रिव्यू",
    "mr": "थेट पावती पूर्वावलोकन"
  },
  "paper width": {
    "hi": "पेपर की चौड़ाई",
    "mr": "पेपर रुंदी"
  },
  "58mm": {
    "hi": "58 मिमी",
    "mr": "58 मिमी"
  },
  "80mm": {
    "hi": "80 मिमी",
    "mr": "80 मिमी"
  },
  "auto cut paper": {
    "hi": "ऑटो पेपर कट",
    "mr": "ऑटो पेपर कट"
  },
  "print customer copy": {
    "hi": "ग्राहक प्रति प्रिंट करें",
    "mr": "ग्राहक प्रत प्रिंट करा"
  },
  "print kitchen token": {
    "hi": "किचन टोकन प्रिंट करें",
    "mr": "किचन टोकन प्रिंट करा"
  },
  "customer copy": {
    "hi": "ग्राहक प्रति",
    "mr": "ग्राहक प्रत"
  },
  "kitchen token": {
    "hi": "किचन टोकन",
    "mr": "किचन टोकन"
  },
  "printer status": {
    "hi": "प्रिंटर की स्थिति",
    "mr": "प्रिंटर स्थिती"
  },
  "connected": {
    "hi": "कनेक्टेड",
    "mr": "जोडलेले"
  },
  "disconnected": {
    "hi": "डिस्कनेक्टेड",
    "mr": "खंडित"
  },
  "connect printer": {
    "hi": "प्रिंटर कनेक्ट करें",
    "mr": "प्रिंटर जोडा"
  },
  "disconnect": {
    "hi": "डिस्कनेक्ट करें",
    "mr": "संपर्क तोडा"
  },
  "scan for bluetooth printers": {
    "hi": "ब्लूटूथ प्रिंटर खोजें",
    "mr": "ब्लूटूथ प्रिंटर शोधा"
  },
  "searching nearby devices...": {
    "hi": "आस-पास के डिवाइस खोजे जा रहे हैं...",
    "mr": "जवळपासची उपकरणे शोधत आहे..."
  },
  "phone bluetooth thermal printer": {
    "hi": "फ़ोन ब्लूटूथ थर्मल प्रिंटर",
    "mr": "फोन ब्लूटूथ थर्मल प्रिंटर"
  },
  "direct wireless printing from android": {
    "hi": "एंड्रॉइड से सीधे वायरलेस प्रिंटिंग",
    "mr": "अँड्रॉइडवरून थेट वायरलेस प्रिंटिंग"
  },
  "counter & kitchen hardware printers": {
    "hi": "काउंटर और किचन हार्डवेयर प्रिंटर",
    "mr": "काउंटर आणि किचन हार्डवेअर प्रिंटर"
  },
  "customer bill receipt printer": {
    "hi": "ग्राहक बिल रसीद प्रिंटर",
    "mr": "ग्राहक बिल पावती प्रिंटर"
  },
  "default system thermal": {
    "hi": "डिफ़ॉल्ट सिस्टम थर्मल",
    "mr": "डीफॉल्ट सिस्टम थर्मल"
  },
  "kitchen order ticket (kot) printer": {
    "hi": "किचन ऑर्डर टिकट (KOT) प्रिंटर",
    "mr": "किचन ऑर्डर तिकीट (KOT) प्रिंटर"
  },
  "same as receipt printer": {
    "hi": "रसीद प्रिंटर जैसा ही",
    "mr": "पावती प्रिंटरप्रमाणेच"
  },
  "printer preferences & automation": {
    "hi": "प्रिंटर प्राथमिकताएं और ऑटोमेशन",
    "mr": "प्रिंटर प्राधान्ये आणि ऑटोमेशन"
  },
  "auto-print bill upon settle": {
    "hi": "भुगतान पर ऑटो-प्रिंट बिल",
    "mr": "पेमेंट झाल्यावर आपोआप बिल प्रिंट करा"
  },
  "automatically prints customer tax invoice when bill is paid.": {
    "hi": "बिल चुकता होते ही ग्राहक का टैक्स इनवॉइस अपने आप प्रिंट होता है।",
    "mr": "बिल जमा होताच ग्राहकाची पावती आपोआप प्रिंट होते."
  },
  "enable kitchen kot printing": {
    "hi": "किचन KOT प्रिंटिंग सक्षम करें",
    "mr": "किचन KOT प्रिंटिंग सुरू करा"
  },
  "enables physical order ticket printing for chef/barista.": {
    "hi": "रसोइये/बारिस्टा के लिए भौतिक ऑर्डर टिकट प्रिंटिंग सक्षम करता है।",
    "mr": "शेफसाठी छापील ऑर्डर तिकीट प्रिंटिंग सुरू करते."
  },
  "auto-print kot on order place": {
    "hi": "ऑर्डर देते ही ऑटो-प्रिंट KOT",
    "mr": "ऑर्डर देताच आपोआप KOT प्रिंट करा"
  },
  "automatically prints kot ticket the moment an order is confirmed.": {
    "hi": "ऑर्डर कन्फर्म होते ही तुरंत KOT टिकट प्रिंट होता है।",
    "mr": "ऑर्डर नोंदवताच क्षणात KOT तिकीट प्रिंट होते."
  },
  "auto-cut paper after print": {
    "hi": "प्रिंट के बाद ऑटो-कट पेपर",
    "mr": "प्रिंटनंतर आपोआप कागद कापा"
  },
  "sends esc/pos guillotine paper cut signal to printer.": {
    "hi": "प्रिंटर को पेपर काटने का सिग्नल भेजता है।",
    "mr": "प्रिंटरला कागद कापण्याचा सिग्नल पाठवतो."
  },
  "open cash drawer on settle": {
    "hi": "भुगतान पर कैश गल्ला खोलें",
    "mr": "पेमेंट झाल्यावर रोख गल्ला उघडा"
  },
  "sends solenoid electrical kick pulse to pop the cash drawer.": {
    "hi": "कैश ड्रॉअर खोलने के लिए इलेक्ट्रिक पल्स भेजता है।",
    "mr": "कॅश ड्रॉवर उघडण्यासाठी इलेक्ट्रिक पल्स पाठवतो."
  },
  "default seating capacity": {
    "hi": "डिफ़ॉल्ट बैठने की क्षमता",
    "mr": "डीफॉल्ट आसन क्षमता"
  },
  "default capacity": {
    "hi": "डिफ़ॉल्ट क्षमता",
    "mr": "डीफॉल्ट क्षमता"
  },
  "table name prefix": {
    "hi": "टेबल नाम प्रीफ़िक्स",
    "mr": "टेबल नाव उपसर्ग"
  },
  "total tables": {
    "hi": "कुल टेबल्स",
    "mr": "एकूण टेबल्स"
  },
  "configured tables": {
    "hi": "कॉन्फ़िगर किए गए टेबल्स",
    "mr": "तयार टेबल्स"
  },
  "pos terminal behavior": {
    "hi": "POS टर्मिनल सेटिंग्स",
    "mr": "POS टर्मिनल सेटिंग्ज"
  },
  "default order mode on launch": {
    "hi": "शुरुआती डिफ़ॉल्ट ऑर्डर मोड",
    "mr": "सुरुवातीचा डीफॉल्ट ऑर्डर मोड"
  },
  "quick payment settle mode": {
    "hi": "क्विक पेमेंट सेटल मोड",
    "mr": "झटपट पेमेंट सेटल मोड"
  },
  "bypasses confirmation dialogs for rapid cashier checkout.": {
    "hi": "तेज़ कैशियर चेकआउट के लिए पुष्टिकरण संवादों को छोड़ता है।",
    "mr": "जलद चेकआऊटसाठी पुष्टीकरण संवाद वगळतो."
  },
  "orders & kitchen workflow": {
    "hi": "ऑर्डर्स और किचन कार्यप्रणाली",
    "mr": "ऑर्डर्स आणि किचन कार्यप्रणाली"
  },
  "order number prefix": {
    "hi": "ऑर्डर नंबर प्रीफ़िक्स",
    "mr": "ऑर्डर क्रमांक उपसर्ग"
  },
  "kitchen station routing": {
    "hi": "किचन स्टेशन रूटिंग",
    "mr": "किचन स्टेशन रूटिंग"
  },
  "active dining channels": {
    "hi": "सक्रिय डाइनिंग माध्यम",
    "mr": "सक्रिय डायनिंग पर्याय"
  },
  "kitchen audio alert chime": {
    "hi": "किचन ऑडियो अलर्ट घंटी",
    "mr": "किचन ऑडिओ अलर्ट घंटा"
  },
  "plays bell alert sound on kitchen screen when new order arrives.": {
    "hi": "नया ऑर्डर आने पर किचन स्क्रीन पर घंटी बजती है।",
    "mr": "नवीन ऑर्डर आल्यावर किचन स्क्रीनवर घंटा वाजते."
  },
  "kot delay warning threshold (minutes)": {
    "hi": "KOT विलंब चेतावनी समय (मिनट)",
    "mr": "KOT उशीर चेतावणी वेळ (मिनिटे)"
  },
  "orders pending longer than this threshold highlight in yellow on kitchen queue.": {
    "hi": "इस समय से अधिक लंबित ऑर्डर किचन सूची में पीले रंग में दिखते हैं।",
    "mr": "या वेळेपेक्षा जास्त प्रलंबित ऑर्डर्स किचन रांगेत पिवळ्या रंगात हायलाइट होतात."
  },
  "manager authorization pin": {
    "hi": "मैनेजर ऑथराइजेशन पिन",
    "mr": "मॅनेजर ऑथोरायझेशन पिन"
  },
  "change pin": {
    "hi": "पिन बदलें",
    "mr": "पिन बदला"
  },
  "current pin": {
    "hi": "वर्तमान पिन",
    "mr": "चालू पिन"
  },
  "new 4-digit pin": {
    "hi": "नया 4-अंकीय पिन",
    "mr": "नवीन 4-अंकी पिन"
  },
  "confirm new pin": {
    "hi": "नए पिन की पुष्टि करें",
    "mr": "नवीन पिनची पुष्टी करा"
  },
  "update pin": {
    "hi": "पिन अपडेट करें",
    "mr": "पिन अपडेट करा"
  },
  "backend server connection": {
    "hi": "बैकएंड सर्वर कनेक्शन",
    "mr": "बॅकएंड सर्व्हर कनेक्शन"
  },
  "active endpoint": {
    "hi": "सक्रिय एंडपॉइंट",
    "mr": "सक्रिय एंडपॉईंट"
  },
  "active endpoint:": {
    "hi": "सक्रिय एंडपॉइंट:",
    "mr": "सक्रिय एंडपॉईंट:"
  },
  "billing computer wifi ip": {
    "hi": "बिलिंग कंप्यूटर वाईफाई IP",
    "mr": "बिलिंग संगणक वायफाय IP"
  },
  "connect & save ip": {
    "hi": "IP कनेक्ट और सेव करें",
    "mr": "IP कनेक्ट आणि सेव्ह करा"
  },
  "danger zone: factory reset": {
    "hi": "डेंजर ज़ोन: फ़ैक्टरी रीसेट",
    "mr": "धोकादायक: फॅक्टरी रीसेट"
  },
  "restores initial default settings and resets demo data. this action cannot be undone.": {
    "hi": "प्रारंभिक डिफ़ॉल्ट सेटिंग्स को पुनर्स्थापित करता है। यह क्रिया वापस नहीं ली जा सकती।",
    "mr": "मूळ डीफॉल्ट सेटिंग्ज पूर्ववत करते. ही क्रिया परत करता येत नाही."
  },
  "reset cafe system to defaults": {
    "hi": "कैफे सिस्टम को डिफ़ॉल्ट पर रीसेट करें",
    "mr": "कॅफे सिस्टम डीफॉल्टवर रीसेट करा"
  },
  "confirm factory reset": {
    "hi": "फ़ैक्टरी रीसेट की पुष्टि करें",
    "mr": "फॅक्टरी रीसेटची पुष्टी करा"
  },
  "confirm reset": {
    "hi": "रीसेट की पुष्टि करें",
    "mr": "रीसेटची पुष्टी करा"
  },
  "method name": {
    "hi": "माध्यम का नाम",
    "mr": "प्रकाराचे नाव"
  },
  "method name *": {
    "hi": "माध्यम का नाम *",
    "mr": "प्रकाराचे नाव *"
  },
  "quick suggestions": {
    "hi": "त्वरित सुझाव",
    "mr": "जलद सूचना"
  },
  "quick suggestions:": {
    "hi": "त्वरित सुझाव:",
    "mr": "जलद सूचना:"
  },
  "table number / code": {
    "hi": "टेबल नंबर / कोड",
    "mr": "टेबल क्रमांक / कोड"
  },
  "table number / code *": {
    "hi": "टेबल नंबर / कोड *",
    "mr": "टेबल क्रमांक / कोड *"
  },
  "seating capacity": {
    "hi": "बैठने की क्षमता",
    "mr": "आसन क्षमता"
  },
  "floor section": {
    "hi": "फ्लोर सेक्शन",
    "mr": "फ्लोअर विभाग"
  },
  "total revenue": {
    "hi": "कुल राजस्व",
    "mr": "एकूण महसूल"
  },
  "total collected": {
    "hi": "कुल वसूली",
    "mr": "एकूण जमा"
  },
  "pending amount": {
    "hi": "बकाया राशि",
    "mr": "बाकी रक्कम"
  },
  "paid transactions": {
    "hi": "सफल भुगतान",
    "mr": "यशस्वी पेमेंट्स"
  },
  "total bills": {
    "hi": "कुल बिल",
    "mr": "एकूण बिले"
  },
  "period": {
    "hi": "अवधि",
    "mr": "कालावधी"
  },
  "filter period": {
    "hi": "अवधि चुनें",
    "mr": "कालावधी निवडा"
  },
  "filter period:": {
    "hi": "अवधि चुनें:",
    "mr": "कालावधी निवडा:"
  },
  "filter status": {
    "hi": "स्थिति चुनें",
    "mr": "स्थिती निवडा"
  },
  "filter status:": {
    "hi": "स्थिति चुनें:",
    "mr": "स्थिती निवडा:"
  },
  "today": {
    "hi": "आज",
    "mr": "आज"
  },
  "yesterday": {
    "hi": "कल",
    "mr": "काल"
  },
  "week": {
    "hi": "इस सप्ताह",
    "mr": "या आठवड्यात"
  },
  "this week": {
    "hi": "इस सप्ताह",
    "mr": "या आठवड्यात"
  },
  "month": {
    "hi": "इस महीने",
    "mr": "या महिन्यात"
  },
  "this month": {
    "hi": "इस महीने",
    "mr": "या महिन्यात"
  },
  "custom range": {
    "hi": "कस्टम दिनांक",
    "mr": "सानुकूल तारीख"
  },
  "all records": {
    "hi": "सभी रिकॉर्ड्स",
    "mr": "सर्व नोंदी"
  },
  "pending bills": {
    "hi": "बकाया बिल",
    "mr": "प्रलंबित बिले"
  },
  "paid bills": {
    "hi": "चुकता किए गए बिल",
    "mr": "जमा बिले"
  },
  "paid": {
    "hi": "भुगतान प्राप्त",
    "mr": "जमा झाले"
  },
  "pending": {
    "hi": "प्रतीक्षारत / बकाया",
    "mr": "प्रलंबित / बाकी"
  },
  "refunded": {
    "hi": "रिफंड किया गया",
    "mr": "परत केले"
  },
  "bill #": {
    "hi": "बिल क्रमांक",
    "mr": "बिल क्र."
  },
  "table": {
    "hi": "टेबल",
    "mr": "टेबल"
  },
  "amount": {
    "hi": "राशि",
    "mr": "रक्कम"
  },
  "method": {
    "hi": "माध्यम",
    "mr": "प्रकार"
  },
  "time": {
    "hi": "समय",
    "mr": "वेळ"
  },
  "actions": {
    "hi": "क्रियाएँ",
    "mr": "कृती"
  },
  "select custom date range": {
    "hi": "कस्टम दिनांक सीमा चुनें",
    "mr": "तारीख कालावधी निवडा"
  },
  "start date": {
    "hi": "शुरुआती तारीख",
    "mr": "सुरुवातीची तारीख"
  },
  "start date (yyyy-mm-dd)": {
    "hi": "प्रारंभिक दिनांक (YYYY-MM-DD)",
    "mr": "सुरुवातीची तारीख (YYYY-MM-DD)"
  },
  "end date": {
    "hi": "अंतिम तारीख",
    "mr": "शेवटची तारीख"
  },
  "end date (yyyy-mm-dd)": {
    "hi": "अंतिम दिनांक (YYYY-MM-DD)",
    "mr": "शेवटची तारीख (YYYY-MM-DD)"
  },
  "quick presets": {
    "hi": "त्वरित विकल्प",
    "mr": "जलद पर्याय"
  },
  "quick presets:": {
    "hi": "त्वरित विकल्प:",
    "mr": "जलद पर्याय:"
  },
  "last 7 days": {
    "hi": "पिछले 7 दिन",
    "mr": "मागील 7 दिवस"
  },
  "last 14 days": {
    "hi": "पिछले 14 दिन",
    "mr": "मागील 14 दिवस"
  },
  "last 30 days": {
    "hi": "पिछले 30 दिन",
    "mr": "मागील 30 दिवस"
  },
  "select date scope": {
    "hi": "डाउनलोड के लिए श्रेणी चुनें",
    "mr": "डाऊनलोडसाठी श्रेणी निवडा"
  },
  "select date scope:": {
    "hi": "डाउनलोड के लिए श्रेणी चुनें:",
    "mr": "डाऊनलोडसाठी श्रेणी निवडा:"
  },
  "all records (paid + pending)": {
    "hi": "सभी रिकॉर्ड्स (सफल + बकाया)",
    "mr": "सर्व नोंदी (जमा + बाकी)"
  },
  "paid bills only": {
    "hi": "केवल सफल बिल",
    "mr": "फक्त जमा बिले"
  },
  "pending bills only": {
    "hi": "केवल बकाया बिल",
    "mr": "फक्त बाकी बिले"
  },
  "review bills, settle dues, and download payment reports": {
    "hi": "बिल देखें, बकाए का भुगतान करें और पेमेंट रिपोर्ट डाउनलोड करें",
    "mr": "बिले तपासा, बाकी रक्कम जमा करा आणि अहवाल डाउनलोड करा"
  },
  "no payment records found for the selected filter.": {
    "hi": "चुने गए फ़िल्टर के लिए कोई भुगतान रिकॉर्ड नहीं मिला।",
    "mr": "निवडलेल्या फिल्टरसाठी कोणतीही नोंद आढळली नाही."
  },
  "today's sales": {
    "hi": "आज की कुल बिक्री",
    "mr": "आजची एकूण विक्री"
  },
  "active tables": {
    "hi": "सक्रिय टेबल्स",
    "mr": "सक्रिय टेबल्स"
  },
  "pending kots": {
    "hi": "प्रतीक्षारत KOT",
    "mr": "प्रलंबित KOT"
  },
  "orders served": {
    "hi": "पूर्ण ऑर्डर",
    "mr": "पूर्ण झालेल्या ऑर्डर्स"
  },
  "quick actions": {
    "hi": "त्वरित क्रियाएँ",
    "mr": "जलद कृती"
  },
  "sales analytics & trend": {
    "hi": "बिक्री विश्लेषण और रुझान",
    "mr": "विक्री विश्लेषण आणि आलेख"
  },
  "live floor occupancy": {
    "hi": "लाइव फ्लोर ऑक्यूपेंसी",
    "mr": "थेट फ्लोअर उपस्थिती"
  },
  "tables occupied": {
    "hi": "व्यस्त टेबल्स",
    "mr": "सध्या भरलेले टेबल्स"
  },
  "floor capacity": {
    "hi": "हॉल की क्षमता",
    "mr": "हॉलची एकूण क्षमता"
  },
  "revenue breakdown by tender": {
    "hi": "माध्यमानुसार राजस्व विभाजन",
    "mr": "पेमेंट प्रकारानुसार विक्री"
  },
  "top selling menu items": {
    "hi": "सर्वाधिक बिकने वाले व्यंजन",
    "mr": "सर्वाधिक खपाचे पदार्थ"
  },
  "live orders / open bills": {
    "hi": "सक्रिय ऑर्डर्स / चालू बिल",
    "mr": "सध्या सुरू असलेल्या ऑर्डर्स / बिले"
  },
  "shift & till z-report": {
    "hi": "शिफ्ट और गल्ला Z-रिपोर्ट",
    "mr": "शिफ्ट आणि गल्ला Z-अहवाल"
  },
  "privacy mode": {
    "hi": "प्राइवेसी मोड",
    "mr": "गुप्तता मोड"
  },
  "real-time overview of your cafe operations": {
    "hi": "आपके कैफे के कामकाज का रीयल-टाइम अवलोकन",
    "mr": "आपल्या कॅफेच्या दैनंदिन कामकाजाचा थेट आढावा"
  },
  "no active orders right now": {
    "hi": "इस समय कोई सक्रिय ऑर्डर नहीं है",
    "mr": "सध्या कोणतीही ऑर्डर सुरू नाही"
  },
  "search dishes, drinks, combos...": {
    "hi": "व्यंजन, चाय, नाश्ता खोजें...",
    "mr": "पदार्थ, चहा, नाश्ता शोधा..."
  },
  "order type": {
    "hi": "ऑर्डर का प्रकार",
    "mr": "ऑर्डर प्रकार"
  },
  "dine in": {
    "hi": "डाइन-इन (बैठकर)",
    "mr": "हॉटेलमध्ये बसून"
  },
  "takeaway": {
    "hi": "पार्सल (Takeaway)",
    "mr": "पार्सल"
  },
  "delivery": {
    "hi": "होम डिलीवरी",
    "mr": "डिलिव्हरी"
  },
  "select table": {
    "hi": "टेबल चुनें",
    "mr": "टेबल निवडा"
  },
  "current order": {
    "hi": "वर्तमान ऑर्डर",
    "mr": "चालू ऑर्डर"
  },
  "cart is empty": {
    "hi": "कार्ट खाली है",
    "mr": "कार्ट रिकामी आहे"
  },
  "tap on menu items on the left to start adding to bill": {
    "hi": "बिल में जोड़ने के लिए मेन्यू में से व्यंजन चुनें",
    "mr": "बिलामध्ये जोडण्यासाठी मेन्यूमधील पदार्थ निवडा"
  },
  "qty": {
    "hi": "मात्रा",
    "mr": "नग"
  },
  "rate": {
    "hi": "दर",
    "mr": "दर"
  },
  "subtotal": {
    "hi": "उप-कुल",
    "mr": "उप-एकूण"
  },
  "discount": {
    "hi": "छूट (Discount)",
    "mr": "सूट (Discount)"
  },
  "gst / tax": {
    "hi": "कर (GST)",
    "mr": "कर (GST)"
  },
  "service charge": {
    "hi": "सर्विस चार्ज",
    "mr": "सर्व्हिस चार्ज"
  },
  "round off": {
    "hi": "राउंड ऑफ",
    "mr": "राऊंड ऑफ"
  },
  "grand total": {
    "hi": "कुल देय राशि",
    "mr": "एकूण देय रक्कम"
  },
  "total": {
    "hi": "कुल",
    "mr": "एकूण"
  },
  "customer details": {
    "hi": "ग्राहक विवरण",
    "mr": "ग्राहक तपशील"
  },
  "customer name": {
    "hi": "ग्राहक का नाम",
    "mr": "ग्राहकाचे नाव"
  },
  "phone / mobile": {
    "hi": "मोबाइल नंबर",
    "mr": "मोबाईल क्रमांक"
  },
  "quick cash": {
    "hi": "क्विक कैश",
    "mr": "झटपट रोख"
  },
  "split bill": {
    "hi": "बिल विभाजित करें",
    "mr": "बिल विभाजित करा"
  },
  "hold order": {
    "hi": "ऑर्डर होल्ड करें",
    "mr": "ऑर्डर राखून ठेवा"
  },
  "order punching, billing & quick checkout": {
    "hi": "ऑर्डर पंचिंग, बिलिंग और त्वरित चेकआउट",
    "mr": "ऑर्डर घेणे, बिलिंग आणि झटपट चेकआऊट"
  },
  "item added to bill": {
    "hi": "व्यंजन बिल में जोड़ा गया",
    "mr": "पदार्थ बिलामध्ये जोडला"
  },
  "order placed successfully": {
    "hi": "ऑर्डर सफलतापूर्वक भेजी गई",
    "mr": "ऑर्डर यशस्वीरीत्या पाठवली"
  },
  "all floors": {
    "hi": "सभी फ्लोर",
    "mr": "सर्व मजले"
  },
  "available": {
    "hi": "खाली (Available)",
    "mr": "उपलब्ध (Available)"
  },
  "occupied": {
    "hi": "व्यस्त (Occupied)",
    "mr": "व्यस्त (Occupied)"
  },
  "reserved": {
    "hi": "आरक्षित (Reserved)",
    "mr": "राखीव (Reserved)"
  },
  "billed": {
    "hi": "बिल बन गया",
    "mr": "बिल तयार"
  },
  "cleaning": {
    "hi": "सफाई जारी",
    "mr": "स्वच्छता सुरू"
  },
  "seats": {
    "hi": "सीटें",
    "mr": "आसने"
  },
  "guests": {
    "hi": "अतिथि",
    "mr": "पाहुणे"
  },
  "current bill": {
    "hi": "वर्तमान बिल",
    "mr": "चालू बिल"
  },
  "free table": {
    "hi": "टेबल खाली करें",
    "mr": "टेबल मोकळे करा"
  },
  "mark occupied": {
    "hi": "व्यस्त चिह्नित करें",
    "mr": "व्यस्त नोंदवा"
  },
  "reserve": {
    "hi": "आरक्षित करें",
    "mr": "राखीव करा"
  },
  "reserve table": {
    "hi": "टेबल आरक्षित करें",
    "mr": "टेबल राखीव करा"
  },
  "transfer table": {
    "hi": "टेबल बदलें / ट्रांसफर",
    "mr": "टेबल बदला"
  },
  "merge tables": {
    "hi": "टेबल्स जोड़ें",
    "mr": "टेबल्स एकत्र करा"
  },
  "real-time table status and seating management": {
    "hi": "रीयल-टाइम टेबल स्थिति और बैठने की व्यवस्था",
    "mr": "रिअल-टाइम टेबल स्थिती आणि आसन व्यवस्था"
  },
  "no tables found in this section": {
    "hi": "इस सेक्शन में कोई टेबल नहीं मिला",
    "mr": "या विभागात कोणतेही टेबल आढळले नाही"
  },
  "all orders": {
    "hi": "सभी ऑर्डर",
    "mr": "सर्व ऑर्डर्स"
  },
  "preparing": {
    "hi": "बन रहा है (Prep)",
    "mr": "तयार होत आहे"
  },
  "ready": {
    "hi": "तैयार है",
    "mr": "तयार आहे"
  },
  "ready to serve": {
    "hi": "परोसने के लिए तैयार",
    "mr": "वाढण्यासाठी तयार"
  },
  "completed": {
    "hi": "पूर्ण",
    "mr": "पूर्ण"
  },
  "start prep": {
    "hi": "तैयारी शुरू करें",
    "mr": "तयारी सुरू करा"
  },
  "mark ready": {
    "hi": "तैयार मार्क करें",
    "mr": "तयार नोंदवा"
  },
  "mark served": {
    "hi": "परोसा गया मार्क करें",
    "mr": "वाढले म्हणून नोंदवा"
  },
  "elapsed": {
    "hi": "बीता समय",
    "mr": "झालेला वेळ"
  },
  "special instructions": {
    "hi": "विशेष निर्देश",
    "mr": "विशेष सूचना"
  },
  "items to prepare": {
    "hi": "बनाए जाने वाले व्यंजन",
    "mr": "तयार करायचे पदार्थ"
  },
  "live order tickets & preparation station": {
    "hi": "लाइव किचन ऑर्डर टिकट और तैयारी स्टेशन",
    "mr": "थेट किचन ऑर्डर्स आणि स्वयंपाकघर स्थिती"
  },
  "no orders in this station right now": {
    "hi": "इस स्टेशन में अभी कोई ऑर्डर नहीं है",
    "mr": "या विभागात सध्या कोणतीही ऑर्डर नाही"
  },
  "overview": {
    "hi": "अवलोकन",
    "mr": "विहंगावलोकन"
  },
  "sales": {
    "hi": "बिक्री",
    "mr": "विक्री"
  },
  "gst report": {
    "hi": "GST रिपोर्ट",
    "mr": "GST अहवाल"
  },
  "categories": {
    "hi": "श्रेणियाँ",
    "mr": "वर्गवारी"
  },
  "net sales": {
    "hi": "शुद्ध बिक्री",
    "mr": "निव्वळ विक्री"
  },
  "net revenue": {
    "hi": "कुल राजस्व",
    "mr": "एकूण महसूल"
  },
  "total orders": {
    "hi": "कुल ऑर्डर्स",
    "mr": "एकूण ऑर्डर्स"
  },
  "average order value": {
    "hi": "औसत बिल राशि",
    "mr": "सरासरी बिल रक्कम"
  },
  "avg bill": {
    "hi": "औसत बिल",
    "mr": "सरासरी बिल"
  },
  "total tax": {
    "hi": "कुल टैक्स",
    "mr": "एकूण कर"
  },
  "gross revenue": {
    "hi": "सकल राजस्व",
    "mr": "एकूण महसूल"
  },
  "sales breakdown": {
    "hi": "बिक्री विवरण",
    "mr": "विक्री तपशील"
  },
  "top categories": {
    "hi": "शीर्ष श्रेणियाँ",
    "mr": "मुख्य वर्गवारी"
  },
  "payment methods breakdown": {
    "hi": "भुगतान के तरीकों का विवरण",
    "mr": "पेमेंट पद्धतींचे विवरण"
  },
  "tax & gst collected": {
    "hi": "एकत्रित किया गया टैक्स",
    "mr": "जमा झालेला कर"
  },
  "sales performance, gst summaries, and business intelligence": {
    "hi": "बिक्री प्रदर्शन, GST सारांश और व्यावसायिक विश्लेषण",
    "mr": "विक्री अहवाल, GST सारांश आणि व्यवसाय विश्लेषण"
  },
  "category": {
    "hi": "श्रेणी",
    "mr": "वर्गवारी"
  },
  "price": {
    "hi": "कीमत / दर",
    "mr": "किंमत / दर"
  },
  "in stock": {
    "hi": "उपलब्ध (In Stock)",
    "mr": "उपलब्ध (In Stock)"
  },
  "out of stock": {
    "hi": "अनुपलब्ध (Out of Stock)",
    "mr": "संपले (Out of Stock)"
  },
  "veg": {
    "hi": "शाकाहारी (Veg)",
    "mr": "शाकाहारी (Veg)"
  },
  "non-veg": {
    "hi": "मांसाहारी (Non-Veg)",
    "mr": "मांसाहारी (Non-Veg)"
  },
  "egg": {
    "hi": "अंडा (Egg)",
    "mr": "अंडी (Egg)"
  },
  "categories, dishes, pricing, and food stock": {
    "hi": "श्रेणियाँ, व्यंजन, मूल्य निर्धारण और स्टॉक",
    "mr": "वर्गवारी, पदार्थ, दर आणि उपलब्ध साठा"
  },
  "select payment method tag": {
    "hi": "भुगतान का प्रकार चुनें",
    "mr": "पेमेंट प्रकार निवडा"
  },
  "cash tendered": {
    "hi": "प्राप्त नकद राशि",
    "mr": "दिलेली रोख रक्कम"
  },
  "change due": {
    "hi": "वापस करने योग्य राशि",
    "mr": "परत करायची बाकी"
  },
  "change return": {
    "hi": "वापस दी जाने वाली राशि",
    "mr": "परत करायची रक्कम"
  },
  "transaction ref / upi utr": {
    "hi": "ट्रांजेक्शन संदर्भ / UTR",
    "mr": "व्यवहार संदर्भ / UTR"
  },
  "payment notes": {
    "hi": "भुगतान नोट्स / टिप्पणी",
    "mr": "पेमेंट टिप्पणी"
  },
  "complete settlement": {
    "hi": "भुगतान पूर्ण करें",
    "mr": "पेमेंट पूर्ण करा"
  },
  "settle & print": {
    "hi": "चुकता करें व प्रिंट निकालें",
    "mr": "जमा करा व प्रिंट काढा"
  },
  "thermal receipt preview": {
    "hi": "थर्मल रसीद पूर्वावलोकन",
    "mr": "पावती पूर्वावलोकन"
  },
  "collected": {
    "hi": "एकत्रित / वसूली",
    "mr": "एकूण जमा"
  },
  "date filter": {
    "hi": "दिनांक फ़िल्टर",
    "mr": "तारीख फिल्टर"
  },
  "no bills found": {
    "hi": "कोई बिल नहीं मिला",
    "mr": "कोणतेही बिल आढळले नाही"
  },
  "no matching billing records.": {
    "hi": "फ़िल्टर के अनुसार कोई बिल नहीं मिला।",
    "mr": "कोणत्याही बिलाची नोंद आढळली नाही."
  },
  "collect payment": {
    "hi": "भुगतान प्राप्त करें",
    "mr": "पेमेंट जमा करा"
  },
  "filter bills": {
    "hi": "बिल फ़िल्टर करें",
    "mr": "बिले फिल्टर करा"
  },
  "all bills": {
    "hi": "सभी बिल",
    "mr": "सर्व बिले"
  },
  "select date range": {
    "hi": "दिनांक सीमा चुनें",
    "mr": "तारीख कालावधी निवडा"
  },
  "filter billing records between starting and ending dates": {
    "hi": "शुरुआती और अंतिम तारीख के बीच के बिल देखें",
    "mr": "सुरुवातीची व शेवटची तारीख यामधील बिले तपासा"
  },
  "starting date": {
    "hi": "प्रारंभिक दिनांक",
    "mr": "सुरुवातीची तारीख"
  },
  "ending date": {
    "hi": "अंतिम दिनांक",
    "mr": "शेवटची तारीख"
  },
  "apply date range": {
    "hi": "दिनांक सीमा लागू करें",
    "mr": "तारीख कालावधी लागू करा"
  },
  "download payment records": {
    "hi": "पेमेंट रिकॉर्ड्स डाउनलोड करें",
    "mr": "पेमेंट नोंदी डाउनलोड करा"
  },
  "select record scope:": {
    "hi": "रिकॉर्ड श्रेणी चुनें:",
    "mr": "नोंदींची श्रेणी निवडा:"
  },
  "select record scope": {
    "hi": "रिकॉर्ड श्रेणी चुनें",
    "mr": "नोंदींची श्रेणी निवडा"
  },
  "selected date range:": {
    "hi": "चुनी गई दिनांक सीमा:",
    "mr": "निवडलेला तारीख कालावधी:"
  },
  "selected date range": {
    "hi": "चुनी गई दिनांक सीमा",
    "mr": "निवडलेला तारीख कालावधी"
  },
  "records to include:": {
    "hi": "शामिल किए जाने वाले बिल:",
    "mr": "समाविष्ट करायची बिले:"
  },
  "records to include": {
    "hi": "शामिल किए जाने वाले बिल",
    "mr": "समाविष्ट करायची बिले"
  },
  "collected total:": {
    "hi": "कुल वसूली:",
    "mr": "एकूण जमा रक्कम:"
  },
  "collected total": {
    "hi": "कुल वसूली",
    "mr": "एकूण जमा रक्कम"
  },
  "download pdf report": {
    "hi": "PDF रिपोर्ट डाउनलोड करें",
    "mr": "PDF अहवाल डाउनलोड करा"
  },
  "export excel / csv": {
    "hi": "Excel / CSV डाउनलोड करें",
    "mr": "Excel / CSV डाउनलोड करा"
  },
  "incl. gst": {
    "hi": "GST शामिल",
    "mr": "GST समाविष्ट"
  },
  "per customer order": {
    "hi": "प्रति ग्राहक औसत",
    "mr": "प्रत्येक ग्राहक सरासरी"
  },
  "live kitchen queue": {
    "hi": "लाइव किचन कतार",
    "mr": "थेट किचन रांग"
  },
  "settled payments": {
    "hi": "सफल भुगतान",
    "mr": "जमा पेमेंट्स"
  },
  "live kitchen": {
    "hi": "लाइव किचन",
    "mr": "थेट स्वयंपाकघर"
  },
  "floor tables": {
    "hi": "फ्लोर टेबल्स",
    "mr": "फ्लोअर टेबल्स"
  },
  "original tax invoice": {
    "hi": "टैक्स इनवॉइस (मूल प्रति)",
    "mr": "कर पावती (मूळ प्रत)"
  },
  "inv": {
    "hi": "इनवॉइस",
    "mr": "पावती"
  },
  "order": {
    "hi": "ऑर्डर",
    "mr": "ऑर्डर"
  },
  "guest": {
    "hi": "अतिथि / ग्राहक",
    "mr": "ग्राहक"
  },
  "item": {
    "hi": "व्यंजन",
    "mr": "पदार्थ"
  },
  "amount paid": {
    "hi": "भुगतान की गई राशि",
    "mr": "दिलेली रक्कम"
  },
  "cash received": {
    "hi": "प्राप्त नकद",
    "mr": "मिळालेली रोख"
  },
  "change returned": {
    "hi": "वापस दी गई राशि",
    "mr": "परत केलेली रक्कम"
  },
  "txn ref": {
    "hi": "ट्रांजेक्शन संदर्भ",
    "mr": "व्यवहार संदर्भ"
  },
  "kitchen order ticket (kot)": {
    "hi": "किचन ऑर्डर टिकट (KOT)",
    "mr": "किचन ऑर्डर तिकीट (KOT)"
  },
  "kot #": {
    "hi": "KOT क्र.",
    "mr": "KOT क्र."
  },
  "note": {
    "hi": "नोट",
    "mr": "नोंद"
  },
  "total items": {
    "hi": "कुल व्यंजन",
    "mr": "एकूण पदार्थ"
  },
  "item description": {
    "hi": "व्यंजन विवरण",
    "mr": "पदार्थ तपशील"
  },
  "summary items": {
    "hi": "कुल सारांश",
    "mr": "एकूण सारांश"
  },
  "official cafe tax invoice": {
    "hi": "आधिकारिक कैफे टैक्स इनवॉइस",
    "mr": "अधिकृत कॅफे कर पावती"
  },
  "original customer copy": {
    "hi": "मूल ग्राहक प्रति",
    "mr": "मूळ ग्राहक प्रत"
  },
  "grand total paid": {
    "hi": "कुल देय / चुकता राशि",
    "mr": "एकूण जमा रक्कम"
  },
  "print receipt (bt)": {
    "hi": "रसीद प्रिंट करें (ब्लूटूथ)",
    "mr": "पावती प्रिंट करा (ब्लूटूथ)"
  },
  "qty × rate": {
    "hi": "मात्रा × दर",
    "mr": "नग × दर"
  },
  "order items summary": {
    "hi": "ऑर्डर व्यंजन सारांश",
    "mr": "ऑर्डर पदार्थ सारांश"
  },
  "sign in to continue": {
    "hi": "जारी रखने के लिए लॉगिन करें",
    "mr": "पुढे जाण्यासाठी लॉगिन करा"
  },
  "sign in": {
    "hi": "लॉगिन करें",
    "mr": "लॉगिन करा"
  },
  "username": {
    "hi": "यूज़रनेम",
    "mr": "वापरकर्ता नाव"
  },
  "password": {
    "hi": "पासवर्ड",
    "mr": "पासवर्ड"
  },
  "cafe management": {
    "hi": "कैफे प्रबंधन",
    "mr": "कॅफे व्यवस्थापन"
  },
  "default credentials: admin / admin": {
    "hi": "डिफ़ॉल्ट लॉगिन: admin / admin",
    "mr": "डीफॉल्ट लॉगिन: admin / admin"
  },
  "new business? setup with get started": {
    "hi": "नया व्यवसाय? शुरुआत करें",
    "mr": "नवीन व्यवसाय? सुरुवात करा"
  },
  "configure backend server ip": {
    "hi": "बैकएंड सर्वर IP सेट करें",
    "mr": "बॅकएंड सर्व्हर IP सेट करा"
  },
  "sent to kitchen!": {
    "hi": "किचन में भेजा गया!",
    "mr": "किचनमध्ये पाठवले!"
  },
  "sent to kitchen": {
    "hi": "किचन में भेजा गया",
    "mr": "किचनमध्ये पाठवले"
  },
  "is occupied": {
    "hi": "व्यस्त है",
    "mr": "व्यस्त आहे"
  },
  "next": {
    "hi": "अगला",
    "mr": "पुढील"
  },
  "previous": {
    "hi": "पिछला",
    "mr": "मागील"
  },
  "page": {
    "hi": "पृष्ठ",
    "mr": "पान"
  },
  "total operating expenses": {
    "hi": "कुल संचालन व्यय",
    "mr": "एकूण ऑपरेटिंग खर्च"
  },
  "tax rate (%)": {
    "hi": "टैक्स दर (%)",
    "mr": "कर दर (%)"
  },
  "tax rate": {
    "hi": "टैक्स दर",
    "mr": "कर दर"
  },
  "modifier groups": {
    "hi": "मोडिफ़ायर ग्रुप्स",
    "mr": "सुधारणा गट"
  },
  "reserved for": {
    "hi": "आरक्षित:",
    "mr": "राखीव:"
  },
  "arrival time": {
    "hi": "आगमन समय",
    "mr": "येण्याची वेळ"
  },
  "table on hold": {
    "hi": "टेबल होल्ड पर है",
    "mr": "टेबल राखीव आहे"
  },
  "date": {
    "hi": "दिनांक",
    "mr": "तारीख"
  },
  "shift summary": {
    "hi": "शिफ्ट सारांश",
    "mr": "शिफ्ट सारांश"
  },
  "walk-in": {
    "hi": "वॉक-इन ग्राहक",
    "mr": "थेट ग्राहक"
  },
  "get started": {
    "hi": "शुरू करें",
    "mr": "सुरुवात करा"
  },
  "business registration": {
    "hi": "व्यवसाय पंजीकरण",
    "mr": "व्यवसाय नोंदणी"
  },
  "enter your cafe details and administrative credentials": {
    "hi": "अपने कैफे का विवरण और एडमिन क्रेडेंशियल दर्ज करें",
    "mr": "आपल्या कॅफेचा तपशील आणि प्रशासकीय माहिती भरा"
  },
  "cafe / business name": {
    "hi": "कैफे / व्यवसाय का नाम",
    "mr": "कॅफे / व्यवसायाचे नाव"
  },
  "owner / manager full name": {
    "hi": "मालिक / प्रबंधक का पूरा नाम",
    "mr": "मालक / व्यवस्थापकाचे पूर्ण नाव"
  },
  "mobile number": {
    "hi": "मोबाइल नंबर",
    "mr": "मोबाईल क्रमांक"
  },
  "single choice (radio)": {
    "hi": "एकल विकल्प (रेडियो)",
    "mr": "एकच पर्याय (रेडिओ)"
  },
  "multiple choices (checkbox)": {
    "hi": "एकाधिक विकल्प (चेकबॉक्स)",
    "mr": "अनेक पर्याय (चेकबॉक्स)"
  },
  "load presets": {
    "hi": "प्रीसेट लोड करें",
    "mr": "प्रीसेट लोड करा"
  },
  "no modifier groups added yet.": {
    "hi": "कोई संशोधन समूह नहीं जोड़ा गया।",
    "mr": "अद्याप कोणतेही गट जोडले नाहीत."
  },
  "or print via laptop spooler": {
    "hi": "या कंप्यूटर प्रिंटर से प्रिंट करें",
    "mr": "किंवा संगणक प्रिंटरद्वारे प्रिंट करा"
  },
  "choose your business": {
    "hi": "अपना व्यवसाय चुनें",
    "mr": "तुमचा व्यवसाय निवडा"
  },
  "select the operational model that matches your venue": {
    "hi": "अपने प्रतिष्ठान के अनुसार मॉडल चुनें",
    "mr": "तुमच्या व्यवसायानुसार मॉडेल निवडा"
  },
  "business": {
    "hi": "व्यवसाय",
    "mr": "व्यवसाय"
  },
  "profile": {
    "hi": "प्रोफाइल",
    "mr": "प्रोफाइल"
  },
  "plan": {
    "hi": "प्लान",
    "mr": "प्लॅन"
  },
  "launch": {
    "hi": "शुरू करें",
    "mr": "सुरू करा"
  },
  "continue to business setup": {
    "hi": "व्यवसाय सेटअप पर आगे बढ़ें",
    "mr": "व्यवसाय सेटअपवर पुढे जा"
  },
  "email address": {
    "hi": "ईमेल पता",
    "mr": "ईमेल पत्ता"
  },
  "operating address": {
    "hi": "कार्यरत पता",
    "mr": "कामाचा पत्ता"
  },
  "state": {
    "hi": "राज्य",
    "mr": "राज्य"
  },
  "gstin (optional)": {
    "hi": "GSTIN (वैकल्पिक)",
    "mr": "GSTIN (पर्यायी)"
  },
  "15-char tax id": {
    "hi": "15-अंकीय टैक्स आईडी",
    "mr": "15-अंकी टॅक्स आयडी"
  },
  "admin password": {
    "hi": "एडमिन पासवर्ड",
    "mr": "अॅडमिन पासवर्ड"
  },
  "confirm password": {
    "hi": "पासवर्ड पुष्टि करें",
    "mr": "पासवर्ड खात्री करा"
  },
  "security": {
    "hi": "सुरक्षा",
    "mr": "सुरक्षा"
  },
  "weak": {
    "hi": "कमजोर",
    "mr": "कमकुवत"
  },
  "fair": {
    "hi": "साधारण",
    "mr": "साधारण"
  },
  "good": {
    "hi": "अच्छा",
    "mr": "चांगले"
  },
  "strong": {
    "hi": "मजबूत",
    "mr": "मजबूत"
  },
  "continue to plans": {
    "hi": "प्लान चयन पर जाएं",
    "mr": "प्लॅन निवडीवर जा"
  },
  "select your plan": {
    "hi": "अपना प्लान चुनें",
    "mr": "तुमचा प्लॅन निवडा"
  },
  "flexible plans designed to grow with your business": {
    "hi": "आपके व्यवसाय के विकास के लिए उपयुक्त प्लान",
    "mr": "तुमच्या व्यवसायाच्या वाढीसाठी योग्य प्लॅन"
  },
  "monthly billing": {
    "hi": "मासिक बिलिंग",
    "mr": "मासिक बिलिंग"
  },
  "annual billing": {
    "hi": "वार्षिक बिलिंग",
    "mr": "वार्षिक बिलिंग"
  },
  "save 20%": {
    "hi": "20% की बचत",
    "mr": "20% बचत"
  },
  "most popular": {
    "hi": "सर्वाधिक लोकप्रिय",
    "mr": "सर्वाधिक लोकप्रिय"
  },
  "selected plan": {
    "hi": "चयनित प्लान",
    "mr": "निवडलेला प्लॅन"
  },
  "tap to choose": {
    "hi": "चुनने के लिए टैप करें",
    "mr": "निवडण्यासाठी टॅप करा"
  },
  "review & confirm": {
    "hi": "समीक्षा और पुष्टि करें",
    "mr": "तपासा आणि पुष्टी करा"
  },
  "review & activate terminal": {
    "hi": "समीक्षा और टर्मिनल सक्रिय करें",
    "mr": "तपासा आणि टर्मिनल सक्रिय करा"
  },
  "verify setup configuration before deploying your cafe": {
    "hi": "कैफे शुरू करने से पहले विवरण सत्यापित करें",
    "mr": "कॅफे सुरू करण्यापूर्वी तपशील तपासा"
  },
  "ready to launch": {
    "hi": "शुरू करने के लिए तैयार",
    "mr": "सुरू करण्यासाठी सज्ज"
  },
  "owner / in-charge": {
    "hi": "मालिक / प्रभारी",
    "mr": "मालक / प्रभारी"
  },
  "contact number": {
    "hi": "संपर्क नंबर",
    "mr": "संपर्क क्रमांक"
  },
  "gstin tax id": {
    "hi": "GSTIN टैक्स आईडी",
    "mr": "GSTIN टॅक्स आयडी"
  },
  "unregistered (regular composition)": {
    "hi": "पंजीकृत नहीं (नियमित कंपोजिशन)",
    "mr": "नोंदणीकृत नाही (नियमित कंपोझिशन)"
  },
  "subscribed tier": {
    "hi": "सदस्यता श्रेणी",
    "mr": "सबस्क्रिप्शन प्रकार"
  },
  "annual (20% off)": {
    "hi": "वार्षिक (20% छूट)",
    "mr": "वार्षिक (20% सूट)"
  },
  "monthly standard": {
    "hi": "मासिक मानक",
    "mr": "मासिक मानक"
  },
  "+ applicable taxes": {
    "hi": "+ लागू कर",
    "mr": "+ लागू कर"
  },
  "setup cafe & launch": {
    "hi": "कैफे सेटअप और शुरू करें",
    "mr": "कॅफे सेटअप करा आणि सुरू करा"
  },
  "gst & sales": {
    "hi": "GST और बिक्री",
    "mr": "GST आणि विक्री"
  },
  "upi / qr code": {
    "hi": "UPI / QR कोड",
    "mr": "UPI / QR कोड"
  },
  "card (pos)": {
    "hi": "कार्ड (POS)",
    "mr": "कार्ड (POS)"
  },
  "cash in till": {
    "hi": "गल्ले में नकद",
    "mr": "गल्ल्यातील रोख"
  },
  "move active order to another empty table": {
    "hi": "सक्रिय ऑर्डर को किसी अन्य खाली टेबल पर ले जाएं",
    "mr": "सक्रिय ऑर्डर दुसऱ्या रिकाम्या टेबलवर हलवा"
  },
  "execute table transfer": {
    "hi": "टेबल ट्रांसफर करें",
    "mr": "टेबल ट्रान्सफर करा"
  },
  "confirm reservation": {
    "hi": "आरक्षण की पुष्टि करें",
    "mr": "आरक्षणाची पुष्टी करा"
  },
  "select destination table": {
    "hi": "गंतव्य टेबल चुनें",
    "mr": "नवीन टेबल निवडा"
  },
  "boutique cafe & bistro": {
    "hi": "बुटीक कैफे और बिस्ट्रो",
    "mr": "बुटीक कॅफे आणि बिस्ट्रो"
  },
  "hotel & restaurant": {
    "hi": "होटल और रेस्टोरेंट",
    "mr": "हॉटेल आणि रेस्टॉरंट"
  },
  "mess & dining": {
    "hi": "मेस और डाइनिंग",
    "mr": "मेस आणि डायनिंग"
  },
  "manager": {
    "hi": "प्रबंधक",
    "mr": "व्यवस्थापक"
  },
  "billing": {
    "hi": "बिलिंग",
    "mr": "बिलिंग"
  },
  "mo": {
    "hi": "माह",
    "mr": "महिना"
  },
  "yr": {
    "hi": "वर्ष",
    "mr": "वर्ष"
  }
};
