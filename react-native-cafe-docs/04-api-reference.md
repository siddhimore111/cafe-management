# 🔌 Part 4 — Backend REST API Reference

> **Base URL:** `http://localhost:8080/api`  
> **Auth:** `Authorization: Bearer <JWT>`  
> **Content-Type:** `application/json`

---

## 1. Authentication — `/api/auth`

### POST `/api/auth/login`
> **Public** — no token required

**Request:**
```json
{
  "username": "admin",
  "password": "Admin@123"
}
```

**Response `200`:**
```json
{
  "token": "eyJhbGci...",
  "user": {
    "id": 1,
    "username": "admin",
    "fullName": "Admin User",
    "role": "ADMIN",
    "businessId": 1
  }
}
```

---

### POST `/api/auth/register`
> **Public** — creates a new user account

**Request:**
```json
{
  "username": "cashier1",
  "password": "Pass@123",
  "fullName": "Cashier One",
  "role": "CASHIER",
  "businessId": 1
}
```

---

### GET `/api/auth/users?businessId=1`
> **Role:** ADMIN, OWNER, MANAGER, CAFE_ADMIN, CASHIER

Returns list of all users for the business.

---

## 2. Tables — `/api/cafe/tables`

### GET `/api/cafe/tables?businessId=1&status=OCCUPIED`
Returns all tables; optional `status` filter.

**Response (array):**
```json
[
  {
    "id": 1,
    "businessId": 1,
    "tableNumber": "T1",
    "seatingCapacity": 4,
    "status": "AVAILABLE",
    "section": "Main Hall",
    "currentOrderId": null,
    "currentOrderNumber": null,
    "guests": null,
    "note": null,
    "time": null,
    "version": 0
  }
]
```

**Table Status Enum:**
`AVAILABLE` | `OCCUPIED` | `RESERVED` | `BILLING` | `CLEANING`

---

### POST `/api/cafe/tables`
> **Role:** ADMIN, OWNER, MANAGER, CAFE_ADMIN

```json
{
  "businessId": 1,
  "tableNumber": "T10",
  "seatingCapacity": 6,
  "section": "Terrace"
}
```

---

### PUT `/api/cafe/tables/{id}/status`
Update table status (reserve, occupy, clean, etc.)

```json
{
  "status": "RESERVED",
  "note": "Reserved for Sharma ji",
  "guests": 4,
  "time": "19:30"
}
```

---

### PUT `/api/cafe/tables/{id}/transfer`
Transfer order from one table to another.

```json
{ "targetTableId": 5 }
```

---

### PUT `/api/cafe/tables/{id}/merge`
Merge two tables together.

```json
{ "targetTableId": 6 }
```

---

### PUT `/api/cafe/tables/{id}/clean`
Mark table as clean (AVAILABLE) after CLEANING state.

---

### POST `/api/cafe/tables/sync-count?businessId=1&targetCount=15&prefix=T`
Auto-sync the number of tables to match `targetCount`.

---

## 3. Menu Items — `/api/cafe/menu-items`

### GET `/api/cafe/menu-items?businessId=1&category=Beverages`
Returns all menu items; optional category filter.

**Response item:**
```json
{
  "id": 1,
  "businessId": 1,
  "categoryName": "Beverages",
  "itemName": "Cappuccino",
  "description": "Espresso with steamed milk foam",
  "price": 120.00,
  "vegetarian": true,
  "preparationTimeMins": 5,
  "available": true,
  "image": null,
  "hsnCode": "996331",
  "hsnDescription": "Catering services",
  "taxRate": 5.00,
  "taxPreference": "TAXABLE",
  "taxInclusive": false,
  "customizations": "[{\"name\":\"Sugar Level\",\"options\":[\"Normal\",\"Less\",\"Extra\"]}]"
}
```

---

### POST `/api/cafe/menu-items`
> **Role:** ADMIN, OWNER, MANAGER, CAFE_ADMIN

