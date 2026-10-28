# System Implementation Status & Real vs Mock Analysis

**Document Version:** 1.0.0  
**Project:** AJALKAR Hospitality Billing & Management Suite  
**Scope:** Functional Verification, Data Source Classification (Real API vs Mock vs LocalStorage), Code Integrity  

---

## 1. Master Module Implementation Matrix

| Module / Component | Primary File | UI Route | Data Source Classification | Backend Persistence | Production Readiness |
|---|---|---|---|---|---|
| **Auth & Security** | `LoginPage.tsx` / `SignupPage.tsx` | `/login`, `/signup` | **Real Backend API** (Spring Security + BCrypt + JWT) | `cafe_users` table | ✅ Hardened (BCrypt, HMAC-SHA256 JWT, RBAC, CORS) |
| **Onboarding Wizard** | `GetStartedPage.tsx` | `/choose-industry`, `/get-started` | **100% Mock + LocalStorage** | None (0 backend calls) | ❌ Mockup Only |
| **Cafe Overview** | `CafeDashboard.tsx` | `/cafe/dashboard` | **Real Backend API** | `cafe_orders`, `cafe_payments`, `cafe_tables` | ✅ Tenant-Isolated |
| **Cafe Tables Floor** | `TableLayout.tsx` | `/cafe/tables` | **Real Backend API** | `cafe_tables` table | ✅ Tenant-Isolated |
| **Cafe Live POS** | `LivePOS.tsx` | `/cafe/pos` | **Real Backend API** | `cafe_orders`, `cafe_kots`, `cafe_bills` | ✅ Tenant-Isolated |
| **Cafe Menu & Prices** | `CafeMenuManagement.tsx` | `/cafe/menu` | **Real Backend API** | `cafe_menu_items` table | ✅ Tenant-Isolated |
| **Cafe Kitchen KOT** | `KitchenKOT.tsx` | `/cafe/kitchen` | **Real Backend API** | `cafe_kots`, `cafe_kot_items` | ✅ Tenant-Isolated |
| **Cafe Payments** | `Payments.tsx` | `/cafe/payments` | **Real Backend API** | `cafe_payments`, `cafe_bills` | ✅ Accurate Billing & Tenant-Isolated |
| **Cafe Purchases** | `PurchaseDashboard.tsx` | `/cafe/purchase` | **Real Backend API** | `cafe_purchase_orders`, `cafe_suppliers` | ✅ Tenant-Isolated |
| **Cafe Reports & GST**| `CafeReports.tsx` | `/cafe/reports` | **Real Backend API** | `cafe_bills`, `cafe_payments` | ✅ Tenant-Isolated |
| **Cafe Settings** | `CafeSettings.tsx` | `/cafe/settings` | **Real Backend API** | `cafe_settings` table | ✅ Tenant-Isolated |
| **Hotel Dashboard** | `HotelDashboard.tsx` | `/hotel/dashboard` | **100% Mock Data** | None | ❌ Mockup Only |
| **Hotel Tables** | `Tables.tsx` (9,243 lines) | `/hotel/Tables` | **100% In-Memory State** | None (Ephemeral `useState`) | ❌ Ephemeral Mockup |
| **Hotel Bookings** | `BookingManagement.tsx` | `/hotel/bookings` | **100% Mock Data** | None | ❌ Mockup Only |
| **Hotel Guests** | `GuestDirectory.tsx` | `/hotel/guests` | **100% Mock Data** | None | ❌ Mockup Only |
| **Hotel Expenses** | `Expense.tsx` | `/expenses` | **100% Mock Data** | None | ❌ Mockup Only |
| **Mess Dashboard** | `MessDashboard.tsx` | `/mess/dashboard` | **100% Mock Data** | None | ❌ Mockup Only |
| **Mess Plans** | `MealPlans.tsx` | `/mess/plans` | **100% Mock Data** | None | ❌ Mockup Only |
| **Mess Attendance** | `DailyAttendance.tsx` | `/mess/attendance` | **100% Mock Data** | None | ❌ Mockup Only |
| **Mess Tiffin Dispatch**| `TiffinDispatch.tsx` | `/mess/tiffin` | **100% Mock Data** | None | ❌ Mockup Only |
| **Mess Weekly Menu** | `WeeklyMenu.tsx` | `/mess/menu` | **LocalStorage Only** | None | ⚠️ Client-side LocalStorage |
| **Shared Invoices** | `BillingModule.tsx` | `/billing` | **100% Mock Data** | None | ❌ Mockup Only |
| **Shared Inventory** | `InventoryModule.tsx` | `/inventory` | **100% Mock Data** | None | ❌ Mockup Only |
| **Shared Suppliers** | `SupplierModule.tsx` | `/suppliers` | **100% Mock Data** | None | ❌ Mockup Only |
| **Shared Payments Hub**| `PaymentModule.tsx` | `/payments` | **100% Mock Data** | None | ❌ Mockup Only |
| **Shared Reports** | `ReportsModule.tsx` | `/reports` | **100% Mock Data** | None | ❌ Mockup Only |
| **Pricing Plans** | `PricingPlansModule.tsx`| `/plans`, `/hotel/plans` | **100% Static Content** | None | ℹ️ Marketing / Info |

---

## 2. In-Depth Analysis of Hotel Vertical

### 2.1 The 9,243-Line Monolith: `Hotel-Billing/src/hotel/Tables.tsx`
* **Size:** 210,385 bytes across 9,243 lines in a single file.
* **Component Architecture:**
  - Encapsulates entire dining room table layouts, reservations, order creation, item customization, bill generation, and payment settlement.
  - Declares over 45 internal React state variables (`useState`).
* **Data Persistence Audit:**
  - Performs **0 HTTP calls** (`axios`, `fetch`, or `api` are not imported).
  - Uses **0 LocalStorage reads/writes**.
  - Does **not import `hotelService` or `cafeService`**.
* **Impact:** Any table created, order placed, reservation booked, or payment settled inside `hotel/Tables.tsx` lives exclusively in the user's browser RAM. As soon as the user refreshes the page (`F5`) or navigates away, **all data is wiped**.

### 2.2 Hotel Dashboard, Bookings, Guests & Expenses
* **Files:**
  - `HotelDashboard.tsx` (39,092 bytes)
  - `BookingManagement.tsx` (15,279 bytes)
  - `GuestDirectory.tsx` (8,074 bytes)
  - `Expense.tsx` (31,583 bytes)
* **Underlying Service:** `hotelService.ts`
* **Code Proof:**
  ```typescript
  // hotelService.ts
  getRooms: async (businessId = 1): Promise<HotelRoom[]> => {
    try {
      await delay(300);
      throw new Error();
    } catch {
      return FALLBACK_ROOMS;
    }
  },
  createBooking: async (bookingData: any): Promise<HotelBooking> => {
    await delay(300);
    return {} as HotelBooking; // Returns empty object! Does not save!
  }
  ```
* **Impact:** The UI renders interactive forms for "New Booking", "Check In", "Add Guest", and "Record Room Service", but clicking submit sends no data over the wire. The service returns empty `{}` objects, and the UI displays static fallback fixtures.

---

## 3. In-Depth Analysis of Mess Vertical

### 3.1 Mess Dashboard, Plans, Attendance & Tiffin
* **Files:**
  - `MessDashboard.tsx` (39,159 bytes)
  - `MealPlans.tsx` (13,612 bytes)
  - `DailyAttendance.tsx` (6,905 bytes)
  - `TiffinDispatch.tsx` (5,739 bytes)
* **Underlying Service:** `messService.ts`
* **Code Proof:**
  ```typescript
  // messService.ts
  getPlans: async (businessId = 1): Promise<MessPlan[]> => {
    try {
      await delay(300);
      throw new Error();
    } catch {
      return FALLBACK_PLANS;
    }
  },
  subscribe: async (payload: any): Promise<MessCustomer> => {
    await delay(300);
    return {} as MessCustomer; // Returns empty object!
  },
  markAttendance: async (payload: any): Promise<MessAttendance> => {
    await delay(300);
    return {} as MessAttendance; // Does not save attendance!
  }
  ```
* **Impact:** Subscriber onboarding, meal attendance counters, and tiffin route dispatches are non-functional mockups.

