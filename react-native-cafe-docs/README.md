# 📚 Cafe Management System — Documentation Index

> **Full Stack: Spring Boot Backend + React (Web) / React Native (Mobile)**  
> *Generated from source analysis of `hotel-billing-cafe-management/` codebase*  
> Last Updated: October 2026

---

## 📖 Documentation Parts

| # | File | Contents |
|---|---|---|
| 1 | [01-overview.md](./01-overview.md) | Architecture, tech stack, modules, design system, i18n, security, DB schema |
| 2 | [02-setup.md](./02-setup.md) | Prerequisites, DB setup, env vars, running backend & frontend, Flyway migrations |
| 3 | [03-rn-dependencies-structure.md](./03-rn-dependencies-structure.md) | RN dependencies, project structure, auth flow, navigation, web→RN mapping |
| 4 | [04-api-reference.md](./04-api-reference.md) | Complete REST API: all endpoints, payloads, responses, error codes |
| 5 | [05-data-models.md](./05-data-models.md) | All TypeScript interfaces & enums (shared between web and RN) |
| 6 | [06-screens-guide.md](./06-screens-guide.md) | Screen-by-screen: Dashboard, POS, Kitchen, Tables, Menu, Reports, Purchase, Settings |
| 7 | [07-api-service-layer.md](./07-api-service-layer.md) | Complete Axios service modules: auth, table, menu, order, KOT, bill, payment, reports |
| 8 | [08-theming-components-i18n-printing.md](./08-theming-components-i18n-printing.md) | Espresso theme tokens, reusable components, i18n hook, printing services |
| 9 | [09-state-realtime-gst.md](./09-state-realtime-gst.md) | Redux store, polling hook, GST calculations, security best practices |

---

## ⚡ Quick Reference

### API Base URLs
```
Development:  http://localhost:8080/api
Android Emu:  http://10.0.2.2:8080/api
Production:   https://your-domain.com/api
```

### Default Credentials (dev)
```
DB User:      cafe_user
DB Password:  CafeApp@2026!
DB Name:      cafe_management
DB Port:      1433
```

### App Ports
```
Backend:      8080
Frontend Web: 5173
```

---

## 🗺️ API Endpoints Quick Map

| Module | Endpoint Prefix |
|---|---|
| Auth | `POST /api/auth/login` |
| Tables | `GET/POST /api/cafe/tables` |
| Menu | `GET/POST /api/cafe/menu-items` |
| Orders | `GET/POST /api/cafe/orders` |
| KOTs | `GET /api/cafe/kots` |
| Bills | `GET/POST /api/cafe/bills` |
| Payments | `GET/POST /api/cafe/payments/process` |
| Reports | `GET /api/cafe/reports/analytics` |
| GST Reports | `GET /api/cafe/reports/gst/*` |
| Purchase | `GET/POST /api/cafe/purchase/*` |
| Settings | `GET/PUT /api/cafe/settings` |
| Hardware Print | `POST /api/cafe/hardware/print/*` |
| Swagger | `GET /swagger-ui.html` |
| Health | `GET /actuator/health` |

---

## 🎨 Design System Quick Reference

```typescript
// Primary Brand Colors
canvas:   '#FFF8F0'   // Warm ivory background
primary:  '#C18553'   // Caramel gold — buttons, accents
secondary:'#8C5B3D'   // Mocha brown — subheaders
sidebar:  '#332218'   // Espresso dark — navigation

// Status Colors
success:  '#218653'   // Available, paid, completed
warning:  '#8C5B3D'   // Occupied, cooking, pending
error:    '#C74646'   // Cancelled, overdue
info:     '#C18553'   // Reserved, takeaway
```

---

## 🏷️ Key Enums Summary

```typescript
OrderStatus:  OPEN | PREPARING | READY | SERVED | BILL_REQUESTED | COMPLETED | PAID | CANCELLED
OrderType:    DINE_IN | TAKEAWAY | DELIVERY
TableStatus:  AVAILABLE | OCCUPIED | RESERVED | BILLING | CLEANING
KOTStatus:    PENDING | COOKING | READY | SERVED | CANCELLED
BillStatus:   PENDING | BILL_REQUESTED | PAID | CANCELLED
PaymentMethod:CASH | UPI | CARD | WALLET | NET_BANKING | CHEQUE | DUE
UserRole:     ADMIN | OWNER | MANAGER | CAFE_ADMIN | CASHIER | KITCHEN
```

---

## 📦 React Native Key Dependencies

```json
{
  "@react-navigation/native": "navigation",
  "@react-navigation/bottom-tabs": "tab navigation",
  "axios": "HTTP client",
  "@react-native-async-storage/async-storage": "local storage",
  "react-native-keychain": "secure JWT storage",
  "react-native-vector-icons": "icons (replaces lucide-react)",
  "@reduxjs/toolkit": "state management",
  "react-redux": "Redux bindings",
  "react-native-flash-message": "toast notifications",
  "react-native-modal": "modals",
  "react-native-bluetooth-escpos-printer": "Bluetooth thermal printing",
  "expo-print": "PDF generation",
  "expo-sharing": "PDF sharing"
}
```

---

## ⚠️ Important Migration Notes

> [!WARNING]
> When migrating from React Web to React Native:
> 1. **All** `<div>`, `<p>`, `<span>` → `<View>` and `<Text>`
> 2. `localStorage` → `AsyncStorage` (non-sensitive) / `Keychain` (JWT)
> 3. `window.addEventListener` → `DeviceEventEmitter` or Redux events
> 4. `document.hidden` → `AppState.currentState !== 'active'`
> 5. SVG charts → `react-native-svg` + `victory-native`
> 6. CSS classes → `StyleSheet.create()`
> 7. `lucide-react` → `react-native-vector-icons` or `@expo/vector-icons`
> 8. Web Audio API → `expo-av` or `react-native-sound`
> 9. `window.print()` → Backend hardware print API or Bluetooth printer
> 10. OCR in browser → ML Kit Text Recognition (React Native)

---

## 🔒 Role Permissions Matrix

| Feature | ADMIN | OWNER | MANAGER | CAFE_ADMIN | CASHIER | KITCHEN |
|---|:---:|:---:|:---:|:---:|:---:|:---:|
| View Dashboard | ✅ | ✅ | ✅ | ✅ | ✅ | ✅ |
| POS & Orders | ✅ | ✅ | ✅ | ✅ | ✅ | — |
| Process Payment | ✅ | ✅ | ✅ | ✅ | ✅ | — |
| Manage Menu | ✅ | ✅ | ✅ | ✅ | — | — |
| Toggle Availability | ✅ | ✅ | ✅ | ✅ | — | ✅ |
| View Reports | ✅ | ✅ | ✅ | ✅ | — | — |
| Purchase Mgmt | ✅ | ✅ | ✅ | ✅ | — | — |
| Update Settings | ✅ | ✅ | — | ✅ | — | — |
| Delete Records | ✅ | ✅ | ✅ | ✅ | — | — |
| Data Reset | ✅ | ✅ | — | — | — | — |
