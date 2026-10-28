# Comprehensive Codebase Audit & Architectural Inspection Report

**Date of Audit:** October 24, 2026  
**Auditor:** Senior Full-Stack Software Architect  
**Codebase:** Hotel, Cafe & Mess Billing Management Suite (`backend` + `Hotel-Billing`)  
**Technology Stack:**  
- **Frontend:** React 19 (`^19.0.0`), TypeScript (`~5.7.3`), Vite (`^6.1.0`), React Router DOM (`^7.2.0`), Axios (`^1.7.9`), Lucide React (`^0.475.0`)  
- **Backend:** Java 21 (JDK 21.0.12.1), Spring Boot 3.5.6, Spring Security, Spring Data JPA, Hibernate 6.6.29, Microsoft SQL Server JDBC / H2, Flyway Core & Flyway SQL Server, JJWT (`0.12.5`), Springdoc OpenAPI (`2.5.0`)  

---

## 1. Executive Summary

A comprehensive architectural and source-code audit was conducted across the entire repository without modifying any application code. The application is conceptualized as a multi-vertical SaaS hospitality and food-service platform encompassing **Hotel & Restaurant**, **Mess & Tiffin Services**, and **Cafe & Bistro POS**.

### Core Audit Discoveries:
1. **Frontend-Backend Disconnect:** While the frontend presents rich user interfaces for Hotel, Mess, Cafe, and Shared Core modules, **only the Cafe module possesses a real Java/Spring Boot backend implementation**. All Hotel, Mess, Shared Billing, Shared Inventory, Shared Payments, Shared Suppliers, and Shared Reports modules are **100% stubbed with mock data and zero database persistence**.
2. **Build Failures Confirmed:**
   - **Frontend:** `tsc -b && vite build` fails with `error TS1117: An object literal cannot have multiple properties with the same name` in `Hotel-Billing/src/cafe/cafeTheme.ts` line 46 due to a duplicate `primaryText` key.
   - **Backend:** `mvn test` builds and executes 4 integration tests successfully using an in-memory H2 database (`ddl-auto: update`), but Flyway migrations are completely disabled during testing because several Flyway SQL scripts contain MSSQL T-SQL procedural syntax incompatible with H2.
3. **Critical Security Vulnerabilities:**
   - Spring Security is configured with `.anyRequest().permitAll()`, leaving all backend endpoints exposed without authentication.
   - No JWT validation filter (`JwtAuthenticationFilter`) exists in the servlet filter chain.
   - User passwords are stored and verified in **plain text**; no password hashing (`BCryptPasswordEncoder`) is used.
   - Authentication tokens returned by `/api/auth/login` and `/api/auth/register` are arbitrary strings (`"jwt-" + UUID.randomUUID()`) rather than HMAC-SHA256 signed JWT tokens.
   - Hardcoded database credentials (`sa` / `Cafe@1234`), hardcoded JWT secrets, and hardcoded default user accounts (`admin` / `admin`, `cafe_admin` / `admin`) are committed in application configs and database migrations.
4. **Multi-Tenancy & Business Data Isolation Failures:**
   - Core domain entities `cafe_kots`, `cafe_bills`, and `cafe_payments` **do not have a `business_id` column**.
   - Multiple backend services hardcode `businessId = 1L` for order creation, bill numbering, and settings lookups.
   - Kitchen displays, Z-reports, and analytics mix data from all businesses without tenant filtering.
5. **Concurrency & Billing Integrity Risks:**
   - Payment processing has no database locking or unique constraint on `bill_id`, exposing the system to duplicate transaction generation and double charging on concurrent submissions.
   - Order-level GST calculations apply a store-wide flat tax percentage that ignores item-level GST rates and HSN codes.
6. **Severe Memory & Database Bottlenecks:**
   - Multiple service methods query `repository.findAll()` and perform in-memory Java Stream filtering across orders, payments, tables, and bills, creating OOM (Out Of Memory) risks at scale.

---

## 2. Build Verification & Automated Test Audit

### 2.1 Backend Build & Test Execution Report

* **Command Executed:** `mvn test -f backend/pom.xml`
* **Execution Environment:** Apache Maven 3.9.16, Java 21.0.12.1 (Oracle Corporation), Windows 11.
* **Test Classes Executed:**
  - `com.ajalkar.cafe.CafeMenuItemControllerTest`: 3 tests executed.
  - `com.ajalkar.cafe.CafeFullWorkflowIntegrationTest`: 1 test executed (simulates full workflow: create table → send KOT → update KOT status to preparing/served → request bill → process cash payment → complete cleaning → verify reports analytics & dashboard).
