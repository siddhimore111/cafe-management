# ☕ Ajalkar Cafe & POS Management System
## Comprehensive Technical Project Documentation

---

### Executive Summary
The **Ajalkar Cafe & POS Management System** is an enterprise-grade, multi-tenant Point of Sale (POS), Kitchen Order Ticketing (KOT), Inventory, and Billing ecosystem. It features a responsive **Web Dashboard (React + Vite)**, a fast **Mobile POS App (React Native + Expo)**, and a robust **Spring Boot 3.5 (Java 21)** REST backend connected to **Microsoft SQL Server 2022**.

---

## 1. Frontend Architecture

The system provides two distinct frontend clients sharing the same REST API:

### 1.1 Web Application (Dashboard & Cashier Desktop POS)
- **Framework & Version**: **React 19.0.0** (`react`, `react-dom`)
- **Build Tool / Bundler**: **Vite 6.1.0** with `@vitejs/plugin-react 4.3.4`
- **Language**: **TypeScript 5.7.3**
- **Routing**: **React Router DOM v7.2.0** (`Routes`, `Route`, `Navigate`, `BrowserRouter`)
- **Styling**: Tailwind CSS & Lucide Icons (`lucide-react 0.475.0`)
- **Core Dependencies**:
  - `axios 1.7.9`: HTTP client with interceptors for JWT token handling and error handling.
  - `jspdf 4.2.1` & `jspdf-autotable 5.0.9`: Client-side digital invoice and report generation.
  - `tesseract.js 7.0.0`: OCR engine for receipt and supplier invoice scanning.
- **Key Modules & Components**:
  - `LivePOS.tsx`: Real-time cashier ordering, live item search, cart management, and split-second billing.
  - `KitchenKOT.tsx`: Live kitchen order tickets dashboard with status transitions (*PENDING* → *PREPARING* → *READY* → *SERVED*).
  - `TableLayout.tsx`: Visual dining table grid displaying statuses (*AVAILABLE*, *OCCUPIED*, *RESERVED*, *BILLING*).
  - `CafeMenuManagement.tsx`: Dynamic menu catalog management with item variations, prices, categories, and stock toggles.
  - `Payments.tsx` & `BillingModule.tsx`: Settlement history, invoice reprints, and refund logs.
  - `CafeReports.tsx`: Sales summaries, category analytics, GST reports, and cashier shift closure reports.
  - `CafeSettings.tsx`: Business details, GSTIN configuration, thermal printer configuration, tax slabs, and round-off settings.

---

### 1.2 Mobile Application (Waiter POS & Tablet KOT)
- **Framework**: **React Native 0.88.1** powered by **Expo SDK 58 (~58.0.21)**
- **Navigation**: **React Navigation v7**
  - `@react-navigation/native 7.5.1`
  - `@react-navigation/native-stack 7.21.0`
  - `@react-navigation/bottom-tabs 7.21.0`
- **Storage**: `@react-native-async-storage/async-storage 2.2.0`
- **UI & Animations**: `gsap 3.15.0`, `react-native-svg 15.16.0`, `expo-linear-gradient`, `expo-blur`
- **Printing**: Custom ESC/POS binary command builder (`escPosBuilder.ts`) paired with Bluetooth Low Energy (BLE) Thermal Printer Service (`bluetoothThermalPrinterService.ts`).
- **Screens**:
  - `POSScreen.tsx`, `KitchenScreen.tsx`, `TablesScreen.tsx`, `MenuManagementScreen.tsx`, `PaymentsScreen.tsx`, `ReportsScreen.tsx`, `SettingsScreen.tsx`.

---

## 2. Backend Architecture

### 2.1 Core Specifications
- **Java Version**: **Java 21 (LTS)**
- **Framework**: **Spring Boot 3.5.6**
- **Build Tool**: Apache Maven (Compiler release 21)
- **Boilerplate Reduction**: **Lombok 1.18.48** (`@Getter`, `@Setter`, `@Builder`, `@RequiredArgsConstructor`, `@Slf4j`)
- **API Documentation**: **SpringDoc OpenAPI 2.5.0** (Swagger UI at `/swagger-ui.html`)
- **Monitoring**: **Spring Boot Actuator** (`/actuator/health`, `/actuator/info`)

