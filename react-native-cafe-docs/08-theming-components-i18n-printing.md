# 🎨 Part 8 — Theming, Components, i18n & Printing

---

## 🎨 Espresso Theme — React Native Adaptation

```typescript
// src/theme/cafeTheme.ts
import { StyleSheet } from 'react-native';

export const COLORS = {
  // Backgrounds
  canvas: '#FFF8F0',
  surface: '#FFFFFF',
  sidebar: '#332218',
  subtle: '#FAF0E4',

  // Brand
  primary: '#C18553',
  primaryHover: '#A5663D',
  secondary: '#8C5B3D',
  accent: '#C18553',

  // Typography
  textPrimary: '#332218',
  textSecondary: '#7B6252',
  textPlaceholder: '#9E8575',
  textOnPrimary: '#FFFFFF',

  // Borders
  border: '#EEDFCF',
  borderSubtle: '#F6EDE2',
  borderFocus: '#C18553',

  // Status
  success: '#218653',
  successBg: '#EDF5EE',
  warning: '#8C5B3D',
  warningBg: '#FAF0E4',
  error: '#C74646',
  errorBg: '#FDF0EE',
  info: '#C18553',
  infoBg: '#FDF7F0',
  neutral: '#7B6252',
  neutralBg: '#FAF0E4',
};

export const SPACING = {
  xs: 4,
  sm: 8,
  md: 12,
  lg: 16,
  xl: 24,
  xxl: 32,
};

export const FONT_SIZES = {
  xs: 10,
  sm: 12,
  base: 14,
  md: 16,
  lg: 18,
  xl: 22,
  xxl: 28,
};

export const RADIUS = {
  sm: 6,
  md: 8,
  lg: 12,
  xl: 16,
  pill: 9999,
};

export const SHADOWS = {
  card: {
    shadowColor: '#332218',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.06,
    shadowRadius: 4,
    elevation: 2,
  },
  modal: {
    shadowColor: '#241811',
    shadowOffset: { width: 0, height: 8 },
    shadowOpacity: 0.2,
    shadowRadius: 16,
    elevation: 8,
  },
};

// Table status to color mapping
export const TABLE_STATUS_COLOR: Record<string, string> = {
  AVAILABLE: '#218653',
  OCCUPIED: '#C18553',
  RESERVED: '#3B82F6',
  BILLING: '#C74646',
  CLEANING: '#9E8575',
};

// Order status to badge color mapping
export const ORDER_STATUS_BADGE: Record<string, { bg: string; text: string }> = {
  OPEN:           { bg: '#EDF5EE', text: '#218653' },
  PREPARING:      { bg: '#FAF0E4', text: '#8C5B3D' },
  READY:          { bg: '#FDF7F0', text: '#C18553' },
  SERVED:         { bg: '#FDF7F0', text: '#C18553' },
  BILL_REQUESTED: { bg: '#FDF0EE', text: '#C74646' },
  COMPLETED:      { bg: '#EDF5EE', text: '#218653' },
  PAID:           { bg: '#EDF5EE', text: '#218653' },
  CANCELLED:      { bg: '#FDF0EE', text: '#C74646' },
};
```

---

## 🧩 Reusable Components

### CafeStatCard