### 3.2 Weekly Menu (`WeeklyMenu.tsx`)
* **File:** `Hotel-Billing/src/mess/WeeklyMenu.tsx` (28,290 bytes)
* **Data Source:** **Browser LocalStorage** (`localStorage.getItem('MESS_WEEKLY_MENU')`).
* **Implementation:**
  - While `messService.saveMenuItem()` is invoked, it is a dummy delay returning `{}`.
  - The component directly calls `localStorage.setItem('MESS_WEEKLY_MENU', JSON.stringify(updatedMenu))`.
* **Impact:** Menu edits persist across reloads on the same machine/browser, but are completely isolated to that single device. Other mess staff or customers cannot see menu updates.

---

## 4. In-Depth Analysis of Shared Core Modules

### 4.1 Invoices & Billing (`BillingModule.tsx`)
* **File:** `Hotel-Billing/src/billing/BillingModule.tsx`
* **Underlying Service:** `billingService.ts`
* **Implementation:** Throws error and catches it to return `FALLBACK_INVOICES`. No backend database table exists for cross-vertical invoices.

### 4.2 Products & Inventory (`InventoryModule.tsx`)
* **File:** `Hotel-Billing/src/inventory/InventoryModule.tsx`
* **Underlying Service:** `inventoryService.ts`
* **Implementation:** Always returns `FALLBACK_PRODUCTS` (Basmati Rice, Paneer, Arabica Beans). Stock adjustments return empty `{}` objects.

### 4.3 Suppliers & Vendors (`SupplierModule.tsx`)
* **File:** `Hotel-Billing/src/suppliers/SupplierModule.tsx`
* **Underlying Service:** `supplierService.ts`
* **Implementation:** Returns `FALLBACK_SUPPLIERS`. (Note: The Cafe module has its own working supplier implementation in `CafePurchaseController.java`, but the shared module does not link to it).

### 4.4 Payments Registry (`PaymentModule.tsx`)
* **File:** `Hotel-Billing/src/payments/PaymentModule.tsx`
* **Underlying Service:** `paymentService.ts`
* **Implementation:** Returns `FALLBACK_PAYMENTS`. Does not connect to `cafe_payments`.

---

## 5. In-Depth Analysis of Cafe Vertical

The Cafe module is the **sole operational module** connected to the Spring Boot backend. However, its implementation contains notable architectural nuances:

### 5.1 Dual-State Caching Strategy (`cafeService.ts`)
* `cafeService.ts` is a 2,577-line service that maintains an internal in-memory cache object `state = { tables, menu, orders, kots, bills, ... }` and serializes it to `localStorage.getItem('AJALKAR_CAFE_SYSTEM_V4')`.
* On every API call:
  1. Requests data from Spring Boot REST API (`/api/cafe/*`).
  2. If the API succeeds, merges returned data into `state` and saves to `localStorage`.
  3. If the backend fails or is offline, it executes local fallback simulation functions so the UI continues operating smoothly in demo mode.

### 5.2 Real vs Simulated Capabilities within Cafe:
* **Real Features:**
  - Menu catalog management (CRUD, image URLs, pricing, availability toggles, HSN codes, tax rates).
  - Table configuration (CRUD, capacity, floor sections, status).
  - Live POS order creation, rounds addition, customer assignment.
  - KOT generation and status lifecycle tracking (`PENDING` → `PREPARING` → `READY` → `SERVED`).
  - Bill calculation with CGST/SGST/IGST breakdown and round-off.
  - Payment processing with cash tendered/change calculation.
  - Purchase procurement (Suppliers, POs, Goods Receipts, Supplier Invoices).
* **Simulated / Incomplete Capabilities:**
  - Printer integration: The receipt preview modals render high-fidelity HTML/CSS thermal receipts, but physical hardware ESC/POS thermal printer network/USB printing is not connected.
  - Webhooks / Food Aggregator integrations: Properties exist in `application.yml` for Swiggy, Zomato, and ONDC webhook secrets, but no webhook receivers or aggregator order ingestion controllers are implemented.

---

## 6. Phase 2: Authentication & Security Hardening Status

**Status:** Completed & Verified  
**Verification Date:** 2026-10-24  
**Automated Tests:** 13/13 passing (100%)  
**Frontend Compilation:** Clean build (`✓ built in 15.61s`, 0 TypeScript errors)

### 6.1 Completed Security Hardening Items

1. **Password Encryption & In-Flight Migration:**
   - Replaced legacy plaintext password matching with Spring Security's `BCryptPasswordEncoder` (work factor 12).
   - Implemented transparent migration: When legacy users (e.g., accounts seeded by Flyway `V17__seed_default_users.sql` or earlier) log in with their plaintext password, the system verifies the password, hashes it using BCrypt, and updates the database immediately. Subsequent logins use BCrypt verification.
   - User registration now validates minimum password strength (>= 6 characters) and hashes with BCrypt prior to persistence.
   - Removed insecure hardcoded auto-admin creation in `CafeAuthServiceImpl`.

2. **Genuine JWT Issuance & Verification:**
   - Implemented `JwtTokenProvider` using `io.jsonwebtoken` (HMAC-SHA256) with custom claims (`userId`, `businessId`, `role`, `fullName`).
   - Tokens are validated with cryptographic key signatures and expiration checks.
   - Implemented `JwtAuthenticationFilter` (`OncePerRequestFilter`), extracting Bearer tokens from incoming HTTP `Authorization` headers and loading authenticated `CafeUserPrincipal` into Spring's `SecurityContextHolder`.
   - Preserved API contract: `POST /api/auth/login` returns `{ token, tokenType: "Bearer", user, business }`, remaining 100% compatible with existing frontend clients (`LoginPage.tsx`, `api.ts`, `cafeService.ts`).

3. **Backend Route & Method-Level Authorization:**
   - Replaced permissive `.anyRequest().permitAll()` in `SecurityConfig` with an authenticated default rule.
   - Enabled `@EnableMethodSecurity(prePostEnabled = true)`.
   - Role-Based Access Control (RBAC) enforced:
     - **Reports & Analytics:** Restricted to `ADMIN`, `OWNER`, `MANAGER`, `CAFE_ADMIN`. Cashiers and Kitchen staff receive HTTP 403 Forbidden.
     - **Purchase & Suppliers:** Restricted to `ADMIN`, `OWNER`, `MANAGER`, `CAFE_ADMIN`.
     - **Settings Updates:** Restricted to `ADMIN`, `OWNER`, `CAFE_ADMIN`.
     - **User Directory:** Restricted to `ADMIN`, `OWNER`, `CAFE_ADMIN`.
     - **Menu Catalog Management:** Add/Edit/Delete restricted to `ADMIN`, `OWNER`, `MANAGER`, `CAFE_ADMIN`; Item 86/Availability toggling permitted for `KITCHEN` and `CASHIER`.
     - **Table Administration:** Add/Edit/Delete restricted to management roles; operational status updates permitted for floor staff.
     - **Billing & POS Payments:** Restricted to `ADMIN`, `OWNER`, `MANAGER`, `CAFE_ADMIN`, `CASHIER`.
     - **KOT Operations:** Accessible to kitchen and floor staff.

4. **Centralized CORS Policy:**
   - Removed conflicting `@CrossOrigin(origins = "*")` wildcard annotations from all 12 Spring Boot REST controllers.
   - Implemented centralized `CorsConfigurationSource` in `SecurityConfig` allowing trusted frontend origins:
     - `http://localhost:5173`
     - `http://127.0.0.1:5173`
     - `http://localhost:3000`
     - `http://127.0.0.1:3000`
     - Configurable production origin via `${FRONTEND_URL}`
   - Permitted credentials (`allowCredentials = true`) and exposed `Authorization` headers.

5. **Production Error & Credential Hardening:**
   - Disabled stack trace leakage in HTTP error responses:
     - `server.error.include-stacktrace: never`
     - `server.error.include-message: never`
     - `server.error.include-exception: false`
   - Refactored `GlobalExceptionHandler`: Replaced `ex.printStackTrace()` with structured SLF4J logging (`log.error(...)`); removed internal exception causes from client response bodies.
   - Added explicit handlers for `AccessDeniedException` (HTTP 403) and `AuthenticationException` (HTTP 401).
   - Removed hardcoded production database default password in `application.yml` (`${DB_PASSWORD:}`).