```json
{
  "businessId": 1,
  "categoryName": "Snacks",
  "itemName": "Veg Sandwich",
  "price": 80.00,
  "vegetarian": true,
  "preparationTimeMins": 8,
  "taxRate": 5.00,
  "hsnCode": "996331"
}
```

---

### PATCH `/api/cafe/menu-items/{id}/availability`
Toggle item availability.

```json
{ "available": false }
```

---

## 4. Orders — `/api/cafe/orders`

### GET `/api/cafe/orders?businessId=1&status=OPEN&tableId=2`

**Order Status Enum:**
`OPEN` | `PREPARING` | `READY` | `SERVED` | `BILL_REQUESTED` | `COMPLETED` | `PAID` | `CANCELLED`

---

### POST `/api/cafe/orders` — Place new order

```json
{
  "businessId": 1,
  "tableId": 3,
  "tableNumber": "T3",
  "orderType": "DINE_IN",
  "customerName": "Rahul",
  "customerPhone": "9876543210",
  "guests": 2,
  "paymentMethod": "CASH",
  "items": [
    {
      "menuItemId": 1,
      "itemName": "Cappuccino",
      "quantity": 2,
      "specialInstructions": "Less sugar",
      "notes": "",
      "variant": "Regular"
    }
  ]
}
```

**Order Type Enum:** `DINE_IN` | `TAKEAWAY` | `DELIVERY`

---

### POST `/api/cafe/orders/send-kot` — Send Kitchen Order Ticket

```json
{
  "businessId": 1,
  "orderId": 10,
  "tableNumber": "T3",
  "orderType": "DINE_IN",
  "items": [
    {
      "menuItemId": 1,
      "itemName": "Cappuccino",
      "quantity": 1,
      "specialInstructions": "Hot"
    }
  ]
}
```

---

### POST `/api/cafe/orders/{id}/rounds` — Add another round of items

```json
{
  "items": [
    {
      "menuItemId": 5,
      "itemName": "Masala Chai",
      "quantity": 2
    }
  ]
}
```

---

### PUT `/api/cafe/orders/{id}/status` — Update order status

```json
{ "status": "COMPLETED" }
```

---

### PUT `/api/cafe/orders/{id}/cancel` — Cancel order

---

### GET `/api/cafe/orders/by-table?tableId=2&tableNumber=T2`
Get active order for a specific table.

---

## 5. KOTs — `/api/cafe/kots`

### GET `/api/cafe/kots?businessId=1&station=BAR&status=PENDING`

**KOT Status Enum:** `PENDING` | `COOKING` | `READY` | `SERVED` | `CANCELLED`

---

### PUT `/api/cafe/kots/{id}/status`

```json
{ "status": "COOKING" }
```

---

### POST `/api/cafe/kots/send`
Same payload as `POST /api/cafe/orders/send-kot`.

---

## 6. Bills — `/api/cafe/bills`
> **Role:** ADMIN, OWNER, MANAGER, CAFE_ADMIN, CASHIER

### GET `/api/cafe/bills?businessId=1&status=PENDING`

**Bill Status Enum:** `PENDING` | `BILL_REQUESTED` | `PAID` | `CANCELLED`

---

### POST `/api/cafe/bills/request` — Request bill for a table

```json
{
  "orderId": 10,
  "tableNumber": "T3"
}
```

---

### POST `/api/cafe/bills/generate` — Generate final bill

```json
{ "orderId": 10 }
```

---

### POST `/api/cafe/bills/{id}/discount` — Apply discount

```json
{
  "discountAmount": 50.00,
  "discountReason": "Staff discount"
}
```

---

### POST `/api/cafe/bills/{id}/pay` — Mark bill as paid

```json
{ "paymentMethod": "UPI" }
```

**Payment Method Enum:** `CASH` | `UPI` | `CARD` | `WALLET` | `NET_BANKING` | `CHEQUE` | `DUE`

---

### GET `/api/cafe/bills/{id}/receipt?paperWidth=80mm`
Returns receipt preview data for printing.

---

### GET `/api/cafe/bills/order/{orderId}/receipt?paperWidth=80mm`
Returns receipt preview by order ID.

