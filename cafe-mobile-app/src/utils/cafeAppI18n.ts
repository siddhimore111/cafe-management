import { FOOD_GLOSSARY, WORD_DICT, CafeLanguage } from './dbTranslate';

export type { CafeLanguage };

export interface CafeAppDictionary {
  [key: string]: any;
  common: {
    [key: string]: any;
    save: string;
    cancel: string;
    delete: string;
    edit: string;
    close: string;
    refresh: string;
    search: string;
    loading: string;
    filter: string;
    all: string;
    status: string;
    actions: string;
    view: string;
    print: string;
    date: string;
    time: string;
    total: string;
    amount: string;
    back: string;
    confirm: string;
    exportPdf: string;
    exportCsv: string;
    realTime: string;
    standalone: string;
    offline: string;
    retry: string;
    yes: string;
    no: string;
    active: string;
    inactive: string;
    table: string;
    customer: string;
    phone: string;
    notes: string;
    items: string;
    rate: string;
    qty: string;
    tax: string;
    discount: string;
    subtotal: string;
    grandTotal: string;
    paid: string;
    due: string;
    completed: string;
    pending: string;
    cancelled: string;
    add?: string;
    reset?: string;
    totalItems?: string;
  };
  dashboard: {
    [key: string]: any;
    goodMorning: string;
    goodAfternoon: string;
    goodEvening: string;
    subtitle: string;
    refreshData: string;
    refreshing: string;
    zReportBtn: string;
    reserveTableBtn: string;
    quickKotBtn: string;
    openLivePosBtn: string;
    todayRevenue: string;
    floorOccupancy: string;
    openKitchenKots: string;
    starBeverage: string;
    totalOrders: string;
    procurementSpend: string;
    settledTxns: string;
    activeSessions: string;
    pendingTickets: string;
    topSeller: string;
    floorLayoutTitle: string;
    floorLayoutSubtitle: string;
    manageTablesLink: string;
    liveKitchenTitle: string;
    liveKitchenSubtitle: string;
    viewAllKotsLink: string;
    recentOrdersTitle: string;
    recentOrdersSubtitle: string;
    openPosLink: string;
    noOrdersYet: string;
    noKotsYet: string;
    orderTypeDineIn: string;
    orderTypeTakeaway: string;
    orderTypeDelivery: string;
    tableAvailable: string;
    tableOccupied: string;
    tableBilled: string;
    tableReserved: string;
    tableCleaning: string;
    cleanCompleteBtn: string;
    orderNowBtn: string;
    settleBillBtn: string;
    todaySales: string;
    todayOrders: string;
    avgBillValue: string;
    pendingKOTs: string;
    salesTrend7Days: string;
    paymentBreakdown: string;
    topSellingItems: string;
    currentTableOccupancy: string;
    settledPayments: string;
    viewZReport: string;
    openPOS: string;
    kitchenQueue: string;
    avgPerOrder: string;
    needsAttention: string;
    queueCleared: string;
    completedCount: string;
    activeCount: string;
    activeKitchenTicket: string;
    sevenDayTotal: string;
  };
  pos: {
    [key: string]: any;
    liveCafePos: string;
    livePosSubtitle: string;
    dineIn: string;
    takeaway: string;
    delivery: string;
    searchPlaceholder: string;
    allCategories: string;
    cartTitle: string;
    cartEmpty: string;
    cartEmptySubtitle: string;
    tableNumber: string;
    selectATable: string;
    customerName: string;
    customerPhone: string;
    deliveryAddress: string;
    baristaNotes: string;
    quickNoteTags: string[];
    subtotal: string;
    gstTax: string;
    discount: string;
    grandTotal: string;
    sendKotBtn: string;
    sendingKot: string;
    settleBillBtn: string;
    customizeItem: string;
    lineItems: string;
    itemAdded: string;
    clearCart: string;
    settleModalTitle: string;
    paymentMethod: string;
    tenderedAmount: string;
    changeDue: string;
    settleConfirmBtn: string;
    printBillBtn: string;
    officialTaxInvoice: string;
  };
  tables: {
    [key: string]: any;
    title: string;
    subtitle: string;
    allTables: string;
    allSections: string;
    mainHall: string;
    terrace: string;
    acSection: string;
    privateDining: string;
    balcony: string;
    allStatuses: string;
    available: string;
    occupied: string;
    billed: string;
    reserved: string;
    cleaning: string;
  };
  kitchen: {
    [key: string]: any;
    title: string;
    subtitle: string;
    filterAll: string;
    filterCooking: string;
    filterReady: string;
    filterServed: string;
    orderNumber: string;
    table: string;
    dineIn: string;
    takeaway: string;
    delivery: string;
    timeAgo: string;
    elapsed: string;
    markCooking: string;
    markReady: string;
    markServed: string;
    cookingBadge: string;
    readyBadge: string;
    servedBadge: string;
    noKots: string;
  };
  payments: {
    [key: string]: any;
    title: string;
    subtitle: string;
    todayCollected: string;
    cashCollected: string;
    upiCollected: string;
    cardCollected: string;
    allTenders: string;
    billNumber: string;
    customerTable: string;
    tenderMethod: string;
    paidAmount: string;
    paymentStatus: string;
    settleBillAction: string;
    printReceiptAction: string;
    noPaymentsFound: string;
  };
  menu: {
    [key: string]: any;
    title: string;
    subtitle: string;
    addMenuItem: string;
    refresh: string;
    refreshing: string;
  };
  reports: {
    [key: string]: any;
    title: string;
    subtitle: string;
    filterToday: string;
    filterYesterday: string;
    filterLast7Days: string;
    filterThisMonth: string;
    filterCustom: string;
    tabOverview: string;
    totalNetRevenue: string;
    totalBillsCount: string;
    avgOrderValue: string;
    taxCollected: string;
    itemsSold: string;
    exportPdfBtn: string;
    exportCsvBtn: string;
  };
  nav: {
    [key: string]: any;
    dashboard: string;
    tables: string;
    pos: string;
    menu: string;
    kitchen: string;
    payments: string;
    reports: string;
    settings: string;
    adminPanel: string;
    multiBranch: string;
    signOut: string;
  };
  mobile: {
    [key: string]: any;
    tabs: {
      dashboard: string;
      tables: string;
      pos: string;
      payments: string;
      settings: string;
    };
    alerts: {
      confirmSignOut: string;
      languageChanged: string;
      kotSuccess: string;
      billSuccess: string;
      orderSuccess: string;
    };
  };
}