### 6.2 Changed & Newly Created Files

| File | Change Type | Purpose |
|---|---|---|
| `backend/pom.xml` | Modified | Added `spring-security-test` dependency |
| `backend/src/main/resources/application.yml` | Modified | Hardened server error settings, parameterized DB credentials |
| `backend/src/main/java/.../config/SecurityConfig.java` | Modified | Configured BCrypt, stateless JWT filter, origin-restricted CORS, route matchers |
| `backend/src/main/java/.../security/JwtTokenProvider.java` | Created | HMAC-SHA256 JWT generation, claim parsing, signature validation |
| `backend/src/main/java/.../security/CafeUserPrincipal.java` | Created | Spring Security `UserDetails` implementation with role authorities |
| `backend/src/main/java/.../security/CafeUserDetailsServiceImpl.java` | Created | `UserDetailsService` loading user by username or email |
| `backend/src/main/java/.../security/JwtAuthenticationFilter.java` | Created | Bearer token HTTP filter populating `SecurityContextHolder` |
| `backend/src/main/java/.../security/JwtAuthenticationEntryPoint.java` | Created | Standard JSON 401 Unauthorized handler |
| `backend/src/main/java/.../security/CustomAccessDeniedHandler.java` | Created | Standard JSON 403 Forbidden handler |
| `backend/src/main/java/.../service/impl/CafeAuthServiceImpl.java` | Modified | BCrypt password encoding, in-flight legacy migration, real JWT issuing |
| `backend/src/main/java/.../exception/GlobalExceptionHandler.java` | Modified | Replaced stack traces with SLF4J logging; added 401 and 403 handlers |
| `backend/src/main/java/.../controller/CafeAuthController.java` | Modified | Removed wildcard CORS, added RBAC on `/api/auth/users` |
| `backend/src/main/java/.../controller/CafeReportsController.java` | Modified | Removed wildcard CORS, added RBAC for management roles |
| `backend/src/main/java/.../controller/CafeDashboardController.java` | Modified | Removed wildcard CORS, added RBAC for management roles |
| `backend/src/main/java/.../controller/CafePurchaseController.java` | Modified | Removed wildcard CORS, added RBAC for management roles |
| `backend/src/main/java/.../controller/CafeSettingController.java` | Modified | Removed wildcard CORS, added RBAC on settings updates |
| `backend/src/main/java/.../controller/CafeMenuItemController.java` | Modified | Removed wildcard CORS, added RBAC on menu mutations |
| `backend/src/main/java/.../controller/CafeTableController.java` | Modified | Removed wildcard CORS, added RBAC on table configuration |
| `backend/src/main/java/.../controller/CafeBillController.java` | Modified | Removed wildcard CORS, restricted billing to cashier/management |
| `backend/src/main/java/.../controller/CafePaymentController.java` | Modified | Removed wildcard CORS, restricted payment to cashier/management |
| `backend/src/main/java/.../controller/CafeOrderController.java` | Modified | Removed wildcard CORS |
| `backend/src/main/java/.../controller/CafeKOTController.java` | Modified | Removed wildcard CORS |
| `backend/src/main/java/.../controller/CafeGstController.java` | Modified | Removed wildcard CORS, added RBAC on tax rate changes |
| `backend/src/test/java/.../security/CafeSecurityIntegrationTest.java` | Created | 9 automated security integration tests |
| `backend/src/test/java/.../CafeFullWorkflowIntegrationTest.java` | Modified | Updated with `@WithMockUser` for authenticated execution |
| `backend/src/test/java/.../CafeMenuItemControllerTest.java` | Modified | Updated with `@WithMockUser` for authenticated execution |
| `Hotel-Billing/src/cafe/cafeTheme.ts` | Modified | Fixed duplicate key TypeScript compile error `TS1117` |

### 6.3 Automated Test Execution & Verification

Executed command: `mvn test -f backend/pom.xml`
```
[INFO] -------------------------------------------------------
[INFO]  T E S T S
[INFO] -------------------------------------------------------
[INFO] Running com.ajalkar.cafe.CafeFullWorkflowIntegrationTest
[INFO] Tests run: 1, Failures: 0, Errors: 0, Skipped: 0
[INFO] Running com.ajalkar.cafe.CafeMenuItemControllerTest
[INFO] Tests run: 3, Failures: 0, Errors: 0, Skipped: 0
[INFO] Running com.ajalkar.cafe.security.CafeSecurityIntegrationTest
[INFO] Tests run: 9, Failures: 0, Errors: 0, Skipped: 0
[INFO] 
[INFO] Results:
[INFO] 
[INFO] Tests run: 13, Failures: 0, Errors: 0, Skipped: 0
[INFO] 
[INFO] ------------------------------------------------------------------------
[INFO] BUILD SUCCESS
[INFO] ------------------------------------------------------------------------
```

**Security Test Scenarios Verified:**
1. `testValidLoginReturnsJwtAndUserInfo`: Valid credentials return 200 OK, signed HMAC-SHA256 JWT, Bearer tokenType, user role `ADMIN`, and business metadata.
2. `testInvalidLoginReturnsBadRequest`: Invalid password rejected with HTTP 400 and standard error message `"Invalid username or password"`.
3. `testUnauthenticatedAccessReturns401`: Protected endpoint `/api/cafe/orders` accessed without token returns HTTP 401 Unauthorized with standard JSON error payload.
4. `testInvalidJwtReturns401`: Request with invalid/tampered token returns HTTP 401 Unauthorized.
5. `testCashierForbiddenFromReports`: User with `CASHIER` token attempting to access `/api/cafe/reports/analytics` receives HTTP 403 Forbidden.
6. `testAdminCanAccessReports`: User with `ADMIN` token accessing `/api/cafe/reports/analytics` receives HTTP 200 OK.
7. `testCashierCanAccessBills`: User with `CASHIER` token accessing permitted POS billing endpoints receives HTTP 200 OK.
8. `testLegacyPlaintextPasswordAutoMigration`: Plaintext password account logs in successfully, immediately rehashes to BCrypt in database (verified `$2a$`), and can log in on subsequent attempts.
9. `testCorsAllowedAndRejectedOrigins`: Preflight OPTIONS request from `http://localhost:5173` succeeds with `Access-Control-Allow-Origin`; untrusted origin `http://malicious-site.com` is rejected with HTTP 403.

### 6.4 Remaining Architectural Risks (Addressed in Phase 3 & Beyond)

1. **Multi-Tenancy Isolation:** Resolved in Phase 3 (see Section 7 below). All business-owned resources are bound to `SecurityUtils.getCurrentBusinessId()` with client parameter tampering blocked.
2. **Aggregator Webhook Receivers:** Swiggy, Zomato, and ONDC integration secrets are defined in properties, but webhook signature verification filters and receiver endpoints remain to be built.
3. **Login Rate Limiting:** Brute-force protection on `/api/auth/login` (such as Bucket4j or Redis-backed rate limiting) should be implemented to prevent automated dictionary attacks.

---

## 7. Phase 3: Multi-Business Data Isolation Implementation & Verification

### 7.1 Architecture & Threat Model Overview
Prior to Phase 3, the application contained critical multi-tenant data leaks:
- The database schema lacked `business_id` columns on `cafe_kots`, `cafe_bills`, and `cafe_payments`.
- Services hardcoded `1L` when creating bills, orders, KOTs, and incrementing invoice numbers (`settingService.getAndIncrementNextInvoice(1L)`).
- Reports, analytics, Z-reports, and GSTR summaries used unscoped `repository.findAll()`, aggregating financial figures across all businesses into a single tenant's report.
- Controllers defaulted `@RequestParam(defaultValue = "1") Long businessId`, meaning client callers could tamper with `?businessId=2` or omit the parameter and query another business's private records.
- Cross-entity poisoning was possible: a malicious tenant could place an order referencing a table ID or menu item ID belonging to a competitor, altering table occupancy (`OCCUPIED`) across business boundaries.

### 7.2 Implementation Details

