# System Architecture & Technical Design Document

**Document Version:** 1.0.0  
**Project:** AJALKAR Hospitality Billing & Management Suite  
**Scope:** Architecture, Domain Modeling, Multi-Tenancy, Security & Infrastructure  

---

## 1. High-Level Architectural Overview

The AJALKAR Hospitality Suite is structured as a decoupled client-server architecture consisting of a Single Page Application (SPA) frontend and a RESTful Spring Boot backend microservice.

```mermaid
graph TD
    User["End User (POS Cashier / Waiter / Admin)"] -->|HTTPS / Port 5173| Frontend["React 19 SPA (Vite Dev / Nginx Dist)"]
    Frontend -->|Reverse Proxy /api/*| Backend["Spring Boot 3.5.6 Backend (Port 8080)"]
    Backend -->|Spring Security Filter| Sec["Security Filter Chain (Currently permitAll)"]
    Sec -->|Dispatch| Controllers["REST Controllers (/api/cafe/*, /api/auth/*)"]
    Controllers -->|Business Logic| Services["Service Layer (Cafe*ServiceImpl)"]
    Services -->|Object Relational Mapping| JPA["Spring Data JPA / Hibernate ORM"]
    JPA -->|JDBC Connection Pool HikariCP| DB[("Database: MSSQL 2022 / H2 in-memory")]
    Flyway["Flyway Database Migration (V1..V17)"] -.->|DDL & Seed Migration| DB
```

### Architectural Tiers:
1. **Client Tier (Web SPA):** Built on React 19, TypeScript, and Vite. The UI routes users into isolated vertical workspaces: Hotel, Mess, and Cafe.
2. **Gateway / Reverse Proxy Tier:** Vite proxy (in development) forwards `/api/*` and `/actuator/*` traffic from `http://localhost:5173` to `http://localhost:8080`.
3. **Application Service Tier:** Java 21, Spring Boot 3.5.6 Web application exposing JSON REST APIs.
4. **Data Persistence Tier:** Spring Data JPA with Hibernate 6.6, supporting Microsoft SQL Server 2022 in production (`application.yml`) and H2 in-memory database in development (`application-dev.yml`). Database schema versioning is driven by Flyway (`db/migration/V1__init.sql` through `V17__seed_default_users.sql`).

---

## 2. Technology Stack Breakdown

| Layer | Technology | Version | Purpose in Codebase |
|---|---|---|---|
| **Frontend Framework** | React | `19.0.0` | Declarative component UI rendering |
| **Frontend Language** | TypeScript | `~5.7.3` | Type definitions and compiler type safety |
| **Frontend Bundler** | Vite | `6.1.0` | Fast HMR dev server and production Rollup build |
| **Routing** | React Router DOM | `7.2.0` | Client-side routing, layout nesting, industry guards |
| **HTTP Client** | Axios | `1.7.9` | REST API invocations, request/response interceptors |
| **Iconography** | Lucide React | `0.475.0` | Modern SVG iconography across navigation & POS |
| **Backend Runtime** | Java SDK | `21.0.12.1` | Modern LTS Java runtime environment |
| **Backend Framework** | Spring Boot | `3.5.6` | Auto-configuration, REST MVC, transaction management |
| **Security Framework** | Spring Security | `3.5.6` | Web security, filter chains, session management |
| **Data Access** | Spring Data JPA / Hibernate | `6.6.29.Final` | Repository abstraction and ORM data mappings |
| **Connection Pooling** | HikariCP | `5.1.0` | High-performance JDBC connection pooling |
| **Primary Database Driver** | MSSQL JDBC Driver | `12.8.1.jre11` | Production connectivity to Microsoft SQL Server 2022 |
| **Dev / In-Memory DB** | H2 Database Engine | `2.3.232` | Local dev and automated testing database |
| **Database Migrations** | Flyway Core & SQLServer | `10.x` | Version-controlled database schema migration |
| **JWT Utilities** | JJWT (API, Impl, Jackson) | `0.12.5` | Intended JSON Web Token generation & parsing |
| **API Documentation** | Springdoc OpenAPI | `2.5.0` | Swagger UI (`/swagger-ui.html`) API interactive docs |
| **Boilerplate Reduction** | Project Lombok | `1.18.48` | Getters, Setters, Builders, and Slf4j logging |