```typescript
// src/components/CafeStatCard.tsx
import React from 'react';
import { View, Text, TouchableOpacity, StyleSheet } from 'react-native';
import { COLORS, SPACING, FONT_SIZES, RADIUS, SHADOWS } from '../theme/cafeTheme';

interface CafeStatCardProps {
  label: string;
  value: string | number;
  footer?: string;
  onPress?: () => void;
}

export const CafeStatCard: React.FC<CafeStatCardProps> = ({
  label, value, footer, onPress
}) => (
  <TouchableOpacity
    style={styles.card}
    onPress={onPress}
    activeOpacity={onPress ? 0.7 : 1}
  >
    <Text style={styles.label}>{label}</Text>
    <Text style={styles.value}>{value}</Text>
    {footer && <Text style={styles.footer}>{footer}</Text>}
  </TouchableOpacity>
);

const styles = StyleSheet.create({
  card: {
    backgroundColor: COLORS.surface,
    borderRadius: RADIUS.lg,
    padding: SPACING.lg,
    borderWidth: 1,
    borderColor: COLORS.border,
    ...SHADOWS.card,
    margin: SPACING.sm,
    flex: 1,
  },
  label: {
    fontSize: FONT_SIZES.sm,
    color: COLORS.textSecondary,
    marginBottom: SPACING.xs,
  },
  value: {
    fontSize: FONT_SIZES.xl,
    fontWeight: '700',
    color: COLORS.textPrimary,
  },
  footer: {
    fontSize: FONT_SIZES.xs,
    color: COLORS.textPlaceholder,
    marginTop: SPACING.xs,
  },
});
```

---

### CafeBadge

```typescript
// src/components/CafeBadge.tsx
import React from 'react';
import { View, Text, StyleSheet } from 'react-native';
import { RADIUS, FONT_SIZES } from '../theme/cafeTheme';
import { ORDER_STATUS_BADGE } from '../theme/cafeTheme';

interface CafeBadgeProps {
  status: string;
  label?: string;
}

export const CafeBadge: React.FC<CafeBadgeProps> = ({ status, label }) => {
  const colors = ORDER_STATUS_BADGE[status] || { bg: '#FAF0E4', text: '#7B6252' };
  return (
    <View style={[styles.badge, { backgroundColor: colors.bg }]}>
      <Text style={[styles.text, { color: colors.text }]}>
        {label || status}
      </Text>
    </View>
  );
};

const styles = StyleSheet.create({
  badge: {
    paddingHorizontal: 8,
    paddingVertical: 2,
    borderRadius: RADIUS.pill,
    alignSelf: 'flex-start',
  },
  text: {
    fontSize: FONT_SIZES.xs,
    fontWeight: '600',
  },
});
```

---

### CafeSearchBar

```typescript
// src/components/CafeSearchBar.tsx
import React from 'react';
import { View, TextInput, StyleSheet } from 'react-native';
import { Feather } from '@expo/vector-icons'; // or react-native-vector-icons
import { COLORS, SPACING, RADIUS, FONT_SIZES } from '../theme/cafeTheme';

interface CafeSearchBarProps {
  value: string;
  onChangeText: (text: string) => void;
  placeholder?: string;
}

export const CafeSearchBar: React.FC<CafeSearchBarProps> = ({
  value, onChangeText, placeholder = 'Search...'
}) => (
  <View style={styles.container}>
    <Feather name="search" size={16} color={COLORS.textPlaceholder} />
    <TextInput
      style={styles.input}
      value={value}
      onChangeText={onChangeText}
      placeholder={placeholder}
      placeholderTextColor={COLORS.textPlaceholder}
    />
  </View>
);

const styles = StyleSheet.create({
  container: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: COLORS.surface,
    borderRadius: RADIUS.md,
    borderWidth: 1,
    borderColor: COLORS.border,
    paddingHorizontal: SPACING.md,
    paddingVertical: SPACING.sm,
    gap: SPACING.sm,
  },
  input: {
    flex: 1,
    fontSize: FONT_SIZES.base,
    color: COLORS.textPrimary,
  },
});
```

---

### CafeToast (Flash Message)

```typescript
// src/components/CafeToast.tsx
// Uses react-native-flash-message

import FlashMessage, { showMessage } from 'react-native-flash-message';

export const showToast = (
  type: 'success' | 'error' | 'info' | 'warning',
  message: string
) => {
  showMessage({
    message,
    type: type === 'error' ? 'danger' : type,
    duration: 3000,
    backgroundColor: type === 'success' ? '#218653' : type === 'error' ? '#C74646' : '#C18553',
  });
};

// Add <FlashMessage position="top" /> to App root
```

