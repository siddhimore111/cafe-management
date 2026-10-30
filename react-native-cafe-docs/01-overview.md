# 📖 Part 1 — Project Overview

> **Cafe Management System — Full Stack Documentation**  
> React (Web) Frontend + Spring Boot Backend  
> *This is a Web app documentation intended to be migrated/referenced for React Native.*

---

## 🏗️ System Architecture

```mermaid
flowchart TD
    RN["React Native App\n(Mobile Client)"]
    RW["React Web App\n(Existing Frontend)"]
    BE["Spring Boot Backend\n(REST API — port 8080)"]
    DB["Microsoft SQL Server\n(cafe_management DB)"]
    FW["Flyway Migrations\n(V1 → V20)"]

    RN -->|"JWT Auth + REST"| BE
    RW -->|"JWT Auth + REST"| BE
    BE -->|"JPA / Hibernate"| DB
    FW -->|"Schema versioning"| DB
```

---

## 📦 Tech Stack

### Frontend (Web — `Hotel-Billing/src/cafe`)
| Layer | Technology |
|---|---|
| Framework | React 18 + TypeScript |
| Routing | React Router v6 |
| Styling | CSS Modules + Custom CSS Variables |
| Icons | Lucide React |
| State | `useState`, `useMemo`, `useRef` (local), Custom Hooks |
| i18n | Custom `cafeSettingsI18n.ts` (English, Hindi, Marathi) |
| Design System | Espresso Brown Theme (`cafeTheme.ts`) |
| PDF Sharing | `sharePdf.ts` (custom) |
| Printing | Hardware Print Service + Bluetooth Print Service |

### Backend (`backend/`)
| Layer | Technology |
|---|---|
| Framework | Spring Boot 3.5.6 |
| Language | Java 21 |
| ORM | Spring Data JPA + Hibernate |
| Database | Microsoft SQL Server 2022 |
| Migrations | Flyway (20 migration versions) |
| Security | Spring Security + JWT (JJWT 0.12.5) |
| Boilerplate | Lombok 1.18.48 |
| API Docs | SpringDoc OpenAPI (Swagger UI) |
| Monitoring | Spring Boot Actuator |
| Build Tool | Maven |

---

## 🗺️ Application Modules

| Module | Frontend File | Backend Controller | Description |
|---|---|---|---|
| Dashboard | `CafeDashboard.tsx` | `CafeDashboardController` | KPI analytics, Z-Report, real-time stats |
| Live POS | `LivePOS.tsx` | `CafeOrderController` | Point-of-sale — place orders, send KOT, billing |
| Kitchen KOT | `KitchenKOT.tsx` | `CafeKOTController` | Kitchen Order Ticket display & management |
| Table Layout | `TableLayout.tsx` / `TablesLayout.tsx` | `CafeTableController` | Table status, reservation, merge, transfer |
| Menu Management | `CafeMenuManagement.tsx` | `CafeMenuItemController` | CRUD for menu items with GST/HSN |
| Payments | `Payments.tsx` | `CafePaymentController` | Payment processing & history |
| Bills | — | `CafeBillController` | Bill generation, discount, pay, receipt |
| Reports | `CafeReports.tsx` | `CafeReportsController` | Analytics, Z-Report, GST reports |
| Purchase | `PurchaseDashboard.tsx` | `CafePurchaseController` | Suppliers, purchase orders, GRN, returns |
| Settings | `CafeSettings.tsx` | `CafeSettingController` | Business, Tax, POS, Printer, Tables, Security |
| Auth | — | `CafeAuthController` | Login, Register, User management |
| Hardware Print | — | `CafeHardwarePrinterController` | Thermal printer bill & KOT |

---

## 🎨 Design System — Espresso Theme

The UI follows a warm cafe-inspired color palette:

| Token | Color | Usage |
|---|---|---|
| `espressoBrown` | `#332218` | Sidebar, high-contrast typography |
| `oatCream` | `#FFF8F0` | Main canvas background |
| `caramelGold` | `#C18553` | Primary actions, accents |
| `mochaBrown` | `#8C5B3D` | Secondary accents, subheaders |
| `borderBeige` | `#EEDFCF` | Card borders, dividers |
| `successGreen` | `#218653` | Available, settled status |
| `errorRed` | `#C74646` | Cancelled, overdue status |

> [!TIP]
> In React Native, these tokens should be moved to a `theme.ts` or `StyleSheet` constants file so they are consistently applied across all screens.

---

## 🌐 i18n / Multi-Language Support

The app supports **3 languages**: `English`, `Hindi`, `Marathi`

- Language stored in `localStorage` key: `ajalkar_cafe_language`
- All UI labels come from `cafeSettingsI18n.ts` (1507 lines)
- DB values translated via `dbTranslate.ts`
- Custom hook: `useCafeLanguage.ts`

> [!NOTE]
> For React Native, `localStorage` must be replaced with `AsyncStorage` from `@react-native-async-storage/async-storage`.

---

## 🔐 Security Model

```
Public:  POST /api/auth/login
         POST /api/auth/register
         GET  /swagger-ui/**
         GET  /actuator/health

Protected (any authenticated):
         GET  /api/cafe/**

Role-restricted:
  ADMIN / OWNER / CAFE_ADMIN → settings update, menu CRUD, delete operations
  MANAGER                    → reports, purchase management
  CASHIER                    → bills, payments
  KITCHEN                    → KOT status updates, menu availability
```

JWT tokens are passed as `Authorization: Bearer <token>` headers.

---

## 📡 Real-time Data Strategy

The web frontend uses a **hybrid polling + event bus** model:

1. **Window Events** — `cafe_data_updated`, `cafe_settings_updated` for cross-component reactivity
2. **Polling Interval** — 20 seconds (only when browser tab is visible)
3. **Manual Refresh** — User-triggered `handleRefresh` button

> [!IMPORTANT]
> In React Native, replace window event listeners with a shared state management solution (Redux/Zustand) and use a background fetch or WebSocket for real-time updates.

---

## 🗄️ Database Schema Overview

| Table | Key Purpose |
|---|---|
| `cafe_menu_items` | Menu catalog with GST/HSN |
| `cafe_orders` | Order header (DINE_IN / TAKEAWAY / DELIVERY) |
| `cafe_order_items` | Line items per order |
| `cafe_kots` | Kitchen Order Tickets |
| `cafe_kot_items` | KOT line items |
| `cafe_bills` | Tax invoices (GST breakdown) |
| `cafe_payments` | Payment records (Cash/UPI/Card/Wallet) |
| `cafe_tables` | Table layout & status |
| `cafe_settings` | Business + POS + printer config |
| `cafe_users` | Staff accounts with roles |
| `cafe_suppliers` | Vendor/supplier master |
| `cafe_purchase_orders` | Procurement orders |
| `cafe_goods_receipts` | Goods received notes (GRN) |
| `cafe_supplier_invoices` | Supplier tax invoices |
| `cafe_purchase_returns` | Purchase return records |
| `cafe_gst_rates` | GST slab configuration |
| `cafe_hsn_codes` | HSN code master |
