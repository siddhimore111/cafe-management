# Cafe Management Suite: Complete Codebase Analysis & React Native Mobile App Blueprint

---

## 1. Source Code Ke Basis Par Cafe Modules Aur UI Ka Analysis

Cafe management system ek completely dedicated, isolated business suite hai jisme modern **Specialty Coffee & Bistro POS** workflows integrated hain. Current codebase me 7 primary functional modules aur 1 underlying service/types layer shamil hain:

---

### Module 1: Cafe Overview (`src/cafe/CafeDashboard.tsx`)
* **Udeshya (Purpose):** Cafe owner aur manager ke liye central operational command center jahan daily financial velocity, live floor status, active kitchen tickets, aur pantry consumption real-time me visualize hote hain.
* **Top 5 KPI Metric Cards:**
  1. *Today's Cafe Revenue:* Din bhar ki kul bikri (₹), previous day comparison trend (+18.4%), aur payment channel distribution (UPI 62%, Card 26%, Cash 12%).
  2. *Active Table Seating:* Floor occupancy stats (Occupied/Total tables, percentage seated floor, available aur reserved tables).
  3. *Live Kitchen & Bar KOTs:* Active brewing/cooking tickets count, average preparation benchmark (~6.2 mins), in-kitchen vs pending tickets.
  4. *Table Turnaround Time:* Average seating duration (benchmark: 24 mins / target <30 mins).
  5. *Today's Star Item:* Top-selling item (e.g. Hazelnut Cold Coffee), total units sold, gross sales contribution.
* **Live Floor Map Grid:**
  * Section filters: `ALL`, `INDOOR` (AC), `PATIO` (Garden), `LOUNGE`.
  * Dynamic status-coded table cards (`AVAILABLE`, `OCCUPIED`, `BILLED`, `RESERVED`) with seated duration timer aur running tab amount.
  * Direct action buttons:
    * Available Table: "+ Take Order" -> Quick KOT Modal open hota hai.
    * Occupied Table: "View / Add POS" -> Live POS counter redirect karta hai.
    * Billed Table: "Clear Table ✓" -> Table instantly available mark hoti hai.
    * Reserved Table: "Seat Guest" -> Guest check-in action.
* **Live KOT Queue Preview:**
  * Kitchen aur espresso bar tickets with ticket numbers (`KOT-104`), table identifiers, preparation status badges, elapsed time, aur itemized quantities with barista notes.
  * Rapid status advancement: `PENDING` -> `PREPARING` ("Start Prep") -> `SERVED` ("Mark Served") -> `COMPLETED` ("Settle Bill").
* **Bestseller & Inventory Insights:**
  * *Top Menu Velocity:* Top 5 items with orders count and progress indicators.
  * *Barista Stock & Pantry Monitor:* Stock levels (espresso beans, organic oat milk, sourdough loaves, croissants), low-stock alert badges, aur one-tap supplier purchase order draft creation.
* **Integrated Modals:**
  * *Quick KOT Order Modal:* Table selector, Dine-In vs Takeaway toggle, fast menu item picker, cart list, barista instructions, and instant ticket dispatch.
  * *Table Reservation Modal:* Table picker, guest name, contact phone, reservation time, and guest count.

---

### Module 2: Floor & Table Layout (`src/cafe/TableLayout.tsx`)
* **Udeshya (Purpose):** Floor-wise dining room management, visual seat layout, table status workflow, aur table-side order processing.
* **Multi-Floor Hierarchy:**
  * Floor tabs: `Main Hall`, `Terrace`, `Private Dining`.
  * Instant table search filter (by table number or section).
  * Status filter pills: `All`, `Available`, `Occupied`, `Billing`, `Cleaning`, `Out of Service`.
* **Summary KPI Bar:** Total Tables, Available, Occupied, Billing, Cleaning, Out of Service, Running Tabs Value.
* **Interactive Table Cards:**
  * Displays seats capacity, active guest count, live seated duration (e.g. "24m"), current order subtotal, and status dot.