* **Execution Result:** `Tests run: 4, Failures: 0, Errors: 0, Skipped: 0`. **BUILD SUCCESS** in 3m 21s.
* **Critical Observations from Test Run:**
  1. **Profile Fallback:** Tests fall back to the `default` profile, but use configuration from `backend/src/test/resources/application.yml`.
  2. **Flyway Disabled in Tests:** `flyway.enabled: false` is configured for tests; database tables are dynamically generated using Hibernate `ddl-auto: update` on H2 in-memory (`jdbc:h2:mem:cafedb;MODE=MSSQLServer`).
  3. **Flyway Scripts Bypass:** Because Flyway is disabled in tests, MSSQL-specific procedural scripts (such as `V15__seed_cafe_dummy_reports_data.sql` which uses `DECLARE @today ...` and `SCOPE_IDENTITY()`) are never validated by H2 test runs.
  4. **Spring Security Auto-Configuration Warning:** The test log outputs:
     ```
     WARN --- [main] .s.s.UserDetailsServiceAutoConfiguration : Using generated security password: [UUID]
     Global AuthenticationManager configured with UserDetailsService bean with name inMemoryUserDetailsManager
     ```
     This confirms no custom `UserDetailsService` or Spring Security AuthenticationProvider bean is provided by the application.
  5. **Mock Data Seeding During Tests:** `CafeDataInitializer` executes automatically on context startup, inserting 8 orders, 8 bills, and 8 payments into the test database.

### 2.2 Frontend Build & TypeScript Compilation Report

* **Command Executed:** `bun run --cwd Hotel-Billing build` (`tsc -b && vite build`)
* **Execution Result:** **BUILD FAILED** (Exit code 1).
* **Compiler Error Output:**
  ```text
  $ tsc -b && vite build
  src/cafe/cafeTheme.ts(46,3): error TS1117: An object literal cannot have multiple properties with the same name.
  ```
* **Root Cause Analysis:**
  In `Hotel-Billing/src/cafe/cafeTheme.ts`:
  - Line 17: `primaryText: '#30231D',`
  - Line 46: `primaryText: '#FFFFFF',`
  Both keys are declared inside the same object literal `ESPRESSO_THEME`. TypeScript strictly disallows duplicate object properties under ECMAScript specification rules.
* **Automated Tests:**
  No frontend unit tests or end-to-end tests exist (`package.json` contains no test runner such as Vitest, Jest, or Playwright).

---

## 3. Detailed Audit Findings Matrix

### Finding 1: Unprotected Backend Endpoints & Complete Absence of JWT Filter
* **Severity:** CRITICAL
* **Category:** Security Vulnerability
* **Affected Files:**
  - `backend/src/main/java/com/ajalkar/cafe/config/SecurityConfig.java` (lines 27–40)
  - `backend/src/main/java/com/ajalkar/cafe/service/impl/CafeAuthServiceImpl.java` (line 127)
* **Code Evidence:**
  ```java
  // SecurityConfig.java
  @Bean
  public SecurityFilterChain securityFilterChain(HttpSecurity http) throws Exception {
      http
          .cors(cors -> cors.configurationSource(corsConfigurationSource()))
          .csrf(csrf -> csrf.disable())
          .sessionManagement(session -> session.sessionCreationPolicy(SessionCreationPolicy.STATELESS))
          .authorizeHttpRequests(auth -> auth
              .requestMatchers("/swagger-ui/**", "/v3/api-docs/**", "/swagger-ui.html").permitAll()
              .requestMatchers("/actuator/**").permitAll()
              // For now allow all other requests, you can secure endpoints as needed later
              .anyRequest().permitAll()
          );
      return http.build();
  }
  ```
  ```java
  // CafeAuthServiceImpl.java
  return LoginResponseDto.builder()
          .token("jwt-" + UUID.randomUUID())
          .tokenType("Bearer")
          .user(userDto)
          .business(businessDto)
          .build();
  ```