### 2.2 Controller Layer
All controllers follow RESTful conventions, returning standardized `ApiResponse<T>`:
1. `CafeAuthController`: Authentication, login, token refresh, and user profile management.
2. `CafeTableController`: Table management, visual table layouts, status updates, and occupancy tracking.
3. `CafeMenuItemController`: Menu catalog, categories, pricing, HSN codes, and item availability.
4. `CafeOrderController`: Dine-in, takeaway, and delivery order placement, cart item modifications, and status changes.
5. `CafeKOTController`: Kitchen Order Ticket generation, priority handling, and kitchen progress tracking.
6. `CafeBillController`: Authoritative invoice creation, calculation preview, and discounts.
7. `CafePaymentController`: Bill settlement, split payments (Cash, UPI, Card), and payment reconciliations.
8. `CafeHardwarePrinterController`: Operating-system level thermal printer discovery, raw ESC/POS printing, test slip printing.
9. `CafeDashboardController`: Real-time KPI metrics, active table counts, daily revenue, and pending orders.
10. `CafeReportsController`: Date-range sales reports, GST tax audit files, and top-selling item breakdowns.
11. `CafeSettingController`: Business metadata, tax settings, receipt headers/footers, and currency formatting.
12. `CafeGstController`: Master HSN tax slab mapping and rate configuration.
13. `CafePurchaseController`: Supplier master, purchase orders, goods receipts, and vendor payments.

### 2.3 Service Layer
- `CafeBillingCalculationService`: Encapsulates all monetary logic, tax computation, discount caps, and Indian rounding standard.
- `CafeOrderService` & `impl/CafeOrderServiceImpl`: Manages atomic order lifecycles and table state synchronization.
- `CafeKOTService` & `impl/CafeKOTServiceImpl`: Generates running KOT numbers per table and kitchen ticket dispatches.
- `CafeHardwarePrintService` & `impl/CafeHardwarePrintServiceImpl`: Interfaces with Java Print Service (`javax.print`) to produce raw ESC/POS receipts directly to local USB/Network thermal printers.
- `CafePaymentService` & `impl/CafePaymentServiceImpl`: Handles payment idempotency, partial settlements, and table release upon full payment.
- `CafeAuthService` & `impl/CafeAuthServiceImpl`: Validates credentials, issues JWTs, and handles multi-tenant business context.

### 2.4 Repositories Layer (Spring Data JPA)
- `CafeOrderRepository`, `CafeOrderItemRepository`, `CafeBillRepository`, `CafePaymentRepository`
- `CafeKOTRepository`, `CafeKOTItemRepository`, `CafeTableRepository`, `CafeMenuItemRepository`
- `CafeSettingRepository`, `CafeUserRepository`, `CafeGstRateRepository`, `CafeHsnCodeRepository`
- `CafeSupplierRepository`, `CafePurchaseOrderRepository`, `CafeGoodsReceiptRepository`

---

## 3. Database Architecture (Microsoft SQL Server)

- **Database Engine**: **Microsoft SQL Server 2022** (Driver: `mssql-jdbc`)
- **Migration Tool**: **Flyway Core & Flyway SQL Server** (20 versioned migrations `V1__init.sql` to `V20__add_printer_hardware_settings.sql`)
- **Isolation Pattern**: Multi-tenant architecture via foreign key column `business_id` across all transaction and master tables.

