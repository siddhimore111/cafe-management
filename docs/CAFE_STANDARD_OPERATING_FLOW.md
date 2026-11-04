# Standard Operating Flow — Cafe Mobile App & POS System

Yeh document cafe ke real-world counter, dine-in, kitchen aur cashier ke **End-to-End Complete Standard Operating Flow (SOP)** ko map karta hai.

---

## 1. High-Level Lifecycle Architecture

```mermaid
stateDiagram-v2
    [*] --> TableLayout: Customer Walk-in
    [*] --> QuickPOS: Takeaway / Delivery
    
    TableLayout --> POS_DineIn: Select Available Table (e.g. Table #4)
    QuickPOS --> POS_Takeaway: Direct Cart Selection
    
    POS_DineIn --> CartCustomization: Add Items + Modifiers (Sugar, Ice, Notes)
    POS_Takeaway --> CartCustomization
    
    CartCustomization --> SendKOT: Tap "Send to Kitchen"
    
    state SendKOT {
        [*] --> TableOccupied: Status = OCCUPIED
        TableOccupied --> KOT_Dispatched: Generate KOT Ticket
        KOT_Dispatched --> ThermalKitchenPrint: Bluetooth / Hardware ESC-POS Print
    }
    
    SendKOT --> KitchenDisplay: Visible on Kitchen Screen
    
    state KitchenDisplay {
        [*] --> PREPARING: Chef Prepares Items
        PREPARING --> READY: Chef Marks Ready (Chime Alert)
        READY --> SERVED: Waiter Serves to Table
    }
    
    KitchenDisplay --> MoreRounds: Customer orders more items?
    MoreRounds --> POS_DineIn: addRound() to existing order
    
    KitchenDisplay --> SettleBillFlow: Customer requests Bill
    
    state SettleBillFlow {
        [*] --> BillGenerated: Calculate Subtotal + Tax (GST 5%) + Discounts
        BillGenerated --> PrintCustomerReceipt: Thermal Receipt Printed
        PrintCustomerReceipt --> CollectPayment: Cash / UPI QR / Card
        CollectPayment --> TableFreed: Status = AVAILABLE
    }
    
    SettleBillFlow --> DashboardAnalytics: Stats, Sales & GST Updated
    DashboardAnalytics --> [*]
```

---

## 2. Step-by-Step Production Operating Flows

### Flow A: Dine-In Order (Table-to-Settlement)

```mermaid
sequenceDiagram
    autonumber
    actor Waiter as Waiter (Mobile App)
    actor Chef as Kitchen (Chef)
    actor Cashier as Cashier / Counter
    participant App as Mobile App
    participant Backend as Spring Boot API
    participant Printer as Bluetooth Thermal Printer

    Note over Waiter,App: 1. Table & Ordering
    Waiter->>App: Tap Table #04 on Tables Screen
    App->>App: Lock Table Context (TableId: 4, Mode: DINE_IN)
    Waiter->>App: Add "Cold Coffee (No Sugar)" + "Cheese Sandwich"
    Waiter->>App: Tap "Send KOT"
    App->>Backend: POST /api/cafe/orders (items, tableId: 4)
    Backend-->>App: Order Created (ID: 104, Status: OPEN)
    Backend->>Backend: Mark Table #04 -> OCCUPIED
    
    Note over App,Printer: 2. Kitchen Dispatch
    App->>Printer: ESC/POS Print Job (KOT #104, Table 04, Items + Notes)
    Printer-->>Chef: Physical KOT Ticket Out 🧾
    
    Note over Chef,App: 3. Kitchen Processing
    Chef->>App: View KOT #104 on Kitchen Screen
    Chef->>App: Tap "Mark Ready"
    App->>Backend: PUT /api/cafe/kots/104/status (Status: READY)
    
    Note over Waiter,Cashier: 4. Bill Request & Payment
    Waiter->>Cashier: Customer requests bill
    Cashier->>App: Open Table #04 -> Tap "Settle Bill"
    App->>Backend: POST /api/cafe/bills/generate (orderId: 104)
    Backend-->>App: Bill (Grand Total: ₹340.00)
    Cashier->>App: Select Payment: UPI / Cash
    Cashier->>App: Tap "Confirm & Settle"
    App->>Backend: POST /api/cafe/bills/104/pay
    Backend->>Backend: Order -> COMPLETED | Table #04 -> AVAILABLE
    App->>Printer: Print Official Tax Receipt 🧾
    App-->>Cashier: Table 04 cleared & ready for next guest!
```