* **Business & Operational Impact:**
  Any unauthorized client or attacker on the network can access, modify, or delete orders, bills, customer contact details, tax settings, tables, and financial reports without providing any authentication token. The token issued on login is a pseudo-random UUID string rather than a cryptographically signed JWT token; even if passed, no filter inspects or validates it.
* **Recommended Fix:**
  1. Implement a genuine JWT provider using `io.jsonwebtoken` to issue signed HMAC-SHA256 tokens containing user claims (`userId`, `username`, `businessId`, `role`).
  2. Implement a `JwtAuthenticationFilter` extending `OncePerRequestFilter` to extract, validate, and set the `SecurityContextHolder` authentication token on incoming requests.
  3. Change `.anyRequest().permitAll()` to `.anyRequest().authenticated()`, permitting only `/api/auth/**`, `/actuator/health`, and Swagger endpoints.

---

### Finding 2: Plaintext Password Storage and Verification
* **Severity:** CRITICAL
* **Category:** Security Vulnerability / Data Protection
* **Affected Files:**
  - `backend/src/main/java/com/ajalkar/cafe/service/impl/CafeAuthServiceImpl.java` (lines 38–60, 76–86)
  - `backend/src/main/resources/db/migration/V17__seed_default_users.sql` (lines 1–5)
  - `backend/src/main/java/com/ajalkar/cafe/entity/CafeUser.java` (line 33)
* **Code Evidence:**
  ```java
  // CafeAuthServiceImpl.java
  if (user == null || !request.getPassword().equals(user.getPassword())) {
      throw new IllegalArgumentException("Invalid username or password");
  }
  
  // Registration saves password without hashing:
  CafeUser newUser = CafeUser.builder()
          .businessId(1L)
          .username(username)
          .password(request.getPassword()) // Raw plaintext!
          .fullName(request.getFullName())
          .email(request.getEmail())
          .phone(request.getPhone())
          .role("ADMIN")
          .active(true)
          .build();
  ```
  ```sql
  -- V17__seed_default_users.sql
  INSERT INTO cafe_users (business_id, username, password, role, active, full_name, email, phone, created_at)
  VALUES 
  (1, 'admin', 'admin', 'ADMIN', 1, 'Admin User', 'admin@ajalkar.com', '9876543210', CURRENT_TIMESTAMP),
  (1, 'cafe_admin', 'admin', 'CAFE_ADMIN', 1, 'Cafe Manager', 'cafe@ajalkar.com', '9876543211', CURRENT_TIMESTAMP);
  ```
* **Business & Operational Impact:**
  Direct violation of GDPR, PCI-DSS, and basic security compliance standards. Any database leak, SQL injection, or unauthorized DB access exposes customer and administrative passwords in cleartext.
* **Recommended Fix:**
  1. Introduce a `@Bean PasswordEncoder passwordEncoder() { return new BCryptPasswordEncoder(); }`.
  2. Hash passwords on user registration (`passwordEncoder.encode(request.getPassword())`).
  3. Validate logins using `passwordEncoder.matches(request.getPassword(), user.getPassword())`.
  4. Update Flyway migration `V17` to store BCrypt hash representations of passwords.

---

### Finding 3: Multi-Tenancy Data Leak — Absence of `business_id` in Bills, Payments, and KOTs
* **Severity:** CRITICAL
* **Category:** Business Data Isolation / Multi-Tenancy
* **Affected Files:**
  - `backend/src/main/java/com/ajalkar/cafe/entity/CafeBill.java`
  - `backend/src/main/java/com/ajalkar/cafe/entity/CafePayment.java`
  - `backend/src/main/java/com/ajalkar/cafe/entity/CafeKOT.java`
  - `backend/src/main/resources/db/migration/V2__add_cafe_dashboard_modules.sql` (lines 52–100)
  - `backend/src/main/resources/db/migration/V7__create_cafe_payments_table.sql` (lines 1–18)
  - `backend/src/main/java/com/ajalkar/cafe/service/impl/CafeReportsServiceImpl.java` (lines 42–48)
* **Code Evidence:**
  ```java
  // CafeReportsServiceImpl.java - generateZReport
  List<CafePayment> payments = paymentRepository.findAll().stream()
          .filter(p -> "SUCCESS".equalsIgnoreCase(p.getStatus()))
          .filter(p -> {
              LocalDateTime dt = p.getCompletedAt() != null ? p.getCompletedAt() : p.getCreatedAt();
              return dt != null && dt.toLocalDate().equals(targetDate);
          })
          .collect(Collectors.toList());
  // Notice: CafePayment entity has no businessId! Every payment in the DB is summed into the Z-report!
  ```
