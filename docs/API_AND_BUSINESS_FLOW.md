# API Specifications & Business Workflow Trace

**Document Version:** 1.0.0  
**Project:** AJALKAR Hospitality Billing & Management Suite  
**Scope:** End-to-End Workflow Tracing, API Request-to-Database Mapping, Authentication & State Lifecycles  

---

## 1. End-to-End Cafe Business Workflow Trace

The Cafe module is the only fully functioning vertical in the codebase. Below is the operational lifecycle from counter POS ordering to financial analytics reporting.

```mermaid
stateDiagram-v2
    [*] --> AVAILABLE : Table Provisioned
    AVAILABLE --> OCCUPIED : Send KOT (LivePOS / Order Created)
    state KOT_Lifecycle {
        PENDING --> PREPARING : Kitchen Starts Prep
        PREPARING --> READY : Kitchen Marks Ready
        READY --> SERVED : Waiter Delivers Food
    }
    OCCUPIED --> BILLED : Request Bill (Bill Generated)
    BILLED --> CLEANING : Process Payment (Cash/UPI/Card/Wallet)
    CLEANING --> AVAILABLE : Mark Cleaned (Table Available)
    CLEANING --> [*]
```

---

### Step 1: Live POS & Order Dispatch
* **Frontend Screen:** `Hotel-Billing/src/cafe/LivePOS.tsx` (`/cafe/pos`)
* **Trigger:** Cashier selects table (e.g. `T3`), selects items (e.g. 2x Artisan Cappuccino, 1x Farmhouse Pizza), inputs customer info (optional), and clicks **"Send KOT"**.
* **Frontend Service Call:** `cafeService.sendKOT(params)` in `cafeService.ts` line 1026.
* **HTTP Request:** `POST /api/cafe/orders/send-kot` (alias: `POST /api/cafe/kots/send`)
* **Payload:**
  ```json
  {
    "tableId": 3,
    "tableNumber": "T3",
    "orderType": "DINE_IN",
    "customerName": "Rahul Sharma",
    "customerPhone": "9876543210",
    "priority": "Medium",
    "items": [
      { "menuItemId": 1, "itemName": "Artisan Cappuccino", "quantity": 2, "unitPrice": 160.00, "notes": "Extra hot" },
      { "menuItemId": 9, "itemName": "Farmhouse Pizza", "quantity": 1, "unitPrice": 280.00 }
    ]
  }
  ```
* **Backend Processing (`CafeOrderServiceImpl.java:204`):**
  1. Checks if an active running order already exists for table `T3` (`getOrderByTableId`).
  2. If running order exists: appends new items to `currentOrder.getItems()`, recalculates financial totals, and updates status to `OPEN`.
  3. If no active order exists: generates order number `ORD-[timestamp]-[UUID]`, sets status to `OPEN`, creates `CafeOrder` record.
  4. Generates a new KOT ticket `KOT-[timestamp]-[UUID]` with items and status `PENDING`, sets station to `"Main Kitchen"`.
  5. Updates or creates a synchronized `CafeBill` (`BILL_REQUESTED`), recalculating subtotal, GST, service charge, and grand total.
  6. Updates `CafeTable` (`id = 3`): sets status to `OCCUPIED`, assigns `currentOrderId` and `currentOrderNumber`.
* **Database Mutations:**
  - `INSERT INTO cafe_orders` (or `UPDATE cafe_orders`)
  - `INSERT INTO cafe_order_items`
  - `INSERT INTO cafe_kots`
  - `INSERT INTO cafe_kot_items`
  - `INSERT INTO cafe_bills` (or `UPDATE cafe_bills`)
  - `UPDATE cafe_tables SET status = 'OCCUPIED', current_order_id = ... WHERE id = 3`
* **Response:** Returns `SendKotResponseDto` containing order, KOT, and bill details.

---