```
+---------------+        1:N        +---------------+        1:N        +-------------------+
|  cafe_tables  | ----------------- |  cafe_orders  | ----------------- |  cafe_order_items |
+---------------+                   +---------------+                   +-------------------+
                                            | 1:N                                     |
                                            |                                         | HSN Ref
                                            v                                         v
                                    +---------------+                   +-------------------+
                                    |   cafe_kots   |                   |  cafe_menu_items  |
                                    +---------------+                   +-------------------+
                                            | 1:N                                     |
                                            v                                         v
                                    +---------------+                   +-------------------+
                                    | cafe_kot_items|                   |  cafe_gst_rates   |
                                    +---------------+                   +-------------------+
                                            |
                                            v 1:1
                                    +---------------+        1:N        +-------------------+
                                    |   cafe_bills  | ----------------- |   cafe_payments   |
                                    +---------------+                   +-------------------+
```

### Key Tables & Schema Rules
| Table Name | Primary Key | Key Foreign Keys | Key Constraints & Indexes |
| :--- | :--- | :--- | :--- |
| `cafe_tables` | `id` (BIGINT) | `business_id` | `table_number` unique per business |
| `cafe_orders` | `id` (BIGINT) | `table_id`, `business_id`, `user_id` | Check constraint on `order_status` & `order_type` |
| `cafe_order_items` | `id` (BIGINT) | `order_id`, `menu_item_id` | Snapshot columns for price, tax rate, and HSN |
| `cafe_kots` | `id` (BIGINT) | `order_id`, `business_id` | `kot_number` unique sequence per order |
| `cafe_kot_items` | `id` (BIGINT) | `kot_id`, `order_item_id` | Cascade delete on KOT removal |
| `cafe_bills` | `id` (BIGINT) | `order_id`, `business_id` | `bill_number` UNIQUE; check constraints on totals |
| `cafe_payments` | `id` (BIGINT) | `bill_id`, `business_id` | `idempotency_key` UNIQUE; check on `payment_method` |
| `cafe_users` | `id` (BIGINT) | `business_id` | `username` UNIQUE, `phone` UNIQUE, BCrypt hash |
| `cafe_settings` | `id` (BIGINT) | `business_id` | 1:1 row per business entity |
| `cafe_menu_items`| `id` (BIGINT) | `business_id`, `hsn_id` | Soft delete support (`is_active` boolean) |

---

## 4. Authentication, Authorization & Security

### 4.1 Authentication Workflow
1. Client submits credentials to `POST /api/cafe/auth/login`.
2. Password checked with `BCryptPasswordEncoder` (12 rounds).
3. If valid, server generates an HMAC-SHA256 Bearer Token using `io.jsonwebtoken (jjwt 0.12.5)`.
4. Token contains claims: `userId`, `username`, `role`, and `businessId`.
5. Frontend stores token securely:
   - Web: `localStorage` (`ajalkar_token`, `ajalkar_industry`)
   - Mobile: Encrypted `@react-native-async-storage/async-storage`

### 4.2 Token Expirations
- **Access Token Validity**: 24 Hours (`86,400,000 ms`)
- **Refresh Token Validity**: 30 Days (`2,592,000,000 ms`)

### 4.3 Role-Based Access Control (RBAC)
- **ADMIN / OWNER**: Full permissions (Business setup, fiscal audit, GST configurations, user management, reports).
- **MANAGER**: Menu updates, bill settlements, discount approvals, purchase order creation.
- **CASHIER**: Live POS, bill generation, payment collection, customer receipt printing.
- **WAITER**: Table order creation, cart addition, and KOT dispatching (cannot void bills).
- **KITCHEN_STAFF**: Kitchen screen view, item preparation progress updates.

---

## 5. Billing Engine & Tax Computation

The core billing calculations are performed server-side by `CafeBillingCalculationService` to ensure zero client-side price manipulation.

### 5.1 Calculation Step-by-Step
$$\text{Base Subtotal} = \sum (\text{Validated Menu Price} \times \text{Quantity})$$

$$\text{Discount} = \min(\text{Resolved Flat or \% Discount}, \text{Subtotal})$$

$$\text{Taxable Base} = \text{Subtotal} - \text{Discount}$$

### 5.2 GST (Goods and Services Tax)
- **Intra-State Sale (Same State)**:
  $$\text{CGST} = \text{Taxable Base} \times \frac{\text{GST Rate}}{2}$$
  $$\text{SGST} = \text{Taxable Base} \times \frac{\text{GST Rate}}{2}$$