1. **Database Schema & Migrations (`V18__add_business_id_to_kots_bills_payments.sql`):**
   - Added `business_id BIGINT NOT NULL DEFAULT 1` to `cafe_kots`, `cafe_bills`, and `cafe_payments`.
   - Created multi-tenancy composite indexes:
     - `idx_cafe_kots_biz_status` (`business_id`, `status`)
     - `idx_cafe_bills_biz_status` (`business_id`, `status`)
     - `idx_cafe_payments_biz_status` (`business_id`, `status`)
     - `idx_cafe_orders_biz_status` (`business_id`, `status`)
     - `idx_cafe_tables_biz_status` (`business_id`, `status`)
     - `idx_cafe_menu_items_biz_avail` (`business_id`, `available`)
   - Existing Flyway migrations `V1` through `V17` were untouched to protect checksum integrity.

2. **Security Infrastructure (`SecurityUtils.java`):**
   - Added `getCurrentBusinessId()`: extracts the tenant ID directly from the authenticated `CafeUserPrincipal`.
   - Added `validateAndGetBusinessId(Long clientSuppliedBusinessId)`: if client provides a business ID, strictly asserts it matches `getCurrentBusinessId()`; on mismatch, throws `AccessDeniedException` (HTTP 403 Forbidden). If null or omitted, defaults to the authenticated user's tenant ID.

3. **Domain Entities & DTOs:**
   - Added `@Column(name = "business_id", nullable = false) @Builder.Default private Long businessId = 1L;` to `CafeKOT`, `CafeBill`, and `CafePayment`.
   - Added `businessId` to DTOs: `CafeBillResponseDto`, `CafePaymentResponseDto`, `CafeKOTResponseDto`, and `SendKotRequestDto`.
   - Updated `CafeMapper` to project `businessId` in KOT and Bill response objects.

4. **Repository Tenant-Scoped Query Methods:**
   - `CafeBillRepository`: added `findByBusinessId`, `findByBusinessIdAndStatus`, `findByIdAndBusinessId`, `findByOrderIdAndBusinessId`.
   - `CafePaymentRepository`: added `findByBusinessId`, `findByBusinessIdAndStatus`, `findByIdAndBusinessId`, `findByBillIdAndBusinessId`.
   - `CafeKOTRepository`: added `findByBusinessId`, `findByBusinessIdAndStatus`, `findByBusinessIdAndStation`, `findByIdAndBusinessId`, `findByOrderIdAndBusinessId`.
   - `CafeOrderRepository`: added `findByBusinessId`, `findByIdAndBusinessId`, `findByOrderNumberAndBusinessId`, `findByTableIdAndBusinessId`.
   - `CafeTableRepository`: added `findByIdAndBusinessId`, `findByTableNumberAndBusinessId`.
   - `CafeMenuItemRepository`: added `findByIdAndBusinessId`.

5. **Service Layer Hardening:**
   - **`CafeOrderServiceImpl`**: Removed hardcoded `1L`. Validated that referenced `tableId` belongs to the caller's business (`findByIdAndBusinessId`). Validated that each referenced `menuItemId` belongs to the caller's business. Sets `order.businessId`, `kot.businessId`, and `bill.businessId` dynamically from the caller's authorized tenant context.
   - **`CafeBillServiceImpl`**: Scoped invoice counter increment (`getAndIncrementNextInvoice(order.getBusinessId())`), set `bill.businessId` and `payment.businessId`, verified tenant access on `requestBill`, `getBillById`, `getBillByOrderId`, and `payBill`.
   - **`CafePaymentServiceImpl`**: Scoped payment lookups to `findByBusinessId(bId)`, bound payments to bill tenant, added ownership verification on `processPayment` and `getPaymentById`.
   - **`CafeKOTServiceImpl`**: Scoped kitchen queue to `findByBusinessId(bId)` and validated tenant ownership on station updates and status transitions.
   - **`CafeReportsServiceImpl`**: Completely refactored `generateZReport`, `getAnalytics`, `getSalesGstReport`, `getPurchaseGstReport`, `getHsnSummaryReport`, `getGstr1PreparationReport`, `getGstr2bReconciliation`, and `getGstr3bSummary`. Replaced all unscoped `findAll()` calls with `billRepository.findByBusinessId`, `paymentRepository.findByBusinessId`, and `orderRepository.findByBusinessId`.
   - **`CafeDashboardServiceImpl`**: Scoped active orders, occupied tables, KOT pipeline, and daily revenue calculations to caller's `businessId`.
   - **`CafeTableServiceImpl`**: Replaced unscoped lookups with `findByBusinessId(bId)`; validated tenant ownership on table creation, updates, and capacity sync.
   - **`CafeMenuItemServiceImpl`**: Replaced unscoped lookups with `findByBusinessId(bId)`; validated tenant ownership on item creation, updates, deletion, and availability toggles.
   - **`CafeReceiptServiceImpl`**: Resolved business settings and order/bill models using caller's tenant context.
   - **`CafeSettingServiceImpl`**: Scoped settings lookup, invoice incrementing, and updates to caller's tenant.
   - **`CafePurchaseService`**: Validated business ownership on supplier management, purchase orders, status updates, and deletions.

6. **Controller Parameter Tampering Prevention:**
   - Removed all unsafe `defaultValue = "1"` across `CafeAuthController`, `CafeSettingController`, `CafeKOTController`, `CafeBillController`, `CafePaymentController`, `CafeOrderController`, `CafeTableController`, `CafeMenuItemController`, `CafeGstController`.
   - Bound all controller endpoints to `SecurityUtils.validateAndGetBusinessId(businessId)`, enforcing HTTP 403 on tenant ID mismatch.

### 7.3 Files Changed in Phase 3

| File | Status | Description |
|---|---|---|
| `backend/src/main/resources/db/migration/V18__add_business_id_to_kots_bills_payments.sql` | Created | Added `business_id` to KOTs, bills, payments, plus multi-tenant indexes |
| `backend/src/main/java/.../security/SecurityUtils.java` | Created | Tenant context resolution and parameter tampering validation |
| `backend/src/main/java/.../entity/CafeKOT.java` | Modified | Added `businessId` column |
| `backend/src/main/java/.../entity/CafeBill.java` | Modified | Added `businessId` column |
| `backend/src/main/java/.../entity/CafePayment.java` | Modified | Added `businessId` column |
| `backend/src/main/java/.../dto/SendKotRequestDto.java` | Modified | Added `businessId` property |
| `backend/src/main/java/.../dto/CafeBillResponseDto.java` | Modified | Added `businessId` property |
| `backend/src/main/java/.../dto/CafePaymentResponseDto.java` | Modified | Added `businessId` property |
| `backend/src/main/java/.../dto/CafeKOTResponseDto.java` | Modified | Added `businessId` property |
| `backend/src/main/java/.../util/CafeMapper.java` | Modified | Mapped `businessId` in KOT and Bill response DTOs |
| `backend/src/main/java/.../repository/CafeBillRepository.java` | Modified | Added tenant-scoped queries |
| `backend/src/main/java/.../repository/CafePaymentRepository.java` | Modified | Added tenant-scoped queries |
| `backend/src/main/java/.../repository/CafeKOTRepository.java` | Modified | Added tenant-scoped queries |
| `backend/src/main/java/.../repository/CafeOrderRepository.java` | Modified | Added tenant-scoped queries |
| `backend/src/main/java/.../repository/CafeTableRepository.java` | Modified | Added tenant-scoped queries |
| `backend/src/main/java/.../repository/CafeMenuItemRepository.java` | Modified | Added tenant-scoped queries |
| `backend/src/main/java/.../service/impl/CafeKOTServiceImpl.java` | Modified | Enforced tenant isolation in kitchen operations |
| `backend/src/main/java/.../service/impl/CafeBillServiceImpl.java` | Modified | Enforced tenant isolation in bill generation & settlement |
| `backend/src/main/java/.../service/impl/CafePaymentServiceImpl.java` | Modified | Enforced tenant isolation in payment queries & processing |
| `backend/src/main/java/.../service/impl/CafeOrderServiceImpl.java` | Modified | Enforced tenant isolation in order intake & cross-entity validation |
| `backend/src/main/java/.../service/impl/CafeReportsServiceImpl.java` | Modified | Enforced tenant isolation across analytics, Z-reports, and GSTR |
| `backend/src/main/java/.../service/impl/CafeDashboardServiceImpl.java` | Modified | Enforced tenant isolation in dashboard metrics |
| `backend/src/main/java/.../service/impl/CafeTableServiceImpl.java` | Modified | Enforced tenant isolation in table floor management |
| `backend/src/main/java/.../service/impl/CafeMenuItemServiceImpl.java` | Modified | Enforced tenant isolation in menu catalog |
| `backend/src/main/java/.../service/impl/CafeReceiptServiceImpl.java` | Modified | Enforced tenant isolation in receipt generation |
| `backend/src/main/java/.../service/impl/CafeSettingServiceImpl.java` | Modified | Enforced tenant isolation in cafe configuration |
| `backend/src/main/java/.../service/CafePurchaseService.java` | Modified | Enforced tenant isolation in purchase orders & suppliers |
| `backend/src/main/java/.../controller/CafeKOTController.java` | Modified | Added tenant validation & parameter check |
| `backend/src/main/java/.../controller/CafeBillController.java` | Modified | Added tenant validation & parameter check |
| `backend/src/main/java/.../controller/CafePaymentController.java` | Modified | Added tenant validation & parameter check |
| `backend/src/main/java/.../controller/CafeOrderController.java` | Modified | Added tenant validation & parameter check |
| `backend/src/main/java/.../controller/CafeTableController.java` | Modified | Added tenant validation & parameter check |
| `backend/src/main/java/.../controller/CafeMenuItemController.java` | Modified | Added tenant validation & parameter check |
| `backend/src/main/java/.../controller/CafeGstController.java` | Modified | Added tenant validation & parameter check |
| `backend/src/main/java/.../controller/CafeAuthController.java` | Modified | Removed unsafe default business ID `1` |
| `backend/src/main/java/.../controller/CafeSettingController.java` | Modified | Removed unsafe default business ID `1` |
| `backend/src/test/java/.../security/CafeMultiBusinessIsolationIntegrationTest.java` | Created | 6 multi-tenant end-to-end integration tests |