export const cafeAppI18n: Record<CafeLanguage, CafeAppDictionary> = {
  English: {
    common: {
      save: 'Save',
      cancel: 'Cancel',
      delete: 'Delete',
      edit: 'Edit',
      close: 'Close',
      refresh: 'Refresh',
      search: 'Search...',
      loading: 'Loading...',
      filter: 'Filter',
      all: 'All',
      status: 'Status',
      actions: 'Actions',
      view: 'View',
      print: 'Print',
      date: 'Date',
      time: 'Time',
      total: 'Total',
      amount: 'Amount',
      back: 'Back',
      confirm: 'Confirm',
      exportPdf: 'Export (PDF)',
      exportCsv: 'Export CSV',
      realTime: 'Real-time',
      standalone: 'Standalone',
      offline: 'Offline Mode',
      retry: 'Retry',
      yes: 'Yes',
      no: 'No',
      active: 'Active',
      inactive: 'Inactive',
      table: 'Table',
      customer: 'Customer',
      phone: 'Phone',
      notes: 'Notes',
      items: 'Items',
      rate: 'Rate',
      qty: 'Qty',
      tax: 'Tax',
      discount: 'Discount',
      subtotal: 'Subtotal',
      grandTotal: 'Grand Total',
      paid: 'Paid',
      due: 'Due',
      completed: 'Completed',
      pending: 'Pending',
      cancelled: 'Cancelled',
      add: 'Add',
      reset: 'Reset',
      totalItems: 'Total Items',
    },
    nav: {
      dashboard: 'Dashboard',
      tables: 'Tables',
      pos: 'Live POS',
      menu: 'Menu & Pricing',
      kitchen: 'Kitchen / KOT',
      payments: 'Payments',
      reports: 'Reports & Analytics',
      settings: 'Settings',
      adminPanel: 'Owner Admin Panel',
      multiBranch: 'Multi-Branch Overview',
      signOut: 'Sign Out',
    },
    dashboard: {
      goodMorning: 'Good Morning',
      goodAfternoon: 'Good Afternoon',
      goodEvening: 'Good Evening',
      subtitle: 'Real-time billing, kitchen workflow & floor overview',
      refreshData: 'Refresh',
      refreshing: 'Refreshing...',
      zReportBtn: 'Z-Report',
      reserveTableBtn: 'Reserve Table',
      quickKotBtn: 'Quick KOT',
      openLivePosBtn: 'Open POS',
      todayRevenue: "Today's Revenue",
      floorOccupancy: 'Floor Occupancy',
      openKitchenKots: 'Open Kitchen KOTs',
      starBeverage: 'Star Beverage',
      totalOrders: 'Total Orders',
      procurementSpend: 'Daily Procurement',
      settledTxns: 'Settled Transactions',
      activeSessions: 'Active Sessions',
      pendingTickets: 'Pending Tickets',
      topSeller: 'Top Seller',
      floorLayoutTitle: 'Floor Table Layout',
      floorLayoutSubtitle: 'Live visual occupancy map & table session management',
      manageTablesLink: 'Manage Tables',
      liveKitchenTitle: 'Live Kitchen Queue (KOT)',
      liveKitchenSubtitle: 'Active orders being prepped by the barista team',
      viewAllKotsLink: 'View All KOTs',
      recentOrdersTitle: 'Recent Orders & Bills',
      recentOrdersSubtitle: 'Chronological feed of settled and pending tickets',
      openPosLink: 'Open POS Terminal',
      noOrdersYet: 'No orders recorded yet today.',
      noKotsYet: 'Kitchen queue is clear! All tickets served.',
      orderTypeDineIn: 'Dine-In',
      orderTypeTakeaway: 'Takeaway',
      orderTypeDelivery: 'Delivery',
      tableAvailable: 'Available',
      tableOccupied: 'Occupied',
      tableBilled: 'Billed',
      tableReserved: 'Reserved',
      tableCleaning: 'Cleaning',
      cleanCompleteBtn: 'Clean Complete',
      orderNowBtn: 'Order Now',
      settleBillBtn: 'Settle Bill',
      todaySales: "Today's Sales",
      todayOrders: "Today's Orders",
      avgBillValue: 'Average Bill Value',
      pendingKOTs: 'Pending KOTs',
      salesTrend7Days: '7-Day Sales Trend',
      paymentBreakdown: 'Payment Breakdown',
      topSellingItems: 'Top-Selling Items',
      currentTableOccupancy: 'Current Table Occupancy',
      settledPayments: 'Settled Payments',
      viewZReport: 'View Z-Report',
      openPOS: 'Open POS',
      kitchenQueue: 'Kitchen Queue',
      avgPerOrder: 'Avg / Order',
      needsAttention: 'Needs Attention',
      queueCleared: 'Queue Cleared',
      completedCount: 'Completed',
      activeCount: 'Active',
      activeKitchenTicket: 'Active Kitchen Tickets',
      sevenDayTotal: '7-Day Total',
    },
    pos: {
      liveCafePos: 'Live POS Billing',
      livePosSubtitle: 'Fast touch-optimized table billing, modifiers & thermal printer dispatch',
      dineIn: 'Dine-In',
      takeaway: 'Takeaway',
      delivery: 'Delivery',
      searchPlaceholder: 'Search dishes, drinks, bakery items...',
      allCategories: 'All Categories',
      cartTitle: 'Current Ticket',
      cartEmpty: 'No items in cart',
      cartEmptySubtitle: 'Select menu items from the catalog to build an order',
      tableNumber: 'Table Number',
      selectATable: 'Select Table',
      customerName: 'Customer Name (Optional)',
      customerPhone: 'Phone Number (Optional)',
      deliveryAddress: 'Delivery Address (Optional)',
      baristaNotes: 'Preparation / Kitchen Notes',
      quickNoteTags: ['Less Sugar', 'Extra Hot', 'Strong Coffee', 'Oat Milk', 'No Ice', 'Spicy'],
      subtotal: 'Subtotal',
      gstTax: 'Taxes (GST)',
      discount: 'Discount',
      grandTotal: 'Grand Total',
      sendKotBtn: 'Send to Kitchen (KOT)',
      sendingKot: 'Sending KOT...',
      settleBillBtn: 'Settle & Print Bill',
      customizeItem: 'Customize Item',
      lineItems: 'Line Items',
      itemAdded: 'Item added to ticket',
      clearCart: 'Clear Cart',
      settleModalTitle: 'Bill Settlement & Checkout',
      paymentMethod: 'Payment Method',
      tenderedAmount: 'Cash Received (₹)',
      changeDue: 'Change Due',
      settleConfirmBtn: 'Confirm & Settle Bill',
      printBillBtn: 'Print Customer Receipt',
      officialTaxInvoice: 'Official Tax Invoice',
    },
    tables: {
      title: 'Floor Table Management',
      subtitle: 'Real-time visual table occupancy layout and diner seating',
      allTables: 'All Tables',
      allSections: 'All Sections',
      mainHall: 'Main Hall',
      terrace: 'Terrace Garden',
      acSection: 'AC Family Lounge',
      privateDining: 'Private Dining Room',
      balcony: 'Balcony View',
      allStatuses: 'All Statuses',
      available: 'Available',
      occupied: 'Occupied',
      billed: 'Billed',
      reserved: 'Reserved',
      cleaning: 'Cleaning',
    },
    kitchen: {
      title: 'Live Kitchen Display System (KDS)',
      subtitle: 'Real-time kitchen order tickets (KOT) with prep status management',
      filterAll: 'All Active KOTs',
      filterCooking: 'In Preparation',
      filterReady: 'Ready for Pickup',
      filterServed: 'Served / Cleared',
      orderNumber: 'KOT Ticket #',
      table: 'Table',
      dineIn: 'Dine-In',
      takeaway: 'Takeaway',
      delivery: 'Delivery',
      timeAgo: 'Placed',
      elapsed: 'Prep Time',
      markCooking: 'Start Cooking',
      markReady: 'Mark Ready',
      markServed: 'Mark Served',
      cookingBadge: 'Cooking',
      readyBadge: 'Ready',
      servedBadge: 'Served',
      noKots: 'No active kitchen tickets. All orders are currently served.',
    },
    payments: {
      title: 'Payment Transactions & Cash Log',
      subtitle: 'Audit trail of settled bills, digital tenders and payment reconciliation',
      todayCollected: "Today's Total Collections",
      cashCollected: 'Cash Collections',
      upiCollected: 'UPI QR Collections',
      cardCollected: 'Card Collections',
      allTenders: 'All Payment Methods',
      billNumber: 'Invoice #',
      customerTable: 'Table / Customer',
      tenderMethod: 'Payment Mode',
      paidAmount: 'Amount Paid',
      paymentStatus: 'Status',
      settleBillAction: 'Settle Due',
      printReceiptAction: 'Print Slip',
      noPaymentsFound: 'No payment records match the current filter.',
    },
    menu: {
      title: 'Cafe Menu & Item Catalog',
      subtitle: 'Manage dish recipes, categories, selling prices and live POS modifiers',
      addMenuItem: '+ Add Menu Item',
      refresh: 'Refresh',
      refreshing: 'Refreshing...',
    },
    reports: {
      title: 'Cafe Reports & Business Intelligence',
      subtitle: 'Detailed revenue analytics, order volume, tender split and tax audits',
      filterToday: 'Today',
      filterYesterday: 'Yesterday',
      filterLast7Days: 'Last 7 Days',
      filterThisMonth: 'This Month',
      filterCustom: 'Custom Range',
      tabOverview: 'Executive Summary',
      totalNetRevenue: 'Total Net Revenue',
      totalBillsCount: 'Total Orders / Bills',
      avgOrderValue: 'Average Order Value (AOV)',
      taxCollected: 'Total GST Collected',
      itemsSold: 'Total Items Sold',
      exportPdfBtn: 'Export PDF Report',
      exportCsvBtn: 'Download CSV',
    },
    mobile: {
      tabs: {
        dashboard: 'Dashboard',
        tables: 'Tables',
        pos: 'Live POS',
        payments: 'Payments',
        settings: 'Settings',
      },
      alerts: {
        confirmSignOut: 'Are you sure you want to sign out?',
        languageChanged: 'Language changed to English',
        kotSuccess: 'KOT sent to kitchen successfully',
        billSuccess: 'Bill settled successfully',
        orderSuccess: 'Order placed successfully',
      },
    },
  },

  Hindi: {
    common: {
      save: 'सुरक्षित करें',
      cancel: 'रद्द करें',
      delete: 'हटाएं',
      edit: 'संपादित करें',
      close: 'बंद करें',
      refresh: 'रिफ्रेश करें',
      search: 'खोजें...',
      loading: 'लोड हो रहा है...',
      filter: 'फ़िल्टर',
      all: 'सभी',
      status: 'स्थिति',
      actions: 'कार्रवाई',
      view: 'देखें',
      print: 'प्रिंट करें',
      date: 'दिनांक',
      time: 'समय',
      total: 'कुल',
      amount: 'राशि',
      back: 'वापस',
      confirm: 'पुष्टि करें',
      exportPdf: 'निर्यात (PDF)',
      exportCsv: 'डाउनलोड CSV',
      realTime: 'लाइव / रियल-टाइम',
      standalone: 'ऑफ़लाइन मोड',
      offline: 'ऑफ़लाइन',
      retry: 'पुनः प्रयास करें',
      yes: 'हाँ',
      no: 'नहीं',
      active: 'सक्रिय',
      inactive: 'निष्क्रिय',
      table: 'टेबल',
      customer: 'ग्राहक',
      phone: 'फ़ोन',
      notes: 'टिप्पणी',
      items: 'मद / आइटम',
      rate: 'दर (₹)',
      qty: 'मात्रा',
      tax: 'कर / टैक्स',
      discount: 'छूट',
      subtotal: 'उप-योग',
      grandTotal: 'कुल योग',
      paid: 'भुगतान हुआ',
      due: 'शेष / बकाया',
      completed: 'पूर्ण',
      pending: 'लंबित',
      cancelled: 'रद्द',
      add: 'जोड़ें',
      reset: 'रीसेट',
      totalItems: 'कुल आइटम',
    },
    nav: {
      dashboard: 'डैशबोर्ड',
      tables: 'टेबल्स',
      pos: 'लाइव POS',
      menu: 'मेनू और मूल्य',
      kitchen: 'रसोई / KOT',
      payments: 'भुगतान एवं रसीदें',
      reports: 'रिपोर्ट्स और जीएसटी',
      settings: 'सेटिंग्स',
      adminPanel: 'मालिक एडमिन पैनल',
      multiBranch: 'मल्टी-ब्रांच ओवरव्यू',
      signOut: 'साइन आउट',
    },
    dashboard: {
      goodMorning: 'सुप्रभात',
      goodAfternoon: 'शुभ दोपहर',
      goodEvening: 'शुभ संध्या',
      subtitle: 'रियल-टाइम बिलिंग, रसोई प्रक्रिया एवं टेबल अवलोकन',
      refreshData: 'रिफ्रेश',
      refreshing: 'रिफ्रेश हो रहा है...',
      zReportBtn: 'Z-रिपोर्ट',
      reserveTableBtn: 'टेबल बुक करें',
      quickKotBtn: 'त्वरित KOT',
      openLivePosBtn: 'POS खोलें',
      todayRevenue: 'आज का कुल राजस्व',
      floorOccupancy: 'फ्लोर ऑक्युपेंसी',
      openKitchenKots: 'लंबित रसोई KOTs',
      starBeverage: 'लोकप्रिय पेय',
      totalOrders: 'कुल ऑर्डर्स',
      procurementSpend: 'दैनिक खरीद व्यय',
      settledTxns: 'पूर्ण भुगतान',
      activeSessions: 'सक्रिय टेबल्स',
      pendingTickets: 'लंबित टिकट',
      topSeller: 'सर्वाधिक बिकाऊ आइटम',
      floorLayoutTitle: 'फ्लोर टेबल लेआउट',
      floorLayoutSubtitle: 'लाइव विज़ुअल टेबल स्थिति एवं डाइनिंग सत्र प्रबंधन',
      manageTablesLink: 'टेबल प्रबंधित करें',
      liveKitchenTitle: 'लाइव रसोई कतार (KOT)',
      liveKitchenSubtitle: 'बारिस्ता एवं शेफ द्वारा तैयार किए जा रहे ऑर्डर',
      viewAllKotsLink: 'सभी KOTs देखें',
      recentOrdersTitle: 'हाल के ऑर्डर्स एवं बिल',
      recentOrdersSubtitle: 'भुगतान किए गए एवं लंबित बिलों की समयबद्ध सूची',
      openPosLink: 'POS टर्मिनल खोलें',
      noOrdersYet: 'आज अभी तक कोई ऑर्डर दर्ज नहीं हुआ।',
      noKotsYet: 'रसोई कतार खाली है! सभी ऑर्डर परोसे जा चुके हैं।',
      orderTypeDineIn: 'डाइन-इन',
      orderTypeTakeaway: 'टेकअवे (पैक)',
      orderTypeDelivery: 'डिलीवरी',
      tableAvailable: 'उपलब्ध',
      tableOccupied: 'व्यस्त',
      tableBilled: 'बिल हुआ',
      tableReserved: 'आरक्षित',
      tableCleaning: 'सफाई जारी',
      cleanCompleteBtn: 'सफाई पूर्ण',
      orderNowBtn: 'ऑर्डर लें',
      settleBillBtn: 'बिल जमा करें',
      todaySales: 'आज की बिक्री',
      todayOrders: 'आज के ऑर्डर',
      avgBillValue: 'औसत बिल मूल्य',
      pendingKOTs: 'लंबित KOTs',
      salesTrend7Days: '७ दिनों की बिक्री का रुझान',
      paymentBreakdown: 'भुगतान विधि विवरण',
      topSellingItems: 'सर्वाधिक बिकने वाले आइटम',
      currentTableOccupancy: 'वर्तमान टेबल ऑक्युपेंसी',
      settledPayments: 'पूर्ण भुगतान',
      viewZReport: 'Z-रिपोर्ट देखें',
      openPOS: 'POS खोलें',
      kitchenQueue: 'किचन कतार',
      avgPerOrder: 'औसत / ऑर्डर',
      needsAttention: 'ध्यान देने की आवश्यकता',
      queueCleared: 'कतार खाली है',
      completedCount: 'पूर्ण',
      activeCount: 'सक्रिय',
      activeKitchenTicket: 'सक्रिय रसोई टिकट',
      sevenDayTotal: '७ दिनों का कुल योग',
    },
    pos: {
      liveCafePos: 'लाइव POS बिलिंग',
      livePosSubtitle: 'त्वरित टच टेबल बिलिंग, मोडिफ़ायर एवं थर्मल प्रिंटर डिस्पैच',
      dineIn: 'डाइन-इन',
      takeaway: 'टेकअवे',
      delivery: 'डिलीवरी',
      searchPlaceholder: 'व्यंजन, कॉफ़ी, नाश्ता खोजें...',
      allCategories: 'सभी श्रेणियां',
      cartTitle: 'चालू ऑर्डर टिकट',
      cartEmpty: 'कार्ट में कोई आइटम नहीं है',
      cartEmptySubtitle: 'ऑर्डर शुरू करने के लिए मेनू से आइटम चुनें',
      tableNumber: 'टेबल संख्या',
      selectATable: 'टेबल चुनें',
      customerName: 'ग्राहक का नाम (वैकल्पिक)',
      customerPhone: 'फ़ोन नंबर (वैकल्पिक)',
      deliveryAddress: 'डिलीवरी पता (वैकल्पिक)',
      baristaNotes: 'किचन / शेफ विशेष निर्देश',
      quickNoteTags: ['कम चीनी', 'ज़्यादा गर्म', 'कड़क कॉफ़ी', 'ओट मिल्क', 'बिना बर्फ', 'मसालेदार'],
      subtotal: 'उप-योग',
      gstTax: 'जीएसटी कर (GST)',
      discount: 'छूट / डिस्काउंट',
      grandTotal: 'कुल देय राशि',
      sendKotBtn: 'रसोई को भेजें (KOT)',
      sendingKot: 'KOT भेजा जा रहा है...',
      settleBillBtn: 'बिल बनाएं एवं भुगतान लें',
      customizeItem: 'आइटम कस्टमाइज़ करें',
      lineItems: 'आइटम विवरण',
      itemAdded: 'आइटम टिकट में जोड़ा गया',
      clearCart: 'कार्ट खाली करें',
      settleModalTitle: 'बिल निपटान एवं भुगतान',
      paymentMethod: 'भुगतान का प्रकार',
      tenderedAmount: 'प्राप्त नकद राशि (₹)',
      changeDue: 'वापस करने योग्य राशि',
      settleConfirmBtn: 'पुष्टि करें और बिल बनाएं',
      printBillBtn: 'ग्राहक रसीद प्रिंट करें',
      officialTaxInvoice: 'आधिकारिक टैक्स इनवॉइस',
    },
    tables: {
      title: 'फ्लोर टेबल प्रबंधन',
      subtitle: 'रियल-टाइम टेबल ऑक्युपेंसी लेआउट एवं सिटिंग व्यवस्था',
      allTables: 'सभी टेबल्स',
      allSections: 'सभी सेक्शंस',
      mainHall: 'मुख्य हॉल',
      terrace: 'टेरेस गार्डन',
      acSection: 'एसी फैमिली लाउंज',
      privateDining: 'प्राइवेट डाइनिंग रूम',
      balcony: 'बालकनी व्यू',
      allStatuses: 'सभी स्थितियां',
      available: 'उपलब्ध',
      occupied: 'व्यस्त',
      billed: 'बिल हुआ',
      reserved: 'आरक्षित',
      cleaning: 'सफाई जारी',
    },
    kitchen: {
      title: 'लाइव किचन डिस्प्ले सिस्टम (KDS)',
      subtitle: 'तैयारी की स्थिति के साथ रियल-टाइम किचन ऑर्डर टिकट (KOT) प्रबंधन',
      filterAll: 'सभी सक्रिय KOTs',
      filterCooking: 'तैयार किया जा रहा है',
      filterReady: 'परोसने के लिए तैयार',
      filterServed: 'परोस दिया गया',
      orderNumber: 'KOT टिकट संख्या #',
      table: 'टेबल',
      dineIn: 'डाइन-इन',
      takeaway: 'टेकअवे',
      delivery: 'डिलीवरी',
      timeAgo: 'ऑर्डर समय',
      elapsed: 'बीता समय',
      markCooking: 'कुकिंग शुरू करें',
      markReady: 'तैयार चिह्नित करें',
      markServed: 'परोस दिया गया',
      cookingBadge: 'बन रहा है',
      readyBadge: 'तैयार है',
      servedBadge: 'परोस दिया',
      noKots: 'कोई सक्रिय किचन टिकट नहीं है। सभी ऑर्डर परोसे जा चुके हैं।',
    },
    payments: {
      title: 'भुगतान लेनदेन एवं कैश लॉग',
      subtitle: 'निपटान किए गए बिल, डिजिटल भुगतान एवं कैश मिलान का ऑडिट',
      todayCollected: 'आज की कुल वसूली',
      cashCollected: 'नकद वसूली',
      upiCollected: 'यूपीआई क्यूआर वसूली',
      cardCollected: 'कार्ड वसूली',
      allTenders: 'सभी भुगतान विधियां',
      billNumber: 'इनवॉइस संख्या #',
      customerTable: 'टेबल / ग्राहक',
      tenderMethod: 'भुगतान विधि',
      paidAmount: 'प्राप्त राशि',
      paymentStatus: 'स्थिति',
      settleBillAction: 'भुगतान दर्ज करें',
      printReceiptAction: 'रसीद प्रिंट करें',
      noPaymentsFound: 'वर्तमान फ़िल्टर के अनुसार कोई भुगतान रिकॉर्ड नहीं मिला।',
    },
    menu: {
      title: 'कैफे मेनू एवं कैटलॉग प्रबंधन',
      subtitle: 'व्यंजनों की रेसिपी, श्रेणियां, विक्रय मूल्य एवं लाइव POS आइटम प्रबंधित करें',
      addMenuItem: '+ नया मेनू आइटम जोड़ें',
      refresh: 'रिफ्रेश',
      refreshing: 'रिफ्रेश हो रहा है...',
    },
    reports: {
      title: 'कैफे रिपोर्ट्स एवं व्यापार विश्लेषण',
      subtitle: 'विस्तृत राजस्व विश्लेषण, ऑर्डर मात्रा, भुगतान विभाजन एवं टैक्स ऑडिट',
      filterToday: 'आज',
      filterYesterday: 'कल',
      filterLast7Days: 'पिछले ७ दिन',
      filterThisMonth: 'इस महीने',
      filterCustom: 'कस्टम अवधि',
      tabOverview: 'कार्यकारी सारांश',
      totalNetRevenue: 'कुल शुद्ध राजस्व',
      totalBillsCount: 'कुल ऑर्डर्स / बिल',
      avgOrderValue: 'औसत बिल मूल्य (AOV)',
      taxCollected: 'एकत्रित जीएसटी कर',
      itemsSold: 'कुल बिके आइटम',
      exportPdfBtn: 'निर्यात करें (PDF)',
      exportCsvBtn: 'डाउनलोड CSV',
    },
    mobile: {
      tabs: {
        dashboard: 'डैशबोर्ड',
        tables: 'टेबल्स',
        pos: 'लाइव POS',
        payments: 'पेमेंट',
        settings: 'सेटिंग्स',
      },
      alerts: {
        confirmSignOut: 'क्या आप वाकई साइन आउट करना चाहते हैं?',
        languageChanged: 'भाषा हिन्दी में बदल दी गई',
        kotSuccess: 'KOT रसोई को सफलतापूर्वक भेजा गया',
        billSuccess: 'बिल सफलतापूर्वक बनाया और जमा किया गया',
        orderSuccess: 'ऑर्डर सफलतापूर्वक दर्ज किया गया',
      },
    },
  },

  Marathi: {
    common: {
      save: 'जतन करा',
      cancel: 'रद्द करा',
      delete: 'हटवा',
      edit: 'संपादित करा',
      close: 'बंद करा',
      refresh: 'रिफ्रेश करा',
      search: 'शोधा...',
      loading: 'लोड होत आहे...',
      filter: 'फिल्टर',
      all: 'सर्व',
      status: 'स्थिती',
      actions: 'कृती',
      view: 'पहा',
      print: 'प्रिंट करा',
      date: 'तारीख',
      time: 'वेळ',
      total: 'एकूण',
      amount: 'रक्कम',
      back: 'मागे',
      confirm: 'पुष्टी करा',
      exportPdf: 'निर्यात करा (PDF)',
      exportCsv: 'डाउनलोड करा CSV',
      realTime: 'लाईव्ह / रिअल-टाइम',
      standalone: 'ऑफलाईन मोड',
      offline: 'ऑफलाईन',
      retry: 'पुन्हा प्रयत्न करा',
      yes: 'होय',
      no: 'नाही',
      active: 'सक्रिय',
      inactive: 'निष्क्रिय',
      table: 'टेबल',
      customer: 'ग्राहक',
      phone: 'फोन',
      notes: 'नोंद / शेरा',
      items: 'वस्तू / आयटम्स',
      rate: 'दर (₹)',
      qty: 'प्रमाण (नग)',
      tax: 'कर / टॅक्स',
      discount: 'सवलत',
      subtotal: 'उप-एकूण',
      grandTotal: 'एकूण रक्कम',
      paid: 'जमा',
      due: 'बाकी / उधारी',
      completed: 'पूर्ण',
      pending: 'प्रलंबित',
      cancelled: 'रद्द',
      add: 'जोडा',
      reset: 'रीसेट',
      totalItems: 'एकूण आयटम',
    },
    nav: {
      dashboard: 'डॅशबोर्ड',
      tables: 'टेबल्स',
      pos: 'लाईव्ह POS',
      menu: 'मेनू व किंमती',
      kitchen: 'स्वयंपाकघर / KOT',
      payments: 'पेमेंट आणि पावत्या',
      reports: 'अहवाल व जीएसटी',
      settings: 'सेटिंग्ज',
      adminPanel: 'मालक ॲडमिन पॅनेल',
      multiBranch: 'मल्टी-शाखा ओव्हरव्ह्यू',
      signOut: 'साइन आउट',
    },
    dashboard: {
      goodMorning: 'शुभ प्रभात',
      goodAfternoon: 'शुभ दुपार',
      goodEvening: 'शुभ संध्याकाळ',
      subtitle: 'रिअल-टाइम बिलिंग, किचन कामकाज आणि फ्लोअर टेबल विहंगावलोकन',
      refreshData: 'रिफ्रेश',
      refreshing: 'रिफ्रेश होत आहे...',
      zReportBtn: 'Z-रिपोर्ट',
      reserveTableBtn: 'टेबल राखीव करा',
      quickKotBtn: 'जलद KOT',
      openLivePosBtn: 'POS उघडा',
      todayRevenue: 'आजचा एकूण महसूल',
      floorOccupancy: 'फ्लोअर वहिवाट',
      openKitchenKots: 'प्रलंबित स्वयंपाकघर KOTs',
      starBeverage: 'लोकप्रिय पेय',
      totalOrders: 'एकूण ऑर्डर्स',
      procurementSpend: 'दैनिक खरेदी खर्च',
      settledTxns: 'पूर्ण बिले / व्यवहार',
      activeSessions: 'सक्रिय टेबल्स',
      pendingTickets: 'प्रलंबित तिकिटे',
      topSeller: 'सर्वाधिक विकला गेलेला आयटम',
      floorLayoutTitle: 'फ्लोअर टेबल लेआउट',
      floorLayoutSubtitle: 'थेट दृश्य टेबल स्थिती आणि डायनिंग सत्र व्यवस्थापन',
      manageTablesLink: 'टेबल्स व्यवस्थापित करा',
      liveKitchenTitle: 'थेट स्वयंपाकघर कतार (KOT)',
      liveKitchenSubtitle: 'बारिस्ता आणि शेफद्वारे तयार होत असलेल्या ऑर्डर्स',
      viewAllKotsLink: 'सर्व KOTs पहा',
      recentOrdersTitle: 'नुकतेच ऑर्डर्स आणि बिले',
      recentOrdersSubtitle: 'जमा आणि प्रलंबित बिलांची वेळोवेळी नोंद',
      openPosLink: 'POS टर्मिनल उघडा',
      noOrdersYet: 'आज अद्याप कोणताही ऑर्डर नोंदवला गेला नाही.',
      noKotsYet: 'स्वयंपाकघर कतार रिकामी आहे! सर्व ऑर्डर्स दिले गेले आहेत.',
      orderTypeDineIn: 'डाईन-इन',
      orderTypeTakeaway: 'पार्सल / टेकअवे',
      orderTypeDelivery: 'डिलिव्हरी',
      tableAvailable: 'उपलब्ध',
      tableOccupied: 'सुरू (भरलेले)',
      tableBilled: 'बिल झालेले',
      tableReserved: 'राखीव',
      tableCleaning: 'स्वच्छता सुरू',
      cleanCompleteBtn: 'स्वच्छता पूर्ण',
      orderNowBtn: 'ऑर्डर घ्या',
      settleBillBtn: 'बिल जमा करा',
      todaySales: 'आजची विक्री',
      todayOrders: 'आजचे ऑर्डर',
      avgBillValue: 'सरासरी बिल मूल्य',
      pendingKOTs: 'प्रलंबित KOTs',
      salesTrend7Days: 'मागील ७ दिवसांचा विक्री कल',
      paymentBreakdown: 'पेमेंट पद्धतींचे वर्गीकरण',
      topSellingItems: 'सर्वाधिक विकले जाणारे आयटम्स',
      currentTableOccupancy: 'सध्याची टेबल वहिवाट',
      settledPayments: 'जमा झालेले पेमेंट्स',
      viewZReport: 'Z-रिपोर्ट पहा',
      openPOS: 'POS उघडा',
      kitchenQueue: 'किचन कतार',
      avgPerOrder: 'सरासरी / ऑर्डर',
      needsAttention: 'लक्ष देणे आवश्यक',
      queueCleared: 'कतार पूर्ण रिकामी आहे',
      completedCount: 'पूर्ण',
      activeCount: 'सक्रिय',
      activeKitchenTicket: 'सक्रिय स्वयंपाकघर तिकीट',
      sevenDayTotal: '७ दिवसांची एकूण रक्कम',
    },
    pos: {
      liveCafePos: 'लाईव्ह POS बिलिंग',
      livePosSubtitle: 'वेगवान टच टेबल बिलिंग, मोडिफायर्स आणि थर्मल पावती प्रिंटिंग',
      dineIn: 'डाईन-इन',
      takeaway: 'पार्सल',
      delivery: 'डिलिव्हरी',
      searchPlaceholder: 'पदार्थ, कॉफी, पेये, नाश्ता शोधा...',
      allCategories: 'सर्व वर्ग',
      cartTitle: 'चालू ऑर्डर तिकीट',
      cartEmpty: 'कार्टमध्ये कोणतेही आयटम नाही',
      cartEmptySubtitle: 'ऑर्डर सुरू करण्यासाठी मेनूमधून आयटम निवडा',
      tableNumber: 'टेबल क्रमांक',
      selectATable: 'टेबल निवडा',
      customerName: 'ग्राहकाचे नाव (पर्यायी)',
      customerPhone: 'फोन नंबर (पर्यायी)',
      deliveryAddress: 'डिलिव्हरी पत्ता (पर्यायी)',
      baristaNotes: 'स्वयंपाकघर / शेफसाठी सूचना',
      quickNoteTags: ['कमी साखर', 'जास्त गरम', 'कडक कॉफी', 'ओट मिल्क', 'बर्फ नको', 'तिखट'],
      subtotal: 'उप-एकूण',
      gstTax: 'जीएसटी कर (GST)',
      discount: 'सवलत (डिस्काउंट)',
      grandTotal: 'एकूण देय रक्कम',
      sendKotBtn: 'स्वयंपाकघरात पाठवा (KOT)',
      sendingKot: 'KOT पाठवत आहे...',
      settleBillBtn: 'बिल करा आणि पेमेंट घ्या',
      customizeItem: 'आयटम कस्टमाइझ करा',
      lineItems: 'आयटम तपशील',
      itemAdded: 'आयटम तिकीटात जोडला',
      clearCart: 'कार्ट रिकामी करा',
      settleModalTitle: 'बिल जमा व पेमेंट स्वीकृती',
      paymentMethod: 'पेमेंट पद्धत',
      tenderedAmount: 'प्राप्त रोख रक्कम (₹)',
      changeDue: 'परत करायची बाकी रक्कम',
      settleConfirmBtn: 'पुष्टी करा आणि बिल तयार करा',
      printBillBtn: 'ग्राहक पावती प्रिंट करा',
      officialTaxInvoice: 'अधिकृत टॅक्स इनव्हॉइस',
    },
    tables: {
      title: 'फ्लोअर टेबल व्यवस्थापन',
      subtitle: 'थेट टेबल स्थिती, आसन व्यवस्था आणि चालू बिले',
      allTables: 'सर्व टेबल्स',
      allSections: 'सर्व विभाग',
      mainHall: 'मुख्य हॉल',
      terrace: 'टेरेस गार्डन',
      acSection: 'एसी फॅमिली लाउंज',
      privateDining: 'प्रायव्हेट डायनिंग रूम',
      balcony: 'बाल्कनी व्ह्यू',
      allStatuses: 'सर्व स्थिती',
      available: 'उपलब्ध',
      occupied: 'सुरू (भरलेले)',
      billed: 'बिल झालेले',
      reserved: 'राखीव',
      cleaning: 'स्वच्छता सुरू',
    },
    kitchen: {
      title: 'थेट स्वयंपाकघर प्रदर्शन प्रणाली (KDS)',
      subtitle: 'तयारीच्या स्थितीसह रिअल-टाइम स्वयंपाकघर ऑर्डर तिकिटे (KOT)',
      filterAll: 'सर्व सक्रिय KOTs',
      filterCooking: 'तयार होत आहे',
      filterReady: 'देण्यासाठी तयार',
      filterServed: 'दिले गेले',
      orderNumber: 'KOT तिकीट क्र. #',
      table: 'टेबल',
      dineIn: 'डाईन-इन',
      takeaway: 'पार्सल',
      delivery: 'डिलिव्हरी',
      timeAgo: 'ऑर्डर वेळ',
      elapsed: 'झालेला वेळ',
      markCooking: 'तयार करणे सुरू करा',
      markReady: 'तयार म्हणून नोंदवा',
      markServed: 'दिले म्हणून नोंदवा',
      cookingBadge: 'तयार होत आहे',
      readyBadge: 'तयार आहे',
      servedBadge: 'दिले गेले',
      noKots: 'कोणतेही सक्रिय स्वयंपाकघर तिकीट नाही. सर्व ऑर्डर्स पूर्ण झाले आहेत.',
    },
    payments: {
      title: 'पेमेंट व्यवहार आणि कॅश नोंद',
      subtitle: 'जमा झालेली बिले, डिजिटल व्यवहार आणि रोख रकमेचा हिशोब',
      todayCollected: 'आजची एकूण वसुली',
      cashCollected: 'रोख वसुली',
      upiCollected: 'यूपीआय क्यूआर वसुली',
      cardCollected: 'कार्ड वसुली',
      allTenders: 'सर्व पेमेंट पद्धती',
      billNumber: 'इनव्हॉइस क्र. #',
      customerTable: 'टेबल / ग्राहक',
      tenderMethod: 'पेमेंट पद्धत',
      paidAmount: 'मिळालेली रक्कम',
      paymentStatus: 'स्थिती',
      settleBillAction: 'पेमेंट नोंदवा',
      printReceiptAction: 'पावती प्रिंट करा',
      noPaymentsFound: 'सध्याच्या फिल्टरनुसार कोणतेही पेमेंट रेकॉर्ड सापडले नाही.',
    },
    menu: {
      title: 'कॅफे मेनू आणि कॅटलॉग व्यवस्थापन',
      subtitle: 'मेनू रेसिपी, वर्गवारी, विक्री दर आणि लाईव्ह POS आयटम प्रकार व्यवस्थापित करा.',
      addMenuItem: '+ नवीन मेनू आयटम जोडा',
      refresh: 'रिफ्रेश',
      refreshing: 'रिफ्रेश होत आहे...',
    },
    reports: {
      title: 'कॅफे अहवाल आणि विश्लेषण',
      subtitle: 'तपशीलवार महसूल, ऑर्डर संख्या, पेमेंट पद्धती आणि मेनू विश्लेषण',
      filterToday: 'आज',
      filterYesterday: 'काल',
      filterLast7Days: 'मागील ७ दिवस',
      filterThisMonth: 'या महिन्यात',
      filterCustom: 'कस्टम श्रेणी',
      tabOverview: 'विहंगावलोकन',
      totalNetRevenue: 'एकूण निव्वळ महसूल',
      totalBillsCount: 'एकूण ऑर्डर्स / बिले',
      avgOrderValue: 'सरासरी बिल मूल्य (AOV)',
      taxCollected: 'गोळा केलेला जीएसटी / कर',
      itemsSold: 'एकूण विकलेले आयटम्स',
      exportPdfBtn: 'निर्यात करा (PDF)',
      exportCsvBtn: 'डाउनलोड करा CSV',
    },
    mobile: {
      tabs: {
        dashboard: 'डॅशबोर्ड',
        tables: 'टेबल्स',
        pos: 'लाईव्ह POS',
        payments: 'पेमेंट',
        settings: 'सेटिंग्ज',
      },
      alerts: {
        confirmSignOut: 'तुम्हाला नक्की साइन आउट करायचे आहे का?',
        languageChanged: 'भाषा मराठीत बदलली गेली',
        kotSuccess: 'KOT स्वयंपाकघरात यशस्वीरित्या पाठवले',
        billSuccess: 'बिल यशस्वीरित्या तयार आणि जमा केले',
        orderSuccess: 'ऑर्डर यशस्वीरित्या नोंदवला गेला',
      },
    },
  },
};

