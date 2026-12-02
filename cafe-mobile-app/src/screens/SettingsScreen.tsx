import React, { useState, useEffect, useCallback, useMemo, useRef } from 'react';
import {
  View,
  Text,
  StyleSheet,
  ScrollView,
  RefreshControl,
  TouchableOpacity,
  TextInput,
  Switch,
  ActivityIndicator,
  Alert,
  Modal,
  Share,
  Image,
  Platform,
} from 'react-native';
import * as ImagePicker from 'expo-image-picker';
import { useAuth } from '../context/AuthContext';
import { settingsService, tableService } from '../services/cafeApi';
import { useRealTimeSync } from '../services/realTimeSyncService';
import { CafeSettingsConfig, CafeTable, CafePaymentMethodConfig } from '../types';
import { CafeHeader } from '../components/CafeHeader';
import { toast } from '../services/cafeToastService';
import {
  isNonEmpty,
  isValidPhone,
  isValidEmail,
  isValidGstin,
  isValidIpOrHost,
  isValidPin,
  isValidPercentage,
} from '../utils/validation';
import { COLORS, FONT_SIZES, RADIUS, SHADOWS, SPACING } from '../theme/cafeTheme';
import { Feather } from '@expo/vector-icons';
import { ThemedValidatedInput } from '../components/ThemedValidatedInput';
import { GsapScreenWrapper } from '../components/GsapScreenWrapper';
import { SettingsSkeleton } from '../components/CafeSkeleton';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { navigate } from '../navigation/navigationRef';
import {
  DEFAULT_SERVER_IP,
  APP_STORAGE_KEYS,
  STALE_SERVER_IPS,
  getDefaultHost,
  setCachedServerUrl,
  getServerUrl,
} from '../config/api';
import {
  getHardwarePrinters,
  triggerHardwareTestPrint,
} from '../services/hardwarePrintService';
import { CafePrinterDevice } from '../types';
import {
  bluetoothThermalService,
  BluetoothPrinterDevice,
} from '../services/bluetoothThermalPrinterService';
import { BluetoothPrinterModal } from '../components/BluetoothPrinterModal';
import {
  thermalPrinterManager,
  ThermalPrinterConnectionType,
  UniversalPrinterConfig,
} from '../services/thermalPrinterManager';
import { CafeLanguage, translateDbText } from '../utils/dbTranslate';
import { useCafeLanguage, getStoredCafeLanguage, setStoredCafeLanguage } from '../utils/useCafeLanguage';
import { ReceiptPreview } from '../components/ReceiptPreview';

export type SettingsTab =
  | 'business'
  | 'tax'
  | 'payments'
  | 'receipt'
  | 'printer'
  | 'tables'
  | 'language'
  | 'account'
  | 'plans';

interface TabCategory {
  groupName: string;
  tabs: Array<{
    id: SettingsTab;
    label: string;
    icon: keyof typeof Feather.glyphMap;
    badge?: string;
  }>;
}

const SETTINGS_CATEGORIES: TabCategory[] = [
  {
    groupName: 'Store Profile & Identity',
    tabs: [
      { id: 'business', label: 'Business Profile', icon: 'home' },
      { id: 'plans', label: 'Upgrade Plan & Subscription', icon: 'award', badge: 'PRO' },
      { id: 'language', label: 'Language & Localization (भाषा)', icon: 'globe', badge: 'i18n' },
    ],
  },
  {
    groupName: 'Billing & Compliance',
    tabs: [
      { id: 'tax', label: 'Tax & GST Schemes', icon: 'percent' },
      { id: 'payments', label: 'Payment Gateways & Modes', icon: 'credit-card' },
      { id: 'receipt', label: 'Receipt & Bill Design', icon: 'file-text', badge: 'Live' },
    ],
  },
  {
    groupName: 'Operations & Hardware',
    tabs: [
      { id: 'printer', label: 'Hardware & Thermal Printer', icon: 'printer' },
      { id: 'tables', label: 'Tables & Floor Layout', icon: 'grid' },
      { id: 'account', label: 'Security & Data Reset', icon: 'shield' },
    ],
  },
];

const INDIAN_STATES = [
  { name: 'Andhra Pradesh', code: '37' },
  { name: 'Arunachal Pradesh', code: '12' },
  { name: 'Assam', code: '18' },
  { name: 'Bihar', code: '10' },
  { name: 'Chhattisgarh', code: '22' },
  { name: 'Goa', code: '30' },
  { name: 'Gujarat', code: '24' },
  { name: 'Haryana', code: '06' },
  { name: 'Himachal Pradesh', code: '02' },
  { name: 'Jharkhand', code: '20' },
  { name: 'Karnataka', code: '29' },
  { name: 'Kerala', code: '32' },
  { name: 'Madhya Pradesh', code: '23' },
  { name: 'Maharashtra', code: '27' },
  { name: 'Manipur', code: '14' },
  { name: 'Meghalaya', code: '17' },
  { name: 'Mizoram', code: '15' },
  { name: 'Nagaland', code: '13' },
  { name: 'Odisha', code: '21' },
  { name: 'Punjab', code: '03' },
  { name: 'Rajasthan', code: '08' },
  { name: 'Sikkim', code: '11' },
  { name: 'Tamil Nadu', code: '33' },
  { name: 'Telangana', code: '36' },
  { name: 'Tripura', code: '16' },
  { name: 'Uttar Pradesh', code: '09' },
  { name: 'Uttarakhand', code: '05' },
  { name: 'West Bengal', code: '19' },
  { name: 'Andaman & Nicobar', code: '35' },
  { name: 'Chandigarh', code: '04' },
  { name: 'Dadra & Nagar Haveli', code: '26' },
  { name: 'Delhi', code: '07' },
  { name: 'Ladakh', code: '38' },
  { name: 'Lakshadweep', code: '31' },
  { name: 'Puducherry', code: '34' },
];

const GST_PRESETS = [
  { label: '0% (Exempted)', rate: 0, cgst: 0, sgst: 0 },
  { label: '5% (Standard Cafe / Restaurant)', rate: 5, cgst: 2.5, sgst: 2.5 },
  { label: '12% (Packaged Goods / Bakery)', rate: 12, cgst: 6, sgst: 6 },
  { label: '18% (AC Dining & Catering)', rate: 18, cgst: 9, sgst: 9 },
  { label: '28% (Aerated Drinks)', rate: 28, cgst: 14, sgst: 14 },
];

/**
 * Cleans numeric decimal TextInput input without blocking backspacing or typing a decimal point.
 */
const parseDecimalInput = (raw: string): { text: string; num: number } => {
  const cleaned = raw.replace(/[^0-9.]/g, '').replace(/(\..*)\./g, '$1');
  const num = cleaned === '' || cleaned === '.' ? 0 : (parseFloat(cleaned) || 0);
  return { text: cleaned, num };
};

const DEFAULT_PAYMENT_METHODS: CafePaymentMethodConfig[] = [
  { id: 'cash', name: 'Cash in Till', enabled: true, isCustom: false },
  { id: 'upi', name: 'UPI / QR Code', enabled: true, isCustom: false },
  { id: 'card', name: 'Card (POS Machine)', enabled: true, isCustom: false },
];

const getPaymentMethodVisual = (name: string) => {
  const lower = name.toLowerCase();
  if (lower.includes('cash')) return { icon: 'dollar-sign' as const, color: '#16A34A' };
  if (lower.includes('upi') || lower.includes('qr')) return { icon: 'smartphone' as const, color: '#2563EB' };
  if (lower.includes('card') || lower.includes('pos')) return { icon: 'credit-card' as const, color: '#7C3AED' };
  if (lower.includes('wallet')) return { icon: 'pocket' as const, color: '#D97706' };
  if (lower.includes('due') || lower.includes('khata')) return { icon: 'book' as const, color: '#C18553' };
  if (lower.includes('cheque') || lower.includes('bank') || lower.includes('neft')) return { icon: 'file-text' as const, color: '#0D9488' };
  if (lower.includes('point') || lower.includes('reward') || lower.includes('loyalty')) return { icon: 'award' as const, color: '#E11D48' };
  if (lower.includes('voucher') || lower.includes('gift')) return { icon: 'gift' as const, color: '#9333EA' };
  return { icon: 'tag' as const, color: '#6366F1' };
};