---

## 🌐 i18n — Multi-Language (English / Hindi / Marathi)

```typescript
// src/i18n/cafeI18n.ts
export type CafeLanguage = 'English' | 'Hindi' | 'Marathi';

const translations = {
  English: {
    dashboard: {
      title: 'Dashboard',
      todaysSales: "Today's Sales",
      todaysOrders: "Today's Orders",
      avgBill: 'Avg. Bill Value',
      pendingKOTs: 'Pending KOTs',
      openPOS: 'Open POS',
      refreshData: 'Refresh',
      zReportBtn: 'Z-Report',
      reserveTableBtn: 'Reserve Table',
    },
    pos: {
      addToCart: 'Add',
      sendKOT: 'Send to Kitchen',
      generateBill: 'Generate Bill',
      processPayment: 'Process Payment',
      orderType: 'Order Type',
      selectTable: 'Select Table',
      emptyCart: 'Cart is empty',
    },
    kitchen: {
      pendingKOTs: 'Pending KOTs',
      markCooking: 'Mark Cooking',
      markReady: 'Mark Ready',
      markServed: 'Mark Served',
      newKOT: 'New KOT received!',
    },
    // ... more sections
  },

  Hindi: {
    dashboard: {
      title: 'डैशबोर्ड',
      todaysSales: 'आज की बिक्री',
      todaysOrders: 'आज के ऑर्डर',
      avgBill: 'औसत बिल मूल्य',
      pendingKOTs: 'लंबित KOTs',
      openPOS: 'POS खोलें',
      refreshData: 'रिफ्रेश',
      zReportBtn: 'Z-रिपोर्ट',
      reserveTableBtn: 'टेबल बुक करें',
    },
    pos: {
      addToCart: 'जोड़ें',
      sendKOT: 'रसोई को भेजें',
      generateBill: 'बिल बनाएं',
      processPayment: 'भुगतान करें',
      orderType: 'ऑर्डर प्रकार',
      selectTable: 'टेबल चुनें',
      emptyCart: 'कार्ट खाली है',
    },
    kitchen: {
      pendingKOTs: 'लंबित KOTs',
      markCooking: 'खाना बन रहा है',
      markReady: 'तैयार है',
      markServed: 'परोस दिया',
      newKOT: 'नया KOT आया!',
    },
  },

  Marathi: {
    dashboard: {
      title: 'डॅशबोर्ड',
      todaysSales: 'आजची विक्री',
      todaysOrders: 'आजचे ऑर्डर',
      avgBill: 'सरासरी बिल किंमत',
      pendingKOTs: 'प्रलंबित KOTs',
      openPOS: 'POS उघडा',
      refreshData: 'रिफ्रेश',
      zReportBtn: 'Z-रिपोर्ट',
      reserveTableBtn: 'टेबल राखीव करा',
    },
    pos: {
      addToCart: 'जोडा',
      sendKOT: 'स्वयंपाकघरात पाठवा',
      generateBill: 'बिल तयार करा',
      processPayment: 'पेमेंट करा',
      orderType: 'ऑर्डर प्रकार',
      selectTable: 'टेबल निवडा',
      emptyCart: 'कार्ट रिकामी आहे',
    },
    kitchen: {
      pendingKOTs: 'प्रलंबित KOTs',
      markCooking: 'स्वयंपाक सुरू',
      markReady: 'तयार',
      markServed: 'दिले',
      newKOT: 'नवीन KOT आले!',
    },
  },
} as const;

export type TranslationKeys = typeof translations.English;

// Hook
import { useState, useCallback } from 'react';
import AsyncStorage from '@react-native-async-storage/async-storage';

const LANG_KEY = 'ajalkar_cafe_language';

export const useCafeLanguage = () => {
  const [language, setLanguageState] = useState<CafeLanguage>('English');

  const loadLanguage = useCallback(async () => {
    const saved = await AsyncStorage.getItem(LANG_KEY);
    if (saved === 'Hindi' || saved === 'Marathi' || saved === 'English') {
      setLanguageState(saved);
    }
  }, []);

  const setLanguage = useCallback(async (lang: CafeLanguage) => {
    setLanguageState(lang);
    await AsyncStorage.setItem(LANG_KEY, lang);
  }, []);

  const t = translations[language];
  return { language, setLanguage, t, loadLanguage };
};
```