export const UI_TRANSLATIONS: Record<string, { hi: string; mr: string; en?: string }> = {
  'central command': { en: 'Central Command', hi: 'केंद्रीय नियंत्रण', mr: 'केंद्रीय नियंत्रण' },
  'live sync active': { en: 'Live Sync Active', hi: 'लाइव सिंक सक्रिय', mr: 'लाइव्ह सिंक सक्रिय' },
  'central overview': { en: 'Central Overview', hi: 'केंद्रीय विहंगावलोकन', mr: 'केंद्रीय आढावा' },
  'consolidated operational pulse, two-way multi-branch management, and real-time transaction intelligence': { en: 'Consolidated operational pulse, two-way multi-branch management, and real-time transaction intelligence', hi: 'एकीकृत परिचालन गति, द्वि-मार्गी बहु-शाखा प्रबंधन और रीयल-टाइम लेनदेन विश्लेषण', mr: 'एकत्रित ऑपरेशन्स गती, द्वि-मार्गी बहु-शाखा व्यवस्थापन आणि रिअल-टाइम व्यवहार विश्लेषण' },
  'all branches (consolidated view)': { en: 'All Branches (Consolidated View)', hi: 'सभी शाखाएं (एकीकृत दृश्य)', mr: 'सर्व शाखा (एकत्रित दृश्य)' },
  'today\'s chain sales': { en: 'Today\'s Chain Sales', hi: 'आज की कुल शृंखला बिक्री', mr: 'आजची एकूण चेन विक्री' },
  'live streamed': { en: 'Live Streamed', hi: 'लाइव स्ट्रीम', mr: 'लाइव्ह स्ट्रीम' },
  'across customer orders': { en: 'across customer orders', hi: 'ग्राहक ऑर्डर्स के अनुसार', mr: 'ग्राहक ऑर्डर्स नुसार' },
  'total customer orders': { en: 'Total Customer Orders', hi: 'कुल ग्राहक ऑर्डर्स', mr: 'एकूण ग्राहक ऑर्डर्स' },
  'average ticket size': { en: 'average ticket size', hi: 'औसत टिकट आकार', mr: 'सरासरी बिल आकार' },
  'active branch outlets': { en: 'Active Branch Outlets', hi: 'सक्रिय शाखा आउटलेट्स', mr: 'सक्रिय शाखा आउटलेट्स' },
  '100% operational': { en: '100% Operational', hi: '100% चालू', mr: '100% कार्यरत' },
  'deactivated': { en: 'Deactivated', hi: 'निष्क्रिय', mr: 'निष्क्रिय' },
  'multi-branch real-time sync': { en: 'Multi-Branch Real-Time Sync', hi: 'बहु-शाखा रीयल-टाइम सिंक', mr: 'मल्टी-ब्रांच रिअल-टाइम सिंक' },
  'bidirectional': { en: 'Bidirectional', hi: 'द्वि-मार्गी', mr: 'द्वि-मार्गी' },
  '7-day multi-branch revenue velocity': { en: '7-Day Multi-Branch Revenue Velocity', hi: '7-दिवसीय बहु-शाखा राजस्व वेग', mr: '7-दिवसीय बहु-शाखा महसूल वेग' },
  'daily sales trajectory across all cafe outlets (mon to sun)': { en: 'Daily sales trajectory across all cafe outlets (Mon to Sun)', hi: 'सभी कैफे आउटलेट्स की दैनिक बिक्री गति', mr: 'सर्व कॅफे आउटलेट्सची दैनिक विक्री गती' },
  'weekly pace': { en: 'Weekly Pace', hi: 'साप्ताहिक रफ्तार', mr: 'साप्ताहिक वेग' },
  'peak rush hours heatmap': { en: 'Peak Rush Hours Heatmap', hi: 'पीक रश आवर्स हीटमैप', mr: 'पीक गर्दीच्या वेळांचा नकाशा' },
  'hourly footfall distribution across dining shifts': { en: 'Hourly footfall distribution across dining shifts', hi: 'भोजन शिफ्ट के अनुसार प्रति घंटा ग्राहकों की संख्या', mr: 'डाइनिंग शिफ्टनुसार प्रति तास ग्राहकांची संख्या' },
  'staffing insight': { en: 'Staffing Insight', hi: 'स्टाफिंग अंतर्दृष्टि', mr: 'कर्मचारी नियोजन अंतर्दृष्टी' },
  'morning coffee rush': { en: 'Morning Coffee Rush', hi: 'सुबह की कॉफी की भीड़', mr: 'सकाळची कॉफी गर्दी' },
  'lunch & quick meals': { en: 'Lunch & Quick Meals', hi: 'दोपहर का भोजन व त्वरित भोजन', mr: 'दुपारचे जेवण व जलद आहार' },
  'evening bistro snacks': { en: 'Evening Bistro Snacks', hi: 'शाम के बिस्ट्रो स्नैक्स', mr: 'संध्याकाळचे बिस्ट्रो स्नॅक्स' },
  'late chill & desserts': { en: 'Late Chill & Desserts', hi: 'देर रात की ठंडाई व डेसर्ट', mr: 'रात्रीचे डेझर्ट्स व पेय' },
  'centralized branch control': { en: 'Centralized Branch Control', hi: 'केंद्रीकृत शाखा नियंत्रण', mr: 'केंद्रीकृत शाखा नियंत्रण' },
  'connected outlets': { en: 'Connected Outlets', hi: 'जुड़े हुए आउटलेट्स', mr: 'जोडलेले आउटलेट्स' },
  'real-time monitoring and 1-click administrative control over branch operations': { en: 'Real-time monitoring and 1-click administrative control over branch operations', hi: 'शाखा संचालन पर रीयल-टाइम निगरानी और 1-क्लिक नियंत्रण', mr: 'शाखा कामकाजावर रिअल-टाइम देखरेख आणि 1-क्लिक नियंत्रण' },
  'branch settings': { en: 'Branch Settings', hi: 'शाखा सेटिंग्स', mr: 'शाखा सेटिंग्ज' },
  'branch outlet': { en: 'Branch Outlet', hi: 'शाखा आउटलेट', mr: 'शाखा आउटलेट' },
  'code & location': { en: 'Code & Location', hi: 'कोड व स्थान', mr: 'कोड आणि ठिकाण' },
  'branch manager': { en: 'Branch Manager', hi: 'शाखा प्रबंधक', mr: 'शाखा व्यवस्थापक' },
  'operational status': { en: 'Operational Status', hi: 'परिचालन स्थिति', mr: 'कामकाज स्थिती' },
  'admin controls': { en: 'Admin Controls', hi: 'व्यवस्थापक नियंत्रण', mr: 'अ‍ॅडमिन नियंत्रणे' },
  'live chain activity stream': { en: 'Live Chain Activity Stream', hi: 'लाइव शृंखला गतिविधि स्ट्रीम', mr: 'लाइव्ह चेन ॲक्टिव्हिटी स्ट्रीम' },
  'real-time invoices created across all branches': { en: 'Real-time invoices created across all branches', hi: 'सभी शाखाओं में रीयल-टाइम बिल निर्माण', mr: 'सर्व शाखांमध्ये रिअल-टाइम बिले निर्मिती' },
  'view reports': { en: 'View Reports', hi: 'रिपोर्ट देखें', mr: 'अहवाल पहा' },
  'no bills logged yet': { en: 'No Bills Logged Yet', hi: 'अभी तक कोई बिल दर्ज नहीं', mr: 'अद्याप कोणतीही बिले नोंदवली नाहीत' },
  'invoices generated at branches will stream here live.': { en: 'Invoices generated at branches will stream here live.', hi: 'शाखाओं पर उत्पन्न बिल यहाँ लाइव प्रदर्शित होंगे।', mr: 'शाखांवर तयार केलेली बिले येथे लाइव्ह दिसतील.' },
  'top menu performers': { en: 'Top Menu Performers', hi: 'सर्वश्रेष्ठ मेनू व्यंजन', mr: 'अव्वल मेनू आयटम्स' },
  'star items driving chain sales today': { en: 'Star items driving chain sales today', hi: 'आज की बिक्री बढ़ाने वाले प्रमुख आइटम', mr: 'आज विक्री वाढवणारे प्रमुख आयटम्स' },
  'full reports': { en: 'Full Reports', hi: 'पूर्ण रिपोर्ट्स', mr: 'संपूर्ण अहवाल' },
  'no menu items sold yet today': { en: 'No Menu Items Sold Yet Today', hi: 'आज अभी तक कोई मेनू आइटम नहीं बिका', mr: 'आज अद्याप कोणताही मेनू आयटम विकला गेला नाही' },
  'punched items will dynamically appear here in real-time.': { en: 'Punched items will dynamically appear here in real-time.', hi: 'बिल किए गए आइटम यहाँ रीयल-टाइम में दिखेंगे।', mr: 'पंच केलेले आयटम्स येथे रिअल-टाइममध्ये दिसतील.' },
  'want day, week & month exports?': { en: 'Want Day, Week & Month exports?', hi: 'दिन, सप्ताह व माह का निर्यात चाहते हैं?', mr: 'दिवस, आठवडा आणि महिन्याचे रिपोर्ट्स हवेत?' },
  'detailed analytics': { en: 'Detailed Analytics', hi: 'विस्तृत एनालिटिक्स', mr: 'सविस्तर विश्लेषण' },
  'billing & operational performance': { en: 'Billing & Operational Performance', hi: 'बिलिंग एवं परिचालन प्रदर्शन', mr: 'बिलिंग आणि ऑपरेशन्स कामगिरी' },
  'read-only consolidated analytics tracking table turnarounds, ticket sizes, and fulfillment rates': { en: 'Read-only consolidated analytics tracking table turnarounds, ticket sizes, and fulfillment rates', hi: 'टेबल टर्नअराउंड, टिकट आकार और पूर्ति दर पर नज़र रखने वाले एकीकृत एनालिटिक्स', mr: 'टेबल टर्नअराउंड, तिकीट आकार आणि पूर्तता दर ट्रॅक करणारे एकत्रित विश्लेषण' },
  'total bills generated': { en: 'Total Bills Generated', hi: 'कुल जनरेट किए गए बिल', mr: 'एकूण तयार केलेली बिले' },
  'across all active outlets': { en: 'across all active outlets', hi: 'सभी सक्रिय आउटलेट्स में', mr: 'सर्व सक्रिय आउटलेट्समध्ये' },
  'completed orders': { en: 'Completed Orders', hi: 'पूर्ण ऑर्डर्स', mr: 'पूर्ण झालेल्या ऑर्डर्स' },
  'settled & closed tables': { en: 'settled & closed tables', hi: 'निपटाई गई और बंद टेबलें', mr: 'सेटल आणि बंद केलेले टेबल्स' },
  'average bill value': { en: 'Average Bill Value', hi: 'औसत बिल मूल्य', mr: 'सरासरी बिल मूल्य' },
  'aov target': { en: 'AOV Target', hi: 'औसत बिल लक्ष्य', mr: 'सरासरी बिल उद्दिष्ट' },
  'average revenue per bill': { en: 'average revenue per bill', hi: 'प्रति बिल औसत राजस्व', mr: 'प्रति बिल सरासरी महसूल' },
  'live active tables': { en: 'Live Active Tables', hi: 'लाइव सक्रिय टेबलें', mr: 'लाइव्ह सक्रिय टेबल्स' },
  'currently occupied': { en: 'Currently Occupied', hi: 'वर्तमान में व्यस्त', mr: 'सध्या व्यस्त' },
  'real-time dining guests': { en: 'real-time dining guests', hi: 'रीयल-टाइम भोजन अतिथि', mr: 'रिअल-टाइम जेवणारे ग्राहक' },
  'branch operational efficiency': { en: 'Branch Operational Efficiency', hi: 'शाखा परिचालन दक्षता', mr: 'शाखा ऑपरेशन्स कार्यक्षमता' },
  'billed orders count': { en: 'Billed Orders Count', hi: 'बिल किए गए ऑर्डर्स की संख्या', mr: 'बिल केलेल्या ऑर्डर्सची संख्या' },
  'revenue generated': { en: 'Revenue Generated', hi: 'प्राप्त राजस्व', mr: 'मिळालेला महसूल' },
  'fulfillment efficiency': { en: 'Fulfillment Efficiency', hi: 'पूर्ति दक्षता', mr: 'पूर्तता कार्यक्षमता' },
  'optimal': { en: 'Optimal', hi: 'इष्टतम', mr: 'उत्कृष्ट' },
  'gathering operational insights...': { en: 'Gathering operational insights...', hi: 'परिचालन विश्लेषण एकत्रित किया जा रहा है...', mr: 'कामकाज विश्लेषण गोळा करत आहे...' },
  'no operational billing data found.': { en: 'No operational billing data found.', hi: 'कोई परिचालन बिलिंग डेटा नहीं मिला।', mr: 'कोणताही बिलिंग डेटा आढळला नाही.' },
  'branch sales & performance analytics': { en: 'Branch Sales & Performance Analytics', hi: 'शाखा बिक्री और प्रदर्शन विश्लेषण', mr: 'शाखा विक्री आणि कामगिरी विश्लेषण' },
  'comparative invoice revenues, order volumes, and average ticket sizes across outlets': { en: 'Comparative invoice revenues, order volumes, and average ticket sizes across outlets', hi: 'सभी आउटलेट्स में तुलनात्मक बिल राजस्व, ऑर्डर मात्रा और औसत टिकट आकार', mr: 'सर्व आउटलेट्समध्ये तुलनात्मक बिल महसूल, ऑर्डर संख्या आणि सरासरी बिल आकार' },
  'total chain revenue': { en: 'Total Chain Revenue', hi: 'कुल शृंखला राजस्व', mr: 'एकूण चेन महसूल' },
  'total invoiced orders': { en: 'Total Invoiced Orders', hi: 'कुल इनवॉइस ऑर्डर्स', mr: 'एकूण इनव्हॉइस ऑर्डर्स' },
  'billed count': { en: 'Billed count', hi: 'बिल संख्या', mr: 'बिल संख्या' },
  'excl. cancelled orders': { en: 'excl. cancelled orders', hi: 'रद्द ऑर्डर्स को छोड़कर', mr: 'रद्द ऑर्डर्स वगळून' },
  'network benchmark': { en: 'network benchmark', hi: 'नेटवर्क बेंचमार्क', mr: 'नेटवर्क बेंचमार्क' },
  'outlet sales breakdown': { en: 'Outlet Sales Breakdown', hi: 'आउटलेट बिक्री विवरण', mr: 'आउटलेट विक्री तपशील' },
  'branch details': { en: 'Branch Details', hi: 'शाखा विवरण', mr: 'शाखा तपशील' },
  'billed orders': { en: 'Billed Orders', hi: 'बिल किए गए ऑर्डर्स', mr: 'बिल केलेल्या ऑर्डर्स' },
  'gross revenue': { en: 'Gross Revenue', hi: 'सकल राजस्व', mr: 'एकूण महसूल' },
  'revenue share': { en: 'Revenue Share', hi: 'राजस्व हिस्सा', mr: 'महसूल वाटा' },
  'calculating branch sales metrics...': { en: 'Calculating branch sales metrics...', hi: 'शाखा बिक्री मेट्रिक्स की गणना की जा रही है...', mr: 'शाखा विक्री मेट्रिक्सची गणना केली जात आहे...' },
  'no branch sales recorded for the selected period.': { en: 'No branch sales recorded for the selected period.', hi: 'चयनित अवधि के लिए कोई बिक्री दर्ज नहीं।', mr: 'निवडलेल्या कालावधीसाठी कोणतीही विक्री नोंदवलेली नाही.' },
  'profit & loss analysis': { en: 'Profit & Loss Analysis', hi: 'लाभ एवं हानि विश्लेषण', mr: 'नफा आणि तोटा विश्लेषण' },
  'defensible gross profit estimation comparing billed revenues against recorded material purchases': { en: 'Defensible gross profit estimation comparing billed revenues against recorded material purchases', hi: 'दर्ज सामग्री खरीद के मुकाबले बिल किए गए राजस्व की तुलना करके सकल लाभ अनुमान', mr: 'नोंदवलेल्या कच्चा माल खरेदीशी बिल महसूलाची तुलना करून एकूण नफ्याचा अंदाज' },
  'invoiced revenue': { en: 'Invoiced Revenue', hi: 'इनवॉइस राजस्व', mr: 'इनव्हॉइस महसूल' },
  'turnover': { en: 'Turnover', hi: 'टर्नओवर', mr: 'टर्नओव्हर' },
  'recorded purchases': { en: 'Recorded Purchases', hi: 'दर्ज खरीद', mr: 'नोंदवलेली खरेदी' },
  'cogs baseline': { en: 'COGS Baseline', hi: 'सामग्री लागत आधार', mr: 'खरेदी खर्च आधार' },
  'supplier invoices': { en: 'supplier invoices', hi: 'सप्लायर इनवॉइस', mr: 'पुरवठादार इनव्हॉइस' },
  'estimated gross profit': { en: 'Estimated Gross Profit', hi: 'अनुमानित सकल लाभ', mr: 'अंदाजे एकूण नफा' },
  'operating margin': { en: 'Operating Margin', hi: 'परिचालन मार्जिन', mr: 'ऑपरेटिंग मार्जिन' },
  'revenue minus purchases': { en: 'revenue minus purchases', hi: 'राजस्व माइनस खरीद', mr: 'महसूल वजा खरेदी' },
  'gross margin %': { en: 'Gross Margin %', hi: 'सकल मार्जिन %', mr: 'एकूण मार्जिन %' },
  'healthy hospitality margin': { en: 'healthy hospitality margin', hi: 'स्वस्थ हॉस्पिटैलिटी मार्जिन', mr: 'चांगले हॉस्पिटॅलिटी मार्जिन' },
  'branch-by-branch margin breakdown': { en: 'Branch-by-Branch Margin Breakdown', hi: 'शाखावार मार्जिन विवरण', mr: 'शाखानिहाय मार्जिन तपशील' },
  'invoiced sales': { en: 'Invoiced Sales', hi: 'इनवॉइस बिक्री', mr: 'इनव्हॉइस विक्री' },
  'purchases / supplies': { en: 'Purchases / Supplies', hi: 'खरीद / आपूर्तियां', mr: 'खरेदी / पुरवठा' },
  'gross margin': { en: 'Gross Margin', hi: 'सकल मार्जिन', mr: 'एकूण मार्जिन' },
  'profit margin %': { en: 'Profit Margin %', hi: 'लाभ मार्जिन %', mr: 'नफा मार्जिन %' },
  'computing defensible profit calculations...': { en: 'Computing defensible profit calculations...', hi: 'लाभ गणना की जा रही है...', mr: 'नफ्याची गणना केली जात आहे...' },
  'showing': { en: 'Showing', hi: 'दिखाया जा रहा है', mr: 'दाखवत आहे' },
  'entries': { en: 'entries', hi: 'प्रविष्टियाँ', mr: 'नोंदी' },
  'records': { en: 'records', hi: 'रिकॉर्ड', mr: 'रेकॉर्ड्स' },
  'previous page': { en: 'Previous Page', hi: 'पिछला पृष्ठ', mr: 'मागील पान' },
  'next page': { en: 'Next Page', hi: 'अगला पृष्ठ', mr: 'पुढील पान' },
  'search records...': { en: 'Search records...', hi: 'रिकॉर्ड खोजें...', mr: 'रेकॉर्ड्स शोधा...' },
  'no records found': { en: 'No records found', hi: 'कोई रिकॉर्ड नहीं मिला', mr: 'कोणतेही रेकॉर्ड सापडले नाही' },
  'operations & hardware': { en: 'Operations & Hardware', hi: 'परिचालन एवं हार्डवेयर', mr: 'ऑपरेशन्स आणि हार्डवेअर' },
  'system & security': { en: 'System & Security', hi: 'सिस्टम एवं सुरक्षा', mr: 'सिस्टम आणि सुरक्षा' },
  'language & regional': { en: 'Language & Regional', hi: 'भाषा एवं क्षेत्रीय सेटिंग्स', mr: 'भाषा आणि प्रादेशिक' },
  'hardware & thermal printer': { en: 'Hardware & Thermal Printer', hi: 'हार्डवेयर एवं थर्मल प्रिंटर', mr: 'हार्डवेअर आणि थर्मल प्रिंटर' },
  'tables & floor layout': { en: 'Tables & Floor Layout', hi: 'टेबल एवं फ्लोर लेआउट', mr: 'टेबल्स आणि फ्लोअर मांडणी' },
  'pos & register mode': { en: 'POS & Register Mode', hi: 'पीओएस एवं रजिस्टर मोड', mr: 'पीओएस आणि रजिस्टर मोड' },
  'kitchen & order display': { en: 'Kitchen & Order Display', hi: 'किचन एवं ऑर्डर डिस्प्ले', mr: 'किचन आणि ऑर्डर डिस्प्ले' },
  'security & passwords': { en: 'Security & Passwords', hi: 'सुरक्षा एवं पासवर्ड', mr: 'सुरक्षा आणि पासवर्ड' },
  'pricing plans': { en: 'Pricing Plans', hi: 'मूल्य निर्धारण योजनाएं', mr: 'किंमत योजना' },
  'choose the plan that fits your business': { en: 'Choose the plan that fits your business', hi: 'अपने व्यवसाय के अनुकूल योजना चुनें', mr: 'तुमच्या व्यवसायाला अनुकूल अशी योजना निवडा' },
  'yearly': { en: 'Yearly', hi: 'वार्षिक', mr: 'वार्षिक' },
  'save changes': { en: 'Save Changes', hi: 'परिवर्तन सहेजें', mr: 'बदल सेव्ह करा' },
  'settings saved successfully!': { en: 'Settings Saved Successfully!', hi: 'सेटिंग्स सफलतापूर्वक सहेजी गईं!', mr: 'सेटिंग्ज यशस्वीरित्या सेव्ह केल्या!' },
  'brand details, appearance mode, and color theme updated across all screens.': { en: 'Brand details, appearance mode, and color theme updated across all screens.', hi: 'ब्रांड विवरण, उपस्थिति मोड और रंग थीम सभी स्क्रीन पर अपडेट किए गए।', mr: 'ब्रँड तपशील, देखावा मोड आणि रंग थीम सर्व स्क्रीनवर अपडेट झाली.' },
  'cafe profile details': { en: 'Cafe Profile Details', hi: 'कैफे प्रोफ़ाइल विवरण', mr: 'कॅफे प्रोफाइल तपशील' },
  'official brand identity, location, and owner contacts': { en: 'Official brand identity, location, and owner contacts', hi: 'आधिकारिक ब्रांड पहचान, स्थान और मालिक संपर्क', mr: 'अधिकृत ब्रँड ओळख, पत्ता आणि मालकाचा संपर्क' },
  'central master': { en: 'Central Master', hi: 'केंद्रीय मास्टर', mr: 'केंद्रीय मुख्य' },
  'appearance & theme': { en: 'Appearance & Theme', hi: 'उपस्थिति एवं थीम', mr: 'देखावा आणि थीम' },
  'theme mode': { en: 'Theme Mode', hi: 'थीम मोड', mr: 'थीम मोड' },
  'light mode': { en: 'Light Mode', hi: 'लाइट मोड', mr: 'लाइट मोड' },
  'dark mode': { en: 'Dark Mode', hi: 'डार्क मोड', mr: 'डार्क मोड' },
  'system default': { en: 'System Default', hi: 'सिस्टम डिफ़ॉल्ट', mr: 'सिस्टम डीफॉल्ट' },
  'preset palettes': { en: 'Preset Palettes', hi: 'प्रीसेट रंग पैलेट', mr: 'प्रीसेट रंग पॅलेट' },
  'custom accent color': { en: 'Custom Accent Color', hi: 'कस्टम एक्सेंट रंग', mr: 'कस्टम अ‍ॅक्सेंट रंग' },

  // Navigation & Shell
  'dashboard': { hi: 'डैशबोर्ड', mr: 'डॅशबोर्ड' },
  'tables': { hi: 'टेबल्स', mr: 'टेबल्स' },
  'live pos': { hi: 'लाइव POS', mr: 'लाईव्ह POS' },
  'pos': { hi: 'POS', mr: 'POS' },
  'menu & pricing': { hi: 'मेनू और मूल्य', mr: 'मेनू व किंमती' },
  'menu': { hi: 'मेनू', mr: 'मेनू' },
  'kitchen / kot': { hi: 'रसोई / KOT', mr: 'स्वयंपाकघर / KOT' },
  'kitchen': { hi: 'रसोई', mr: 'स्वयंपाकघर' },
  'payments': { hi: 'भुगतान एवं रसीदें', mr: 'पेमेंट आणि पावत्या' },
  'reports & analytics': { hi: 'रिपोर्ट्स और जीएसटी', mr: 'अहवाल व जीएसटी' },
  'reports': { hi: 'रिपोर्ट्स', mr: 'अहवाल' },
  'settings': { hi: 'सेटिंग्स', mr: 'सेटिंग्ज' },
  'admin panel': { hi: 'मालिक एडमिन पैनल', mr: 'मालक ॲडमिन पॅनेल' },
  'multi-branch overview': { hi: 'मल्टी-ब्रांच ओवरव्यू', mr: 'मल्टी-शाखा ओव्हरव्ह्यू' },
  'multi-branch admin': { hi: 'मल्टी-ब्रांच एडमिन', mr: 'मल्टी-शाखा ॲडमिन' },
  'branch management': { hi: 'शाखा प्रबंधन', mr: 'शाखा व्यवस्थापन' },
  'sign out': { hi: 'साइन आउट', mr: 'साइन आउट' },
  'logout': { hi: 'साइन आउट', mr: 'साइन आउट' },
  'are you sure you want to sign out?': { hi: 'क्या आप वाकई साइन आउट करना चाहते हैं?', mr: 'तुम्हाला नक्की साइन आउट करायचे आहे का?' },
  'language': { hi: 'भाषा', mr: 'भाषा' },
  'language & localization': { hi: 'भाषा एवं स्थानीयकरण', mr: 'भाषा व स्थानिकीकरण' },

  // Dashboard Stats & Badges
  'business overview': { hi: 'व्यापार अवलोकन', mr: 'व्यवसाय विहंगावलोकन' },
  'today': { hi: 'आज', mr: 'आज' },
  "today's sales": { hi: 'आज की बिक्री', mr: 'आजची विक्री' },
  "todays sales": { hi: 'आज की बिक्री', mr: 'आजची विक्री' },
  'orders': { hi: 'ऑर्डर्स', mr: 'ऑर्डर' },
  'avg. bill': { hi: 'औसत बिल', mr: 'सरासरी बिल' },
  'avg bill': { hi: 'औसत बिल', mr: 'सरासरी बिल' },
  '/ ticket': { hi: '/ बिल', mr: '/ बिल' },
  'paid': { hi: 'भुगतान हुआ', mr: 'जमा' },
  'total': { hi: 'कुल', mr: 'एकूण' },
  'live floor': { hi: 'लाइव फ्लोर', mr: 'लाईव्ह फ्लोअर' },
  'table occupancy': { hi: 'टेबल ऑक्युपेंसी', mr: 'टेबल वहिवाट' },
  'of': { hi: 'में से', mr: 'पैकी' },
  'occupied': { hi: 'व्यस्त', mr: 'सुरू (भरलेले)' },
  'active': { hi: 'सक्रिय', mr: 'सक्रिय' },
  'quick access': { hi: 'त्वरित मेनू', mr: 'जलद प्रवेश' },
  'sales analytics': { hi: 'बिक्री विश्लेषण', mr: 'विक्री विश्लेषण' },
  'payment breakdown': { hi: 'भुगतान विवरण', mr: 'पेमेंट वर्गीकरण' },
  'top-selling items': { hi: 'शीर्ष बिकने वाले आइटम', mr: 'सर्वाधिक विकले जाणारे आयटम' },
  'top selling items': { hi: 'शीर्ष बिकने वाले आइटम', mr: 'सर्वाधिक विकले जाणारे आयटम' },
  'by units sold': { hi: 'बिक्री संख्यानुसार', mr: 'विक्री संख्येनुसार' },
  'no items sold today yet.': { hi: 'आज अभी तक कोई वस्तु नहीं बिकी।', mr: 'आज अद्याप कोणतीही वस्तू विकली नाही.' },
  'reserve': { hi: 'बुक करें', mr: 'राखीव करा' },
  'reserve table': { hi: 'टेबल बुक करें', mr: 'टेबल राखीव करा' },
  'units': { hi: 'नग', mr: 'नग' },

  // POS & Tables
  'table:': { hi: 'टेबल:', mr: 'टेबल:' },
  'table': { hi: 'टेबल', mr: 'टेबल' },
  'settle bill': { hi: 'बिल जमा करें', mr: 'बिल जमा करा' },
  'no menu items found': { hi: 'कोई मेनू आइटम नहीं मिला', mr: 'कोणताही मेनू आयटम सापडला नाही' },
  'retry loading': { hi: 'पुनः प्रयास करें', mr: 'पुन्हा प्रयत्न करा' },
  'options': { hi: 'विकल्प', mr: 'पर्याय' },
  'custom': { hi: 'कस्टम', mr: 'कस्टम' },
  'items selected': { hi: 'आइटम चुने गए', mr: 'आयटम निवडले' },
  'view order': { hi: 'ऑर्डर देखें', mr: 'ऑर्डर पहा' },
  'grand total:': { hi: 'कुल योग:', mr: 'एकूण रक्कम:' },
  'grand total': { hi: 'कुल योग', mr: 'एकूण रक्कम' },
  'kot dispatched to kitchen': { hi: 'KOT रसोई को भेजा गया', mr: 'KOT स्वयंपाकघरात पाठवले' },
  'print receipt': { hi: 'रसीद प्रिंट करें', mr: 'पावती प्रिंट करा' },
  'send to kitchen (kot)': { hi: 'रसोई को भेजें (KOT)', mr: 'स्वयंपाकघरात पाठवा (KOT)' },
  'send to kitchen': { hi: 'रसोई को भेजें', mr: 'स्वयंपाकघरात पाठवा' },
  'select category': { hi: 'श्रेणी चुनें', mr: 'वर्ग निवडा' },
  'select table': { hi: 'टेबल चुनें', mr: 'टेबल निवडा' },
  'dine-in': { hi: 'डाइन-इन', mr: 'डाईन-इन' },
  'takeaway': { hi: 'टेकअवे', mr: 'पार्सल' },
  'delivery': { hi: 'डिलीवरी', mr: 'डिलिव्हरी' },
  'all': { hi: 'सभी', mr: 'सर्व' },
  'available': { hi: 'उपलब्ध', mr: 'उपलब्ध' },
  'billed': { hi: 'बिल हुआ', mr: 'बिल झालेले' },
  'reserved': { hi: 'आरक्षित', mr: 'राखीव' },
  'cleaning': { hi: 'सफाई जारी', mr: 'स्वच्छता सुरू' },
  'clean table': { hi: 'टेबल साफ करें', mr: 'टेबल स्वच्छ करा' },
  'order now': { hi: 'ऑर्डर लें', mr: 'ऑर्डर घ्या' },
  'cooking': { hi: 'बन रहा है', mr: 'तयार होत आहे' },
  'ready': { hi: 'तैयार', mr: 'तयार' },
  'served': { hi: 'परोसा गया', mr: 'दिले गेले' },
  'mark cooking': { hi: 'कुकिंग शुरू करें', mr: 'तयार करणे सुरू करा' },
  'mark ready': { hi: 'तैयार चिह्नित करें', mr: 'तयार म्हणून नोंदवा' },
  'mark served': { hi: 'परोस दिया गया', mr: 'दिले म्हणून नोंदवा' },

  // Common UI actions
  'save': { hi: 'सुरक्षित करें', mr: 'जतन करा' },
  'cancel': { hi: 'रद्द करें', mr: 'रद्द करा' },
  'delete': { hi: 'हटाएं', mr: 'हटवा' },
  'edit': { hi: 'संपादित करें', mr: 'संपादित करा' },
  'close': { hi: 'बंद करें', mr: 'बंद करा' },
  'refresh': { hi: 'रिफ्रेश', mr: 'रिफ्रेश' },
  'search': { hi: 'खोजें', mr: 'शोधा' },
  'search...': { hi: 'खोजें...', mr: 'शोधा...' },
  'loading...': { hi: 'लोड हो रहा है...', mr: 'लोड होत आहे...' },
  'filter': { hi: 'फ़िल्टर', mr: 'फिल्टर' },
  'confirm': { hi: 'पुष्टि करें', mr: 'पुष्टी करा' },
  'back': { hi: 'वापस', mr: 'मागे' },
  'dismiss': { hi: 'हटाएं', mr: 'बंद करा' },
  'add': { hi: 'जोड़ें', mr: 'जोडा' },
  'print': { hi: 'प्रिंट', mr: 'प्रिंट' },
  'export': { hi: 'निर्यात', mr: 'निर्यात' },
  'export pdf': { hi: 'निर्यात PDF', mr: 'निर्यात PDF' },
  'export csv': { hi: 'डाउनलोड CSV', mr: 'डाउनलोड CSV' },
  'z-report': { hi: 'Z-रिपोर्ट', mr: 'Z-रिपोर्ट' },
  'quick kot': { hi: 'त्वरित KOT', mr: 'जलद KOT' },
  'cash': { hi: 'नकद (Cash)', mr: 'रोख (Cash)' },
  'upi': { hi: 'यूपीआई (UPI)', mr: 'यूपीआय (UPI)' },
  'card': { hi: 'कार्ड (Card)', mr: 'कार्ड (Card)' },
  'wallet': { hi: 'वॉलेट (Wallet)', mr: 'वॉलेट (Wallet)' },
  'due': { hi: 'बाकी / उधार', mr: 'बाकी / उधारी' },
  'customer name': { hi: 'ग्राहक का नाम', mr: 'ग्राहकाचे नाव' },
  'phone number': { hi: 'फ़ोन नंबर', mr: 'फोन नंबर' },
  'notes': { hi: 'टिप्पणी', mr: 'नोंद' },
  'amount': { hi: 'राशि', mr: 'रक्कम' },
  'status': { hi: 'स्थिति', mr: 'स्थिती' },
  'date': { hi: 'दिनांक', mr: 'तारीख' },
  'subtotal': { hi: 'उप-योग', mr: 'उप-एकूण' },
  'tax': { hi: 'कर', mr: 'कर' },
  'discount': { hi: 'छूट', mr: 'सवलत' },
  'change': { hi: 'वापसी', mr: 'बाकी' },

  // Navigation, Drawer, and Headers
  'branch operations': { hi: 'शाखा संचालन', mr: 'शाखा कामकाज' },
  'owner admin panel': { hi: 'मालिक एडमिन पैनल', mr: 'मालक ॲडमिन पॅनेल' },
  'multi-branch central': { hi: 'मल्टी-ब्रांच सेंट्रल', mr: 'मल्टी-ब्रांच सेंट्रल' },
  'bistro pos pro plan': { hi: 'बिस्ट्रो POS प्रो प्लान', mr: 'बिस्ट्रो POS प्रो प्लॅन' },
  'valid till': { hi: 'वैधता', mr: 'वैधता' },
  'valid till : 31 dec 2026': { hi: 'वैधता : 31 दिसं 2026', mr: 'वैधता : 31 डिसें 2026' },
  'upgrade plan': { hi: 'प्लान अपग्रेड करें', mr: 'प्लॅन अपग्रेड करा' },
  'sign in': { hi: 'साइन इन', mr: 'साइन इन' },
  'purchases & orders': { hi: 'खरीद और ऑर्डर', mr: 'खरेदी व ऑर्डर्स' },
  'open reports': { hi: 'रिपोर्ट्स खोलें', mr: 'रिपोर्ट्स उघडा' },
  'select language': { hi: 'भाषा चुनें', mr: 'भाषा निवडा' },
  'language & localization (भाषा)': { hi: 'भाषा एवं स्थानीयकरण', mr: 'भाषा आणि स्थानिकीकरण' },

  // Settings Categories & Tabs
  'business profile': { hi: 'व्यापार प्रोफ़ाइल', mr: 'व्यवसाय प्रोफाईल' },
  'tax & gst schemes': { hi: 'टैक्स एवं जीएसटी योजनाएं', mr: 'टॅक्स आणि जीएसटी योजना' },
  'payment gateways & modes': { hi: 'भुगतान गेटवे व साधन', mr: 'पेमेंट गेटवे व पद्धती' },
  'receipt & bill design': { hi: 'रसीद व बिल डिज़ाइन', mr: 'पावती व बिल डिझाइन' },
  'hardware printers': { hi: 'हार्डवेयर प्रिंटर', mr: 'हार्डवेअर प्रिंटर' },
  'table layout & qr codes': { hi: 'टेबल लेआउट व क्यूआर कोड', mr: 'टेबल लेआउट व क्यूआर कोड' },
  'pos & register controls': { hi: 'POS व रजिस्टर नियंत्रण', mr: 'POS व रजिस्टर नियंत्रण' },
  'order flow & auto-kot': { hi: 'ऑर्डर प्रवाह व ऑटो-KOT', mr: 'ऑर्डर प्रवाह व ऑटो-KOT' },
  'user accounts & roles': { hi: 'उपयोगकर्ता खाते व भूमिकाएं', mr: 'वापरकर्ता खाती व भूमिका' },
  'store profile & identity': { hi: 'स्टोर प्रोफ़ाइल व पहचान', mr: 'स्टोअर प्रोफाईल व ओळख' },
  'billing & compliance': { hi: 'बिलिंग एवं अनुपालन', mr: 'बिलिंग आणि नियम' },
  'hardware & devices': { hi: 'हार्डवेयर एवं उपकरण', mr: 'हार्डवेअर आणि उपकरणे' },
  'floor & dining area': { hi: 'फ्लोर एवं डाइनिंग क्षेत्र', mr: 'फ्लोअर आणि डायनिंग परिसर' },
  'operations & automation': { hi: 'संचालन एवं ऑटोमेशन', mr: 'कामकाज आणि ऑटोमेशन' },
  'security & team': { hi: 'सुरक्षा एवं टीम', mr: 'सुरक्षा आणि टीम' },

  // Reports & Analytics
  'daily sales': { hi: 'दैनिक बिक्री', mr: 'दैनंदिन विक्री' },
  'category': { hi: 'श्रेणी', mr: 'वर्ग' },
  'items': { hi: 'आइटम', mr: 'आयटम' },
  'tax/gst': { hi: 'टैक्स / GST', mr: 'टॅक्स / GST' },
  'gross sales': { hi: 'सकल बिक्री', mr: 'एकूण विक्री' },
  'net sales': { hi: 'शुद्ध बिक्री', mr: 'निव्वळ विक्री' },
  'cash collection': { hi: 'नकद संकलन', mr: 'रोख संकलन' },
  'upi collection': { hi: 'यूपीआई संकलन', mr: 'यूपीआय संकलन' },
  'card collection': { hi: 'कार्ड संकलन', mr: 'कार्ड संकलन' },
  'orders placed': { hi: 'दर्ज ऑर्डर्स', mr: 'नोंदवलेल्या ऑर्डर्स' },

  // Bill, Settle & Modals
  'bill no': { hi: 'बिल संख्या', mr: 'बिल क्रमांक' },
  'tax invoice': { hi: 'टैक्स इनवॉइस', mr: 'टॅक्स इनव्हॉईस' },
  'change due': { hi: 'वापसी राशि', mr: 'परत देय बाकी' },
  'tendered': { hi: 'प्राप्त राशि', mr: 'प्राप्त रक्कम' },
  'total amount': { hi: 'कुल राशि', mr: 'एकूण रक्कम' },
  'payment mode': { hi: 'भुगतान माध्यम', mr: 'पेमेंट पद्धत' },
  'split payment': { hi: 'विभाजित भुगतान', mr: 'विभागून पेमेंट' },
  'quick split': { hi: 'त्वरित विभाजन', mr: 'जलद विभागणी' },
  'confirm & print': { hi: 'पुष्टि करें एवं प्रिंट करें', mr: 'पुष्टी करा आणि प्रिंट करा' },
  'confirm settle': { hi: 'बिल सुरक्षित व जमा करें', mr: 'बिल सुरक्षित व जमा करा' },
  'custom notes': { hi: 'कस्टम टिप्पणी', mr: 'कस्टम नोंद' },
  'modifiers': { hi: 'संशोधक', mr: 'पर्याय/बदल' },
  'add to cart': { hi: 'कार्ट में जोड़ें', mr: 'कार्टमध्ये जोडा' },
  'update item': { hi: 'आइटम अपडेट करें', mr: 'आयटम अपडेट करा' },
  'in stock': { hi: 'स्टॉक में', mr: 'स्टॉकमध्ये' },
  'out of stock': { hi: 'स्टॉक समाप्त', mr: 'स्टॉक संपला' },
  'add dish': { hi: 'नया व्यंजन जोड़ें', mr: 'नवीन डिश जोडा' },
  'add category': { hi: 'नई श्रेणी जोड़ें', mr: 'नवीन वर्ग जोडा' },
  'overview': { hi: 'अवलोकन', mr: 'आढावा' },
  'chain intelligence': { hi: 'चेन इंटेलिजेंस', mr: 'चेन इंटेलिजन्स' },
  'central reports': { hi: 'केंद्रीय रिपोर्ट्स', mr: 'मध्यवर्ती रिपोर्ट्स' },
  'get started': { hi: 'शुरू करें', mr: 'सुरू करा' },
  'username': { hi: 'उपयोगकर्ता नाम', mr: 'वापरकर्ता नाव' },
  'login to bistro pos': { hi: 'बिस्ट्रो POS में लॉगिन करें', mr: 'बिस्ट्रो POS मध्ये लॉगिन करा' },
  'enter your credentials to access terminal': { hi: 'टर्मिनल में प्रवेश के लिए विवरण दर्ज करें', mr: 'टर्मिनल वापरण्यासाठी माहिती प्रविष्ट करा' },
  'reservation': { hi: 'आरक्षण', mr: 'आरक्षण' },
  'all caught up!': { hi: 'सब कुछ अद्यतित है!', mr: 'सर्व कामे पूर्ण!' },
  'return to pos': { hi: 'POS पर वापस जाएं', mr: 'POS कडे परत जा' },
  'free trial': { hi: 'निःशुल्क परीक्षण', mr: 'विनामूल्य चाचणी' },
  'free trial period': { hi: 'निःशुल्क परीक्षण अवधि', mr: 'विनामूल्य चाचणी कालावधी' },
  'days remaining': { hi: 'दिन शेष', mr: 'दिवस शिल्लक' },
  'connected': { hi: 'कनेक्ट किया गया', mr: 'जोडले गेले' },
  'disconnected': { hi: 'डिस्कनेक्ट किया गया', mr: 'डिस्कनेक्ट झाले' },
  'connecting...': { hi: 'कनेक्ट हो रहा है...', mr: 'कनेक्ट होत आहे...' },
  'bluetooth printer': { hi: 'ब्लूटूथ प्रिंटर', mr: 'ब्लूटूथ प्रिंटर' },
  'search printers': { hi: 'प्रिंटर खोजें', mr: 'प्रिंटर शोधा' },
  'test print': { hi: 'टेस्ट प्रिंट', mr: 'टेस्ट प्रिंट' },
  'paper width': { hi: 'पेपर चौड़ाई', mr: 'पेपर रुंदी' },
  '58mm': { hi: '58 मिमी', mr: '58 मिमी' },
  '80mm': { hi: '80 मिमी', mr: '80 मिमी' },
  'manage branches': { hi: 'शाखाएं प्रबंधित करें', mr: 'शाखा व्यवस्थापित करा' },
  'add new branch': { hi: 'नई शाखा जोड़ें', mr: 'नवीन शाखा जोडा' },
  'active branches': { hi: 'सक्रिय शाखाएं', mr: 'सक्रिय शाखा' },
  'thank you for visiting!': { hi: 'पधारने के लिए धन्यवाद!', mr: 'भेट दिल्याबद्दल धन्यवाद!' },
  'please come again': { hi: 'कृपया पुनः पधारें', mr: 'कृपया पुन्हा भेट द्या' },
  'gstin': { hi: 'GSTIN', mr: 'GSTIN' },
  'fssai lic. no.': { hi: 'FSSAI लाइसेंस क्र.', mr: 'FSSAI परवाना क्र.' },
  'date & time': { hi: 'दिनांक व समय', mr: 'तारीख आणि वेळ' },
  'payment status': { hi: 'भुगतान स्थिति', mr: 'पेमेंट स्थिती' },
  'paid via': { hi: 'भुगतान माध्यम', mr: 'पेमेंट पद्धत' },
  'cash tendered': { hi: 'प्राप्त नकद', mr: 'मिळालेली रोख' },
  'change returned': { hi: 'वापसी रकम', mr: 'परत केलेली रक्कम' },
  'cgst': { hi: 'CGST', mr: 'CGST' },
  'sgst': { hi: 'SGST', mr: 'SGST' },
  'vat': { hi: 'VAT', mr: 'VAT' },
  'service charge': { hi: 'सेवा शुल्क', mr: 'सेवा शुल्क' },
  'login to dashboard': { hi: 'डैशबोर्ड में लॉगिन करें', mr: 'डॅशबोर्डमध्ये लॉगिन करा' },
  'authenticating session...': { hi: 'सत्र प्रमाणित हो रहा है...', mr: 'सत्र प्रमाणीकृत होत आहे...' },
  'new user setup': { hi: 'नया उपयोगकर्ता सेटअप', mr: 'नवीन वापरकर्ता सेटअप' },
  'choose workspace industry:': { hi: 'कार्यक्षेत्र उद्योग चुनें:', mr: 'कार्यक्षेत्र उद्योग निवडा:' },
  'choose workspace industry': { hi: 'कार्यक्षेत्र उद्योग चुनें', mr: 'कार्यक्षेत्र उद्योग निवडा' },
  'cafe table pos & orders': { hi: 'कैफे टेबल POS एवं ऑर्डर्स', mr: 'कॅफे टेबल POS आणि ऑर्डर्स' },
  'enter credentials to manage cafe pos, live tables, and quick orders': { hi: 'कैफे POS, लाइव टेबल और त्वरित ऑर्डर प्रबंधित करने के लिए क्रेडेंशियल्स दर्ज करें', mr: 'कॅफे POS, लाइव्ह टेबल्स आणि त्वरित ऑर्डर्स व्यवस्थापित करण्यासाठी माहिती प्रविष्ट करा' },
  'hotel lodging & dining pos': { hi: 'होटल लॉजिंग एवं डाइनिंग POS', mr: 'हॉटेल लॉजिंग आणि डायनिंग POS' },
  'enter credentials to manage hotel guest rooms and dining operations': { hi: 'होटल के कमरों और डाइनिंग कार्यों को प्रबंधित करने के लिए क्रेडेंशियल्स दर्ज करें', mr: 'हॉटेल अतिथी कक्ष आणि डायनिंग ऑपरेशन्स व्यवस्थापित करण्यासाठी माहिती प्रविष्ट करा' },
  'meal passes & tiffin service': { hi: 'भोजन पास एवं टिफिन सेवा', mr: 'जेवण पास आणि टिफिन सेवा' },
  'enter credentials to manage subscriber meal attendance and dining passes': { hi: 'सब्सक्राइबर भोजन उपस्थिति और डाइनिंग पास प्रबंधित करने के लिए विवरण दर्ज करें', mr: 'ग्राहकांची जेवण उपस्थिती आणि डायनिंग पास व्यवस्थापित करण्यासाठी माहिती प्रविष्ट करा' },
  'username, email address, or mobile number': { hi: 'उपयोगकर्ता नाम, ईमेल या मोबाइल नंबर', mr: 'वापरकर्ता नाव, ईमेल किंवा मोबाइल नंबर' },
  'enter your account password': { hi: 'अपने खाते का पासवर्ड दर्ज करें', mr: 'आपल्या खात्याचा पासवर्ड प्रविष्ट करा' },
  'remember login on this computer': { hi: 'इस डिवाइस पर लॉगिन याद रखें', mr: 'या डिव्हाइसवर लॉगिन लक्षात ठेवा' },
  'default credentials: admin / admin': { hi: 'डिफ़ॉल्ट क्रेडेंशियल: admin / admin', mr: 'डिफॉल्ट क्रेडेंशियल्स: admin / admin' },
  'new to ajalkar pos-billing?': { hi: 'अजळकर POS-बिलिंग पर नए हैं? ', mr: 'अजळकर POS-बिलिंगवर नवीन आहात? ' },
  'new to ajalkar pos-billing? ': { hi: 'अजळकर POS-बिलिंग पर नए हैं? ', mr: 'अजळकर POS-बिलिंगवर नवीन आहात? ' },
  'start business registration (4 steps) →': { hi: 'व्यवसाय पंजीकरण शुरू करें (4 चरण) →', mr: 'व्यवसाय नोंदणी सुरू करा (4 पायऱ्या) →' },
  'back to business selection': { hi: 'व्यवसाय चयन पर वापस जाएं', mr: 'व्यवसाय निवडीकडे परत जा' },
  'tap to change': { hi: 'बदलने के लिए टैप करें', mr: 'बदलण्यासाठी टॅप करा' },
  'server ip': { hi: 'सर्वर IP', mr: 'सर्व्हर IP' },
  'configure backend server ip': { hi: 'बैकएंड सर्वर IP कॉन्फ़िगर करें', mr: 'बॅकएंड सर्व्हर IP कॉन्फिगर करा' },
  'enter your computer\'s local wi-fi ip address running the spring boot backend on port 8080.': { hi: 'पोर्ट 8080 पर स्प्रिंग बूट बैकएंड चलाने वाले अपने कंप्यूटर का स्थानीय वाई-फाई आईपी पता दर्ज करें।', mr: 'पोर्ट 8080 वर स्प्रिंग बूट बॅकएंड चालवणाऱ्या आपल्या संगणकाचा स्थानिक वाय-फाय आयपी पत्ता प्रविष्ट करा.' },
  'backend server ip': { hi: 'बैकएंड सर्वर IP', mr: 'बॅकएंड सर्व्हर IP' },
  'save ip address': { hi: 'IP पता सहेजें', mr: 'IP पत्ता जतन करा' },
  'reset password': { hi: 'पासवर्ड रीसेट करें', mr: 'पासवर्ड रीसेट करा' },
  'send recovery': { hi: 'रिकवरी भेजें', mr: 'रिकव्हरी पाठवा' },
  'return to login': { hi: 'लॉगिन पर वापस जाएं', mr: 'लॉगिनकडे परत जा' },
  'instructions sent!': { hi: 'निर्देश भेज दिए गए!', mr: 'सूचना पाठवल्या!' },
  'enter your registered email address or mobile number to receive account recovery instructions.': { hi: 'खाता पुनर्प्राप्ति निर्देश प्राप्त करने के लिए अपना पंजीकृत ईमेल या मोबाइल नंबर दर्ज करें।', mr: 'खाते पुनर्प्राप्ती सूचना मिळविण्यासाठी आपला नोंदणीकृत ईमेल किंवा मोबाइल नंबर प्रविष्ट करा.' },
  'email or mobile number': { hi: 'ईमेल या मोबाइल नंबर', mr: 'ईमेल किंवा मोबाइल नंबर' },
  'workspace': { hi: 'कार्यक्षेत्र', mr: 'कार्यक्षेत्र' },
  'login to': { hi: 'लॉगिन करें -', mr: 'लॉगिन करा -' },
  'choose your business type': { hi: 'अपने व्यवसाय का प्रकार चुनें', mr: 'आपल्या व्यवसायाचा प्रकार निवडा' },
  'step': { hi: 'चरण', mr: 'पायरी' },
  'select plan': { hi: 'प्लान चुनें', mr: 'प्लॅन निवडा' },
  'account setup': { hi: 'खाता सेटअप', mr: 'खाते सेटअप' },
  'business name': { hi: 'व्यवसाय का नाम', mr: 'व्यवसायाचे नाव' },
  'owner name': { hi: 'मालिक का नाम', mr: 'मालकाचे नाव' },
  'owner name (user id)': { hi: 'मालिक का नाम (यूजर आईडी)', mr: 'मालकाचे नाव (युझर आयडी)' },
  'mobile number': { hi: 'मोबाइल नंबर', mr: 'मोबाइल नंबर' },
  'email address': { hi: 'ईमेल पता', mr: 'ईमेल पत्ता' },
  'address': { hi: 'पता', mr: 'पत्ता' },
  'city': { hi: 'शहर', mr: 'शहर' },
  'state': { hi: 'राज्य', mr: 'राज्य' },
  'confirm password': { hi: 'पासवर्ड की पुष्टि करें', mr: 'पासवर्डची पुष्टी करा' },
  'billing cycle': { hi: 'बिलिंग चक्र', mr: 'बिलिंग चक्र' },
  'monthly': { hi: 'मासिक', mr: 'मासिक' },
  'annual (save 20%)': { hi: 'वार्षिक (20% छूट)', mr: 'वार्षिक (20% बचत)' },
  'next step': { hi: 'अगला चरण', mr: 'पुढील पायरी' },
  'complete registration': { hi: 'पंजीकरण पूर्ण करें', mr: 'नोंदणी पूर्ण करा' },
  'already have an account?': { hi: 'क्या आपके पास पहले से खाता है?', mr: 'आधीच खाते आहे का?' },
  'log in here': { hi: 'यहाँ लॉगिन करें', mr: 'येथे लॉगिन करा' },
  'tendered amount': { hi: 'प्राप्त राशि', mr: 'मिळालेली रक्कम' },
  'exact amount': { hi: 'सटीक राशि', mr: 'अचूक रक्कम' },
  'customer phone': { hi: 'ग्राहक फोन', mr: 'ग्राहक फोन' },
  'thermal receipt': { hi: 'थर्मल रसीद', mr: 'थर्मल पावती' },
  'waiter / cashier': { hi: 'वेटर / कैशियर', mr: 'वेटर / कॅशियर' },
  'qty': { hi: 'मात्रा', mr: 'प्रमाण' },
  'rate': { hi: 'दर', mr: 'दर' },
  'round off': { hi: 'राउंड ऑफ', mr: 'राउंड ऑफ' },
  'token no': { hi: 'टोकन क्र.', mr: 'टोकन क्र.' },
  'thank you, please visit again!': { hi: 'धन्यवाद, कृपया पुनः पधारें!', mr: 'धन्यवाद, कृपया पुन्हा भेट द्या!' },
};

