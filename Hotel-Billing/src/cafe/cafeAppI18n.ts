import { CafeLanguage } from './cafeSettingsI18n';
import { FOOD_GLOSSARY, WORD_DICT } from './dbTranslate';

export type { CafeLanguage };

export interface CafeAppDictionary {
  [key: string]: any;
  common: {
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
    goodMorning: string;
    goodAfternoon: string;
    goodEvening: string;
    subtitle: string;
    refreshData: string;
    refreshing: string;
    zReportBtn: string;
    reserveTableBtn: string;
    privacyMode: string;
    exitPrivacyMode: string;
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
    todaysSales?: string;
    todaysOrders?: string;
    averageOrderValue?: string;
    pendingKots?: string;
    tableOccupancyRate?: string;
    tableTotal?: string;
    paymentTenderSplit?: string;
  };
  pos: {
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
    posTerminal?: string;
    subtitle?: string;
    inStock?: string;
    soldOut?: string;
    customizable?: string;
    customize?: string;
    sentToKitchen?: string;
    newOrder?: string;
    each?: string;
    roundOff?: string;
    activeOrder?: string;
    reviewAndSettle?: string;
    invoice?: string;
    orderNumber?: string;
    taxableBase?: string;
    cashReceived?: string;
    changeReturn?: string;
    quickCashSettle?: string;
    printCustomerBill?: string;
    seats?: string;
    currentOrder?: string;
    allItems?: string;
  };
  tables: {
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
    addTableBtn: string;
    transferOrderBtn: string;
    searchPlaceholder: string;
    tableCardCapacity: string;
    occupiedSince: string;
    activeBill: string;
    takeOrder: string;
    settleTable: string;
    markClean: string;
    emptyTables: string;
    outOfService?: string;
    seats?: string;
  };
  pricing: {
    title: string;
    subtitle: string;
    monthlyBilling: string;
    annualBilling: string;
    annualDiscountBadge: string;
    starterName: string;
    starterDesc: string;
    starterCta: string;
    proName: string;
    proDesc: string;
    proPopularBadge: string;
    proCta: string;
    enterpriseName: string;
    enterpriseDesc: string;
    enterpriseCta: string;
    monthPeriod: string;
    featuresIncluded: string;
    hotelStarterFeatures: string[];
    hotelProFeatures: string[];
    hotelEnterpriseFeatures: string[];
    cafeStarterFeatures: string[];
    cafeProFeatures: string[];
    cafeEnterpriseFeatures: string[];
  };
  kitchen: {
    title: string;
    subtitle: string;
    soundOn: string;
    soundOff: string;
    allOrders: string;
    dineInOrders: string;
    takeawayOrders: string;
    deliveryOrders: string;
    searchPlaceholder: string;
    activeTicketsCount: string;
    ticketKot: string;
    elapsed: string;
    itemsList: string;
    specialInstructions: string;
    markPreparing: string;
    markReady: string;
    markCompleted: string;
    printSlip: string;
    noPendingOrders: string;
    noPendingOrdersSub: string;
  };
  payments: {
    title: string;
    subtitle: string;
    tabAll: string;
    tabPending: string;
    tabCompleted: string;
    tabFailed: string;
    tabCancelled: string;
    totalCollections: string;
    upiCollections: string;
    cashCollections: string;
    cardCollections: string;
    dueCreditLedger: string;
    searchPlaceholder: string;
    receiptNo: string;
    orderRef: string;
    customerTable: string;
    tenderMethod: string;
    paidAmount: string;
    paymentStatus: string;
    settleBillAction: string;
    printReceiptAction: string;
    noPaymentsFound: string;
  };
  menu: {
    title: string;
    subtitle: string;
    addMenuItem: string;
    refresh: string;
    refreshing: string;
  };
  reports: {
    title: string;
    subtitle: string;
    filterToday: string;
    filterYesterday: string;
    filterLast7Days: string;
    filterThisMonth: string;
    filterCustom: string;
    tabOverview: string;
    tabChannels: string;
    tabTenders: string;
    tabMenu: string;
    tabAudit: string;
    totalNetRevenue: string;
    totalBillsCount: string;
    avgOrderValue: string;
    taxCollected: string;
    itemsSold: string;
    salesVolumeTrend: string;
    salesByChannel: string;
    paymentTenderSplit: string;
    topSellingItems: string;
    detailedOrdersLog: string;
    exportPdfBtn: string;
    exportCsvBtn: string;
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
    dashboard: {
      goodMorning: 'Good Morning',
      goodAfternoon: 'Good Afternoon',
      goodEvening: 'Good Evening',
      subtitle: 'Live dining tables, barista & kitchen KOT tickets, and daily cafe revenue velocity.',
      refreshData: 'Refresh',
      refreshing: 'Refreshing...',
      zReportBtn: 'Z-Report / Shift Close',
      reserveTableBtn: 'Reserve Table',
      privacyMode: 'Privacy Mode (Hide Metrics)',
      exitPrivacyMode: 'Exit Privacy Mode',
      quickKotBtn: '+ Quick KOT',
      openLivePosBtn: 'Open Live POS',
      todayRevenue: "Today's Cafe Revenue",
      floorOccupancy: 'Floor Occupancy',
      openKitchenKots: 'Open Kitchen KOTs',
      starBeverage: 'Star Beverage / Item',
      totalOrders: 'Total Orders Placed',
      procurementSpend: 'Procurement Spend',
      settledTxns: 'settled transactions',
      activeSessions: 'active table sessions',
      pendingTickets: 'orders in preparation',
      topSeller: 'top beverage today',
      floorLayoutTitle: 'Live Floor Table Layout',
      floorLayoutSubtitle: 'Interactive guest sessions, orders & vacancy',
      manageTablesLink: 'Manage All Tables',
      liveKitchenTitle: 'Live Kitchen & Barista Queue',
      liveKitchenSubtitle: 'Real-time orders cooking or pending fulfillment',
      viewAllKotsLink: 'Open Kitchen KDS',
      recentOrdersTitle: 'Recent Completed Orders',
      recentOrdersSubtitle: 'Latest settled dining and takeaway transactions',
      openPosLink: 'Launch Live POS',
      noOrdersYet: 'No completed orders registered today.',
      noKotsYet: 'Kitchen queue is currently empty. All orders fulfilled!',
      orderTypeDineIn: 'Dine-In',
      orderTypeTakeaway: 'Takeaway',
      orderTypeDelivery: 'Delivery',
      tableAvailable: 'Available',
      tableOccupied: 'Occupied',
      tableBilled: 'Billed',
      tableReserved: 'Reserved',
      tableCleaning: 'Cleaning',
      cleanCompleteBtn: 'Mark Cleaned',
      orderNowBtn: 'Take Order',
      settleBillBtn: 'Settle Bill',
      todaySales: "Today's Sales",
      todayOrders: "Today's Orders",
      avgBillValue: 'Average Bill Value',
      pendingKOTs: 'Pending KOTs',
      salesTrend7Days: '7-Day Sales Trend',
      paymentBreakdown: 'Payment Breakdown',
      topSellingItems: 'Top-Selling Items',
      currentTableOccupancy: 'Current Table Occupancy',
      settledPayments: 'Settled Payment',
      viewZReport: 'View Z-Report',
      openPOS: 'Open POS',
      kitchenQueue: 'Kitchen Queue',
      avgPerOrder: 'Avg / Order',
      needsAttention: 'Needs Attention',
      queueCleared: 'Queue Cleared',
      completedCount: 'Completed',
      activeCount: 'Active',
      activeKitchenTicket: 'Active Kitchen Ticket',
      sevenDayTotal: '7-Day Total',
      todaysSales: "Today's Sales",
      todaysOrders: "Today's Orders",
      averageOrderValue: "Average Bill Value",
      pendingKots: "Pending KOTs",
      paymentTenderSplit: "Payment Breakdown",
      tableOccupancyRate: "Current Table Occupancy",
      tableTotal: "Total Tables",

    },
    pos: {
      liveCafePos: 'Live Cafe POS',
      livePosSubtitle: 'One running order can receive multiple KOTs and one shared bill.',
      dineIn: 'Dine-In',
      takeaway: 'Takeaway',
      delivery: 'Delivery',
      searchPlaceholder: 'Search coffee, beverages, pastries...',
      allCategories: 'All Categories',
      cartTitle: 'Order Cart',
      cartEmpty: 'Cart is empty',
      cartEmptySubtitle: 'Click on menu items to begin order',
      tableNumber: 'Table Number',
      selectATable: 'Select Table',
      customerName: 'Customer Name',
      customerPhone: 'Phone Number',
      deliveryAddress: 'Delivery Address',
      baristaNotes: 'Barista / Kitchen Notes',
      quickNoteTags: ['Extra Hot', 'Less Sugar', 'Oat Milk', 'No Ice', 'Spicy', 'Takeaway Cup'],
      subtotal: 'Subtotal',
      gstTax: 'GST / Tax',
      discount: 'Discount',
      grandTotal: 'Grand Total',
      sendKotBtn: 'Send to Kitchen (KOT)',
      sendingKot: 'Sending to Kitchen...',
      settleBillBtn: 'Settle & Print Bill',
      customizeItem: 'Customize Item',
      lineItems: 'Line Items',
      itemAdded: 'Item added to cart',
      clearCart: 'Clear Cart',
      settleModalTitle: 'Bill Settlement & Payment Tender',
      paymentMethod: 'Payment Tender',
      tenderedAmount: 'Tendered Cash (₹)',
      changeDue: 'Change Due (₹)',
      settleConfirmBtn: 'Confirm & Settle Payment',
      printBillBtn: 'Print Tax Invoice',
      officialTaxInvoice: 'Official Tax Invoice',
    },
    tables: {
      title: 'Floor Plan & Table Management',
      subtitle: 'Real-time floor grid, seating occupancy, and customer table sessions',
      allTables: 'All Tables',
      allSections: 'All Sections',
      mainHall: 'Main Hall',
      terrace: 'Terrace Garden',
      acSection: 'AC Lounge',
      privateDining: 'Private Dining',
      balcony: 'Balcony',
      allStatuses: 'All Statuses',
      available: 'Available',
      occupied: 'Occupied',
      billed: 'Billed',
      reserved: 'Reserved',
      cleaning: 'Cleaning',
      addTableBtn: '+ Add Table',
      transferOrderBtn: 'Transfer Table',
      searchPlaceholder: 'Search table # or section...',
      tableCardCapacity: 'Guests',
      occupiedSince: 'Occupied since',
      activeBill: 'Active Bill',
      takeOrder: 'Take Order',
      settleTable: 'Settle Bill',
      markClean: 'Mark Clean',
      emptyTables: 'No tables found matching your filter criteria.',
    },
    pricing: {
      title: 'Hospitality Suite Subscription Plans',
      subtitle: 'Transparent, reliable pricing tailored for cafes, bistros, hotels, and fine-dining.',
      monthlyBilling: 'Monthly Billing',
      annualBilling: 'Annual Billing',
      annualDiscountBadge: 'Save 20%',
      starterName: 'Starter POS',
      starterDesc: 'Ideal for single-counter cafes, food trucks, and small bakeries.',
      starterCta: 'Select Starter Plan',
      proName: 'Professional Cafe',
      proDesc: 'Best for bustling cafes, multi-station bistros, and full-service restaurants.',
      proPopularBadge: 'Most Popular',
      proCta: 'Active Plan (Current)',
      enterpriseName: 'Multi-Outlet Enterprise',
      enterpriseDesc: 'Complete suite for restaurant chains, resort properties, and franchise groups.',
      enterpriseCta: 'Upgrade to Enterprise',
      monthPeriod: '/month',
      featuresIncluded: 'Everything included in this tier:',
      hotelStarterFeatures: [
        'Up to 15 Rooms Management',
        'Front Desk & Guest Directory',
        'Check-in / Check-out Workflow',
        'Universal GST Billing & Invoicing',
        'Daily Occupancy Statistics',
        'Email & Phone Support',
      ],
      hotelProFeatures: [
        'Up to 50 Rooms & Floor Grids',
        'Integrated Room Service Billing',
        'Housekeeping & Maintenance Tracker',
        'Inventory & Linen Stock Deductions',
        'Comprehensive Revenue Reports & KPIs',
        'Multiple Staff User Accounts',
        'Priority 24/7 Support',
      ],
      hotelEnterpriseFeatures: [
        'Unlimited Rooms & Banquet Halls',
        'Multi-Building Floor Layouts',
        'Multi-Tender Advanced Invoicing',
        'Supplier Purchase Ledger & Auto-Reorder',
        'Dedicated Account Manager',
        'Custom Integrations & API Access',
      ],
      cafeStarterFeatures: [
        '1 Cashier / POS Counter Terminal',
        'Up to 12 Dining Tables Grid',
        'Quick Barista KOT Generation',
        'Thermal Receipt & Slip Printing',
        'UPI, Card & Cash Reconciliations',
        'Basic Daily Shift Close Reports',
      ],
      cafeProFeatures: [
        'Unlimited POS Counter Terminals',
        'Multi-Floor Tables & Terrace Sections',
        'Kitchen Display Screen (KDS) Dispatch',
        'Automated GST & Multi-Tender Settlement',
        'Vendor Procurement & Inward GRNs',
        'Detailed Menu Profitability & Hour Velocity',
        'Priority Technical Support',
      ],
      cafeEnterpriseFeatures: [
        'Multi-Outlet & Central Kitchen Network',
        'Warehouse Inventory & Stock Transfers',
        'Centralized Supplier Rate Contracts',
        'Franchise Royalty & Branch Auditing',
        'Custom ERP Integrations & Webhooks',
        'Dedicated 24/7 Account Management',
      ],
    },
    kitchen: {
      title: 'Kitchen Display System (KDS)',
      subtitle: 'Live barista & chef order dispatch, elapsed timers, and fulfillment queue',
      soundOn: 'Chime Sound ON',
      soundOff: 'Chime Sound OFF',
      allOrders: 'All Channels',
      dineInOrders: 'Dine-In',
      takeawayOrders: 'Takeaway',
      deliveryOrders: 'Delivery',
      searchPlaceholder: 'Search KOT #, item, or table...',
      activeTicketsCount: 'Active Orders in Queue',
      ticketKot: 'Ticket',
      elapsed: 'Elapsed',
      itemsList: 'Ordered Items',
      specialInstructions: 'Chef Instructions',
      markPreparing: 'Start Preparing',
      markReady: 'Ready to Serve',
      markCompleted: 'Mark Completed',
      printSlip: 'Print KOT Slip',
      noPendingOrders: 'No pending kitchen tickets',
      noPendingOrdersSub: 'Great job! The kitchen and barista stations are fully caught up.',
    },
    payments: {
      title: 'Payment Collections & Tender Hub',
      subtitle: 'Settle guest bills, reconcile UPI/Card/Cash collections, and track credit ledger',
      tabAll: 'All Transactions',
      tabPending: 'Pending / Due',
      tabCompleted: 'Completed / Paid',
      tabFailed: 'Failed',
      tabCancelled: 'Cancelled',
      totalCollections: "Today's Total Collections",
      upiCollections: 'UPI & QR Collections',
      cashCollections: 'Cash in Register',
      cardCollections: 'Card Transactions',
      dueCreditLedger: 'Outstanding Customer Due',
      searchPlaceholder: 'Search receipt #, table, customer...',
      receiptNo: 'Receipt #',
      orderRef: 'Order Ref',
      customerTable: 'Table / Customer',
      tenderMethod: 'Payment Tender',
      paidAmount: 'Amount Paid',
      paymentStatus: 'Status',
      settleBillAction: 'Record Settlement',
      printReceiptAction: 'Print Slip',
      noPaymentsFound: 'No payment records match the current filter.',
    },
    menu: {
      title: 'Cafe Menu & Catalog Management',
      subtitle: 'Configure menu recipes, categories, selling prices, and live POS item variants & customizations.',
      addMenuItem: 'Add Menu Item',
      refresh: 'Refresh',
      refreshing: 'Refreshing...',
    },
    reports: {
      title: 'Cafe Reports & Analytics',
      subtitle: 'Detailed revenue, order volumes, payment tenders, and menu analytics',
      filterToday: 'Today',
      filterYesterday: 'Yesterday',
      filterLast7Days: 'Last 7 Days',
      filterThisMonth: 'This Month',
      filterCustom: 'Custom Range',
      tabOverview: 'Overview',
      tabChannels: 'Order Channels',
      tabTenders: 'Payment Tenders',
      tabMenu: 'Menu Performance',
      tabAudit: 'Audit Log',
      totalNetRevenue: 'Total Net Revenue',
      totalBillsCount: 'Total Orders / Bills',
      avgOrderValue: 'Average Order Value (AOV)',
      taxCollected: 'GST / Tax Collected',
      itemsSold: 'Total Items Dispensed',
      salesVolumeTrend: 'Sales Volume Trend',
      salesByChannel: 'Dining Channels Breakdown',
      paymentTenderSplit: 'Payment Tender Reconciliation',
      topSellingItems: 'Top Selling Menu Items',
      detailedOrdersLog: 'Detailed Orders & Transactions Log',
      exportPdfBtn: 'Export (PDF)',
      exportCsvBtn: 'Download CSV',
    },
    nav: {
      cafeOverview: 'Cafe Overview',
      floorLayout: 'Floor Table Layout',
      livePos: 'Live POS Billing',
      menuPricing: 'Menu & Pricing',
      kitchenKot: 'Kitchen / KOT',
      payments: 'Payments',
      reportsAnalytics: 'Reports & Analytics',
      settings: 'Settings',
      ownerAdminPanel: 'Owner Admin Panel',
      multiBranchCentral: 'Multi-Branch Central ➔',
      branchOperations: 'Branch Operations',
      hotelOverview: 'Hotel Overview',
      kot: 'KOT',
      billingInvoices: 'Billing / Invoices',
      hotelTables: 'Tables',
      purchase: 'Purchase',
      hotelReports: 'Hotel Reports',
      gstReports: 'GST Reports',
      messDashboard: 'Mess Dashboard',
      plansSubscription: 'Plans & Subscription',
      tiffin: 'Tiffin',
      attendance: 'Attendance',
      weeklyMenu: 'Weekly Menu',
      inventory: 'Inventory',
      suppliers: 'Suppliers',
      adminSuite: 'Admin Suite',
      realTimeSync: 'Real-Time Sync',
      reconnecting: 'Reconnecting...',
      overview: 'Overview',
      branchManagement: 'Branch Management',
      chainIntelligence: 'Reports & Chain Intelligence',
      themeSettings: 'Settings & Theme',
      returnToPos: 'Return to Cafe POS',
      outlet: 'Outlet',
      signOut: 'Sign Out',
      switchLanguage: 'Language',
      notifications: 'Notifications',
      liveSystemEvents: 'Live System Events',
      noAlerts: 'All caught up! No pending alerts.',
      freeTrial: 'Free Trial',
      daysLeft: 'Days Left',
      renew: 'Renew',
      profile: 'Profile',
      switchIndustry: 'Switch Industry',
    },
    auth: {
      welcomeBack: 'Welcome Back',
      signInSubtitle: 'Sign in to access your point of sale and hospitality management',
      emailOrPhone: 'Username, Email Address, or Mobile Number',
      password: 'Password',
      rememberMe: 'Remember login on this computer',
      forgotPassword: 'Forgot Password?',
      loginBtn: 'Login to Dashboard',
      loggingIn: 'Authenticating Session...',
      noAccount: "Don't have an account?",
      signUpLink: 'Create Account',
      chooseIndustry: 'Select Industry',
      createAccount: 'Create Your Account',
      fullName: 'Full Name',
      businessName: 'Business Name',
      confirmPassword: 'Confirm Password',
      alreadyAccount: 'Already have an account?',
      getStarted: 'Get Started',
      selectIndustrySubtitle: 'Select your business type to personalize your experience',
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
        languageChanged: 'Language changed successfully',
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
      grandTotal: 'कुल देय राशि',
      paid: 'भुगतान हुआ',
      due: 'लंबित / बाकी',
      completed: 'पूर्ण',
      pending: 'लंबित',
      cancelled: 'रद्द',
      add: 'जोड़ें',
      reset: 'रीसेट',
      totalItems: 'कुल आइटम',

    },
    dashboard: {
      goodMorning: 'शुभ प्रभात',
      goodAfternoon: 'शुभ दोपहर',
      goodEvening: 'शुभ संध्या',
      subtitle: 'लाइव डाइनिंग टेबल, बरिस्ता एवं किचन KOT टिकट्स और दैनिक कैफे राजस्व की निगरानी।',
      refreshData: 'रिफ्रेश करें',
      refreshing: 'रिफ्रेश हो रहा है...',
      zReportBtn: 'Z-रिपोर्ट / शिफ्ट क्लोज',
      reserveTableBtn: 'टेबल आरक्षित करें',
      privacyMode: 'प्राइवेसी मोड (मेट्रिक्स छिपाएं)',
      exitPrivacyMode: 'प्राइवेसी मोड से बाहर निकलें',
      quickKotBtn: '+ त्वरित KOT',
      openLivePosBtn: 'लाइव POS खोलें',
      todayRevenue: 'आज का कुल कैफे राजस्व',
      floorOccupancy: 'फ्लोर ऑक्यूपेंसी (बैठक)',
      openKitchenKots: 'सक्रिय किचन KOT टिकट्स',
      starBeverage: 'आज का पसंदीदा पेय / आइटम',
      totalOrders: 'आज के कुल ऑर्डर्स',
      procurementSpend: 'खरीद एवं सामग्री व्यय',
      settledTxns: 'सुलझे हुए भुगतान लेन-देन',
      activeSessions: 'सक्रिय टेबल सत्र',
      pendingTickets: 'तैयारी में लगे ऑर्डर्स',
      topSeller: 'आज सर्वाधिक बिका उत्पाद',
      floorLayoutTitle: 'लाइव फ्लोर टेबल लेआउट',
      floorLayoutSubtitle: 'सक्रिय ग्राहक सत्र, टेबल स्थिति एवं बैठक क्षमता',
      manageTablesLink: 'सभी टेबल प्रबंधित करें',
      liveKitchenTitle: 'लाइव किचन एवं बरिस्ता कतार',
      liveKitchenSubtitle: 'तैयारी या वितरण हेतु लंबित तात्कालिक ऑर्डर्स',
      viewAllKotsLink: 'किचन KDS खोलें',
      recentOrdersTitle: 'हाल के पूर्ण ऑर्डर्स',
      recentOrdersSubtitle: 'डाइन-इन एवं टेकअवे के नवीनतम पूर्ण लेन-देन',
      openPosLink: 'लाइव POS शुरू करें',
      noOrdersYet: 'आज अभी तक कोई ऑर्डर पूर्ण नहीं हुआ है।',
      noKotsYet: 'किचन कतार पूरी तरह खाली है। सभी ऑर्डर तैयार हैं!',
      orderTypeDineIn: 'डाइन-इन',
      orderTypeTakeaway: 'टेकअवे (पैक)',
      orderTypeDelivery: 'होम डिलीवरी',
      tableAvailable: 'उपलब्ध',
      tableOccupied: 'व्यस्त / बैठा',
      tableBilled: 'बिल बना',
      tableReserved: 'आरक्षित',
      tableCleaning: 'सफाई जारी',
      cleanCompleteBtn: 'सफाई पूर्ण',
      orderNowBtn: 'ऑर्डर लें',
      settleBillBtn: 'बिल निपटान',
      todaySales: 'आज की बिक्री',
      todayOrders: 'आज के ऑर्डर',
      avgBillValue: 'औसत बिल मूल्य',
      pendingKOTs: 'लंबित KOT',
      salesTrend7Days: '7-दिवसीय बिक्री रुझान',
      paymentBreakdown: 'भुगतान साधन विवरण',
      topSellingItems: 'शीर्ष बिकने वाले आइटम',
      currentTableOccupancy: 'वर्तमान टेबल ऑक्यूपेंसी',
      settledPayments: 'निपटान भुगतान',
      viewZReport: 'Z-रिपोर्ट देखें',
      openPOS: 'पीओएस खोलें',
      kitchenQueue: 'रसोई कतार',
      avgPerOrder: 'औसत / ऑर्डर',
      needsAttention: 'ध्यान देने योग्य',
      queueCleared: 'कतार खाली है',
      completedCount: 'पूर्ण',
      activeCount: 'सक्रिय',
      activeKitchenTicket: 'सक्रिय रसोई टिकट',
      sevenDayTotal: '7-दिन कुल',
    },
    pos: {
      liveCafePos: 'लाइव कैफे पीओएस',
      livePosSubtitle: 'एक चालू ऑर्डर में कई KOT और एक साझा बिल हो सकता है।',
      dineIn: 'डाइन-इन (हॉल)',
      takeaway: 'टेकअवे (पैक)',
      delivery: 'होम डिलीवरी',
      searchPlaceholder: 'कॉफी, पेय, स्नैक्स या मेनू खोजें...',
      allCategories: 'सभी श्रेणियां',
      cartTitle: 'ऑर्डर कार्ट',
      cartEmpty: 'कार्ट अभी खाली है',
      cartEmptySubtitle: 'ऑर्डर शुरू करने हेतु मेनू आइटम पर क्लिक करें',
      tableNumber: 'टेबल संख्या',
      selectATable: 'टेबल चुनें',
      customerName: 'ग्राहक का नाम',
      customerPhone: 'मोबाइल नंबर',
      deliveryAddress: 'डिलीवरी का पता',
      baristaNotes: 'बरिस्ता / किचन विशेष निर्देश',
      quickNoteTags: ['अतिरिक्त गर्म', 'कम चीनी', 'ओट मिल्क', 'बिना बर्फ', 'तीखा', 'टेकअवे कप'],
      subtotal: 'उप-योग (सबटोटल)',
      gstTax: 'जीएसटी / कर (टैक्स)',
      discount: 'छूट (डिस्काउंट)',
      grandTotal: 'कुल देय राशि',
      sendKotBtn: 'किचन को भेजें (KOT)',
      sendingKot: 'किचन को भेजा जा रहा है...',
      settleBillBtn: 'बिल बनाएं एवं भुगतान लें',
      customizeItem: 'आइटम कस्टमाइज़ करें',
      lineItems: 'कुल आइटम',
      itemAdded: 'आइटम कार्ट में जोड़ा गया',
      clearCart: 'कार्ट खाली करें',
      settleModalTitle: 'बिल भुगतान एवं टेंडर निपटान',
      paymentMethod: 'भुगतान माध्यम',
      tenderedAmount: 'प्राप्त नकद राशि (₹)',
      changeDue: 'वापसी देय राशि (₹)',
      settleConfirmBtn: 'भुगतान की पुष्टि एवं निपटान करें',
      printBillBtn: 'टैक्स इनवॉइस प्रिंट करें',
      officialTaxInvoice: 'आधिकारिक टैक्स इनवॉइस',
    },
    tables: {
      title: 'फ्लोर प्लान एवं टेबल प्रबंधन',
      subtitle: 'लाइव बैठक व्यवस्था, टेबल की स्थिति और ग्राहक ऑर्डर्स का आवंटन',
      allTables: 'सभी टेबल्स',
      allSections: 'सभी सेक्शन',
      mainHall: 'मुख्य हॉल',
      terrace: 'टेरेस गार्डन',
      acSection: 'एसी लाउंज',
      privateDining: 'प्राइवेट डाइनिंग',
      balcony: 'बालकनी',
      allStatuses: 'सभी स्थितियां',
      available: 'उपलब्ध',
      occupied: 'व्यस्त',
      billed: 'बिल बना',
      reserved: 'आरक्षित',
      cleaning: 'सफाई जारी',
      addTableBtn: '+ नया टेबल जोड़ें',
      transferOrderBtn: 'टेबल ट्रांसफर करें',
      searchPlaceholder: 'टेबल सं. या सेक्शन खोजें...',
      tableCardCapacity: 'सीटें',
      occupiedSince: 'सत्र शुरू:',
      activeBill: 'चालू बिल',
      takeOrder: 'ऑर्डर लें',
      settleTable: 'बिल भुगतान',
      markClean: 'सफाई पूर्ण करें',
      emptyTables: 'इस फ़िल्टर के तहत कोई टेबल नहीं मिला।',
    },
    pricing: {
      title: 'हॉस्पिटैलिटी सुइट सब्सक्रिप्शन प्लान्स',
      subtitle: 'कैफे, रेस्तरां एवं होटलों के लिए पारदर्शी और भरोसेमंद बिलिंग प्लान्स।',
      monthlyBilling: 'मासिक बिलिंग',
      annualBilling: 'वार्षिक बिलिंग',
      annualDiscountBadge: '20% की छूट',
      starterName: 'स्टार्टर POS',
      starterDesc: 'छोटे कैफे, बेकरी और फूड ट्रक आउटलेट्स के लिए आदर्श।',
      starterCta: 'स्टार्टर प्लान चुनें',
      proName: 'प्रोफेशनल कैफे',
      proDesc: 'व्यस्त कैफे, मल्टी-फ्लोर रेस्तरां और पूर्ण-सेवा प्रतिष्ठानों हेतु।',
      proPopularBadge: 'सर्वाधिक लोकप्रिय',
      proCta: 'सक्रिय प्लान (वर्तमान)',
      enterpriseName: 'मल्टी-आउटलेट एंटरप्राइज',
      enterpriseDesc: 'रेस्तरां चेन, रिसॉर्ट्स एवं फ्रेंचाइजी समूहों के लिए पूर्ण समाधान।',
      enterpriseCta: 'एंटरप्राइज में अपग्रेड करें',
      monthPeriod: '/माह',
      featuresIncluded: 'इस प्लान में शामिल सभी सुविधाएं:',
      hotelStarterFeatures: [
        '15 कमरों तक का प्रबंधन',
        'फ्रंट डेस्क एवं अतिथि निर्देशिका',
        'चेक-इन / चेक-आउट कार्यप्रवाह',
        'यूनिवर्सल जीएसटी बिलिंग एवं इनवॉइस',
        'दैनिक कमरे की ऑक्यूपेंसी आंकड़े',
        'ईमेल एवं फोन सहायता',
      ],
      hotelProFeatures: [
        '50 कमरों तक एवं फ्लोर ग्रिड',
        'एकीकृत रूम सर्विस बिलिंग',
        'हाउसकीपिंग एवं रख-रखाव ट्रैकर',
        'सामग्री एवं लिनेन स्टॉक कटौती',
        'व्यापक राजस्व रिपोर्ट एवं विश्लेषण',
        'एकाधिक स्टाफ यूजर खाते',
        'प्राथमिक 24/7 सहायता',
      ],
      hotelEnterpriseFeatures: [
        'असीमित कमरे एवं बैंक्वेट हॉल',
        'मल्टी-बिल्डिंग फ्लोर लेआउट्स',
        'मल्टी-टेंडर उन्नत इनवॉइसिंग',
        'सप्लायर खरीद लेजर एवं ऑटो-रीऑर्डर',
        'समर्पित अकाउंट मैनेजर',
        'कस्टम इंटीग्रेशन एवं एपीआई एक्सेस',
      ],
      cafeStarterFeatures: [
        '1 कैशियर / POS काउंटर टर्मिनल',
        '12 डाइनिंग टेबल्स तक का ग्रिड',
        'त्वरित बरिस्ता KOT जेनरेशन',
        'थर्मल रसीद एवं स्लिप प्रिंटिंग',
        'UPI, कार्ड एवं नकद समाधान',
        'दैनिक बुनियादी शिफ्ट क्लोज रिपोर्ट',
      ],
      cafeProFeatures: [
        'असीमित POS काउंटर टर्मिनल्स',
        'मल्टी-फ्लोर टेबल एवं टेरेस सेक्शन',
        'किचन डिस्प्ले स्क्रीन (KDS) डिस्पैच',
        'स्वचालित जीएसटी एवं मल्टी-टेंडर निपटान',
        'सप्लायर खरीद एवं माल आवक (GRN)',
        'विस्तृत मेनू लाभप्रदता एवं प्रति-घंटे बिक्री',
        'प्राथमिक तकनीकी सहायता',
      ],
      cafeEnterpriseFeatures: [
        'मल्टी-आउटलेट एवं सेंट्रल किचन नेटवर्क',
        'वेयरहाउस इन्वेंट्री एवं स्टॉक ट्रांसफर',
        'केंद्रीकृत सप्लायर अनुबंध',
        'फ्रेंचाइजी रॉयल्टी एवं शाखा ऑडिटिंग',
        'कस्टम ईआरपी इंटीग्रेशन एवं वेबहुक',
        'समर्पित 24/7 अकाउंट मैनेजमेंट',
      ],
    },
    kitchen: {
      title: 'किचन डिस्प्ले सिस्टम (KDS)',
      subtitle: 'लाइव बरिस्ता एवं शेफ ऑर्डर कतार, टाइमर और पूर्ति स्थिति',
      soundOn: 'ध्वनि अलर्ट चालू',
      soundOff: 'ध्वनि अलर्ट बंद',
      allOrders: 'सभी ऑर्डर्स',
      dineInOrders: 'डाइन-इन',
      takeawayOrders: 'टेकअवे',
      deliveryOrders: 'डिलीवरी',
      searchPlaceholder: 'KOT सं., आइटम या टेबल खोजें...',
      activeTicketsCount: 'किचन कतार में सक्रिय ऑर्डर्स',
      ticketKot: 'टिकट',
      elapsed: 'बीता समय',
      itemsList: 'ऑर्डर किए गए आइटम्स',
      specialInstructions: 'शेफ विशेष निर्देश',
      markPreparing: 'तैयारी शुरू करें',
      markReady: 'परोसने हेतु तैयार',
      markCompleted: 'पूर्ण चिह्नित करें',
      printSlip: 'KOT स्लिप प्रिंट करें',
      noPendingOrders: 'किचन में कोई लंबित टिकट नहीं है',
      noPendingOrdersSub: 'उत्कृष्ट! किचन एवं बरिस्ता काउंटर पर सभी ऑर्डर्स तैयार हैं।',
    },
    payments: {
      title: 'भुगतान संग्रह एवं टेंडर हब',
      subtitle: 'ग्राहक बिलों का निपटान, UPI/कार्ड/नकद समाधान और उधार खाता',
      tabAll: 'सभी लेन-देन',
      tabPending: 'लंबित / देय',
      tabCompleted: 'सफल भुगतान',
      tabFailed: 'विफल',
      tabCancelled: 'रद्द',
      totalCollections: 'आज का कुल संग्रह',
      upiCollections: 'UPI एवं QR संग्रह',
      cashCollections: 'कैश काउंटर संग्रह',
      cardCollections: 'कार्ड लेन-देन',
      dueCreditLedger: 'लंबित ग्राहक उधारी',
      searchPlaceholder: 'रसीद सं., टेबल या ग्राहक खोजें...',
      receiptNo: 'रसीद सं.',
      orderRef: 'ऑर्डर सं.',
      customerTable: 'टेबल / ग्राहक',
      tenderMethod: 'भुगतान माध्यम',
      paidAmount: 'प्राप्त राशि',
      paymentStatus: 'स्थिति',
      settleBillAction: 'भुगतान दर्ज करें',
      printReceiptAction: 'रसीद प्रिंट',
      noPaymentsFound: 'फ़िल्टर के अनुसार कोई भुगतान रिकॉर्ड नहीं मिला।',
    },
    menu: {
      title: 'कैफे मेनू एवं कैटलॉग प्रबंधन',
      subtitle: 'मेनू रेसिपी, श्रेणियां, बिक्री मूल्य और लाइव पीओएस आइटम प्रकार कॉन्फ़िगर करें।',
      addMenuItem: '+ नया मेनू आइटम जोड़ें',
      refresh: 'रिफ्रेश',
      refreshing: 'रिफ्रेश हो रहा है...',
    },
    reports: {
      title: 'कैफे रिपोर्ट एवं विश्लेषण',
      subtitle: 'विस्तृत राजस्व, ऑर्डर संख्या, भुगतान साधन और मेनू विश्लेषण',
      filterToday: 'आज',
      filterYesterday: 'कल',
      filterLast7Days: 'पिछले 7 दिन',
      filterThisMonth: 'इस महीने',
      filterCustom: 'कस्टम रेंज',
      tabOverview: 'विहंगावलोकन',
      tabChannels: 'डाइनिंग चैनल्स',
      tabTenders: 'भुगतान साधन',
      tabMenu: 'मेनू बिक्री',
      tabAudit: 'ऑडिट लॉग',
      totalNetRevenue: 'कुल शुद्ध राजस्व',
      totalBillsCount: 'कुल ऑर्डर / बिल',
      avgOrderValue: 'औसत बिल मूल्य (AOV)',
      taxCollected: 'एकत्रित जीएसटी / कर',
      itemsSold: 'कुल बेचे गए उत्पाद',
      salesVolumeTrend: 'बिक्री रुझान (चार्ट)',
      salesByChannel: 'डाइनिंग चैनल्स विभाजन',
      paymentTenderSplit: 'भुगतान साधन मिलान',
      topSellingItems: 'शीर्ष बिकने वाले मेनू उत्पाद',
      detailedOrdersLog: 'विस्तृत ऑर्डर एवं बिल लॉग',
      exportPdfBtn: 'निर्यात करें (PDF)',
      exportCsvBtn: 'डाउनलोड करें CSV',
    },
    nav: {
      cafeOverview: 'डैशबोर्ड ओवरव्यू',
      floorLayout: 'फ्लोर टेबल लेआउट',
      livePos: 'लाइव बिलिंग (POS)',
      menuPricing: 'मेनू और मूल्य',
      kitchenKot: 'रसोई / KOT',
      payments: 'भुगतान एवं रसीदें',
      reportsAnalytics: 'रिपोर्ट्स और जीएसटी',
      settings: 'सेटिंग्स',
      ownerAdminPanel: 'मालिक एडमिन पैनल',
      multiBranchCentral: 'मल्टी-ब्रांच सेंट्रल ➔',
      branchOperations: 'शाखा संचालन',
      hotelOverview: 'होटल अवलोकन',
      kot: 'रसोई टिकट (KOT)',
      billingInvoices: 'बिलिंग / इनवॉइस',
      hotelTables: 'टेबल्स लेआउट',
      purchase: 'खरीद / पर्चेस',
      hotelReports: 'होटल रिपोर्ट्स',
      gstReports: 'जीएसटी रिपोर्ट्स',
      messDashboard: 'मेस डैशबोर्ड',
      plansSubscription: 'प्लान्स एवं सदस्यता',
      tiffin: 'टिफिन सर्विस',
      attendance: 'दैनिक उपस्थिति',
      weeklyMenu: 'साप्ताहिक मेनू',
      inventory: 'इन्वेंट्री / स्टॉक',
      suppliers: 'आपूर्तिकर्ता (सप्लायर्स)',
      adminSuite: 'एडमिन सुइट',
      realTimeSync: 'रियल-टाइम सिंक',
      reconnecting: 'पुनः कनेक्ट हो रहा है...',
      overview: 'अवलोकन',
      branchManagement: 'शाखा प्रबंधन',
      chainIntelligence: 'रिपोर्ट्स एवं विश्लेषण',
      themeSettings: 'सेटिंग्स एवं थीम',
      returnToPos: 'कैफे POS पर वापस जाएं',
      outlet: 'शाखा',
      signOut: 'साइन आउट',
      switchLanguage: 'भाषा',
      notifications: 'सूचनाएं',
      liveSystemEvents: 'लाइव सिस्टम अलर्ट',
      noAlerts: 'कोई लंबित अलर्ट नहीं है।',
      freeTrial: 'फ्री ट्रायल',
      daysLeft: 'दिन शेष',
      renew: 'नवीनीकरण',
      profile: 'प्रोफ़ाइल',
      switchIndustry: 'उद्योग बदलें',
    },
    auth: {
      welcomeBack: 'वापसी पर स्वागत है',
      signInSubtitle: 'अपने रेस्टोरेंट और कैफे बिलिंग सिस्टम में साइन इन करें',
      emailOrPhone: 'ईमेल या फ़ोन नंबर',
      password: 'पासवर्ड',
      rememberMe: 'मुझे याद रखें',
      forgotPassword: 'पासवर्ड भूल गए?',
      loginBtn: 'साइन इन करें',
      loggingIn: 'साइन इन हो रहा है...',
      noAccount: 'खाता नहीं है?',
      signUpLink: 'नया खाता बनाएं',
      chooseIndustry: 'उद्योग चुनें',
      createAccount: 'अपना नया खाता बनाएं',
      fullName: 'पूरा नाम',
      businessName: 'व्यापार / प्रतिष्ठान का नाम',
      confirmPassword: 'पासवर्ड की पुष्टि करें',
      alreadyAccount: 'पहले से खाता है?',
      getStarted: 'शुरू करें',
      selectIndustrySubtitle: 'अपने व्यवसाय का प्रकार चुनकर सेटअप पूरा करें',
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
        languageChanged: 'भाषा सफलतापूर्वक बदली गई',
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
      confirm: 'खात्री करा',
      exportPdf: 'निर्यात (PDF)',
      exportCsv: 'डाउनलोड CSV',
      realTime: 'थेट / रिअल-टाइम',
      standalone: 'ऑफलाइन मोड',
      offline: 'ऑफलाइन',
      retry: 'पुन्हा प्रयत्न करा',
      yes: 'होय',
      no: 'नाही',
      active: 'सक्रिय',
      inactive: 'निष्क्रिय',
      table: 'टेबल',
      customer: 'ग्राहक',
      phone: 'फोन',
      notes: 'नोंद',
      items: 'आयटम',
      rate: 'दर (₹)',
      qty: 'नग / प्रमाण',
      tax: 'कर / टॅक्स',
      discount: 'सूट',
      subtotal: 'उप-एकूण',
      grandTotal: 'एकूण देय रक्कम',
      paid: 'भरलेले',
      due: 'बाकी',
      completed: 'पूर्ण',
      pending: 'प्रलंबित',
      cancelled: 'रद्द',
      add: 'जोडा',
      reset: 'रीसेट',
      totalItems: 'एकूण आयटम',

    },
    dashboard: {
      goodMorning: 'शुभ सकाळ',
      goodAfternoon: 'शुभ दुपार',
      goodEvening: 'शुभ संध्याकाळ',
      subtitle: 'थेट डायनिंग टेबल्स, बारिस्ता आणि किचन KOT तिकिटे व दैनंदिन कॅफे महसूल.',
      refreshData: 'रिफ्रेश करा',
      refreshing: 'रिफ्रेश होत आहे...',
      zReportBtn: 'Z-रिपोर्ट / शिफ्ट क्लोज',
      reserveTableBtn: 'टेबल आरक्षित करा',
      privacyMode: 'प्रायव्हसी मोड (मेट्रिक्स लपवा)',
      exitPrivacyMode: 'प्रायव्हसी मोडमधून बाहेर पडा',
      quickKotBtn: '+ जलद KOT',
      openLivePosBtn: 'लाइव्ह POS उघडा',
      todayRevenue: 'आजचा एकूण कॅफे महसूल',
      floorOccupancy: 'फ्लोर ऑक्युपन्सी (बैठक)',
      openKitchenKots: 'सक्रिय किचन KOT तिकिटे',
      starBeverage: 'आजचे लोकप्रिय पेय / आयटम',
      totalOrders: 'आजच्या एकूण ऑर्डर्स',
      procurementSpend: 'खरेदी व साहित्य खर्च',
      settledTxns: 'पूर्ण झालेले व्यवहार',
      activeSessions: 'सक्रिय टेबल सत्रे',
      pendingTickets: 'तयारी चालू असलेल्या ऑर्डर्स',
      topSeller: 'आज सर्वाधिक विकलेले उत्पादन',
      floorLayoutTitle: 'थेट फ्लोर टेबल मांडणी',
      floorLayoutSubtitle: 'सक्रिय ग्राहक सत्रे, टेबल स्थिती आणि क्षमता',
      manageTablesLink: 'सर्व टेबल्स व्यवस्थापित करा',
      liveKitchenTitle: 'थेट किचन व बारिस्ता रांग',
      liveKitchenSubtitle: 'तयारी किंवा वितरणासाठी प्रलंबित ऑर्डर्स',
      viewAllKotsLink: 'किचन KDS उघडा',
      recentOrdersTitle: 'नुकत्याच पूर्ण झालेल्या ऑर्डर्स',
      recentOrdersSubtitle: 'डाइन-इन आणि पार्सलचे नवीनतम व्यवहार',
      openPosLink: 'लाइव्ह POS सुरू करा',
      noOrdersYet: 'आज अद्याप कोणतीही ऑर्डर पूर्ण झालेली नाही.',
      noKotsYet: 'किचन रांग रिकामी आहे. सर्व ऑर्डर्स पूर्ण झाल्या आहेत!',
      orderTypeDineIn: 'डाइन-इन',
      orderTypeTakeaway: 'पार्सल (टेकअवे)',
      orderTypeDelivery: 'होम डिलिव्हरी',
      tableAvailable: 'उपलब्ध',
      tableOccupied: 'भरलेले / व्यस्त',
      tableBilled: 'बिल झालेले',
      tableReserved: 'राखीव',
      tableCleaning: 'स्वच्छता चालू',
      cleanCompleteBtn: 'स्वच्छता पूर्ण',
      orderNowBtn: 'ऑर्डर घ्या',
      settleBillBtn: 'बिल पूर्ण करा',
      todaySales: 'आजची विक्री',
      todayOrders: 'आजच्या ऑर्डर्स',
      avgBillValue: 'सरासरी बिल मूल्य',
      pendingKOTs: 'प्रलंबित KOT',
      salesTrend7Days: '७-दिवसीय विक्री कल',
      paymentBreakdown: 'पेमेंट पद्धत तपशील',
      topSellingItems: 'सर्वाधिक विकले जाणारे आयटम्स',
      currentTableOccupancy: 'सध्याची टेबल ऑक्युपन्सी',
      settledPayments: 'पूर्तता झालेले पेमेंट्स',
      viewZReport: 'Z-अहवाल पहा',
      openPOS: 'POS उघडा',
      kitchenQueue: 'किचन रांग',
      avgPerOrder: 'सरासरी / ऑर्डर',
      needsAttention: 'लवकर करा',
      queueCleared: 'सर्व ऑर्डर्स पूर्ण',
      completedCount: 'पूर्ण',
      activeCount: 'सक्रिय',
      activeKitchenTicket: 'सक्रिय किचन तिकीट',
      sevenDayTotal: '७-दिवस एकूण',
    },
    pos: {
      liveCafePos: 'लाईव्ह कॅफे POS',
      livePosSubtitle: 'एका चालू ऑर्डरमध्ये एकाधिक KOT आणि एक सामायिक बिल असू शकते.',
      dineIn: 'डाइन-इन (हॉल)',
      takeaway: 'पार्सल (टेकअवे)',
      delivery: 'होम डिलिव्हरी',
      searchPlaceholder: 'कॉफी, पेये, बेकरी किंवा मेनू शोधा...',
      allCategories: 'सर्व श्रेणी',
      cartTitle: 'ऑर्डर कार्ट',
      cartEmpty: 'कार्ट सध्या रिकामी आहे',
      cartEmptySubtitle: 'ऑर्डर सुरू करण्यासाठी मेनू आयटमवर क्लिक करा',
      tableNumber: 'टेबल क्रमांक',
      selectATable: 'टेबल निवडा',
      customerName: 'ग्राहकाचे नाव',
      customerPhone: 'मोबाईल क्रमांक',
      deliveryAddress: 'डिलिव्हरीचा पत्ता',
      baristaNotes: 'बारिस्ता / किचन विशेष सूचना',
      quickNoteTags: ['जास्त गरम', 'कमी साखर', 'ओट मिल्क', 'बर्फ नको', 'तिखट', 'पार्सल कप'],
      subtotal: 'उप-एकूण (सबटोटल)',
      gstTax: 'जीएसटी / कर (टॅक्स)',
      discount: 'सूट (डिस्काउंट)',
      grandTotal: 'एकूण देय रक्कम',
      sendKotBtn: 'किचनला पाठवा (KOT)',
      sendingKot: 'किचनला पाठवले जात आहे...',
      settleBillBtn: 'बिल तयार करा व पेमेंट घ्या',
      customizeItem: 'आयटम कस्टमाइझ करा',
      lineItems: 'एकूण आयटम्स',
      itemAdded: 'आयटम कार्टमध्ये जोडला',
      clearCart: 'कार्ट रिकामी करा',
      settleModalTitle: 'बिल पूर्तता आणि पेमेंट टेंडर',
      paymentMethod: 'पेमेंट पद्धत',
      tenderedAmount: 'मिळालेली रोख रक्कम (₹)',
      changeDue: 'परत द्यावयाची बाकी (₹)',
      settleConfirmBtn: 'पेमेंटची खात्री करा व पूर्ण करा',
      printBillBtn: 'टॅक्स इनव्हॉइस प्रिंट करा',
      officialTaxInvoice: 'अधिकृत टॅक्स इनव्हॉइस',
    },
    tables: {
      title: 'फ्लोर प्लॅन आणि टेबल व्यवस्थापन',
      subtitle: 'थेट बैठक व्यवस्था, टेबल स्थिती आणि ग्राहक ऑर्डर्सचे वाटप',
      allTables: 'सर्व टेबल्स',
      allSections: 'सर्व विभाग',
      mainHall: 'मुख्य हॉल',
      terrace: 'गच्ची / टेरेस',
      acSection: 'एसी लाउंज',
      privateDining: 'प्रायव्हेट डायनिंग',
      balcony: 'बाल्कनी',
      allStatuses: 'सर्व स्थिती',
      available: 'उपलब्ध',
      occupied: 'भरलेले',
      billed: 'बिल झालेले',
      reserved: 'राखीव',
      cleaning: 'स्वच्छता चालू',
      addTableBtn: '+ नवीन टेबल जोडा',
      transferOrderBtn: 'टेबल ट्रान्सफर करा',
      searchPlaceholder: 'टेबल क्र. किंवा विभाग शोधा...',
      tableCardCapacity: 'आसन',
      occupiedSince: 'सत्र वेळ:',
      activeBill: 'चालू बिल',
      takeOrder: 'ऑर्डर घ्या',
      settleTable: 'बिल पेमेंट',
      markClean: 'स्वच्छता पूर्ण',
      emptyTables: 'या निकषांनुसार कोणतेही टेबल सापडले नाही.',
      outOfService: 'सेवेबाहेर',
      seats: 'जागा',

    },
    pricing: {
      title: 'हॉस्पिटॅलिटी सुइट सबस्क्रिप्शन प्लॅन्स',
      subtitle: 'कॅफे, रेस्टॉरंट आणि हॉटेल्ससाठी पारदर्शक व खात्रीशीर बिलिंग प्लॅन्स.',
      monthlyBilling: 'मासिक बिलिंग',
      annualBilling: 'वार्षिक बिलिंग',
      annualDiscountBadge: '२०% बचत',
      starterName: 'स्टार्टर POS',
      starterDesc: 'लहान कॅफे, बेकरी आणि फूड ट्रक आउटलेट्ससाठी उत्तम.',
      starterCta: 'स्टार्टर प्लॅन निवडा',
      proName: 'प्रोफेशनल कॅफे',
      proDesc: 'व्यस्त कॅफे, बहुमजली रेस्टॉरंट्स आणि पूर्ण सेवा देणाऱ्या केंद्रांसाठी.',
      proPopularBadge: 'सर्वात लोकप्रिय',
      proCta: 'सक्रिय प्लॅन (चालू)',
      enterpriseName: 'मल्टी-आउटलेट एंटरप्राइज',
      enterpriseDesc: 'रेस्टॉरंट चेन्स, रिसॉर्ट्स आणि फ्रँचायझी समूहांसाठी संपूर्ण उपाय.',
      enterpriseCta: 'एंटरप्राइजमध्ये अपग्रेड करा',
      monthPeriod: '/महिना',
      featuresIncluded: 'या प्लॅनमध्ये समाविष्ट सर्व सुविधा:',
      hotelStarterFeatures: [
        '१५ खोल्यांपर्यंत व्यवस्थापन',
        'फ्रंट डेस्क व पाहुण्यांची नोंदवही',
        'चेक-इन / चेक-आउट कार्यप्रवाह',
        'युनिव्हर्सल जीएसटी बिलिंग व इनव्हॉइस',
        'दैनिक रूम ऑक्युपन्सी आकडेवारी',
        'ईमेल आणि फोन सपोर्ट',
      ],
      hotelProFeatures: [
        '५० खोल्यांपर्यंत व फ्लोर ग्रिड',
        'एकत्रित रूम सर्व्हिस बिलिंग',
        'हाऊसकीपिंग व देखभाल ट्रॅकर',
        'साहित्य व तागाचा साठा कपात',
        'तपशीलवार महसूल अहवाल व विश्लेषण',
        'एकाधिक कर्मचारी युझर खाती',
        'प्राधान्य २४/७ सपोर्ट',
      ],
      hotelEnterpriseFeatures: [
        'अमर्याद खोल्या व बँक्वेट हॉल्स',
        'मल्टी-बिल्डिंग फ्लोर लेआउट्स',
        'मल्टी-टेंडर प्रगत इनव्हॉइसिंग',
        'पुरवठादार खरेदी खातेवही व ऑटो-ऑर्डर',
        'समर्पित खाते व्यवस्थापक',
        'सानुकूल इंटिग्रेशन व एपीआय ॲक्सेस',
      ],
      cafeStarterFeatures: [
        '१ कॅशियर / POS काउंटर टर्मिनल',
        '१२ डायनिंग टेबल्सपर्यंत ग्रिड',
        'जलद बारिस्ता KOT निर्मिती',
        'थर्मल पावती व स्लिप प्रिंटिंग',
        'UPI, कार्ड व रोख जुळणी',
        'दैनिक मूलभूत शिफ्ट क्लोज अहवाल',
      ],
      cafeProFeatures: [
        'अमर्याद POS काउंटर टर्मिनल्स',
        'मल्टी-फ्लोर टेबल्स व टेरेस विभाग',
        'किचन डिस्प्ले स्क्रीन (KDS) डिस्पॅच',
        'स्वयंचलित जीएसटी व मल्टी-टेंडर पूर्तता',
        'पुरवठादार खरेदी व आवक पावती (GRN)',
        'तपशीलवार मेनू नफा व तासनिहाय विक्री',
        'प्राधान्य तांत्रिक सपोर्ट',
      ],
      cafeEnterpriseFeatures: [
        'मल्टी-आउटलेट व सेंट्रल किचन नेटवर्क',
        'वेअरहाऊस इन्व्हेंटरी व स्टॉक ट्रान्सफर',
        'केंद्रीकृत पुरवठादार करार',
        'फ्रँचायझी रॉयल्टी व शाखा ऑडिट',
        'कस्टम ईआरपी इंटिग्रेशन व वेबहुक्स',
        'समर्पित २४/७ खाते व्यवस्थापन',
      ],
    },
    kitchen: {
      title: 'किचन डिस्प्ले सिस्टम (KDS)',
      subtitle: 'थेट बारिस्ता व शेफ ऑर्डर रांग, टाइमर आणि पूर्तता स्थिती',
      soundOn: 'आवाज अलर्ट चालू',
      soundOff: 'आवाज अलर्ट बंद',
      allOrders: 'सर्व ऑर्डर्स',
      dineInOrders: 'डाइन-इन',
      takeawayOrders: 'पार्सल',
      deliveryOrders: 'डिलिव्हरी',
      searchPlaceholder: 'KOT क्र., आयटम किंवा टेबल शोधा...',
      activeTicketsCount: 'किचन रांगेतील सक्रिय ऑर्डर्स',
      ticketKot: 'तिकीट',
      elapsed: 'झालेला वेळ',
      itemsList: 'ऑर्डर केलेले आयटम्स',
      specialInstructions: 'शेफ विशेष सूचना',
      markPreparing: 'तयारी सुरू करा',
      markReady: 'सर्व्ह करण्यासाठी तयार',
      markCompleted: 'पूर्ण नोंदवा',
      printSlip: 'KOT स्लिप प्रिंट करा',
      noPendingOrders: 'किचनमध्ये कोणतीही प्रलंबित तिकीट नाही',
      noPendingOrdersSub: 'छान! किचन आणि बारिस्ता काउंटरवरील सर्व ऑर्डर्स पूर्ण झाल्या आहेत.',
    },
    payments: {
      title: 'पेमेंट संकलन आणि टेंडर हब',
      subtitle: 'ग्राहकांच्या बिलांची पूर्तता, UPI/कार्ड/रोख व्यवहार आणि उधारी खाते',
      tabAll: 'सर्व व्यवहार',
      tabPending: 'प्रलंबित / बाकी',
      tabCompleted: 'यशस्वी पेमेंट्स',
      tabFailed: 'अयशस्वी',
      tabCancelled: 'रद्द केलेले',
      totalCollections: 'आजचे एकूण संकलन',
      upiCollections: 'UPI व QR संकलन',
      cashCollections: 'कॅश काउंटर संकलन',
      cardCollections: 'कार्ड व्यवहार',
      dueCreditLedger: 'प्रलंबित ग्राहक उधारी',
      searchPlaceholder: 'पावती क्र., टेबल किंवा ग्राहक शोधा...',
      receiptNo: 'पावती क्र.',
      orderRef: 'ऑर्डर क्र.',
      customerTable: 'टेबल / ग्राहक',
      tenderMethod: 'पेमेंट पद्धत',
      paidAmount: 'मिळालेली रक्कम',
      paymentStatus: 'स्थिती',
      settleBillAction: 'पेमेंट नोंदवा',
      printReceiptAction: 'पावती प्रिंट',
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
      tabChannels: 'ऑर्डर वाहिन्या',
      tabTenders: 'पेमेंट पद्धती',
      tabMenu: 'मेनू कामगिरी',
      tabAudit: 'ऑडिट नोंद',
      totalNetRevenue: 'एकूण निव्वळ महसूल',
      totalBillsCount: 'एकूण ऑर्डर्स / बिले',
      avgOrderValue: 'सरासरी बिल मूल्य (AOV)',
      taxCollected: 'गोळा केलेला जीएसटी / कर',
      itemsSold: 'एकूण विकलेले आयटम्स',
      salesVolumeTrend: 'विक्री कल (चार्ट)',
      salesByChannel: 'डायनिंग चॅनेल्स विभागणी',
      paymentTenderSplit: 'पेमेंट पद्धत जुळणी',
      topSellingItems: 'सर्वाधिक विकले जाणारे मेनू आयटम्स',
      detailedOrdersLog: 'तपशीलवार बिले आणि ऑर्डर नोंद',
      exportPdfBtn: 'निर्यात करा (PDF)',
      exportCsvBtn: 'डाउनलोड करा CSV',
    },
    nav: {
      cafeOverview: 'डॅशबोर्ड ओव्हरव्ह्यू',
      floorLayout: 'फ्लोअर टेबल लेआउट',
      livePos: 'लाईव्ह बिलिंग (POS)',
      menuPricing: 'मेनू व किंमती',
      kitchenKot: 'स्वयंपाकघर / KOT',
      payments: 'पेमेंट आणि पावत्या',
      reportsAnalytics: 'अहवाल व जीएसटी',
      settings: 'सेटिंग्ज',
      ownerAdminPanel: 'मालक ॲडमिन पॅनेल',
      multiBranchCentral: 'मल्टी-शाखा मध्यवर्ती ➔',
      branchOperations: 'शाखा कामकाज',
      hotelOverview: 'हॉटेल विहंगावलोकन',
      kot: 'रसोई तिकीट (KOT)',
      billingInvoices: 'बिलिंग / इनव्हॉइस',
      hotelTables: 'टेबल्स लेआउट',
      purchase: 'खरेदी / पर्चेस',
      hotelReports: 'हॉटेल अहवाल',
      gstReports: 'जीएसटी अहवाल',
      messDashboard: 'मेस डॅशबोर्ड',
      plansSubscription: 'प्लॅन्स व वर्गणी',
      tiffin: 'डबा / टिफिन सेवा',
      attendance: 'दैनिक हजेरी',
      weeklyMenu: 'साप्ताहिक मेनू',
      inventory: 'इन्व्हेंटरी / साठा',
      suppliers: 'पुरवठादार (सप्लायर्स)',
      adminSuite: 'ॲडमिन सुईट',
      realTimeSync: 'रिअल-टाइम सिंक',
      reconnecting: 'पुन्हा कनेक्ट होत आहे...',
      overview: 'विहंगावलोकन',
      branchManagement: 'शाखा व्यवस्थापन',
      chainIntelligence: 'अहवाल व साखळी विश्लेषण',
      themeSettings: 'सेटिंग्ज व थीम',
      returnToPos: 'कॅफे POS वर परत जा',
      outlet: 'शाखा',
      signOut: 'साइन आउट',
      switchLanguage: 'भाषा',
      notifications: 'सूचना',
      liveSystemEvents: 'लाईव्ह सिस्टम सूचना',
      noAlerts: 'कोणतीही प्रलंबित सूचना नाही.',
      freeTrial: 'मोफत चाचणी (Trial)',
      daysLeft: 'दिवस शिल्लक',
      renew: 'नूतनीकरण',
      profile: 'प्रोफाइल',
      switchIndustry: 'उद्योग बदला',
    },
    auth: {
      welcomeBack: 'पुन्हा स्वागत आहे',
      signInSubtitle: 'आपल्या रेस्टॉरंट आणि कॅफे बिलिंग प्रणालीमध्ये साइन इन करा',
      emailOrPhone: 'ईमेल किंवा फोन नंबर',
      password: 'पासवर्ड',
      rememberMe: 'मला लक्षात ठेवा',
      forgotPassword: 'पासवर्ड विसरलात?',
      loginBtn: 'साइन इन करा',
      loggingIn: 'साइन इन होत आहे...',
      noAccount: 'खाते नाही?',
      signUpLink: 'नवीन खाते तयार करा',
      chooseIndustry: 'उद्योग निवडा',
      createAccount: 'आपले नवीन खाते तयार करा',
      fullName: 'पूर्ण नाव',
      businessName: 'व्यवसायाचे / हॉटेलचे नाव',
      confirmPassword: 'पासवर्डची पुष्टी करा',
      alreadyAccount: 'आधीच खाते आहे?',
      getStarted: 'सुरू करा',
      selectIndustrySubtitle: 'आपल्या व्यवसायाचा प्रकार निवडून सुरुवात करा',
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
        languageChanged: 'भाषा यशस्वीरित्या बदलली गेली',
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
  'cafe overview': { hi: 'डैशबोर्ड ओवरव्यू', mr: 'डॅशबोर्ड ओव्हरव्ह्यू' },
  'floor table layout': { hi: 'फ्लोर टेबल लेआउट', mr: 'फ्लोअर टेबल लेआउट' },
  'live pos': { hi: 'लाइव बिलिंग (POS)', mr: 'लाईव्ह बिलिंग (POS)' },
  'live pos billing': { hi: 'लाइव बिलिंग (POS)', mr: 'लाईव्ह बिलिंग (POS)' },
  'menu & pricing': { hi: 'मेनू और मूल्य', mr: 'मेनू व किंमती' },
  'kitchen / kot': { hi: 'रसोई / KOT', mr: 'स्वयंपाकघर / KOT' },
  'kitchen': { hi: 'रसोई', mr: 'स्वयंपाकघर' },
  'payments': { hi: 'भुगतान एवं रसीदें', mr: 'पेमेंट आणि पावत्या' },
  'reports & analytics': { hi: 'रिपोर्ट्स और जीएसटी', mr: 'अहवाल व जीएसटी' },
  'reports': { hi: 'रिपोर्ट्स', mr: 'अहवाल' },
  'settings': { hi: 'सेटिंग्स', mr: 'सेटिंग्ज' },
  'owner admin panel': { hi: 'मालिक एडमिन पैनल', mr: 'मालक ॲडमिन पॅनेल' },
  'multi-branch central': { hi: 'मल्टी-ब्रांच सेंट्रल', mr: 'मल्टी-शाखा मध्यवर्ती' },
  'multi-branch central ➔': { hi: 'मल्टी-ब्रांच सेंट्रल ➔', mr: 'मल्टी-शाखा मध्यवर्ती ➔' },
  'branch operations': { hi: 'शाखा संचालन', mr: 'शाखा कामकाज' },
  'hotel overview': { hi: 'होटल अवलोकन', mr: 'हॉटेल विहंगावलोकन' },
  'kot': { hi: 'रसोई टिकट (KOT)', mr: 'रसोई तिकीट (KOT)' },
  'billing / invoices': { hi: 'बिलिंग / इनवॉइस', mr: 'बिलिंग / इनव्हॉइस' },
  'billing': { hi: 'बिलिंग', mr: 'बिलिंग' },
  'tables': { hi: 'टेबल्स', mr: 'टेबल्स' },
  'purchase': { hi: 'खरीद / पर्चेस', mr: 'खरेदी / पर्चेस' },
  'purchases': { hi: 'खरीद / पर्चेस', mr: 'खरेदी / पर्चेस' },
  'hotel reports': { hi: 'होटल रिपोर्ट्स', mr: 'हॉटेल अहवाल' },
  'gst reports': { hi: 'जीएसटी रिपोर्ट्स', mr: 'जीएसटी अहवाल' },
  'mess dashboard': { hi: 'मेस डैशबोर्ड', mr: 'मेस डॅशबोर्ड' },
  'plans & subscription': { hi: 'प्लान्स एवं सदस्यता', mr: 'प्लॅन्स व वर्गणी' },
  'tiffin': { hi: 'टिफिन सर्विस', mr: 'डबा / टिफिन सेवा' },
  'attendance': { hi: 'दैनिक उपस्थिति', mr: 'दैनिक हजेरी' },
  'weekly menu': { hi: 'साप्ताहिक मेनू', mr: 'साप्ताहिक मेनू' },
  'inventory': { hi: 'इन्वेंट्री / स्टॉक', mr: 'इन्व्हेंटरी / साठा' },
  'suppliers': { hi: 'आपूर्तिकर्ता (सप्लायर्स)', mr: 'पुरवठादार (सप्लायर्स)' },
  'admin suite': { hi: 'एडमिन सुइट', mr: 'ॲडमिन सुईट' },
  'overview': { hi: 'अवलोकन', mr: 'विहंगावलोकन' },
  'branch management': { hi: 'शाखा प्रबंधन', mr: 'शाखा व्यवस्थापन' },
  'reports & chain intelligence': { hi: 'रिपोर्ट्स एवं विश्लेषण', mr: 'अहवाल व साखळी विश्लेषण' },
  'settings & theme': { hi: 'सेटिंग्स एवं थीम', mr: 'सेटिंग्ज व थीम' },
  'return to cafe pos': { hi: 'कैफे POS पर वापस जाएं', mr: 'कॅफे POS वर परत जा' },
  'outlet': { hi: 'शाखा', mr: 'शाखा' },
  'sign out': { hi: 'साइन आउट', mr: 'साइन आउट' },
  'logout': { hi: 'साइन आउट', mr: 'साइन आउट' },
  'notifications': { hi: 'सूचनाएं', mr: 'सूचना' },
  'live system events': { hi: 'लाइव सिस्टम अलर्ट', mr: 'लाईव्ह सिस्टम सूचना' },
  'all caught up! no pending alerts.': { hi: 'कोई लंबित अलर्ट नहीं है।', mr: 'कोणतीही प्रलंबित सूचना नाही.' },
  'free trial': { hi: 'फ्री ट्रायल', mr: 'मोफत चाचणी' },
  'days left': { hi: 'दिन शेष', mr: 'दिवस शिल्लक' },
  'renew': { hi: 'नवीनीकरण', mr: 'नूतनीकरण' },
  'real-time sync': { hi: 'रियल-टाइम सिंक', mr: 'रिअल-टाइम सिंक' },
  'reconnecting...': { hi: 'पुनः कनेक्ट हो रहा है...', mr: 'पुन्हा कनेक्ट होत आहे...' },
  '28 days free trial • 21 days left': { hi: '२८ दिन फ्री ट्रायल • २१ दिन शेष', mr: '२८ दिवस मोफत चाचणी • २१ दिवस शिल्लक' },
  'hotel admin / owner': { hi: 'होटल एडमिन / मालिक', mr: 'हॉटेल ॲडमिन / मालक' },
  'hotel branch pos': { hi: 'होटल शाखा POS', mr: 'हॉटेल शाखा POS' },
  'mess & tiffin': { hi: 'मेस व टिफिन', mr: 'मेस व टिफिन' },
  'boutique café': { hi: 'बुटीक कैफे', mr: 'बुटीक कॅफे' },
  'workspace': { hi: 'कार्यक्षेत्र', mr: 'कार्यक्षेत्र' },
  'bistro pos pro plan': { hi: 'बिस्ट्रो POS प्रो प्लान', mr: 'बिस्ट्रो POS प्रो प्लॅन' },
  'upgrade plan': { hi: 'प्लान अपग्रेड करें', mr: 'प्लॅन अपग्रेड करा' },
  'choose workspace industry:': { hi: 'कार्यक्षेत्र उद्योग चुनें:', mr: 'कार्यक्षेत्र उद्योग निवडा:' },
  'login to': { hi: 'साइन इन करें', mr: 'साइन इन करा' },
  'cafe': { hi: 'कैफे', mr: 'कॅफे' },
  'hotel': { hi: 'होटल', mr: 'हॉटेल' },
  'mess': { hi: 'मेस', mr: 'मेस' },

  // Dashboard Stats & Badges
  'business overview': { hi: 'व्यापार अवलोकन', mr: 'व्यवसाय विहंगावलोकन' },
  'today': { hi: 'आज', mr: 'आज' },
  "today's sales": { hi: 'आज की बिक्री', mr: 'आजची विक्री' },
  "todays sales": { hi: 'आज की बिक्री', mr: 'आजची विक्री' },
  'orders': { hi: 'ऑर्डर्स', mr: 'ऑर्डर' },
  'avg. bill': { hi: 'औसत बिल', mr: 'सरासरी बिल' },
  '/ ticket': { hi: '/ बिल', mr: '/ बिल' },
  'live floor': { hi: 'लाइव फ्लोर', mr: 'लाईव्ह फ्लोअर' },
  'table occupancy': { hi: 'टेबल ऑक्युपेंसी', mr: 'टेबल वहिवाट' },
  'quick access': { hi: 'त्वरित मेनू', mr: 'जलद प्रवेश' },
  'sales analytics': { hi: 'बिक्री विश्लेषण', mr: 'विक्री विश्लेषण' },
  'payment breakdown': { hi: 'भुगतान विवरण', mr: 'पेमेंट वर्गीकरण' },
  'top-selling items': { hi: 'शीर्ष बिकने वाले आइटम', mr: 'सर्वाधिक विकले जाणारे आयटम' },
  'top selling items': { hi: 'शीर्ष बिकने वाले आइटम', mr: 'सर्वाधिक विकले जाणारे आयटम' },
  'by units sold': { hi: 'बिक्री संख्यानुसार', mr: 'विक्री संख्येनुसार' },
  'no items sold today yet.': { hi: 'आज अभी तक कोई वस्तु नहीं बिकी।', mr: 'आज अद्याप कोणतीही वस्तू विकली नाही.' },
  '7-day sales trend': { hi: '७ दिनों की बिक्री का रुझान', mr: 'मागील ७ दिवसांचा विक्री कल' },
  '7-day total': { hi: '७ दिनों का कुल योग', mr: '७ दिवसांची एकूण रक्कम' },
  'active kitchen tickets': { hi: 'सक्रिय रसोई टिकट', mr: 'सक्रिय स्वयंपाकघर तिकीट' },
  'needs attention': { hi: 'ध्यान देने की आवश्यकता', mr: 'लक्ष देणे आवश्यक' },
  'queue cleared': { hi: 'कतार खाली है', mr: 'कतार पूर्ण रिकामी आहे' },

  // Common UI words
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
  'all': { hi: 'सभी', mr: 'सर्व' },
  'status': { hi: 'स्थिति', mr: 'स्थिती' },
  'actions': { hi: 'कार्रवाई', mr: 'कृती' },
  'view': { hi: 'देखें', mr: 'पहा' },
  'print': { hi: 'प्रिंट करें', mr: 'प्रिंट करा' },
  'date': { hi: 'दिनांक', mr: 'तारीख' },
  'time': { hi: 'समय', mr: 'वेळ' },
  'total': { hi: 'कुल', mr: 'एकूण' },
  'amount': { hi: 'राशि', mr: 'रक्कम' },
  'back': { hi: 'वापस', mr: 'मागे' },
  'confirm': { hi: 'पुष्टि करें', mr: 'पुष्टी करा' },
  'retry': { hi: 'पुनः प्रयास करें', mr: 'पुन्हा प्रयत्न करा' },
  'table': { hi: 'टेबल', mr: 'टेबल' },
  'customer': { hi: 'ग्राहक', mr: 'ग्राहक' },
  'phone': { hi: 'फ़ोन', mr: 'फोन' },
  'notes': { hi: 'टिप्पणी', mr: 'नोंद' },
  'items': { hi: 'आइटम्स', mr: 'आयटम्स' },
  'rate': { hi: 'दर', mr: 'दर' },
  'qty': { hi: 'मात्रा', mr: 'नग' },
  'tax': { hi: 'कर', mr: 'कर' },
  'discount': { hi: 'छूट', mr: 'सवलत' },
  'subtotal': { hi: 'उप-योग', mr: 'उप-एकूण' },
  'grand total': { hi: 'कुल योग', mr: 'एकूण रक्कम' },
  'grand total:': { hi: 'कुल योग:', mr: 'एकूण रक्कम:' },
  'paid': { hi: 'भुगतान हुआ', mr: 'जमा झाले' },
  'due': { hi: 'बकाया', mr: 'उधारी' },
  'completed': { hi: 'पूर्ण', mr: 'पूर्ण' },
  'pending': { hi: 'लंबित', mr: 'प्रलंबित' },
  'cancelled': { hi: 'रद्द', mr: 'रद्द' },
  'add': { hi: 'जोड़ें', mr: 'जोडा' },
  'reset': { hi: 'रीसेट', mr: 'रीसेट' },
  'active': { hi: 'सक्रिय', mr: 'सक्रिय' },
  'inactive': { hi: 'निष्क्रिय', mr: 'निष्क्रिय' },

  // POS & Tables
  'table:': { hi: 'टेबल:', mr: 'टेबल:' },
  'settle bill': { hi: 'बिल जमा करें', mr: 'बिल जमा करा' },
  'no menu items found': { hi: 'कोई मेनू आइटम नहीं मिला', mr: 'कोणताही मेनू आयटम सापडला नाही' },
  'retry loading': { hi: 'पुनः प्रयास करें', mr: 'पुन्हा प्रयत्न करा' },
  'options': { hi: 'विकल्प', mr: 'पर्याय' },
  'custom': { hi: 'कस्टम', mr: 'कस्टम' },
  'items selected': { hi: 'आइटम चुने गए', mr: 'आयटम निवडले' },
  'view order': { hi: 'ऑर्डर देखें', mr: 'ऑर्डर पहा' },
  'kot dispatched to kitchen': { hi: 'KOT रसोई को भेजा गया', mr: 'KOT स्वयंपाकघरात पाठवले' },
  'print receipt': { hi: 'रसीद प्रिंट करें', mr: 'पावती प्रिंट करा' },
  'send to kitchen (kot)': { hi: 'रसोई को भेजें (KOT)', mr: 'स्वयंपाकघरात पाठवा (KOT)' },
  'select category': { hi: 'श्रेणी चुनें', mr: 'वर्ग निवडा' },
  'select table': { hi: 'टेबल चुनें', mr: 'टेबल निवडा' },
  'reserve table': { hi: 'टेबल बुक करें', mr: 'टेबल राखीव करा' },
  'reserve': { hi: 'बुक करें', mr: 'राखीव करा' },
  'z-report': { hi: 'Z-रिपोर्ट', mr: 'Z-रिपोर्ट' },
  'quick kot': { hi: 'त्वरित KOT', mr: 'जलद KOT' },
  'clean complete': { hi: 'सफाई पूर्ण', mr: 'स्वच्छता पूर्ण' },
  'order now': { hi: 'ऑर्डर लें', mr: 'ऑर्डर करा' },
  'dine-in': { hi: 'डाइन-इन', mr: 'डाईन-इन' },
  'takeaway': { hi: 'टेकअवे', mr: 'पार्सल' },
  'delivery': { hi: 'डिलीवरी', mr: 'डिलिव्हरी' },
  'available': { hi: 'उपलब्ध', mr: 'उपलब्ध' },
  'occupied': { hi: 'व्यस्त', mr: 'सुरू (भरलेले)' },
  'billed': { hi: 'बिल हुआ', mr: 'बिल झालेले' },
  'reserved': { hi: 'आरक्षित', mr: 'राखीव' },
  'cleaning': { hi: 'सफाई जारी', mr: 'स्वच्छता सुरू' },
  'cooking': { hi: 'बन रहा है', mr: 'तयार होत आहे' },
  'ready': { hi: 'तैयार', mr: 'तयार' },
  'served': { hi: 'परोसा गया', mr: 'दिले गेले' },
  'mark cooking': { hi: 'कुकिंग शुरू करें', mr: 'तयार करणे सुरू करा' },
  'mark ready': { hi: 'तैयार चिह्नित करें', mr: 'तयार म्हणून नोंदवा' },
  'mark served': { hi: 'परोस दिया गया', mr: 'दिले म्हणून नोंदवा' },

  // Payments
  'cash': { hi: 'नकद (Cash)', mr: 'रोख (Cash)' },
  'upi': { hi: 'यूपीआई (UPI)', mr: 'यूपीआय (UPI)' },
  'card': { hi: 'कार्ड (Card)', mr: 'कार्ड (Card)' },
  'wallet': { hi: 'वॉलेट (Wallet)', mr: 'वॉलेट (Wallet)' },
  'net banking': { hi: 'नेट बैंकिंग', mr: 'नेट बँकिंग' },
  'settled': { hi: 'जमा / पूर्ण', mr: 'जमा / पूर्ण' },
  'unsettled': { hi: 'अदत्त', mr: 'प्रलंबित' },

  // Auth & General
  'sign in': { hi: 'साइन इन करें', mr: 'साइन इन करा' },
  'sign up': { hi: 'साइन अप करें', mr: 'साइन अप करा' },
  'create account': { hi: 'नया खाता बनाएं', mr: 'नवीन खाते तयार करा' },
  'welcome back': { hi: 'वापसी पर स्वागत है', mr: 'पुन्हा स्वागत आहे' },
  'password': { hi: 'पासवर्ड', mr: 'पासवर्ड' },
  'remember me': { hi: 'मुझे याद रखें', mr: 'मला लक्षात ठेवा' },
  'forgot password?': { hi: 'पासवर्ड भूल गए?', mr: 'पासवर्ड विसरलात?' },
  "don't have an account?": { hi: 'खाता नहीं है?', mr: 'खाते नाही?' },
  'already have an account?': { hi: 'पहले से खाता है?', mr: 'आधीच खाते आहे?' },
  'language': { hi: 'भाषा', mr: 'भाषा' },
  'switch language': { hi: 'भाषा बदलें', mr: 'भाषा बदला' },
  'interface language': { hi: 'इंटरफेस भाषा', mr: 'इंटरफेस भाषा' },

  // Navigation, Drawer, and Headers
  'valid till': { hi: 'वैधता', mr: 'वैधता' },
  'valid till : 31 dec 2026': { hi: 'वैधता : 31 दिसं 2026', mr: 'वैधता : 31 डिसें 2026' },
  'are you sure you want to sign out?': { hi: 'क्या आप साइन आउट करना चाहते हैं?', mr: 'तुम्हाला नक्की साइन आउट करायचे आहे का?' },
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
  'chain intelligence': { hi: 'चेन इंटेलिजेंस', mr: 'चेन इंटेलिजन्स' },
  'central reports': { hi: 'केंद्रीय रिपोर्ट्स', mr: 'मध्यवर्ती रिपोर्ट्स' },
  'get started': { hi: 'शुरू करें', mr: 'सुरू करा' },
  'username': { hi: 'उपयोगकर्ता नाम', mr: 'वापरकर्ता नाव' },
  'login to bistro pos': { hi: 'बिस्ट्रो POS में लॉगिन करें', mr: 'बिस्ट्रो POS मध्ये लॉगिन करा' },
  'enter your credentials to access terminal': { hi: 'टर्मिनल में प्रवेश के लिए विवरण दर्ज करें', mr: 'टर्मिनल वापरण्यासाठी माहिती प्रविष्ट करा' },
  'reservation': { hi: 'आरक्षण', mr: 'आरक्षण' },
  'all caught up!': { hi: 'सब कुछ अद्यतित है!', mr: 'सर्व कामे पूर्ण!' },
  'return to pos': { hi: 'POS पर वापस जाएं', mr: 'POS कडे परत जा' },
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
  'start business registration (3 steps) →': { hi: 'व्यवसाय पंजीकरण शुरू करें (3 चरण) →', mr: 'व्यवसाय नोंदणी सुरू करा (3 पायऱ्या) →' },
  'start business registration (4 steps) →': { hi: 'व्यवसाय पंजीकरण शुरू करें (3 चरण) →', mr: 'व्यवसाय नोंदणी सुरू करा (3 पायऱ्या) →' },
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
  'log in here': { hi: 'यहाँ लॉगिन करें', mr: 'येथे लॉगिन करा' },
  'tendered amount': { hi: 'प्राप्त राशि', mr: 'मिळालेली रक्कम' },
  'exact amount': { hi: 'सटीक राशि', mr: 'अचूक रक्कम' },
  'customer phone': { hi: 'ग्राहक फोन', mr: 'ग्राहक फोन' },
  'thermal receipt': { hi: 'थर्मल रसीद', mr: 'थर्मल पावती' },
  'waiter / cashier': { hi: 'वेटर / कैशियर', mr: 'वेटर / कॅशियर' },
  'round off': { hi: 'राउंड ऑफ', mr: 'राउंड ऑफ' },
  'token no': { hi: 'टोकन क्र.', mr: 'टोकन क्र.' },
  'thank you, please visit again!': { hi: 'धन्यवाद, कृपया पुनः पधारें!', mr: 'धन्यवाद, कृपया पुन्हा भेट द्या!' },

};

/**
 * Universal synchronous translation helper for UI strings.
 * Checks dictionary -> glossary -> word replacement.
 */
export function tr(text: string | null | undefined, targetLang: CafeLanguage = 'English'): string {
  if (!text || typeof text !== 'string') return '';
  if (targetLang === 'English') return text;

  const trimmed = text.trim();
  const lower = trimmed.toLowerCase();

  // 1. Direct exact or lower match in UI_TRANSLATIONS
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