* **Drawers & Modals:**
  * *Table Details Modal:* Active order inspection, itemized review, add items to tab, split table, or settle bill.
  * *Menu Catalog Selector:* Category-based visual item browsing with Veg/Non-Veg indicators.
  * *Table Status Manager:* Change table status dynamically (`Available`, `Occupied`, `Billing`, `Cleaning`, `Out of Service`).
  * *Add Table Modal:* Floor assignment, seats capacity selector, automatic table numbering (`T-07+`).

---

### Module 3: Live POS Billing Terminal (`src/cafe/LivePOS.tsx`)
* **Udeshya (Purpose):** Fast cashier billing counter and touch terminal with instant KOT generation.
* **Split Two-Column Terminal UI:**
  * **Left Side (Menu & Catalog):**
    * Instant search bar (dish name/recipe).
    * Category filter chips (`ALL`, `COFFEE`, `BEVERAGES`, `SNACKS`, `PIZZA`, `DESSERT`).
    * Visual menu cards with Veg/Non-Veg indicators, category tags, item description, price (₹), and one-tap "+ Add" button.
  * **Right Side (Live Ticket / Billing Cart):**
    * Order Type selector: `Dine-In`, `Takeaway`, `Delivery`.
    * Dine-In Table selector linked with floor tables.
    * Itemized cart lines with quantity steppers (`-`, qty, `+`), price recalculation, and trash delete button.
    * Financial calculations: Subtotal, 5% GST tax calculation, Grand Total.
    * Primary CTA: "Generate KOT & Bill (₹...)".
* **KOT & Receipt Modal:**
  * Thermal bill preview showing Order #, table number, itemized breakdown, taxes, total, and browser print trigger (`window.print()`).

---

### Module 4: Menu & Pricing Catalog (`src/cafe/CafeMenuManagement.tsx`)
* **Udeshya (Purpose):** Recipe catalog, dish pricing, preparation time, and live stock toggle.
* **Data Table Grid:**
  * Veg/Non-Veg visual indicator, dish name, ingredients/description.
  * Category badge (`COFFEE`, `BEVERAGES`, `SNACKS`, `PIZZA`, `DESSERT`).
  * Selling price (₹).
  * Preparation time in minutes with clock icon.
  * Availability status badge (`Available` vs `Sold Out`).
  * Instant stock toggle action: "Mark Out of Stock" / "Mark Available".
* **Add Menu Item Modal:**
  * Dish name, category dropdown, selling price, prep time in minutes, 100% vegetarian checkbox, recipe description.

---

### Module 5: Kitchen / KOT Display System (`src/cafe/KitchenKOT.tsx`)
* **Udeshya (Purpose):** Dedicated Kitchen Display System (KDS) for espresso baristas, bakery ovens, and hot food chefs.
* **KDS Control Header:**
  * Sound alert toggle (`Volume2` / `VolumeX`) for incoming ticket alerts.
  * Manual refresh button.
* **Velocity Metric Cards:**
  * Pending Tickets (Needs immediate barista/chef action).
  * In Kitchen / Oven (Active prep tickets with ~5.8m benchmark).
  * Served & Ready (Dispatched to tables/pickup counter).
  * Completed Today (Settled and cleared tickets).
* **Ticket Filter Bar & Search:**
  * Filter chips: `Active Tickets`, `Pending`, `In Preparation`, `Ready / Served`, `All Records`.
  * Search input by KOT number, table number, or recipe name.
* **Live Ticket Cards:**
  * Card header with KOT Number (e.g. `KOT-104`), Table # / Takeaway badge, elapsed time, order type.
  * Barista and kitchen instructions banner.
  * Interactive recipe checklist (items can be checked off individually as prepared).
  * Stepwise status advance button: `PENDING` ("Start Prep →") -> `PREPARING` ("Mark Ready / Served") -> `SERVED` ("Settle Bill ✓").
  * Native print slip button.

---

### Module 6: Cafe Reports & Business Intelligence (`src/cafe/CafeReports.tsx`)
* **Udeshya (Purpose):** In-depth multi-dimensional analytics for sales, payment methods, expenses, purchases, and customers.
* **5 Core Report Modules (Tab-Based):**
  1. *Sales Report:* Total sales, daily/weekly revenue trends, dine-in vs takeaway vs delivery breakdown.
  2. *Payment Report:* Reconciled payment modes (UPI, Card, Cash, Online), transaction settlement stats.
  3. *Expense Report:* Operational costs, raw material consumption, utility overheads, staff expenses.
  4. *Purchase Report:* Supplier orders, procurement costs, inventory inward volume.
  5. *Customer Report:* Repeat customer percentage, new footfalls, average spend per visit.