---

### Flow B: Quick Takeaway / Counter Billing Flow

```
[POS Screen]
   │
   ├── 1. Toggle Mode: TAKEAWAY (Table context disabled)
   ├── 2. Customer Name / Phone (Optional, for loyalty & lookup)
   ├── 3. Select Items (e.g., 2x Espresso, 1x Brownie)
   ├── 4. Instant Action:
   │      ├── Option 1: "Quick Bill & Print" (Bypasses kitchen, instant settlement)
   │      └── Option 2: "Send KOT" (Food needs kitchen preparation)
   └── 5. Payment collected at counter ➔ Receipt dispatched ➔ Order closed.
```

---

### Flow C: Running Table Repeat Order (Add Round Flow)

Agar Table #04 par baithe guests 20 minute baad extra Cold Drink order karein:

```
[Tables Screen] 
   └── Table #04 is OCCUPIED
         └── Tap "Add Items / Order More"
               └── POS opens with Table #04 pre-selected
                     └── Add new item (e.g. 1x Ice Cream)
                           └── Tap "Send to Kitchen"
                                 └── Calls: orderService.addRound(existingOrderId)
                                       ├── ✅ Naya KOT Ticket banta hai (Round #2)
                                       ├── ❌ Naya alag bill nahi banta (Same bill me append hota hai)
                                       └── 🧾 Kitchen printer sirf "Round 2: Ice Cream" print karega.
```

---

## 3. Screen Navigation & Role Matrix

| Screen | Primary User | Core Responsibility | Primary Action Button |
| :--- | :--- | :--- | :--- |
| **`Dashboard`** | Owner / Manager | Daily sales, live active tables count, pending KOT count | "New Order" (Quick POS) |
| **`Tables`** | Waiter / Captain | Real-time floor layout (Available, Occupied, Reserved, Cleaning) | Tap Table ➔ "Start Order" / "Settle Bill" |
| **`Live POS`** | Waiter / Cashier | Category tabs, search, item modifier modal, cart summary | "Send to Kitchen (KOT)" |
| **`Kitchen`** | Chef / Kitchen Staff | Live incoming order tickets, order age timer, modifier notes | "Print KOT" & "Mark Ready" |
| **`Payments`** | Cashier | All bills (Paid / Unpaid), payment mode collection, discounts | "Collect Payment" ➔ Settle Modal |
| **`Settings`** | Admin | Bluetooth thermal printer pairing, GST rates, server IP, language | "Pair Printer" / "Save Settings" |

---

## 4. Hardware Printing Matrix

```
                          ┌──────────────────────────┐
                          │   Hardware Print Event   │
                          └─────────────┬────────────┘
                                        │
                 ┌──────────────────────┴──────────────────────┐
                 ▼                                             ▼
       [Kitchen KOT Slip]                             [Official Bill Receipt]
       • Paper: 58mm or 80mm                          • Paper: 58mm or 80mm
       • Title: KITCHEN ORDER TICKET                  • Title: Cafe Name + GSTIN + Address
       • Table No / Order No (Large Bold)             • Bill No, Date & Time, Cashier Name
       • Item Name + Qty (Large font)                 • Itemized List + Rates + Amount
       • Special Instructions (e.g., Less Spicy)      • Subtotal + CGST (2.5%) + SGST (2.5%)
       • Cut Paper Pulse                              • Grand Total (Bold)
                                                      • Tendered Amount + Change Return
                                                      • Cash Drawer Kick Pulse (if Cash)
                                                      • Footer: "Thank you, Visit Again!"
```

---

## 5. Fail-safe & Edge Case Protocols

1. **Table Change / Shift Table:**
   - Waiter Table #02 se Table #05 par transfer karna chahe ➔ Action Sheet se `Transfer Table` select karein ➔ Backend me active orderId Table #05 ko link hoga aur Table #02 turant `AVAILABLE` ho jayega.
2. **Network Timeout / Weak Wi-Fi:**
   - Agar waiter order submit kare aur Wi-Fi disconnect ho jaye ➔ App Cart clear nahi karegi; offline retry dialog show karegi taaki order repeat na dalna pade.
3. **Bluetooth Printer Offline / Disconnected:**
   - Agar thermal printer paper khatam ya out of range ho ➔ App crash nahi hogi; "Printer Offline" warning degi aur screen par Digital Receipt / KOT preview open kar degi.