### Step 2: Kitchen Display (KOT) Preparation & Serving
* **Frontend Screen:** `Hotel-Billing/src/cafe/KitchenKOT.tsx` (`/cafe/kitchen`)
* **Trigger:** Kitchen chef views new pending order cards, clicks **"Start Prep"**, then **"Mark Ready"**, then **"Mark Served"**.
* **Frontend Service Call:** `cafeService.updateKOTStatus(kotId, status)`
* **HTTP Request:** `PUT /api/cafe/kots/{id}/status`
* **Payload:** `{ "status": "PREPARING" }` → `{ "status": "READY" }` → `{ "status": "SERVED" }`
* **Backend Processing (`CafeKOTServiceImpl.java:46`):**
  1. Validates KOT existence in `CafeKOTRepository`.
  2. Converts status string to `KotStatus` enum.
  3. If transitioned to `SERVED`, records `servedAt = LocalDateTime.now()`.
  4. Saves KOT.
* **Database Mutation:**
  - `UPDATE cafe_kots SET status = ?, served_at = ? WHERE id = ?`

---

### Step 3: Bill Generation & Printing
* **Frontend Screen:** `Hotel-Billing/src/cafe/LivePOS.tsx` or `TableLayout.tsx`
* **Trigger:** Waiter clicks **"Request Bill"** / **"Print Bill"**.
* **Frontend Service Call:** `cafeService.requestBill(orderIdOrTableId)` in `cafeService.ts` line 1441.
* **HTTP Request:** `POST /api/cafe/bills/request`
* **Payload:** `{ "orderId": 101, "tableId": 3, "discountAmount": 0.00 }`
* **Backend Processing (`CafeBillServiceImpl.java:88`):**
  1. Fetches `CafeOrder` by ID or active table ID.
  2. Pulls tax preferences from `CafeSetting`: GST rate (5%), service charge rate, tax-inclusive flag, round-off preference.
  3. Applies discount if supplied (`taxable = subtotal - discount`).
  4. Calculates CGST (2.5%) and SGST (2.5%), or IGST (5.0%) if inter-state customer GSTIN is present.
  5. Computes round-off and sets `grandTotal`.
  6. Sets `bill.status = BillStatus.BILL_REQUESTED`.
  7. Updates table status: `tableService.markTableBilled(tableId)` → sets status to `BILLED`.
* **Database Mutation:**
  - `UPDATE cafe_bills SET status = 'BILL_REQUESTED', taxable_amount = ?, gst_amount = ?, grand_total = ? WHERE id = ?`
  - `UPDATE cafe_tables SET status = 'BILLED' WHERE id = 3`

---

### Step 4: Payment Processing & Settlement
* **Frontend Screen:** `Hotel-Billing/src/cafe/Payments.tsx` (`/cafe/payments`) or LivePOS settlement modal.
* **Trigger:** Cashier selects payment method (Cash, UPI, Card, Wallet), inputs tendered amount (for cash), and clicks **"Complete Payment"**.
* **Frontend Service Call:** `cafeService.processPayment(params)` in `cafeService.ts` line 1748.
* **HTTP Request:** `POST /api/cafe/payments/process`
* **Payload:**
  ```json
  {
    "billId": "INV-1004",
    "amount": 630.00,
    "tenderedAmount": 700.00,
    "paymentMethod": "CASH",
    "transactionRef": "CASH-1004",
    "customerName": "Rahul Sharma",
    "notes": "Paid at counter"
  }
  ```
* **Backend Processing (`CafePaymentServiceImpl.java:73`):**
  1. Finds `CafeBill` by ID or bill number.
  2. Idempotency check: if bill status is already `PAID`, returns existing payment to prevent duplicate processing.
  3. Verifies tendered amount for cash: validates `tenderedAmount >= grandTotal` and computes `changeAmount = tendered - amount` (₹70.00).
  4. Validates that the payment method is enabled in `CafeSetting`.
  5. Creates `CafePayment` entity: `id = "PAY-" + System.currentTimeMillis()`, `status = "SUCCESS"`, `completedAt = LocalDateTime.now()`.
  6. Updates `CafeBill`: sets `status = BillStatus.PAID`, `paidAt = now`, `paymentId = payId`.
  7. Updates `CafeOrder`: sets `status = OrderStatus.COMPLETED`, `paymentMethod = CASH`.
  8. Marks all items on the order as `OrderItemStatus.SERVED`.
  9. Marks all linked KOT tickets as `KotStatus.SERVED`.
  10. Updates `CafeTable`: sets `status = TableStatus.CLEANING`, clears `currentOrderId` and `currentOrderNumber`, sets note to `"Cleaning in progress"`.