* **Date Range Controls:** `Today`, `Yesterday`, `Last 7 Days`, `This Month`, `Custom Date Range`.
* **Export & Print Actions:**
  * Print report dialog trigger (`window.print()`).
  * Data summary tables and category breakdown metrics.

---

### Module 7: Cafe Settings & Configuration (`src/cafe/CafeSettings.tsx`)
* **Udeshya (Purpose):** Comprehensive administrative configuration for business profile, taxes, thermal printing hardware, and dining floors.
* **4 Core Settings Sections:**
  1. *Cafe Profile & Branding:* Trading name, legal business entity, tagline, contact phone, official email, GSTIN number, FSSAI food license number, currency setting (`₹ INR`), physical address.
  2. *Taxes, Billing & Receipt:* Default GST rate (5%), invoice number prefix (e.g. `AJ-CAFE-`), round-off bill totals toggle, optional service charge toggle/rate, receipt footer thank-you note.
  3. *KOT & Thermal Printers:* Thermal receipt paper width (`58mm` compact vs `80mm` standard), auto-print KOT on order creation toggle, KDS sound notification chime toggle, urgent ticket delay threshold timer (mins).
  4. *Floors & Dining Sections:* Target table turnaround time benchmark (mins), active sections list (`Indoor AC`, `Patio Garden`, `Rooftop Lounge`, `Private Dining`), add new section, delete section.
* **Persistence:** Instant local configuration storage with interactive toast feedback.

---

### Underlying Service & Data Layer (`src/services/cafeService.ts` & `src/types/index.ts`)
* **Core Interfaces:**
  * `CafeTable`: `id`, `businessId`, `tableNumber`, `seatingCapacity`, `status` (`AVAILABLE` | `OCCUPIED` | `RESERVED` | `BILLED`), `section`.
  * `CafeMenuItem`: `id`, `businessId`, `categoryName`, `itemName`, `description`, `price`, `vegetarian`, `preparationTimeMins`, `available`.
  * `CafeOrderItem`: `id`, `menuItemId`, `itemName`, `quantity`, `unitPrice`, `totalPrice`, `specialInstructions`.
  * `CafeOrder`: `id`, `businessId`, `tableId`, `tableNumber`, `orderNumber`, `orderType`, `status` (`PENDING` | `PREPARING` | `SERVED` | `COMPLETED` | `CANCELLED`), `subtotal`, `taxAmount`, `totalAmount`, `notes`, `items`, `createdAt`.
* **Service Methods:**
  * Table management: `getTables()`, `createTable()`, `updateTableStatus()`.
  * Menu management: `getMenuItems()`, `createMenuItem()`, `updateAvailability()`.
  * Orders & KOT: `getOrders()`, `createOrder()`, `updateOrderStatus()`.

---

## 2. Actual Flow in Mermaid Diagram