export function tr(text: string | null | undefined, targetLang: CafeLanguage = 'English'): string {
  if (!text || typeof text !== 'string') return '';
  if (targetLang === 'English') return text;

  const trimmed = text.trim();
  const lower = trimmed.toLowerCase();

  // 1. Direct match in UI_TRANSLATIONS
  if (UI_TRANSLATIONS[trimmed]) {
    return targetLang === 'Hindi' ? UI_TRANSLATIONS[trimmed].hi : UI_TRANSLATIONS[trimmed].mr;
  }
  if (UI_TRANSLATIONS[lower]) {
    return targetLang === 'Hindi' ? UI_TRANSLATIONS[lower].hi : UI_TRANSLATIONS[lower].mr;
  }

  // 2. Direct match in FOOD_GLOSSARY
  if (FOOD_GLOSSARY[lower]) {
    return targetLang === 'Hindi' ? FOOD_GLOSSARY[lower].hi : FOOD_GLOSSARY[lower].mr;
  }

  // 3. Word replacements
  const words = trimmed.split(/(\s+|,|\.|\/|-|\(|\))/);
  let changed = false;
  const translated = words.map((w) => {
    const clean = w.trim().toLowerCase();
    if (!clean) return w;
    if (UI_TRANSLATIONS[clean]) {
      changed = true;
      return targetLang === 'Hindi' ? UI_TRANSLATIONS[clean].hi : UI_TRANSLATIONS[clean].mr;
    }
    if (WORD_DICT[clean]) {
      changed = true;
      return targetLang === 'Hindi' ? WORD_DICT[clean].hi : WORD_DICT[clean].mr;
    }
    if (FOOD_GLOSSARY[clean]) {
      changed = true;
      return targetLang === 'Hindi' ? FOOD_GLOSSARY[clean].hi : FOOD_GLOSSARY[clean].mr;
    }
    return w;
  });

  return changed ? translated.join('') : text;
}