* **Database Mutation:**
  - `INSERT INTO cafe_payments`
  - `UPDATE cafe_bills SET status = 'PAID', paid_at = ?, payment_id = ? WHERE id = ?`
  - `UPDATE cafe_orders SET status = 'COMPLETED', updated_at = ? WHERE id = ?`
  - `UPDATE cafe_kots SET status = 'SERVED', served_at = ? WHERE order_id = ?`
  - `UPDATE cafe_tables SET status = 'CLEANING', current_order_id = NULL, current_order_number = NULL WHERE id = 3`

---

### Step 5: Table Cleaning & Availability Reset
* **Frontend Screen:** `Hotel-Billing/src/cafe/TableLayout.tsx` (`/cafe/tables`)
* **Trigger:** Table busser cleans table, cashier clicks **"Done Cleaning"** / **"Mark Available"**.
* **Frontend Service Call:** `cafeService.completeCleaning(tableId)` in `cafeService.ts` line 628.
* **HTTP Request:** `PUT /api/cafe/tables/{id}/clean`
* **Backend Processing (`CafeTableServiceImpl.java:100`):**
  1. Calls `freeTable(tableId)`.
  2. Resets `status = TableStatus.AVAILABLE`, clears `guests`, `note`, and `time`.
  3. Disassociates any child merged tables linked to this table.
* **Database Mutation:**
  - `UPDATE cafe_tables SET status = 'AVAILABLE', note = NULL, guests = NULL, time = NULL WHERE id = 3`

---

### Step 6: Reports & Analytics
* **Frontend Screen:** `Hotel-Billing/src/cafe/CafeReports.tsx` (`/cafe/reports`)
* **Trigger:** Owner views dashboard or generates end-of-day Z-Report.
* **HTTP Requests:**
  - `GET /api/cafe/reports/analytics?dateFilter=Today`
  - `GET /api/cafe/reports/z-report?date=2026-10-24`
  - `GET /api/cafe/reports/gst/sales?dateFilter=Today`
* **Backend Processing (`CafeReportsServiceImpl.java`):**
  1. Calculates gross revenue, net sales, total orders, and average order value (AOV).
  2. Aggregates payment method distribution (Cash, UPI, Card, Wallet).
  3. Computes hourly revenue trends (00:00 to 23:00).
  4. Generates top-selling menu items and category revenue breakdown.
  5. Computes GST liability (CGST, SGST, IGST) from bills.

---

## 2. Authentication & Onboarding Flow Trace

```mermaid
sequenceDiagram
    autonumber
    actor User as New Business User
    participant Frontend as React Onboarding UI
    participant OnboardingSvc as onboardingService.ts
    participant AuthContext as AuthContext.tsx
    participant LocalStorage as Browser LocalStorage
    participant Backend as Spring Boot Backend

    User->>Frontend: Fill Onboarding Wizard (Industry: CAFE, Business Name, Owner, GST)
    Frontend->>OnboardingSvc: completeOnboarding(payload)
    Note over OnboardingSvc: 1000ms Synthetic Delay
    OnboardingSvc-->>Frontend: Mock User & Business (Token: "mock-jwt-token-after-onboarding")
    Frontend->>AuthContext: setSession(mockUser, mockBusiness, token)
    AuthContext->>LocalStorage: setItem('ajalkar_user', ...)
    AuthContext->>LocalStorage: setItem('ajalkar_business', ...)
    AuthContext->>LocalStorage: setItem('ajalkar_token', ...)
    AuthContext->>LocalStorage: setItem('ajalkar_industry', 'CAFE')
    Note over Backend: ZERO Backend API Calls Made! Database completely bypassed!
    Frontend->>User: Navigate to /cafe/dashboard
```