```mermaid
flowchart TD
    Start([Cafe Operations Start]) --> RoleSelection{Select Operational Role}

    RoleSelection -->|Waitstaff / Captain| TableLayoutView[Module 2: Floor Table Layout Screen]
    RoleSelection -->|Cashier / Counter| LivePOSView[Module 3: Live POS Billing Screen]
    RoleSelection -->|Barista / Chef| KOTView[Module 5: Kitchen KOT Board KDS]
    RoleSelection -->|Manager / Owner| DashboardView[Module 1: Cafe Overview Dashboard]
    RoleSelection -->|Catalog Manager| MenuView[Module 4: Menu & Pricing Screen]
    RoleSelection -->|Finance / Accountant| ReportsView[Module 6: Cafe Reports Screen]
    RoleSelection -->|Store Administrator| SettingsView[Module 7: Cafe Settings Screen]

    %% Floor & Table Flow
    TableLayoutView --> SelectFloor[Filter Floor: Main Hall / Terrace / Private]
    SelectFloor --> TableCardClick{Check Table Status}
    TableCardClick -->|Available| OpenNewOrder[Take Dine-In Order]
    TableCardClick -->|Occupied| ViewActiveBill[View Active Tab & Add Items]
    TableCardClick -->|Billed| SettleTable[Collect Payment & Clear Table]
    TableCardClick -->|Cleaning| ResetTable[Mark Cleaning Done -> Available]

    %% Live POS Flow
    OpenNewOrder --> LivePOSView
    LivePOSView --> SelectOrderType[Select Order Type: Dine-In / Takeaway / Delivery]
    SelectOrderType --> SearchBrowse[Browse Category / Search Recipe]
    SearchBrowse --> AddToCart[Add Items with Quantity Steppers]
    AddToCart --> ReviewCart[Review Subtotal + 5% GST]
    ReviewCart --> DispatchKOT[Generate KOT & Dispatch Ticket]

    %% Kitchen KOT Flow
    DispatchKOT --> KOTView
    KOTView --> KOTQueue[Ticket Arrives in Queue: Status PENDING]
    KOTQueue --> ItemCheck[Barista Prepares Items: Checkbox Done]
    ItemCheck --> StartPrep[Action: Start Prep -> Status PREPARING]
    StartPrep --> MarkServed[Action: Mark Ready -> Status SERVED]
    MarkServed --> BillGenerated[Action: Settle Bill -> Status COMPLETED]

    %% Menu Master Flow
    MenuView --> ToggleStock[Toggle Live Availability: Available / Sold Out]
    MenuView --> AddItem[Add New Recipe, Price & Prep Time]
    ToggleStock --> SyncCatalog[Live POS & Table Order Items Instantly Updated]
    AddItem --> SyncCatalog

    %% Settlement & Reporting
    BillGenerated --> PrintReceipt[Print Thermal Receipt Slip]
    PrintReceipt --> SettleTable
    SettleTable --> ReportsView
    ReportsView --> End([Table Reset to AVAILABLE & Metrics Recorded])
```

---

## 3. Mermaid Diagram: Minimal & Neutral Theme

```mermaid
flowchart LR
    A[Order Created at POS / Table] --> B[KOT Dispatched: PENDING]
    B --> C[Kitchen / Barista Starts: PREPARING]
    C --> D[Order Ready & Delivered: SERVED]
    D --> E[Bill Settled & Paid: COMPLETED]
    E --> F[Table Cleared: AVAILABLE]
```

---

## 4. React Native Mobile App: Kya Karna Chahiye Aur Kaise Karna Chahiye

### A. Kya Karna Chahiye (What Needs to Be Done)
Desktop web screens horizontal monitor setups ke anusaar hoti hain, jabki mobile app handheld single-hand operational tool hoti hai. Isliye mobile app me:
1. **Handheld Waitstaff & Captain Workflow:** Waiter customer ki table ke paas khade hokar 3 taps me order punch kar sake.
2. **Thermal Bluetooth ESC/POS Printing:** Phone se direct portable 58mm/80mm Bluetooth thermal printer par KOT kitchen ticket aur customer billing slip print ho.
3. **Native Bottom Sheets (Modals ke badle):** Desktop popups ke bajaye sliding gesture bottom sheets (`@gorhom/bottom-sheet`) use karein.
4. **Haptic Feedback & Micro-Interactions:** Item add/remove karne par tactile vibration feedback (`expo-haptics`) aur swipe-to-delete gestures.
5. **Offline Queueing & Resilient Sync:** Cafe Wi-Fi disconnect hone par orders local MMKV storage me save hon aur connectivity restore hone par auto-sync hon.
6. **Product-Grade UI/UX:**
   * Warm Coffee Design Tokens (Rich Espresso `#4A2E2B`, Dark Roast `#6F453C`, Caramel Accent `#C68B5C`, Cream Surface `#FAF5F3`).
   * High performance rendering list (`@shopify/flash-list`).
   * Sticky floating cart preview bar (Swiggy/Square POS style).

### B. Kaise Karna Chahiye (How It Should Be Implemented)
1. **State & Cache Architecture:**
   * Client UI state (Cart, table selection, active floor filter) ke liye **Zustand**.
   * Server synchronization aur optimistic updates ke liye **TanStack Query**.