---

## 3. Domain Model & Entity Relationship Architecture

The diagram below reflects the **actual database schema and JPA entities** implemented in the backend:

```mermaid
erDiagram
    CAFE_USERS {
        bigint id PK
        bigint business_id
        varchar username UK
        varchar password
        varchar role
        bit active
        varchar full_name
        varchar email
        varchar phone
        datetime2 created_at
    }

    CAFE_SETTINGS {
        bigint id PK
        bigint business_id UK
        varchar restaurant_name
        varchar legal_name
        varchar trade_name
        varchar state
        varchar state_code
        varchar gst_number
        bit gst_enabled
        decimal gst_rate
        bit service_charge_enabled
        decimal service_charge_rate
        bit round_off
        bit tax_inclusive_pricing
        bigint next_invoice
        varchar invoice_prefix
        varchar order_prefix
    }

    CAFE_TABLES {
        bigint id PK
        bigint business_id
        varchar table_number
        int seating_capacity
        varchar status
        varchar section
        bigint current_order_id
        varchar current_order_number
        int guests
        varchar time
        varchar note
        bigint merged_into_table_id FK
        bigint version
    }

    CAFE_MENU_ITEMS {
        bigint id PK
        bigint business_id
        varchar category_name
        varchar item_name
        varchar description
        decimal price
        bit vegetarian
        int preparation_time_mins
        bit available
        varchar image
        varchar hsn_code
        decimal tax_rate
    }

    CAFE_ORDERS {
        bigint id PK
        bigint business_id
        bigint table_id
        varchar table_number
        varchar order_number UK
        varchar order_type
        varchar status
        decimal subtotal
        decimal taxable_amount
        decimal tax_amount
        decimal cgst_amount
        decimal sgst_amount
        decimal igst_amount
        decimal discount_amount
        decimal service_charge_amount
        decimal round_off_amount
        decimal total_amount
        varchar notes
        varchar customer_name
        varchar customer_phone
        varchar customer_gstin
        varchar delivery_address
        varchar bill_id
        varchar payment_method
        bigint version
        datetime2 created_at
        datetime2 updated_at
    }

    CAFE_ORDER_ITEMS {
        bigint id PK
        bigint order_id FK
        bigint menu_item_id
        varchar item_name
        int quantity
        decimal unit_price
        decimal total_price
        varchar special_instructions
        varchar notes
        varchar variant
        varchar kot_id
        varchar status
        varchar hsn_code
        decimal tax_rate
        decimal taxable_amount
        decimal cgst_amount
        decimal sgst_amount
        decimal igst_amount
    }

    CAFE_KOTS {
        varchar id PK
        varchar kot_number UK
        bigint order_id
        varchar order_number
        bigint table_id
        varchar table_number
        varchar order_type
        varchar status
        varchar priority
        varchar notes
        varchar station
        varchar customer_name
        varchar customer_phone
        varchar delivery_address
        datetime2 created_at
        datetime2 served_at
    }

    CAFE_KOT_ITEMS {
        bigint id PK
        varchar kot_id FK
        bigint menu_item_id
        varchar item_name
        int quantity
        varchar notes
        varchar variant
        varchar image
    }

    CAFE_BILLS {
        varchar id PK
        varchar bill_number UK
        bigint order_id
        varchar order_number
        bigint table_id
        varchar table_number
        varchar order_type
        varchar customer_name
        varchar customer_phone
        varchar delivery_address
        decimal subtotal
        decimal taxable_amount
        decimal gst_rate
        decimal gst_amount
        decimal cgst_rate
        decimal cgst_amount
        decimal sgst_rate
        decimal sgst_amount
        decimal igst_rate
        decimal igst_amount
        varchar customer_gstin
        varchar place_of_supply
        varchar registration_type
        decimal service_charge_rate
        decimal service_charge_amount
        decimal discount_amount
        decimal round_off
        decimal grand_total
        varchar status
        varchar payment_id
        varchar payment_method
        datetime2 created_at
        datetime2 paid_at
    }

    CAFE_PAYMENTS {
        varchar id PK
        varchar payment_id UK
        varchar bill_id
        varchar bill_number
        bigint order_id
        varchar order_number
        bigint table_id
        varchar table_number
        varchar customer_name
        decimal amount
        varchar payment_method
        varchar transaction_ref
        varchar status
        decimal tendered_amount
        decimal change_amount
        varchar notes
        datetime2 created_at
        datetime2 completed_at
    }

    CAFE_ORDERS ||--o{ CAFE_ORDER_ITEMS : "contains"
    CAFE_KOTS ||--o{ CAFE_KOT_ITEMS : "contains"
    CAFE_TABLES ||--o| CAFE_TABLES : "merged_into"
```

