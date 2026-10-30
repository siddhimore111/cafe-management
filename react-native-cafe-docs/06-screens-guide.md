# 📱 Part 6 — Screen-by-Screen React Native Guide

---

## 1. 🏠 Dashboard Screen

**Web Source:** [`CafeDashboard.tsx`](file://c:/Users/om%20bharat%20more/Desktop/CAFE/hotel-billing-cafe-management/Hotel-Billing/src/cafe/CafeDashboard.tsx)

### What it does
- Displays 4 KPI metric cards (animated count-up):
  - Today's Sales (₹)
  - Today's Orders (count)
  - Average Bill Value (₹)
  - Pending KOTs (count)
- 7-day SVG sales trend chart
- Payment method donut chart (UPI / Card / Cash / Wallet)
- Top 5 selling items bar chart
- Table occupancy summary
- Reserve table modal
- Z-Report modal
- Quick navigation to POS

### React Native Implementation

```typescript
// src/screens/DashboardScreen.tsx
import React, { useEffect, useState, useCallback } from 'react';
import { View, Text, ScrollView, RefreshControl, StyleSheet } from 'react-native';
import { useFocusEffect } from '@react-navigation/native';
import { getAnalytics } from '../api/reportsApi';
import { getTables } from '../api/tableApi';
import { getPayments } from '../api/paymentApi';
import { CafeStatCard } from '../components/CafeStatCard';
import { theme } from '../theme/cafeTheme';

export const DashboardScreen = () => {
  const [analytics, setAnalytics] = useState(null);
  const [refreshing, setRefreshing] = useState(false);

  const loadData = async () => {
    const data = await getAnalytics({ dateFilter: 'Today' });
    setAnalytics(data);
  };

  // Reload when screen comes into focus
  useFocusEffect(useCallback(() => {
    loadData();
    // Poll every 20s while screen is active
    const interval = setInterval(loadData, 20000);
    return () => clearInterval(interval);
  }, []));

  const onRefresh = async () => {
    setRefreshing(true);
    await loadData();
    setRefreshing(false);
  };

  return (
    <ScrollView
      style={styles.container}
      refreshControl={<RefreshControl refreshing={refreshing} onRefresh={onRefresh} />}
    >
      <CafeStatCard label="Today's Sales" value={`₹${analytics?.todaySales || 0}`} />
      <CafeStatCard label="Today's Orders" value={analytics?.todayOrders || 0} />
      {/* Add more stat cards, charts, etc. */}
    </ScrollView>
  );
};
```

### Key Differences from Web
| Web | React Native |
|---|---|
| SVG chart inline | Use `react-native-svg` + `victory-native` |
| `requestAnimationFrame` count-up | `Animated.timing` for count-up |
| Window resize polling | `AppState` for visibility |
| Z-Report as inline modal | Bottom Sheet or Modal screen |

---

## 2. 🛍️ POS Screen (Point of Sale)

**Web Source:** [`LivePOS.tsx`](file://c:/Users/om%20bharat%20more/Desktop/CAFE/hotel-billing-cafe-management/Hotel-Billing/src/cafe/LivePOS.tsx) *(4165 lines)*

### What it does
- Split layout: **Menu panel** (left) + **Cart panel** (right)
- Category filter tabs for menu items
- Search menu items
- Add/remove items, change quantity
- Item customizations modal (sugar level, size, etc.)
- Order type selection: DINE_IN / TAKEAWAY / DELIVERY
- Table selection for dine-in
- **Send KOT** to kitchen
- **Generate Bill** with discount support
- **Process Payment** (Cash / UPI / Card / Wallet)
- Print bill (hardware thermal printer)
- Share bill as PDF
- Web Audio API feedback tones on item add/KOT send

### React Native Layout

```typescript
// src/screens/POSScreen.tsx
import React, { useState } from 'react';
import { View, StyleSheet } from 'react-native';
import { MenuPanel } from './pos/MenuPanel';
import { CartPanel } from './pos/CartPanel';

export const POSScreen = () => {
  // On phone: tab-based or bottom sheet for cart
  // On tablet: side-by-side split layout
  const [cart, setCart] = useState([]);

  return (
    <View style={styles.container}>
      {/* Tablet: Row, Phone: Stack with CartBottomSheet */}
      <MenuPanel onAddToCart={(item) => setCart(prev => [...prev, item])} />
      <CartPanel cart={cart} onUpdate={setCart} />
    </View>
  );
};
```

### Audio Feedback → React Native
```typescript
// Replace Web Audio API with:
import Sound from 'react-native-sound';
// OR
import { Audio } from 'expo-av';

const playAddFeedback = async () => {
  const { sound } = await Audio.Sound.createAsync(require('../assets/sounds/add.mp3'));
  await sound.playAsync();
};
```

### Cart Item Interface
```typescript
interface CartItem {
  id: string;                   // uuid
  item: CafeMenuItem;
  quantity: number;
  unitPrice: number;
  customizations?: SelectedCustomization[];
  notes?: string;
}
```

---

## 3. 🔥 Kitchen KOT Screen

**Web Source:** [`KitchenKOT.tsx`](file://c:/Users/om%20bharat%20more/Desktop/CAFE/hotel-billing-cafe-management/Hotel-Billing/src/cafe/KitchenKOT.tsx) *(1121 lines)*

### What it does
- Live display of all active Kitchen Order Tickets
- Filter by: ALL / DINE_IN / TAKEAWAY / DELIVERY
- Search by table/order number
- KOT status progression: PENDING → COOKING → READY → SERVED
- Sound notification for new incoming KOTs
- New KOT banner alert
- Print KOT to thermal printer
- Real-time polling (15s interval)

### Key Logic: Active KOT Filter

```typescript
// Only show KOTs that are:
// 1. Not SERVED or CANCELLED
// 2. Payment not yet collected
// 3. For DINE_IN orders — table must still be OCCUPIED

const activeKots = kots.filter(kot => {
  if (['SERVED', 'CANCELLED'].includes(kot.status)) return false;
  if (paidOrderIdentifiers.has(String(kot.orderId))) return false;
  if (kot.orderType === 'DINE_IN') {
    const tableStatus = tableStatusMap.get(kot.tableNumber);
    if (tableStatus && tableStatus !== 'OCCUPIED') return false;
  }
  return true;
});
```

### React Native Audio Alert
```typescript
// For new KOT notification sound:
import { Audio } from 'expo-av';

const playNewKotAlert = async () => {
  await Audio.setAudioModeAsync({ playsInSilentModeIOS: true });
  const { sound } = await Audio.Sound.createAsync(require('../assets/sounds/ding.mp3'));
  await sound.playAsync();
};
```

---

## 4. 🪑 Tables Screen

**Web Sources:** [`TableLayout.tsx`](file://c:/Users/om%20bharat%20more/Desktop/CAFE/hotel-billing-cafe-management/Hotel-Billing/src/cafe/TableLayout.tsx), [`TablesLayout.tsx`](file://c:/Users/om%20bharat%20more/Desktop/CAFE/hotel-billing-cafe-management/Hotel-Billing/src/cafe/TablesLayout.tsx)

### What it does
- Visual grid of all tables with color-coded status
- Table status colors:
  - 🟢 AVAILABLE — Green
  - 🟠 OCCUPIED — Orange
  - 🔵 RESERVED — Blue
  - 🔴 BILLING — Red
  - ⚪ CLEANING — Grey
- Tap table → open order or start new order
- Reserve table (modal with guest name, phone, time)
- Transfer/merge tables
- Section filter (Main Hall, Terrace, Private Dining)

### React Native Table Grid
```typescript
import { FlatList, TouchableOpacity, View, Text } from 'react-native';

const TABLE_STATUS_COLORS = {
  AVAILABLE: '#218653',
  OCCUPIED: '#C18553',
  RESERVED: '#3B82F6',
  BILLING: '#C74646',
  CLEANING: '#9E8575',
};

const TableCard = ({ table, onPress }) => (
  <TouchableOpacity
    style={[styles.tableCard, { borderColor: TABLE_STATUS_COLORS[table.status] }]}
    onPress={() => onPress(table)}
  >
    <Text style={styles.tableNumber}>{table.tableNumber}</Text>
    <Text style={styles.status}>{table.status}</Text>
    <Text style={styles.capacity}>{table.seatingCapacity} seats</Text>
    {table.guests && <Text>{table.guests} guests</Text>}
  </TouchableOpacity>
);
```

---

## 5. 🍽️ Menu Management Screen

**Web Source:** [`CafeMenuManagement.tsx`](file://c:/Users/om%20bharat%20more/Desktop/CAFE/hotel-billing-cafe-management/Hotel-Billing/src/cafe/CafeMenuManagement.tsx)

### What it does
- View all menu items grouped by category
- Search items
- Filter by: All / Veg / Non-Veg / Available / Unavailable
- Add new item (modal form)
- Edit item (inline or modal)
- Toggle availability on/off (quick action)
- Delete item
- GST/HSN settings per item
- Item customizations editor (add-ons, sizes)
- Image upload

### Access Control
```
View: All authenticated roles
Create/Edit/Delete: ADMIN, OWNER, MANAGER, CAFE_ADMIN
Toggle Availability: + KITCHEN role
```

---

## 6. 💳 Payments Screen

**Web Source:** [`Payments.tsx`](file://c:/Users/om%20bharat%20more/Desktop/CAFE/hotel-billing-cafe-management/Hotel-Billing/src/cafe/Payments.tsx)

### What it does
- Payment history list with filters (Today, This Week, Custom)
- Filter by payment method
- Payment summary stats (Cash / UPI / Card totals)
- Process new payment button

---

## 7. 📊 Reports Screen

**Web Source:** [`CafeReports.tsx`](file://c:/Users/om%20bharat%20more/Desktop/CAFE/hotel-billing-cafe-management/Hotel-Billing/src/cafe/CafeReports.tsx) *(3413 lines)*

### Main Tabs
| Tab | Content |
|---|---|
| Overview | KPI cards + sales trend chart |
| Sales | Day-wise order/revenue table |
| Payments | Payment method breakdown |
| Items | Top-selling items with revenue |
| GST Reports | GSTR-1, GSTR-2B, GSTR-3B, HSN |

### Date Filters
`Today` | `Yesterday` | `Last 7 Days` | `This Month` | `Custom`

### GST Sub-tabs
- Sales GST Report (GSTR-1 preparation)
- Purchase GST Report (GSTR-2B reconciliation)
- HSN Summary Report
- GSTR-3B Summary

---

## 8. 🛒 Purchase Dashboard Screen

**Web Source:** [`PurchaseDashboard.tsx`](file://c:/Users/om%20bharat%20more/Desktop/CAFE/hotel-billing-cafe-management/Hotel-Billing/src/cafe/PurchaseDashboard.tsx)

### What it does
- Purchase KPI summary (Total Purchased, Pending, This Month)
- Supplier management (list, add, delete)
- Purchase Orders (raise PO, track status)
- Goods Receipt Notes (GRN)
- Supplier Invoices (track payables)
- Purchase Returns
- OCR invoice scanning (`purchaseOcrParser.ts`)

> [!NOTE]
> `purchaseOcrParser.ts` uses browser-based OCR. In React Native, use **ML Kit Text Recognition** or **Tesseract.js** via expo-camera.

---

## 9. ⚙️ Settings Screen

**Web Source:** [`CafeSettings.tsx`](file://c:/Users/om%20bharat%20more/Desktop/CAFE/hotel-billing-cafe-management/Hotel-Billing/src/cafe/CafeSettings.tsx)

### Settings Tabs (grouped)

**Store Profile & Identity**
- `business` — Restaurant name, logo, address, GSTIN
- `language` — English / Hindi / Marathi

**Billing & Compliance**
- `tax` — GST rate, CGST/SGST/IGST, tax inclusive toggle
- `payments` — Enable/disable payment modes
- `receipt` — Header, footer, paper width, invoice prefix *(Live Preview)*

**Operations & Hardware**
- `printer` — Printer type (USB/Network/Bluetooth), IP, port
- `tables` — Table count, prefix, sections
- `pos` — Default order type, auto-KOT, item images
- `orders` — KOT station, auto-mark served
- `account` — Password change, data reset *(ADMIN only)*

### React Native Settings Navigation
```typescript
// Use a nested Stack navigator for settings
const SettingsNavigator = () => (
  <Stack.Navigator>
    <Stack.Screen name="SettingsMenu" component={SettingsMenuScreen} />
    <Stack.Screen name="BusinessSettings" component={BusinessTab} />
    <Stack.Screen name="TaxSettings" component={TaxTab} />
    <Stack.Screen name="PrinterSettings" component={PrinterTab} />
    {/* ... */}
  </Stack.Navigator>
);
```
