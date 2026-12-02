export type CafeLanguage = 'English' | 'Hindi' | 'Marathi';

export interface LocalizedReceiptLabels {
  taxInvoice: string;
  billNo: string;
  table: string;
  counter: string;
  date: string;
  cashier: string;
  itemHeader: string;
  qtyPriceHeader: string;
  totalHeader: string;
  subtotal: string;
  cgst: string;
  sgst: string;
  serviceCharge: string;
  roundOff: string;
  grandTotal: string;
  paymentMethod: string;
  guestWifi: string;
  wifiKey: string;
  poweredBy: string;
}

export interface LocalizedSampleItem {
  itemName: string;
  quantity: number;
  unitPrice: number;
  totalPrice: number;
  notes?: string;
}

export interface LocalizedDefaults {
  tagline: string;
  receiptHeader: string;
  receiptFooter: string;
  invoicePrefix: string;
  tablePrefix: string;
  receiptLabels: LocalizedReceiptLabels;
  sampleItems: LocalizedSampleItem[];
  tableSections: {
    mainHall: string;
    terrace: string;
    privateDining: string;
  };
  tableStatuses: {
    available: string;
    occupied: string;
    billing: string;
  };
  paymentPresets: {
    cash: { name: string; desc: string };
    upi: { name: string; desc: string };
    card: { name: string; desc: string };
    wallet: { name: string; desc: string };
    netBanking: { name: string; desc: string };
    due: { name: string; desc: string };
    cheque: { name: string; desc: string };
  };
}

export interface CafeSettingsTranslations {
  // Global & Header
  pageTitle: string;
  activeConfigBadge: string;
  pageSubtitle: string;
  backendConnected: string;
  backendDisconnected: string;
  refreshBtn: string;
  resetBtn: string;
  saveBtn: string;
  savingBtn: string;
  unsavedBadge: string;
  savedBadge: string;
  discardBtn: string;
  saveProfileBtn: string;
  applyBtn: string;
  enabledText: string;
  disabledText: string;
  activeBadge: string;
  enableBtn: string;
  deleteBtn: string;
  offlineBannerTitle: string;
  offlineBannerDesc: string;
  offlineAlertTag: string;
  retryBtn: string;
  langSelectorTitle: string;
  langChangedToast: string;

  // Tabs
  tabBusiness: string;
  tabTax: string;
  tabPayments: string;
  tabReceipt: string;
  tabReceiptPreview: string;
  tabPrinter: string;
  tabTables: string;
  tabPos: string;
  tabOrders: string;
  tabAccount: string;
  tabLanguage: string;

  // Language Module Tab
  langModuleHeader: string;
  langModuleSubtitle: string;
  currentActiveLang: string;
  activeLangBadge: string;
  clickToSwitchPrompt: string;
  langEnglishTitle: string;
  langEnglishSubtitle: string;
  langHindiTitle: string;
  langHindiSubtitle: string;
  langMarathiTitle: string;
  langMarathiSubtitle: string;
  termsGlossaryTitle: string;
  termsGlossarySubtitle: string;
  regionalFormatTitle: string;
  regionalFormatSubtitle: string;
  currencyPlacementLabel: string;
  numberingFormatLabel: string;
  dateFormatLabel: string;
  saveLangNotice: string;

  // Business Tab
  businessHeader: string;
  businessSubtitle: string;
  brandLogoTitle: string;
  officialLogoLabel: string;
  logoDesc: string;
  uploadLogoBtn: string;
  uploadImageBtn: string;
  changeLogoBtn: string;
  pasteUrlBtn: string;
  removeLogoBtn: string;
  noLogoText: string;
  logoRecommendedText: string;
  cafeNameLabel: string;
  cafeNamePlaceholder: string;
  cafeNameHelper: string;
  taglineLabel: string;
  taglinePlaceholder: string;
  taglineHelper: string;
  ownerLabel: string;
  ownerPlaceholder: string;
  ownerHelper: string;
  phoneLabel: string;
  phonePlaceholder: string;
  phoneHelper: string;
  emailLabel: string;
  emailPlaceholder: string;
  emailHelper: string;
  addressLabel: string;
  addressPlaceholder: string;
  addressHelper: string;
  pinLabel: string;
  pinPlaceholder: string;
  pinHelper: string;
  websiteLabel: string;
  websitePlaceholder: string;
  websiteHelper: string;
  gstinLabel: string;
  gstinPlaceholder: string;
  gstinHelper: string;
  currencyLabel: string;
  currencyHelper: string;
  timezoneLabel: string;
  saveBusinessCardTitle: string;
  saveBusinessCardDesc: string;

  // Tax Tab
  taxHeader: string;
  taxSubtitle: string;
  gstEnableTitle: string;
  gstEnableDesc: string;
  gstRateLabel: string;
  gstRateDesc: string;
  gstRatePercentage: string;
  splitGstTitle: string;
  splitGstDesc: string;
  cgstLabel: string;
  sgstLabel: string;
  cgstRateLabel: string;
  sgstRateLabel: string;
  gstPresetsTitle: string;
  gstPreset5: string;
  gstPreset12: string;
  gstPreset18: string;
  serviceChargeEnableTitle: string;
  serviceChargeEnableDesc: string;
  serviceChargeRateLabel: string;
  serviceChargePercentage: string;
  roundOffTitle: string;
  roundOffDesc: string;
  liveCalcTitle: string;
  subtotalLabel: string;
  gstSplitLabel: string;
  cgstAmountLabel: string;
  sgstAmountLabel: string;
  serviceChargeLabel: string;
  roundOffLabel: string;
  finalBillTotalLabel: string;

  // Payments Tab
  paymentsHeader: string;
  paymentsSubtitle: string;
  acceptedTendersHeader: string;
  acceptedTendersSubtitle: string;
  activeInPosCheckout: string;
  clickTagToToggle: string;
  standardMethodsTitle: string;
  customTagsTitle: string;
  customTagsSubtitle: string;
  addTagBtn: string;
  counterOperationNotice: string;
  cashTitle: string;
  cashDesc: string;
  upiTitle: string;
  upiDesc: string;
  upiIdLabel: string;
  upiIdPlaceholder: string;
  merchantIdLabel: string;
  merchantIdPlaceholder: string;
  cardsTitle: string;
  cardsDesc: string;
  walletsTitle: string;
  walletsDesc: string;
  customMethodsTitle: string;
  addMethodBtn: string;
  customMethodPlaceholder: string;

  // Receipt Tab
  receiptHeader: string;
  receiptSubtitle: string;
  receiptHeaderTitle: string;
  receiptHeaderSubtitle: string;
  invoicePrefixLabel: string;
  nextInvoiceLabel: string;
  receiptHeaderLabel: string;
  receiptFooterLabel: string;
  showGstinLabel: string;
  showAddressLabel: string;
  showTaxBreakdownLabel: string;
  showWifiLabel: string;
  wifiSsidLabel: string;
  wifiPassLabel: string;
  showGstinCheck: string;
  showAddressContactCheck: string;
  showTaxBreakdownCheck: string;
  saveReceiptBtn: string;

  // Receipt Preview Tab
  previewHeader: string;
  previewSubtitle: string;
  paperSizeLabel: string;
  orderModeLabel: string;
  dineInMode: string;
  takeawayMode: string;
  printPreviewBtn: string;
  rollWidthLabel: string;
  orderContextLabel: string;
  standard80mm: string;
  compact58mm: string;
  dineInContext: string;
  takeawayContext: string;
  printSampleTest: string;

  // Printer Tab
  printerHeader: string;
  printerSubtitle: string;
  printerHeaderTitle: string;
  printerHeaderSubtitle: string;
  receiptPrinterProfileLabel: string;
  receiptPrinterLabel: string;
  autoPrintReceiptTitle: string;
  autoPrintReceiptDesc: string;
  kotPrinterTitle: string;
  kotPrinterDesc: string;
  autoPrintKotTitle: string;
  autoPrintKotDesc: string;
  scannerTitle: string;
  receiptCopiesLabel: string;
  receiptCopiesOption1: string;
  receiptCopiesOption2: string;
  kotCopiesLabel: string;
  printKotSentCheck: string;
  printReceiptPaymentCheck: string;
  testPrinterBtn: string;
  testPrinterOutputBtn: string;

  // Tables Tab
  tablesHeader: string;
  tablesSubtitle: string;
  tablesHeaderTitle: string;
  tablesHeaderSubtitle: string;
  tablePrefixLabel: string;
  tablePrefixDesc: string;
  defaultCapacityLabel: string;
  activeFloorTablesLabel: string;
  configuredTablesCount: string;
  syncTableCountBtn: string;
  tableNameLabel: string;
  seatsLabel: string;
  sectionLabel: string;
  guestsSuffix: string;
  totalTablesRegistered: string;
  addTableBtn: string;
  tableNumCol: string;
  tableSeatsCol: string;
  tableZoneCol: string;
  tableStatusCol: string;
  actionsCol: string;
  noTablesText: string;
  confirmDeleteTable: string;
  sectionMainHall: string;
  sectionTerrace: string;
  sectionPrivateDining: string;
  statusAvailable: string;
  statusOccupied: string;
  statusBilling: string;

  // POS Tab
  posHeader: string;
  posSubtitle: string;
  defaultOrderTypeLabel: string;
  orderPrefixLabel: string;
  hideOutOfStockTitle: string;
  hideOutOfStockDesc: string;
  hideSoldOutLabel: string;
  hideSoldOutDesc: string;
  menuCatalogTitle: string;
  menuCatalogDesc: string;
  openMenuBtn: string;
  autoSaveTitle: string;
  autoSaveDesc: string;

  // Orders Tab
  ordersHeader: string;
  ordersSubtitle: string;
  orderPreferencesTitle: string;
  orderPreferencesDesc: string;
  dineInOption: string;
  takeawayOption: string;
  deliveryOption: string;
  activeOrderTypesHeader: string;
  enableDineInCheck: string;
  enableTakeawayCheck: string;
  enableDeliveryCheck: string;
  dineInTitle: string;
  dineInDesc: string;
  takeawayTitle: string;
  takeawayDesc: string;
  deliveryTitle: string;
  deliveryDesc: string;

  // Account Tab
  accountHeader: string;
  accountSubtitle: string;
  securityHeaderTitle: string;
  securityHeaderSubtitle: string;
  terminalPasswordTitle: string;
  terminalPasswordDesc: string;
  passwordCardTitle: string;
  changePassBtn: string;
  resetCardTitle: string;
  resetCardDesc: string;
  resetDataTitle: string;
  resetDataDesc: string;
  resetDataBtn: string;
  factoryResetBtn: string;

  // Modals
  closeBtn: string;
  cancelBtn: string;
  confirmBtn: string;
  resetModalTitle: string;
  resetModalBody: string;
  passModalTitle: string;
  currentPassLabel: string;
  newPassLabel: string;
  confirmPassLabel: string;
}