### Critical Architectural Observations from the ER Model:
1. **Missing Foreign Keys:**
   - `CAFE_BILLS` references `order_id`, but has **no database foreign key constraint** referencing `CAFE_ORDERS(id)`.
   - `CAFE_PAYMENTS` references `bill_id` and `order_id`, but has **no foreign key constraint** referencing `CAFE_BILLS(id)` or `CAFE_ORDERS(id)`.
   - `CAFE_KOTS` references `order_id`, but has **no foreign key constraint** referencing `CAFE_ORDERS(id)`.
2. **Missing Multi-Tenancy Columns:**
   - Notice that `CAFE_KOTS`, `CAFE_BILLS`, and `CAFE_PAYMENTS` **lack a `business_id` column completely**.
3. **Optimistic Locking Gaps:**
   - `CAFE_ORDERS` and `CAFE_TABLES` have `@Version private Long version;`.
   - `CAFE_BILLS` and `CAFE_PAYMENTS` **do not have a version column**, leaving payment state transitions exposed to concurrency conflicts.

---

## 4. Multi-Industry & Multi-Tenant Architecture: Intended vs Reality

### 4.1 Intended Architecture
The system was conceived to provide a multi-vertical hospitality SaaS solution:
* **Hotel Vertical:** Room inventory, night rates, guest KYC directory, room booking management, check-in/check-out flows, room dining charges.
* **Mess Vertical:** Meal plan subscriptions, daily lunch/dinner attendance, tiffin delivery routing, weekly nutritional menus.
* **Cafe Vertical:** Visual table grid, quick counter POS, instant KOT kitchen routing, split bills, thermal receipts, barista inventory.
* **Shared Business Core:** Cross-industry unified billing, inventory catalog, stock movements, supplier POs, payments registry, consolidated analytics.

```mermaid
graph TD
    subgraph Conceptual Platform
        Tenant["Authenticated Business Profile"]
        Tenant -->|Industry: HOTEL| H_Mod["Hotel Management (Rooms, Bookings, Guests)"]
        Tenant -->|Industry: MESS| M_Mod["Mess & Tiffin (Plans, Attendance, Menus)"]
        Tenant -->|Industry: CAFE| C_Mod["Cafe & Bistro POS (Tables, KOT, Bills, Stock)"]
        H_Mod --> Shared["Shared Core: Invoices, Inventory, Suppliers, Reports"]
        M_Mod --> Shared
        C_Mod --> Shared
    end
```

### 4.2 Actual Codebase Reality
1. **Backend Disconnect:**
   - The Spring Boot backend only contains the package `com.ajalkar.cafe`.
   - There are **0 Hotel entities**, **0 Hotel controllers**, **0 Mess entities**, **0 Mess controllers**, **0 Shared Inventory tables**, and **0 Shared Invoice tables** in the database.