---

## 🖨️ Printing Guide

### Hardware Thermal Printer (via backend)
```typescript
// src/services/hardwarePrintService.ts
import apiClient from '../api/client';

export const printBillHardware = async (billId: string, businessId?: number) => {
  try {
    const response = await apiClient.post(
      `/cafe/hardware/print/bill/${billId}`,
      {},
      { params: { businessId } }
    );
    return response;
  } catch (err) {
    console.error('Hardware print failed:', err);
    throw err;
  }
};

export const printKotHardware = async (orderId: number, businessId?: number) => {
  try {
    const response = await apiClient.post(
      `/cafe/hardware/print/kot/${orderId}`,
      {},
      { params: { businessId } }
    );
    return response;
  } catch (err) {
    console.error('KOT hardware print failed:', err);
    throw err;
  }
};
```

### Bluetooth Thermal Printer (React Native)
```typescript
// src/services/bluetoothPrinterService.ts
import BluetoothEscposPrinter from 'react-native-bluetooth-escpos-printer';

export const printBillViaBluetooth = async (bill: CafeBill, settings: CafeSettingsConfig) => {
  const lineWidth = settings.paperWidth === '58mm' ? 32 : 48;

  await BluetoothEscposPrinter.printerAlign(BluetoothEscposPrinter.ALIGN.CENTER);
  await BluetoothEscposPrinter.printText(settings.restaurantName + '\n', { fonttype: 1 });
  await BluetoothEscposPrinter.printText(settings.address + '\n', {});
  await BluetoothEscposPrinter.printText(`GSTIN: ${settings.gstin}\n`, {});
  await BluetoothEscposPrinter.printText('-'.repeat(lineWidth) + '\n', {});
  await BluetoothEscposPrinter.printerAlign(BluetoothEscposPrinter.ALIGN.LEFT);
  await BluetoothEscposPrinter.printText(`Bill No: ${bill.billNumber}\n`, {});
  await BluetoothEscposPrinter.printText(`Table: ${bill.tableNumber}\n`, {});
  // ... items
  await BluetoothEscposPrinter.printText('-'.repeat(lineWidth) + '\n', {});
  await BluetoothEscposPrinter.printText(`Grand Total: ₹${bill.grandTotal}\n`, { fonttype: 1 });
  await BluetoothEscposPrinter.cutOnePoint();
};
```

### Share Bill as PDF (Expo)
```typescript
// src/services/sharePdfService.ts
import * as Print from 'expo-print';
import * as Sharing from 'expo-sharing';

export const shareBillAsPdf = async (bill: CafeBill, settings: CafeSettingsConfig) => {
  const html = generateBillHtml(bill, settings);
  const { uri } = await Print.printToFileAsync({ html });
  await Sharing.shareAsync(uri, {
    mimeType: 'application/pdf',
    dialogTitle: `Bill ${bill.billNumber}`,
  });
};

const generateBillHtml = (bill: CafeBill, settings: CafeSettingsConfig): string => `
  <html><body style="font-family: monospace; padding: 20px;">
    <h2 style="text-align:center">${settings.restaurantName}</h2>
    <p style="text-align:center">${settings.address}</p>
    <hr/>
    <p>Bill No: ${bill.billNumber}</p>
    <p>Table: ${bill.tableNumber}</p>
    <p>Grand Total: ₹${bill.grandTotal}</p>
  </body></html>
`;
```