export const localizedCafeDefaults: Record<CafeLanguage, LocalizedDefaults> = {
  English: {
    tagline: 'Specialty Coffee & Artisan Bakery',
    receiptHeader: 'Welcome to AJALKAR Cafe & Bistro!',
    receiptFooter: 'Thank you for dining with us! Please visit again.',
    invoicePrefix: 'INV-',
    tablePrefix: 'T',
    receiptLabels: {
      taxInvoice: 'TAX INVOICE',
      billNo: 'Bill #:',
      table: 'Table:',
      counter: 'Counter: Takeaway',
      date: 'Date:',
      cashier: 'Cashier:',
      itemHeader: 'ITEM',
      qtyPriceHeader: 'QTY x PRICE',
      totalHeader: 'TOTAL',
      subtotal: 'Subtotal:',
      cgst: 'CGST',
      sgst: 'SGST',
      serviceCharge: 'Service Charge',
      roundOff: 'Round Off:',
      grandTotal: 'GRAND TOTAL:',
      paymentMethod: 'Payment Method:',
      guestWifi: 'Guest WiFi:',
      wifiKey: 'Key:',
      poweredBy: 'Powered by Ajalkar POS',
    },
    sampleItems: [
      { itemName: 'Cappuccino (Large)', quantity: 2, unitPrice: 160, totalPrice: 320, notes: 'Almond Milk' },
      { itemName: 'Paneer Tikka Sandwich', quantity: 1, unitPrice: 220, totalPrice: 220, notes: 'Grilled' },
      { itemName: 'Blueberry Muffin', quantity: 1, unitPrice: 110, totalPrice: 110 },
    ],
    tableSections: {
      mainHall: 'Main Hall',
      terrace: 'Terrace',
      privateDining: 'Private Dining',
    },
    tableStatuses: {
      available: 'AVAILABLE',
      occupied: 'OCCUPIED',
      billing: 'BILLING',
    },
    paymentPresets: {
      cash: { name: 'Cash Tender', desc: 'Physical currency tender with automatic change calculation' },
      upi: { name: 'UPI / Dynamic QR', desc: 'Instant QR code scan via GPay, PhonePe, Paytm' },
      card: { name: 'Credit / Debit Card', desc: 'Physical POS terminal swipe / tap / contactless card payments' },
      wallet: { name: 'Digital Wallet', desc: 'Prepaid mobile money balances & wallet settlements' },
      netBanking: { name: 'Net Banking / IMPS', desc: 'Direct online bank transfer / IMPS / RTGS for event bookings' },
      due: { name: 'Due / Guest Ledger', desc: 'Pay-later ledger for regular patrons & corporate accounts' },
      cheque: { name: 'Cheque / Voucher', desc: 'Physical cheques, party advance drafts & food vouchers' },
    },
  },

  Hindi: {
    tagline: 'स्पेशलिटी कॉफ़ी एवं ताज़ा बेकरी',
    receiptHeader: 'अजलकार कैफ़े एवं बिस्ट्रो में आपका स्वागत है!',
    receiptFooter: 'हमारी सेवा का अवसर देने के लिए बहुत-बहुत धन्यवाद! पुनः पधारें।',
    invoicePrefix: 'बिल-',
    tablePrefix: 'T',
    receiptLabels: {
      taxInvoice: 'कर बीजक (TAX INVOICE)',
      billNo: 'बिल क्र.:',
      table: 'टेबल:',
      counter: 'काउंटर: पार्सल',
      date: 'दिनांक:',
      cashier: 'कैशियर:',
      itemHeader: 'आइटम',
      qtyPriceHeader: 'मात्रा x दर',
      totalHeader: 'कुल',
      subtotal: 'उप-कुल:',
      cgst: 'केंद्रीय जीएसटी (CGST)',
      sgst: 'राज्य जीएसटी (SGST)',
      serviceCharge: 'सेवा शुल्क',
      roundOff: 'राउंड ऑफ:',
      grandTotal: 'कुल देय राशि:',
      paymentMethod: 'भुगतान प्रकार:',
      guestWifi: 'अतिथि वाई-फ़ाई:',
      wifiKey: 'पासवर्ड:',
      poweredBy: 'अजलकार पीओएस द्वारा संचालित',
    },
    sampleItems: [
      { itemName: 'कैपुचीनो कॉफ़ी (लार्ज)', quantity: 2, unitPrice: 160, totalPrice: 320, notes: 'बादाम दूध' },
      { itemName: 'पनीर टिक्का सैंडविच', quantity: 1, unitPrice: 220, totalPrice: 220, notes: 'ग्रिल्ड' },
      { itemName: 'ताज़ा ब्लूबेरी मफ़िन', quantity: 1, unitPrice: 110, totalPrice: 110 },
    ],
    tableSections: {
      mainHall: 'मुख्य हॉल',
      terrace: 'छत / बालकनी',
      privateDining: 'प्राइवेट डाइनिंग',
    },
    tableStatuses: {
      available: 'उपलब्ध',
      occupied: 'व्यस्त',
      billing: 'बिलिंग जारी',
    },
    paymentPresets: {
      cash: { name: 'नकद भुगतान (Cash)', desc: 'काउंटर पर भौतिक मुद्रा नकद भुगतान एवं छुट्टे की स्वतः गणना' },
      upi: { name: 'यूपीआई / क्यूआर कोड', desc: 'गूगल पे, फोनपे, पेटीएम एवं भीम ऐप से त्वरित क्यूआर स्कैन' },
      card: { name: 'क्रेडिट / डेबिट कार्ड', desc: 'कार्ड स्वाइप मशीन टर्मिनल द्वारा संपर्क रहित भुगतान' },
      wallet: { name: 'डिजिटल वॉलेट', desc: 'मोबाइल वॉलेट बैलेंस एवं कॉर्पोरेट प्रीपेड फूड पास' },
      netBanking: { name: 'नेट बैंकिंग / आईएमपीएस', desc: 'बड़ी पार्टियों व बुकिंग के लिए सीधा बैंक खाता ट्रांसफर' },
      due: { name: 'उधार खाता / लेज़र', desc: 'नियमित ग्राहकों एवं कॉर्पोरेट खातों के लिए बाद में भुगतान' },
      cheque: { name: 'चेक / फूड वाउचर', desc: 'बैंक चेक, इवेंट एडवांस ड्राफ्ट एवं डिस्काउंट वाउचर' },
    },
  },

  Marathi: {
    tagline: 'उत्कृष्ट कॉफी आणि चविष्ट बेकरी',
    receiptHeader: 'अजलकार कॅफे आणि बिस्ट्रो मध्ये आपले सहर्ष स्वागत आहे!',
    receiptFooter: 'आमच्या कॅफेला भेट दिल्याबद्दल मनःपूर्वक धन्यवाद! पुन्हा अवश्य या.',
    invoicePrefix: 'पावती-',
    tablePrefix: 'T',
    receiptLabels: {
      taxInvoice: 'कर देयक / पावती (TAX INVOICE)',
      billNo: 'पावती क्र.:',
      table: 'टेबल:',
      counter: 'काउंटर: पार्सल',
      date: 'दिनांक:',
      cashier: 'बिलिंग काउंटर:',
      itemHeader: 'पदार्थ',
      qtyPriceHeader: 'नग x दर',
      totalHeader: 'रक्कम',
      subtotal: 'उप-एकूण:',
      cgst: 'केंद्रीय कर (CGST)',
      sgst: 'राज्य कर (SGST)',
      serviceCharge: 'सेवा शुल्क',
      roundOff: 'राउंड ऑफ:',
      grandTotal: 'एकूण देय रक्कम:',
      paymentMethod: 'भरणा पद्धत:',
      guestWifi: 'कॅफे वाय-फाय:',
      wifiKey: 'पासवर्ड:',
      poweredBy: 'अजलकार पीओएस प्रणाली',
    },
    sampleItems: [
      { itemName: 'कॅप्युचिनो कॉफी (मोठी)', quantity: 2, unitPrice: 160, totalPrice: 320, notes: 'बदाम दूध' },
      { itemName: 'पनीर टिक्का सँडविच', quantity: 1, unitPrice: 220, totalPrice: 220, notes: 'ग्रिल्ड' },
      { itemName: 'चविष्ट ब्लूबेरी मफिन', quantity: 1, unitPrice: 110, totalPrice: 110 },
    ],
    tableSections: {
      mainHall: 'मुख्य हॉल',
      terrace: 'गच्ची / बाल्कनी',
      privateDining: 'स्वतंत्र बैठक कक्ष',
    },
    tableStatuses: {
      available: 'उपलब्ध',
      occupied: 'व्यस्त',
      billing: 'बिलिंग चालू',
    },
    paymentPresets: {
      cash: { name: 'रोख रक्कम (Cash)', desc: 'काउंटरवर रोख पैसे स्वीकारून सुट्या पैशांची स्वयंचलित गणना' },
      upi: { name: 'यूपीआय / डायनॅमिक QR', desc: 'फोनपे, गुगल पे, पेटीएम द्वारे त्वरित स्कॅन करून बिल भरणा' },
      card: { name: 'डेबिट / क्रेडिट कार्ड', desc: 'कार्ड स्वाइप / टॅप मशीनद्वारे सुरक्षित कार्ड पेमेंट' },
      wallet: { name: 'डिजिटल पाकीट (Wallet)', desc: 'मोबाईल वॉलेट आणि कॉर्पोरेट मील पास स्वीकारण्याची सुविधा' },
      netBanking: { name: 'नेट बँकिंग / ट्रान्सफर', desc: 'विशेष कार्यक्रम बुकिंगसाठी थेट बँक खात्यात ट्रान्सफर' },
      due: { name: 'उधार नोंद / खातेवही', desc: 'नियमित ग्राहक आणि कॉर्पोरेट खात्यांसाठी नंतर देय नोंद' },
      cheque: { name: 'धनादेश (Cheque) / व्हाऊचर', desc: 'बँक धनादेश, पार्टी ॲडव्हान्स आणि सवलत कूपन' },
    },
  },
};

