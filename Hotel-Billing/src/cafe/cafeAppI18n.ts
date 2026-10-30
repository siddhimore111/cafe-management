<<<<<<< HEAD
import { CafeLanguage } from './cafeSettingsI18n';

export type { CafeLanguage };

export interface CafeAppDictionary {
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
    procurementTitle: string;
    procurementSubtitle: string;
    purchaseHubLink: string;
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
    todaysSales?: string;
    todaysOrders?: string;
    averageOrderValue?: string;
    pendingKots?: string;
    salesTrend7Days?: string;
    paymentTenderSplit?: string;
    topSellingItems?: string;
    tableOccupancyRate?: string;
    tableTotal?: string;
  };
  pos: {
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
  purchase: {
    title: string;
    subtitle: string;
    filterToday: string;
    filterYesterday: string;
    filterLast7Days: string;
    filterThisMonth: string;
    filterAllTime: string;
    filterCustom: string;
    tabOverview: string;
    tabOrders: string;
    tabHistory: string;
    tabGrn: string;
    tabInvoices: string;
    tabReturns: string;
    tabSuppliers: string;
    tabReports: string;
    totalPurchases: string;
    periodSpend: string;
    pendingPOs: string;
    inwardGrns: string;
    outstandingLiabilities: string;
    syncBtn: string;
    exportAuditBtn: string;
    newPoBtn: string;
    newGrnBtn: string;
    inwardGrnBtn?: string;
    noRecordsFound: string;
    switchToMonth: string;
    viewAllTime: string;
  };
  reports: {
    title: string;
    subtitle: string;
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
      procurementTitle: 'Procurement & Purchase Status',
      procurementSubtitle: 'Vendor inventory supplies, inward GRNs and invoices',
      purchaseHubLink: 'Purchase Hub',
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
      todaysSales: "Today's Sales",
      todaysOrders: "Today's Orders",
      averageOrderValue: "Average Bill Value",
      pendingKots: "Pending KOTs",
      salesTrend7Days: "7-Day Sales Trend",
      paymentTenderSplit: "Payment Breakdown",
      topSellingItems: "Top-Selling Items",
      tableOccupancyRate: "Current Table Occupancy",
      tableTotal: "Total Tables",
    },
    pos: {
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
      posTerminal: 'Live Cafe POS',
      subtitle: 'Fast order billing, instant KOT dispatch & settlements',
      inStock: 'In Stock',
      soldOut: 'Sold Out',
      customizable: 'Customizable',
      customize: 'Custom',
      sentToKitchen: 'Sent to Kitchen',
      newOrder: 'New Order',
      each: 'each',
      roundOff: 'Round Off',
      activeOrder: 'Active Order',
      reviewAndSettle: 'Review & Settle',
      invoice: 'Invoice',
      orderNumber: 'Order',
      taxableBase: 'Net Taxable Base',
      cashReceived: 'Cash Received',
      changeReturn: 'Change Return',
      quickCashSettle: 'Quick Cash Settle',
      printCustomerBill: 'Print Customer Bill',
      seats: 'Seats',
      currentOrder: 'Order',
      allItems: 'Menu Items',
    },
    tables: {
      title: 'Floor Plan & Table Management',
      subtitle: 'Live floor plan, occupancy & table management',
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
      outOfService: 'Out of Service',
      seats: 'Seats',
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
      subtitle: 'Real-time kitchen order dispatch & preparation',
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
      subtitle: 'Daily collections, tender reconciliation & billing ledger',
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
    purchase: {
      title: 'Purchase Management Hub',
      subtitle: 'Procurement orders, goods inward, vendor invoices, and spend analytics',
      filterToday: 'Today',
      filterYesterday: 'Yesterday',
      filterLast7Days: 'Last 7 Days',
      filterThisMonth: 'This Month',
      filterAllTime: 'All Time',
      filterCustom: 'Custom Range',
      tabOverview: 'Purchase Overview',
      tabOrders: 'Purchase Orders',
      tabHistory: 'Items History',
      tabGrn: 'Goods Receipt (GRN)',
      tabInvoices: 'Invoices & Payments',
      tabReturns: 'Purchase Returns',
      tabSuppliers: 'Suppliers',
      tabReports: 'Procurement Reports',
      totalPurchases: 'Total Purchases',
      periodSpend: 'Period Spend',
      pendingPOs: 'Pending Orders',
      inwardGrns: 'Inward GRNs',
      outstandingLiabilities: 'Outstanding Liabilities',
      syncBtn: 'Sync Backend',
      exportAuditBtn: 'Export Audit',
      newPoBtn: '+ New PO',
      newGrnBtn: '+ Inward GRN',
      inwardGrnBtn: '+ Inward GRN',
      noRecordsFound: 'No procurement records found for the selected period.',
      switchToMonth: 'Switch to This Month',
      viewAllTime: 'View All Time',
    },
    reports: {
      title: 'Cafe Reports & Analytics',
      subtitle: 'Detailed revenue, order volumes, payment tenders, and menu analytics',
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
      procurementTitle: 'सामग्री खरीद एवं सप्लायर स्थिति',
      procurementSubtitle: 'विक्रेता खरीद ऑर्डर्स, माल आवक (GRN) एवं बिल',
      purchaseHubLink: 'खरीद हब पर जाएं',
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
      todaysSales: 'आज की बिक्री',
      todaysOrders: 'आज के ऑर्डर्स',
      averageOrderValue: 'औसत बिल मूल्य',
      pendingKots: 'लंबित KOTs',
      salesTrend7Days: '7-दिवसीय बिक्री रुझान',
      paymentTenderSplit: 'भुगतान विभाजन',
      topSellingItems: 'सर्वाधिक बिकने वाले व्यंजन',
      tableOccupancyRate: 'टेबल बैठक स्थिति',
      tableTotal: 'कुल टेबल',
    },
    pos: {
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
      posTerminal: 'लाइव कैफे POS',
      subtitle: 'एक चल रहे ऑर्डर में कई KOT और एक साझा बिल शामिल हो सकते हैं।',
      inStock: 'उपलब्ध',
      soldOut: 'समाप्त',
      customizable: 'कस्टमाइज़ योग्य',
      customize: 'कस्टम',
      sentToKitchen: 'किचन में भेजा गया',
      newOrder: 'नया ऑर्डर',
      each: 'प्रति',
      roundOff: 'राउंड ऑफ',
      activeOrder: 'सक्रिय ऑर्डर',
      reviewAndSettle: 'समीक्षा और भुगतान',
      invoice: 'इनवॉइस',
      orderNumber: 'ऑर्डर',
      taxableBase: 'कर योग्य आधार',
      cashReceived: 'प्राप्त नकद',
      changeReturn: 'वापसी राशि',
      quickCashSettle: 'त्वरित नकद निपटान',
      printCustomerBill: 'ग्राहक बिल प्रिंट करें',
      seats: 'सीटें',
      currentOrder: 'ऑर्डर',
      allItems: 'मेन्यू आइटम',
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
      outOfService: 'सेवा से बाहर',
      seats: 'सीटें',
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
    purchase: {
      title: 'खरीद एवं सामग्री प्रबंधन हब',
      subtitle: 'खरीद ऑर्डर, माल आवक (GRN), विक्रेता बिल एवं खर्च विश्लेषण',
      filterToday: 'आज',
      filterYesterday: 'कल',
      filterLast7Days: 'पिछले 7 दिन',
      filterThisMonth: 'इस महीने',
      filterAllTime: 'सभी समय',
      filterCustom: 'कस्टम रेंज',
      tabOverview: 'खरीद सारांश',
      tabOrders: 'खरीद ऑर्डर (PO)',
      tabHistory: 'आइटम इतिहास',
      tabGrn: 'माल आवक (GRN)',
      tabInvoices: 'बिल एवं भुगतान',
      tabReturns: 'खरीद वापसी (डेबिट)',
      tabSuppliers: 'विक्रेता सूची',
      tabReports: 'खरीद रिपोर्ट',
      totalPurchases: 'कुल खरीद व्यय',
      periodSpend: 'अवधि व्यय',
      pendingPOs: 'लंबित PO ऑर्डर्स',
      inwardGrns: 'माल आवक पावत्या (GRN)',
      outstandingLiabilities: 'लंबित देयताएं (उधार)',
      syncBtn: 'सिंक करें',
      exportAuditBtn: 'ऑडिट निर्यात',
      newPoBtn: '+ नया PO',
      newGrnBtn: '+ माल आवक GRN',
      inwardGrnBtn: '+ माल आवक GRN',
      noRecordsFound: 'चयनित अवधि के लिए कोई खरीद रिकॉर्ड नहीं मिला।',
      switchToMonth: 'इस महीने पर जाएं',
      viewAllTime: 'सभी समय देखें',
    },
    reports: {
      title: 'कैफे रिपोर्ट एवं विश्लेषण',
      subtitle: 'विस्तृत राजस्व, ऑर्डर संख्या, भुगतान साधन और मेनू विश्लेषण',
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
      procurementTitle: 'साहित्य खरेदी व पुरवठादार स्थिती',
      procurementSubtitle: 'खरेदी ऑर्डर्स, आवक पावती (GRN) आणि बिले',
      purchaseHubLink: 'खरेदी हबकडे जा',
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
      todaysSales: 'आजची विक्री',
      todaysOrders: 'आजच्या ऑर्डर्स',
      averageOrderValue: 'सरासरी बिल मूल्य',
      pendingKots: 'प्रलंबित KOTs',
      salesTrend7Days: '7-दिवसांचा विक्री कल',
      paymentTenderSplit: 'पेमेंट तपशील',
      topSellingItems: 'सर्वाधिक खपाचे पदार्थ',
      tableOccupancyRate: 'टेबल बैठक स्थिती',
      tableTotal: 'एकूण टेबल',
    },
    pos: {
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
      posTerminal: 'लाईव्ह कॅफे POS',
      subtitle: 'एका चालू ऑर्डरमध्ये अनेक KOT आणि एक सामायिक बिल समाविष्ट होऊ शकते.',
      inStock: 'उपलब्ध',
      soldOut: 'संपले',
      customizable: 'सानुकूल करण्यायोग्य',
      customize: 'कस्टम',
      sentToKitchen: 'किचनला पाठवले',
      newOrder: 'नवीन ऑर्डर',
      each: 'प्रति',
      roundOff: 'राउंड ऑफ',
      activeOrder: 'सक्रिय ऑर्डर',
      reviewAndSettle: 'तपासा आणि बिल करा',
      invoice: 'इनव्हॉइस',
      orderNumber: 'ऑर्डर',
      taxableBase: 'करपात्र आधार',
      cashReceived: 'रोख मिळाले',
      changeReturn: 'परत द्यायची बाकी',
      quickCashSettle: 'झटपट रोख पेमेंट',
      printCustomerBill: 'ग्राहक बिल प्रिंट करा',
      seats: 'जागा',
      currentOrder: 'ऑर्डर',
      allItems: 'मेनू आयटम',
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
    purchase: {
      title: 'खरेदी व पुरवठा व्यवस्थापन हब',
      subtitle: 'खरेदी ऑर्डर्स, माल आवक (GRN), पुरवठादार बिले व खर्च विश्लेषण',
      filterToday: 'आज',
      filterYesterday: 'काल',
      filterLast7Days: 'मागील ७ दिवस',
      filterThisMonth: 'या महिन्यात',
      filterAllTime: 'सर्व वेळ',
      filterCustom: 'सानुकूल तारीख',
      tabOverview: 'खरेदी विहंगावलोकन',
      tabOrders: 'खरेदी ऑर्डर्स (PO)',
      tabHistory: 'वस्तू इतिहास',
      tabGrn: 'माल आवक (GRN)',
      tabInvoices: 'बिले व पेमेंट्स',
      tabReturns: 'खरेदी परतावा (डेबिट)',
      tabSuppliers: 'पुरवठादार यादी',
      tabReports: 'खरेदी अहवाल',
      totalPurchases: 'एकूण खरेदी खर्च',
      periodSpend: 'कालावधी खर्च',
      pendingPOs: 'प्रलंबित PO ऑर्डर्स',
      inwardGrns: 'आवक पावत्या (GRN)',
      outstandingLiabilities: 'प्रलंबित देणी (उधारी)',
      syncBtn: 'सिंक करा',
      exportAuditBtn: 'ऑडिट निर्यात',
      newPoBtn: '+ नवीन PO',
      newGrnBtn: '+ आवक GRN',
      inwardGrnBtn: '+ आवक GRN',
      noRecordsFound: 'निवडलेल्या कालावधीसाठी कोणतेही खरेदी रेकॉर्ड सापडले नाही.',
      switchToMonth: 'या महिन्यावर जा',
      viewAllTime: 'सर्व वेळ पहा',
    },
    reports: {
      title: 'कॅफे अहवाल आणि विश्लेषण',
      subtitle: 'तपशीलवार महसूल, ऑर्डर संख्या, पेमेंट पद्धती आणि मेनू विश्लेषण',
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
  },
};
=======
import { CafeLanguage } from './cafeSettingsI18n';

export type { CafeLanguage };

export interface CafeAppDictionary {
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
    procurementTitle: string;
    procurementSubtitle: string;
    purchaseHubLink: string;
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
  purchase: {
    title: string;
    subtitle: string;
    filterToday: string;
    filterYesterday: string;
    filterLast7Days: string;
    filterThisMonth: string;
    filterAllTime: string;
    filterCustom: string;
    tabOverview: string;
    tabOrders: string;
    tabHistory: string;
    tabGrn: string;
    tabInvoices: string;
    tabReturns: string;
    tabSuppliers: string;
    tabReports: string;
    totalPurchases: string;
    periodSpend: string;
    pendingPOs: string;
    inwardGrns: string;
    outstandingLiabilities: string;
    syncBtn: string;
    exportAuditBtn: string;
    newPoBtn: string;
    newGrnBtn: string;
    inwardGrnBtn?: string;
    noRecordsFound: string;
    switchToMonth: string;
    viewAllTime: string;
    hubTitle: string;
    hubSubtitle: string;
    activeSuppliersCount: string;
    savedReceiptsCount: string;
    createPurchaseOrder: string;
    createPoDesc: string;
    supplierDirectory: string;
    registeredVendorsCount: string;
    itemsHistoryReceipts: string;
    itemsHistoryDesc: string;
    quickSuppliers: string;
    quickSuppliersSubtitle: string;
    manageAllSuppliers: string;
    recentOrders: string;
    ordersRecorded: string;
    viewAllOrders: string;
    poDetails: string;
    rawMaterials: string;
    ordersPlaced: string;
    ordersCompleted: string;
    manageBtn: string;
    viewBtn: string;
    supplierLabel: string;
    supplierPhoneLabel: string;
    poNumberLabel: string;
    orderDateLabel: string;
    expectedDeliveryLabel: string;
    notesLabel: string;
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
      procurementTitle: 'Procurement & Purchase Status',
      procurementSubtitle: 'Vendor inventory supplies, inward GRNs and invoices',
      purchaseHubLink: 'Purchase Hub',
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
    purchase: {
      title: 'Purchase Management Hub',
      subtitle: 'Procurement orders, goods inward, vendor invoices, and spend analytics',
      filterToday: 'Today',
      filterYesterday: 'Yesterday',
      filterLast7Days: 'Last 7 Days',
      filterThisMonth: 'This Month',
      filterAllTime: 'All Time',
      filterCustom: 'Custom Range',
      tabOverview: 'Purchase Overview',
      tabOrders: 'Purchase Orders',
      tabHistory: 'Items History',
      tabGrn: 'Goods Receipt (GRN)',
      tabInvoices: 'Invoices & Payments',
      tabReturns: 'Purchase Returns',
      tabSuppliers: 'Suppliers',
      tabReports: 'Procurement Reports',
      totalPurchases: 'Total Purchases',
      periodSpend: 'Period Spend',
      pendingPOs: 'Pending Orders',
      inwardGrns: 'Inward GRNs',
      outstandingLiabilities: 'Outstanding Liabilities',
      syncBtn: 'Sync Backend',
      exportAuditBtn: 'Export Audit',
      newPoBtn: '+ New PO',
      newGrnBtn: '+ Inward GRN',
      inwardGrnBtn: '+ Inward GRN',
      noRecordsFound: 'No procurement records found for the selected period.',
      switchToMonth: 'Switch to This Month',
      viewAllTime: 'View All Time',
      hubTitle: 'Purchase & Vendor Supply Hub',
      hubSubtitle: 'Procurement orders, goods inward, vendor invoices, and spend analytics',
      activeSuppliersCount: 'Active Suppliers',
      savedReceiptsCount: 'Saved Receipts',
      createPurchaseOrder: 'Create Purchase Order',
      createPoDesc: 'Add items & share PDF invoice',
      supplierDirectory: 'Supplier Directory',
      registeredVendorsCount: 'registered vendors',
      itemsHistoryReceipts: 'Items History & Receipts',
      itemsHistoryDesc: 'View past receipts & bills',
      quickSuppliers: 'Quick Supplier Directory',
      quickSuppliersSubtitle: '1-click to start a new order for daily supplies',
      manageAllSuppliers: 'Manage All Suppliers',
      recentOrders: 'Recent Purchase Orders',
      ordersRecorded: 'orders recorded',
      viewAllOrders: 'View All Orders',
      poDetails: 'PO Details',
      rawMaterials: 'Raw Materials & Items',
      ordersPlaced: 'orders placed',
      ordersCompleted: 'orders completed',
      manageBtn: 'Manage',
      viewBtn: 'View',
      supplierLabel: 'Supplier',
      supplierPhoneLabel: 'Supplier WhatsApp No.',
      poNumberLabel: 'PO Number',
      orderDateLabel: 'Order Date',
      expectedDeliveryLabel: 'Expected Delivery Date',
      notesLabel: 'Order Notes & Instructions',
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
      procurementTitle: 'सामग्री खरीद एवं सप्लायर स्थिति',
      procurementSubtitle: 'विक्रेता खरीद ऑर्डर्स, माल आवक (GRN) एवं बिल',
      purchaseHubLink: 'खरीद हब पर जाएं',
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
    purchase: {
      title: 'खरीद एवं सामग्री प्रबंधन हब',
      subtitle: 'खरीद ऑर्डर, माल आवक (GRN), विक्रेता बिल एवं खर्च विश्लेषण',
      filterToday: 'आज',
      filterYesterday: 'कल',
      filterLast7Days: 'पिछले 7 दिन',
      filterThisMonth: 'इस महीने',
      filterAllTime: 'सभी समय',
      filterCustom: 'कस्टम रेंज',
      tabOverview: 'खरीद सारांश',
      tabOrders: 'खरीद ऑर्डर (PO)',
      tabHistory: 'आइटम इतिहास',
      tabGrn: 'माल आवक (GRN)',
      tabInvoices: 'बिल एवं भुगतान',
      tabReturns: 'खरीद वापसी (डेबिट)',
      tabSuppliers: 'विक्रेता सूची',
      tabReports: 'खरीद रिपोर्ट',
      totalPurchases: 'कुल खरीद व्यय',
      periodSpend: 'अवधि व्यय',
      pendingPOs: 'लंबित PO ऑर्डर्स',
      inwardGrns: 'माल आवक पावत्या (GRN)',
      outstandingLiabilities: 'लंबित देयताएं (उधार)',
      syncBtn: 'सिंक करें',
      exportAuditBtn: 'ऑडिट निर्यात',
      newPoBtn: '+ नया PO',
      newGrnBtn: '+ माल आवक GRN',
      inwardGrnBtn: '+ माल आवक GRN',
      noRecordsFound: 'चयनित अवधि के लिए कोई खरीद रिकॉर्ड नहीं मिला।',
      switchToMonth: 'इस महीने पर जाएं',
      viewAllTime: 'सभी समय देखें',
      hubTitle: 'खरीद एवं विक्रेता आपूर्ति हब',
      hubSubtitle: 'खरीद ऑर्डर, माल आवक, विक्रेता बिल एवं खर्च विश्लेषण',
      activeSuppliersCount: 'सक्रिय विक्रेता',
      savedReceiptsCount: 'सहेजी गई रसीदें',
      createPurchaseOrder: 'खरीद ऑर्डर बनाएं',
      createPoDesc: 'सामग्री जोड़ें और पीडीएफ साझा करें',
      supplierDirectory: 'विक्रेता निर्देशिका',
      registeredVendorsCount: 'पंजीकृत विक्रेता',
      itemsHistoryReceipts: 'सामग्री इतिहास एवं रसीदें',
      itemsHistoryDesc: 'पिछली रसीदें और बिल देखें',
      quickSuppliers: 'त्वरित विक्रेता निर्देशिका',
      quickSuppliersSubtitle: 'दैनिक आपूर्ति के लिए 1-क्लिक में ऑर्डर शुरू करें',
      manageAllSuppliers: 'सभी विक्रेताओं का प्रबंधन',
      recentOrders: 'हालिया खरीद ऑर्डर्स',
      ordersRecorded: 'ऑर्डर दर्ज हैं',
      viewAllOrders: 'सभी ऑर्डर्स देखें',
      poDetails: 'PO विवरण',
      rawMaterials: 'कच्चा माल एवं सामग्री',
      ordersPlaced: 'ऑर्डर दिए गए',
      ordersCompleted: 'ऑर्डर पूर्ण हुए',
      manageBtn: 'प्रबंधित करें',
      viewBtn: 'देखें',
      supplierLabel: 'विक्रेता',
      supplierPhoneLabel: 'विक्रेता व्हाट्सएप नं.',
      poNumberLabel: 'PO नंबर',
      orderDateLabel: 'ऑर्डर दिनांक',
      expectedDeliveryLabel: 'अपेक्षित डिलीवरी दिनांक',
      notesLabel: 'ऑर्डर टिप्पणियां',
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
      procurementTitle: 'साहित्य खरेदी व पुरवठादार स्थिती',
      procurementSubtitle: 'खरेदी ऑर्डर्स, आवक पावती (GRN) आणि बिले',
      purchaseHubLink: 'खरेदी हबकडे जा',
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
    purchase: {
      title: 'खरेदी व पुरवठा व्यवस्थापन हब',
      subtitle: 'खरेदी ऑर्डर्स, माल आवक (GRN), पुरवठादार बिले व खर्च विश्लेषण',
      filterToday: 'आज',
      filterYesterday: 'काल',
      filterLast7Days: 'मागील ७ दिवस',
      filterThisMonth: 'या महिन्यात',
      filterAllTime: 'सर्व वेळ',
      filterCustom: 'सानुकूल तारीख',
      tabOverview: 'खरेदी विहंगावलोकन',
      tabOrders: 'खरेदी ऑर्डर्स (PO)',
      tabHistory: 'वस्तू इतिहास',
      tabGrn: 'माल आवक (GRN)',
      tabInvoices: 'बिले व पेमेंट्स',
      tabReturns: 'खरेदी परतावा (डेबिट)',
      tabSuppliers: 'पुरवठादार यादी',
      tabReports: 'खरेदी अहवाल',
      totalPurchases: 'एकूण खरेदी खर्च',
      periodSpend: 'कालावधी खर्च',
      pendingPOs: 'प्रलंबित PO ऑर्डर्स',
      inwardGrns: 'आवक पावत्या (GRN)',
      outstandingLiabilities: 'प्रलंबित देणी (उधारी)',
      syncBtn: 'सिंक करा',
      exportAuditBtn: 'ऑडिट निर्यात',
      newPoBtn: '+ नवीन PO',
      newGrnBtn: '+ आवक GRN',
      inwardGrnBtn: '+ आवक GRN',
      noRecordsFound: 'निवडलेल्या कालावधीसाठी कोणतेही खरेदी रेकॉर्ड सापडले नाही.',
      switchToMonth: 'या महिन्यावर जा',
      viewAllTime: 'सर्व वेळ पहा',
      hubTitle: 'खरेदी आणि पुरवठादार केंद्र',
      hubSubtitle: 'खरेदी ऑर्डर्स, माल आवक, पुरवठादार बिले आणि खर्च विश्लेषण',
      activeSuppliersCount: 'सक्रिय पुरवठादार',
      savedReceiptsCount: 'जतन केलेल्या पावत्या',
      createPurchaseOrder: 'खरेदी ऑर्डर तयार करा',
      createPoDesc: 'वस्तू जोडा आणि पीडीएफ पावती शेअर करा',
      supplierDirectory: 'पुरवठादार निर्देशिका',
      registeredVendorsCount: 'नोंदणीकृत पुरवठादार',
      itemsHistoryReceipts: 'वस्तू इतिहास आणि पावत्या',
      itemsHistoryDesc: 'मागील पावत्या आणि बिले पहा',
      quickSuppliers: 'जलद पुरवठादार निर्देशिका',
      quickSuppliersSubtitle: 'दैनंदिन पुरवठ्यासाठी १-क्लिकमध्ये ऑर्डर सुरू करा',
      manageAllSuppliers: 'सर्व पुरवठादार व्यवस्थापित करा',
      recentOrders: 'अलीकडील खरेदी ऑर्डर्स',
      ordersRecorded: 'ऑर्डर्स नोंदवल्या',
      viewAllOrders: 'सर्व ऑर्डर्स पहा',
      poDetails: 'PO तपशील',
      rawMaterials: 'कच्चा माल आणि वस्तू',
      ordersPlaced: 'ऑर्डर्स नोंदवल्या',
      ordersCompleted: 'ऑर्डर्स पूर्ण झाल्या',
      manageBtn: 'व्यवस्थापित करा',
      viewBtn: 'पहा',
      supplierLabel: 'पुरवठादार',
      supplierPhoneLabel: 'पुरवठादार व्हॉट्सॲप क्र.',
      poNumberLabel: 'PO क्रमांक',
      orderDateLabel: 'ऑर्डर तारीख',
      expectedDeliveryLabel: 'अपेक्षित डिलिव्हरी तारीख',
      notesLabel: 'ऑर्डर नोंदी',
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
  },
};
>>>>>>> feature/report-analytics-module