2. **Bottom Tabs Navigation Hierarchy (4 Primary Operational Tabs + Modal Stacks):**
   * **Tab 1: Floor Plan** (Visual table grid, occupancy filters, seated duration timers).
   * **Tab 2: POS Counter** (Touch-friendly catalog, quick search, item quantity steppers, floating cart).
   * **Tab 3: Kitchen KDS** (Live barista/kitchen board, ticket countdown, swipe-to-advance status).
   * **Tab 4: Cafe Admin & Reports** (Sales analytics, payment breakdowns, rapid out-of-stock menu toggles, printer hardware settings).

---

## 5. React Native Architecture, Folder Structure, Libraries Aur Step-by-Step Plan

### A. Mobile Architecture Overview

```mermaid
flowchart TD
    subgraph UI_Layer[UI & Navigation Layer]
        Nav[React Navigation: Native Stack + Bottom Tabs]
        Screens[7 Functional Screens: Overview, Floor, POS, Menu, KOT, Reports, Settings]
        Components[UI Components: BottomSheets, Cards, Steppers, MetricTiles]
    end

    subgraph State_Layer[State & Business Logic Layer]
        Zustand[Zustand Stores: useCartStore, useTableStore, useKOTStore, useSettingsStore]
        Query[TanStack Query: Server Caching, Polling & Optimistic Updates]
    end

    subgraph Hardware_Device[Hardware & Native Modules]
        Printer[ESC/POS Bluetooth Thermal Printing 58mm/80mm]
        Haptics[Expo Haptics: Tactile Touch Feedback]
        Storage[react-native-mmkv: Ultra-Fast C++ Key-Value Cache]
    end

    subgraph Network_Layer[Network & Sync Layer]
        APIClient[Axios Interceptors + Offline Request Queue]
        Backend[Backend Cafe REST / WebSocket APIs]
    end

    UI_Layer --> State_Layer
    State_Layer --> Hardware_Device
    State_Layer --> Network_Layer
    Network_Layer --> Backend
```

---

### B. Recommended Libraries (Production Grade)

| Package Category | Library Name | Rationale / Use Case |
| :--- | :--- | :--- |
| **Framework / Runtime** | `React Native 0.74+ / Expo SDK 51+` | New Architecture enabled (Fabric, TurboModules) with fast cold boots |
| **Navigation** | `@react-navigation/native`, `@react-navigation/bottom-tabs`, `@react-navigation/native-stack` | Fluid native transitions aur standard tab hierarchy |
| **State Management** | `zustand` | Lightweight, boilerplate-free state (ideal for live order cart & table status) |
| **Server State & Cache**| `@tanstack/react-query` | Automatic background polling, caching, optimistic local updates |
| **High Performance Lists**| `@shopify/flash-list` | 5x-10x faster than FlatList for 100+ recipe items rendering |
| **Bottom Sheets** | `@gorhom/bottom-sheet` | Native sliding gesture sheets for cart review, table details, and filters |
| **Animation & Gestures** | `react-native-reanimated`, `react-native-gesture-handler` | 60 FPS smooth gestures and swipe actions |
| **Icons** | `lucide-react-native` | Matching exact icons used in the React web codebase (`Coffee`, `Receipt`, `Flame`, etc.) |
| **Styling** | `nativewind` (Tailwind v4) ya strict `StyleSheet` tokens | Scalable token-based design system without messy inline styles |
| **Offline Storage** | `react-native-mmkv` | Ultra fast C++ storage engine for offline catalog & pending orders |
| **Thermal Printing** | `react-native-thermal-receipt-printer` / `esc-pos-encoder` | Bluetooth/Wi-Fi 58mm/80mm ESC/POS KOT and receipt printing |
| **Haptic Feedback** | `expo-haptics` / `react-native-haptic-feedback` | Native tactile click on item addition & ticket status bump |

---

### C. Folder Structure