* **Business & Operational Impact:**
  If two independent cafe businesses use this backend instance, Business A's kitchen staff sees Business B's food tickets on their kitchen display screen (`/api/cafe/kots`). Furthermore, daily revenue and Z-Reports aggregate financial figures across all businesses, resulting in severe accounting contamination, incorrect tax reporting, and confidential financial leaks between tenants.
* **Recommended Fix:**
  1. Add a non-nullable `business_id BIGINT NOT NULL` column to `cafe_kots`, `cafe_bills`, and `cafe_payments` via a new Flyway migration.
  2. Map `businessId` on `CafeBill`, `CafePayment`, and `CafeKOT` JPA entities.
  3. Mandate tenant filtering on all queries (`findByBusinessIdAnd...`) and extract `businessId` from the authenticated principal rather than client request bodies.

---

### Finding 4: Hardcoded `businessId = 1L` in Service Implementations
* **Severity:** HIGH
* **Category:** Architecture / Multi-Tenancy
* **Affected Files:**
  - `backend/src/main/java/com/ajalkar/cafe/service/impl/CafeOrderServiceImpl.java` (lines 241, 302, 386)
  - `backend/src/main/java/com/ajalkar/cafe/service/impl/CafeBillServiceImpl.java` (line 217)
  - `backend/src/main/java/com/ajalkar/cafe/service/impl/CafeGstController.java` (line 36)
  - `backend/src/main/java/com/ajalkar/cafe/controller/CafeAuthController.java` (line 34)
* **Code Evidence:**
  ```java
  // CafeOrderServiceImpl.java
  CafeSetting settings = settingService.getSettings(1L); // Hardcoded business 1
  ...
  currentOrder = CafeOrder.builder()
          .businessId(1L) // Hardcoded business 1
          ...
  Long nextInv = settingService.getAndIncrementNextInvoice(1L); // Hardcoded business 1
  ```
* **Business & Operational Impact:**
  Even when a request belongs to a different registered business ID, orders, settings lookups, invoice sequences, and GST tax profiles always bind to tenant ID 1. Other registered businesses cannot maintain separate settings, invoice sequences, or order ledgers.
* **Recommended Fix:**
  Propagate the tenant's `businessId` dynamically from the authenticated user token (`SecurityContextHolder`) into all service calls. Eliminate all fallback references to `1L`.

---

### Finding 5: Race Condition & Duplicate Payment Generation
* **Severity:** HIGH
* **Category:** Concurrency / Billing Integrity
* **Affected Files:**
  - `backend/src/main/java/com/ajalkar/cafe/service/impl/CafePaymentServiceImpl.java` (lines 74–96, 173–193)
  - `backend/src/main/java/com/ajalkar/cafe/entity/CafeBill.java`
  - `backend/src/main/resources/db/migration/V7__create_cafe_payments_table.sql`
* **Code Evidence:**
  ```java
  // CafePaymentServiceImpl.java
  CafeBill bill = billRepository.findById(request.getBillId()).orElseThrow(...);
  if (bill.getStatus() == BillStatus.PAID) {
      // Return existing
  }
  ...
  String payId = "PAY-" + System.currentTimeMillis();
  CafePayment payment = CafePayment.builder().id(payId).billId(bill.getId())...build();
  paymentRepository.save(payment);
  bill.setStatus(BillStatus.PAID);
  billRepository.save(bill);
  ```
* **Business & Operational Impact:**
  `CafeBill` has no `@Version` field for optimistic locking. The `cafe_payments` table has no unique constraint on `bill_id`. If two POS cashiers or mobile waiters simultaneously click "Settle Bill" for the same table, both requests will read the bill before either commits `status = PAID`. Both insert separate `CafePayment` records, leading to duplicate revenue records, corrupted accounting ledgers, and duplicate charges.
* **Recommended Fix:**
  1. Add a unique index on `cafe_payments(bill_id)` in Flyway migrations so duplicate payments for the same bill are physically rejected by the database.
  2. Add `@Version private Long version;` to `CafeBill` for optimistic locking, or use `SELECT ... FOR UPDATE` (pessimistic write lock) when querying `billRepository.findByIdForUpdate(billId)`.