### 7.4 Automated Test Execution & Verification

Executed command: `mvn test -f backend/pom.xml`
```
[INFO] -------------------------------------------------------
[INFO]  T E S T S
[INFO] -------------------------------------------------------
[INFO] Running com.ajalkar.cafe.CafeFullWorkflowIntegrationTest
[INFO] Tests run: 1, Failures: 0, Errors: 0, Skipped: 0
[INFO] Running com.ajalkar.cafe.CafeMenuItemControllerTest
[INFO] Tests run: 3, Failures: 0, Errors: 0, Skipped: 0
[INFO] Running com.ajalkar.cafe.security.CafeMultiBusinessIsolationIntegrationTest
[INFO] Tests run: 6, Failures: 0, Errors: 0, Skipped: 0
[INFO] Running com.ajalkar.cafe.security.CafeSecurityIntegrationTest
[INFO] Tests run: 9, Failures: 0, Errors: 0, Skipped: 0
[INFO] 
[INFO] Results:
[INFO] 
[INFO] Tests run: 19, Failures: 0, Errors: 0, Skipped: 0
[INFO] 
[INFO] ------------------------------------------------------------------------
[INFO] BUILD SUCCESS
[INFO] ------------------------------------------------------------------------
[INFO] Total time: 01:06 min
```

Executed command: `npm run build --prefix Hotel-Billing`
```
> ajalkar-pos-billing-frontend@1.0.0 build
> tsc -b && vite build

vite v6.4.3 building for production...
✓ 1733 modules transformed.
✓ built in 15.23s
```

**Multi-Business Isolation Test Scenarios Verified:**
1. `testTableIsolationBetweenBusinesses`:
   - Business A accesses `/api/cafe/tables` and sees only Table A.
   - Business B accesses `/api/cafe/tables` and sees only Table B.
   - Business B accessing Business A's table by ID (`/api/cafe/tables/{tableAId}`) is rejected with HTTP 404/403.
   - Parameter tampering (`/api/cafe/tables?businessId=2` under Business A token) is rejected with HTTP 403 Forbidden.
2. `testMenuItemIsolationBetweenBusinesses`:
   - Business A sees MenuItem A; Business B sees MenuItem B.
   - Cross-tenant update and delete attempts are rejected with HTTP 404/403.
   - Tampered request parameter `?businessId=2` is rejected with HTTP 403 Forbidden.