```
cafe-mobile-app/
├── assets/
│   ├── fonts/
│   ├── icons/
│   └── images/
├── src/
│   ├── api/
│   │   ├── client.ts                 # Axios instance with auth & retry interceptors
│   │   └── cafeApi.ts                # getTables, getMenu, createOrder, updateOrderStatus, getReports
│   ├── components/
│   │   ├── common/
│   │   │   ├── Badge.tsx             # Status badges (Available, Occupied, Billed, Reserved)
│   │   │   ├── Button.tsx            # Haptic-enabled primary/secondary buttons
│   │   │   ├── Header.tsx            # Screen header with offline sync badge
│   │   │   └── SearchBar.tsx         # Instant debounce search input
│   │   ├── floor/
│   │   │   ├── FloorSelector.tsx     # Main Hall / Terrace / Private dining selector
│   │   │   └── TableCard.tsx         # Visual table seat tile with elapsed timer & running tab
│   │   ├── pos/
│   │   │   ├── CategoryRail.tsx      # Horizontal sliding category filter
│   │   │   ├── MenuItemCard.tsx      # Dish card with veg/non-veg indicator, price, stepper
│   │   │   ├── FloatingCartBar.tsx   # Sticky bottom bar with item count & total price
│   │   │   └── OrderTypeSelector.tsx # Dine-In / Takeaway / Delivery chips
│   │   ├── kot/
│   │   │   ├── KOTCard.tsx           # Ticket card with item checklist & elapsed timer
│   │   │   └── StatusSlider.tsx      # One-tap button (Pending -> Preparing -> Served -> Completed)
│   │   ├── reports/
│   │   │   ├── KPICard.tsx           # Metric tile with growth percentage indicator
│   │   │   └── TopItemsList.tsx      # High-velocity dish ranking list
│   │   └── printer/
│   │       └── ReceiptLayout.ts      # Byte-level ESC/POS raw payload generator for 58mm/80mm
│   ├── constants/
│   │   ├── colors.ts                 # Coffee palette tokens (#4A2E2B, #6F453C, #C68B5C, #FAF5F3)
│   │   └── layout.ts                 # Spacing, typography, and border radius tokens
│   ├── hooks/
│   │   ├── useTables.ts              # TanStack query hook for live floor tables
│   │   ├── useMenu.ts                # TanStack query hook for menu items
│   │   ├── useKOTOrders.ts           # Real-time kitchen orders hook
│   │   └── useBluetoothPrinter.ts    # Printer scan, connect, and print dispatch
│   ├── navigation/
│   │   ├── AppNavigator.tsx          # Root Stack navigator
│   │   ├── BottomTabNavigator.tsx    # Bottom tabs (Floor, POS, Kitchen, Admin/Reports)
│   │   └── types.ts                  # TypeScript navigation param list
│   ├── screens/
│   │   ├── overview/
│   │   │   └── CafeOverviewScreen.tsx# Operational overview and quick action shortcuts
│   │   ├── floor/
│   │   │   ├── FloorMapScreen.tsx    # Interactive table grid with floor tabs
│   │   │   └── TableDetailSheet.tsx  # Running order and action sheet
│   │   ├── pos/
│   │   │   ├── POSCatalogScreen.tsx  # Fast touch catalog with floating cart preview
│   │   │   └── CartCheckoutSheet.tsx # Itemized cart, 5% GST calculation, and KOT dispatch
│   │   ├── kot/
│   │   │   └── KOTBoardScreen.tsx    # Live barista and kitchen ticket board
│   │   ├── menu/
│   │   │   └── MenuMasterScreen.tsx  # Rapid toggle out-of-stock management
│   │   ├── reports/
│   │   │   └── CafeReportsScreen.tsx # Sales, payment, expense, and customer reports
│   │   └── settings/
│   │       └── CafeSettingsScreen.tsx# Profile, tax rules, sections, and Bluetooth printer setup
│   ├── store/
│   │   ├── useCartStore.ts           # Active order cart, quantities, special instructions
│   │   ├── useTableStore.ts          # Active table selection & floor filter
│   │   ├── useSettingsStore.ts       # Cached GST rate, printer settings, cafe profile
│   │   └── useOfflineQueue.ts        # Pending orders queue waiting for network sync
│   ├── types/
│   │   └── index.ts                  # Ported types from web application
│   └── utils/
│       ├── formatters.ts             # Currency formatter (₹), elapsed time calculator
│       └── thermalPrinter.ts         # ESC/POS byte commands formatter
├── package.json
└── tsconfig.json
```

---

### D. Step-by-Step Implementation Plan