---

### Finding 6: Memory Exhaustion via `repository.findAll()` Streaming
* **Severity:** HIGH
* **Category:** Performance Bottleneck / Stability
* **Affected Files:**
  - `backend/src/main/java/com/ajalkar/cafe/service/impl/CafePaymentServiceImpl.java` (lines 55, 80)
  - `backend/src/main/java/com/ajalkar/cafe/service/impl/CafeOrderServiceImpl.java` (lines 37, 67)
  - `backend/src/main/java/com/ajalkar/cafe/service/impl/CafeBillServiceImpl.java` (lines 66, 95)
  - `backend/src/main/java/com/ajalkar/cafe/service/impl/CafeDashboardServiceImpl.java` (lines 40, 54, 66)
  - `backend/src/main/java/com/ajalkar/cafe/service/impl/CafeTableServiceImpl.java` (line 123)
* **Code Evidence:**
  ```java
  // CafePaymentServiceImpl.java line 80
  CafePayment existingPayment = paymentRepository.findAll().stream()
          .filter(p -> bill.getId().equals(p.getBillId()) || (bill.getPaymentId() != null && bill.getPaymentId().equals(p.getId())))
          .findFirst().orElse(null);
  
  // CafeOrderServiceImpl.java line 67
  List<CafeOrder> orders = orderRepository.findAll();
  return orders.stream().filter(o -> ...).findFirst().orElse(null);
  
  // CafeDashboardServiceImpl.java line 40
  List<CafePayment> allPayments = paymentRepository.findAll();
  ```
* **Business & Operational Impact:**
  As historical transaction volume grows (e.g. 50,000+ orders and payments), loading entire database tables into Java heap memory on every dashboard refresh, payment process, or bill calculation will cause severe garbage collection pauses, sluggish UI response times, and eventually fatal `java.lang.OutOfMemoryError` server crashes.
* **Recommended Fix:**
  Replace all `findAll().stream().filter(...)` calls with targeted Spring Data JPA repository derived query methods or JPQL queries (e.g. `paymentRepository.findByBillId(billId)`, `orderRepository.findByTableIdAndStatusNotIn(...)`, `paymentRepository.sumTodayRevenueByBusinessId(...)`).

---

### Finding 7: Flat GST Calculation Overrides Item-Level GST & HSN Codes
* **Severity:** MEDIUM
* **Category:** Billing & Tax Accuracy
* **Affected Files:**
  - `backend/src/main/java/com/ajalkar/cafe/service/impl/CafeBillServiceImpl.java` (lines 144–209)
  - `backend/src/main/java/com/ajalkar/cafe/service/impl/CafeOrderServiceImpl.java` (lines 266–279, 453–470)
* **Code Evidence:**
  ```java
  // CafeBillServiceImpl.java
  BigDecimal scAmount = taxable.multiply(scRate).divide(BigDecimal.valueOf(100), 2, RoundingMode.HALF_UP);
  BigDecimal rawTotal = isTaxInclusive
          ? subtotal.subtract(discount).add(scAmount)
          : taxable.add(gstAmount).add(scAmount);
  ```
* **Business & Operational Impact:**
  While the migration `V13__add_gst_and_hsn_support.sql` introduced `hsn_code`, `tax_rate`, and `taxable_amount` on `cafe_order_items`, `CafeOrderServiceImpl` leaves these columns `NULL` when orders are placed from POS. The bill calculation service then computes tax by applying one flat store-level tax rate (`settings.getGstRate()`) across the entire bill. In Indian GST regulations for food establishments and bakeries, packaged beverages, confectionery, and restaurant dine-in carry different GST slabs (5%, 12%, 18%). Customers receive incorrect tax invoices, leading to statutory non-compliance.
* **Recommended Fix:**
  Calculate GST on an itemized basis during order entry: inherit `tax_rate` and `hsn_code` from `CafeMenuItem` to `CafeOrderItem`, compute itemized taxable, CGST, and SGST amounts, and sum them into the `CafeBill` totals.

---