3. `testCrossTenantOrderAndKotCreationPrevented`:
   - Business A order referencing Business B's table is rejected with HTTP 400 Bad Request ("Table does not exist or does not belong to your business").
   - Table occupancy poisoning prevented (Business B's table remains `AVAILABLE`).
   - Business A order referencing Business B's menu item is rejected with HTTP 400 Bad Request ("Item does not exist or does not belong to your business").
4. `testBillAndPaymentIsolation`:
   - Orders, KOTs, bills, and payments generated by Business A are completely invisible to Business B.
   - Business B cannot settle or pay Business A's bill (`/api/cafe/bills/{id}/pay` returns HTTP 404/403).
   - Business B cannot generate receipt for Business A's bill or order (`/api/cafe/bills/{id}/receipt` returns HTTP 404/403).
5. `testFinancialReportingIsolation`:
   - Settled revenue in Business A displays in Business A's `/api/cafe/reports/analytics` and `/api/cafe/reports/z-report`.
   - Business B's analytics and Z-report show `0` revenue (zero cross-tenant data leakage).
   - Tampering with query parameter (`/api/cafe/reports/analytics?businessId=2` under Business A token) is rejected with HTTP 403 Forbidden.
6. `testSettingsAndUserDirectoryIsolation`:
   - Business A settings mutations do not affect Business B.
   - User list `/api/auth/users` under Business A token returns only Business A users.
   - Tampering with `?businessId=2` on `/api/auth/users` or `/api/cafe/settings` under Business A token returns HTTP 403 Forbidden.

---

## 8. Phase 5: Authoritative Billing and Invoice Calculations Implementation & Verification

### 8.1 Architectural & Calculation Service Foundation
To eliminate calculation discrepancies between orders, bills, payments, KOTs, receipts, and frontend previews:
1. **Authoritative Billing Calculation Service (`CafeBillingCalculationService` / `CafeBillingCalculationServiceImpl`):**
   - Established as the single mathematical authority for all pricing calculations across the backend.
   - All arithmetic uses `BigDecimal` with scale 2 and `RoundingMode.HALF_UP` (floating point math strictly prohibited).
   - Shared deterministic data contract `BillingCalculationResult` encapsulates subtotal, discount, taxable base, GST breakdown (CGST, SGST, IGST), service charge, raw total, round-off, and grand total.

2. **Server-Side Price Validation & Anti-Tampering (`validateAndSnapshotItems`):**
   - Client-supplied `unitPrice` or `price` is strictly validated against the database catalog (`CafeMenuItem`) owned by the caller's tenant.
   - If a client alters the price in the HTTP request payload, the server discards the client value and enforces the authoritative catalog price.
   - Ad-hoc items without a `menuItemId` must have non-negative unit price (`unitPrice >= 0`).

3. **Historical Line-Item Price & Tax Details Snapshotting:**
   - Every `CafeOrderItem` now permanently records an order-time snapshot of:
     - `unitPrice`
     - `totalPrice`
     - `hsnCode` (default `996331` for restaurant service)
     - `taxRate`
     - `taxableAmount`
     - `cgstAmount`
     - `sgstAmount`
     - `igstAmount`
   - Future catalog price edits do not affect historical orders, bills, or tax audit reports.

4. **Idempotent Bill Generation & Duplicate Invoice Prevention:**
   - Calling `/api/cafe/bills/request` or `/api/cafe/bills/generate` repeatedly for an order reuses the existing `CafeBill` without calling `getAndIncrementNextInvoice`.
   - The invoice sequence counter increments exactly once when an invoice is created.

5. **Finalized Bill Immutability:**
   - Once a bill is marked `BillStatus.PAID` or `BillStatus.CANCELLED`:
     - Modifying items via KOT dispatch (`sendKOT` or `addRoundToOrder`) is rejected.
     - Applying discounts (`/api/cafe/bills/{id}/discount`) is rejected with HTTP 400 Bad Request.
     - Re-requesting bill (`/api/cafe/bills/request`) is rejected.
     - Settled order cancellation (`/api/cafe/orders/{id}/cancel`) is rejected.
   - `GlobalExceptionHandler` was updated to map `IllegalStateException` alongside `IllegalArgumentException` to HTTP 400 Bad Request.

### 8.2 Summary of Implemented Calculation Business Rules

| Component | Rule & Formula | Notes |
|---|---|---|
| **Subtotal** | `Σ (quantity * unitPrice)` | `quantity >= 1`, `unitPrice >= 0`, scale 2, `HALF_UP`. |
| **Discounts** | Percentage: `(subtotal * pct / 100)`; Flat: `min(subtotal, amount)` | Rejected if `< 0` or `pct > 100`. Flat discount capped at subtotal. |
| **Taxable Base** | Tax-Exclusive: `max(0, subtotal - discount)`; Tax-Inclusive: `netBase / (1 + gstRate / 100)` | Standard Indian GST Section 15(3)(a). |
| **Intra-State GST** | `cgstRate = gstRate / 2`, `sgstRate = gstRate / 2`, `cgstAmount = gstAmount / 2`, `sgstAmount = gstAmount - cgstAmount` | Applied when customer state matches cafe state (e.g. `27` MH). Odd-cent drift eliminated. |
| **Inter-State GST** | `igstRate = gstRate`, `igstAmount = gstAmount`, `cgst = 0`, `sgst = 0` | Applied when customer GSTIN state code differs from cafe state code. |
| **Composition Scheme** | `gstRate = 0`, `gstAmount = 0`, `invoiceType = "BILL_OF_SUPPLY"` | Indian composition dealers cannot charge GST to customers. |
| **GST Disabled** | `gstRate = 0`, `gstAmount = 0`, `invoiceType = "RETAIL_BILL"` | For unregistered or non-GST cafes. |
| **Service Charge** | `taxableAmount * serviceChargeRate / 100` | Applied only when `serviceChargeEnabled == true`. |
| **Round-Off** | `grandTotal = rawTotal.setScale(0, HALF_UP)`, `roundOff = grandTotal - rawTotal` | If `roundOff == false`, `grandTotal = rawTotal.setScale(2, HALF_UP)`. |

### 8.3 Unresolved Accounting Decisions (Documented for Business / Tax Review)

1. **Service Charge Taxability:**
   - *Current Implementation:* Service charge is calculated on the net taxable amount and added to raw total without applying additional GST.
   - *Alternative Interpretation:* Under Section 15(2)(c) of the CGST Act, service charges charged by restaurants can be construed as incidental expenses forming part of the value of supply, thus attracting GST (5%).
   - *Recommendation:* Keep current behavior until tax counsel confirms whether the business wishes to charge 5% GST on the service charge component.
2. **Ad-hoc Open Price Items:**
   - *Current Implementation:* Open items without `menuItemId` are permitted if `unitPrice >= 0` with default HSN `996331` and default GST rate.
   - *Alternative:* Some enterprises require manager approval or an explicit "Custom Item" permission flag to prevent cashier price overrides.
3. **Refunds & Credit Notes:**
   - *Current Implementation:* Cancelling orders whose bill is settled (`PAID`) is strictly rejected.
   - *Recommendation:* Introduce a formal Credit Note / Refund API in a future release to track reverses against GST returns (GSTR-1 Table 9B).

### 8.4 Files Changed in Phase 5

| File | Status | Description |
|---|---|---|
| `backend/src/main/java/.../dto/BillingCalculationResult.java` | Created | Deterministic DTO for billing calculations |
| `backend/src/main/java/.../service/CafeBillingCalculationService.java` | Created | Authoritative billing calculation service interface |
| `backend/src/main/java/.../service/impl/CafeBillingCalculationServiceImpl.java` | Created | Authoritative pricing engine with GST, discount, and rounding rules |
| `backend/src/main/java/.../service/impl/CafeBillServiceImpl.java` | Modified | Integrated calculation service, finalized bill protection |
| `backend/src/main/java/.../service/impl/CafeOrderServiceImpl.java` | Modified | Enforced server-side catalog pricing, snapshotting, and calculation |
| `backend/src/main/java/.../service/impl/CafePaymentServiceImpl.java` | Modified | Integrated calculation service on settlement discount updates |
| `backend/src/main/java/.../exception/GlobalExceptionHandler.java` | Modified | Mapped `IllegalStateException` to HTTP 400 Bad Request |
| `backend/src/test/java/.../billing/CafeBillingCalculationServiceTest.java` | Created | 10 unit test cases for mathematical and tax rules |
| `backend/src/test/java/.../billing/CafeBillingIntegrationTest.java` | Created | 4 end-to-end integration tests for pricing tampering, idempotency, and finalization |

### 8.5 Automated Test Execution & Verification

Executed command: `mvn test -f backend/pom.xml`
```
[INFO] -------------------------------------------------------
[INFO]  T E S T S
[INFO] -------------------------------------------------------
[INFO] Running com.ajalkar.cafe.billing.CafeBillingCalculationServiceTest
[INFO] Tests run: 10, Failures: 0, Errors: 0, Skipped: 0
[INFO] Running com.ajalkar.cafe.billing.CafeBillingIntegrationTest
[INFO] Tests run: 4, Failures: 0, Errors: 0, Skipped: 0
[INFO] Running com.ajalkar.cafe.CafeFullWorkflowIntegrationTest
[INFO] Tests run: 1, Failures: 0, Errors: 0, Skipped: 0
[INFO] Running com.ajalkar.cafe.CafeMenuItemControllerTest
[INFO] Tests run: 3, Failures: 0, Errors: 0, Skipped: 0
[INFO] Running com.ajalkar.cafe.security.CafeMultiBusinessIsolationIntegrationTest
[INFO] Tests run: 6, Failures: 0, Errors: 0, Skipped: 0
[INFO] Running com.ajalkar.cafe.security.CafeSecurityIntegrationTest
[INFO] Tests run: 9, Failures: 0, Errors: 0, Skipped: 0
[INFO] 
[INFO] Results:
[INFO] Tests run: 33, Failures: 0, Errors: 0, Skipped: 0
[INFO] BUILD SUCCESS
```

Executed command: `npm run build --prefix Hotel-Billing`
```
> ajalkar-pos-billing-frontend@1.0.0 build
> tsc -b && vite build

vite v6.4.3 building for production...
✓ 1733 modules transformed.
✓ built in 40.09s
```

---

## 9. Phase 6: Reliable Payment Settlement Status

**Status:** Completed & Verified  
**Verification Date:** 2026-10-24  
**Automated Tests:** 8/8 new settlement integration tests passing (41/41 total backend tests passing, 0 failures)  
**Frontend Compilation:** Clean build (`✓ built in 21.61s`, 0 TypeScript errors)

### 9.1 Completed Payment Settlement Hardening Items

1. **One Authoritative Payment Settlement Workflow:**
   - Unified conflicting settlement entrypoints: `/api/cafe/bills/{id}/pay` and `/api/cafe/payments/process` now execute the exact same authoritative workflow.
   - `CafeBillServiceImpl.payBill` delegates directly to `CafePaymentService.processPayment`, ensuring that invoice status, order completion, KOT clearance, table availability, cash tendering, and receipt generation are always processed under identical transaction boundaries and validations.

2. **Persistent Idempotency (`idempotency_key`):**
   - Added Flyway migration `V19__add_idempotency_and_settlement_hardening.sql` adding `idempotency_key VARCHAR(100)` to table `cafe_payments`, with composite index `idx_cafe_payments_idemp` on `(business_id, idempotency_key)`.
   - Repeated requests submitting the same `idempotencyKey` return the existing payment receipt idempotently without creating duplicate records or double-charging.
   - Submitting an idempotency key previously used for a different bill is strictly rejected with HTTP 400 Bad Request.
   - If a bill is already in `PAID` status, subsequent payment submissions return the existing receipt safely without creating redundant payment transactions.

3. **Concurrency Control & Race Condition Mitigation:**
   - Implemented pessimistic write locking via `@Lock(LockModeType.PESSIMISTIC_WRITE)` (`SELECT ... FOR UPDATE`) in `CafeBillRepository.findByIdAndBusinessIdForUpdate` and `findByBillNumberAndBusinessIdForUpdate`.
   - Simultaneous settlement requests for the same bill are serialized at the database engine level, preventing concurrent transactions from both observing an unpaid bill.
   - Added `@Version` optimistic locking to `CafeBill` (aligned with existing `@Version` on `CafeOrder` and `CafeTable`) to prevent concurrent lost updates.
   - Resilient handling of concurrent duplicate submissions: catches any database integrity collisions and returns the existing payment receipt cleanly.

4. **Authoritative Amount & Cash Tender Validation:**
   - Exact amount matching: Payment amount must equal the authoritative bill grand total (strict tolerance $\le 0.01$). Spoofed amounts are rejected with HTTP 400 Bad Request.
   - Cash tender validation: For `CASH` payments, client-supplied tendered amount must be $\ge$ the bill grand total. Change due (`tenderedAmount - grandTotal`) is calculated and saved on the payment record.
   - Payment method verification: Verified server-side against tenant's `CafeSetting` (validating `cashEnabled`, `upiEnabled`, `cardEnabled`, `walletEnabled`). Disabled methods are rejected with HTTP 400 Bad Request.
   - Cancelled bills cannot be settled: Payment requests for `CANCELLED` bills are rejected with HTTP 400 Bad Request.

5. **Explicit Atomic State Transitions:**
   - **Bill:** Transitions from `PENDING` / `BILL_REQUESTED` to `PAID`. Captures `paidAt` timestamp, `paymentId`, and `paymentMethod`.
   - **Order:** Transitions to `COMPLETED`. Items marked `SERVED`. Captures `paymentMethod` and `updatedAt`.
   - **Kitchen Orders (KOT):** All active KOTs linked to the order are marked `SERVED` with `servedAt` timestamp so they automatically clear from kitchen display screens.
   - **Table:** For dine-in orders, table transitions to `CLEANING` with `currentOrderId = null`, `currentOrderNumber = null`, and `note = "Cleaning in progress"`.

### 9.2 Settlement Guarantees & Limitations

| Aspect | Guarantee / Implementation | Limitation / Future Scope |
|---|---|---|
| **Double Charging** | Strictly prevented via tenant-scoped `(business_id, idempotency_key)` index and pessimistic write locking (`SELECT ... FOR UPDATE`). | Clients should generate UUID-based idempotency keys on payment submission. |
| **Payment Gateways** | Validated server-side; testable using controlled mock fixtures and sandboxes. | Real PG webhooks (Razorpay/Stripe) are not configured; transactions are recorded as direct POS settlements. |
| **Partial / Split Payments** | Not supported; full settlement of `grandTotal` is enforced. | Multiple partial payments per bill will require a ledger model (`cafe_payment_splits`). |
| **Refunds & Reversals** | Paid bills and completed orders cannot be cancelled. | A future release will introduce formal Credit Notes / GST reversal workflows. |

### 9.3 Files Changed in Phase 6

| File | Status | Description |
|---|---|---|
| `backend/src/main/resources/db/migration/V19__add_idempotency_and_settlement_hardening.sql` | Created | Added `idempotency_key` column, composite index, and bill `version` |
| `backend/src/main/java/.../entity/CafePayment.java` | Modified | Added `idempotencyKey` field |
| `backend/src/main/java/.../entity/CafeBill.java` | Modified | Added `@Version private Long version;` for optimistic locking |
| `backend/src/main/java/.../dto/CafePaymentResponseDto.java` | Modified | Added `tenderedAmount`, `changeAmount`, `idempotencyKey` |
| `backend/src/main/java/.../repository/CafePaymentRepository.java` | Modified | Added `findByBusinessIdAndIdempotencyKey` and `findByBillIdAndStatus` |
| `backend/src/main/java/.../repository/CafeBillRepository.java` | Modified | Added `@Lock(LockModeType.PESSIMISTIC_WRITE)` methods for update |
| `backend/src/main/java/.../service/impl/CafePaymentServiceImpl.java` | Modified | Implemented pessimistic locking, persistent idempotency, amount checks, KOT clearance |
| `backend/src/main/java/.../service/impl/CafeBillServiceImpl.java` | Modified | Unified `/bills/{id}/pay` by delegating to `CafePaymentService.processPayment` |
| `backend/src/test/java/.../billing/CafePaymentSettlementIntegrationTest.java` | Created | 8 automated tests for idempotency, concurrency, tender validation, and states |

### 9.4 Automated Test Execution & Verification

Executed command: `mvn test -Dtest=CafePaymentSettlementIntegrationTest -f backend/pom.xml`
```
[INFO] -------------------------------------------------------
[INFO]  T E S T S
[INFO] -------------------------------------------------------
[INFO] Running com.ajalkar.cafe.billing.CafePaymentSettlementIntegrationTest
[INFO] Tests run: 8, Failures: 0, Errors: 0, Skipped: 0, Time elapsed: 58.51 s -- in com.ajalkar.cafe.billing.CafePaymentSettlementIntegrationTest
[INFO] 
[INFO] Results:
[INFO] Tests run: 8, Failures: 0, Errors: 0, Skipped: 0
[INFO] BUILD SUCCESS
```

Executed command: `mvn test -f backend/pom.xml` (Full Suite)
```
[INFO] -------------------------------------------------------
[INFO]  T E S T S
[INFO] -------------------------------------------------------
[INFO] Running com.ajalkar.cafe.billing.CafeBillingCalculationServiceTest
[INFO] Tests run: 10, Failures: 0, Errors: 0, Skipped: 0
[INFO] Running com.ajalkar.cafe.billing.CafeBillingIntegrationTest
[INFO] Tests run: 4, Failures: 0, Errors: 0, Skipped: 0
[INFO] Running com.ajalkar.cafe.billing.CafePaymentSettlementIntegrationTest
[INFO] Tests run: 8, Failures: 0, Errors: 0, Skipped: 0
[INFO] Running com.ajalkar.cafe.CafeFullWorkflowIntegrationTest
[INFO] Tests run: 1, Failures: 0, Errors: 0, Skipped: 0
[INFO] Running com.ajalkar.cafe.CafeMenuItemControllerTest
[INFO] Tests run: 3, Failures: 0, Errors: 0, Skipped: 0
[INFO] Running com.ajalkar.cafe.security.CafeMultiBusinessIsolationIntegrationTest
[INFO] Tests run: 6, Failures: 0, Errors: 0, Skipped: 0
[INFO] Running com.ajalkar.cafe.security.CafeSecurityIntegrationTest
[INFO] Tests run: 9, Failures: 0, Errors: 0, Skipped: 0
[INFO] 
[INFO] Results:
[INFO] Tests run: 41, Failures: 0, Errors: 0, Skipped: 0
[INFO] BUILD SUCCESS
```

Executed command: `npm run build --prefix Hotel-Billing`
```
> ajalkar-pos-billing-frontend@1.0.0 build
> tsc -b && vite build

vite v6.4.3 building for production...
✓ 1733 modules transformed.
dist/index.html                     0.89 kB │ gzip:   0.48 kB
dist/assets/index-CdmrPkUL.css    105.26 kB │ gzip:  17.45 kB
dist/assets/index-CG7QqY6O.js   1,695.92 kB │ gzip: 377.11 kB
✓ built in 21.61s
```

---

## 10. Phase 7: Demo Data, Offline Behavior & Production Persistence Status

### 10.1 Real Production Persistence vs Prototype Preview Inventory

| Module / Feature | Backend Entity / Table | Real API Endpoints | Fallback / Mock Behavior Before Phase 7 | Phase 7 Production Hardening | Status |
|---|---|---|---|---|---|
| **Authentication & Users** | `cafe_users` | `/api/auth/login`, `/api/auth/register`, `/api/auth/me` | Fell back to `demo_token_authenticated` on any network/server failure | Fallback disabled in production (`PROD`); real 401/403/500 errors surface honestly | ✅ Production-Grade |
| **Cafe Live POS & Orders** | `cafe_orders`, `cafe_order_items` | `/api/cafe/orders/**` | Silently stored failed orders in client `localStorage` | Removed silent fallback; API errors trigger explicit user alerts | ✅ Production-Grade |
| **Cafe Kitchen KOTs** | `cafe_kots`, `cafe_kot_items` | `/api/cafe/kots/**` | Emitted fake local KOT when backend was unreachable | Real API persistence enforced; returns genuine error states | ✅ Production-Grade |
| **Cafe Billing Engine** | `cafe_bills` | `/api/cafe/bills/**` | Fell back to local browser tax/rounding calculation | Authoritative backend calculation service with order snapshot | ✅ Production-Grade |
| **Cafe Payment Settlement** | `cafe_payments` | `/api/cafe/payments/**` | Simulated payment success and cleared table locally | Strict backend settlement with persistent idempotency and pessimistic locking | ✅ Production-Grade |
| **Cafe Floor & Tables** | `cafe_tables` | `/api/cafe/tables/**` | Fell back to client-side localStorage mutations | Direct transactional backend operations; zero silent fallback | ✅ Production-Grade |
| **Cafe Menu & Categories** | `cafe_menu_items` | `/api/cafe/menu/**` | Added/edited items only in browser storage on failure | Real backend JPA persistence; raises server errors on failure | ✅ Production-Grade |
| **Cafe Purchases & Suppliers** | `cafe_purchase_orders`, `cafe_suppliers` | `/api/cafe/purchases/**`, `/api/cafe/suppliers/**` | Initialized dummy data on every startup without flag check | Dummy seeding gated by `app.seed-demo-data: false` in production | ✅ Production-Grade |
| **Hotel PMS (Bookings, Rooms, Guests)** | None (no backend tables) | None | Returned empty `{}` and showed fake `"Success"` toasts | Delineated as **Prototype Preview Mode** with product-grade `ModulePrototypeBanner` and honest UX feedback | ⚠️ Prototype Preview |
| **Mess & Tiffin Management** | None (no backend tables) | None | Stored in `localStorage` and showed fake `"Enrolled!"` toasts | Delineated as **Prototype Preview Mode** with `ModulePrototypeBanner` and honest UX feedback | ⚠️ Prototype Preview |

---

### 10.2 Production Environment Isolation: `app.seed-demo-data`

1. **Backend Configuration (`AppProperties.java` & `application.yml`):**
   - Added configuration property `app.seed-demo-data: ${SEED_DEMO_DATA:false}`.
   - In production profile (`application.yml` default), demo data seeding is **disabled by default**.
   - In local development (`application-dev.yml`), `seed-demo-data` defaults to `true` for convenient UI testing.
   - In automated test suite (`src/test/resources/application.yml`), `seed-demo-data` is strictly `false` to avoid test data pollution.

2. **Backend Seeders Hardening:**
   - `CafeDataInitializer.java`: Guarded `seedOrdersAndPayments()` with `if (appProperties.isSeedDemoData())`. Production boots will never create dummy orders, KOTs, bills, or payments.
   - `CafePurchaseDataInitializer.java`: Guarded `seedPurchaseDataIfEmpty()` with `if (!appProperties.isSeedDemoData()) return;`. Production boots will not inject dummy purchase invoices or suppliers.

---

### 10.3 Removal of Error Cloaking and Silent LocalStorage Fallbacks

1. **Global Axios Interceptor (`api.ts`):**
   - Removed the interceptor that transformed HTTP `404 Not Found` errors into fake `204 No Content` `{ data: [] }` responses.
   - All HTTP error codes (400, 401, 403, 404, 500) now cleanly reject the promise so that components and services can handle them honestly.

2. **Authentication Guard (`AuthContext.tsx`):**
   - Replaced unconditional `demo_token_authenticated` fallback with an environment check:
     ```typescript
     const isDevOrDemo = import.meta.env.DEV || import.meta.env.VITE_ENABLE_DEMO_MODE === 'true';
     if (isDevOrDemo) {
       // Demo token allowed in dev mode only
     } else {
       throw error; // Production surfaces real authentication failure
     }
     ```

3. **Cafe Service Operations (`cafeService.ts`):**
   - Audited every CRUD and state mutation method:
     - `createTable`, `transferTable`, `mergeTables`, `deleteTable`, `updateTableStatus`
     - `createMenuItem`, `updateMenuItem`
     - `sendKOT`, `requestBill`, `processPayment`, `updateKOTStatus`
   - Removed all `try/catch` fallback blocks that wrote to `localStorage` and simulated fake success responses. All methods now throw the real backend error.

4. **Hotel & Mess Services (`hotelService.ts`, `messService.ts`):**
   - Added service metadata `isBackendConnected: false` and `moduleStatus: 'PROTOTYPE_PREVIEW'`.
   - Replaced dummy `{}` responses with honest runtime notifications explaining that the backend endpoints are scheduled for subsequent architectural phases.

---

### 10.4 Polished Product-Grade UI/UX (`RULE[user_global]`)

- Created `Hotel-Billing/src/common/ModulePrototypeBanner.tsx`: A modern, collapsible React component adhering to high-end SaaS UX standards. It clearly indicates:
  - Active preview status without feeling like an unstyled AI template.
  - Planned backend engine delivery roadmap (Phase 8 for Hotel PMS, Phase 9 for Mess & Tiffin).
  - Explicit distinction between live transactional engine (Cafe POS) and modular preview engines.
- Integrated the banner and honest toast messaging across:
  - `HotelDashboard.tsx`
  - `BookingManagement.tsx`
  - `GuestDirectory.tsx`
  - `MessDashboard.tsx`
  - `MealPlans.tsx`
  - `DailyAttendance.tsx`
  - `TiffinDispatch.tsx`
  - `WeeklyMenu.tsx`

---

### 10.5 Phase 7 Verification Results

#### Backend Test Suite (`mvn test -f backend/pom.xml`)
```
[INFO] -------------------------------------------------------
[INFO]  T E S T S
[INFO] -------------------------------------------------------
[INFO] Running com.ajalkar.cafe.billing.CafeBillingCalculationServiceTest
[INFO] Tests run: 10, Failures: 0, Errors: 0, Skipped: 0
[INFO] Running com.ajalkar.cafe.billing.CafeBillingIntegrationTest
[INFO] Tests run: 4, Failures: 0, Errors: 0, Skipped: 0
[INFO] Running com.ajalkar.cafe.billing.CafePaymentSettlementIntegrationTest
[INFO] Tests run: 8, Failures: 0, Errors: 0, Skipped: 0
[INFO] Running com.ajalkar.cafe.CafeFullWorkflowIntegrationTest
[INFO] Tests run: 1, Failures: 0, Errors: 0, Skipped: 0
[INFO] Running com.ajalkar.cafe.CafeMenuItemControllerTest
[INFO] Tests run: 3, Failures: 0, Errors: 0, Skipped: 0
[INFO] Running com.ajalkar.cafe.security.CafeMultiBusinessIsolationIntegrationTest
[INFO] Tests run: 6, Failures: 0, Errors: 0, Skipped: 0
[INFO] Running com.ajalkar.cafe.security.CafeSecurityIntegrationTest
[INFO] Tests run: 9, Failures: 0, Errors: 0, Skipped: 0
[INFO] 
[INFO] Results:
[INFO] Tests run: 41, Failures: 0, Errors: 0, Skipped: 0
[INFO] BUILD SUCCESS
```

#### Frontend Production Build (`npm run build --prefix Hotel-Billing`)
```
> ajalkar-pos-billing-frontend@1.0.0 build
> tsc -b && vite build

vite v6.4.3 building for production...
✓ 1734 modules transformed.
dist/index.html                     0.89 kB │ gzip:   0.48 kB
dist/assets/index-CdmrPkUL.css    105.26 kB │ gzip:  17.45 kB
dist/assets/index-B9z1brwJ.js   1,702.20 kB │ gzip: 378.73 kB
✓ built in 24.93s
```
Zero TypeScript compilation errors across all files. All migrations V1 through V19 preserved intact.