### Authentication Execution Analysis:
1. **Login Flow (`LoginPage.tsx` → `authService.login`):**
   - Calls `POST /api/auth/login` with `{ username, password }`.
   - **Backend:** `CafeAuthServiceImpl.java:26` queries `CafeUserRepository`. If found, checks plaintext equality `request.getPassword().equals(user.getPassword())`.
   - **Offline / Server-down Fallback:** If backend is unreachable or returns an error, `authService.ts` catches the failure and checks:
     `if ((username === 'admin' || username === 'cafe_admin') && password === 'admin')`
     returning a static mock object with token `'mock-jwt-token-12345'`.
2. **Registration Flow (`SignupPage.tsx` → `authService.register`):**
   - Calls `POST /api/auth/register`.
   - Backend saves new `CafeUser` with plaintext password and hardcoded `businessId = 1L`.
   - If backend fails, falls back to local dummy object.
3. **Onboarding Flow (`GetStartedPage.tsx` → `onboardingService.completeOnboarding`):**
   - **Zero backend connectivity.** No REST call is made to Spring Boot.
   - The service creates a mock user and business in JavaScript memory, writes it to `localStorage`, and forwards the user to `/{industry}/dashboard`.

---

## 3. Complete End-to-End API Mapping Table

| # | Frontend Service Method | HTTP Method & Route | Backend Controller & Method | Backend Service & Method | Repository & Entities | Database Table |
|---|---|---|---|---|---|---|
| 1 | `authService.login` | `POST /api/auth/login` | `CafeAuthController.login` | `CafeAuthService.login` | `CafeUserRepository` (`CafeUser`) | `cafe_users` |
| 2 | `authService.register` | `POST /api/auth/register` | `CafeAuthController.register` | `CafeAuthService.register` | `CafeUserRepository` (`CafeUser`) | `cafe_users` |
| 3 | `authService.getUsers` | `GET /api/auth/users` | `CafeAuthController.getUsers` | `CafeAuthService.getUsers` | `CafeUserRepository` (`CafeUser`) | `cafe_users` |
| 4 | `cafeService.getTables` | `GET /api/cafe/tables` | `CafeTableController.getAllTables` | `CafeTableService.getAllTablesByBusinessId` | `CafeTableRepository` (`CafeTable`) | `cafe_tables` |
| 5 | `cafeService.getTableById` | `GET /api/cafe/tables/{id}` | `CafeTableController.getTableById` | `CafeTableService.getTableById` | `CafeTableRepository` (`CafeTable`) | `cafe_tables` |
| 6 | `cafeService.createTable` | `POST /api/cafe/tables` | `CafeTableController.createTable` | `CafeTableService.createTable` | `CafeTableRepository` (`CafeTable`) | `cafe_tables` |
| 7 | `cafeService.updateTable` | `PUT /api/cafe/tables/{id}` | `CafeTableController.updateTable` | `CafeTableService.updateTable` | `CafeTableRepository` (`CafeTable`) | `cafe_tables` |
| 8 | `cafeService.updateTableStatus`| `PUT /api/cafe/tables/{id}/status`| `CafeTableController.updateStatus` | `CafeTableService.updateTableStatus` | `CafeTableRepository` (`CafeTable`) | `cafe_tables` |
| 9 | `cafeService.completeCleaning`| `PUT /api/cafe/tables/{id}/clean` | `CafeTableController.completeCleaning` | `CafeTableService.completeCleaning` | `CafeTableRepository` (`CafeTable`) | `cafe_tables` |
| 10 | `cafeService.transferTable` | `POST /api/cafe/tables/{id}/transfer`| `CafeTableController.transferTable` | `CafeTableService.transferTable` | `CafeTableRepository`, `CafeOrderRepository` | `cafe_tables`, `cafe_orders` |
| 11 | `cafeService.mergeTables` | `POST /api/cafe/tables/{id}/merge` | `CafeTableController.mergeTables` | `CafeTableService.mergeTables` | `CafeTableRepository` (`CafeTable`) | `cafe_tables` |
| 12 | `cafeService.deleteTable` | `DELETE /api/cafe/tables/{id}` | `CafeTableController.deleteTable` | `CafeTableService.deleteTable` | `CafeTableRepository` (`CafeTable`) | `cafe_tables` |
| 13 | `cafeService.syncTablesCount` | `POST /api/cafe/tables/sync-count`| `CafeTableController.syncTablesCount`| `CafeTableService.syncTablesCount` | `CafeTableRepository` (`CafeTable`) | `cafe_tables` |
| 14 | `cafeService.getMenuItems` | `GET /api/cafe/menu-items` | `CafeMenuItemController.getMenuItems`| `CafeMenuItemService.getMenuItems` | `CafeMenuItemRepository` (`CafeMenuItem`) | `cafe_menu_items` |
| 15 | `cafeService.getMenuItemById`| `GET /api/cafe/menu-items/{id}`| `CafeMenuItemController.getMenuItemById`| `CafeMenuItemService.getMenuItemById`| `CafeMenuItemRepository` (`CafeMenuItem`) | `cafe_menu_items` |
| 16 | `cafeService.createMenuItem` | `POST /api/cafe/menu-items` | `CafeMenuItemController.createMenuItem`| `CafeMenuItemService.createMenuItem` | `CafeMenuItemRepository` (`CafeMenuItem`) | `cafe_menu_items` |
| 17 | `cafeService.updateMenuItem` | `PUT /api/cafe/menu-items/{id}`| `CafeMenuItemController.updateMenuItem`| `CafeMenuItemService.updateMenuItem` | `CafeMenuItemRepository` (`CafeMenuItem`) | `cafe_menu_items` |
| 18 | `cafeService.updateAvailability`| `PATCH /api/cafe/menu-items/{id}/availability`| `CafeMenuItemController.updateAvailability`| `CafeMenuItemService.updateAvailability`| `CafeMenuItemRepository` (`CafeMenuItem`) | `cafe_menu_items` |
| 19 | `cafeService.deleteMenuItem` | `DELETE /api/cafe/menu-items/{id}`| `CafeMenuItemController.deleteMenuItem`| `CafeMenuItemService.deleteMenuItem` | `CafeMenuItemRepository` (`CafeMenuItem`) | `cafe_menu_items` |
| 20 | `cafeService.getOrders` | `GET /api/cafe/orders` | `CafeOrderController.getOrders` | `CafeOrderService.getAllOrders` | `CafeOrderRepository` (`CafeOrder`) | `cafe_orders` |
| 21 | `cafeService.getOrderById` | `GET /api/cafe/orders/{id}` | `CafeOrderController.getOrderById` | `CafeOrderService.getOrderById` | `CafeOrderRepository` (`CafeOrder`) | `cafe_orders` |
| 22 | `cafeService.getOrderByTableId`| `GET /api/cafe/orders/by-table`| `CafeOrderController.getOrderByTable` | `CafeOrderService.getOrderByTableId` | `CafeOrderRepository` (`CafeOrder`) | `cafe_orders` |
| 23 | `cafeService.sendKOT` | `POST /api/cafe/orders/send-kot`| `CafeOrderController.sendKOT` | `CafeOrderService.sendKOT` | `CafeOrderRepository`, `CafeKOTRepository`, `CafeBillRepository` | `cafe_orders`, `cafe_kots`, `cafe_bills` |
| 24 | *(Alternative POS Route)* | `POST /api/cafe/kots/send` | `CafeKOTController.sendKOT` | `CafeOrderService.sendKOT` | `CafeOrderRepository`, `CafeKOTRepository`, `CafeBillRepository` | `cafe_orders`, `cafe_kots`, `cafe_bills` |
| 25 | `cafeService.getKOTs` | `GET /api/cafe/kots` | `CafeKOTController.getKOTs` | `CafeKOTService.getAllKOTs` | `CafeKOTRepository` (`CafeKOT`) | `cafe_kots` |
| 26 | `cafeService.getKOTById` | `GET /api/cafe/kots/{id}` | `CafeKOTController.getKOTById` | `CafeKOTService.getKOTById` | `CafeKOTRepository` (`CafeKOT`) | `cafe_kots` |
| 27 | `cafeService.updateKOTStatus`| `PUT /api/cafe/kots/{id}/status`| `CafeKOTController.updateKotStatus` | `CafeKOTService.updateKOTStatus` | `CafeKOTRepository` (`CafeKOT`) | `cafe_kots` |
| 28 | `cafeService.requestBill` | `POST /api/cafe/bills/request` | `CafeBillController.requestBill` | `CafeBillService.requestBill` | `CafeBillRepository`, `CafeOrderRepository` | `cafe_bills`, `cafe_orders` |
| 29 | `cafeService.getBills` | `GET /api/cafe/bills` | `CafeBillController.getBills` | `CafeBillService.getAllBills` | `CafeBillRepository` (`CafeBill`) | `cafe_bills` |
| 30 | `cafeService.getBillById` | `GET /api/cafe/bills/{id}` | `CafeBillController.getBillById` | `CafeBillService.getBillById` | `CafeBillRepository` (`CafeBill`) | `cafe_bills` |
| 31 | `cafeService.getBillByOrderId`| `GET /api/cafe/bills/by-order/{orderId}`| `CafeBillController.getBillByOrderId`| `CafeBillService.getBillByOrderId` | `CafeBillRepository` (`CafeBill`) | `cafe_bills` |
| 32 | `cafeService.applyBillDiscount`| `POST /api/cafe/bills/{id}/discount`| `CafeBillController.applyDiscount` | `CafeBillService.applyDiscount` | `CafeBillRepository` (`CafeBill`) | `cafe_bills` |
| 33 | `cafeService.processPayment` | `POST /api/cafe/payments/process`| `CafePaymentController.processPayment`| `CafePaymentService.processPayment` | `CafePaymentRepository`, `CafeBillRepository`, `CafeOrderRepository` | `cafe_payments`, `cafe_bills`, `cafe_orders` |
| 34 | `cafeService.getPayments` | `GET /api/cafe/payments` | `CafePaymentController.getPayments` | `CafePaymentService.getAllPayments` | `CafePaymentRepository` (`CafePayment`) | `cafe_payments` |
| 35 | `cafeService.getPaymentById`| `GET /api/cafe/payments/{id}` | `CafePaymentController.getPaymentById` | `CafePaymentService.getPaymentById` | `CafePaymentRepository` (`CafePayment`) | `cafe_payments` |
| 36 | `cafeService.getSettings` | `GET /api/cafe/settings` | `CafeSettingController.getSettings` | `CafeSettingService.getSettings` | `CafeSettingRepository` (`CafeSetting`) | `cafe_settings` |
| 37 | `cafeService.saveSettings` | `PUT /api/cafe/settings` | `CafeSettingController.updateSettings`| `CafeSettingService.updateSettings` | `CafeSettingRepository` (`CafeSetting`) | `cafe_settings` |
| 38 | `cafeService.getAnalytics` | `GET /api/cafe/reports/analytics`| `CafeReportsController.getAnalytics` | `CafeReportsService.getAnalytics` | `CafePaymentRepository`, `CafeOrderRepository` | `cafe_payments`, `cafe_orders` |
| 39 | `cafeService.getReportsSummary`| `GET /api/cafe/reports/summary`| `CafeReportsController.getSummary` | `CafeReportsService.getAnalytics` | `CafePaymentRepository`, `CafeOrderRepository` | `cafe_payments`, `cafe_orders` |
| 40 | *(Z-Report Endpoint)* | `GET /api/cafe/reports/z-report`| `CafeReportsController.getZReport` | `CafeReportsService.generateZReport` | `CafePaymentRepository`, `CafeOrderRepository` | `cafe_payments`, `cafe_orders` |
| 41 | `cafeService.getSalesGstReport`| `GET /api/cafe/reports/gst/sales`| `CafeReportsController.getSalesGstReport`| `CafeReportsService.getSalesGstReport`| `CafeBillRepository` (`CafeBill`) | `cafe_bills` |
| 42 | `cafeService.getPurchaseGstReport`| `GET /api/cafe/reports/gst/purchases`| `CafeReportsController.getPurchaseGstReport`| `CafeReportsService.getPurchaseGstReport`| `CafeSupplierInvoiceRepository` | `cafe_supplier_invoices` |
| 43 | `cafeService.getSuppliers` | `GET /api/cafe/purchase/suppliers`| `CafePurchaseController.getSuppliers`| `CafePurchaseService.getSuppliers` | `CafeSupplierRepository` (`CafeSupplier`) | `cafe_suppliers` |
| 44 | `cafeService.saveSupplier` | `POST /api/cafe/purchase/suppliers`| `CafePurchaseController.saveSupplier`| `CafePurchaseService.saveSupplier` | `CafeSupplierRepository` (`CafeSupplier`) | `cafe_suppliers` |
| 45 | `cafeService.deleteSupplier`| `DELETE /api/cafe/purchase/suppliers/{id}`| `CafePurchaseController.deleteSupplier`| `CafePurchaseService.deleteSupplier`| `CafeSupplierRepository` (`CafeSupplier`) | `cafe_suppliers` |
| 46 | `cafeService.getPurchaseOrders`| `GET /api/cafe/purchase/orders`| `CafePurchaseController.getPurchaseOrders`| `CafePurchaseService.getPurchaseOrders`| `CafePurchaseOrderRepository` | `cafe_purchase_orders` |
| 47 | `cafeService.savePurchaseOrder`| `POST /api/cafe/purchase/orders`| `CafePurchaseController.savePurchaseOrder`| `CafePurchaseService.savePurchaseOrder`| `CafePurchaseOrderRepository` | `cafe_purchase_orders` |
| 48 | `cafeService.getGoodsReceipts`| `GET /api/cafe/purchase/receipts`| `CafePurchaseController.getGoodsReceipts`| `CafePurchaseService.getGoodsReceipts`| `CafeGoodsReceiptRepository` | `cafe_goods_receipts` |
| 49 | `cafeService.getTaxRates` | `GET /api/cafe/gst/tax-rates` | `CafeGstController.getTaxRates` | `CafeGstRateRepository` | `CafeGstRateRepository` (`CafeGstRate`) | `cafe_gst_rates` |
| 50 | `cafeService.saveTaxRate` | `POST /api/cafe/gst/tax-rates` | `CafeGstController.saveTaxRate` | `CafeGstRateRepository` | `CafeGstRateRepository` (`CafeGstRate`) | `cafe_gst_rates` |

---

## 4. API Inconsistencies & Redundancies

1. **Duplicate Endpoint Aliases:**
   - Both `POST /api/cafe/orders/send-kot` and `POST /api/cafe/kots/send` execute the exact same business logic via `orderService.sendKOT(request)`.
   - Both `GET /api/cafe/reports/analytics` and `GET /api/cafe/reports/summary` execute the identical `reportsService.getAnalytics(...)` method.
2. **Missing HTTP Restful Standards:**
   - `PUT /api/cafe/tables/{id}/clean` triggers a side-effect that resets the table to `AVAILABLE`. Standard RESTful conventions favor `POST /api/cafe/tables/{id}/actions/clean` or a state transition PATCH.
   - `POST /api/cafe/settings/reset` always returns an HTTP 403 Forbidden with the string `"Database reset is disabled for safety."`. It is a dead endpoint that can be removed.
3. **Response Envelope Inconsistency:**
   - Auth endpoints return DTOs directly (`ResponseEntity<LoginResponseDto>`).
   - Several services have wrapper classes like `ApiResponse<T>`, but controllers rarely wrap responses in them, leading to client-side unwrap confusion (handled by an ad-hoc `unwrapData()` helper in `cafeService.ts`).