export const cafeSettingsI18n: Record<CafeLanguage, CafeSettingsTranslations> = {
  English: {
    // Global & Header
    pageTitle: 'Cafe Billing & POS Settings',
    activeConfigBadge: 'Active System Config',
    pageSubtitle: 'Configure cafe profile, tax rates, payment tenders, receipt templates, floor tables, and POS preferences.',
    backendConnected: 'Backend Connected',
    backendDisconnected: 'Disconnected',
    refreshBtn: 'Refresh',
    resetBtn: 'Reset',
    saveBtn: 'Save All Settings',
    savingBtn: 'Saving...',
    unsavedBadge: 'Unsaved Changes',
    savedBadge: 'All Saved',
    discardBtn: 'Discard',
    saveProfileBtn: 'Save Profile',
    applyBtn: 'Apply',
    enabledText: 'Enabled',
    disabledText: 'Disabled',
    activeBadge: 'Active',
    enableBtn: 'Enable',
    deleteBtn: 'Delete',
    offlineBannerTitle: 'Backend Server Not Connected / Unreachable',
    offlineBannerDesc: 'Live Cafe settings and floor tables could not be loaded from backend (http://localhost:8080/api). Dummy data has been disabled.',
    offlineAlertTag: 'Offline Alert',
    retryBtn: 'Retry Connection',
    langSelectorTitle: 'Interface Language',
    langChangedToast: 'Interface language updated to',

    // Tabs
    tabBusiness: 'Cafe Profile',
    tabTax: 'Tax & Charges',
    tabPayments: 'Payment Methods',
    tabReceipt: 'Receipt & Invoice',
    tabReceiptPreview: 'Receipt Preview',
    tabPrinter: 'Printer Setup',
    tabTables: 'Floor & Tables',
    tabPos: 'Menu & POS Config',
    tabOrders: 'Order Preferences',
    tabAccount: 'Account & Security',
    tabLanguage: 'Language / भाषा',

    // Language Module Tab
    langModuleHeader: 'Language & Localization Settings',
    langModuleSubtitle: 'Switch entire Cafe interface, billing terms, form fields, and receipt layout language instantly.',
    currentActiveLang: 'Currently Active Language',
    activeLangBadge: 'Active System Language',
    clickToSwitchPrompt: 'Select interface language for all Cafe billing operations:',
    langEnglishTitle: 'English (US / UK)',
    langEnglishSubtitle: 'Default international billing interface with English labels, currency formatting, and standard receipts.',
    langHindiTitle: 'हिन्दी (Hindi)',
    langHindiSubtitle: 'संपूर्ण कैफ़े प्रबंधन, बिलिंग काउंटर, पावती और मेन्यू इंटरफ़ेस शुद्ध हिन्दी (देवनागरी लिपि) में।',
    langMarathiTitle: 'मराठी (Marathi)',
    langMarathiSubtitle: 'कॅफे व्यवस्थापन, पावती, टेबल मांडणी आणि बिलिंग व्यवहार सुलभ व स्पष्ट मराठी भाषेत.',
    termsGlossaryTitle: 'Cross-Language Terminology Glossary',
    termsGlossarySubtitle: 'Compare how hospitality terms and accounting fields are mapped across languages.',
    regionalFormatTitle: 'Regional Currency & Number Formatting',
    regionalFormatSubtitle: 'Standard localization rules applied across financial figures.',
    currencyPlacementLabel: 'Currency Symbol Placement',
    numberingFormatLabel: 'Number Formatting System',
    dateFormatLabel: 'Standard Date & Timestamp',
    saveLangNotice: 'Language preference will be saved locally and synced to backend configuration.',

    // Business Tab
    businessHeader: 'Business & Café Profile',
    businessSubtitle: 'Manage brand details, receipt headers, official contacts, and business identifiers printed on customer bills.',
    brandLogoTitle: 'Brand & Logo Identity',
    officialLogoLabel: 'Official Café Logo',
    logoDesc: 'Appears on customer printed receipts, POS header, and order invoices. Supported: PNG, JPG, WebP (auto-optimized).',
    uploadLogoBtn: 'Upload Logo',
    uploadImageBtn: 'Upload Image',
    changeLogoBtn: 'Change Logo',
    pasteUrlBtn: 'Link URL',
    removeLogoBtn: 'Remove',
    noLogoText: 'No Logo',
    logoRecommendedText: 'Recommended: 300x300 transparent PNG or SVG for crystal-clear thermal printing.',
    cafeNameLabel: 'Business / Cafe Name',
    cafeNamePlaceholder: 'e.g. AJALKAR Café & Bistro',
    cafeNameHelper: 'Primary business name printed at the top of receipts and shown in POS header.',
    taglineLabel: 'Tagline / Header Greeting',
    taglinePlaceholder: 'e.g. Specialty Coffee & Kitchen',
    taglineHelper: 'Subtitle printed beneath the cafe name on customer receipts.',
    ownerLabel: 'Username / Admin Name',
    ownerPlaceholder: 'e.g. Om Bharat More',
    ownerHelper: 'Authorized representative name for administrative records.',
    phoneLabel: 'Contact Phone Number',
    phonePlaceholder: '10-digit mobile number',
    phoneHelper: 'Primary helpline or customer support contact number.',
    emailLabel: 'Email Address',
    emailPlaceholder: 'cafe@ajalkar.com',
    emailHelper: 'Official billing and query correspondence email.',
    addressLabel: 'Business Address',
    addressPlaceholder: 'e.g. Shop 4, High Street, Near Central Park, Pune',
    addressHelper: 'Physical outlet location printed on customer bills.',
    pinLabel: 'PIN / Postal Code',
    pinPlaceholder: 'e.g. 411001',
    pinHelper: 'Postal code for regional tax delivery mapping.',
    websiteLabel: 'Website / Social Link',
    websitePlaceholder: 'e.g. www.ajalkar.com or instagram.com/cafe',
    websiteHelper: 'Website or social media handle printed on receipts.',
    gstinLabel: 'GSTIN / Tax ID Number',
    gstinPlaceholder: 'e.g. 27ABCDE1234F1Z5',
    gstinHelper: 'Printed on official GST compliant customer invoices.',
    currencyLabel: 'Base Currency',
    currencyHelper: 'Currency symbol displayed in live billing counters.',
    timezoneLabel: 'Timezone',
    saveBusinessCardTitle: 'Save Business Profile Changes',
    saveBusinessCardDesc: 'All updates will be synchronized with database, POS terminals, and physical receipts.',

    // Tax Tab
    taxHeader: 'Tax & Service Charges',
    taxSubtitle: 'These settings directly calculate and apply GST, service charges, and round-offs to POS, Billing, Receipts, and Reports.',
    gstEnableTitle: 'Goods & Services Tax (GST)',
    gstEnableDesc: 'Automatically compute GST on all order tickets and invoices',
    gstRateLabel: 'Standard GST Rate (%)',
    gstRateDesc: 'Split equally between CGST and SGST',
    gstRatePercentage: 'GST Rate Percentage (%):',
    splitGstTitle: 'Split GST into CGST & SGST (Indian Restaurant Standard)',
    splitGstDesc: 'Automatically divides total tax equally into Central GST (CGST) and State GST (SGST) on customer receipts and accounts.',
    cgstLabel: 'Central GST (CGST)',
    sgstLabel: 'State GST (SGST)',
    cgstRateLabel: 'CGST Rate (%):',
    sgstRateLabel: 'SGST Rate (%):',
    gstPresetsTitle: 'Popular Tax Presets (Click to apply):',
    gstPreset5: '5% Standard Cafe (2.5% CGST + 2.5% SGST)',
    gstPreset12: '12% AC Dining (6% CGST + 6% SGST)',
    gstPreset18: '18% Luxury / Hotel Cafe (9% CGST + 9% SGST)',
    serviceChargeEnableTitle: 'Cafe Service Charge',
    serviceChargeEnableDesc: 'Optional hospitality service charge applied on order subtotal',
    serviceChargeRateLabel: 'Service Charge Percentage (%)',
    serviceChargePercentage: 'Service Charge (%):',
    roundOffTitle: 'Bill Total Round-Off',
    roundOffDesc: 'Round final bill amounts to the nearest whole integer (e.g. ₹210.50 -> ₹211.00)',
    liveCalcTitle: 'Live Calculation Preview (Example Dish: ₹100.00)',
    subtotalLabel: 'Subtotal:',
    gstSplitLabel: 'Total GST:',
    cgstAmountLabel: 'CGST Amount:',
    sgstAmountLabel: 'SGST Amount:',
    serviceChargeLabel: 'Service Charge:',
    roundOffLabel: 'Round-Off:',
    finalBillTotalLabel: 'Final Bill Total:',

    // Payments Tab
    paymentsHeader: 'Tender & Payment Gateway Methods',
    paymentsSubtitle: 'Configure payment modes accepted at your POS counter, UPI QR codes, and custom payment types.',
    acceptedTendersHeader: 'Accepted Payment Methods (Settlement Tags)',
    acceptedTendersSubtitle: 'Configure the payment tags accepted by your cafe. Because this module operates in direct on-counter settlement mode (no external payment gateway integration), active tags will appear as one-click tender buttons in POS checkout.',
    activeInPosCheckout: 'Active in POS Checkout',
    clickTagToToggle: 'Click any tag below to toggle on/off',
    standardMethodsTitle: 'Standard Payment Methods',
    customTagsTitle: 'Custom Payment Tags',
    customTagsSubtitle: 'Add specific tags for your venue (e.g. Sodexo, Zomato Dineout, Staff Account, Swiggy Direct). These tags appear as instant settlement options.',
    addTagBtn: 'Add Tag',
    counterOperationNotice: 'Direct Counter Operation: This cafe system operates without third-party payment gateway redirection or API credentials. All bills are recorded with the selected method tag for accurate end-of-day sales reconciliation.',
    cashTitle: 'Cash In Hand',
    cashDesc: 'Accept physical cash currency with automated change calculator on POS.',
    upiTitle: 'UPI & Dynamic QR Code',
    upiDesc: 'Display UPI QR code for Google Pay, PhonePe, Paytm, and BHIM app scans.',
    upiIdLabel: 'Merchant UPI VPA ID',
    upiIdPlaceholder: 'e.g. cafe@okaxis',
    merchantIdLabel: 'Merchant Business Name',
    merchantIdPlaceholder: 'e.g. AJALKAR CAFE',
    cardsTitle: 'Credit & Debit Cards',
    cardsDesc: 'Swipe / Tap payments via external EDC swipe machine terminal.',
    walletsTitle: 'Digital Wallets & Others',
    walletsDesc: 'Support prepaid gift cards, corporate credits, and third-party food passes.',
    customMethodsTitle: 'Custom Payment Methods',
    addMethodBtn: '+ Add Payment Tender',
    customMethodPlaceholder: 'e.g. Sodexo / Meal Pass, Staff Account...',

    // Receipt Tab
    receiptHeader: 'Receipt & Thermal Print Layout',
    receiptSubtitle: 'Customize what information is printed on thermal roll receipts for customers and kitchen staff.',
    receiptHeaderTitle: 'Receipt & Invoice Formatting',
    receiptHeaderSubtitle: "Customize the appearance and details included on the customer's official tax invoice.",
    invoicePrefixLabel: 'Invoice Prefix',
    nextInvoiceLabel: 'Next Invoice Number',
    receiptHeaderLabel: 'Receipt Header Message',
    receiptFooterLabel: 'Receipt Footer Message',
    showGstinLabel: 'Show GSTIN on Bill',
    showAddressLabel: 'Show Outlet Address & Contact',
    showTaxBreakdownLabel: 'Show CGST & SGST Breakdown Table',
    showWifiLabel: 'Show Customer Wi-Fi Credentials',
    wifiSsidLabel: 'Customer Wi-Fi SSID / Network Name',
    wifiPassLabel: 'Wi-Fi Password / Security Key',
    showGstinCheck: 'Show GSTIN on Receipt',
    showAddressContactCheck: 'Show Cafe Address & Phone on Receipt',
    showTaxBreakdownCheck: 'Show GST / Tax Breakdown on Receipt',
    saveReceiptBtn: 'Save Receipt Settings',

    // Receipt Preview Tab
    previewHeader: 'Live Customer Receipt Preview',
    previewSubtitle: 'Simulates the exact physical printout layout generated on standard 80mm or 58mm thermal rolls.',
    paperSizeLabel: 'Roll Width Format',
    orderModeLabel: 'Simulation Order Mode',
    dineInMode: 'Dine-In Table Bill',
    takeawayMode: 'Takeaway Counter Bill',
    printPreviewBtn: 'Simulate Physical Thermal Print',
    rollWidthLabel: 'Roll Width:',
    orderContextLabel: 'Order Context:',
    standard80mm: '80mm Standard',
    compact58mm: '58mm Compact',
    dineInContext: 'Dine-In T-04',
    takeawayContext: 'Counter #12',
    printSampleTest: 'Print Sample Test',

    // Printer Tab
    printerHeader: 'Thermal POS & Kitchen KOT Printers',
    printerSubtitle: 'Connect USB, Network LAN/Ethernet, or Bluetooth ESC/POS hardware printers.',
    printerHeaderTitle: 'Printer Configuration',
    printerHeaderSubtitle: 'Configure receipt and kitchen printers for thermal slips and KOT slips.',
    receiptPrinterProfileLabel: 'Receipt Printer Profile',
    receiptPrinterLabel: 'Main Cashier Receipt Printer',
    autoPrintReceiptTitle: 'Auto-Print Customer Receipt Upon Payment',
    autoPrintReceiptDesc: 'Automatically fires print command as soon as a bill is marked PAID.',
    kotPrinterTitle: 'Enable Kitchen KOT Printing',
    kotPrinterDesc: 'Sends item tickets directly to kitchen/barista preparation station.',
    autoPrintKotTitle: 'Auto-Print KOT When Order Is Sent',
    autoPrintKotDesc: 'Triggers kitchen printer immediately when waiter taps "Send to Kitchen".',
    scannerTitle: 'Barcode / QR Scanner Support',
    receiptCopiesLabel: 'Default Receipt Copies Count',
    receiptCopiesOption1: '1 Copy (Customer)',
    receiptCopiesOption2: '2 Copies (Customer + Store Copy)',
    kotCopiesLabel: 'Default KOT Ticket Copies Count',
    printKotSentCheck: 'Auto-print KOT when order is sent to Kitchen',
    printReceiptPaymentCheck: 'Auto-open print dialog upon successful payment',
    testPrinterBtn: 'Run Printer Diagnostic Test',
    testPrinterOutputBtn: 'Test Printer Output',

    // Tables Tab
    tablesHeader: 'Dining Floor Plan & Table Hierarchy',
    tablesSubtitle: 'Configure table identifiers, seating capacities, and designated dining sections (AC Hall, Patio, Lounge).',
    tablesHeaderTitle: 'Floor & Table Configuration',
    tablesHeaderSubtitle: 'Manage tables, naming conventions, and seating capacity. Changes immediately reflect in Floor Table Layout.',
    tablePrefixLabel: 'Table Numbering Prefix',
    tablePrefixDesc: 'Prefix for new tables (e.g. "T" creates T1, T2).',
    defaultCapacityLabel: 'Default Table Seating Capacity',
    activeFloorTablesLabel: 'Total Active Floor Tables',
    configuredTablesCount: 'Currently {count} tables configured',
    syncTableCountBtn: 'Sync Table Count',
    tableNameLabel: 'Table Number',
    seatsLabel: 'Seats',
    sectionLabel: 'Section',
    guestsSuffix: 'Guests',
    totalTablesRegistered: 'Total Registered Tables',
    addTableBtn: '+ Add Table',
    tableNumCol: 'Table #',
    tableSeatsCol: 'Seats',
    tableZoneCol: 'Section',
    tableStatusCol: 'Status',
    actionsCol: 'Action',
    noTablesText: 'No tables registered on this dining floor.',
    confirmDeleteTable: 'Are you sure you want to delete table',
    sectionMainHall: 'Main Hall',
    sectionTerrace: 'Terrace',
    sectionPrivateDining: 'Private Dining',
    statusAvailable: 'AVAILABLE',
    statusOccupied: 'OCCUPIED',
    statusBilling: 'BILLING',

    // POS Tab
    posHeader: 'Menu & POS Configuration',
    posSubtitle: 'Controls how catalog items behave within Live POS terminals.',
    defaultOrderTypeLabel: 'Default POS Order Type',
    orderPrefixLabel: 'Order Numbering Prefix',
    hideOutOfStockTitle: 'Hide Sold Out Items in POS',
    hideOutOfStockDesc: 'When enabled, unavailable menu items are completely hidden from the POS screen instead of displayed as Sold Out.',
    hideSoldOutLabel: 'Hide Sold Out Items in POS',
    hideSoldOutDesc: 'When enabled, unavailable menu items are completely hidden from the POS screen instead of displayed as Sold Out.',
    menuCatalogTitle: 'Menu & Catalog Management',
    menuCatalogDesc: 'Menu & Pricing is the single source of truth for all recipes, prices, and dish availability.',
    openMenuBtn: 'Open Menu & Pricing',
    autoSaveTitle: 'Auto-Save Active Order Drafts',
    autoSaveDesc: 'Prevents data loss during sudden network disconnections or accidental browser refresh.',

    // Orders Tab
    ordersHeader: 'Order & POS Terminal Preferences',
    ordersSubtitle: 'Configure available order types and default checkout behavior.',
    orderPreferencesTitle: 'Order & POS Terminal Preferences',
    orderPreferencesDesc: 'Configure available order types and default checkout behavior.',
    dineInOption: 'Dine-In Table',
    takeawayOption: 'Takeaway Counter',
    deliveryOption: 'Delivery Order',
    activeOrderTypesHeader: 'Active Order Types in Live POS:',
    enableDineInCheck: 'Enable Dine-In Table Service',
    enableTakeawayCheck: 'Enable Takeaway / Counter Pickup',
    enableDeliveryCheck: 'Enable Delivery Orders with Customer Details',
    dineInTitle: 'Dine-In Table Service',
    dineInDesc: 'Enables table-mapping, floor status tracking, and running guest tabs.',
    takeawayTitle: 'Counter Takeaway / Parcel',
    takeawayDesc: 'Optimized fast-checkout counter billing without table assignment.',
    deliveryTitle: 'Home Delivery & Parcel Dispatch',
    deliveryDesc: 'Prompts for customer address, phone number, and delivery tracking notes.',

    // Account Tab
    accountHeader: 'Security & System Utilities',
    accountSubtitle: 'Manage cashier authorization, change password, or reset system demonstration data.',
    securityHeaderTitle: 'Security & System Utilities',
    securityHeaderSubtitle: 'Manage cashier authorization, change password, or reset system demonstration data.',
    terminalPasswordTitle: 'Cashier / Terminal Password',
    terminalPasswordDesc: 'Protect terminal settings and settlement overrides',
    passwordCardTitle: 'Cashier / Terminal Password',
    changePassBtn: 'Change Password',
    resetCardTitle: 'Reset Cafe System Data',
    resetCardDesc: 'Clears active running orders and restores clean factory cafe demonstration data.',
    resetDataTitle: 'Reset Cafe System Data',
    resetDataDesc: 'Clears active running orders and restores clean factory cafe demonstration data.',
    resetDataBtn: 'Reset All Data',
    factoryResetBtn: 'Reset All Settings to Factory Defaults',

    // Modals
    closeBtn: 'Close',
    cancelBtn: 'Cancel',
    confirmBtn: 'Confirm',
    resetModalTitle: 'Reset All Cafe Settings to Factory Defaults?',
    resetModalBody: 'This action will restore all branding, taxes, payment tender methods, and floor tables back to clean defaults. Are you sure you wish to proceed?',
    passModalTitle: 'Change Administrator Password',
    currentPassLabel: 'Current Password',
    newPassLabel: 'New Password',
    confirmPassLabel: 'Confirm New Password',
  },

  Hindi: {
    // Global & Header
    pageTitle: 'कैफ़े बिलिंग एवं पीओएस सेटिंग्स',
    activeConfigBadge: 'सक्रिय सिस्टम कॉन्फ़िगरेशन',
    pageSubtitle: 'कैफ़े प्रोफ़ाइल, टैक्स दरें, भुगतान माध्यम, रसीद प्रारूप, फ्लोर टेबल्स और पीओएस प्राथमिकताएं कॉन्फ़िगर करें।',
    backendConnected: 'सर्वर कनेक्टेड',
    backendDisconnected: 'डिस्कनेक्टेड',
    refreshBtn: 'ताज़ा करें',
    resetBtn: 'रीसेट करें',
    saveBtn: 'सभी सेटिंग्स सहेजें',
    savingBtn: 'सहेजा जा रहा है...',
    unsavedBadge: 'असंरक्षित परिवर्तन',
    savedBadge: 'सभी सुरक्षित',
    discardBtn: 'रद्द करें',
    saveProfileBtn: 'प्रोफ़ाइल सहेजें',
    applyBtn: 'लागू करें',
    enabledText: 'सक्षम (चालू)',
    disabledText: 'अक्षम (बंद)',
    activeBadge: 'सक्रिय',
    enableBtn: 'सक्षम करें',
    deleteBtn: 'हटाएं',
    offlineBannerTitle: 'बैकएंड सर्वर कनेक्ट नहीं है / पहुंच से बाहर है',
    offlineBannerDesc: 'लाइव कैफ़े सेटिंग्स और फ्लोर टेबल्स बैकएंड (http://localhost:8080/api) से लोड नहीं हो सके। डमी डेटा अक्षम कर दिया गया है।',
    offlineAlertTag: 'ऑफ़लाइन चेतावनी',
    retryBtn: 'पुनः प्रयास करें',
    langSelectorTitle: 'इंटरफ़ेस भाषा चुनें',
    langChangedToast: 'सिस्टम भाषा सफलतापूर्वक बदली गई:',

    // Tabs
    tabBusiness: 'कैफ़े प्रोफ़ाइल',
    tabTax: 'टैक्स एवं शुल्क',
    tabPayments: 'भुगतान माध्यम',
    tabReceipt: 'रसीद व इनवॉइस',
    tabReceiptPreview: 'रसीद पूर्वावलोकन',
    tabPrinter: 'प्रिंटर सेटअप',
    tabTables: 'फ्लोर एवं टेबल्स',
    tabPos: 'मेन्यू व पीओएस',
    tabOrders: 'ऑर्डर प्राथमिकताएं',
    tabAccount: 'खाता एवं सुरक्षा',
    tabLanguage: 'भाषा / Language',

    // Language Module Tab
    langModuleHeader: 'भाषा एवं स्थानीयकरण सेटिंग्स',
    langModuleSubtitle: 'कैफ़े का संपूर्ण इंटरफ़ेस, बिलिंग शब्द, फ़ॉर्म फ़ील्ड्स और रसीद लेआउट तुरंत बदलें।',
    currentActiveLang: 'वर्तमान में सक्रिय भाषा',
    activeLangBadge: 'सक्रिय भाषा',
    clickToSwitchPrompt: 'कैफ़े बिलिंग संचालन के लिए उपयुक्त भाषा चुनें:',
    langEnglishTitle: 'English (US / UK)',
    langEnglishSubtitle: 'अंतरराष्ट्रीय अंग्रेजी इंटरफ़ेस, वैश्विक मुद्रा प्रारूप और मानक थर्मल रसीदें।',
    langHindiTitle: 'हिन्दी (Hindi)',
    langHindiSubtitle: 'संपूर्ण कैफ़े प्रबंधन, बिलिंग काउंटर, पावती और मेन्यू इंटरफ़ेस शुद्ध हिन्दी (देवनागरी लिपि) में।',
    langMarathiTitle: 'मराठी (Marathi)',
    langMarathiSubtitle: 'कॅफे व्यवस्थापन, पावती, टेबल मांडणी आणि बिलिंग व्यवहार सुलभ व स्पष्ट मराठी भाषेत.',
    termsGlossaryTitle: 'बहुभाषी शब्दावली तुलना सूची',
    termsGlossarySubtitle: 'देखें कि आतिथ्य एवं लेखांकन के शब्द विभिन्न भाषाओं में किस प्रकार अनुवादित होते हैं।',
    regionalFormatTitle: 'क्षेत्रीय मुद्रा एवं संख्या प्रारूप',
    regionalFormatSubtitle: 'वित्तीय आंकड़ों पर लागू होने वाले मानक स्थानीय नियम।',
    currencyPlacementLabel: 'मुद्रा प्रतीक की स्थिति',
    numberingFormatLabel: 'संख्या प्रारूप प्रणाली',
    dateFormatLabel: 'मानक दिनांक व समय',
    saveLangNotice: 'भाषा प्राथमिकता स्थानीय रूप से सहेजी जाएगी और बैकएंड के साथ सिंक होगी।',

    // Business Tab
    businessHeader: 'व्यवसाय एवं कैफ़े प्रोफ़ाइल',
    businessSubtitle: 'ब्रांड विवरण, रसीद हेडर, आधिकारिक संपर्क और ग्राहक बिलों पर छपने वाली जानकारी प्रबंधित करें।',
    brandLogoTitle: 'ब्रांड एवं लोगो पहचान',
    officialLogoLabel: 'आधिकारिक कैफ़े लोगो',
    logoDesc: 'ग्राहक रसीदों, पीओएस हेडर और ऑर्डर बिलों पर छपता है। समर्थित: PNG, JPG, WebP (स्वतः अनुकूलित)।',
    uploadLogoBtn: 'लोगो अपलोड करें',
    uploadImageBtn: 'छवि अपलोड करें',
    changeLogoBtn: 'लोगो बदलें',
    pasteUrlBtn: 'URL लिंक करें',
    removeLogoBtn: 'हटाएं',
    noLogoText: 'कोई लोगो नहीं',
    logoRecommendedText: 'सुझाव: स्पष्ट थर्मल प्रिंटिंग के लिए 300x300 पारदर्शी PNG या SVG छवि का उपयोग करें।',
    cafeNameLabel: 'कैफ़े / रेस्तरां का नाम',
    cafeNamePlaceholder: 'उदा. अजलकार कैफ़े एवं बिस्ट्रो',
    cafeNameHelper: 'रसीदों के शीर्ष पर छपने वाला और पीओएस हेडर में दिखने वाला मुख्य नाम।',
    taglineLabel: 'टैगलाइन / हेडर अभिवादन',
    taglinePlaceholder: 'उदा. स्पेशलिटी कॉफ़ी एवं ताज़ा बेकरी',
    taglineHelper: 'ग्राहक रसीदों पर कैफ़े के नाम के नीचे छपने वाला उपशीर्षक।',
    ownerLabel: 'उपयोगकर्ता नाम / एडमिन नाम (Username / Admin Name)',
    ownerPlaceholder: 'उदा. प्रबंधक / व्यवस्थापक',
    ownerHelper: 'प्रशासनिक रिकॉर्ड के लिए अधिकृत प्रतिनिधि का नाम।',
    phoneLabel: 'संपर्क फ़ोन नंबर',
    phonePlaceholder: '10 अंकों का मोबाइल नंबर',
    phoneHelper: 'प्राथमिक हेल्पलाइन या ग्राहक सहायता नंबर।',
    emailLabel: 'आधिकारिक ईमेल',
    emailPlaceholder: 'cafe@ajalkar.com',
    emailHelper: 'आधिकारिक बिलिंग और पूछताछ पत्राचार ईमेल।',
    addressLabel: 'दुकान / आउटलेट का पता',
    addressPlaceholder: 'उदा. शॉप 4, मेन रोड, सिटी सेंटर के पास, पुणे',
    addressHelper: 'ग्राहक बिलों पर छपने वाला दुकान का भौतिक पता।',
    pinLabel: 'पिन / पोस्टल कोड',
    pinPlaceholder: 'उदा. 411001',
    pinHelper: 'क्षेत्रीय कर एवं डिलीवरी मैपिंग हेतु पोस्टल कोड।',
    websiteLabel: 'वेबसाइट / सोशल मीडिया लिंक',
    websitePlaceholder: 'उदा. www.ajalkar.com या instagram.com/cafe',
    websiteHelper: 'रसीद पर छपने वाली वेबसाइट या सोशल मीडिया आईडी।',
    gstinLabel: 'जीएसटी नंबर (GSTIN)',
    gstinPlaceholder: 'उदा. 27ABCDE1234F1Z5',
    gstinHelper: 'आधिकारिक जीएसटी अनुपालन ग्राहक इनवॉइस पर छपता है।',
    currencyLabel: 'मूल मुद्रा',
    currencyHelper: 'लाइव बिलिंग काउंटरों में प्रदर्शित होने वाला मुद्रा प्रतीक।',
    timezoneLabel: 'समय क्षेत्र (Timezone)',
    saveBusinessCardTitle: 'कैफ़े प्रोफ़ाइल परिवर्तन सहेजें',
    saveBusinessCardDesc: 'सभी परिवर्तन डेटाबेस, पीओएस टर्मिनल और प्रिंटेड रसीदों के साथ सिंक होंगे।',

    // Tax Tab
    taxHeader: 'टैक्स एवं सेवा शुल्क कॉन्फ़िगरेशन',
    taxSubtitle: 'ये सेटिंग्स सीधे पीओएस, बिलिंग, रसीद और रिपोर्ट में जीएसटी, सेवा शुल्क और राउंड-ऑफ लागू करती हैं।',
    gstEnableTitle: 'वस्तु एवं सेवा कर (GST)',
    gstEnableDesc: 'सभी ऑर्डर टिकटों और बिलों पर स्वतः जीएसटी की गणना करें',
    gstRateLabel: 'मानक जीएसटी दर (%)',
    gstRateDesc: 'केंद्रीय (CGST 50%) एवं राज्य (SGST 50%) में समान विभाजन',
    gstRatePercentage: 'जीएसटी दर प्रतिशत (%):',
    splitGstTitle: 'जीएसटी को CGST एवं SGST में विभाजित करें (भारतीय रेस्टोरेंट मानक)',
    splitGstDesc: 'कुल कर को केंद्रीय जीएसटी (CGST) और राज्य जीएसटी (SGST) में 50-50 विभाजित करके बिल और रसीद पर दर्शाता है।',
    cgstLabel: 'केंद्रीय जीएसटी (CGST)',
    sgstLabel: 'राज्य जीएसटी (SGST)',
    cgstRateLabel: 'CGST दर (%):',
    sgstRateLabel: 'SGST दर (%):',
    gstPresetsTitle: 'सामान्य रेस्टोरेंट टैक्स स्लैब (क्लिक करके चुनें):',
    gstPreset5: '5% सामान्य कैफ़े (2.5% CGST + 2.5% SGST)',
    gstPreset12: '12% एसी डाइनिंग (6% CGST + 6% SGST)',
    gstPreset18: '18% होटल संबद्ध कैफ़े (9% CGST + 9% SGST)',
    serviceChargeEnableTitle: 'कैफ़े सेवा शुल्क (Service Charge)',
    serviceChargeEnableDesc: 'ऑर्डर के उप-कुल पर लागू होने वाला वैकल्पिक आतिथ्य सेवा शुल्क',
    serviceChargeRateLabel: 'सेवा शुल्क प्रतिशत (%)',
    serviceChargePercentage: 'सेवा शुल्क (%):',
    roundOffTitle: 'बिल कुल राशि का राउंड-ऑफ',
    roundOffDesc: 'अंतिम बिल राशि को निकटतम पूर्णांक पर राउंड करें (उदा. ₹210.50 -> ₹211.00)',
    liveCalcTitle: 'लाइव गणना पूर्वावलोकन (उदाहरण व्यंजन: ₹100.00)',
    subtotalLabel: 'उप-कुल (Subtotal):',
    gstSplitLabel: 'कुल जीएसटी:',
    cgstAmountLabel: 'CGST (केंद्रीय कर):',
    sgstAmountLabel: 'SGST (राज्य कर):',
    serviceChargeLabel: 'सेवा शुल्क:',
    roundOffLabel: 'राउंड-ऑफ:',
    finalBillTotalLabel: 'अंतिम कुल बिल:',

    // Payments Tab
    paymentsHeader: 'स्वीकृत भुगतान माध्यम एवं सेटलमेंट टैग्स',
    paymentsSubtitle: 'पीओएस काउंटर पर स्वीकार किए जाने वाले भुगतान माध्यम, यूपीआई क्यूआर कोड और कस्टम टैग सेट करें।',
    acceptedTendersHeader: 'स्वीकृत भुगतान माध्यम (सेटलमेंट टैग्स)',
    acceptedTendersSubtitle: 'अपने कैफ़े में स्वीकार किए जाने वाले भुगतान टैग कॉन्फ़िगर करें। सक्रिय टैग पीओएस चेकआउट में वन-क्लिक बटन के रूप में दिखेंगे।',
    activeInPosCheckout: 'लाइव पीओएस चेकआउट में सक्रिय',
    clickTagToToggle: 'चालू या बंद करने के लिए नीचे किसी भी टैग पर क्लिक करें',
    standardMethodsTitle: 'मानक भुगतान पद्धतियां',
    customTagsTitle: 'कस्टम भुगतान टैग्स',
    customTagsSubtitle: 'अपने प्रतिष्ठान के लिए विशिष्ट टैग जोड़ें (उदा. सोडेक्सो, ज़ोमैटो, स्टाफ खाता)। ये टैग तुरंत सेटलमेंट विकल्प के रूप में दिखाई देंगे।',
    addTagBtn: 'टैग जोड़ें',
    counterOperationNotice: 'प्रत्यक्ष काउंटर संचालन: यह कैफ़े सिस्टम बिना किसी तीसरे पक्ष के गेटवे रीडायरेक्शन के सीधे काउंटर सेटलमेंट पर काम करता है।',
    cashTitle: 'नकद भुगतान (Cash In Hand)',
    cashDesc: 'भौतिक नकद स्वीकार करें एवं पीओएस पर छुट्टे की स्वचालित गणना प्राप्त करें।',
    upiTitle: 'यूपीआई एवं डायनामिक क्यूआर कोड',
    upiDesc: 'Google Pay, PhonePe, Paytm और BHIM ऐप स्कैन के लिए यूपीआई क्यूआर कोड दिखाएं।',
    upiIdLabel: 'मर्चेंट यूपीआई आईडी (VPA ID)',
    upiIdPlaceholder: 'उदा. cafe@okaxis',
    merchantIdLabel: 'मर्चेंट व्यावसायिक नाम',
    merchantIdPlaceholder: 'उदा. अजलकार कैफ़े',
    cardsTitle: 'क्रेडिट एवं डेबिट कार्ड',
    cardsDesc: 'बाहरी स्वाइप मशीन (EDC Terminal) द्वारा कार्ड स्वाइप / टैप भुगतान।',
    walletsTitle: 'डिजिटल वॉलेट एवं अन्य',
    walletsDesc: 'प्रीपेड मोबाइल वॉलेट, कॉर्पोरेट क्रेडिट और फूड कूपन स्वीकार करें।',
    customMethodsTitle: 'कस्टम भुगतान विकल्प',
    addMethodBtn: '+ नया भुगतान माध्यम जोड़ें',
    customMethodPlaceholder: 'उदा. सोडेक्सो, स्टाफ खाता, ज़ोमैटो...',

    // Receipt Tab
    receiptHeader: 'रसीद प्रारूप एवं प्रिंट लेआउट',
    receiptSubtitle: 'ग्राहकों और रसोई कर्मचारियों के लिए थर्मल रोल रसीदों पर छपने वाले विवरण अनुकूलित करें।',
    receiptHeaderTitle: 'रसीद एवं इनवॉइस प्रारूप',
    receiptHeaderSubtitle: 'ग्राहक के आधिकारिक टैक्स इनवॉइस पर दिखने वाले विवरण और लेआउट को अनुकूलित करें।',
    invoicePrefixLabel: 'इनवॉइस प्रीफ़िक्स कोड',
    nextInvoiceLabel: 'अगला इनवॉइस अनुक्रमांक',
    receiptHeaderLabel: 'रसीद हेडर संदेश / टैगलाइन',
    receiptFooterLabel: 'रसीद फुटर संदेश / धन्यवाद नोट',
    showGstinLabel: 'बिल पर जीएसटी नंबर (GSTIN) दिखाएं',
    showAddressLabel: 'बिल पर कैफ़े का पता एवं फ़ोन नंबर दिखाएं',
    showTaxBreakdownLabel: 'रसीद पर सीजीएसटी एवं एसजीएसटी टैक्स तालिका दिखाएं',
    showWifiLabel: 'ग्राहकों को वाई-फ़ाई क्रेडेंशियल दिखाएं',
    wifiSsidLabel: 'ग्राहक वाई-फ़ाई नेटवर्क नाम (SSID)',
    wifiPassLabel: 'वाई-फ़ाई सुरक्षा पासवर्ड / की',
    showGstinCheck: 'रसीद पर जीएसटी नंबर (GSTIN) दिखाएं',
    showAddressContactCheck: 'रसीद पर कैफ़े का पता एवं फ़ोन नंबर दिखाएं',
    showTaxBreakdownCheck: 'रसीद पर सीजीएसटी व एसजीएसटी विवरण दिखाएं',
    saveReceiptBtn: 'रसीद सेटिंग्स सहेजें',

    // Receipt Preview Tab
    previewHeader: 'लाइव ग्राहक रसीद पूर्वावलोकन',
    previewSubtitle: 'मानक 80 मिमी या 58 मिमी थर्मल रोल पर प्रिंट होने वाले लेआउट का सटीक सिमुलेशन।',
    paperSizeLabel: 'कागज़ रोल चौड़ाई',
    orderModeLabel: 'ऑर्डर प्रकार सिमुलेशन',
    dineInMode: 'डाइन-इन टेबल बिल',
    takeawayMode: 'टेकअवे काउंटर बिल',
    printPreviewBtn: 'थर्मल प्रिंट सिमुलेट करें',
    rollWidthLabel: 'रोल चौड़ाई:',
    orderContextLabel: 'ऑर्डर संदर्भ:',
    standard80mm: '80 मिमी मानक',
    compact58mm: '58 मिमी कॉम्पैक्ट',
    dineInContext: 'डाइन-इन टेबल T-04',
    takeawayContext: 'पार्सल काउंटर #12',
    printSampleTest: 'नमूना प्रिंट टेस्ट',

    // Printer Tab
    printerHeader: 'थर्मल पीओएस एवं किचन प्रिंटर',
    printerSubtitle: 'USB, नेटवर्क लैन/ईथरनेट या ब्लूटूथ हार्डवेयर प्रिंटर कनेक्ट करें।',
    printerHeaderTitle: 'प्रिंटर हार्डवेयर कॉन्फ़िगरेशन',
    printerHeaderSubtitle: 'थर्मल पर्चियों और रसोई टिकटों (KOT) के लिए रसीद और किचन प्रिंटर सेट करें।',
    receiptPrinterProfileLabel: 'रसीद प्रिंटर प्रोफ़ाइल',
    receiptPrinterLabel: 'मुख्य कैशियर रसीद प्रिंटर',
    autoPrintReceiptTitle: 'भुगतान पूर्ण होने पर स्वतः रसीद प्रिंट करें',
    autoPrintReceiptDesc: 'जैसे ही बिल को "PAID" चिह्नित किया जाता है, प्रिंट कमांड स्वतः सक्रिय हो जाती है।',
    kotPrinterTitle: 'किचन टिकट (KOT) प्रिंटिंग सक्षम करें',
    kotPrinterDesc: 'सीधे रसोई/बरिस्ता तैयारी स्टेशन पर आइटम टिकट भेजता है।',
    autoPrintKotTitle: 'ऑर्डर भेजते ही KOT स्वतः प्रिंट करें',
    autoPrintKotDesc: 'जैसे ही वेटर "रसोई में भेजें" दबाता है, किचन प्रिंटर तुरंत सक्रिय होता है।',
    scannerTitle: 'बारकोड / क्यूआर स्कैनर समर्थन',
    receiptCopiesLabel: 'डिफ़ॉल्ट रसीद प्रतियों की संख्या',
    receiptCopiesOption1: '1 प्रति (ग्राहक)',
    receiptCopiesOption2: '2 प्रतियां (ग्राहक + स्टोर प्रति)',
    kotCopiesLabel: 'डिफ़ॉल्ट KOT प्रतियों की संख्या',
    printKotSentCheck: 'ऑर्डर रसोई में भेजते ही KOT स्वतः प्रिंट करें',
    printReceiptPaymentCheck: 'सफल भुगतान पर रसीद प्रिंट डायलॉग स्वतः खोलें',
    testPrinterBtn: 'प्रिंटर परीक्षण (डायग्नोस्टिक) चलाएं',
    testPrinterOutputBtn: 'प्रिंटर आउटपुट टेस्ट करें',

    // Tables Tab
    tablesHeader: 'फ्लोर प्लान एवं टेबल व्यवस्था',
    tablesSubtitle: 'टेबलों, नामकरण और बैठने की क्षमता का प्रबंधन करें। परिवर्तन तुरंत टेबल लेआउट में दिखाई देंगे।',
    tablesHeaderTitle: 'फ्लोर एवं टेबल कॉन्फ़िगरेशन',
    tablesHeaderSubtitle: 'टेबलों, नामकरण और बैठने की क्षमता का प्रबंधन करें। परिवर्तन तुरंत टेबल लेआउट में दिखाई देंगे।',
    tablePrefixLabel: 'टेबल नंबरिंग प्रीफ़िक्स',
    tablePrefixDesc: 'नई टेबल के लिए प्रीफ़िक्स (उदा. "T" से T1, T2 बनता है)।',
    defaultCapacityLabel: 'डिफ़ॉल्ट बैठने की क्षमता',
    activeFloorTablesLabel: 'कुल सक्रिय फ्लोर टेबल्स',
    configuredTablesCount: 'वर्तमान में {count} टेबलें पंजीकृत हैं',
    syncTableCountBtn: 'टेबल संख्या सिंक करें',
    tableNameLabel: 'टेबल नंबर',
    seatsLabel: 'सीट्स',
    sectionLabel: 'सेक्शन',
    guestsSuffix: 'अतिथि',
    totalTablesRegistered: 'कुल पंजीकृत टेबलें',
    addTableBtn: '+ नई टेबल जोड़ें',
    tableNumCol: 'टेबल #',
    tableSeatsCol: 'सीट्स',
    tableZoneCol: 'सेक्शन',
    tableStatusCol: 'स्थिति',
    actionsCol: 'कार्रवाई',
    noTablesText: 'इस फ्लोर पर कोई टेबल पंजीकृत नहीं है।',
    confirmDeleteTable: 'क्या आप वाकई इस टेबल को हटाना चाहते हैं?',
    sectionMainHall: 'मुख्य हॉल',
    sectionTerrace: 'छत / बालकनी',
    sectionPrivateDining: 'प्राइवेट डाइनिंग',
    statusAvailable: 'उपलब्ध',
    statusOccupied: 'व्यस्त',
    statusBilling: 'बिलिंग जारी',

    // POS Tab
    posHeader: 'मेन्यू एवं लाइव पीओएस प्राथमिकताएं',
    posSubtitle: 'काउंटर बिलिंग व्यवहार, त्वरित फ़िल्टर और ऑर्डर नंबर क्रम को नियंत्रित करें।',
    defaultOrderTypeLabel: 'डिफ़ॉल्ट ऑर्डर प्रकार',
    orderPrefixLabel: 'ऑर्डर संदर्भ प्रीफ़िक्स',
    hideOutOfStockTitle: 'पीओएस में स्टॉक समाप्त आइटम छुपाएं',
    hideOutOfStockDesc: 'सक्षम होने पर अनुपलब्ध मेन्यू आइटम पीओएस स्क्रीन से पूरी तरह छुप जाएंगे।',
    hideSoldOutLabel: 'पीओएस में स्टॉक समाप्त आइटम छुपाएं',
    hideSoldOutDesc: 'सक्षम होने पर अनुपलब्ध मेन्यू आइटम पीओएस स्क्रीन से पूरी तरह छुप जाएंगे।',
    menuCatalogTitle: 'मेन्यू एवं व्यंजन सूची प्रबंधन',
    menuCatalogDesc: 'मेन्यू एवं मूल्य सभी व्यंजनों, दरों और उपलब्धता के लिए एकल प्रामाणिक स्रोत है।',
    openMenuBtn: 'मेन्यू एवं मूल्य खोलें',
    autoSaveTitle: 'सक्रिय ऑर्डर ड्राफ़्ट स्वतः सहेजें',
    autoSaveDesc: 'अचानक इंटरनेट कटने या पेज रीफ्रेश होने पर डेटा नष्ट होने से बचाता है।',

    // Orders Tab
    ordersHeader: 'ऑर्डर सेवा माध्यम एवं नीतियां',
    ordersSubtitle: 'उपलब्ध ग्राहक सेवा चैनल चालू/बंद करें: डाइन-इन, काउंटर टेकअवे और होम डिलीवरी।',
    orderPreferencesTitle: 'ऑर्डर एवं पीओएस टर्मिनल प्राथमिकताएं',
    orderPreferencesDesc: 'उपलब्ध ऑर्डर प्रकार और डिफ़ॉल्ट चेकआउट व्यवहार सेट करें।',
    dineInOption: 'डाइन-इन टेबल',
    takeawayOption: 'काउंटर टेकअवे / पार्सल',
    deliveryOption: 'होम डिलीवरी',
    activeOrderTypesHeader: 'लाइव पीओएस में सक्रिय ऑर्डर माध्यम:',
    enableDineInCheck: 'डाइन-इन टेबल सेवा सक्षम करें',
    enableTakeawayCheck: 'काउंटर टेकअवे / पार्सल सेवा सक्षम करें',
    enableDeliveryCheck: 'ग्राहक विवरण सहित होम डिलीवरी सेवा सक्षम करें',
    dineInTitle: 'डाइन-इन टेबल सेवा',
    dineInDesc: 'टेबल मैपिंग, फ्लोर स्टेटस और रनिंग बिल को सक्षम करता है।',
    takeawayTitle: 'काउंटर टेकअवे / पार्सल',
    takeawayDesc: 'बिना टेबल के तेज़ काउंटर बिलिंग।',
    deliveryTitle: 'होम डिलीवरी सेवा',
    deliveryDesc: 'ग्राहक का पता, फ़ोन नंबर और डिलीवरी नोट्स दर्ज करने की सुविधा।',

    // Account Tab
    accountHeader: 'प्रबंधक क्रेडेंशियल एवं सिस्टम सुरक्षा',
    accountSubtitle: 'व्यवस्थापक पासवर्ड, सत्र सुरक्षा और सिस्टम डेटा रखरखाव।',
    securityHeaderTitle: 'सुरक्षा एवं सिस्टम उपयोगिताएं',
    securityHeaderSubtitle: 'कैशियर क्रेडेंशियल प्रबंधित करें, पासवर्ड बदलें या सिस्टम रीसेट करें।',
    terminalPasswordTitle: 'कैशियर / टर्मिनल पासवर्ड',
    terminalPasswordDesc: 'टर्मिनल सेटिंग्स और बिलिंग संशोधनों को सुरक्षित रखें',
    passwordCardTitle: 'व्यवस्थापक पिन / पासवर्ड',
    changePassBtn: 'व्यवस्थापक पासवर्ड बदलें',
    resetCardTitle: 'कैफ़े सिस्टम डेटा रीसेट करें',
    resetCardDesc: 'सक्रिय रनिंग ऑर्डर साफ़ करता है और फ़ैक्टरी डिफ़ॉल्ट डेटा पुनर्स्थापित करता है।',
    resetDataTitle: 'कैफ़े सिस्टम डेटा रीसेट करें',
    resetDataDesc: 'सक्रिय रनिंग ऑर्डर साफ़ करता है और फ़ैक्टरी डिफ़ॉल्ट डेटा पुनर्स्थापित करता है।',
    resetDataBtn: 'सभी डेटा रीसेट करें',
    factoryResetBtn: 'सभी सेटिंग्स फ़ैक्टरी डिफ़ॉल्ट पर रीसेट करें',

    // Modals
    closeBtn: 'बंद करें',
    cancelBtn: 'रद्द करें',
    confirmBtn: 'नक्की करें',
    resetModalTitle: 'क्या आप वाकई सभी कैफ़े सेटिंग्स फ़ैक्टरी डिफ़ॉल्ट पर रीसेट करना चाहते हैं?',
    resetModalBody: 'यह कार्रवाई ब्रांडिंग, कर दरें, भुगतान माध्यम और टेबल लेआउट को पूरी तरह मूल डिफ़ॉल्ट पर ला देगी। क्या आप आगे बढ़ना चाहते हैं?',
    passModalTitle: 'व्यवस्थापक पासवर्ड बदलें',
    currentPassLabel: 'वर्तमान पासवर्ड',
    newPassLabel: 'नया पासवर्ड',
    confirmPassLabel: 'नया पासवर्ड पुनः दर्ज करें',
  },

  Marathi: {
    // Global & Header
    pageTitle: 'कॅफे बिलिंग व पीओएस सेटिंग्ज',
    activeConfigBadge: 'सक्रिय सिस्टीम रचना',
    pageSubtitle: 'कॅफे प्रोफाइल, कर दर, पेमेंट पर्याय, पावती रचना, मजला रचना आणि पीओएस प्राधान्ये ठरवा.',
    backendConnected: 'सर्व्हर कनेक्टेड',
    backendDisconnected: 'डिस्कनेक्टेड',
    refreshBtn: 'ताजे करा',
    resetBtn: 'रीसेट करा',
    saveBtn: 'सर्व सेटिंग्ज जतन करा',
    savingBtn: 'जतन करत आहे...',
    unsavedBadge: 'न जतन केलेले बदल',
    savedBadge: 'सर्व बदल सुरक्षित',
    discardBtn: 'रद्द करा',
    saveProfileBtn: 'प्रोफाइल जतन करा',
    applyBtn: 'लागू करा',
    enabledText: 'सक्षम (सुरू)',
    disabledText: 'अक्षम (बंद)',
    activeBadge: 'सक्रिय',
    enableBtn: 'सक्षम करा',
    deleteBtn: 'हटवा',
    offlineBannerTitle: 'बॅकएंड सर्व्हर कनेक्ट नाही / आवाक्याबाहेर आहे',
    offlineBannerDesc: 'थेट कॅफे सेटिंग्ज आणि टेबल रचना सर्व्हर (http://localhost:8080/api) कडून लोड होऊ शकल्या नाहीत. डमी डेटा बंद केला आहे.',
    offlineAlertTag: 'ऑफलाईन सूचना',
    retryBtn: 'पुन्हा प्रयत्न करा',
    langSelectorTitle: 'इंटरफेस भाषा निवडा',
    langChangedToast: 'सिस्टीम भाषा यशस्वीरित्या बदलली:',

    // Tabs
    tabBusiness: 'कॅफे प्रोफाइल',
    tabTax: 'कर व आकार',
    tabPayments: 'पेमेंट पद्धती',
    tabReceipt: 'पावती व देयक',
    tabReceiptPreview: 'पावती पूर्वावलोकन',
    tabPrinter: 'प्रिंटर जोडणी',
    tabTables: 'मजला व टेबल्स',
    tabPos: 'मेन्यू व पीओएस',
    tabOrders: 'ऑर्डर प्राधान्ये',
    tabAccount: 'खाते व सुरक्षा',
    tabLanguage: 'भाषा / Language',

    // Language Module Tab
    langModuleHeader: 'भाषा व प्रादेशिक मांडणी सेटिंग्ज',
    langModuleSubtitle: 'कॅफेचा संपूर्ण डिस्प्ले, बिलिंग संज्ञा, फॉर्म लेबल्स आणि पावती लेआउट त्वरित बदला.',
    currentActiveLang: 'सध्याची सक्रिय भाषा',
    activeLangBadge: 'सक्रिय भाषा',
    clickToSwitchPrompt: 'कॅफे बिलिंग व्यवहारांसाठी योग्य भाषा निवडा:',
    langEnglishTitle: 'English (US / UK)',
    langEnglishSubtitle: 'आंतरराष्ट्रीय इंग्रजी इंटरफेस, मानक कर मांडणी आणि ग्लोबल पावती फॉरमॅट.',
    langHindiTitle: 'हिन्दी (Hindi)',
    langHindiSubtitle: 'संपूर्ण कैफ़े प्रबंधन, बिलिंग काउंटर, पावती और मेन्यू इंटरफ़ेस शुद्ध हिन्दी (देवनागरी लिपि) में।',
    langMarathiTitle: 'मराठी (Marathi)',
    langMarathiSubtitle: 'कॅफे व्यवस्थापन, पावती, टेबल मांडणी आणि बिलिंग व्यवहार सुलभ व स्पष्ट मराठी भाषेत.',
    termsGlossaryTitle: 'तुलनात्मक बहुभाषिक शब्दावली',
    termsGlossarySubtitle: 'हॉस्पिटॅलिटी आणि बिलिंग संज्ञा वेगवेगळ्या भाषांमध्ये कशा वापरल्या जातात ते पहा.',
    regionalFormatTitle: 'प्रादेशिक चलन व संख्या फॉरमॅट',
    regionalFormatSubtitle: 'आर्थिक आकडेमोडीसाठी लागू असलेले अधिकृत नियम.',
    currencyPlacementLabel: 'चलन चिन्हाचे स्थान',
    numberingFormatLabel: 'संख्या मांडणी पद्धत',
    dateFormatLabel: 'तारीख व वेळ स्वरूप',
    saveLangNotice: 'निवडलेली भाषा सुरक्षित साठवली जाईल आणि सर्व्हरसोबत सिंक राहील.',

    // Business Tab
    businessHeader: 'व्यवसाय व कॅफे प्रोफाइल',
    businessSubtitle: 'कॅफे ब्रँडिंग, अधिकृत संपर्क, पावती हेडर आणि ग्राहक बिलांवर छापली जाणारी माहिती व्यवस्थापित करा.',
    brandLogoTitle: 'ब्रँड व लोगो ओळख',
    officialLogoLabel: 'अधिकृत कॅफे लोगो',
    logoDesc: 'ग्राहकांच्या पावत्या, पीओएस हेडर आणि बिलांवर दिसतो. PNG, JPG, WebP समर्थित.',
    uploadLogoBtn: 'लोगो अपलोड करा',
    uploadImageBtn: 'फोटो अपलोड करा',
    changeLogoBtn: 'लोगो बदला',
    pasteUrlBtn: 'URL लिंक जोडा',
    removeLogoBtn: 'हटवा',
    noLogoText: 'लोगो नाही',
    logoRecommendedText: 'थर्मल प्रिंटिंगसाठी 300x300 पारदर्शक PNG किंवा SVG वापरा.',
    cafeNameLabel: 'व्यवसाय / कॅफेचे नाव',
    cafeNamePlaceholder: 'उदा. अजलकार कॅफे आणि बिस्ट्रो',
    cafeNameHelper: 'पावतीच्या वर छापले जाणारे आणि पीओएस हेडरमध्ये दिसणारे मुख्य नाव.',
    taglineLabel: 'टॅगलाइन / हेडर स्वागत संदेश',
    taglinePlaceholder: 'उदा. उत्कृष्ट कॉफी आणि चविष्ट बेकरी',
    taglineHelper: 'पावत्यांवर कॅफे नावाखाली छापली जाणारी उपओळ.',
    ownerLabel: 'युझरनेम / ॲडमिन नाव (Username / Admin Name)',
    ownerPlaceholder: 'उदा. ओम भारत मोरे',
    ownerHelper: 'प्रशासकीय नोंदींसाठी अधिकृत व्यवस्थापकाचे नाव.',
    phoneLabel: 'संपर्क फोन नंबर',
    phonePlaceholder: '10 अंकी मोबाईल नंबर',
    phoneHelper: 'ग्राहक संपर्क किंवा मदतीसाठी प्राथमिक फोन नंबर.',
    emailLabel: 'ईमेल पत्ता',
    emailPlaceholder: 'cafe@ajalkar.com',
    emailHelper: 'अधिकृत बिलिंग आणि चौकशी ईमेल.',
    addressLabel: 'व्यवसाय / कॅफेचा पत्ता',
    addressPlaceholder: 'उदा. दुकान क्र. ४, मेन रोड, पुणे',
    addressHelper: 'बिलांवर छापला जाणारा दुकानाचा प्रत्यक्ष पत्ता.',
    pinLabel: 'पिन / पोस्टल कोड',
    pinPlaceholder: 'उदा. ४११००१',
    pinHelper: 'क्षेत्रीय डिलिव्हरीसाठी टपाल पिन कोड.',
    websiteLabel: 'वेबसाइट / सोशल मीडिया लिंक',
    websitePlaceholder: 'उदा. www.ajalkar.com किंवा instagram.com/cafe',
    websiteHelper: 'पावतीवर छापली जाणारी वेबसाइट किंवा सोशल मीडिया लिंक.',
    gstinLabel: 'जीएसटी क्रमांक (GSTIN)',
    gstinPlaceholder: 'उदा. 27ABCDE1234F1Z5',
    gstinHelper: 'अधिकृत जीएसटी पावत्यांवर छापला जाणारा नंबर.',
    currencyLabel: 'मुख्य चलन',
    currencyHelper: 'काउंटरवर वापरले जाणारे चलन चिन्ह.',
    timezoneLabel: 'वेळ क्षेत्र (Timezone)',
    saveBusinessCardTitle: 'कॅफे प्रोफाइल बदल जतन करा',
    saveBusinessCardDesc: 'सर्व बदल डेटाबेस, पीओएस टर्मिनल आणि पावत्यांसोबत सिंक होतील.',

    // Tax Tab
    taxHeader: 'कर व सेवा शुल्क रचना',
    taxSubtitle: 'या सेटिंग्ज पीओएस, बिलिंग, पावत्या आणि अहवालांमध्ये जीएसटी, सेवा शुल्क व राउंड-ऑफ मोजतात.',
    gstEnableTitle: 'वस्तू व सेवा कर (GST)',
    gstEnableDesc: 'सर्व ऑर्डर्स आणि बिलांवर जीएसटी स्वयंचलित मोजा',
    gstRateLabel: 'प्रमाणित जीएसटी दर (%)',
    gstRateDesc: 'केंद्रीय (CGST 50%) आणि राज्य (SGST 50%) मध्ये समान विभागणी',
    gstRatePercentage: 'जीएसटी दर टक्केवारी (%):',
    splitGstTitle: 'जीएसटी ची CGST आणि SGST मध्ये विभागणी करा (भारतीय रेस्टॉरंट पद्धत)',
    splitGstDesc: 'एकूण कर केंद्रीय जीएसटी (CGST) आणि राज्य जीएसटी (SGST) मध्ये ५०-५० विभागून बिलावर स्वतंत्र दाखवतो.',
    cgstLabel: 'केंद्रीय जीएसटी (CGST)',
    sgstLabel: 'राज्य जीएसटी (SGST)',
    cgstRateLabel: 'CGST दर (%):',
    sgstRateLabel: 'SGST दर (%):',
    gstPresetsTitle: 'प्रमाणित जीएसटी कर स्लॅब (क्लिक करून निवडा):',
    gstPreset5: '५% प्रमाणित कॅफे (२.५% CGST + २.५% SGST)',
    gstPreset12: '१२% एसी डायनिंग (६% CGST + ६% SGST)',
    gstPreset18: '१८% हॉटेल संलग्न कॅफे (९% CGST + ९% SGST)',
    serviceChargeEnableTitle: 'कॅफे सेवा शुल्क (Service Charge)',
    serviceChargeEnableDesc: 'एकूण बिलावर आकारले जाणारे ऐच्छिक सेवा शुल्क',
    serviceChargeRateLabel: 'सेवा शुल्क टक्केवारी (%)',
    serviceChargePercentage: 'सेवा शुल्क (%):',
    roundOffTitle: 'बिल रकमेचे राउंड-ऑफ',
    roundOffDesc: 'अंतिम बिलाची रक्कम जवळच्या पूर्णांकामध्ये बदला (उदा. ₹२१०.५० -> ₹२११.००)',
    liveCalcTitle: 'थेट गणना पूर्वावलोकन (उदाहरण पदार्थ: ₹१००.००)',
    subtotalLabel: 'उप-एकूण (Subtotal):',
    gstSplitLabel: 'एकूण जीएसटी:',
    cgstAmountLabel: 'CGST (केंद्रीय कर):',
    sgstAmountLabel: 'SGST (राज्य कर):',
    serviceChargeLabel: 'सेवा शुल्क:',
    roundOffLabel: 'राउंड-ऑफ:',
    finalBillTotalLabel: 'अंतिम एकूण बिल:',

    // Payments Tab
    paymentsHeader: 'पेमेंट पद्धती व सेटलमेंट टॅग्स',
    paymentsSubtitle: 'पीओएस काउंटरवर स्वीकारल्या जाणाऱ्या पेमेंट पद्धती आणि यूपीआय क्यूआर ठरवा.',
    acceptedTendersHeader: 'स्वीकृत पेमेंट पद्धती (सेटलमेंट टॅग)',
    acceptedTendersSubtitle: 'तुमच्या कॅफेमध्ये चालणाऱ्या पेमेंट पद्धती ठरवा. सक्रिय टॅग पीओएस बिलिंगवेळी थेट बटनांच्या रूपात दिसतील.',
    activeInPosCheckout: 'लाईव्ह पीओएसमध्ये सक्रिय',
    clickTagToToggle: 'चालू किंवा बंद करण्यासाठी खालील टॅगवर क्लिक करा',
    standardMethodsTitle: 'प्रमाणित पेमेंट पद्धती',
    customTagsTitle: 'इतर सानुकूल पेमेंट टॅग',
    customTagsSubtitle: 'तुमच्या आस्थापनेसाठी विशेष टॅग जोडा (उदा. सोडेक्सो, झोमॅटो, कर्मचारी खाते). हे टॅग त्वरित बिल भरण्यासाठी दिसतील.',
    addTagBtn: 'टॅग जोडा',
    counterOperationNotice: 'थेट काउंटर व्यवहार: ही कॅफे प्रणाली कोणत्याही त्रयस्थ पेमेंट गेटवे रीडायरेक्शनशिवाय थेट काउंटर सेटलमेंटवर काम करते.',
    cashTitle: 'रोख रक्कम (Cash In Hand)',
    cashDesc: 'काउंटरवर रोख पैसे स्वीकारून सुट्या पैशांची स्वयंचलित गणना.',
    upiTitle: 'यूपीआय व डायनॅमिक क्यूआर कोड',
    upiDesc: 'फोनपे, गुगल पे, पेटीएम द्वारे त्वरित स्कॅन करून बिल भरणा.',
    upiIdLabel: 'व्यावसायिक यूपीआय आयडी (VPA ID)',
    upiIdPlaceholder: 'उदा. cafe@okaxis',
    merchantIdLabel: 'व्यावसायिक नाव',
    merchantIdPlaceholder: 'उदा. अजलकार कॅफे',
    cardsTitle: 'डेबिट व क्रेडिट कार्ड',
    cardsDesc: 'स्वाइप मशीनद्वारे संपर्करहित कार्ड पेमेंट.',
    walletsTitle: 'डिजिटल वॉलेट व इतर',
    walletsDesc: 'मोबाईल वॉलेट आणि कॉर्पोरेट मील पास स्वीकारण्याची सुविधा.',
    customMethodsTitle: 'इतर पेमेंट पर्याय',
    addMethodBtn: '+ नवीन पेमेंट पर्याय जोडा',
    customMethodPlaceholder: 'उदा. सोडेक्सो, स्टाफ खाते, झोमॅटो...',

    // Receipt Tab
    receiptHeader: 'पावती रचना व थर्मल प्रिंट लेआउट',
    receiptSubtitle: 'ग्राहक आणि स्वयंपाकघरासाठी पावतीवर कोणती माहिती छापावी ते ठरवा.',
    receiptHeaderTitle: 'पावती व देयक रचना',
    receiptHeaderSubtitle: 'ग्राहकांच्या अधिकृत कर पावतीवरील मजकूर आणि रचना ठरवा.',
    invoicePrefixLabel: 'पावती प्रिफिक्स कोड',
    nextInvoiceLabel: 'पुढील पावती अनुक्रमांक',
    receiptHeaderLabel: 'पावती हेडर संदेश / स्वागत ओळ',
    receiptFooterLabel: 'पावती फुटर संदेश / आभार संदेश',
    showGstinLabel: 'पावतीवर जीएसटी क्रमांक (GSTIN) दाखवा',
    showAddressLabel: 'पावतीवर कॅफेचा पत्ता व फोन नंबर दाखवा',
    showTaxBreakdownLabel: 'पावतीवर सीजीएसटी व एसजीएसटी कर तक्ता दाखवा',
    showWifiLabel: 'ग्राहकांना वाय-फाय पासवर्ड दाखवा',
    wifiSsidLabel: 'वाय-फाय नेटवर्क नाव (SSID)',
    wifiPassLabel: 'वाय-फाय पासवर्ड / सिक्युरिटी की',
    showGstinCheck: 'पावतीवर जीएसटी क्रमांक (GSTIN) दाखवा',
    showAddressContactCheck: 'पावतीवर कॅफेचा पत्ता व फोन नंबर दाखवा',
    showTaxBreakdownCheck: 'पावतीवर सीजीएसटी व एसजीएसटी तपशील दाखवा',
    saveReceiptBtn: 'पावती सेटिंग्ज जतन करा',

    // Receipt Preview Tab
    previewHeader: 'थेट ग्राहक पावती पूर्वावलोकन',
    previewSubtitle: '८० मिमी किंवा ५८ मिमी कागदावर प्रत्यक्ष छपाई कशी दिसेल त्याचे पूर्वावलोकन.',
    paperSizeLabel: 'कागद रोल रुंदी',
    orderModeLabel: 'ऑर्डर संदर्भ प्रकार',
    dineInMode: 'डायनिंग टेबल बिल',
    takeawayMode: 'पार्सल काउंटर बिल',
    printPreviewBtn: 'थर्मल प्रिंट तपासा',
    rollWidthLabel: 'कागद रुंदी:',
    orderContextLabel: 'ऑर्डर संदर्भ:',
    standard80mm: '८० मिमी प्रमाण',
    compact58mm: '५८ मिमी लहान',
    dineInContext: 'डायनिंग टेबल T-04',
    takeawayContext: 'पार्सल काउंटर #12',
    printSampleTest: 'नमुना प्रिंट तपासा',

    // Printer Tab
    printerHeader: 'थर्मल पीओएस व किचन प्रिंटर',
    printerSubtitle: 'USB, नेटवर्क लॅन किंवा ब्लूटूथ प्रिंटर जोडा.',
    printerHeaderTitle: 'प्रिंटर रचना व जोडणी',
    printerHeaderSubtitle: 'थर्मल पावत्या आणि स्वयंपाकघर तिकिटांसाठी (KOT) प्रिंटर ठरवा.',
    receiptPrinterProfileLabel: 'पावती प्रिंटर प्रोफाइल',
    receiptPrinterLabel: 'मुख्य काउंटर पावती प्रिंटर',
    autoPrintReceiptTitle: 'बिल भरल्यावर आपोआप पावती प्रिंट करा',
    autoPrintReceiptDesc: 'बिल पेड (PAID) होताच पावती प्रिंट करण्याची आज्ञा जाते.',
    kotPrinterTitle: 'किचन KOT प्रिंटिंग सुरू ठेवा',
    kotPrinterDesc: 'ऑर्डरची तिकिटे थेट स्वयंपाकघरात पाठवली जातात.',
    autoPrintKotTitle: 'ऑर्डर पाठवताच KOT आपोआप प्रिंट करा',
    autoPrintKotDesc: 'वेटरने "Send to Kitchen" दाबताच किचन प्रिंटर आपोआप चालू होतो.',
    scannerTitle: 'बारकोड / क्यूआर स्कॅनर सपोर्ट',
    receiptCopiesLabel: 'पावतीच्या प्रतींची संख्या',
    receiptCopiesOption1: '1 प्रत (ग्राहक)',
    receiptCopiesOption2: '2 प्रती (ग्राहक + कॅफे प्रत)',
    kotCopiesLabel: 'KOT तिकिटांच्या प्रतींची संख्या',
    printKotSentCheck: 'ऑर्डर स्वयंपाकघरात पाठवताच KOT आपोआप प्रिंट करा',
    printReceiptPaymentCheck: 'यशस्वी बिल भरल्यावर पावती प्रिंट खिडकी आपोआप उघडा',
    testPrinterBtn: 'प्रिंटर चाचणी (Diagnostic) घ्या',
    testPrinterOutputBtn: 'प्रिंटर आउटपुट तपासा',

    // Tables Tab
    tablesHeader: 'मजला रचना व डायनिंग टेबल्स',
    tablesSubtitle: 'टेबल्स, त्यांची नावे आणि आसन क्षमता व्यवस्थापित करा. बदल लगेच टेबल लेआउटमध्ये दिसतील.',
    tablesHeaderTitle: 'मजला व टेबल कॉन्फ़िगरेशन',
    tablesHeaderSubtitle: 'टेबल्स, त्यांची नावे आणि आसन क्षमता व्यवस्थापित करा. बदल लगेच टेबल लेआउटमध्ये दिसतील.',
    tablePrefixLabel: 'टेबल नंबर प्रिफिक्स',
    tablePrefixDesc: 'नवीन टेबलसाठी प्रिफिक्स (उदा. "T" ने T1, T2 बनते).',
    defaultCapacityLabel: 'डीफॉल्ट आसन क्षमता',
    activeFloorTablesLabel: 'एकूण सक्रिय टेबल्स',
    configuredTablesCount: 'सध्या {count} टेबल्स नोंदणीकृत आहेत',
    syncTableCountBtn: 'टेबल संख्या सिंक करा',
    tableNameLabel: 'टेबल नंबर',
    seatsLabel: 'खुर्च्या',
    sectionLabel: 'विभाग',
    guestsSuffix: 'व्यक्ती',
    totalTablesRegistered: 'एकूण नोंदणीकृत टेबल्स',
    addTableBtn: '+ नवीन टेबल जोडा',
    tableNumCol: 'टेबल #',
    tableSeatsCol: 'खुर्च्या',
    tableZoneCol: 'विभाग',
    tableStatusCol: 'स्थिती',
    actionsCol: 'कृती',
    noTablesText: 'या मजल्यावर कोणतेही टेबल नोंदणीकृत नाही.',
    confirmDeleteTable: 'तुम्हाला खात्री आहे की हे टेबल हटवायचे आहे?',
    sectionMainHall: 'मुख्य हॉल',
    sectionTerrace: 'गच्ची / बाल्कनी',
    sectionPrivateDining: 'स्वतंत्र बैठक कक्ष',
    statusAvailable: 'उपलब्ध',
    statusOccupied: 'व्यस्त',
    statusBilling: 'बिलिंग चालू',

    // POS Tab
    posHeader: 'मेन्यू व लाईव्ह पीओएस प्राधान्ये',
    posSubtitle: 'काउंटर बिलिंगचे वर्तन, जलद फिल्टर आणि ऑर्डर अनुक्रमांक नियंत्रित करा.',
    defaultOrderTypeLabel: 'डीफॉल्ट ऑर्डर प्रकार',
    orderPrefixLabel: 'ऑर्डर संदर्भ प्रिफिक्स',
    hideOutOfStockTitle: 'पीओएसमध्ये संपलेले पदार्थ लपवा',
    hideOutOfStockDesc: 'सुरू केल्यास संपलेले पदार्थ पीओएस स्क्रीनवरून पूर्णपणे नाहीसे होतील.',
    hideSoldOutLabel: 'पीओएसमध्ये संपलेले पदार्थ लपवा',
    hideSoldOutDesc: 'सुरू केल्यास संपलेले पदार्थ पीओएस स्क्रीनवरून पूर्णपणे नाहीसे होतील.',
    menuCatalogTitle: 'मेन्यू आणि पदार्थ यादी व्यवस्थापन',
    menuCatalogDesc: 'मेन्यू आणि दर हे सर्व पदार्थ, किमती आणि उपलब्धतेचे अधिकृत मुख्य स्त्रोत आहे.',
    openMenuBtn: 'मेन्यू व दर सूची उघडा',
    autoSaveTitle: 'सक्रिय ऑर्डर मसुदा आपोआप जतन करा',
    autoSaveDesc: 'अचानक इंटरनेट डिस्कनेक्ट झाल्यास किंवा रीफ्रेश झाल्यास डेटा गमावण्यापासून वाचवते.',

    // Orders Tab
    ordersHeader: 'ऑर्डर व पीओएस टर्मिनल प्राधान्ये',
    ordersSubtitle: 'उपलब्ध ऑर्डर पद्धती आणि डीफॉल्ट बिलिंग पद्धती ठरवा.',
    orderPreferencesTitle: 'ऑर्डर व पीओएस टर्मिनल प्राधान्ये',
    orderPreferencesDesc: 'उपलब्ध ऑर्डर पद्धती आणि डीफॉल्ट बिलिंग पद्धती ठरवा.',
    dineInOption: 'डायनिंग टेबल',
    takeawayOption: 'काउंटर पार्सल',
    deliveryOption: 'होम डिलिव्हरी',
    activeOrderTypesHeader: 'लाईव्ह पीओएसमध्ये सुरू असलेल्या ऑर्डर पद्धती:',
    enableDineInCheck: 'डायनिंग टेबल सेवा सुरू ठेवा',
    enableTakeawayCheck: 'काउंटर पार्सल सेवा सुरू ठेवा',
    enableDeliveryCheck: 'ग्राहकांच्या पत्त्यासह होम डिलिव्हरी सुरू ठेवा',
    dineInTitle: 'डाइन-इन टेबल सेवा',
    dineInDesc: 'टेबल मॅपिंग, फ्लोअर स्थिती आणि चालू बिलांना सक्षम करते.',
    takeawayTitle: 'काउंटर पार्सल / टेकअवे',
    takeawayDesc: 'टेबलशिवाय जलद काउंटर बिलिंग.',
    deliveryTitle: 'होम डिलिव्हरी व पार्सल सेवा',
    deliveryDesc: 'ग्राहकाचा पत्ता, फोन नंबर आणि डिलिव्हरी ट्रॅकिंग नोंदी घेण्याची सुविधा.',

    // Account Tab
    accountHeader: 'सुरक्षा आणि सिस्टीम साधने',
    accountSubtitle: 'कॅशियर पासवर्ड बदला किंवा सिस्टीम डेटा पूर्ववत करा.',
    securityHeaderTitle: 'सुरक्षा आणि सिस्टीम साधने',
    securityHeaderSubtitle: 'कॅशियर पासवर्ड बदला किंवा सिस्टीम डेटा पूर्ववत करा.',
    terminalPasswordTitle: 'कॅशियर / टर्मिनल पासवर्ड',
    terminalPasswordDesc: 'टर्मिनल सेटिंग्ज आणि बिलिंग अधिकारांचे संरक्षण करा',
    passwordCardTitle: 'प्रशासक पिन / पासवर्ड',
    changePassBtn: 'प्रशासक पासवर्ड बदला',
    resetCardTitle: 'कॅफे सिस्टीम डेटा रीसेट करा',
    resetCardDesc: 'चालू असलेल्या सर्व ऑर्डर्स पुसून फॅक्टरी डीफॉल्ट डेटा पूर्ववत करतो.',
    resetDataTitle: 'कॅफे सिस्टीम डेटा रीसेट करा',
    resetDataDesc: 'चालू असलेल्या सर्व ऑर्डर्स पुसून फॅक्टरी डीफॉल्ट डेटा पूर्ववत करतो.',
    resetDataBtn: 'सर्व डेटा रीसेट करा',
    factoryResetBtn: 'सर्व सेटिंग्ज मूळ फॅक्टरी डीफॉल्टवर रीसेट करा',

    // Modals
    closeBtn: 'बंद करा',
    cancelBtn: 'रद्द करा',
    confirmBtn: 'नक्की करा',
    resetModalTitle: 'सर्व सेटिंग्ज मूळ फॅक्टरी डीफॉल्टवर रीसेट करायच्या का?',
    resetModalBody: 'ही कृती सर्व कॅफे सेटिंग्ज, कर दर, पेमेंट पर्याय आणि टेबल मांडणी मूळ डीफॉल्टवर पूर्ववत करेल. तुम्हाला पुढे जायचे आहे का?',
    passModalTitle: 'प्रशासक पासवर्ड बदला',
    currentPassLabel: 'सध्याचा पासवर्ड',
    newPassLabel: 'नवीन पासवर्ड',
    confirmPassLabel: 'नवीन पासवर्ड पुष्टी करा',
  },
};