---

## 7. Payments — `/api/cafe/payments`
> **Role:** ADMIN, OWNER, MANAGER, CAFE_ADMIN, CASHIER

### GET `/api/cafe/payments?businessId=1&status=SUCCESS`

**Payment Status:** `PENDING` | `SUCCESS` | `FAILED` | `REFUNDED`

---

### POST `/api/cafe/payments/process` — Process a payment

```json
{
  "businessId": 1,
  "orderId": 10,
  "billId": "BILL-2026-001",
  "amount": 254.00,
  "paymentMethod": "UPI",
  "transactionRef": "UPI123456789"
}
```

**Response:**
```json
{
  "success": true,
  "paymentId": "PAY-2026-001",
  "message": "Payment processed successfully"
}
```

---

## 8. Reports — `/api/cafe/reports`
> **Role:** ADMIN, OWNER, MANAGER, CAFE_ADMIN

### GET `/api/cafe/reports/analytics`
```
?businessId=1&dateFilter=Today&startDate=2026-10-01&endDate=2026-10-30
```
`dateFilter` options: `Today` | `Yesterday` | `Last 7 Days` | `This Month` | `Custom`

---

### GET `/api/cafe/reports/z-report?businessId=1&date=2026-10-30`
Day-end Z-Report.

---

### GST Reports
| Endpoint | Description |
|---|---|
| `GET /reports/gst/sales` | Sales GST report |
| `GET /reports/gst/purchases` | Purchase GST report |
| `GET /reports/gst/hsn-summary` | HSN-wise tax summary |
| `GET /reports/gst/gstr1` | GSTR-1 preparation data |
| `GET /reports/gst/gstr2b-reconciliation` | GSTR-2B reconciliation |
| `GET /reports/gst/gstr3b` | GSTR-3B summary |

---

## 9. Settings — `/api/cafe/settings`

### GET `/api/cafe/settings?businessId=1`
Returns complete business + POS + printer config.

---

### PUT `/api/cafe/settings`
> **Role:** ADMIN, OWNER, CAFE_ADMIN

Large settings object — see Part 5 for full structure.

---

### GET `/api/cafe/settings/receipt-preview?paperWidth=80mm&orderType=DINE_IN`
Sample receipt preview.

---

## 10. Purchase — `/api/cafe/purchase`
> **Role:** ADMIN, OWNER, MANAGER, CAFE_ADMIN

| Endpoint | Method | Description |
|---|---|---|
| `/purchase/summary` | GET | Purchase KPI summary |
| `/purchase/suppliers` | GET / POST | Suppliers list / create |
| `/purchase/suppliers/{id}` | DELETE | Delete supplier |
| `/purchase/orders` | GET / POST | Purchase orders |
| `/purchase/orders/{id}/status` | PUT | Update PO status |
| `/purchase/receipts` | GET / POST | Goods Receipt Notes |
| `/purchase/invoices` | GET / POST | Supplier invoices |
| `/purchase/returns` | GET / POST | Purchase returns |

---

## 11. Hardware Printing — `/api/cafe/hardware`
> **Role:** ADMIN, OWNER, MANAGER, CAFE_ADMIN, CASHIER

### GET `/api/cafe/hardware/printers`
Returns list of connected thermal printers.

### POST `/api/cafe/hardware/test-print`
Trigger a test print slip.

### POST `/api/cafe/hardware/print/bill/{billId}`
Print tax invoice to thermal printer.

### POST `/api/cafe/hardware/print/kot/{orderId}`
Print KOT to kitchen printer.

---

## 🔴 Error Responses

All errors return standard HTTP status codes:

| Status | Meaning |
|---|---|
| `400` | Bad Request — validation failed |
| `401` | Unauthorized — missing/expired token |
| `403` | Forbidden — insufficient role |
| `404` | Not Found |
| `409` | Conflict — idempotency violation |
| `500` | Internal Server Error |

> [!NOTE]
> Stack traces and exception details are **never exposed** in API responses (configured via `server.error.include-stacktrace: never`).