2. **Frontend Isolation via Client State Only:**
   - Industry isolation is enforced purely on the client side inside `Hotel-Billing/src/routes/IndustryGuard.tsx` by inspecting `localStorage.getItem('ajalkar_industry')`.
   - If a user manually changes this localStorage key to `HOTEL`, the frontend displays the Hotel UI; if changed to `MESS`, it displays the Mess UI.
3. **Data Persistence Reality:**
   - **Cafe Module:** Fully connects to Spring Boot REST endpoints `/api/cafe/*` with MSSQL/H2 database persistence.
   - **Hotel Module:** Completely disconnected from backend. `hotelService.ts` throws errors immediately and falls back to hardcoded in-memory arrays (`FALLBACK_ROOMS`, `FALLBACK_BOOKINGS`). The 9,243-line `hotel/Tables.tsx` component manages all state in ephemeral React `useState` hooks with 0 persistence.
   - **Mess Module:** Disconnected from backend. `messService.ts` returns static fallback arrays (`FALLBACK_PLANS`, `FALLBACK_CUSTOMERS`). `WeeklyMenu.tsx` saves data to browser `localStorage`.
   - **Shared Hub:** `BillingModule.tsx`, `InventoryModule.tsx`, `SupplierModule.tsx`, `PaymentModule.tsx`, and `ReportsModule.tsx` all fall back to static dummy constants.

---

## 5. Security Architecture & Threat Model

### 5.1 Current Authentication & Authorization State
1. **Endpoint Protection:** The Spring Security configuration (`SecurityConfig.java`) contains `.anyRequest().permitAll()`. All endpoints under `/api/**` are unauthenticated.
2. **Password Cryptography:** Passwords are stored in plaintext (`CafeUser.java`), verified using standard string equality (`equals`), and seeded via SQL migrations (`admin`/`admin`).
3. **Token Architecture:** On successful login, the server returns `"jwt-" + UUID.randomUUID()`. The frontend stores this in `localStorage.getItem('ajalkar_token')` and sends it as `Authorization: Bearer [token]`. However, the backend lacks any `JwtAuthenticationFilter` or token validator, so the token is completely ignored.
4. **CORS Configuration:**
   ```java
   configuration.setAllowedOriginPatterns(List.of("*"));
   configuration.setAllowCredentials(true);
   ```
   Combining wildcard origins with credentials is an insecure CORS posture that modern browsers reject or restrict.
5. **Information Leakage:**
   In `application.yml`:
   ```yaml
   server:
     error:
       include-message: always
       include-stacktrace: always
   ```
   When any unhandled exception occurs, the Spring Boot server responds with the full Java stack trace, exposing internal package names, database schema details, and framework versions to callers.

### 5.2 Proposed Production Security Architecture

```mermaid
sequenceDiagram
    autonumber
    actor Client as Frontend Client
    participant Sec as Spring Security Filter
    participant JwtF as JwtAuthenticationFilter
    participant AuthC as CafeAuthController
    participant AuthS as CafeAuthServiceImpl
    participant Enc as BCryptPasswordEncoder
    participant DB as CafeUserRepository / DB

    Client->>AuthC: POST /api/auth/login { username, password }
    AuthC->>AuthS: authenticate(request)
    AuthS->>DB: findByUsernameOrEmail(identifier)
    DB-->>AuthS: CafeUser (with hashed password)
    AuthS->>Enc: matches(rawPassword, encodedPassword)
    Enc-->>AuthS: true / false
    AuthS->>AuthS: generateSignedJwt(user, businessId, role)
    AuthS-->>Client: { token: "eyJhbGciOiJIUzI1Ni...", user, business }
    
    Note over Client,DB: Subsequent Authenticated Requests
    Client->>Sec: GET /api/cafe/orders (Header: Bearer eyJhbGci...)
    Sec->>JwtF: doFilterInternal(request)
    JwtF->>JwtF: verifySignature(token, secret)
    JwtF->>JwtF: extractClaims(userId, businessId, role)
    JwtF->>Sec: setSecurityContext(UsernamePasswordAuthenticationToken)
    Sec->>AuthC: Forward to Controller
```