- **Inter-State Sale (Different State determined by customer GSTIN)**:
  $$\text{IGST} = \text{Taxable Base} \times \text{GST Rate}$$
- **Tax Inclusive vs Exclusive**: Automatic mathematical extraction if prices include GST:
  $$\text{Taxable Base} = \frac{\text{Gross Amount}}{1 + \text{Tax Rate}}$$

### 5.3 Service Charge & Rounding
- Configurable **Service Charge %** added to subtotal if enabled in `cafe_settings`.
- **Rounding Difference**: Rounded to the nearest integer rupee using `RoundingMode.HALF_UP` (standard Indian accounting convention).
- **Grand Total**:
  $$\text{Grand Total} = \text{Taxable Base} + \text{CGST} + \text{SGST} + \text{IGST} + \text{Service Charge} + \text{Round-off}$$

---

## 6. Printing Architecture (KOT & Invoices)

The system supports dual printing pipelines:

### 6.1 Backend Java Print Service (Desktop / Windows / POS Hardware)
- Implemented in `CafeHardwarePrintServiceImpl.java`.
- Direct integration with OS print spooler via `javax.print` and ESC/POS raw command sequences.
- **Auto-detection**: Automatically discovers thermal printers matching keywords (`pos`, `thermal`, `receipt`, `t82`, `rp32`, `80`, `58`, `esc`, `xprinter`).
- **Printer Widths**: Supports standard 80mm (48 characters/line) and 58mm (32 characters/line).

### 6.2 Mobile BLE Thermal Printer (Android / iOS)
- Implemented in `bluetoothThermalPrinterService.ts` and `escPosBuilder.ts`.
- Bluetooth scan, pairing, and ESC/POS raw byte stream transmission over RFCOMM/BLE socket.
- Modal test slips, feed & paper-cut commands, and customized logo raster printing.

### 6.3 Document Types
1. **Kitchen Order Ticket (KOT)**:
   - Order ID, Table Number, Timestamp, Server Name.
   - List of items with bold quantities.
   - Highlighted modifications/notes (e.g., *"Less Spicy"*, *"Extra Cheese"*, *"No Sugar"*).
2. **Customer Tax Invoice**:
   - Cafe Header (Business Name, Address, FSSAI License, GSTIN, Phone).
   - Invoice Number, Date, Table / Parcel marker.
   - Itemized table with HSN codes, Rates, Qty, Amount.
   - CGST / SGST split breakdown with percentages.
   - Payment mode summary (Cash / UPI / Card / Split).
   - Dynamic UPI QR Code for contactless payments and thank you footer.

---

## 7. API Architecture & Standard Endpoints

All endpoints use JSON payloads and return a uniform response envelope:
```json
{
  "success": true,
  "message": "Operation completed successfully",
  "data": { ... },
  "timestamp": "2026-10-30T19:00:00"
}
```

### Key API Endpoints
| HTTP Method | Route | Description | Access Level |
| :--- | :--- | :--- | :--- |
| `POST` | `/api/cafe/auth/login` | Authenticate user & issue JWT | Public |
| `GET` | `/api/cafe/tables` | List all tables and occupancy status | Authenticated |
| `POST` | `/api/cafe/orders` | Create new dine-in / takeaway order | Waiter, Cashier |
| `POST` | `/api/cafe/orders/{id}/items` | Add/modify cart items on active order | Waiter, Cashier |
| `POST` | `/api/cafe/orders/{id}/kot` | Dispatch new KOT to kitchen | Waiter, Cashier |
| `GET` | `/api/cafe/kots/active` | Retrieve pending & cooking KOTs | Kitchen, Cashier |
| `POST` | `/api/cafe/bills/generate` | Generate calculated bill with taxes | Cashier, Manager |
| `POST` | `/api/cafe/bills/{id}/settle` | Settle payment & free up table | Cashier, Manager |
| `GET` | `/api/cafe/hardware/printers` | List physical OS printers | Cashier, Admin |
| `POST` | `/api/cafe/hardware/print/kot/{id}` | Send KOT print job to thermal printer | Cashier, Waiter |
| `POST` | `/api/cafe/hardware/print/bill/{id}`| Send Invoice print job to thermal printer | Cashier, Manager |
| `GET` | `/api/cafe/reports/sales` | Sales and revenue report by date range | Admin, Manager |

