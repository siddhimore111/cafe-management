# 📱 Part 3 — React Native: Dependencies & Project Structure

---

## 📦 Recommended Dependencies

### Core Navigation
```bash
npm install @react-navigation/native @react-navigation/stack @react-navigation/bottom-tabs @react-navigation/drawer
npm install react-native-screens react-native-safe-area-context
npm install react-native-gesture-handler react-native-reanimated
```

### Network & Storage
```bash
npm install axios
npm install @react-native-async-storage/async-storage
# For secure JWT storage:
npm install react-native-keychain
# OR for Expo:
npx expo install expo-secure-store
```

### UI Components
```bash
# Icons (replaces lucide-react)
npm install react-native-vector-icons
# OR (Expo)
npx expo install @expo/vector-icons

# Date picker
npm install @react-native-community/datetimepicker

# PDF generation & sharing
npm install react-native-pdf-lib react-native-share
# OR (Expo)
npx expo install expo-print expo-sharing
```

### Printing (Bluetooth Thermal Printer)
```bash
# Bluetooth ESC/POS printing (replaces web bluetoothPrinterService)
npm install react-native-bluetooth-escpos-printer
```

### State Management
```bash
# Recommended for cafe app complexity:
npm install @reduxjs/toolkit react-redux
# OR lightweight alternative:
npm install zustand
```

### Miscellaneous
```bash
npm install react-native-flash-message  # replaces CafeToast
npm install react-native-modal          # replaces Modal component
npm install react-native-camera         # for OCR purchase scanning
npm install @react-native-camera-roll/camera-roll
```

---

## 🗂️ Recommended Project Structure

```
CafeApp/
├── src/
│   ├── api/                    # API service layer
│   │   ├── client.ts           # Axios instance + interceptors
│   │   ├── authApi.ts          # POST /auth/login, /register
│   │   ├── menuApi.ts          # Menu items CRUD
│   │   ├── orderApi.ts         # Orders, KOTs
│   │   ├── tableApi.ts         # Tables management
│   │   ├── billApi.ts          # Bills & receipts
│   │   ├── paymentApi.ts       # Payments
│   │   ├── reportsApi.ts       # Analytics & GST reports
│   │   ├── purchaseApi.ts      # Purchase management
│   │   └── settingsApi.ts      # App settings
│   │
│   ├── screens/                # Screen components (1:1 with web pages)
│   │   ├── DashboardScreen.tsx # → CafeDashboard.tsx
│   │   ├── POSScreen.tsx       # → LivePOS.tsx
│   │   ├── KitchenScreen.tsx   # → KitchenKOT.tsx
│   │   ├── TablesScreen.tsx    # → TableLayout.tsx
│   │   ├── MenuScreen.tsx      # → CafeMenuManagement.tsx
│   │   ├── PaymentsScreen.tsx  # → Payments.tsx
│   │   ├── ReportsScreen.tsx   # → CafeReports.tsx
│   │   ├── PurchaseScreen.tsx  # → PurchaseDashboard.tsx
│   │   ├── SettingsScreen.tsx  # → CafeSettings.tsx
│   │   └── LoginScreen.tsx     # New auth screen
│   │
│   ├── components/             # Reusable UI components
│   │   ├── CafeStatCard.tsx    # KPI metric card
│   │   ├── CafeBadge.tsx       # Status badge
│   │   ├── CafeSearchBar.tsx   # Search input
│   │   ├── CafeFilterTabs.tsx  # Tab filter row
│   │   ├── CafeEmptyState.tsx  # Empty list state
│   │   ├── CafeToast.tsx       # Toast notification
│   │   └── CafePageHeader.tsx  # Screen header
│   │
│   ├── navigation/
│   │   ├── AppNavigator.tsx    # Root navigator
│   │   ├── AuthNavigator.tsx   # Auth stack
│   │   └── MainNavigator.tsx   # Bottom tabs + drawer
│   │
│   ├── store/                  # Redux / Zustand state
│   │   ├── authSlice.ts
│   │   ├── menuSlice.ts
│   │   ├── orderSlice.ts
│   │   └── settingsSlice.ts
│   │
│   ├── hooks/                  # Custom hooks
│   │   ├── useAuth.ts          # Auth context
│   │   ├── useCafeLanguage.ts  # i18n
│   │   ├── useTenant.ts        # businessId resolver
│   │   └── useCountUp.ts       # Animated counter
│   │
│   ├── theme/
│   │   └── cafeTheme.ts        # Espresso design tokens (RN-adapted)
│   │
│   ├── i18n/
│   │   └── cafeI18n.ts         # English / Hindi / Marathi strings
│   │
│   ├── services/
│   │   ├── bluetoothPrinterService.ts
│   │   └── hardwarePrintService.ts
│   │
│   ├── types/
│   │   └── index.ts            # TypeScript interfaces (shared with web)
│   │
│   └── config/
│       └── api.ts              # API_BASE_URL constant
│
├── android/
├── ios/
├── app.json
├── tsconfig.json
└── package.json
```