---

## 6. Infrastructure & Database Deployment Topology

### 6.1 Database Migration Pipeline (Flyway)
The backend uses Flyway to manage relational database migrations located in `backend/src/main/resources/db/migration`:

1. `V1__init.sql`: Creates `cafe_menu_items`, `cafe_item_modifiers`, `cafe_modifier_options`.
2. `V2__add_cafe_dashboard_modules.sql`: Creates `cafe_tables`, `cafe_orders`, `cafe_order_items`, `cafe_kots`, `cafe_kot_items`, `cafe_bills`.
3. `V3__add_payment_and_version_columns.sql`: Adds version and payment columns to orders.
4. `V4__create_cafe_settings_table.sql`: Creates `cafe_settings`.
5. `V5__add_merged_into_table.sql`: Adds `merged_into_table_id` foreign key self-reference on `cafe_tables`.
6. `V6__add_users_table.sql`: Creates `cafe_users`.
7. `V7__create_cafe_payments_table.sql`: Creates `cafe_payments`.
8. `V8__add_cafe_setting_payment_methods_table.sql`: Adds `cafe_setting_payment_methods`.
9. `V9__enhance_cafe_schema.sql`: Enhances columns on tables, menu items, and bills.
10. `V10__widen_logo_column.sql`: Alters `logo` column to `VARCHAR(MAX)`.
11. `V11__create_cafe_purchase_tables.sql`: Creates `cafe_suppliers`, `cafe_purchase_orders`, `cafe_goods_receipts`, `cafe_supplier_invoices`, `cafe_purchase_returns`.
12. `V12__seed_cafe_purchase_dummy_data.sql`: Seeds dummy suppliers and purchase orders.
13. `V13__add_gst_and_hsn_support.sql`: Adds Indian GST fields (`hsn_code`, `tax_rate`, `cgst_amount`, `sgst_amount`, `igst_amount`, `customer_gstin`, `place_of_supply`, `legal_name`, `trade_name`) across orders, items, bills, and menu items. Creates `cafe_gst_rates` and `cafe_hsn_codes`.
14. `V14__add_customizations_to_menu_items.sql`: Adds `customizations` column to `cafe_menu_items`.
15. `V15__seed_cafe_dummy_reports_data.sql`: Seeds dummy completed orders, bills, and payments for reports testing.
16. `V16__add_user_profile_columns.sql`: Adds `full_name`, `email`, and `phone` to `cafe_users`.
17. `V17__seed_default_users.sql`: Inserts default `admin` and `cafe_admin` records.

### 6.2 Dual Database Dialect Dilemma
* **Production Profile (`application.yml`):** Targets Microsoft SQL Server 2022 (`com.microsoft.sqlserver.jdbc.SQLServerDriver`). Several Flyway migrations (e.g. `V15`, `V12`) utilize MSSQL-specific constructs (`DATETIME2`, `IDENTITY(1,1)`, `SCOPE_IDENTITY()`, `IF NOT EXISTS ... BEGIN ... END`, `DATEADD()`).
* **Dev / Test Profile (`application-dev.yml` / test):** Uses H2 in-memory with `MODE=MSSQLServer`. Because H2 cannot execute complex T-SQL blocks, Flyway is disabled in test execution (`flyway.enabled: false`), preventing automated validation of migration scripts in CI/CD pipelines.
* **Target Recommendation:** Standardize on Testcontainers with genuine Microsoft SQL Server or PostgreSQL Docker containers for integration test pipelines to guarantee migration fidelity.