1. **Step 1 — Foundation & Theming:**
   * React Native (Expo SDK 51+) project initialize karein with TypeScript.
   * Design tokens configure karein:
     * Primary Brand: `#6F453C` (Rich Espresso)
     * Surface Brand: `#FAF5F3` (Cream Latte)
     * Accent Gold: `#C68B5C` (Caramel)
     * Dark Text: `#4A2E2B` (Dark Roast)
   * Setup Lucide icons (`lucide-react-native`) and tactile haptics (`expo-haptics`).

2. **Step 2 — Data Models & API Service Layer:**
   * Web codebase ke `src/types/index.ts` se `CafeTable`, `CafeMenuItem`, `CafeOrder`, `CafeOrderItem` interfaces ko mobile `src/types/index.ts` me port karein.
   * Axios client configure karein matching all methods in `cafeService.ts` and `reportService.ts`.
   * TanStack Query provider wrap karein with background polling for live KOT tickets.

3. **Step 3 — Bottom Tab Navigation Architecture:**
   * `@react-navigation/bottom-tabs` setup karein:
     * **Floor** (`Grid` icon)
     * **POS** (`ShoppingBag` icon)
     * **Kitchen** (`Flame` icon)
     * **Reports** (`BarChart3` icon)
     * **Settings** (`Settings` icon in stack)

4. **Step 4 — Floor Table Map Screen (`FloorMapScreen.tsx`):**
   * Section filter segmented pills (`Main Hall`, `Terrace`, `Patio`).
   * 2-column table grid showing Table #, seating capacity, seated duration timer, and status colors (`Available`, `Occupied`, `Billed`, `Reserved`).
   * Tap on table opens Gorhom Bottom Sheet:
     * Available table -> "Take Order" button directly opens POS with table ID.
     * Occupied table -> Displays ongoing tab with "+ Add Items" and "Generate Bill".

5. **Step 5 — Live POS Terminal (`POSCatalogScreen.tsx`):**
   * Top search bar with debounce instant search.
   * Category filter rail (`ALL`, `COFFEE`, `BEVERAGES`, `SNACKS`, `PIZZA`, `DESSERT`).
   * `FlashList` 2-column dish card grid with Veg/Non-Veg indicators, price, and stepper buttons.
   * Bottom sticky `FloatingCartBar`: Displays "X items • ₹Total" with "View Ticket →" button.
   * Checkout Bottom Sheet: Table selector, Dine-In/Takeaway chips, subtotal + 5% GST, barista instructions, and "Dispatch KOT" action button.

6. **Step 6 — Live KDS Kitchen Queue (`KOTBoardScreen.tsx`):**
   * Ticket cards with Order #, table identifier, and elapsed countdown timer.
   * Item checklist where baristas can check off items individually as prepared.
   * Status transition slider: `Pending` -> `Preparing` -> `Served` -> `Completed`.
   * One-tap Bluetooth KOT slip print trigger.

7. **Step 7 — Menu Catalog & Instant Stock Toggle (`MenuMasterScreen.tsx`):**
   * Dish list with high-contrast toggle switches to instantly mark recipes "Available" or "Sold Out" in 1 tap, automatically updating the live POS terminal.

8. **Step 8 — Multi-Tab Business Intelligence (`CafeReportsScreen.tsx`):**
   * Sales, payment channels, expense, purchase, and customer report tabs.
   * Filter by Today, Yesterday, Last 7 Days, This Month.
   * Revenue cards, hourly peak volume breakdown, and top-selling items ranking.

9. **Step 9 — Administrative Hardware Settings (`CafeSettingsScreen.tsx`):**
   * Cafe identity and GSTIN configuration.
   * 5% GST rules, round-off toggle, and custom invoice prefix.
   * Bluetooth thermal printer discovery, 58mm/80mm paper width selector, and test slip printing.
   * Dining sections management.

10. **Step 10 — Offline Resilience & End-to-End Testing:**
    * Network drop hone par orders `MMKV` local queue me save hon aur connection resume hote hi server par dispatch hon.
    * Table selection -> Order creation -> KOT dispatch -> Food preparation -> Bill settlement -> Table reset ka complete live loop verify karein.

---
*Document updated with comprehensive analysis of all 7 Cafe management modules.*