---

## 🔑 Authentication Flow

### Login Screen → JWT → Secure Storage

```typescript
// src/api/client.ts
import axios from 'axios';
import * as Keychain from 'react-native-keychain';

export const API_BASE_URL = 'http://10.0.2.2:8080/api'; // Android emulator

const apiClient = axios.create({
  baseURL: API_BASE_URL,
  timeout: 15000,
  headers: { 'Content-Type': 'application/json' },
});

// Auto-attach JWT to every request
apiClient.interceptors.request.use(async (config) => {
  const credentials = await Keychain.getGenericPassword();
  if (credentials) {
    config.headers.Authorization = `Bearer ${credentials.password}`;
  }
  return config;
});

// Handle 401 - token expired, redirect to login
apiClient.interceptors.response.use(
  (response) => response,
  async (error) => {
    if (error.response?.status === 401) {
      await Keychain.resetGenericPassword();
      // Navigate to LoginScreen
    }
    return Promise.reject(error);
  }
);

export default apiClient;
```

### Auth API
```typescript
// src/api/authApi.ts
import apiClient from './client';

export interface LoginRequest {
  username: string;
  password: string;
}

export interface LoginResponse {
  token: string;
  refreshToken?: string;
  user: {
    id: number;
    username: string;
    fullName: string;
    role: string;
    businessId: number;
  };
}

export const login = (data: LoginRequest): Promise<LoginResponse> =>
  apiClient.post('/auth/login', data).then(r => r.data);

export const getUsers = (businessId?: number) =>
  apiClient.get('/auth/users', { params: { businessId } }).then(r => r.data);
```

---

## 🧭 Navigation Structure

```mermaid
flowchart TD
    Root["AppNavigator (Stack)"]
    Auth["AuthNavigator\n(Stack)"]
    Main["MainNavigator\n(Bottom Tabs)"]
    Login["LoginScreen"]
    Dash["DashboardScreen"]
    POS["POSScreen"]
    Kitchen["KitchenScreen"]
    Tables["TablesScreen"]
    More["More (Drawer)\n→ Reports\n→ Purchase\n→ Menu\n→ Settings"]

    Root --> Auth
    Root --> Main
    Auth --> Login
    Main --> Dash
    Main --> POS
    Main --> Kitchen
    Main --> Tables
    Main --> More
```

### Bottom Tab Icons Mapping
| Tab | Icon (web Lucide) | RN Icon Replacement |
|---|---|---|
| Dashboard | `Coffee` | `MaterialIcons: local-cafe` |
| POS | `ShoppingBag` | `MaterialIcons: shopping-bag` |
| Kitchen | `Flame` | `MaterialIcons: whatshot` |
| Tables | `Grid` | `MaterialIcons: grid-view` |
| More | `Menu` | `MaterialIcons: menu` |

---

## 🔄 Web → React Native Component Mapping

| Web Component | RN Replacement | Notes |
|---|---|---|
| `<div>` | `<View>` | Layout container |
| `<span>`, `<p>` | `<Text>` | All text needs `<Text>` wrapper |
| `<button>` | `<TouchableOpacity>` or `<Pressable>` | Touchable element |
| `<input>` | `<TextInput>` | Text input |
| `<select>` | `<Picker>` or modal list | Dropdown |
| `<img>` | `<Image>` | Images |
| `<svg>` charts | `react-native-svg` or `victory-native` | Charts |
| `Modal` | `react-native-modal` | Modals |
| `localStorage` | `AsyncStorage` / `Keychain` | Persistent storage |
| `window.addEventListener` | `DeviceEventEmitter` or state | Events |
| `document.hidden` | `AppState.currentState` | App visibility |
| CSS classes | `StyleSheet.create()` | Styling |
| CSS variables | `theme/cafeTheme.ts` constants | Design tokens |