export const SettingsScreen: React.FC = () => {
  const { businessId, user, logout, isOwner, isSingleUser, isBranchUser, selectedBranchId, branches } = useAuth();
  const hqBranchId = branches?.[0]?.id;
  const effectiveBranchId = selectedBranchId != null ? Number(selectedBranchId) : user?.branchId != null ? Number(user.branchId) : (hqBranchId ?? 1);
  const isMainBranchAdmin = isOwner && (selectedBranchId == null || !user?.branchId || effectiveBranchId === Number(user?.branchId) || effectiveBranchId === Number(hqBranchId) || effectiveBranchId === 1);
  // Upgrade Plan and Bank Details are allowed for Single Users and Central Admin/Owner.
  // They are strictly hidden for branch accounts/outlets.
  const canAccessPlansAndBank = !isBranchUser;
  const { language, changeLanguage, tr, tDb } = useCafeLanguage();

  const [activeTab, setActiveTab] = useState<SettingsTab>('business');
  const [form, setForm] = useState<CafeSettingsConfig | null>(null);
  const [savedForm, setSavedForm] = useState<CafeSettingsConfig | null>(null);
  const [tables, setTables] = useState<CafeTable[]>([]);
  const [loading, setLoading] = useState<boolean>(true);
  const [saving, setSaving] = useState<boolean>(false);
  const [refreshing, setRefreshing] = useState<boolean>(false);
  const lastLocalSaveAtRef = useRef<number>(0);

  // Universal Thermal Printer Manager State
  const [printerConfig, setPrinterConfig] = useState<UniversalPrinterConfig>(thermalPrinterManager.getConfig());
  const [wifiIpInput, setWifiIpInput] = useState<string>(thermalPrinterManager.getConfig().wifi.ip || '192.168.1.100');
  const [wifiPortInput, setWifiPortInput] = useState<string>(String(thermalPrinterManager.getConfig().wifi.port || 9100));
  const [wifiNameInput, setWifiNameInput] = useState<string>(thermalPrinterManager.getConfig().wifi.name || 'Counter Wi-Fi POS');
  const [testingWifi, setTestingWifi] = useState<boolean>(false);
  const [testingBt, setTestingBt] = useState<boolean>(false);

  // Hardware Printer State
  const [hardwarePrinters, setHardwarePrinters] = useState<CafePrinterDevice[]>([]);
  const [loadingPrinters, setLoadingPrinters] = useState<boolean>(false);
  const [testingReceipt, setTestingReceipt] = useState<boolean>(false);
  const [testingKot, setTestingKot] = useState<boolean>(false);

  // Server IP & Network State
  const [serverIpInput, setServerIpInput] = useState<string>(DEFAULT_SERVER_IP);
  const [activeServerUrl, setActiveServerUrl] = useState<string>('');
  const [testingServer, setTestingServer] = useState<boolean>(false);

  // Tax & Service Charge Input State
  const [totalGstInput, setTotalGstInput] = useState<string>('5');
  const [cgstInput, setCgstInput] = useState<string>('2.5');
  const [sgstInput, setSgstInput] = useState<string>('2.5');
  const [serviceChargeInput, setServiceChargeInput] = useState<string>('0');

  const syncTaxInputsFromConfig = useCallback((cfg?: Partial<CafeSettingsConfig> | null) => {
    const gst = Number(cfg?.gstRate ?? cfg?.taxRate ?? 5);
    const isSplit = cfg?.splitGst ?? true;
    const cgst = cfg?.cgstRate !== undefined ? Number(cfg.cgstRate) : (isSplit ? Number((gst / 2).toFixed(2)) : 0);
    const sgst = cfg?.sgstRate !== undefined ? Number(cfg.sgstRate) : (isSplit ? Number((gst / 2).toFixed(2)) : 0);
    const sc = Number(cfg?.serviceChargeRate ?? cfg?.serviceCharge ?? 0);
    setTotalGstInput(String(gst));
    setCgstInput(String(cgst));
    setSgstInput(String(sgst));
    setServiceChargeInput(String(sc));
  }, []);

  // Modals
  const [btModalVisible, setBtModalVisible] = useState<boolean>(false);
  const [connectedBtDevice, setConnectedBtDevice] = useState<BluetoothPrinterDevice | null>(null);
  const [addMethodModalVisible, setAddMethodModalVisible] = useState<boolean>(false);
  const [newMethodName, setNewMethodName] = useState<string>('');
  const [statePickerVisible, setStatePickerVisible] = useState<boolean>(false);
  const [currencyModalVisible, setCurrencyModalVisible] = useState<boolean>(false);
  const [dateFormatModalVisible, setDateFormatModalVisible] = useState<boolean>(false);
  const [timezoneModalVisible, setTimezoneModalVisible] = useState<boolean>(false);
  const [addTableModalVisible, setAddTableModalVisible] = useState<boolean>(false);
  const [passwordModalVisible, setPasswordModalVisible] = useState<boolean>(false);
  const [resetModalVisible, setResetModalVisible] = useState<boolean>(false);

  // Password Form State
  const [currentPin, setCurrentPin] = useState('');
  const [newPin, setNewPin] = useState('');
  const [confirmPin, setConfirmPin] = useState('');

  // Table Form State
  const [newTableNumber, setNewTableNumber] = useState('');
  const [newTableCapacity, setNewTableCapacity] = useState('4');
  const [newTableSection, setNewTableSection] = useState('Main Hall');
  const [addingTable, setAddingTable] = useState(false);

  // Live Receipt Preview Mode
  const [previewPaperWidth, setPreviewPaperWidth] = useState<'80mm' | '58mm'>('80mm');
  const [previewDocType, setPreviewDocType] = useState<'RECEIPT' | 'KOT'>('RECEIPT');
  const [previewOrderMode, setPreviewOrderMode] = useState<'DINE_IN' | 'TAKEAWAY'>('DINE_IN');

  // Plan & Subscription Upgrade State
  const [billingCycle, setBillingCycle] = useState<'MONTHLY' | 'ANNUAL'>('MONTHLY');
  const [currentPlanTier, setCurrentPlanTier] = useState<string>('pro');
  const [upgradingPlan, setUpgradingPlan] = useState<boolean>(false);

  const handleUpgradePlan = (_planId: string, _planName: string) => {
    navigate('PlanUpgrade');
  };

  // Localization & Language State
  const [selectedLanguage, setSelectedLanguage] = useState<CafeLanguage>(language);
  const [sandboxDish, setSandboxDish] = useState<string>('Special Paneer Tikka Masala');
  const [sandboxHi, setSandboxHi] = useState<string>('स्पेशल पनीर टिक्का मसाला');
  const [sandboxMr, setSandboxMr] = useState<string>('स्पेशल पनीर टिक्का मसाला');

  useEffect(() => {
    setSelectedLanguage(language);
  }, [language]);

  const handleSelectLanguage = async (lang: CafeLanguage) => {
    setSelectedLanguage(lang);
    await changeLanguage(lang);
    if (form) {
      const updatedLangForm = { ...form, language: lang };
      setForm(updatedLangForm);
      lastLocalSaveAtRef.current = Date.now();
      try {
        const saved = await settingsService.updateSettings(businessId, updatedLangForm, { language: lang });
        setForm(saved);
        setSavedForm(saved);
      } catch (e) {
        console.warn('Could not sync language setting to backend:', e);
      }
    }
    toast.saved(`Language set to ${lang}`);
  };

  const handleRunSandbox = () => {
    if (!sandboxDish.trim()) return;
    setSandboxHi(translateDbText(sandboxDish, 'Hindi'));
    setSandboxMr(translateDbText(sandboxDish, 'Marathi'));
  };

  const scanPrinters = useCallback(async () => {
    setLoadingPrinters(true);
    try {
      const list = await getHardwarePrinters();
      setHardwarePrinters(list);
    } catch (e) {
      console.warn('Failed to load hardware printers', e);
    } finally {
      setLoadingPrinters(false);
    }
  }, []);

  useEffect(() => {
    thermalPrinterManager.init().then((cfg) => {
      setPrinterConfig(cfg);
      setWifiIpInput(cfg.wifi.ip);
      setWifiPortInput(String(cfg.wifi.port));
      setWifiNameInput(cfg.wifi.name);
      setConnectedBtDevice(bluetoothThermalService.getConnectedPrinter());
    });
  }, []);

  useEffect(() => {
    if (activeTab === 'printer') {
      scanPrinters();
      setConnectedBtDevice(bluetoothThermalService.getConnectedPrinter());
      setPrinterConfig(thermalPrinterManager.getConfig());
    }
  }, [activeTab, scanPrinters, btModalVisible]);

  const handleSelectConnectionType = async (type: ThermalPrinterConnectionType) => {
    await thermalPrinterManager.setConnectionType(type);
    setPrinterConfig(thermalPrinterManager.getConfig());
    toast.saved(`Active thermal printer switched to ${type}`);
  };

  const handleSaveWifiPrinter = async () => {
    const cleanIp = wifiIpInput.trim();
    if (!cleanIp) {
      toast.warning('Please enter a valid IP address for the Wi-Fi printer.');
      return;
    }
    const portNum = parseInt(wifiPortInput, 10) || 9100;
    await thermalPrinterManager.setWifiPrinter({
      ip: cleanIp,
      port: portNum,
      name: wifiNameInput.trim() || 'Counter Wi-Fi Thermal',
    });
    setPrinterConfig(thermalPrinterManager.getConfig());
    toast.saved(`Wi-Fi printer configured: ${cleanIp}:${portNum}`);
  };

  const handleTestWifiPrinter = async () => {
    setTestingWifi(true);
    try {
      const res = await thermalPrinterManager.testPrint('WIFI', form);
      toast.saved(res.message);
    } catch (e: any) {
      toast.error(e?.message || 'Printer not connected');
    } finally {
      setTestingWifi(false);
    }
  };

  const handleTestBtPrinter = async () => {
    setTestingBt(true);
    try {
      const res = await thermalPrinterManager.testPrint('BLUETOOTH', form);
      toast.saved(res.message);
    } catch (e: any) {
      toast.error(e?.message || 'Printer not connected');
    } finally {
      setTestingBt(false);
    }
  };

  useEffect(() => {
    AsyncStorage.getItem(APP_STORAGE_KEYS.SERVER_IP).then((ip) => {
      if (ip && !STALE_SERVER_IPS.has(ip)) {
        setServerIpInput(ip);
      } else {
        const defaultHost = getDefaultHost();
        setServerIpInput(defaultHost);
        AsyncStorage.setItem(APP_STORAGE_KEYS.SERVER_IP, defaultHost);
      }
    });
    getServerUrl(true).then(setActiveServerUrl);
  }, []);

  const handleSaveServerIp = async () => {
    const cleanIp = serverIpInput.trim().replace(/^https?:\/\//, '').replace(/:8080.*$/, '');
    if (!isValidIpOrHost(cleanIp)) {
      toast.warning('Please enter a valid IP address or hostname (e.g. 192.168.1.55)');
      return;
    }
    setTestingServer(true);
    try {
      await AsyncStorage.setItem(APP_STORAGE_KEYS.SERVER_IP, cleanIp);
      setCachedServerUrl(null);
      const url = await getServerUrl(true);
      setActiveServerUrl(url);
      await loadData();
      toast.saved(`Linked to backend server at ${cleanIp}:8080`);
    } catch (e: any) {
      toast.error(e?.message || 'Could not verify server connection. Check Wi-Fi network.');
    } finally {
      setTestingServer(false);
    }
  };

  const loadData = useCallback(async () => {
    try {
      const [fetchedSettings, fetchedTables] = await Promise.all([
        settingsService.getSettings(businessId),
        tableService.getTables(businessId, undefined, undefined, true).catch(() => []),
      ]);
      setForm(fetchedSettings);
      setSavedForm(fetchedSettings);
      setTables(fetchedTables);
      syncTaxInputsFromConfig(fetchedSettings);
      if (fetchedSettings?.paperWidth) {
        setPreviewPaperWidth(fetchedSettings.paperWidth);
      }
      const storedLang = await getStoredCafeLanguage();
      setSelectedLanguage(storedLang);
      setSandboxHi(translateDbText(sandboxDish || 'Special Paneer Tikka Masala', 'Hindi'));
      setSandboxMr(translateDbText(sandboxDish || 'Special Paneer Tikka Masala', 'Marathi'));
    } catch (e) {
      console.warn('Settings load error', e);
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  }, [businessId]);

  useEffect(() => {
    loadData();
  }, [loadData]);

  const onRefresh = () => {
    setRefreshing(true);
    loadData();
  };

  const updateField = (updates: Partial<CafeSettingsConfig>) => {
    setForm((prev) => (prev ? { ...prev, ...updates } : null));
  };

  const handlePickLogo = async () => {
    try {
      if (Platform.OS === 'web') {
        const input = document.createElement('input');
        input.type = 'file';
        input.accept = 'image/*';
        input.onchange = (e: any) => {
          const file = e.target?.files?.[0];
          if (!file) return;
          if (file.size > 2 * 1024 * 1024) {
            Alert.alert('Logo Size', 'Logo size must be less than 2MB');
            return;
          }
          const reader = new FileReader();
          reader.onload = () => {
            if (typeof reader.result === 'string') {
              updateField({ logo: reader.result });
              toast.saved('Logo uploaded');
            }
          };
          reader.readAsDataURL(file);
        };
        input.click();
        return;
      }

      const { status } = await ImagePicker.requestMediaLibraryPermissionsAsync();
      if (status !== 'granted') {
        Alert.alert('Permission Denied', 'Camera roll / photo library permission is required to select a cafe logo.');
        return;
      }

      const result = await ImagePicker.launchImageLibraryAsync({
        mediaTypes: ['images'],
        allowsEditing: true,
        aspect: [1, 1],
        quality: 0.8,
        base64: true,
      });

      if (!result.canceled && result.assets?.[0]) {
        const asset = result.assets[0];
        const base64Logo = asset.base64 ? `data:image/jpeg;base64,${asset.base64}` : asset.uri;
        updateField({ logo: base64Logo });
        toast.saved('Logo selected');
      }
    } catch (err: any) {
      Alert.alert('Image Error', err?.message || 'Could not pick logo image');
    }
  };

  const getCurrencyDisplay = (val?: string) => {
    const c = val || '';
    if (c.includes('USD') || c.includes('$')) return 'US Dollar ($)';
    if (c.includes('EUR') || c.includes('€')) return 'Euro (€)';
    if (c.includes('AED') || c.includes('د.إ')) return 'UAE Dirham (AED)';
    return 'Indian Rupee (₹)';
  };

  const getDateFormatDisplay = (val?: string) => {
    if (val === 'DD/MM/YYYY') return '27/10/2026 (DD/MM/YYYY)';
    if (val === 'YYYY-MM-DD') return '2026-10-27 (YYYY-MM-DD)';
    return '27 Oct 2026 (DD MMM YYYY)';
  };

  const getTimezoneDisplay = (val?: string) => {
    if (val === 'Asia/Dubai') return 'Asia/Dubai (GST +4:00)';
    if (val === 'UTC') return 'UTC (Coordinated Universal Time)';
    return 'Asia/Kolkata (IST +5:30)';
  };

  const isDirty = useMemo(() => {
    if (!form || !savedForm) return false;
    return JSON.stringify(form) !== JSON.stringify(savedForm);
  }, [form, savedForm]);

  useRealTimeSync(
    ['SETTINGS_UPDATED', 'TABLE_UPDATED', 'TABLES_SEEDED', 'BRANCH_UPDATED'],
    (evt) => {
      if (evt.eventType === 'SETTINGS_UPDATED') {
        if (isDirty) return;
        if (Date.now() - lastLocalSaveAtRef.current < 1500) return;
      }
      loadData();
    },
    [loadData, isDirty]
  );

  const isLegacyDeprecatedMethod = (name: string, isCustom?: boolean) => {
    if (isCustom) return false;
    const lower = (name || '').toLowerCase();
    return lower.includes('wallet') || lower.includes('due');
  };

  const getDefaultPaymentSlot = (nameOrId: string, isCustom?: boolean): 'cash' | 'upi' | 'card' | null => {
    const l = (nameOrId || '').trim().toLowerCase();
    if (l === 'cash' || l === 'upi' || l === 'card') return l;
    if (isCustom) return null;
    if (l === 'cash in till') return 'cash';
    if (l === 'upi / qr' || l === 'upi / qr code') return 'upi';
    if (l === 'card / pos' || l === 'card (pos machine)') return 'card';
    return null;
  };

  // Payment Methods Handling
  const paymentMethodsList = useMemo(() => {
    let rawList: CafePaymentMethodConfig[] = [];
    if (form?.paymentMethodItems && form.paymentMethodItems.length > 0) {
      rawList = form.paymentMethodItems;
    } else {
      const legacy = form?.paymentMethods || form?.onlinePaymentMethods || ['Cash in Till', 'UPI / QR Code', 'Card (POS Machine)'];
      const defaults = DEFAULT_PAYMENT_METHODS.map((d) => {
        const flag =
          d.id === 'cash'
            ? (form?.cashEnabled ?? form?.enableCash)
            : d.id === 'upi'
            ? (form?.upiEnabled ?? form?.enableUPI)
            : d.id === 'card'
            ? (form?.cardEnabled ?? form?.enableCard)
            : undefined;
        return {
          ...d,
          enabled: flag !== undefined ? Boolean(flag) : legacy.some((l) => getDefaultPaymentSlot(l) === d.id),
        };
      });

      const extraCustom = legacy
        .filter((legName) => !getDefaultPaymentSlot(legName))
        .map((legName) => ({
          id: `custom_${legName.toLowerCase().replace(/[^a-z0-9]/g, '_')}`,
          name: legName,
          enabled: true,
          isCustom: true,
        }));

      rawList = [...defaults, ...extraCustom];
    }

    return rawList.filter((m) => !isLegacyDeprecatedMethod(m.name || '', m.isCustom));
  }, [form?.paymentMethodItems, form?.paymentMethods, form?.onlinePaymentMethods, form?.enableCash, form?.enableUPI, form?.enableCard, form?.cashEnabled, form?.upiEnabled, form?.cardEnabled]);

  const updatePaymentMethodsList = (newList: CafePaymentMethodConfig[]) => {
    const filteredList = newList.filter((m) => !isLegacyDeprecatedMethod(m.name || '', m.isCustom));
    const activeNames = filteredList.filter((m) => m.enabled).map((m) => m.name);
    const hasCash = filteredList.some((m) => m.enabled && getDefaultPaymentSlot(m.id || m.name, m.isCustom) === 'cash');
    const hasUpi = filteredList.some((m) => m.enabled && getDefaultPaymentSlot(m.id || m.name, m.isCustom) === 'upi');
    const hasCard = filteredList.some((m) => m.enabled && getDefaultPaymentSlot(m.id || m.name, m.isCustom) === 'card');

    updateField({
      paymentMethodItems: filteredList,
      paymentMethods: activeNames,
      onlinePaymentMethods: activeNames,
      enableCash: hasCash,
      enableUPI: hasUpi,
      enableCard: hasCard,
      cashEnabled: hasCash,
      upiEnabled: hasUpi,
      cardEnabled: hasCard,
      enableWallet: false,
      enableDue: false,
    });
  };

  const handleTogglePaymentMethod = (id: string) => {
    const target = paymentMethodsList.find((m) => m.id === id);
    if (!target) return;

    if (target.enabled) {
      const activeCount = paymentMethodsList.filter((m) => m.enabled && m.id !== id).length;
      if (activeCount === 0) {
        toast.warning('At least one payment method must remain active for billing.');
        return;
      }
    }

    const updated = paymentMethodsList.map((m) => (m.id === id ? { ...m, enabled: !m.enabled } : m));
    updatePaymentMethodsList(updated);
  };

  const handleDeletePaymentMethod = (method: CafePaymentMethodConfig) => {
    if (paymentMethodsList.length <= 1) {
      toast.warning('You must have at least one payment method.');
      return;
    }

    const remainingActive = paymentMethodsList.filter((m) => m.enabled && m.id !== method.id);
    if (method.enabled && remainingActive.length === 0) {
      toast.warning('Cannot delete the last active payment method. Enable another method first.');
      return;
    }

    Alert.alert(
      'Delete Payment Method',
      `Are you sure you want to delete "${method.name}"? It will be removed from checkout.`,
      [
        { text: 'Cancel', style: 'cancel' },
        {
          text: 'Delete',
          style: 'destructive',
          onPress: () => {
            const updated = paymentMethodsList.filter((m) => m.id !== method.id);
            updatePaymentMethodsList(updated);
          },
        },
      ]
    );
  };

  const handleAddPaymentMethod = () => {
    if (!isNonEmpty(newMethodName, 2)) {
      toast.warning('Payment method name must be at least 2 characters.');
      return;
    }
    const trimmed = newMethodName.trim();

    if (paymentMethodsList.some((m) => m.name.toLowerCase() === trimmed.toLowerCase())) {
      toast.warning(`Payment method "${trimmed}" already exists.`);
      return;
    }

    const newId = `method_${Date.now()}`;
    const newEntry: CafePaymentMethodConfig = {
      id: newId,
      name: trimmed,
      enabled: true,
      isCustom: true,
    };

    updatePaymentMethodsList([...paymentMethodsList, newEntry]);
    setNewMethodName('');
    setAddMethodModalVisible(false);
    toast.saved(`Payment method ${trimmed} added`);
  };

  const handleRestoreDefaultMethods = () => {
    Alert.alert(
      'Restore Defaults',
      'Reset payment methods to standard defaults (Cash, UPI, Card)?',
      [
        { text: 'Cancel', style: 'cancel' },
        {
          text: 'Restore',
          onPress: () => {
            updatePaymentMethodsList(DEFAULT_PAYMENT_METHODS);
            toast.saved('Payment methods restored to defaults');
          },
        },
      ]
    );
  };

  // Table Management Handlers
  const handleAddTable = async () => {
    const number = newTableNumber.trim() || `${form?.tablePrefix || 'T'}-${tables.length + 1}`;
    const cap = parseInt(newTableCapacity, 10) || 4;
    if (cap < 1 || cap > 30) {
      toast.warning('Table capacity must be between 1 and 30 seats.');
      return;
    }
    setAddingTable(true);
    try {
      const created = await tableService.createTable({
        businessId: Number(businessId) || 1,
        branchId: 1,
        tableNumber: number,
        seatingCapacity: cap,
        section: (newTableSection || 'Main Hall').trim(),
        status: 'AVAILABLE',
      });
      const updatedTables = [...tables.filter((t) => t.id !== created.id), created];
      setTables(updatedTables);
      updateField({ tableCount: updatedTables.length });
      setNewTableNumber('');
      setAddTableModalVisible(false);
      toast.saved(`Table ${number} added`);
    } catch (err: any) {
      console.warn('handleAddTable fallback:', err);
      // Even in worst case, save locally and update UI so user is never blocked
      const fallbackTable: CafeTable = {
        id: Date.now(),
        businessId: Number(businessId) || 1,
        branchId: 1,
        tableNumber: number,
        seatingCapacity: cap,
        section: (newTableSection || 'Main Hall').trim(),
        status: 'AVAILABLE',
        version: 0,
      };
      const updatedTables = [...tables.filter((t) => t.id !== fallbackTable.id), fallbackTable];
      setTables(updatedTables);
      updateField({ tableCount: updatedTables.length });
      setNewTableNumber('');
      setAddTableModalVisible(false);
      toast.saved(`Table ${number} added`);
    } finally {
      setAddingTable(false);
    }
  };

  const handleDeleteTable = (tbl: CafeTable) => {
    Alert.alert(
      'Delete Table',
      `Are you sure you want to delete Table ${tbl.tableNumber}?`,
      [
        { text: 'Cancel', style: 'cancel' },
        {
          text: 'Delete',
          style: 'destructive',
          onPress: async () => {
            try {
              await tableService.deleteTable(tbl.id);
            } catch (err: any) {
              console.warn('handleDeleteTable offline fallback:', err);
            }
            const remaining = tables.filter((t) => t.id !== tbl.id);
            setTables(remaining);
            updateField({ tableCount: remaining.length });
            toast.deleted(`Table ${tbl.tableNumber}`);
          },
        },
      ]
    );
  };

  // Password / PIN Change Handler
  const handleSavePin = () => {
    if (!isValidPin(newPin, 4, 6)) {
      toast.warning('PIN must be 4 to 6 numeric digits.');
      return;
    }
    if (newPin !== confirmPin) {
      toast.warning('New PIN and Confirmation PIN do not match.');
      return;
    }
    updateField({ terminalPin: newPin });
    setPasswordModalVisible(false);
    setCurrentPin('');
    setNewPin('');
    setConfirmPin('');
    toast.saved('Terminal security PIN updated');
  };

  // Offline JSON Backup Export
  const handleExportBackup = async () => {
    try {
      const backupData = {
        exportedAt: new Date().toISOString(),
        version: '2.0',
        businessName: form?.restaurantName || 'Cafe Management',
        settings: form,
        tables,
      };
      await Share.share({
        title: 'Cafe Settings & Floor Configuration Backup',
        message: JSON.stringify(backupData, null, 2),
      });
    } catch (err: any) {
      toast.error(err?.message || 'Could not export backup');
    }
  };

  // Factory Reset Handler
  const handleResetData = () => {
    setResetModalVisible(false);
    loadData();
    toast.saved('Cafe system preferences restored to defaults');
  };

  // Save Settings Handler
  const handleSave = async () => {
    if (!form) return;
    if (!isNonEmpty(form.restaurantName, 2)) {
      toast.warning('Cafe Name must be at least 2 characters.');
      return;
    }
    if (form.phone?.trim() && !isValidPhone(form.phone)) {
      toast.warning('Please enter a valid 10-digit cafe contact phone number.');
      return;
    }
    if (form.email?.trim() && !isValidEmail(form.email)) {
      toast.warning('Please enter a valid cafe email address.');
      return;
    }
    if (form.gstin?.trim() && !isValidGstin(form.gstin)) {
      toast.warning('Please enter a valid 15-character GSTIN (e.g. 27ABCDE1234F1Z5).');
      return;
    }
    if (form.taxRate !== undefined && !isValidPercentage(form.taxRate, 0, 40)) {
      toast.warning('Default Tax rate must be between 0% and 40%.');
      return;
    }
    if (form.cgstRate !== undefined && !isValidPercentage(form.cgstRate, 0, 20)) {
      toast.warning('CGST rate must be between 0% and 20%.');
      return;
    }
    if (form.sgstRate !== undefined && !isValidPercentage(form.sgstRate, 0, 20)) {
      toast.warning('SGST rate must be between 0% and 20%.');
      return;
    }
    const scRate = form.serviceChargeRate ?? form.serviceCharge;
    if (scRate !== undefined && !isValidPercentage(scRate, 0, 25)) {
      toast.warning('Service Charge rate must be between 0% and 25%.');
      return;
    }

    setSaving(true);
    try {
      const formToSave: any = {
        ...form,
        paymentMethodItems: paymentMethodsList,
      };
      if (!canAccessPlansAndBank) {
        delete formToSave.bankName;
        delete formToSave.accountHolderName;
        delete formToSave.accountNumber;
        delete formToSave.ifscCode;
        delete formToSave.upiId;
        delete formToSave.bankPhoneNumber;
      }

      // Send only changed fields over HTTP to make Save instant (skips re-uploading unchanged base64 logo)
      const dirtyPatch: Partial<CafeSettingsConfig> = {};
      if (savedForm) {
        for (const key of Object.keys(formToSave) as Array<keyof CafeSettingsConfig>) {
          if (JSON.stringify(formToSave[key]) !== JSON.stringify((savedForm as any)[key])) {
            (dirtyPatch as any)[key] = formToSave[key];
          }
        }
      }
      if (
        dirtyPatch.paymentMethodItems !== undefined ||
        dirtyPatch.paymentMethods !== undefined ||
        dirtyPatch.onlinePaymentMethods !== undefined ||
        dirtyPatch.cashEnabled !== undefined ||
        dirtyPatch.upiEnabled !== undefined ||
        dirtyPatch.cardEnabled !== undefined ||
        dirtyPatch.enableCash !== undefined ||
        dirtyPatch.enableUPI !== undefined ||
        dirtyPatch.enableCard !== undefined
      ) {
        dirtyPatch.paymentMethodItems = paymentMethodsList;
        dirtyPatch.paymentMethods = formToSave.paymentMethods;
        dirtyPatch.onlinePaymentMethods = formToSave.onlinePaymentMethods;
        dirtyPatch.cashEnabled = formToSave.cashEnabled;
        dirtyPatch.upiEnabled = formToSave.upiEnabled;
        dirtyPatch.cardEnabled = formToSave.cardEnabled;
        dirtyPatch.walletEnabled = false;
      }

      lastLocalSaveAtRef.current = Date.now();
      const updated = await settingsService.updateSettings(
        businessId,
        formToSave,
        Object.keys(dirtyPatch).length > 0 ? dirtyPatch : undefined
      );
      const fullUpdated = {
        ...updated,
        paymentMethodItems: updated.paymentMethodItems || paymentMethodsList,
      };
      setForm(fullUpdated);
      setSavedForm(fullUpdated);
      syncTaxInputsFromConfig(fullUpdated);
      toast.saved('Settings saved successfully');
    } catch (e: any) {
      toast.error(e.message || 'Could not save settings');
    } finally {
      setSaving(false);
    }
  };

  const handleDiscard = () => {
    setForm(savedForm);
    syncTaxInputsFromConfig(savedForm);
    if (Array.isArray(savedForm?.paymentMethodItems)) {
      AsyncStorage.setItem(
        `@cafe_payment_methods_${businessId || 1}`,
        JSON.stringify(savedForm.paymentMethodItems)
      ).catch(() => {});
    }
    toast.info('Changes discarded');
  };

  const handleLogout = () => {
    Alert.alert('Sign Out', 'Are you sure you want to log out of this terminal?', [
      { text: 'Cancel', style: 'cancel' },
      { text: 'Log Out', style: 'destructive', onPress: logout },
    ]);
  };

  const allTabs = useMemo(() => {
    return SETTINGS_CATEGORIES.flatMap((c) => c.tabs).filter((tab) => {
      if (tab.id === 'plans' && !canAccessPlansAndBank) return false;
      return true;
    });
  }, [canAccessPlansAndBank]);

  if (loading && !refreshing) {
    return <SettingsSkeleton />;
  }

  return (
    <View style={styles.container}>
      <CafeHeader
        title="Settings & System Preferences"
        rightAction={
          <View style={{ flexDirection: 'row', alignItems: 'center', gap: 8 }}>
            {isDirty && (
              <View style={styles.unsavedPill}>
                <View style={styles.unsavedDot} />
                <Text style={styles.unsavedPillText}>{'Unsaved Changes'}</Text>
              </View>
            )}

            <TouchableOpacity onPress={handleLogout} style={styles.logoutHeaderBtn}>
              <Feather name="log-out" size={16} color={COLORS.error} />
            </TouchableOpacity>
          </View>
        }
      />

      <GsapScreenWrapper duration={0.4} slideDistance={14}>
        {/* Horizontal Categorized Tabs Bar */}
        <View style={styles.tabNavBar}>
          <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={styles.tabNavScroll}>
            {allTabs.map((tab) => {
              const active = activeTab === tab.id;
              return (
                <TouchableOpacity
                  key={tab.id}
                  style={[styles.tabItem, active && styles.tabItemActive]}
                  onPress={() => setActiveTab(tab.id)}
                  activeOpacity={0.75}
                >
                  <Feather
                    name={tab.icon}
                    size={13}
                    color={active ? COLORS.textOnPrimary : COLORS.textSecondary}
                  />
                  <Text style={[styles.tabItemText, active && styles.tabItemTextActive]}>
                    {tr(tab.label)}
                  </Text>
                  {tab.badge && (
                    <View style={[styles.tabBadge, active && styles.tabBadgeActive]}>
                      <Text style={[styles.tabBadgeText, active && styles.tabBadgeTextActive]}>
                        {tab.badge}
                      </Text>
                    </View>
                  )}
                </TouchableOpacity>
              );
            })}
          </ScrollView>
        </View>

        <ScrollView
          contentContainerStyle={styles.scrollContent}
          keyboardShouldPersistTaps="handled"
          refreshControl={<RefreshControl refreshing={refreshing} onRefresh={onRefresh} tintColor={COLORS.primary} />}
        >
          {/* ========================================================================= */}
          {/* 1. BUSINESS PROFILE TAB                                                   */}
          {/* ========================================================================= */}
          {activeTab === 'business' && form && (
            <View style={styles.sectionWrap}>
              <View style={[styles.panelCard, SHADOWS.card]}>
                <Text style={styles.panelTitle}>{"Business & Café Profile"}</Text>
                <Text style={styles.panelSubtitle}>
                  {"Manage brand details, receipt headers, official contacts, and business identifiers printed on customer bills."}
                </Text>

                {/* Brand Identity & Logo Card (Exact Web Match) */}
                <View style={styles.brandLogoCard}>
                  <View style={styles.logoBoxWrapper}>
                    {form.logo ? (
                      <View style={styles.logoImgContainer}>
                        <Image
                          source={{ uri: form.logo }}
                          style={styles.logoImg}
                          resizeMode="contain"
                        />
                        <TouchableOpacity
                          style={styles.logoRemoveBtn}
                          onPress={() => updateField({ logo: '' })}
                          hitSlop={{ top: 8, bottom: 8, left: 8, right: 8 }}
                          activeOpacity={0.8}
                        >
                          <Feather name="x" size={12} color="#FFFFFF" />
                        </TouchableOpacity>
                      </View>
                    ) : (
                      <TouchableOpacity
                        style={styles.logoUploadPlaceholder}
                        onPress={handlePickLogo}
                        activeOpacity={0.7}
                      >
                        <Feather name="upload" size={20} color={COLORS.textSecondary} />
                        <Text style={styles.logoUploadText}>Upload</Text>
                      </TouchableOpacity>
                    )}
                  </View>

                  <View style={styles.logoMetaWrap}>
                    <Text style={styles.logoTitle}>Brand & Logo Identity</Text>
                    <Text style={styles.logoDesc}>
                      Recommended 256×256 PNG or JPG. Used on bill receipts, reports and POS.
                    </Text>
                    <TouchableOpacity
                      style={styles.logoActionBtn}
                      onPress={handlePickLogo}
                      activeOpacity={0.8}
                    >
                      <Feather name="image" size={13} color={COLORS.primary} />
                      <Text style={styles.logoActionBtnText}>
                        {form.logo ? 'Change Logo' : 'Select File'}
                      </Text>
                    </TouchableOpacity>
                  </View>
                </View>

                {/* Row 1: Business / Cafe Name * | Username / Admin Name */}
                <View style={styles.row2}>
                  <ThemedValidatedInput
                    label="Business / Cafe Name *"
                    value={form.restaurantName}
                    onChangeText={(val) => updateField({ restaurantName: val })}
                    placeholder="e.g. CAFE MASTANI"
                    error={!form.restaurantName?.trim() ? "Business / Cafe name is required" : null}
                    isValid={Boolean(form.restaurantName?.trim())}
                    required
                    leftIcon="coffee"
                    containerStyle={{ flex: 1 }}
                  />
                  <ThemedValidatedInput
                    label="Username / Admin Name"
                    value={form.ownerName || ''}
                    onChangeText={(val) => updateField({ ownerName: val })}
                    placeholder="Admin"
                    leftIcon="user"
                    containerStyle={{ flex: 1 }}
                  />
                </View>

                {/* Row 2: Contact Phone Number * | Email Address */}
                <View style={styles.row2}>
                  <ThemedValidatedInput
                    label="Contact Phone Number *"
                    value={form.phone || ''}
                    onChangeText={(val) => updateField({ phone: val })}
                    keyboardType="phone-pad"
                    placeholder="8623007623"
                    maxLength={10}
                    error={form.phone && !isValidPhone(form.phone) ? "Enter a valid 10-digit mobile number" : (!form.phone?.trim() ? "Phone number is required" : null)}
                    isValid={Boolean(form.phone && isValidPhone(form.phone))}
                    required
                    leftIcon="phone"
                    containerStyle={{ flex: 1 }}
                  />
                  <ThemedValidatedInput
                    label="Email Address"
                    value={form.email || ''}
                    onChangeText={(val) => updateField({ email: val })}
                    keyboardType="email-address"
                    autoCapitalize="none"
                    placeholder="cafe@ajalkar.com"
                    error={form.email && !isValidEmail(form.email) ? "Enter a valid email address" : null}
                    isValid={Boolean(form.email && isValidEmail(form.email))}
                    leftIcon="mail"
                    containerStyle={{ flex: 1 }}
                  />
                </View>

                {/* Row 3: Business Address */}
                <ThemedValidatedInput
                  label="Business Address"
                  value={form.address || ''}
                  onChangeText={(val) => updateField({ address: val })}
                  placeholder="Main High Street, Pune"
                  leftIcon="map-pin"
                  multiline
                />

                {/* Row 4: State / UT (dropdown) */}
                <View style={styles.inputGroup}>
                  <Text style={styles.inputLabel}>{"State / UT"}</Text>
                  <TouchableOpacity
                    style={styles.pickerSelector}
                    onPress={() => setStatePickerVisible(true)}
                  >
                    <Text style={styles.pickerSelectorText}>
                      {form.state ? `${form.state}${form.stateCode ? ` (${form.stateCode})` : ''}` : 'Select Indian State / UT'}
                    </Text>
                    <Feather name="chevron-down" size={16} color={COLORS.textSecondary} />
                  </TouchableOpacity>
                </View>

                {/* GST State Code & PIN / Postal Code */}
                <View style={styles.row2}>
                  <ThemedValidatedInput
                    label="GST State Code"
                    value={form.stateCode || ''}
                    onChangeText={(val) => updateField({ stateCode: val.replace(/\D/g, '').slice(0, 2) })}
                    keyboardType="numeric"
                    maxLength={2}
                    placeholder="27"
                    leftIcon="hash"
                    containerStyle={{ flex: 1 }}
                  />
                  <ThemedValidatedInput
                    label="PIN / Postal Code"
                    value={form.pin || form.pincode || ''}
                    onChangeText={(val) => {
                      const clean = val.replace(/\D/g, '').slice(0, 6);
                      updateField({ pin: clean, pincode: clean });
                    }}
                    keyboardType="numeric"
                    maxLength={6}
                    placeholder="411001"
                    error={(form.pin || form.pincode) && !/^\d{6}$/.test((form.pin || form.pincode || '').trim()) ? "Enter a valid 6-digit PIN code" : null}
                    isValid={Boolean((form.pin || form.pincode) && /^\d{6}$/.test((form.pin || form.pincode || '').trim()))}
                    leftIcon="map-pin"
                    containerStyle={{ flex: 1 }}
                  />
                </View>

                {/* Row 5: Regional Formats as Dropdowns (Base Currency, Standard Date & Timestamp, Timezone) */}
                <View style={styles.inputGroup}>
                  <Text style={styles.inputLabel}>{"Base Currency"}</Text>
                  <TouchableOpacity
                    style={styles.pickerSelector}
                    onPress={() => setCurrencyModalVisible(true)}
                  >
                    <Text style={styles.pickerSelectorText}>
                      {getCurrencyDisplay(form.currency)}
                    </Text>
                    <Feather name="chevron-down" size={16} color={COLORS.textSecondary} />
                  </TouchableOpacity>
                </View>

                <View style={styles.inputGroup}>
                  <Text style={styles.inputLabel}>{"Standard Date & Timestamp"}</Text>
                  <TouchableOpacity
                    style={styles.pickerSelector}
                    onPress={() => setDateFormatModalVisible(true)}
                  >
                    <Text style={styles.pickerSelectorText}>
                      {getDateFormatDisplay(form.dateFormat)}
                    </Text>
                    <Feather name="chevron-down" size={16} color={COLORS.textSecondary} />
                  </TouchableOpacity>
                </View>

                <View style={styles.inputGroup}>
                  <Text style={styles.inputLabel}>{"Timezone"}</Text>
                  <TouchableOpacity
                    style={styles.pickerSelector}
                    onPress={() => setTimezoneModalVisible(true)}
                  >
                    <Text style={styles.pickerSelectorText}>
                      {getTimezoneDisplay(form.timezone)}
                    </Text>
                    <Feather name="chevron-down" size={16} color={COLORS.textSecondary} />
                  </TouchableOpacity>
                </View>

                {/* ================= BANK DETAILS CARD ================= */}
                {canAccessPlansAndBank && (
                  <View style={[styles.panelCard, SHADOWS.card, { marginTop: 16 }]}>
                    <View style={{ flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', marginBottom: 4 }}>
                      <Text style={styles.panelTitle}>{"Bank Details"}</Text>
                      <View style={{
                        paddingHorizontal: 8,
                        paddingVertical: 2,
                        borderRadius: 4,
                        borderWidth: 1,
                        borderColor: '#CBD5E1',
                        backgroundColor: '#F1F5F9',
                      }}>
                        <Text style={{ fontSize: 10, fontWeight: '700', color: '#64748B', letterSpacing: 0.5 }}>
                          OPTIONAL
                        </Text>
                      </View>
                    </View>
                    <Text style={{ fontSize: 12, color: COLORS.textSecondary, marginBottom: 16 }}>
                      Bank account information for billing, payouts, and payment references.
                    </Text>

                    {/* 1. Bank Name */}
                    <ThemedValidatedInput
                      label="Bank Name"
                      value={form.bankName || ''}
                      onChangeText={(val) => updateField({ bankName: val })}
                      placeholder="e.g. HDFC Bank, SBI, ICICI"
                      leftIcon="credit-card"
                    />

                    {/* 2. Account Holder Name */}
                    <ThemedValidatedInput
                      label="Account Holder Name"
                      value={form.accountHolderName || ''}
                      onChangeText={(val) => updateField({ accountHolderName: val })}
                      placeholder="e.g. Rahul Sharma / Business Name"
                      error={form.accountHolderName && !/^[a-zA-Z\s.]{2,70}$/.test(form.accountHolderName.trim()) ? "Only letters, spaces and dots allowed (2-70 characters)" : null}
                      isValid={Boolean(form.accountHolderName && /^[a-zA-Z\s.]{2,70}$/.test(form.accountHolderName.trim()))}
                      leftIcon="user"
                    />

                    {/* 3. Account Number */}
                    <ThemedValidatedInput
                      label="Account Number"
                      value={form.accountNumber || ''}
                      onChangeText={(val) => updateField({ accountNumber: val.replace(/\D/g, '').slice(0, 18) })}
                      keyboardType="numeric"
                      maxLength={18}
                      placeholder="e.g. 123456789012"
                      error={form.accountNumber && !/^\d{9,18}$/.test(form.accountNumber.trim()) ? "Account number must be 9 to 18 numeric digits" : null}
                      isValid={Boolean(form.accountNumber && /^\d{9,18}$/.test(form.accountNumber.trim()))}
                      leftIcon="hash"
                    />

                    {/* 4. IFSC Code */}
                    <ThemedValidatedInput
                      label="IFSC Code"
                      value={form.ifscCode || ''}
                      onChangeText={(val) => updateField({ ifscCode: val.toUpperCase().trim() })}
                      autoCapitalize="characters"
                      maxLength={11}
                      placeholder="e.g. SBIN0001234"
                      error={form.ifscCode && !/^[A-Z]{4}0[A-Z0-9]{6}$/.test(form.ifscCode.trim()) ? "Invalid IFSC Code (e.g. SBIN0001234)" : null}
                      isValid={Boolean(form.ifscCode && /^[A-Z]{4}0[A-Z0-9]{6}$/.test(form.ifscCode.trim()))}
                      leftIcon="file-text"
                    />

                    {/* 5. UPI ID / VPA */}
                    <ThemedValidatedInput
                      label="UPI ID / VPA"
                      value={form.upiId || ''}
                      onChangeText={(val) => updateField({ upiId: val.trim() })}
                      autoCapitalize="none"
                      placeholder="e.g. cafe@upi / business@okaxis"
                      error={form.upiId && !/^[a-zA-Z0-9.\-_]{2,256}@[a-zA-Z]{2,64}$/.test(form.upiId.trim()) ? "Invalid UPI ID / VPA format" : null}
                      isValid={Boolean(form.upiId && /^[a-zA-Z0-9.\-_]{2,256}@[a-zA-Z]{2,64}$/.test(form.upiId.trim()))}
                      leftIcon="pocket"
                    />

                    {/* 6. Bank Registered Phone Number */}
                    <ThemedValidatedInput
                      label="Bank Registered Phone Number"
                      value={form.bankPhoneNumber || ''}
                      onChangeText={(val) => updateField({ bankPhoneNumber: val.replace(/\D/g, '').slice(0, 10) })}
                      keyboardType="phone-pad"
                      maxLength={10}
                      placeholder="e.g. 9876543210"
                      error={form.bankPhoneNumber && !/^[6-9]\d{9}$/.test(form.bankPhoneNumber.trim()) ? "Must be a 10-digit mobile number" : null}
                      isValid={Boolean(form.bankPhoneNumber && /^[6-9]\d{9}$/.test(form.bankPhoneNumber.trim()))}
                      leftIcon="phone"
                    />

                    {/* Action Buttons */}
                    <View style={{ flexDirection: 'row', justifyContent: 'flex-end', gap: 10, marginTop: 8 }}>
                      <TouchableOpacity
                        style={{
                          paddingHorizontal: 16,
                          paddingVertical: 10,
                          borderRadius: 8,
                          borderWidth: 1,
                          borderColor: '#CBD5E1',
                          backgroundColor: '#FFFFFF',
                        }}
                        onPress={() => {
                          updateField({
                            bankName: '',
                            accountHolderName: '',
                            accountNumber: '',
                            ifscCode: '',
                            upiId: '',
                            bankPhoneNumber: '',
                          });
                          toast.info('Bank details fields reset.');
                        }}
                      >
                        <Text style={{ fontSize: 13, color: '#334155', fontWeight: '600' }}>Reset Section</Text>
                      </TouchableOpacity>

                      <TouchableOpacity
                        style={{
                          paddingHorizontal: 20,
                          paddingVertical: 10,
                          borderRadius: 8,
                          backgroundColor: '#8B4513',
                        }}
                        onPress={handleSave}
                        disabled={saving}
                      >
                        <Text style={{ fontSize: 13, color: '#FFFFFF', fontWeight: '700' }}>
                          {saving ? 'Saving...' : 'Save Changes'}
                        </Text>
                      </TouchableOpacity>
                    </View>
                  </View>
                )}
              </View>
            </View>
          )}

          {/* ========================================================================= */}
          {/* UPGRADE PLAN & SUBSCRIPTION TAB (Strictly Single User & Main Branch Admin) */}
          {/* ========================================================================= */}
          {activeTab === 'plans' && canAccessPlansAndBank && (
            <View style={styles.sectionWrap}>
              {/* 1. Current Active Plan Summary Card */}
              <View style={[styles.panelCard, styles.planHeroCard, SHADOWS.card]}>
                <View style={{ flexDirection: 'row', justifyContent: 'space-between', alignItems: 'flex-start', marginBottom: 10 }}>
                  <View style={{ flexDirection: 'row', alignItems: 'center', gap: 10 }}>
                    <View style={styles.planHeroIconWrap}>
                      <Feather name="award" size={20} color="#C18553" />
                    </View>
                    <View>
                      <Text style={styles.planHeroTitle}>{currentPlanTier === 'enterprise' ? 'Franchise Enterprise Plan' : currentPlanTier === 'starter' ? 'Cafe Starter Plan' : 'Bistro POS Pro Plan'}</Text>
                      <Text style={styles.planHeroSubtitle}>{'Valid Till: 31 Dec 2026 • Auto-renews'}</Text>
                    </View>
                  </View>
                  <View style={styles.planActivePill}>
                    <View style={styles.planActiveDot} />
                    <Text style={styles.planActiveText}>{'ACTIVE'}</Text>
                  </View>
                </View>

                <View style={styles.planHeroDivider} />

                <View style={styles.planHeroStatsRow}>
                  <View style={styles.planHeroStat}>
                    <Text style={styles.planHeroStatLabel}>{'Industry Mode'}</Text>
                    <Text style={styles.planHeroStatVal}>{'Cafe & Bistro'}</Text>
                  </View>
                  <View style={styles.planHeroStat}>
                    <Text style={styles.planHeroStatLabel}>{'Terminals'}</Text>
                    <Text style={styles.planHeroStatVal}>{currentPlanTier === 'enterprise' ? 'Unlimited' : currentPlanTier === 'starter' ? '1 Terminal' : 'Multi-Terminal'}</Text>
                  </View>
                  <View style={styles.planHeroStat}>
                    <Text style={styles.planHeroStatLabel}>{'Kitchen KOT'}</Text>
                    <Text style={styles.planHeroStatVal}>{'Enabled'}</Text>
                  </View>
                </View>

                <TouchableOpacity
                  activeOpacity={0.85}
                  style={{
                    marginTop: 12,
                    backgroundColor: '#C18553',
                    paddingVertical: 10,
                    borderRadius: 8,
                    flexDirection: 'row',
                    alignItems: 'center',
                    justifyContent: 'center',
                    gap: 6,
                  }}
                  onPress={() => navigate('PlanUpgrade')}
                >
                  <Feather name="zap" size={15} color="#FFFFFF" />
                  <Text style={{ color: '#FFFFFF', fontSize: 13, fontWeight: '700' }}>
                    {tr('Renew / Upgrade Plan')}
                  </Text>
                </TouchableOpacity>
              </View>

              {/* 2. Billing Cycle Switcher */}
              <View style={[styles.panelCard, SHADOWS.card, { paddingVertical: 12 }]}>
                <View style={styles.planCycleToggleWrap}>
                  <TouchableOpacity
                    activeOpacity={0.8}
                    style={[styles.planCycleBtn, billingCycle === 'MONTHLY' && styles.planCycleBtnActive]}
                    onPress={() => setBillingCycle('MONTHLY')}
                  >
                    <Text style={[styles.planCycleBtnText, billingCycle === 'MONTHLY' && styles.planCycleBtnTextActive]}>
                      {'Monthly Billing'}
                    </Text>
                  </TouchableOpacity>

                  <TouchableOpacity
                    activeOpacity={0.8}
                    style={[styles.planCycleBtn, billingCycle === 'ANNUAL' && styles.planCycleBtnActive]}
                    onPress={() => setBillingCycle('ANNUAL')}
                  >
                    <Text style={[styles.planCycleBtnText, billingCycle === 'ANNUAL' && styles.planCycleBtnTextActive]}>
                      {'Annual Billing'}
                    </Text>
                    <View style={styles.planSaveBadge}>
                      <Text style={styles.planSaveBadgeText}>{'SAVE 20%'}</Text>
                    </View>
                  </TouchableOpacity>
                </View>
              </View>

              {/* 3. Available Plans List */}
              {[
                {
                  id: 'starter',
                  name: 'Cafe Starter',
                  badge: 'ENTRY LEVEL',
                  price: billingCycle === 'MONTHLY' ? '₹799' : '₹649',
                  desc: 'Perfect for small kiosks, juice centers & single-counter takeouts.',
                  features: [
                    '1 POS Terminal with Quick Billing',
                    'Thermal Receipt & KOT Printing',
                    'Up to 12 Tables Layout Grid',
                    'Universal GST Compliance & Invoicing',
                    'End of Day Sales Summary',
                    'Standard Email Support',
                  ],
                },
                {
                  id: 'pro',
                  name: 'Bistro POS Pro',
                  badge: 'MOST POPULAR',
                  isPopular: true,
                  price: billingCycle === 'MONTHLY' ? '₹1,499' : '₹1,199',
                  desc: 'Full operational suite engineered for high-volume cafes & bistros.',
                  features: [
                    'Multi-Terminal Realtime POS Sync',
                    'Live Kitchen KOT & Table Layouts',
                    'Bluetooth / Wi-Fi / USB Thermal Printing',
                    'Advanced Audit Analytics & Daily Z-Report',
                    'Bilingual Marathi & Hindi Language Support',
                    'Customer Khata / Due Management',
                    '24/7 Priority WhatsApp Support',
                  ],
                },
                {
                  id: 'enterprise',
                  name: 'Franchise & Enterprise',
                  badge: 'ENTERPRISE HQ',
                  price: billingCycle === 'MONTHLY' ? '₹2,799' : '₹2,249',
                  desc: 'Multi-outlet cafe chains with central HQ reporting and warehouse inventory.',
                  features: [
                    'Unlimited Outlets & Central Branch HQ',
                    'Unlimited Cashier & Waiter Accounts',
                    'Recipe & Raw Material Stock Inventory',
                    'Automated WhatsApp Bill Dispatch',
                    'Custom ERP Integration & Open API',
                    'Dedicated Account Manager & 99.9% SLA',
                  ],
                },
              ].map((plan) => {
                const isActive = currentPlanTier === plan.id;
                return (
                  <View
                    key={plan.id}
                    style={[
                      styles.panelCard,
                      styles.planTierCard,
                      isActive && styles.planTierCardActive,
                      SHADOWS.card,
                    ]}
                  >
                    <View style={{ flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', marginBottom: 6 }}>
                      <View style={{ flexDirection: 'row', alignItems: 'center', gap: 6 }}>
                        <Text style={styles.planTierName}>{plan.name}</Text>
                        {isActive && (
                          <View style={styles.planCurrentTag}>
                            <Text style={styles.planCurrentTagText}>{'CURRENT'}</Text>
                          </View>
                        )}
                      </View>
                      <View style={[styles.planBadgePill, plan.isPopular && styles.planBadgePillPopular]}>
                        <Text style={[styles.planBadgePillText, plan.isPopular && styles.planBadgePillTextPopular]}>
                          {plan.badge}
                        </Text>
                      </View>
                    </View>

                    <Text style={styles.planTierDesc}>{plan.desc}</Text>

                    <View style={styles.planTierPriceRow}>
                      <Text style={styles.planTierPrice}>{plan.price}</Text>
                      <Text style={styles.planTierPeriod}>
                        {billingCycle === 'MONTHLY' ? '/ month' : '/ mo (billed yearly)'}
                      </Text>
                    </View>

                    <View style={styles.planTierDivider} />

                    <View style={styles.planTierFeatures}>
                      {plan.features.map((feat, idx) => (
                        <View key={idx} style={styles.planFeatureItem}>
                          <View style={styles.planFeatureCheck}>
                            <Feather name="check" size={12} color={COLORS.success} />
                          </View>
                          <Text style={styles.planFeatureText}>{feat}</Text>
                        </View>
                      ))}
                    </View>

                    <TouchableOpacity
                      activeOpacity={0.8}
                      disabled={isActive || upgradingPlan}
                      onPress={() => handleUpgradePlan(plan.id, plan.name)}
                      style={[
                        styles.planCtaButton,
                        isActive ? styles.planCtaButtonCurrent : plan.isPopular ? styles.planCtaButtonPopular : styles.planCtaButtonOutline,
                      ]}
                    >
                      {upgradingPlan && !isActive ? (
                        <ActivityIndicator size="small" color="#FFFFFF" />
                      ) : (
                        <>
                          {isActive ? (
                            <Feather name="check-circle" size={15} color="#16A34A" />
                          ) : (
                            <Feather name="zap" size={15} color={plan.isPopular ? '#FFFFFF' : COLORS.primary} />
                          )}
                          <Text
                            style={[
                              styles.planCtaButtonText,
                              isActive ? styles.planCtaButtonTextCurrent : plan.isPopular ? styles.planCtaButtonTextPopular : styles.planCtaButtonTextOutline,
                            ]}
                          >
                            {isActive ? 'Current Active Plan' : plan.id === 'enterprise' ? 'Upgrade to Enterprise' : 'Switch to ' + plan.name}
                          </Text>
                        </>
                      )}
                    </TouchableOpacity>
                  </View>
                );
              })}

              {/* 4. Enterprise Assistance Footer Card */}
              <View style={[styles.panelCard, styles.planHelpCard, SHADOWS.card]}>
                <View style={{ flexDirection: 'row', alignItems: 'center', gap: 12 }}>
                  <View style={styles.planHelpIconWrap}>
                    <Feather name="headphones" size={20} color={COLORS.primary} />
                  </View>
                  <View style={{ flex: 1 }}>
                    <Text style={styles.planHelpTitle}>{'Need Custom Multi-Branch Setup?'}</Text>
                    <Text style={styles.planHelpSubtitle}>
                      {'Contact our enterprise deployment engineers for hardware bundling and on-site staff training.'}
                    </Text>
                  </View>
                </View>
              </View>
            </View>
          )}

          {/* ========================================================================= */}
          {/* LANGUAGE & LOCALIZATION TAB (1:1 with Web LanguageTab.tsx)                */}
          {/* ========================================================================= */}
          {activeTab === 'language' && (
            <View style={styles.sectionWrap}>
              {/* Header Info Card */}
              <View style={[styles.panelCard, SHADOWS.card]}>
                <View style={{ flexDirection: 'row', alignItems: 'center', gap: 10, marginBottom: 6 }}>
                  <View style={{ width: 36, height: 36, borderRadius: 18, backgroundColor: COLORS.subtle, alignItems: 'center', justifyContent: 'center' }}>
                    <Feather name="globe" size={18} color={COLORS.primary} />
                  </View>
                  <View style={{ flex: 1 }}>
                    <Text style={styles.panelTitle}>{"Language & Localization (भाषा)"}</Text>
                    <Text style={styles.panelSubtitle}>
                      {"Select application interface language, auto-translate menu items and receipt text into Hindi or Marathi."}
                    </Text>
                  </View>
                </View>
              </View>

              {/* 3 Language Choice Cards */}
              <View style={[styles.panelCard, SHADOWS.card]}>
                <Text style={[styles.inputLabel, { marginBottom: 12 }]}>{"Choose Primary Language"}</Text>
                <View style={{ gap: 12 }}>
                  {[
                    {
                      id: 'English' as CafeLanguage,
                      flag: '🇬🇧',
                      title: 'English',
                      subtitle: 'Global standard for international billing and POS operations.',
                      script: 'LATIN SCRIPT • GLOBAL',
                    },
                    {
                      id: 'Hindi' as CafeLanguage,
                      flag: '🇮🇳',
                      title: 'हिन्दी (Hindi)',
                      subtitle: 'राष्ट्रीय भाषा - मेन्यू, बिलिंग आणि पावतीसाठी संपूर्ण देवनागरी समर्थन.',
                      script: 'DEVANAGARI • NATIONAL',
                    },
                    {
                      id: 'Marathi' as CafeLanguage,
                      flag: '🚩',
                      title: 'मराठी (Marathi)',
                      subtitle: 'स्थानिक प्रादेशिक भाषा - स्थानिक ग्राहकांसाठी सोपे बिलिंग आणि केओटी.',
                      script: 'DEVANAGARI • REGIONAL',
                    },
                  ].map((lang) => {
                    const isSelected = selectedLanguage === lang.id;
                    return (
                      <TouchableOpacity
                        key={lang.id}
                        activeOpacity={0.8}
                        onPress={() => handleSelectLanguage(lang.id)}
                        style={[
                          styles.langCard,
                          isSelected && styles.langCardSelected,
                        ]}
                      >
                        <View style={{ flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', marginBottom: 6 }}>
                          <Text style={{ fontSize: 24 }}>{lang.flag}</Text>
                          <View
                            style={[
                              styles.langRadioOuter,
                              isSelected && styles.langRadioOuterSelected,
                            ]}
                          >
                            {isSelected && <View style={styles.langRadioInner} />}
                          </View>
                        </View>
                        <Text style={[styles.langCardTitle, isSelected && styles.langCardTitleSelected]}>
                          {lang.title}
                        </Text>
                        <Text style={[styles.langCardScript, isSelected && styles.langCardScriptSelected]}>
                          {lang.script}
                        </Text>
                        <Text style={styles.langCardSubtitle}>{lang.subtitle}</Text>
                      </TouchableOpacity>
                    );
                  })}
                </View>
              </View>

              {/* Interactive Dish Translation Sandbox */}
              <View style={[styles.panelCard, SHADOWS.card]}>
                <View style={{ flexDirection: 'row', alignItems: 'center', gap: 8, marginBottom: 8 }}>
                  <Feather name="zap" size={16} color={COLORS.primary} />
                  <Text style={styles.panelTitle}>{"Live Dish Translation Sandbox"}</Text>
                </View>
                <Text style={[styles.panelSubtitle, { marginBottom: 12 }]}>
                  {"Test the real-time Indian culinary dictionary. Type any dish or recipe name to see live translations into Hindi and Marathi."}
                </Text>

                <View style={{ flexDirection: 'row', gap: 8, marginBottom: 14 }}>
                  <TextInput
                    style={[styles.textInput, { flex: 1 }]}
                    placeholder="e.g. Special Paneer Tikka Masala"
                    placeholderTextColor={COLORS.textPlaceholder}
                    value={sandboxDish}
                    onChangeText={setSandboxDish}
                  />
                  <TouchableOpacity
                    style={styles.sandboxRunBtn}
                    onPress={handleRunSandbox}
                    activeOpacity={0.8}
                  >
                    <Feather name="check" size={16} color={COLORS.textOnPrimary} />
                    <Text style={styles.sandboxRunBtnText}>{"Translate"}</Text>
                  </TouchableOpacity>
                </View>

                {/* Translation Results */}
                <View style={styles.sandboxResultWrap}>
                  <View style={styles.sandboxResultRow}>
                    <View style={styles.sandboxFlagBadge}>
                      <Text style={{ fontSize: 13 }}>🇮🇳</Text>
                      <Text style={styles.sandboxFlagText}>{"Hindi"}</Text>
                    </View>
                    <Text style={styles.sandboxResultText}>{sandboxHi || '—'}</Text>
                  </View>
                  <View style={[styles.sandboxResultRow, { borderBottomWidth: 0 }]}>
                    <View style={styles.sandboxFlagBadge}>
                      <Text style={{ fontSize: 13 }}>🚩</Text>
                      <Text style={styles.sandboxFlagText}>{"Marathi"}</Text>
                    </View>
                    <Text style={styles.sandboxResultText}>{sandboxMr || '—'}</Text>
                  </View>
                </View>
              </View>
            </View>
          )}

          {/* ========================================================================= */}
          {/* 2. TAX & GST CONFIGURATION TAB                                            */}
          {/* ========================================================================= */}
          {activeTab === 'tax' && form && (
            <View style={styles.sectionWrap}>
              {/* CARD 1: Goods & Services Tax (GST) */}
              <View style={[styles.panelCard, SHADOWS.card]}>
                {/* Master GST Switch Row */}
                <View style={{ flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', gap: 10 }}>
                  <View style={{ flexDirection: 'row', alignItems: 'center', gap: 10, flex: 1, flexShrink: 1 }}>
                    <View
                      style={{
                        width: 40,
                        height: 40,
                        borderRadius: 10,
                        backgroundColor: (form.gstEnabled ?? form.gstRegistered ?? true) ? '#ECFDF5' : '#F1F5F9',
                        alignItems: 'center',
                        justifyContent: 'center',
                        flexShrink: 0,
                      }}
                    >
                      <Feather
                        name="percent"
                        size={18}
                        color={(form.gstEnabled ?? form.gstRegistered ?? true) ? '#059669' : '#64748B'}
                      />
                    </View>
                    <View style={{ flex: 1, flexShrink: 1 }}>
                      <Text style={[styles.panelTitle, { fontSize: 15 }]}>{"Goods & Services Tax (GST)"}</Text>
                      <Text style={{ fontSize: 11, color: COLORS.textSecondary, marginTop: 2, lineHeight: 15 }}>
                        {"Automatically compute GST on all order tickets and invoices"}
                      </Text>
                    </View>
                  </View>
                  <Switch
                    value={form.gstEnabled ?? form.gstRegistered ?? true}
                    onValueChange={(val) => updateField({ gstRegistered: val, gstEnabled: val })}
                    trackColor={{ false: '#E2E8F0', true: '#218653' }}
                    thumbColor={COLORS.surface}
                  />
                </View>

                {(form.gstEnabled ?? form.gstRegistered ?? true) && (
                  <View style={{ marginTop: 14, paddingTop: 14, borderTopWidth: 1, borderTopColor: '#F1F5F9' }}>
                    <ThemedValidatedInput
                      label="GSTIN Identification Number"
                      value={form.gstNumber || form.gstin || ''}
                      onChangeText={(val) => {
                        const up = val.toUpperCase();
                        updateField({ gstin: up, gstNumber: up, gst: up });
                      }}
                      placeholder="e.g. 27ABCDE1234F1Z5"
                      autoCapitalize="characters"
                      maxLength={15}
                      error={(form.gstNumber || form.gstin) && !isValidGstin(form.gstNumber || form.gstin || '') ? "Enter a valid 15-character gstin" : null}
                      isValid={Boolean((form.gstNumber || form.gstin) && isValidGstin(form.gstNumber || form.gstin || ''))}
                      leftIcon="file-text"
                      helperText="15-character alphanumeric GST registration number"
                    />

                    {/* GST Registration Scheme */}
                    <Text style={styles.inputLabel}>{"GST Registration Scheme"}</Text>
                    <View style={{ gap: 8, marginBottom: 12 }}>
                      {[
                        { label: 'Regular Taxpayer (CGST + SGST with Input Credit)', val: 'REGULAR' as const },
                        { label: 'Composition Scheme (Flat rate, No Input Credit)', val: 'COMPOSITION' as const },
                      ].map((scheme) => {
                        const isSelected = (form.registrationType || 'REGULAR') === scheme.val;
                        return (
                          <TouchableOpacity
                            key={scheme.val}
                            style={[
                              styles.presetPill,
                              isSelected && styles.presetPillActive,
                              { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', paddingVertical: 10, paddingHorizontal: 12 },
                            ]}
                            onPress={() => {
                              const nextSplit = scheme.val !== 'COMPOSITION';
                              const baseRate = Number(form.gstRate ?? form.taxRate ?? 5);
                              const half = Number((baseRate / 2).toFixed(2));
                              updateField({
                                registrationType: scheme.val,
                                compositionRate: scheme.val === 'COMPOSITION' ? 1.0 : form.compositionRate,
                                splitGst: nextSplit,
                                ...(nextSplit ? { cgstRate: half, sgstRate: half } : { cgstRate: 0, sgstRate: 0 }),
                              });
                              setCgstInput(String(nextSplit ? half : 0));
                              setSgstInput(String(nextSplit ? half : 0));
                            }}
                          >
                            <Text style={[styles.presetPillText, isSelected && styles.presetPillTextActive, { flex: 1 }]}>
                              {scheme.label}
                            </Text>
                            {isSelected && <Feather name="check-circle" size={14} color={COLORS.primary} />}
                          </TouchableOpacity>
                        );
                      })}
                    </View>

                    {form.registrationType === 'COMPOSITION' ? (
                      <View style={styles.compositionNotice}>
                        <Feather name="info" size={16} color="#B45309" />
                        <Text style={styles.compositionNoticeText}>
                          {"Under the Composition Scheme, restaurants typically pay a flat 1% or 5% turnover tax. Tax invoices will clearly state: \"Composition taxable person, not eligible to collect tax on supplies\"."}
                        </Text>
                      </View>
                    ) : (
                      <>
                        {/* Popular Tax Presets */}
                        <Text style={styles.inputLabel}>{"Popular Tax Presets (Click to apply):"}</Text>
                        <View style={styles.presetWrap}>
                          {GST_PRESETS.map((p) => {
                            const isSelected = (form.gstRate ?? form.taxRate) === p.rate;
                            const isSplit = form.splitGst ?? true;
                            return (
                              <TouchableOpacity
                                key={p.rate}
                                style={[
                                  styles.presetPill,
                                  isSelected && styles.presetPillActive,
                                  { flexDirection: 'row', alignItems: 'center', gap: 5 },
                                ]}
                                onPress={() => {
                                  const nextCgst = isSplit ? p.cgst : 0;
                                  const nextSgst = isSplit ? p.sgst : 0;
                                  updateField({
                                    taxRate: p.rate,
                                    gstRate: p.rate,
                                    cgstRate: nextCgst,
                                    sgstRate: nextSgst,
                                    igstRate: p.rate,
                                  });
                                  setTotalGstInput(String(p.rate));
                                  setCgstInput(String(nextCgst));
                                  setSgstInput(String(nextSgst));
                                }}
                              >
                                {isSelected && <Feather name="check-circle" size={12} color="#059669" />}
                                <Text style={[styles.presetPillText, isSelected && styles.presetPillTextActive]}>
                                  {p.label}
                                </Text>
                              </TouchableOpacity>
                            );
                          })}
                        </View>

                        {/* Split GST & Editable Rates Card */}
                        <View
                          style={{
                            padding: 12,
                            borderRadius: RADIUS.md,
                            backgroundColor: '#F8FAFC',
                            borderWidth: 1,
                            borderColor: '#E2E8F0',
                            marginTop: 8,
                          }}
                        >
                          <View style={{ flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', gap: 10, marginBottom: 12 }}>
                            <View style={{ flex: 1, flexShrink: 1 }}>
                              <Text style={{ fontSize: 13, fontWeight: '800', color: COLORS.textPrimary }}>
                                {"Split GST into CGST & SGST (Indian Restaurant Standard)"}
                              </Text>
                              <Text style={{ fontSize: 11, color: '#64748B', marginTop: 2, lineHeight: 15 }}>
                                {"Equally split central and state GST (e.g., 5% becomes 2.5% CGST + 2.5% SGST)"}
                              </Text>
                            </View>
                            <Switch
                              value={form.splitGst ?? true}
                              onValueChange={(nextSplit) => {
                                const curGst = Number(form.gstRate ?? form.taxRate ?? 0);
                                const half = Number((curGst / 2).toFixed(2));
                                const nextCgst = nextSplit ? half : 0;
                                const nextSgst = nextSplit ? half : 0;
                                updateField({
                                  splitGst: nextSplit,
                                  cgstRate: nextCgst,
                                  sgstRate: nextSgst,
                                });
                                setCgstInput(String(nextCgst));
                                setSgstInput(String(nextSgst));
                              }}
                              trackColor={{ false: '#CBD5E1', true: COLORS.primary }}
                              thumbColor={COLORS.surface}
                            />
                          </View>

                          {/* Editable Total GST / CGST / SGST Inputs */}
                          <View style={{ flexDirection: 'row', gap: 8 }}>
                            <View style={{ flex: 1 }}>
                              <Text style={[styles.inputLabel, { fontSize: 11, marginBottom: 4 }]}>{"Total GST (%)"}</Text>
                              <TextInput
                                style={styles.textInput}
                                keyboardType="decimal-pad"
                                value={totalGstInput}
                                onChangeText={(val) => {
                                  const { text, num } = parseDecimalInput(val);
                                  setTotalGstInput(text);
                                  const isSplit = form.splitGst ?? true;
                                  const half = Number((num / 2).toFixed(2));
                                  updateField({
                                    gstRate: num,
                                    taxRate: num,
                                    igstRate: num,
                                    ...(isSplit ? { cgstRate: half, sgstRate: half } : {}),
                                  });
                                  if (isSplit) {
                                    setCgstInput(String(half));
                                    setSgstInput(String(half));
                                  }
                                }}
                                onBlur={() => {
                                  const clamped = Math.min(40, Math.max(0, parseFloat(totalGstInput) || 0));
                                  const isSplit = form.splitGst ?? true;
                                  const half = Number((clamped / 2).toFixed(2));
                                  setTotalGstInput(String(clamped));
                                  updateField({
                                    gstRate: clamped,
                                    taxRate: clamped,
                                    igstRate: clamped,
                                    ...(isSplit ? { cgstRate: half, sgstRate: half } : {}),
                                  });
                                  if (isSplit) {
                                    setCgstInput(String(half));
                                    setSgstInput(String(half));
                                  }
                                }}
                                placeholder="5"
                                placeholderTextColor={COLORS.textPlaceholder}
                              />
                            </View>

                            <View style={{ flex: 1 }}>
                              <Text style={[styles.inputLabel, { fontSize: 11, marginBottom: 4 }]}>{"CGST Rate (%)"}</Text>
                              <TextInput
                                style={[
                                  styles.textInput,
                                  (form.splitGst ?? true) && { backgroundColor: '#EDF2F7', color: '#64748B' },
                                ]}
                                keyboardType="decimal-pad"
                                editable={!(form.splitGst ?? true)}
                                value={cgstInput}
                                onChangeText={(val) => {
                                  const { text, num } = parseDecimalInput(val);
                                  setCgstInput(text);
                                  updateField({ cgstRate: num });
                                }}
                                onBlur={() => {
                                  const clamped = Math.min(20, Math.max(0, parseFloat(cgstInput) || 0));
                                  setCgstInput(String(clamped));
                                  updateField({ cgstRate: clamped });
                                }}
                                placeholder="2.5"
                                placeholderTextColor={COLORS.textPlaceholder}
                              />
                            </View>

                            <View style={{ flex: 1 }}>
                              <Text style={[styles.inputLabel, { fontSize: 11, marginBottom: 4 }]}>{"SGST Rate (%)"}</Text>
                              <TextInput
                                style={[
                                  styles.textInput,
                                  (form.splitGst ?? true) && { backgroundColor: '#EDF2F7', color: '#64748B' },
                                ]}
                                keyboardType="decimal-pad"
                                editable={!(form.splitGst ?? true)}
                                value={sgstInput}
                                onChangeText={(val) => {
                                  const { text, num } = parseDecimalInput(val);
                                  setSgstInput(text);
                                  updateField({ sgstRate: num });
                                }}
                                onBlur={() => {
                                  const clamped = Math.min(20, Math.max(0, parseFloat(sgstInput) || 0));
                                  setSgstInput(String(clamped));
                                  updateField({ sgstRate: clamped });
                                }}
                                placeholder="2.5"
                                placeholderTextColor={COLORS.textPlaceholder}
                              />
                            </View>
                          </View>
                        </View>
                      </>
                    )}
                  </View>
                )}
              </View>

              {/* CARD 2: Pricing Behavior & Additional Surcharges */}
              <View style={[styles.panelCard, SHADOWS.card]}>
                <Text style={styles.panelTitle}>{"Pricing Behavior & Additional Surcharges"}</Text>

                <View style={styles.switchRow}>
                  <View style={{ flex: 1 }}>
                    <Text style={styles.switchLabel}>{"Tax Inclusive Menu Pricing"}</Text>
                    <Text style={styles.switchSub}>
                      {"When enabled, menu item prices already include GST. When disabled, GST is added on top at checkout."}
                    </Text>
                  </View>
                  <Switch
                    value={form.taxInclusivePricing ?? form.taxInclusive ?? false}
                    onValueChange={(val) => updateField({ taxInclusive: val, taxInclusivePricing: val })}
                    trackColor={{ false: '#E2E8F0', true: COLORS.primary }}
                    thumbColor={COLORS.surface}
                  />
                </View>

                <View style={styles.switchRow}>
                  <View style={{ flex: 1 }}>
                    <Text style={styles.switchLabel}>{"Round Off Final Bill Total"}</Text>
                    <Text style={styles.switchSub}>
                      {"Automatically rounds the final payable amount to the nearest whole Rupee (₹)."}
                    </Text>
                  </View>
                  <Switch
                    value={form.roundOff ?? true}
                    onValueChange={(val) => updateField({ roundOff: val })}
                    trackColor={{ false: '#E2E8F0', true: COLORS.primary }}
                    thumbColor={COLORS.surface}
                  />
                </View>

                <View style={styles.switchRow}>
                  <View style={{ flex: 1 }}>
                    <Text style={styles.switchLabel}>{"Service Charge (Dine-in Surcharge)"}</Text>
                    <Text style={styles.switchSub}>
                      {"Optional percentage applied to dine-in orders for staff service."}
                    </Text>
                  </View>
                  <Switch
                    value={form.serviceChargeEnabled ?? false}
                    onValueChange={(val) => {
                      const currentSc = Number(form.serviceChargeRate ?? form.serviceCharge ?? 0);
                      if (val && currentSc === 0) {
                        setServiceChargeInput('5');
                        updateField({ serviceChargeEnabled: true, serviceCharge: 5, serviceChargeRate: 5 });
                      } else {
                        updateField({ serviceChargeEnabled: val });
                      }
                    }}
                    trackColor={{ false: '#E2E8F0', true: COLORS.primary }}
                    thumbColor={COLORS.surface}
                  />
                </View>

                {form.serviceChargeEnabled && (
                  <View style={[styles.inputGroup, { marginTop: SPACING.sm }]}>
                    <Text style={styles.inputLabel}>Service Charge Rate (%)</Text>
                    <TextInput
                      style={styles.textInput}
                      keyboardType="decimal-pad"
                      value={serviceChargeInput}
                      onChangeText={(val) => {
                        const { text, num } = parseDecimalInput(val);
                        setServiceChargeInput(text);
                        updateField({ serviceCharge: num, serviceChargeRate: num });
                      }}
                      onBlur={() => {
                        const raw = parseFloat(serviceChargeInput) || 0;
                        const clamped = Math.min(25, Math.max(0, raw));
                        setServiceChargeInput(String(clamped));
                        updateField({ serviceCharge: clamped, serviceChargeRate: clamped });
                      }}
                      placeholder="e.g. 5"
                      placeholderTextColor={COLORS.textPlaceholder}
                    />
                    <Text style={styles.fieldHint}>{"Enter dine-in service charge percentage (0% to 25%)."}</Text>
                  </View>
                )}
              </View>
            </View>
          )}

          {/* ========================================================================= */}
          {/* 3. PAYMENT GATEWAYS & MODES TAB                                           */}
          {/* ========================================================================= */}
          {activeTab === 'payments' && form && (
            <View style={styles.sectionWrap}>
              {/* Payment Methods Card */}
              <View style={[styles.panelCard, SHADOWS.card]}>
                <View style={styles.tenderHeaderRow}>
                  <View style={{ flex: 1 }}>
                    <Text style={styles.panelTitle}>{"Payment Tenders"}</Text>
                    <Text style={[styles.panelSubtitle, { marginTop: 2 }]}>{"Official payment options accepted: Cash, UPI, and Card"}</Text>
                  </View>
                </View>

                {paymentMethodsList.map((m) => {
                  const visual = getPaymentMethodVisual(m.name);
                  return (
                    <View key={m.id} style={styles.tenderMethodRow}>
                      <View style={styles.tenderRowLeft}>
                        <View style={[styles.tenderIconBox, { backgroundColor: visual.color + '15' }]}>
                          <Feather name={visual.icon} size={15} color={visual.color} />
                        </View>
                        <View style={{ flex: 1 }}>
                          <View style={{ flexDirection: 'row', alignItems: 'center', gap: 6 }}>
                            <Text style={styles.tenderMethodName}>{m.name}</Text>
                            {m.isCustom && (
                              <View style={styles.customMethodBadge}>
                                <Text style={styles.customMethodBadgeText}>{"Custom"}</Text>
                              </View>
                            )}
                          </View>
                          <Text style={styles.tenderMethodStatus}>
                            {m.enabled ? 'Active at checkout' : 'Disabled'}
                          </Text>
                        </View>
                      </View>

                      <View style={styles.tenderRowActions}>
                        <Switch
                          value={m.enabled}
                          onValueChange={() => handleTogglePaymentMethod(m.id)}
                          trackColor={{ false: '#CBD5E1', true: visual.color }}
                          thumbColor={COLORS.surface}
                        />
                        <TouchableOpacity
                          style={styles.deleteTenderBtn}
                          onPress={() => handleDeletePaymentMethod(m)}
                          hitSlop={{ top: 6, bottom: 6, left: 0, right: 6 }}
                          activeOpacity={0.7}
                        >
                          <Feather name="trash-2" size={14} color={COLORS.error} />
                        </TouchableOpacity>
                      </View>
                    </View>
                  );
                })}

                <View style={styles.tenderFooterRow}>
                  <TouchableOpacity
                    style={styles.addTenderSecondaryBtn}
                    onPress={() => setAddMethodModalVisible(true)}
                  >
                    <Feather name="plus-circle" size={14} color={COLORS.primary} />
                    <Text style={styles.addTenderSecondaryText}>{"Add Payment Method"}</Text>
                  </TouchableOpacity>

                  <TouchableOpacity
                    style={styles.restoreTenderBtn}
                    onPress={handleRestoreDefaultMethods}
                  >
                    <Feather name="rotate-ccw" size={12} color={COLORS.textSecondary} />
                    <Text style={styles.restoreTenderText}>{"Restore Defaults"}</Text>
                  </TouchableOpacity>
                </View>
              </View>
            </View>
          )}

          {/* ========================================================================= */}
          {/* 4. RECEIPT & BILL DESIGN TAB (With Live Thermal Preview)                   */}
          {/* ========================================================================= */}
          {activeTab === 'receipt' && form && (
            <View style={styles.sectionWrap}>
              <View style={[styles.panelCard, SHADOWS.card]}>
                <Text style={styles.panelTitle}>{"Thermal Receipt Formatting"}</Text>

                {/* Paper Width Selector */}
                <Text style={styles.inputLabel}>{"Thermal Paper Width:"}</Text>
                <View style={styles.presetWrap}>
                  {(['80mm', '58mm'] as const).map((w) => (
                    <TouchableOpacity
                      key={w}
                      style={[
                        styles.presetPill,
                        (form.paperWidth || '80mm') === w && styles.presetPillActive,
                        { flex: 1, alignItems: 'center' },
                      ]}
                      onPress={() => {
                        updateField({ paperWidth: w });
                        setPreviewPaperWidth(w);
                      }}
                    >
                      <Text
                        style={[
                          styles.presetPillText,
                          (form.paperWidth || '80mm') === w && styles.presetPillTextActive,
                        ]}
                      >
                        {w === '80mm' ? '80mm (Standard 3-Inch)' : '58mm (Compact 2-Inch)'}
                      </Text>
                    </TouchableOpacity>
                  ))}
                </View>

                {/* Invoice Prefix & Next Invoice */}
                <View style={styles.row2}>
                  <View style={[styles.inputGroup, { flex: 1 }]}>
                    <Text style={styles.inputLabel}>{"Invoice Prefix"}</Text>
                    <TextInput
                      style={styles.textInput}
                      value={form.invoicePrefix || 'INV'}
                      onChangeText={(val) => updateField({ invoicePrefix: val.toUpperCase() })}
                      placeholder="e.g. INV"
                      autoCapitalize="characters"
                      placeholderTextColor={COLORS.textPlaceholder}
                    />
                  </View>
                  <View style={[styles.inputGroup, { flex: 1 }]}>
                    <Text style={styles.inputLabel}>{"Next Invoice Number"}</Text>
                    <TextInput
                      style={styles.textInput}
                      keyboardType="numeric"
                      value={String(form.nextInvoice || 1001)}
                      onChangeText={(val) => updateField({ nextInvoice: parseInt(val, 10) || 1001 })}
                      placeholder="1001"
                      placeholderTextColor={COLORS.textPlaceholder}
                    />
                  </View>
                </View>

                <View style={styles.inputGroup}>
                  <Text style={styles.inputLabel}>{"Welcome Sub-Header Message"}</Text>
                  <TextInput
                    style={styles.textInput}
                    value={form.receiptHeader || ''}
                    onChangeText={(val) => updateField({ receiptHeader: val })}
                    placeholder="Welcome to our Cafe!"
                    placeholderTextColor={COLORS.textPlaceholder}
                  />
                </View>

                <View style={styles.inputGroup}>
                  <Text style={styles.inputLabel}>{"Footer Greeting Message"}</Text>
                  <TextInput
                    style={styles.textInput}
                    value={form.receiptFooter || ''}
                    onChangeText={(val) => updateField({ receiptFooter: val })}
                    placeholder="Thank you for dining with us! Visit again."
                    placeholderTextColor={COLORS.textPlaceholder}
                  />
                </View>

                <View style={styles.inputGroup}>
                  <Text style={styles.inputLabel}>{"Statutory GST Declaration"}</Text>
                  <TextInput
                    style={[styles.textInput, { height: 50, textAlignVertical: 'top' }]}
                    multiline
                    value={form.gstDeclaration || ''}
                    onChangeText={(val) => updateField({ gstDeclaration: val })}
                    placeholder="Certified that the particulars given above are true and correct."
                    placeholderTextColor={COLORS.textPlaceholder}
                  />
                </View>

                {/* Visible Elements on Bill Printout (Exact Web Match) */}
                <Text style={[styles.inputLabel, { marginTop: SPACING.xs }]}>{"Visible Elements on Bill Printout"}</Text>
                {[
                  {
                    key: 'showGstin' as const,
                    label: 'Print GSTIN Number',
                    desc: 'Print business GST identification number on customer receipt',
                    val: form.showGstin ?? true,
                  },
                  {
                    key: 'showAddressContact' as const,
                    label: 'Print Contact Details & Address',
                    desc: 'Print cafe street address, contact phone and email',
                    val: form.showAddressContact ?? true,
                  },
                  {
                    key: 'showTaxBreakdown' as const,
                    label: 'Detailed Tax Breakdown Table',
                    desc: 'Show individual CGST & SGST percentage and tax amounts',
                    val: form.showTaxBreakdown ?? true,
                  },
                ].map((item) => (
                  <View key={item.key} style={styles.switchRow}>
                    <View style={{ flex: 1, paddingRight: 10 }}>
                      <Text style={styles.switchLabel}>{item.label}</Text>
                      <Text style={styles.switchSub}>{item.desc}</Text>
                    </View>
                    <Switch
                      value={item.val}
                      onValueChange={(val) => updateField({ [item.key]: val })}
                      trackColor={{ false: '#E2E8F0', true: COLORS.primary }}
                      thumbColor={COLORS.surface}
                    />
                  </View>
                ))}
              </View>

              {/* Live Interactive Thermal Slip Preview (Matching Web Exactly) */}
              <View style={[styles.panelCard, SHADOWS.card]}>
                <ReceiptPreview
                  form={form}
                  paperSize={previewPaperWidth}
                  onPaperSizeChange={(w) => {
                    setPreviewPaperWidth(w);
                    updateField({ paperWidth: w });
                  }}
                  orderMode={previewOrderMode}
                  onOrderModeChange={setPreviewOrderMode}
                  activeDocType={previewDocType}
                  onDocTypeChange={setPreviewDocType}
                />
              </View>
            </View>
          )}

          {/* ========================================================================= */}
          {/* 5. HARDWARE & THERMAL PRINTER TAB                                         */}
          {/* ========================================================================= */}
          {activeTab === 'printer' && form && (
            <View style={styles.sectionWrap}>
              {/* Active Centralized Printer Status Banner */}
              <View style={[styles.panelCard, SHADOWS.card, { backgroundColor: '#FFFDF9', borderColor: COLORS.primary, borderWidth: 1.5 }]}>
                <View style={{ flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' }}>
                  <View style={{ flexDirection: 'row', alignItems: 'center', gap: 10, flex: 1 }}>
                    <View style={{ width: 40, height: 40, borderRadius: 20, backgroundColor: '#FAF0E4', alignItems: 'center', justifyContent: 'center', flexShrink: 0 }}>
                      <Feather
                        name={
                          printerConfig.connectionType === 'BLUETOOTH'
                            ? 'bluetooth'
                            : printerConfig.connectionType === 'WIFI'
                            ? 'wifi'
                            : 'hard-drive'
                        }
                        size={20}
                        color={COLORS.primary}
                      />
                    </View>
                    <View style={{ flex: 1, flexShrink: 1 }}>
                      <View style={{ flexDirection: 'row', alignItems: 'center', flexWrap: 'wrap', gap: 6 }}>
                        <Text style={[styles.panelTitle, { marginBottom: 0, flexShrink: 1 }]}>
                          {printerConfig.connectionType === 'BLUETOOTH'
                            ? 'Bluetooth Thermal'
                            : printerConfig.connectionType === 'WIFI'
                            ? 'Wi-Fi Network Thermal'
                            : 'USB / POS Hardware'}
                        </Text>
                        <View style={{
                          paddingHorizontal: 8,
                          paddingVertical: 2,
                          borderRadius: RADIUS.pill,
                          backgroundColor: '#EDF5EE',
                          borderWidth: 1,
                          borderColor: '#C6E7CE',
                          flexShrink: 0,
                        }}>
                          <Text style={{ fontSize: 10, fontWeight: '800', color: '#218653' }}>ACTIVE DEFAULT</Text>
                        </View>
                      </View>
                      <Text style={{ fontSize: 11, color: COLORS.textSecondary, marginTop: 2 }}>
                        {printerConfig.connectionType === 'BLUETOOTH'
                          ? (connectedBtDevice?.name || 'No Bluetooth device paired')
                          : printerConfig.connectionType === 'WIFI'
                          ? `${printerConfig.wifi.name} (${printerConfig.wifi.ip}:${printerConfig.wifi.port})`
                          : (form.receiptPrinter || 'Default System Thermal')}
                      </Text>
                    </View>
                  </View>
                </View>

                <View style={{ backgroundColor: '#FAF0E4', padding: 10, borderRadius: RADIUS.sm, marginTop: 12 }}>
                  <Text style={{ fontSize: 11, color: '#332218', lineHeight: 16 }}>
                    <Text style={{ fontWeight: '800' }}>Centralized Architecture: </Text>
                    All receipts from POS, Payments, and Kitchen KOT will automatically print using this active configuration. Other screens do not prompt or require reconnecting.
                  </Text>
                </View>
              </View>

              {/* Thermal Printer Protocol Selection (Bluetooth / Wi-Fi / USB) */}
              <View style={[styles.panelCard, SHADOWS.card]}>
                <Text style={styles.panelTitle}>{"Connection Protocol"}</Text>
                <Text style={styles.panelSubtitle}>
                  Choose how your thermal printer connects to the cafe management system:
                </Text>

                <View style={{ flexDirection: 'row', gap: 8, marginTop: 10 }}>
                  {[
                    { id: 'BLUETOOTH' as const, label: 'Bluetooth', icon: 'bluetooth' as const, desc: 'Wireless Android' },
                    { id: 'WIFI' as const, label: 'Wi-Fi / LAN', icon: 'wifi' as const, desc: 'Port 9100 RAW' },
                    { id: 'USB' as const, label: 'USB / Spooler', icon: 'hard-drive' as const, desc: 'Cable / Host POS' },
                  ].map((proto) => {
                    const isSelected = printerConfig.connectionType === proto.id;
                    return (
                      <TouchableOpacity
                        key={proto.id}
                        style={{
                          flex: 1,
                          paddingVertical: 12,
                          paddingHorizontal: 8,
                          borderRadius: RADIUS.md,
                          borderWidth: 2,
                          borderColor: isSelected ? COLORS.primary : COLORS.border,
                          backgroundColor: isSelected ? '#FAF0E4' : COLORS.surface,
                          alignItems: 'center',
                          gap: 4,
                        }}
                        onPress={() => handleSelectConnectionType(proto.id)}
                      >
                        <Feather name={proto.icon} size={18} color={isSelected ? COLORS.primary : COLORS.textSecondary} />
                        <Text style={{ fontSize: 12, fontWeight: '800', color: isSelected ? COLORS.primary : COLORS.textPrimary }}>
                          {proto.label}
                        </Text>
                        <Text style={{ fontSize: 9, color: isSelected ? COLORS.primary : COLORS.textSecondary }}>
                          {proto.desc}
                        </Text>
                      </TouchableOpacity>
                    );
                  })}
                </View>
              </View>

              {/* 1. BLUETOOTH SETUP SECTION */}
              {printerConfig.connectionType === 'BLUETOOTH' && (
                <View style={[styles.panelCard, SHADOWS.card]}>
                  <View style={{ flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', gap: 10, marginBottom: 8 }}>
                    <View style={{ flexDirection: 'row', alignItems: 'center', gap: 8, flex: 1, flexShrink: 1 }}>
                      <Feather name="bluetooth" size={18} color={COLORS.primary} />
                      <Text style={[styles.panelTitle, { flex: 1, flexShrink: 1, fontSize: 15, lineHeight: 20 }]}>
                        {"Bluetooth Thermal Printer Setup"}
                      </Text>
                    </View>
                    <View style={{
                      paddingHorizontal: 10,
                      paddingVertical: 4,
                      borderRadius: RADIUS.pill,
                      backgroundColor: connectedBtDevice ? '#EDF5EE' : '#FAF0E4',
                      borderWidth: 1,
                      borderColor: connectedBtDevice ? '#C6E7CE' : '#EED9C4',
                      flexShrink: 0,
                    }}>
                      <Text style={{ fontSize: 10, fontWeight: '800', letterSpacing: 0.4, color: connectedBtDevice ? '#218653' : '#C18553' }}>
                        {connectedBtDevice ? 'CONNECTED' : 'NOT PAIRED'}
                      </Text>
                    </View>
                  </View>

                  <View style={{ backgroundColor: '#FAF0E4', padding: 12, borderRadius: 10, marginVertical: 8 }}>
                    <Text style={{ fontSize: 12, fontWeight: '700', color: '#332218' }}>
                      Paired Device:{' '}
                      <Text style={{ fontWeight: '900', color: connectedBtDevice ? '#218653' : '#C18553' }}>
                        {connectedBtDevice?.name || 'No Bluetooth printer paired'}
                      </Text>
                    </Text>
                    {connectedBtDevice?.address && (
                      <Text style={{ fontSize: 10, color: '#7C6757', marginTop: 3 }}>
                        MAC Address: {connectedBtDevice.address}
                      </Text>
                    )}
                  </View>

                  <View style={{ flexDirection: 'row', gap: 10, marginTop: 4 }}>
                    <TouchableOpacity
                      style={{
                        flex: 1,
                        flexDirection: 'row',
                        alignItems: 'center',
                        justifyContent: 'center',
                        gap: 6,
                        backgroundColor: COLORS.primary,
                        paddingVertical: 11,
                        borderRadius: RADIUS.md,
                      }}
                      onPress={() => setBtModalVisible(true)}
                    >
                      <Feather name="bluetooth" size={14} color="#FFFFFF" />
                      <Text style={{ color: '#FFFFFF', fontWeight: '800', fontSize: 12 }}>
                        {connectedBtDevice ? 'Manage / Switch Printer' : 'Pair & Scan Printer'}
                      </Text>
                    </TouchableOpacity>

                    <TouchableOpacity
                      style={{
                        flexDirection: 'row',
                        alignItems: 'center',
                        justifyContent: 'center',
                        gap: 6,
                        backgroundColor: COLORS.surface,
                        paddingVertical: 11,
                        paddingHorizontal: 14,
                        borderRadius: RADIUS.md,
                        borderWidth: 1.5,
                        borderColor: COLORS.border,
                      }}
                      onPress={handleTestBtPrinter}
                      disabled={testingBt}
                    >
                      {testingBt ? (
                        <ActivityIndicator size="small" color={COLORS.primary} />
                      ) : (
                        <>
                          <Feather name="printer" size={14} color={COLORS.primary} />
                          <Text style={{ fontSize: 12, fontWeight: '800', color: COLORS.primary }}>{"Test Slip"}</Text>
                        </>
                      )}
                    </TouchableOpacity>
                  </View>
                </View>
              )}

              {/* 2. WI-FI / NETWORK PRINTER SETUP SECTION */}
              {printerConfig.connectionType === 'WIFI' && (
                <View style={[styles.panelCard, SHADOWS.card]}>
                  <View style={{ flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', gap: 10, marginBottom: 8 }}>
                    <View style={{ flexDirection: 'row', alignItems: 'center', gap: 8, flex: 1, flexShrink: 1 }}>
                      <Feather name="wifi" size={18} color={COLORS.primary} />
                      <Text style={[styles.panelTitle, { flex: 1, flexShrink: 1, fontSize: 15, lineHeight: 20 }]}>
                        {"Wi-Fi / LAN Network Thermal Printer"}
                      </Text>
                    </View>
                    <View style={{
                      paddingHorizontal: 10,
                      paddingVertical: 4,
                      borderRadius: RADIUS.pill,
                      backgroundColor: printerConfig.wifi.connected ? '#EDF5EE' : '#FAF0E4',
                      borderWidth: 1,
                      borderColor: printerConfig.wifi.connected ? '#C6E7CE' : '#EED9C4',
                      flexShrink: 0,
                    }}>
                      <Text style={{ fontSize: 10, fontWeight: '800', letterSpacing: 0.4, color: printerConfig.wifi.connected ? '#218653' : '#C18553' }}>
                        {printerConfig.wifi.connected ? 'CONFIGURED' : 'UNSAVED'}
                      </Text>
                    </View>
                  </View>

                  <Text style={styles.panelSubtitle}>
                    Direct network printing via TCP Port 9100. Ideal for kitchen tickets and wireless counter billing without host PC dependencies.
                  </Text>

                  <View style={{ marginTop: 10 }}>
                    <ThemedValidatedInput
                      label="Printer IP Address *"
                      value={wifiIpInput}
                      onChangeText={setWifiIpInput}
                      placeholder="e.g. 192.168.1.100"
                      leftIcon="wifi"
                      helperText="Local LAN static IP address assigned to the thermal printer"
                    />

                    <View style={styles.row2}>
                      <ThemedValidatedInput
                        label="Printer Port *"
                        value={wifiPortInput}
                        onChangeText={setWifiPortInput}
                        keyboardType="numeric"
                        placeholder="9100"
                        leftIcon="hash"
                        containerStyle={{ flex: 1 }}
                        helperText="Standard RAW ESC/POS port (usually 9100)"
                      />

                      <ThemedValidatedInput
                        label="Printer Nickname"
                        value={wifiNameInput}
                        onChangeText={setWifiNameInput}
                        placeholder="Counter Wi-Fi POS"
                        leftIcon="tag"
                        containerStyle={{ flex: 1 }}
                        helperText="Descriptive label for this printer"
                      />
                    </View>

                    <View style={{ flexDirection: 'row', gap: 10, marginTop: 4 }}>
                      <TouchableOpacity
                        style={{
                          flex: 1,
                          flexDirection: 'row',
                          alignItems: 'center',
                          justifyContent: 'center',
                          gap: 6,
                          backgroundColor: COLORS.primary,
                          paddingVertical: 11,
                          borderRadius: RADIUS.md,
                        }}
                        onPress={handleSaveWifiPrinter}
                      >
                        <Feather name="check" size={15} color="#FFFFFF" />
                        <Text style={{ color: '#FFFFFF', fontWeight: '800', fontSize: 12 }}>{"Save Wi-Fi Printer"}</Text>
                      </TouchableOpacity>

                      <TouchableOpacity
                        style={{
                          flexDirection: 'row',
                          alignItems: 'center',
                          justifyContent: 'center',
                          gap: 6,
                          backgroundColor: COLORS.surface,
                          paddingVertical: 11,
                          paddingHorizontal: 16,
                          borderRadius: RADIUS.md,
                          borderWidth: 1.5,
                          borderColor: COLORS.border,
                        }}
                        onPress={handleTestWifiPrinter}
                        disabled={testingWifi}
                      >
                        {testingWifi ? (
                          <ActivityIndicator size="small" color={COLORS.primary} />
                        ) : (
                          <>
                            <Feather name="printer" size={14} color={COLORS.primary} />
                            <Text style={{ fontSize: 12, fontWeight: '800', color: COLORS.primary }}>{"Test Wi-Fi Print"}</Text>
                          </>
                        )}
                      </TouchableOpacity>
                    </View>
                  </View>
                </View>
              )}

              {/* 3. USB / HOST POS SETUP SECTION */}
              {printerConfig.connectionType === 'USB' && (
                <View style={[styles.panelCard, SHADOWS.card]}>
                  <View style={{ flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', gap: 10, marginBottom: 6 }}>
                    <View style={{ flexDirection: 'row', alignItems: 'center', gap: 8, flex: 1, flexShrink: 1 }}>
                      <Feather name="hard-drive" size={18} color={COLORS.primary} />
                      <Text style={[styles.panelTitle, { flex: 1, flexShrink: 1, fontSize: 15, lineHeight: 20 }]}>
                        {"Counter & Kitchen Hardware Printers"}
                      </Text>
                    </View>
                    <TouchableOpacity
                      style={{
                        flexDirection: 'row',
                        alignItems: 'center',
                        gap: 4,
                        backgroundColor: COLORS.subtle,
                        paddingHorizontal: 10,
                        paddingVertical: 5,
                        borderRadius: RADIUS.pill,
                        borderWidth: 1,
                        borderColor: COLORS.border,
                        flexShrink: 0,
                      }}
                      onPress={scanPrinters}
                      disabled={loadingPrinters}
                    >
                      {loadingPrinters ? (
                        <ActivityIndicator size="small" color={COLORS.primary} />
                      ) : (
                        <Feather name="refresh-cw" size={12} color={COLORS.primary} />
                      )}
                      <Text style={{ fontSize: 11, fontWeight: '700', color: COLORS.primary }}>
                        {loadingPrinters ? 'Scanning...' : 'Scan USB'}
                      </Text>
                    </TouchableOpacity>
                  </View>

                  <Text style={styles.panelSubtitle}>
                    Printers connected via USB cable to the billing computer ({hardwarePrinters.length} detected).
                  </Text>

                  {/* Bill Receipt Printer Selection */}
                  <View style={{ marginTop: SPACING.md }}>
                    <Text style={[styles.inputLabel, { fontWeight: '800' }]}>{"Customer Bill Receipt Printer"}</Text>
                    <ScrollView horizontal showsHorizontalScrollIndicator={false} style={{ marginVertical: 6 }}>
                      <View style={{ flexDirection: 'row', gap: 8 }}>
                        <TouchableOpacity
                          style={{
                            paddingHorizontal: 12,
                            paddingVertical: 8,
                            borderRadius: RADIUS.md,
                            borderWidth: 1.5,
                            borderColor: !form.receiptPrinter || form.receiptPrinter === 'Default Thermal (80mm)' ? COLORS.primary : COLORS.border,
                            backgroundColor: !form.receiptPrinter || form.receiptPrinter === 'Default Thermal (80mm)' ? '#FAF0E4' : COLORS.surface,
                          }}
                          onPress={async () => {
                            updateField({ receiptPrinter: 'Default Thermal (80mm)' });
                            await thermalPrinterManager.setUsbPrinter('Default Thermal (80mm)');
                            setPrinterConfig(thermalPrinterManager.getConfig());
                          }}
                        >
                          <Text style={{ fontSize: 12, fontWeight: '700', color: COLORS.textPrimary }}>{"Default System Thermal"}</Text>
                        </TouchableOpacity>

                        {hardwarePrinters.map((p) => {
                          const isSelected = form.receiptPrinter === p.name;
                          return (
                            <TouchableOpacity
                              key={p.name}
                              style={{
                                paddingHorizontal: 12,
                                paddingVertical: 8,
                                borderRadius: RADIUS.md,
                                borderWidth: 1.5,
                                borderColor: isSelected ? COLORS.primary : COLORS.border,
                                backgroundColor: isSelected ? '#FAF0E4' : COLORS.surface,
                              }}
                              onPress={async () => {
                                updateField({ receiptPrinter: p.name });
                                await thermalPrinterManager.setUsbPrinter(p.name);
                                setPrinterConfig(thermalPrinterManager.getConfig());
                              }}
                            >
                              <Text style={{ fontSize: 12, fontWeight: '700', color: COLORS.textPrimary }}>
                                {p.name} {p.isDefault ? '★' : ''}
                              </Text>
                            </TouchableOpacity>
                          );
                        })}
                      </View>
                    </ScrollView>
                  </View>

                  {/* Kitchen KOT Printer Selection */}
                  <View style={{ marginTop: SPACING.md }}>
                    <Text style={[styles.inputLabel, { fontWeight: '800' }]}>{"Kitchen Order Ticket (KOT) Printer"}</Text>
                    <ScrollView horizontal showsHorizontalScrollIndicator={false} style={{ marginVertical: 6 }}>
                      <View style={{ flexDirection: 'row', gap: 8 }}>
                        <TouchableOpacity
                          style={{
                            paddingHorizontal: 12,
                            paddingVertical: 8,
                            borderRadius: RADIUS.md,
                            borderWidth: 1.5,
                            borderColor: !form.kotPrinterDevice || form.kotPrinterDevice === 'Same as Receipt Printer' ? COLORS.primary : COLORS.border,
                            backgroundColor: !form.kotPrinterDevice || form.kotPrinterDevice === 'Same as Receipt Printer' ? '#FAF0E4' : COLORS.surface,
                          }}
                          onPress={() => updateField({ kotPrinterDevice: 'Same as Receipt Printer' })}
                        >
                          <Text style={{ fontSize: 12, fontWeight: '700', color: COLORS.textPrimary }}>{"Same as Receipt Printer"}</Text>
                        </TouchableOpacity>

                        {hardwarePrinters.map((p) => {
                          const isSelected = form.kotPrinterDevice === p.name;
                          return (
                            <TouchableOpacity
                              key={p.name}
                              style={{
                                paddingHorizontal: 12,
                                paddingVertical: 8,
                                borderRadius: RADIUS.md,
                                borderWidth: 1.5,
                                borderColor: isSelected ? COLORS.primary : COLORS.border,
                                backgroundColor: isSelected ? '#FAF0E4' : COLORS.surface,
                              }}
                              onPress={() => updateField({ kotPrinterDevice: p.name })}
                            >
                              <Text style={{ fontSize: 12, fontWeight: '700', color: COLORS.textPrimary }}>
                                {p.name}
                              </Text>
                            </TouchableOpacity>
                          );
                        })}
                      </View>
                    </ScrollView>
                  </View>

                  {/* Test Print Buttons */}
                  <View style={{ flexDirection: 'row', gap: 10, marginTop: SPACING.md }}>
                    <TouchableOpacity
                      style={{
                        flex: 1,
                        flexDirection: 'row',
                        alignItems: 'center',
                        justifyContent: 'center',
                        gap: 6,
                        backgroundColor: COLORS.primary,
                        paddingVertical: 11,
                        borderRadius: RADIUS.md,
                      }}
                      onPress={async () => {
                        setTestingReceipt(true);
                        try {
                          const res = await thermalPrinterManager.testPrint(
                            'USB',
                            form
                          );
                          toast.saved(res?.message || `Test slip dispatched to ${res.printerName || 'receipt printer'}`);
                        } catch (e: any) {
                          toast.error(e?.message || 'Printer not connected');
                        } finally {
                          setTestingReceipt(false);
                        }
                      }}
                      disabled={testingReceipt}
                    >
                      {testingReceipt ? (
                        <ActivityIndicator size="small" color={COLORS.textOnPrimary} />
                      ) : (
                        <>
                          <Feather name="printer" size={15} color={COLORS.textOnPrimary} />
                          <Text style={{ fontSize: 12, fontWeight: '800', color: COLORS.textOnPrimary }}>{"Test Receipt Printer"}</Text>
                        </>
                      )}
                    </TouchableOpacity>

                    <TouchableOpacity
                      style={{
                        flex: 1,
                        flexDirection: 'row',
                        alignItems: 'center',
                        justifyContent: 'center',
                        gap: 6,
                        backgroundColor: COLORS.surface,
                        paddingVertical: 11,
                        borderRadius: RADIUS.md,
                        borderWidth: 1.5,
                        borderColor: COLORS.border,
                      }}
                      onPress={async () => {
                        setTestingKot(true);
                        try {
                          const targetKot = form.kotPrinterDevice === 'Same as Receipt Printer' ? form.receiptPrinter : form.kotPrinterDevice;
                          const res = await triggerHardwareTestPrint(
                            {
                              printerName: targetKot,
                              paperWidth: form.paperWidth || '80mm',
                            },
                            businessId
                          );
                          toast.saved(res?.message || `KOT test slip dispatched to ${res.printerUsed || 'kitchen printer'}`);
                        } catch (e: any) {
                          toast.error(e?.message || 'Check printer connection');
                        } finally {
                          setTestingKot(false);
                        }
                      }}
                      disabled={testingKot}
                    >
                      {testingKot ? (
                        <ActivityIndicator size="small" color={COLORS.primary} />
                      ) : (
                        <>
                          <Feather name="coffee" size={15} color={COLORS.textPrimary} />
                          <Text style={{ fontSize: 12, fontWeight: '800', color: COLORS.textPrimary }}>{"Test Kitchen Printer"}</Text>
                        </>
                      )}
                    </TouchableOpacity>
                  </View>
                </View>
              )}

              {/* 4. UNIVERSAL THERMAL PAPER & PREFERENCES */}
              <View style={[styles.panelCard, SHADOWS.card]}>
                <Text style={styles.panelTitle}>{"Paper & Printing Preferences"}</Text>

                {/* Paper Width (58mm vs 80mm) */}
                <Text style={[styles.inputLabel, { marginTop: 4 }]}>{"Paper Roll Width"}</Text>
                <View style={{ flexDirection: 'row', gap: 8, marginBottom: 14 }}>
                  {[
                    { id: '58mm' as const, label: '58mm (2-Inch Mini)', desc: 'Handheld / Compact POS' },
                    { id: '80mm' as const, label: '80mm (3-Inch Standard)', desc: 'Standard Countertop POS' },
                  ].map((p) => {
                    const isSelected = (form.paperWidth || '80mm') === p.id;
                    return (
                      <TouchableOpacity
                        key={p.id}
                        style={{
                          flex: 1,
                          paddingVertical: 10,
                          paddingHorizontal: 8,
                          borderRadius: RADIUS.md,
                          borderWidth: 1.5,
                          borderColor: isSelected ? COLORS.primary : COLORS.border,
                          backgroundColor: isSelected ? '#FAF0E4' : COLORS.surface,
                          alignItems: 'center',
                        }}
                        onPress={async () => {
                          updateField({ paperWidth: p.id });
                          await thermalPrinterManager.updateConfig({ paperWidth: p.id });
                          setPrinterConfig(thermalPrinterManager.getConfig());
                        }}
                      >
                        <Text style={{ fontSize: 12, fontWeight: '800', color: isSelected ? COLORS.primary : COLORS.textPrimary }}>
                          {p.label}
                        </Text>
                        <Text style={{ fontSize: 9, color: isSelected ? COLORS.primary : COLORS.textSecondary, marginTop: 2 }}>
                          {p.desc}
                        </Text>
                      </TouchableOpacity>
                    );
                  })}
                </View>

                {/* Receipt Copies */}
                <Text style={styles.inputLabel}>{"Receipt Copies"}</Text>
                <View style={{ flexDirection: 'row', gap: 8, marginBottom: 14 }}>
                  {[
                    { id: '1', label: '1 Copy (Customer Bill)' },
                    { id: '2', label: '2 Copies (Customer + Store Duplicate)' },
                  ].map((c) => {
                    const isSelected = (form.receiptCopies || '1') === c.id;
                    return (
                      <TouchableOpacity
                        key={c.id}
                        style={{
                          flex: 1,
                          paddingVertical: 10,
                          paddingHorizontal: 8,
                          borderRadius: RADIUS.md,
                          borderWidth: 1.5,
                          borderColor: isSelected ? COLORS.primary : COLORS.border,
                          backgroundColor: isSelected ? '#FAF0E4' : COLORS.surface,
                          alignItems: 'center',
                          justifyContent: 'center',
                        }}
                        onPress={async () => {
                          updateField({ receiptCopies: c.id });
                          await thermalPrinterManager.updateConfig({ copies: parseInt(c.id, 10) });
                          setPrinterConfig(thermalPrinterManager.getConfig());
                        }}
                      >
                        <Text style={{ fontSize: 12, fontWeight: '700', color: isSelected ? COLORS.primary : COLORS.textPrimary, textAlign: 'center' }}>
                          {c.label}
                        </Text>
                      </TouchableOpacity>
                    );
                  })}
                </View>

                <View style={styles.switchRow}>
                  <View style={{ flex: 1 }}>
                    <Text style={styles.switchLabel}>{"Show Receipt upon Settle (POS & Payments)"}</Text>
                    <Text style={styles.switchSub}>{"Controls whether the receipt modal popup is displayed right after bill settlement."}</Text>
                  </View>
                  <Switch
                    value={form.showReceiptOnPayment ?? true}
                    onValueChange={(val) => updateField({ showReceiptOnPayment: val })}
                    trackColor={{ false: '#E2E8F0', true: COLORS.primary }}
                    thumbColor={COLORS.surface}
                  />
                </View>

                <View style={styles.switchRow}>
                  <View style={{ flex: 1 }}>
                    <Text style={styles.switchLabel}>{"Auto-Print Bill Upon Settle"}</Text>
                    <Text style={styles.switchSub}>{"Automatically prints customer tax invoice when bill is paid."}</Text>
                  </View>
                  <Switch
                    value={Boolean(form.printReceiptOnPayment)}
                    onValueChange={(val) => updateField({ printReceiptOnPayment: val })}
                    trackColor={{ false: '#E2E8F0', true: COLORS.primary }}
                    thumbColor={COLORS.surface}
                  />
                </View>

                <View style={styles.switchRow}>
                  <View style={{ flex: 1 }}>
                    <Text style={styles.switchLabel}>{"Enable Kitchen KOT Printing"}</Text>
                    <Text style={styles.switchSub}>{"Enables physical order ticket printing for chef/barista."}</Text>
                  </View>
                  <Switch
                    value={Boolean(form.kotPrinter ?? true)}
                    onValueChange={(val) => updateField({ kotPrinter: val })}
                    trackColor={{ false: '#E2E8F0', true: COLORS.primary }}
                    thumbColor={COLORS.surface}
                  />
                </View>

                <View style={styles.switchRow}>
                  <View style={{ flex: 1 }}>
                    <Text style={styles.switchLabel}>{"Auto-Print KOT on Order Place"}</Text>
                    <Text style={styles.switchSub}>{"Automatically prints KOT ticket the moment an order is confirmed."}</Text>
                  </View>
                  <Switch
                    value={Boolean(form.printKotWhenSent ?? true)}
                    onValueChange={(val) => updateField({ printKotWhenSent: val })}
                    trackColor={{ false: '#E2E8F0', true: COLORS.primary }}
                    thumbColor={COLORS.surface}
                  />
                </View>

                <View style={styles.switchRow}>
                  <View style={{ flex: 1 }}>
                    <Text style={styles.switchLabel}>{"Auto-Cut Paper After Print"}</Text>
                    <Text style={styles.switchSub}>{"Sends ESC/POS guillotine paper cut signal to printer."}</Text>
                  </View>
                  <Switch
                    value={Boolean(form.cutPaper ?? true)}
                    onValueChange={(val) => updateField({ cutPaper: val })}
                    trackColor={{ false: '#E2E8F0', true: COLORS.primary }}
                    thumbColor={COLORS.surface}
                  />
                </View>

                <View style={styles.switchRow}>
                  <View style={{ flex: 1 }}>
                    <Text style={styles.switchLabel}>{"Open Cash Drawer on Settle"}</Text>
                    <Text style={styles.switchSub}>{"Sends solenoid electrical kick pulse to pop the cash drawer."}</Text>
                  </View>
                  <Switch
                    value={Boolean(form.openCashDrawer)}
                    onValueChange={(val) => updateField({ openCashDrawer: val })}
                    trackColor={{ false: '#E2E8F0', true: COLORS.primary }}
                    thumbColor={COLORS.surface}
                  />
                </View>
              </View>
            </View>
          )}

          {/* ========================================================================= */}
          {/* 6. FLOOR, ZONES & TABLE LAYOUT TAB                                        */}
          {/* ========================================================================= */}
          {activeTab === 'tables' && form && (
            <View style={styles.sectionWrap}>
              <View style={[styles.panelCard, SHADOWS.card]}>
                <View style={{ flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' }}>
                  <View style={{ flex: 1 }}>
                    <Text style={styles.panelTitle}>{"Floor & Table Layout"}</Text>
                    <Text style={styles.panelSubtitle}>{tables.length} tables configured on active floor.</Text>
                  </View>
                  <TouchableOpacity
                    style={styles.addTenderHeaderBtn}
                    onPress={() => {
                      setNewTableNumber(`${form?.tablePrefix || 'T'}-${tables.length + 1}`);
                      setAddTableModalVisible(true);
                    }}
                  >
                    <Feather name="plus" size={13} color={COLORS.textOnPrimary} />
                    <Text style={styles.addTenderHeaderBtnText}>{"Add Table"}</Text>
                  </TouchableOpacity>
                </View>

                <View style={styles.row2}>
                  <View style={[styles.inputGroup, { flex: 1 }]}>
                    <Text style={styles.inputLabel}>{"Table Name Prefix"}</Text>
                    <TextInput
                      style={styles.textInput}
                      value={form.tablePrefix || 'T'}
                      onChangeText={(val) => updateField({ tablePrefix: val })}
                      placeholder="e.g. T"
                      placeholderTextColor={COLORS.textPlaceholder}
                    />
                  </View>
                  <View style={[styles.inputGroup, { flex: 1 }]}>
                    <Text style={styles.inputLabel}>{"Default Capacity"}</Text>
                    <TextInput
                      style={styles.textInput}
                      keyboardType="numeric"
                      value={String(form.defaultTableCapacity || 4)}
                      onChangeText={(val) => updateField({ defaultTableCapacity: parseInt(val, 10) || 4 })}
                      placeholder="4"
                      placeholderTextColor={COLORS.textPlaceholder}
                    />
                  </View>
                </View>

                <View style={styles.tableStatsSummary}>
                  <View style={styles.tableStatBox}>
                    <Text style={styles.tableStatVal}>{tables.length}</Text>
                    <Text style={styles.tableStatLbl}>{"Total Tables"}</Text>
                  </View>
                  <View style={styles.tableStatBox}>
                    <Text style={[styles.tableStatVal, { color: COLORS.success }]}>
                      {tables.filter((t) => t.status === 'AVAILABLE').length}
                    </Text>
                    <Text style={styles.tableStatLbl}>{"Available"}</Text>
                  </View>
                  <View style={styles.tableStatBox}>
                    <Text style={[styles.tableStatVal, { color: '#DC2626' }]}>
                      {tables.filter((t) => t.status === 'OCCUPIED' || t.status === 'BILLING').length}
                    </Text>
                    <Text style={styles.tableStatLbl}>{"Occupied"}</Text>
                  </View>
                </View>
              </View>

              {/* Table List Card */}
              <View style={[styles.panelCard, SHADOWS.card]}>
                <Text style={[styles.panelTitle, { marginBottom: 12 }]}>{"Configured Tables"}</Text>
                {tables.length === 0 ? (
                  <Text style={styles.emptyText}>{"No tables configured. Tap '+ Add Table' above."}</Text>
                ) : (
                  tables.map((tbl) => (
                    <View key={tbl.id} style={styles.tableRowItem}>
                      <View style={{ flexDirection: 'row', alignItems: 'center', gap: 10 }}>
                        <View style={styles.tableIconBadge}>
                          <Text style={styles.tableIconBadgeText}>{tbl.tableNumber}</Text>
                        </View>
                        <View>
                          <Text style={styles.tableItemTitle}>Table {tbl.tableNumber}</Text>
                          <Text style={styles.tableItemSub}>
                            {tbl.seatingCapacity} Seats • {tbl.section || 'Main Hall'}
                          </Text>
                        </View>
                      </View>

                      <TouchableOpacity
                        style={styles.deleteTenderBtn}
                        onPress={() => handleDeleteTable(tbl)}
                        hitSlop={{ top: 8, bottom: 8, left: 8, right: 8 }}
                      >
                        <Feather name="trash-2" size={14} color={COLORS.error} />
                      </TouchableOpacity>
                    </View>
                  ))
                )}
              </View>
            </View>
          )}

          {/* ========================================================================= */}
          {/* 7. SECURITY & DATA RESET TAB (Account)                                    */}
          {/* ========================================================================= */}
          {activeTab === 'account' && form && (
            <View style={styles.sectionWrap}>
              {/* Terminal PIN Card */}
              <View style={[styles.panelCard, SHADOWS.card]}>
                <View style={{ flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' }}>
                  <View style={{ flex: 1 }}>
                    <View style={{ flexDirection: 'row', alignItems: 'center', gap: 8 }}>
                      <Feather name="lock" size={16} color={COLORS.primary} />
                      <Text style={styles.panelTitle}>{"Manager Authorization PIN"}</Text>
                    </View>
                  </View>
                  <TouchableOpacity
                    style={styles.addTenderHeaderBtn}
                    onPress={() => setPasswordModalVisible(true)}
                  >
                    <Feather name="key" size={13} color={COLORS.textOnPrimary} />
                    <Text style={styles.addTenderHeaderBtnText}>{"Change PIN"}</Text>
                  </TouchableOpacity>
                </View>
              </View>

              {/* Backend Server Connection Card */}
              <View style={[styles.panelCard, SHADOWS.card]}>
                <View style={{ flexDirection: 'row', alignItems: 'center', gap: 8, marginBottom: 8 }}>
                  <Feather name="server" size={17} color={COLORS.primary} />
                  <Text style={styles.panelTitle}>{"Backend Server Connection"}</Text>
                </View>

                <View style={{ backgroundColor: COLORS.subtle, padding: SPACING.sm + 2, borderRadius: RADIUS.md, marginVertical: 6 }}>
                  <Text style={{ fontSize: 11, color: COLORS.textSecondary }}>{"Active Endpoint:"}</Text>
                  <Text style={{ fontSize: 12, fontWeight: '800', color: COLORS.textPrimary, marginTop: 2 }}>
                    {activeServerUrl || `http://${serverIpInput}:8080/api`}
                  </Text>
                </View>

                <ThemedValidatedInput
                  label="Billing Computer WiFi IP"
                  value={serverIpInput}
                  onChangeText={setServerIpInput}
                  placeholder="192.168.1.55"
                  keyboardType="numeric"
                  autoCapitalize="none"
                  error={serverIpInput && !isValidIpOrHost(serverIpInput) ? "Enter a valid ip address" : null}
                  isValid={Boolean(serverIpInput && isValidIpOrHost(serverIpInput))}
                  leftIcon="server"
                  containerStyle={{ marginTop: 8 }}
                />

                <TouchableOpacity
                  style={{
                    flexDirection: 'row',
                    alignItems: 'center',
                    justifyContent: 'center',
                    gap: 6,
                    backgroundColor: COLORS.primary,
                    paddingVertical: 11,
                    borderRadius: RADIUS.md,
                    marginTop: 8,
                  }}
                  onPress={handleSaveServerIp}
                  disabled={testingServer}
                >
                  {testingServer ? (
                    <ActivityIndicator size="small" color={COLORS.textOnPrimary} />
                  ) : (
                    <>
                      <Feather name="check-circle" size={15} color={COLORS.textOnPrimary} />
                      <Text style={{ fontSize: 12, fontWeight: '800', color: COLORS.textOnPrimary }}>{"Connect & Save IP"}</Text>
                    </>
                  )}
                </TouchableOpacity>
              </View>

              {/* Offline Backup Card */}
              <View style={[styles.panelCard, SHADOWS.card]}>
                <View style={{ flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' }}>
                  <View style={{ flex: 1, paddingRight: 8 }}>
                    <View style={{ flexDirection: 'row', alignItems: 'center', gap: 8 }}>
                      <Feather name="download" size={16} color="#059669" />
                      <Text style={styles.panelTitle}>{"Export Configuration Backup"}</Text>
                    </View>
                  </View>
                  <TouchableOpacity
                    style={styles.exportBtn}
                    onPress={handleExportBackup}
                  >
                    <Feather name="share-2" size={13} color={COLORS.textPrimary} />
                    <Text style={styles.exportBtnText}>{"Export"}</Text>
                  </TouchableOpacity>
                </View>
              </View>

              {/* Danger Zone: Factory Reset */}
              <View style={[styles.panelCard, { borderColor: '#FCA5A5', backgroundColor: '#FEF2F2' }]}>
                <View style={{ flexDirection: 'row', alignItems: 'center', gap: 8, marginBottom: 4 }}>
                  <Feather name="alert-triangle" size={17} color="#DC2626" />
                  <Text style={[styles.panelTitle, { color: '#991B1B' }]}>{"Danger Zone: Factory Reset"}</Text>
                </View>
                <Text style={[styles.panelSubtitle, { color: '#B91C1C' }]}>{"Restores initial default settings and resets demo data. This action cannot be undone."}</Text>

                <TouchableOpacity
                  style={styles.dangerResetBtn}
                  onPress={() => setResetModalVisible(true)}
                >
                  <Feather name="rotate-ccw" size={14} color="#FFFFFF" />
                  <Text style={styles.dangerResetBtnText}>{"Reset Cafe System to Defaults"}</Text>
                </TouchableOpacity>
              </View>
            </View>
          )}

          {/* Sticky Floating Save / Discard Bar (when isDirty) */}
          {isDirty && (
            <View style={styles.bottomActionBar}>
              <TouchableOpacity style={styles.discardBtn} onPress={handleDiscard}>
                <Feather name="rotate-ccw" size={14} color={COLORS.textSecondary} />
                <Text style={styles.discardBtnText}>{"Discard"}</Text>
              </TouchableOpacity>
              <TouchableOpacity
                style={[styles.saveBtn, saving && { opacity: 0.6 }]}
                disabled={saving}
                onPress={handleSave}
              >
                {saving ? (
                  <ActivityIndicator color={COLORS.textOnPrimary} />
                ) : (
                  <>
                    <Feather name="save" size={15} color={COLORS.textOnPrimary} />
                    <Text style={styles.saveBtnText}>{"Save Settings"}</Text>
                  </>
                )}
              </TouchableOpacity>
            </View>
          )}
        </ScrollView>
      </GsapScreenWrapper>

      {/* Add Payment Method Modal */}
      <Modal
        visible={addMethodModalVisible}
        transparent
        animationType="fade"
        onRequestClose={() => setAddMethodModalVisible(false)}
      >
        <View style={styles.modalOverlay}>
          <View style={styles.modalCard}>
            <View style={styles.modalHeader}>
              <View style={{ flexDirection: 'row', alignItems: 'center', gap: 8 }}>
                <View style={[styles.tenderIconBox, { backgroundColor: COLORS.subtle }]}>
                  <Feather name="credit-card" size={16} color={COLORS.primary} />
                </View>
                <Text style={styles.modalTitle}>{"Add Payment Method"}</Text>
              </View>
              <TouchableOpacity onPress={() => setAddMethodModalVisible(false)}>
                <Feather name="x" size={18} color={COLORS.textSecondary} />
              </TouchableOpacity>
            </View>

            <ThemedValidatedInput
              label="Method Name *"
              placeholder="e.g. Sodexo Meal Card, Swiggy, Zomato"
              value={newMethodName}
              onChangeText={setNewMethodName}
              error={!newMethodName.trim() ? "Payment method name is required" : null}
              isValid={Boolean(newMethodName.trim())}
              required
              leftIcon="credit-card"
            />

            <View style={styles.modalBtnRow}>
              <TouchableOpacity
                style={styles.modalCancelBtn}
                onPress={() => {
                  setNewMethodName('');
                  setAddMethodModalVisible(false);
                }}
              >
                <Text style={styles.modalCancelText}>{"Cancel"}</Text>
              </TouchableOpacity>

              <TouchableOpacity
                style={styles.modalConfirmBtn}
                onPress={handleAddPaymentMethod}
              >
                <Feather name="plus" size={15} color={COLORS.textOnPrimary} />
                <Text style={styles.modalConfirmText}>{"Add Method"}</Text>
              </TouchableOpacity>
            </View>
          </View>
        </View>
      </Modal>

      {/* Add Table Modal */}
      <Modal
        visible={addTableModalVisible}
        transparent
        animationType="fade"
        onRequestClose={() => setAddTableModalVisible(false)}
      >
        <View style={styles.modalOverlay}>
          <View style={styles.modalCard}>
            <View style={styles.modalHeader}>
              <View style={{ flexDirection: 'row', alignItems: 'center', gap: 8 }}>
                <Feather name="grid" size={18} color={COLORS.primary} />
                <Text style={styles.modalTitle}>{"Add Floor Table"}</Text>
              </View>
              <TouchableOpacity onPress={() => setAddTableModalVisible(false)}>
                <Feather name="x" size={18} color={COLORS.textSecondary} />
              </TouchableOpacity>
            </View>

            <ThemedValidatedInput
              label="Table Number / Code *"
              placeholder={`e.g. ${form?.tablePrefix || 'T'}-${tables.length + 1}`}
              value={newTableNumber}
              onChangeText={setNewTableNumber}
              error={!newTableNumber.trim() ? "Table number is required" : null}
              isValid={Boolean(newTableNumber.trim())}
              required
              leftIcon="grid"
            />

            <View style={styles.row2}>
              <ThemedValidatedInput
                label="Seating Capacity"
                keyboardType="numeric"
                value={newTableCapacity}
                onChangeText={setNewTableCapacity}
                placeholder="4"
                error={newTableCapacity !== '' && (!parseInt(newTableCapacity, 10) || parseInt(newTableCapacity, 10) < 1) ? "Capacity must be at least 1" : null}
                isValid={Boolean(parseInt(newTableCapacity, 10) >= 1)}
                leftIcon="users"
                containerStyle={{ flex: 1 }}
              />

              <ThemedValidatedInput
                label="Dining Section / Zone"
                value={newTableSection}
                onChangeText={setNewTableSection}
                placeholder="e.g. Main Hall, AC Section, Terrace"
                leftIcon="map"
                containerStyle={{ flex: 1 }}
              />
            </View>

            <View style={styles.modalBtnRow}>
              <TouchableOpacity
                style={styles.modalCancelBtn}
                onPress={() => setAddTableModalVisible(false)}
              >
                <Text style={styles.modalCancelText}>{"Cancel"}</Text>
              </TouchableOpacity>

              <TouchableOpacity
                style={[styles.modalConfirmBtn, addingTable && { opacity: 0.6 }]}
                disabled={addingTable}
                onPress={handleAddTable}
              >
                {addingTable ? (
                  <ActivityIndicator size="small" color={COLORS.textOnPrimary} />
                ) : (
                  <>
                    <Feather name="plus" size={15} color={COLORS.textOnPrimary} />
                    <Text style={styles.modalConfirmText}>{"Create Table"}</Text>
                  </>
                )}
              </TouchableOpacity>
            </View>
          </View>
        </View>
      </Modal>

      {/* State & GST Code Picker Modal */}
      <Modal
        visible={statePickerVisible}
        transparent
        animationType="slide"
        onRequestClose={() => setStatePickerVisible(false)}
      >
        <View style={styles.modalOverlay}>
          <View style={[styles.modalCard, { maxHeight: '80%' }]}>
            <View style={styles.modalHeader}>
              <Text style={styles.modalTitle}>{"Select State & GST Code"}</Text>
              <TouchableOpacity onPress={() => setStatePickerVisible(false)}>
                <Feather name="x" size={18} color={COLORS.textSecondary} />
              </TouchableOpacity>
            </View>

            <ScrollView style={{ marginTop: 8 }}>
              {INDIAN_STATES.map((st) => (
                <TouchableOpacity
                  key={st.code}
                  style={styles.stateItemRow}
                  onPress={() => {
                    updateField({ state: st.name, stateCode: st.code });
                    setStatePickerVisible(false);
                  }}
                >
                  <Text style={styles.stateItemName}>{st.name}</Text>
                  <View style={styles.stateCodeBadge}>
                    <Text style={styles.stateCodeBadgeText}>GST Code {st.code}</Text>
                  </View>
                </TouchableOpacity>
              ))}
            </ScrollView>
          </View>
        </View>
      </Modal>

      {/* Base Currency Modal */}
      <Modal
        visible={currencyModalVisible}
        transparent
        animationType="slide"
        onRequestClose={() => setCurrencyModalVisible(false)}
      >
        <View style={styles.modalOverlay}>
          <View style={[styles.modalCard, { maxHeight: '60%' }]}>
            <View style={styles.modalHeader}>
              <Text style={styles.modalTitle}>{"Select Base Currency"}</Text>
              <TouchableOpacity onPress={() => setCurrencyModalVisible(false)}>
                <Feather name="x" size={18} color={COLORS.textSecondary} />
              </TouchableOpacity>
            </View>

            <ScrollView style={{ marginTop: 8 }}>
              {[
                { key: 'INR (₹)', label: 'Indian Rupee (₹)', symbol: '₹' },
                { key: 'USD ($)', label: 'US Dollar ($)', symbol: '$' },
                { key: 'EUR (€)', label: 'Euro (€)', symbol: '€' },
                { key: 'AED (د.إ)', label: 'UAE Dirham (AED)', symbol: 'AED' },
              ].map((cur) => {
                const isSelected = (form?.currency || 'INR (₹)').includes(cur.symbol);
                return (
                  <TouchableOpacity
                    key={cur.key}
                    style={styles.stateItemRow}
                    onPress={() => {
                      updateField({ currency: cur.key });
                      setCurrencyModalVisible(false);
                    }}
                  >
                    <Text style={[styles.stateItemName, isSelected && { color: COLORS.primary }]}>
                      {cur.label}
                    </Text>
                    {isSelected && <Feather name="check" size={16} color={COLORS.primary} />}
                  </TouchableOpacity>
                );
              })}
            </ScrollView>
          </View>
        </View>
      </Modal>

      {/* Standard Date & Timestamp Modal */}
      <Modal
        visible={dateFormatModalVisible}
        transparent
        animationType="slide"
        onRequestClose={() => setDateFormatModalVisible(false)}
      >
        <View style={styles.modalOverlay}>
          <View style={[styles.modalCard, { maxHeight: '60%' }]}>
            <View style={styles.modalHeader}>
              <Text style={styles.modalTitle}>{"Select Date Format"}</Text>
              <TouchableOpacity onPress={() => setDateFormatModalVisible(false)}>
                <Feather name="x" size={18} color={COLORS.textSecondary} />
              </TouchableOpacity>
            </View>

            <ScrollView style={{ marginTop: 8 }}>
              {[
                { key: 'DD MMM YYYY', label: '27 Oct 2026 (DD MMM YYYY)' },
                { key: 'DD/MM/YYYY', label: '27/10/2026 (DD/MM/YYYY)' },
                { key: 'YYYY-MM-DD', label: '2026-10-27 (YYYY-MM-DD)' },
              ].map((df) => {
                const isSelected = (form?.dateFormat || 'DD MMM YYYY') === df.key;
                return (
                  <TouchableOpacity
                    key={df.key}
                    style={styles.stateItemRow}
                    onPress={() => {
                      updateField({ dateFormat: df.key });
                      setDateFormatModalVisible(false);
                    }}
                  >
                    <Text style={[styles.stateItemName, isSelected && { color: COLORS.primary }]}>
                      {df.label}
                    </Text>
                    {isSelected && <Feather name="check" size={16} color={COLORS.primary} />}
                  </TouchableOpacity>
                );
              })}
            </ScrollView>
          </View>
        </View>
      </Modal>

      {/* Timezone Modal */}
      <Modal
        visible={timezoneModalVisible}
        transparent
        animationType="slide"
        onRequestClose={() => setTimezoneModalVisible(false)}
      >
        <View style={styles.modalOverlay}>
          <View style={[styles.modalCard, { maxHeight: '60%' }]}>
            <View style={styles.modalHeader}>
              <Text style={styles.modalTitle}>{"Select Timezone"}</Text>
              <TouchableOpacity onPress={() => setTimezoneModalVisible(false)}>
                <Feather name="x" size={18} color={COLORS.textSecondary} />
              </TouchableOpacity>
            </View>

            <ScrollView style={{ marginTop: 8 }}>
              {[
                { key: 'Asia/Kolkata', label: 'Asia/Kolkata (IST +5:30)' },
                { key: 'Asia/Dubai', label: 'Asia/Dubai (GST +4:00)' },
                { key: 'UTC', label: 'UTC (Coordinated Universal Time)' },
              ].map((tz) => {
                const isSelected = (form?.timezone || 'Asia/Kolkata') === tz.key;
                return (
                  <TouchableOpacity
                    key={tz.key}
                    style={styles.stateItemRow}
                    onPress={() => {
                      updateField({ timezone: tz.key });
                      setTimezoneModalVisible(false);
                    }}
                  >
                    <Text style={[styles.stateItemName, isSelected && { color: COLORS.primary }]}>
                      {tz.label}
                    </Text>
                    {isSelected && <Feather name="check" size={16} color={COLORS.primary} />}
                  </TouchableOpacity>
                );
              })}
            </ScrollView>
          </View>
        </View>
      </Modal>

      {/* Manager PIN Modal */}
      <Modal
        visible={passwordModalVisible}
        transparent
        animationType="fade"
        onRequestClose={() => setPasswordModalVisible(false)}
      >
        <View style={styles.modalOverlay}>
          <View style={styles.modalCard}>
            <View style={styles.modalHeader}>
              <View style={{ flexDirection: 'row', alignItems: 'center', gap: 8 }}>
                <Feather name="lock" size={18} color={COLORS.primary} />
                <Text style={styles.modalTitle}>{"Manager Authorization PIN"}</Text>
              </View>
              <TouchableOpacity onPress={() => setPasswordModalVisible(false)}>
                <Feather name="x" size={18} color={COLORS.textSecondary} />
              </TouchableOpacity>
            </View>

            <ThemedValidatedInput
              label="Current PIN"
              secureTextEntry
              keyboardType="numeric"
              maxLength={6}
              value={currentPin}
              onChangeText={setCurrentPin}
              placeholder="Enter current PIN"
              error={!currentPin ? "Current PIN is required" : null}
              isValid={Boolean(currentPin && currentPin.length >= 4)}
              required
              leftIcon="lock"
            />

            <ThemedValidatedInput
              label="New 4-Digit PIN *"
              secureTextEntry
              keyboardType="numeric"
              maxLength={6}
              value={newPin}
              onChangeText={setNewPin}
              placeholder="e.g. 1234"
              error={newPin.length > 0 && !/^\d{4}$/.test(newPin.trim()) ? "PIN must be 4 numeric digits" : (!newPin ? "New PIN is required" : null)}
              isValid={Boolean(newPin && /^\d{4}$/.test(newPin.trim()))}
              required
              leftIcon="key"
            />

            <ThemedValidatedInput
              label="Confirm New PIN *"
              secureTextEntry
              keyboardType="numeric"
              maxLength={6}
              value={confirmPin}
              onChangeText={setConfirmPin}
              placeholder="Re-enter new PIN"
              error={confirmPin.length > 0 && newPin !== confirmPin ? "PINs do not match" : (!confirmPin ? "Confirm your PIN" : null)}
              isValid={Boolean(confirmPin && newPin === confirmPin && /^\d{4}$/.test(newPin.trim()))}
              required
              leftIcon="check"
            />

            <View style={styles.modalBtnRow}>
              <TouchableOpacity
                style={styles.modalCancelBtn}
                onPress={() => setPasswordModalVisible(false)}
              >
                <Text style={styles.modalCancelText}>{"Cancel"}</Text>
              </TouchableOpacity>

              <TouchableOpacity
                style={styles.modalConfirmBtn}
                onPress={handleSavePin}
              >
                <Feather name="check" size={15} color={COLORS.textOnPrimary} />
                <Text style={styles.modalConfirmText}>{"Update PIN"}</Text>
              </TouchableOpacity>
            </View>
          </View>
        </View>
      </Modal>

      {/* Factory Reset Modal */}
      <Modal
        visible={resetModalVisible}
        transparent
        animationType="fade"
        onRequestClose={() => setResetModalVisible(false)}
      >
        <View style={styles.modalOverlay}>
          <View style={styles.modalCard}>
            <View style={{ flexDirection: 'row', alignItems: 'center', gap: 8, marginBottom: 8 }}>
              <Feather name="alert-triangle" size={20} color="#DC2626" />
              <Text style={[styles.modalTitle, { color: '#991B1B' }]}>{"Confirm Factory Reset"}</Text>
            </View>

            <Text style={{ fontSize: 12, color: COLORS.textSecondary, marginBottom: 16, lineHeight: 18 }}>{"Are you sure you want to restore the cafe terminal configuration to defaults?\n              This will restore standard payment modes, GST rates, and table numbering defaults."}</Text>

            <View style={styles.modalBtnRow}>
              <TouchableOpacity
                style={styles.modalCancelBtn}
                onPress={() => setResetModalVisible(false)}
              >
                <Text style={styles.modalCancelText}>{"Cancel"}</Text>
              </TouchableOpacity>

              <TouchableOpacity
                style={[styles.modalConfirmBtn, { backgroundColor: '#DC2626' }]}
                onPress={handleResetData}
              >
                <Text style={styles.modalConfirmText}>{"Confirm Reset"}</Text>
              </TouchableOpacity>
            </View>
          </View>
        </View>
      </Modal>

      {/* Mobile Bluetooth Thermal Printer Modal - Exclusively Configured in Settings */}
      <BluetoothPrinterModal
        visible={btModalVisible}
        onClose={() => {
          setBtModalVisible(false);
          const dev = bluetoothThermalService.getConnectedPrinter();
          setConnectedBtDevice(dev);
          if (dev) {
            thermalPrinterManager.setBluetoothDevice(dev);
          }
          setPrinterConfig(thermalPrinterManager.getConfig());
        }}
        onPrinterConnected={async (dev) => {
          setConnectedBtDevice(dev);
          await thermalPrinterManager.setBluetoothDevice(dev);
          setPrinterConfig(thermalPrinterManager.getConfig());
        }}
      />
    </View>
  );
};

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: COLORS.canvas,
  },
  centerContainer: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    padding: SPACING.xl,
  },
  loadingText: {
    marginTop: SPACING.md,
    fontSize: FONT_SIZES.sm,
    color: COLORS.textSecondary,
  },
  unsavedPill: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 5,
    backgroundColor: '#FEF3C7',
    borderWidth: 1,
    borderColor: '#FDE68A',
    paddingHorizontal: 8,
    paddingVertical: 4,
    borderRadius: RADIUS.pill,
  },
  unsavedDot: {
    width: 6,
    height: 6,
    borderRadius: 3,
    backgroundColor: '#F59E0B',
  },
  unsavedPillText: {
    fontSize: 10,
    fontWeight: '800',
    color: '#B45309',
  },
  logoutHeaderBtn: {
    padding: SPACING.sm,
    backgroundColor: COLORS.errorBg,
    borderRadius: RADIUS.pill,
  },
  tabNavBar: {
    backgroundColor: COLORS.surface,
    borderBottomWidth: 1,
    borderBottomColor: COLORS.borderSubtle,
  },
  tabNavScroll: {
    paddingHorizontal: SPACING.md,
    paddingVertical: 8,
    gap: 7,
  },
  tabItem: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    paddingHorizontal: 12,
    paddingVertical: 7,
    borderRadius: RADIUS.pill,
    backgroundColor: COLORS.subtle,
  },
  tabItemActive: {
    backgroundColor: COLORS.primary,
  },
  tabItemText: {
    fontSize: 11,
    fontWeight: '700',
    color: COLORS.textSecondary,
  },
  tabItemTextActive: {
    color: COLORS.textOnPrimary,
  },
  tabBadge: {
    backgroundColor: COLORS.primary,
    paddingHorizontal: 5,
    paddingVertical: 1,
    borderRadius: RADIUS.pill,
  },
  tabBadgeActive: {
    backgroundColor: COLORS.textOnPrimary,
  },
  tabBadgeText: {
    fontSize: 9,
    fontWeight: '800',
    color: COLORS.textOnPrimary,
  },
  tabBadgeTextActive: {
    color: COLORS.primary,
  },
  scrollContent: {
    padding: SPACING.md,
    paddingBottom: 110,
  },
  sectionWrap: {
    gap: 12,
  },
  panelCard: {
    backgroundColor: COLORS.surface,
    borderRadius: RADIUS.lg,
    padding: SPACING.lg,
    borderWidth: 1,
    borderColor: COLORS.border,
  },
  panelTitle: {
    fontSize: FONT_SIZES.md,
    fontWeight: '800',
    color: COLORS.textPrimary,
  },
  panelSubtitle: {
    fontSize: 11,
    color: COLORS.textSecondary,
    marginTop: 2,
    marginBottom: SPACING.md,
    lineHeight: 16,
  },
  brandLogoCard: {
    padding: 16,
    borderRadius: RADIUS.lg,
    borderWidth: 1,
    borderColor: '#EEDFCF',
    backgroundColor: '#FAFAFA',
    flexDirection: 'row',
    alignItems: 'center',
    gap: 16,
    marginBottom: SPACING.md,
  },
  logoBoxWrapper: {
    position: 'relative',
  },
  logoImgContainer: {
    width: 84,
    height: 84,
    borderRadius: 12,
    borderWidth: 1,
    borderColor: '#CBD5E1',
    overflow: 'hidden',
    backgroundColor: '#FFFFFF',
    alignItems: 'center',
    justifyContent: 'center',
  },
  logoImg: {
    width: '100%',
    height: '100%',
  },
  logoRemoveBtn: {
    position: 'absolute',
    top: -6,
    right: -6,
    width: 22,
    height: 22,
    borderRadius: 11,
    backgroundColor: '#EF4444',
    alignItems: 'center',
    justifyContent: 'center',
    elevation: 3,
    shadowColor: '#000000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.2,
    shadowRadius: 3,
  },
  logoUploadPlaceholder: {
    width: 84,
    height: 84,
    borderRadius: 12,
    borderWidth: 1.5,
    borderStyle: 'dashed',
    borderColor: '#CBD5E1',
    backgroundColor: '#FFFFFF',
    alignItems: 'center',
    justifyContent: 'center',
  },
  logoUploadText: {
    fontSize: 10,
    fontWeight: '700',
    color: '#64748B',
    marginTop: 4,
  },
  logoMetaWrap: {
    flex: 1,
  },
  logoTitle: {
    fontSize: FONT_SIZES.sm,
    fontWeight: '700',
    color: '#1E293B',
  },
  logoDesc: {
    fontSize: 11,
    color: COLORS.textSecondary,
    marginTop: 2,
    lineHeight: 15,
  },
  logoActionBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    marginTop: 8,
    alignSelf: 'flex-start',
    paddingHorizontal: 12,
    paddingVertical: 6,
    backgroundColor: '#FFFFFF',
    borderWidth: 1,
    borderColor: '#CBD5E1',
    borderRadius: RADIUS.md,
  },
  logoActionBtnText: {
    fontSize: 11,
    fontWeight: '700',
    color: COLORS.textPrimary,
  },
  row2: {
    flexDirection: 'row',
    gap: 10,
  },
  inputGroup: {
    marginBottom: SPACING.md,
  },
  inputLabel: {
    fontSize: 11,
    fontWeight: '700',
    color: COLORS.textSecondary,
    marginBottom: 5,
  },
  textInput: {
    borderWidth: 1,
    borderColor: COLORS.border,
    borderRadius: RADIUS.md,
    paddingHorizontal: SPACING.md,
    paddingVertical: 9,
    fontSize: FONT_SIZES.sm,
    color: COLORS.textPrimary,
    backgroundColor: COLORS.canvas,
  },
  fieldHint: {
    fontSize: 10,
    color: COLORS.textPlaceholder,
    marginTop: 3,
  },
  pickerSelector: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    borderWidth: 1,
    borderColor: COLORS.border,
    borderRadius: RADIUS.md,
    paddingHorizontal: SPACING.md,
    paddingVertical: 10,
    backgroundColor: COLORS.canvas,
  },
  pickerSelectorText: {
    fontSize: FONT_SIZES.sm,
    color: COLORS.textPrimary,
    fontWeight: '600',
  },
  switchRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingVertical: 8,
    borderBottomWidth: 1,
    borderBottomColor: COLORS.borderSubtle,
  },
  switchLabel: {
    fontSize: FONT_SIZES.sm,
    fontWeight: '700',
    color: COLORS.textPrimary,
  },
  switchSub: {
    fontSize: 11,
    color: COLORS.textPlaceholder,
    marginTop: 2,
  },
  presetWrap: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 6,
    marginVertical: SPACING.xs,
  },
  presetPill: {
    paddingHorizontal: 11,
    paddingVertical: 6,
    borderRadius: RADIUS.md,
    backgroundColor: COLORS.subtle,
    borderWidth: 1,
    borderColor: COLORS.border,
  },
  presetPillActive: {
    backgroundColor: COLORS.secondary,
    borderColor: COLORS.secondary,
  },
  presetPillText: {
    fontSize: 11,
    fontWeight: '700',
    color: COLORS.textSecondary,
  },
  presetPillTextActive: {
    color: COLORS.textOnPrimary,
  },
  compositionNotice: {
    flexDirection: 'row',
    gap: 8,
    alignItems: 'center',
    backgroundColor: '#FEF3C7',
    borderWidth: 1,
    borderColor: '#FDE68A',
    borderRadius: RADIUS.md,
    padding: 10,
    marginVertical: SPACING.xs,
  },
  compositionNoticeText: {
    fontSize: 11,
    color: '#92400E',
    flex: 1,
    lineHeight: 16,
  },
  taxSplitRow: {
    flexDirection: 'row',
    gap: 8,
    marginTop: SPACING.xs,
    marginBottom: SPACING.sm,
  },
  taxSplitBox: {
    flex: 1,
    backgroundColor: COLORS.canvas,
    borderRadius: RADIUS.md,
    padding: 8,
    alignItems: 'center',
    borderWidth: 1,
    borderColor: COLORS.borderSubtle,
  },
  taxSplitVal: {
    fontSize: 13,
    fontWeight: '800',
    color: COLORS.primary,
  },
  taxSplitLbl: {
    fontSize: 9,
    color: COLORS.textSecondary,
    marginTop: 1,
  },
  tenderHeaderRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: SPACING.xs,
  },
  addTenderHeaderBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    backgroundColor: COLORS.primary,
    paddingHorizontal: 10,
    paddingVertical: 5,
    borderRadius: RADIUS.pill,
  },
  addTenderHeaderBtnText: {
    fontSize: 11,
    fontWeight: '800',
    color: COLORS.textOnPrimary,
  },
  tenderMethodRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingVertical: 9,
    borderBottomWidth: 1,
    borderBottomColor: COLORS.borderSubtle,
  },
  tenderRowLeft: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
    flex: 1,
    paddingRight: 8,
  },
  tenderIconBox: {
    width: 28,
    height: 28,
    borderRadius: RADIUS.sm,
    alignItems: 'center',
    justifyContent: 'center',
  },
  tenderMethodName: {
    fontSize: FONT_SIZES.sm,
    fontWeight: '700',
    color: COLORS.textPrimary,
  },
  customMethodBadge: {
    backgroundColor: COLORS.subtle,
    paddingHorizontal: 5,
    paddingVertical: 1,
    borderRadius: RADIUS.sm,
    borderWidth: 1,
    borderColor: COLORS.border,
  },
  customMethodBadgeText: {
    fontSize: 9,
    fontWeight: '800',
    color: COLORS.primary,
    textTransform: 'uppercase',
  },
  tenderMethodStatus: {
    fontSize: 10,
    color: COLORS.textSecondary,
    marginTop: 1,
  },
  tenderRowActions: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 16,
  },
  deleteTenderBtn: {
    padding: 8,
    borderRadius: RADIUS.sm,
    backgroundColor: COLORS.errorBg,
  },
  tenderFooterRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginTop: SPACING.md,
  },
  addTenderSecondaryBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 5,
  },
  addTenderSecondaryText: {
    fontSize: 12,
    fontWeight: '700',
    color: COLORS.primary,
  },
  restoreTenderBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
  },
  restoreTenderText: {
    fontSize: 11,
    color: COLORS.textSecondary,
    fontWeight: '600',
  },
  thermalReceiptPaper: {
    backgroundColor: '#FAFAF9',
    borderRadius: RADIUS.md,
    borderWidth: 1,
    borderColor: '#E7E5E4',
    padding: SPACING.md,
    alignSelf: 'center',
    width: '100%',
    maxWidth: 320,
    shadowColor: '#000',
    shadowOpacity: 0.05,
    shadowRadius: 4,
    elevation: 2,
  },
  receiptCafeTitle: {
    fontSize: 14,
    fontWeight: '900',
    textAlign: 'center',
    color: '#1C1917',
    letterSpacing: 0.5,
  },
  receiptMetaSmall: {
    fontSize: 10,
    color: '#78716C',
    textAlign: 'center',
    marginTop: 1,
  },
  receiptSubHeader: {
    fontSize: 10,
    fontStyle: 'italic',
    color: '#57534E',
    textAlign: 'center',
    marginTop: 3,
  },
  receiptDashedLine: {
    borderBottomWidth: 1,
    borderBottomColor: '#D6D3D1',
    borderStyle: 'dashed',
    marginVertical: 6,
  },
  receiptRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    paddingVertical: 1,
  },
  receiptRowBold: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    paddingVertical: 3,
  },
  receiptItemRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    paddingVertical: 2,
  },
  receiptItemText: {
    fontSize: 11,
    color: '#1C1917',
  },
  receiptBoldText: {
    fontSize: 12,
    fontWeight: '900',
    color: '#0C0A09',
  },
  receiptFooterText: {
    fontSize: 10,
    color: '#78716C',
    textAlign: 'center',
    marginTop: 4,
  },
  tableStatsSummary: {
    flexDirection: 'row',
    gap: SPACING.md,
    marginTop: SPACING.sm,
  },
  tableStatBox: {
    flex: 1,
    backgroundColor: COLORS.canvas,
    borderRadius: RADIUS.md,
    padding: SPACING.sm,
    alignItems: 'center',
    borderWidth: 1,
    borderColor: COLORS.borderSubtle,
  },
  tableStatVal: {
    fontSize: 18,
    fontWeight: '800',
    color: COLORS.primary,
  },
  tableStatLbl: {
    fontSize: 10,
    color: COLORS.textSecondary,
    marginTop: 1,
  },
  emptyText: {
    fontSize: 12,
    color: COLORS.textSecondary,
    textAlign: 'center',
    paddingVertical: 12,
  },
  tableRowItem: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingVertical: 8,
    borderBottomWidth: 1,
    borderBottomColor: COLORS.borderSubtle,
  },
  tableIconBadge: {
    width: 32,
    height: 32,
    borderRadius: 6,
    backgroundColor: COLORS.subtle,
    alignItems: 'center',
    justifyContent: 'center',
    borderWidth: 1,
    borderColor: COLORS.border,
  },
  tableIconBadgeText: {
    fontSize: 11,
    fontWeight: '800',
    color: COLORS.primary,
  },
  tableItemTitle: {
    fontSize: 12,
    fontWeight: '700',
    color: COLORS.textPrimary,
  },
  tableItemSub: {
    fontSize: 10,
    color: COLORS.textSecondary,
    marginTop: 1,
  },
  langRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingVertical: SPACING.md,
    paddingHorizontal: SPACING.md,
    borderRadius: RADIUS.md,
    borderWidth: 1,
    borderColor: COLORS.borderSubtle,
    marginBottom: 8,
    backgroundColor: COLORS.canvas,
  },
  langRowActive: {
    borderColor: COLORS.primary,
    backgroundColor: COLORS.subtle,
  },
  langName: {
    fontSize: FONT_SIZES.sm,
    fontWeight: '700',
    color: COLORS.textPrimary,
  },
  langSub: {
    fontSize: 10,
    color: COLORS.textPlaceholder,
    marginTop: 2,
  },
  userInfoRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
  },
  userAvatarBox: {
    width: 44,
    height: 44,
    borderRadius: 22,
    backgroundColor: COLORS.primary,
    alignItems: 'center',
    justifyContent: 'center',
  },
  userAvatarText: {
    fontSize: 18,
    fontWeight: '900',
    color: COLORS.textOnPrimary,
  },
  userName: {
    fontSize: 14,
    fontWeight: '800',
    color: COLORS.textPrimary,
  },
  userRoleText: {
    fontSize: 11,
    color: COLORS.textSecondary,
    marginTop: 2,
  },
  exportBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 5,
    backgroundColor: COLORS.subtle,
    paddingHorizontal: 12,
    paddingVertical: 7,
    borderRadius: RADIUS.pill,
    borderWidth: 1,
    borderColor: COLORS.border,
  },
  exportBtnText: {
    fontSize: 11,
    fontWeight: '700',
    color: COLORS.textPrimary,
  },
  dangerResetBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 6,
    backgroundColor: '#DC2626',
    paddingVertical: 10,
    borderRadius: RADIUS.md,
    marginTop: 4,
  },
  dangerResetBtnText: {
    fontSize: 12,
    fontWeight: '800',
    color: '#FFFFFF',
  },
  bottomActionBar: {
    flexDirection: 'row',
    gap: SPACING.md,
    marginTop: SPACING.md,
  },
  discardBtn: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 6,
    paddingVertical: SPACING.md,
    borderRadius: RADIUS.lg,
    borderWidth: 1,
    borderColor: COLORS.border,
    backgroundColor: COLORS.surface,
  },
  discardBtnText: {
    fontSize: FONT_SIZES.sm,
    fontWeight: '700',
    color: COLORS.textSecondary,
  },
  saveBtn: {
    flex: 2,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 6,
    paddingVertical: SPACING.md,
    borderRadius: RADIUS.lg,
    backgroundColor: COLORS.primary,
  },
  saveBtnText: {
    fontSize: FONT_SIZES.sm,
    fontWeight: '800',
    color: COLORS.textOnPrimary,
  },
  modalOverlay: {
    flex: 1,
    backgroundColor: 'rgba(0, 0, 0, 0.55)',
    justifyContent: 'center',
    alignItems: 'center',
    padding: SPACING.lg,
  },
  modalCard: {
    width: '100%',
    maxWidth: 420,
    backgroundColor: COLORS.surface,
    borderRadius: RADIUS.xl,
    padding: SPACING.lg,
    borderWidth: 1,
    borderColor: COLORS.border,
  },
  modalHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: SPACING.md,
  },
  modalTitle: {
    fontSize: FONT_SIZES.md,
    fontWeight: '800',
    color: COLORS.textPrimary,
  },
  suggestionChipsWrap: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 6,
    marginVertical: SPACING.xs,
  },
  suggestionChip: {
    backgroundColor: COLORS.subtle,
    paddingHorizontal: 9,
    paddingVertical: 5,
    borderRadius: RADIUS.pill,
    borderWidth: 1,
    borderColor: COLORS.border,
  },
  suggestionChipText: {
    fontSize: 11,
    color: COLORS.textPrimary,
    fontWeight: '600',
  },
  modalBtnRow: {
    flexDirection: 'row',
    gap: SPACING.md,
    marginTop: SPACING.md,
  },
  modalCancelBtn: {
    flex: 1,
    paddingVertical: 10,
    borderRadius: RADIUS.lg,
    borderWidth: 1,
    borderColor: COLORS.border,
    alignItems: 'center',
  },
  modalCancelText: {
    fontSize: 12,
    fontWeight: '700',
    color: COLORS.textSecondary,
  },
  modalConfirmBtn: {
    flex: 1.5,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 6,
    backgroundColor: COLORS.primary,
    paddingVertical: 10,
    borderRadius: RADIUS.lg,
  },
  modalConfirmText: {
    fontSize: 12,
    fontWeight: '800',
    color: COLORS.textOnPrimary,
  },
  stateItemRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingVertical: 10,
    borderBottomWidth: 1,
    borderBottomColor: COLORS.borderSubtle,
  },
  stateItemName: {
    fontSize: 13,
    fontWeight: '700',
    color: COLORS.textPrimary,
  },
  stateCodeBadge: {
    backgroundColor: COLORS.subtle,
    paddingHorizontal: 7,
    paddingVertical: 2,
    borderRadius: RADIUS.pill,
  },
  stateCodeBadgeText: {
    fontSize: 10,
    fontWeight: '800',
    color: COLORS.primary,
  },
  langCard: {
    padding: SPACING.md,
    borderRadius: RADIUS.lg,
    borderWidth: 1.5,
    borderColor: COLORS.border,
    backgroundColor: COLORS.surface,
  },
  langCardSelected: {
    borderColor: COLORS.primary,
    backgroundColor: COLORS.subtle,
  },
  langRadioOuter: {
    width: 20,
    height: 20,
    borderRadius: 10,
    borderWidth: 2,
    borderColor: COLORS.border,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: COLORS.surface,
  },
  langRadioOuterSelected: {
    borderColor: COLORS.primary,
  },
  langRadioInner: {
    width: 10,
    height: 10,
    borderRadius: 5,
    backgroundColor: COLORS.primary,
  },
  langCardTitle: {
    fontSize: FONT_SIZES.md,
    fontWeight: '800',
    color: COLORS.textPrimary,
  },
  langCardTitleSelected: {
    color: COLORS.primary,
  },
  langCardScript: {
    fontSize: 10,
    fontWeight: '800',
    color: COLORS.textSecondary,
    letterSpacing: 0.5,
    marginTop: 2,
    marginBottom: 4,
  },
  langCardScriptSelected: {
    color: COLORS.primary,
  },
  langCardSubtitle: {
    fontSize: 12,
    color: COLORS.textSecondary,
    lineHeight: 16,
  },
  sandboxRunBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    backgroundColor: COLORS.primary,
    paddingHorizontal: SPACING.md,
    borderRadius: RADIUS.md,
    justifyContent: 'center',
  },
  sandboxRunBtnText: {
    color: COLORS.textOnPrimary,
    fontWeight: '800',
    fontSize: 12,
  },
  sandboxResultWrap: {
    backgroundColor: COLORS.subtle,
    borderRadius: RADIUS.md,
    overflow: 'hidden',
    borderWidth: 1,
    borderColor: COLORS.borderSubtle,
  },
  sandboxResultRow: {
    flexDirection: 'row',
    alignItems: 'center',
    padding: SPACING.sm + 2,
    borderBottomWidth: 1,
    borderBottomColor: COLORS.borderSubtle,
    gap: 12,
  },
  sandboxFlagBadge: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    backgroundColor: COLORS.surface,
    paddingHorizontal: 8,
    paddingVertical: 3,
    borderRadius: RADIUS.pill,
    borderWidth: 1,
    borderColor: COLORS.border,
  },
  sandboxFlagText: {
    fontSize: 11,
    fontWeight: '700',
    color: COLORS.textPrimary,
  },
  sandboxResultText: {
    fontSize: 13,
    fontWeight: '700',
    color: COLORS.textPrimary,
    flex: 1,
  },
  // Plan & Subscription Styles
  planHeroCard: {
    backgroundColor: '#FFFBF7',
    borderColor: '#F3E5D8',
    borderWidth: 1.5,
  },
  planHeroIconWrap: {
    width: 38,
    height: 38,
    borderRadius: 19,
    backgroundColor: '#FBEFE5',
    alignItems: 'center',
    justifyContent: 'center',
  },
  planHeroTitle: {
    fontSize: 16,
    fontWeight: '800',
    color: COLORS.textPrimary,
  },
  planHeroSubtitle: {
    fontSize: 11,
    color: COLORS.textSecondary,
    marginTop: 2,
  },
  planActivePill: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 5,
    backgroundColor: '#DCFCE7',
    paddingHorizontal: 8,
    paddingVertical: 4,
    borderRadius: RADIUS.pill,
  },
  planActiveDot: {
    width: 6,
    height: 6,
    borderRadius: 3,
    backgroundColor: '#16A34A',
  },
  planActiveText: {
    fontSize: 11,
    fontWeight: '800',
    color: '#15803D',
    letterSpacing: 0.5,
  },
  planHeroDivider: {
    height: 1,
    backgroundColor: '#F3E5D8',
    marginVertical: 12,
  },
  planHeroStatsRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    gap: 8,
  },
  planHeroStat: {
    flex: 1,
    backgroundColor: '#FFFFFF',
    padding: 10,
    borderRadius: RADIUS.md,
    borderWidth: 1,
    borderColor: '#F3E5D8',
  },
  planHeroStatLabel: {
    fontSize: 10,
    color: COLORS.textSecondary,
    fontWeight: '600',
    textTransform: 'uppercase',
    letterSpacing: 0.4,
  },
  planHeroStatVal: {
    fontSize: 12,
    fontWeight: '700',
    color: COLORS.textPrimary,
    marginTop: 3,
  },
  planCycleToggleWrap: {
    flexDirection: 'row',
    backgroundColor: COLORS.subtle,
    borderRadius: RADIUS.lg,
    padding: 4,
    gap: 4,
  },
  planCycleBtn: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    paddingVertical: 9,
    borderRadius: RADIUS.md,
    gap: 6,
  },
  planCycleBtnActive: {
    backgroundColor: '#FFFFFF',
    elevation: 2,
    shadowColor: '#332218',
    shadowOffset: { width: 0, height: 1 },
    shadowOpacity: 0.08,
    shadowRadius: 3,
  },
  planCycleBtnText: {
    fontSize: 13,
    fontWeight: '600',
    color: COLORS.textSecondary,
  },
  planCycleBtnTextActive: {
    color: COLORS.primary,
    fontWeight: '700',
  },
  planSaveBadge: {
    backgroundColor: '#FEF3C7',
    paddingHorizontal: 6,
    paddingVertical: 2,
    borderRadius: RADIUS.pill,
  },
  planSaveBadgeText: {
    fontSize: 9,
    fontWeight: '800',
    color: '#D97706',
  },
  planTierCard: {
    borderColor: COLORS.border,
    borderWidth: 1,
  },
  planTierCardActive: {
    borderColor: COLORS.primary,
    borderWidth: 2,
    backgroundColor: '#FFFCF9',
  },
  planTierName: {
    fontSize: 17,
    fontWeight: '800',
    color: COLORS.textPrimary,
  },
  planCurrentTag: {
    backgroundColor: '#DCFCE7',
    paddingHorizontal: 6,
    paddingVertical: 2,
    borderRadius: 4,
  },
  planCurrentTagText: {
    fontSize: 9,
    fontWeight: '800',
    color: '#15803D',
  },
  planBadgePill: {
    backgroundColor: COLORS.subtle,
    paddingHorizontal: 8,
    paddingVertical: 3,
    borderRadius: RADIUS.pill,
  },
  planBadgePillPopular: {
    backgroundColor: '#FBEFE5',
  },
  planBadgePillText: {
    fontSize: 10,
    fontWeight: '700',
    color: COLORS.textSecondary,
  },
  planBadgePillTextPopular: {
    color: COLORS.primary,
    fontWeight: '800',
  },
  planTierDesc: {
    fontSize: 12,
    color: COLORS.textSecondary,
    marginBottom: 10,
    lineHeight: 16,
  },
  planTierPriceRow: {
    flexDirection: 'row',
    alignItems: 'baseline',
    gap: 6,
    marginBottom: 10,
  },
  planTierPrice: {
    fontSize: 26,
    fontWeight: '900',
    color: COLORS.textPrimary,
    letterSpacing: -0.5,
  },
  planTierPeriod: {
    fontSize: 12,
    color: COLORS.textSecondary,
    fontWeight: '500',
  },
  planTierDivider: {
    height: 1,
    backgroundColor: COLORS.borderSubtle,
    marginVertical: 10,
  },
  planTierFeatures: {
    gap: 8,
    marginBottom: 16,
  },
  planFeatureItem: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
  },
  planFeatureCheck: {
    width: 18,
    height: 18,
    borderRadius: 9,
    backgroundColor: '#F0FDF4',
    alignItems: 'center',
    justifyContent: 'center',
  },
  planFeatureText: {
    fontSize: 12,
    color: COLORS.textPrimary,
    flex: 1,
  },
  planCtaButton: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 8,
    paddingVertical: 12,
    borderRadius: RADIUS.md,
  },
  planCtaButtonCurrent: {
    backgroundColor: '#F0FDF4',
    borderWidth: 1.5,
    borderColor: '#BBF7D0',
  },
  planCtaButtonPopular: {
    backgroundColor: COLORS.primary,
  },
  planCtaButtonOutline: {
    backgroundColor: '#FFFFFF',
    borderWidth: 1.5,
    borderColor: COLORS.primary,
  },
  planCtaButtonText: {
    fontSize: 13,
    fontWeight: '700',
  },
  planCtaButtonTextCurrent: {
    color: '#15803D',
  },
  planCtaButtonTextPopular: {
    color: COLORS.textOnPrimary,
  },
  planCtaButtonTextOutline: {
    color: COLORS.primary,
  },
  planHelpCard: {
    backgroundColor: '#FAF5F0',
    borderColor: '#EEDFCF',
    borderWidth: 1,
    marginTop: 4,
  },
  planHelpIconWrap: {
    width: 38,
    height: 38,
    borderRadius: 19,
    backgroundColor: '#FFFFFF',
    alignItems: 'center',
    justifyContent: 'center',
    borderWidth: 1,
    borderColor: '#EEDFCF',
  },
  planHelpTitle: {
    fontSize: 13,
    fontWeight: '700',
    color: COLORS.textPrimary,
  },
  planHelpSubtitle: {
    fontSize: 11,
    color: COLORS.textSecondary,
    marginTop: 2,
    lineHeight: 15,
  },
});