### Global Error Handling
The backend features `@RestControllerAdvice` (`CafeGlobalExceptionHandler`):
- `400 BAD REQUEST`: Validation errors (`MethodArgumentNotValidException`), negative discounts.
- `401 UNAUTHORIZED` / `403 FORBIDDEN`: Invalid/expired JWT or insufficient role permissions.
- `404 NOT FOUND`: Target table, order, or bill does not exist (`ResourceNotFoundException`).
- `409 CONFLICT`: Optimistic locking collisions (`OptimisticLockingFailureException`) or duplicate bill numbers.

---

## 8. Configuration & Environment Variables

### 8.1 Backend (`application.yml` & Environment Overrides)
```yaml
server:
  port: 8080

spring:
  datasource:
    url: ${DB_URL:jdbc:sqlserver://localhost:1433;databaseName=cafe_management;encrypt=true;trustServerCertificate=true}
    username: ${DB_USERNAME:cafe_user}
    password: ${DB_PASSWORD:CafeApp@2026!}
  jpa:
    hibernate:
      ddl-auto: validate
  flyway:
    enabled: true
    locations: classpath:db/migration

security:
  jwt:
    secret: ${JWT_SECRET:ajalkar_cafe_super_secret_jwt_token_key_for_hmac_sha256_32bytes_min}
    expiration-ms: ${JWT_EXPIRATION:86400000}
    refresh-expiration-ms: ${REFRESH_EXPIRATION:2592000000}

app:
  frontend-url: ${FRONTEND_URL:http://localhost:5173}
```

### 8.2 Frontend Web (`.env`)
```env
VITE_API_BASE_URL=http://localhost:8080/api/cafe
```

### 8.3 Mobile App (`src/config/api.ts`)
```ts
export const API_BASE_URL = 'http://192.168.1.100:8080/api/cafe';
```

---

## 9. Testing & Quality Assurance

### 9.1 Test Suite Breakdown
The backend has comprehensive unit and integration test coverage:
1. **`CafeBillingCalculationServiceTest.java`**:
   - Unit tests verifying exact GST calculations (CGST/SGST vs IGST).
   - Tax-inclusive vs tax-exclusive mathematical extraction.
   - Discount threshold validation (preventing discounts larger than order value).
   - Correct half-up rupee round-off accuracy.
2. **`CafeBillingIntegrationTest.java`**:
   - Tests end-to-end bill calculation, invoice number sequencing, and database persistence.
3. **`CafeFullWorkflowIntegrationTest.java`**:
   - Complete lifecycle test: `Table Select` → `Order Creation` → `KOT Print` → `Bill Generation` → `Split Payment Settlement` → `Table Auto-Release`.
4. **`CafePaymentSettlementIntegrationTest.java`**:
   - Tests idempotency key protection preventing double charging or duplicate settlement records.
5. **`CafeMultiBusinessIsolationIntegrationTest.java`**:
   - Validates multi-tenancy: ensures Tenant A cannot view or modify orders, tables, or sales belonging to Tenant B.
6. **`CafeSecurityIntegrationTest.java`**:
   - Verifies protected routes reject unauthenticated requests and test role boundaries.

### 9.2 Known Nuances & Recommendations
- **Bluetooth Thermal Printers**: Android simulators require real physical hardware to perform Bluetooth BLE pairing and serial port writes.
- **Offline Resilience**: Mobile app utilizes optimistic UI updates with local cart caching in `@react-native-async-storage` during momentary Wi-Fi drops.
- **Concurrent Table Ordering**: Handled via JPA `@Version` optimistic locking to avoid race conditions when two waiters place orders on the same table simultaneously.