### Finding 8: Production Contamination via Mandatory Dummy Data Initializers
* **Severity:** MEDIUM
* **Category:** Configuration & Database Hygiene
* **Affected Files:**
  - `backend/src/main/java/com/ajalkar/cafe/config/CafeDataInitializer.java`
  - `backend/src/main/java/com/ajalkar/cafe/config/CafePurchaseDataInitializer.java`
  - `backend/src/main/resources/db/migration/V12__seed_cafe_purchase_dummy_data.sql`
  - `backend/src/main/resources/db/migration/V15__seed_cafe_dummy_reports_data.sql`
* **Code Evidence:**
  `CafeDataInitializer.java` and `CafePurchaseDataInitializer.java` are `@Component` classes implementing `CommandLineRunner`. Whenever the Spring Boot application boots with an empty database:
  - 8 completed dummy orders, bills, and payments are inserted into production tables.
  - 6 dummy suppliers, 6 purchase orders with mock items, and goods receipts are created.
* **Business & Operational Impact:**
  When deployed in a production environment, fresh client databases will immediately be populated with fabricated sales figures (₹34,500 Blue Tokai orders, dummy guest names like Rohan Sharma), falsifying financial analytics and contaminating accounting records.
* **Recommended Fix:**
  1. Gate all demo-data initializers behind a Spring profile: `@Profile("demo | dev")`.
  2. Separate dummy data migrations out of the production migration baseline into optional seed scripts.

---

### Finding 9: Frontend Silent Error Swallowing and 404 Cloaking
* **Severity:** MEDIUM
* **Category:** Reliability & Error Handling
* **Affected Files:**
  - `Hotel-Billing/src/services/api.ts` (lines 31–46)
  - `Hotel-Billing/src/services/cafeService.ts` (over 18 occurrences of empty `catch {}`)
* **Code Evidence:**
  ```typescript
  // api.ts lines 31-46
  // Gracefully handle 404s on GET requests so optional resource lookups don't trigger console errors
  api.interceptors.response.use(
    (response) => response,
    (error) => {
      if (error?.response?.status === 404 && error?.config?.method?.toLowerCase() === 'get') {
        return Promise.resolve({
          data: null,
          status: 204,
          statusText: 'No Content',
          headers: error.response?.headers || {},
          config: error.config,
        });
      }
      return Promise.reject(error);
    }
  );
  ```
* **Business & Operational Impact:**
  1. The Axios response interceptor intercepts HTTP 404 responses on GET requests and transforms them into successful HTTP 204 responses with `data: null`. This hides broken routes, missing resources, and misconfigured API URLs from developers and monitoring tools.
  2. Over 30 silent `catch {}` blocks across `cafeService.ts` and components suppress real backend failures (such as database connectivity issues or 500 errors), making production issues exceedingly difficult to diagnose.
* **Recommended Fix:**
  Remove the 404-swallowing interceptor in `api.ts`. Let HTTP 404 reject normally so service layers can handle resource absence explicitly. Replace empty catch blocks with structured logging or user-facing notification toasts.

---

### Finding 10: Inconsistent Duplicate Components and Dead Navigation Links
* **Severity:** LOW
* **Category:** Code Quality & Maintenance
* **Affected Files:**
  - `Hotel-Billing/src/purchase/PurchaseDashboard.jsx` (100 KB `.jsx` duplicate)
  - `Hotel-Billing/src/cafe/PurchaseDashboard.tsx` (116 KB `.tsx` version)
  - `Hotel-Billing/src/purchase/Sidebar.jsx` (0-byte empty file)
  - `Hotel-Billing/src/common/Sidebar.tsx` (lines 318, 321, 383)
  - `Hotel-Billing/src/routes/AppRoutes.tsx` (lines 318–324)
* **Code Evidence:**
  - `Sidebar.tsx` contains links to `/branches` which does not exist in `AppRoutes.tsx`.
  - `Sidebar.tsx` links `/settings` under Hotel and Mess modules, but `AppRoutes.tsx` routes `/settings` directly to `<CafeSettings />`.
  - Two parallel implementations of `PurchaseDashboard` exist: one in `.jsx` under `src/purchase/` and one in `.tsx` under `src/cafe/`.
* **Business & Operational Impact:**
  User confusion when navigating to dead links or viewing cafe-specific printer settings while in the Hotel management view. Code maintenance overhead due to duplicate purchase logic.
* **Recommended Fix:**
  Consolidate `PurchaseDashboard` into a unified TypeScript module, remove the 0-byte `Sidebar.jsx`, implement dedicated or disabled state for `/branches`, and render industry-specific settings components.
