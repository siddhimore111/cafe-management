import React, { useState, useEffect, useCallback, useMemo } from 'react';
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
} from 'react-native';
import { useAuth } from '../context/AuthContext';
import { settingsService, tableService } from '../services/cafeApi';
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
import { useAppTranslation, setAppLanguage, AVAILABLE_LANGUAGES, TrText } from '../i18n';
import { GsapScreenWrapper } from '../components/GsapScreenWrapper';
import { SettingsSkeleton } from '../components/CafeSkeleton';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { DEFAULT_SERVER_IP, APP_STORAGE_KEYS, getServerUrl } from '../config/api';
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

export type SettingsTab =
  | 'business'
  | 'tax'
  | 'payments'
  | 'receipt'
  | 'printer'
  | 'tables'
  | 'pos'
  | 'orders'
  | 'language'
  | 'account';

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
      { id: 'language', label: 'Language & Regional', icon: 'globe' },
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
      { id: 'pos', label: 'POS Preferences', icon: 'shopping-bag' },
      { id: 'orders', label: 'Orders & Kitchen KOT', icon: 'sliders' },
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
  { label: '0% (Exempt)', rate: 0, cgst: 0, sgst: 0 },
  { label: '5% (Standard Cafe / Rest.)', rate: 5, cgst: 2.5, sgst: 2.5 },
  { label: '12% (Packaged Bakery)', rate: 12, cgst: 6, sgst: 6 },
  { label: '18% (AC Dining / Catering)', rate: 18, cgst: 9, sgst: 9 },
  { label: '28% (Aerated Drinks)', rate: 28, cgst: 14, sgst: 14 },
];

const DEFAULT_PAYMENT_METHODS: CafePaymentMethodConfig[] = [
  { id: 'cash', name: 'Cash in Till', enabled: true, isCustom: false },
  { id: 'upi', name: 'UPI / QR Code', enabled: true, isCustom: false },
  { id: 'card', name: 'Card (POS Machine)', enabled: true, isCustom: false },
  { id: 'wallet', name: 'Digital Wallets', enabled: false, isCustom: false },
  { id: 'due', name: 'Khata / Customer Due', enabled: false, isCustom: false },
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
  const { businessId, user, logout } = useAuth();
  const { t, currentLang } = useAppTranslation();

  const [activeTab, setActiveTab] = useState<SettingsTab>('business');
  const [form, setForm] = useState<CafeSettingsConfig | null>(null);
  const [savedForm, setSavedForm] = useState<CafeSettingsConfig | null>(null);
  const [tables, setTables] = useState<CafeTable[]>([]);
  const [loading, setLoading] = useState<boolean>(true);
  const [saving, setSaving] = useState<boolean>(false);
  const [refreshing, setRefreshing] = useState<boolean>(false);

  // Hardware Printer State
  const [hardwarePrinters, setHardwarePrinters] = useState<CafePrinterDevice[]>([]);
  const [loadingPrinters, setLoadingPrinters] = useState<boolean>(false);
  const [testingReceipt, setTestingReceipt] = useState<boolean>(false);
  const [testingKot, setTestingKot] = useState<boolean>(false);

  // Server IP & Network State
  const [serverIpInput, setServerIpInput] = useState<string>(DEFAULT_SERVER_IP);
  const [activeServerUrl, setActiveServerUrl] = useState<string>('');
  const [testingServer, setTestingServer] = useState<boolean>(false);

  // Modals
  const [btModalVisible, setBtModalVisible] = useState<boolean>(false);
  const [connectedBtDevice, setConnectedBtDevice] = useState<BluetoothPrinterDevice | null>(null);
  const [addMethodModalVisible, setAddMethodModalVisible] = useState<boolean>(false);
  const [newMethodName, setNewMethodName] = useState<string>('');
  const [statePickerVisible, setStatePickerVisible] = useState<boolean>(false);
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
    if (activeTab === 'printer') {
      scanPrinters();
      setConnectedBtDevice(bluetoothThermalService.getConnectedPrinter());
    }
  }, [activeTab, scanPrinters, btModalVisible]);

  useEffect(() => {
    AsyncStorage.getItem(APP_STORAGE_KEYS.SERVER_IP).then((ip) => {
      if (ip) setServerIpInput(ip);
    });
    getServerUrl().then(setActiveServerUrl);
  }, []);

  const handleSaveServerIp = async () => {
    const cleanIp = serverIpInput.trim().replace(/^https?:\/\//, '').replace(/:8080.*$/, '');
    if (!isValidIpOrHost(cleanIp)) {
      toast.warning('Please enter a valid IP address or hostname (e.g. 192.168.1.79)');
      return;
    }
    setTestingServer(true);
    try {
      await AsyncStorage.setItem(APP_STORAGE_KEYS.SERVER_IP, cleanIp);
      const url = await getServerUrl();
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
        tableService.getTables(businessId).catch(() => []),
      ]);
      setForm(fetchedSettings);
      setSavedForm(fetchedSettings);
      setTables(fetchedTables);
      if (fetchedSettings?.paperWidth) {
        setPreviewPaperWidth(fetchedSettings.paperWidth);
      }
      if (fetchedSettings?.language) {
        setAppLanguage(fetchedSettings.language);
      }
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

  const isDirty = useMemo(() => {
    if (!form || !savedForm) return false;
    return JSON.stringify(form) !== JSON.stringify(savedForm);
  }, [form, savedForm]);

  // Payment Methods Handling
  const paymentMethodsList = useMemo(() => {
    if (form?.paymentMethodItems && form.paymentMethodItems.length > 0) {
      return form.paymentMethodItems;
    }
    const legacy = form?.paymentMethods || form?.onlinePaymentMethods || ['Cash in Till', 'UPI / QR Code', 'Card (POS Machine)'];
    const defaults = DEFAULT_PAYMENT_METHODS.map((d) => ({
      ...d,
      enabled: legacy.some(
        (l) =>
          l.toLowerCase().includes(d.id.toLowerCase()) ||
          d.name.toLowerCase().includes(l.toLowerCase()) ||
          (d.id === 'cash' && form?.enableCash) ||
          (d.id === 'upi' && form?.enableUPI)
      ),
    }));

    const extraCustom = legacy
      .filter((legName) => !DEFAULT_PAYMENT_METHODS.some((d) => d.name.toLowerCase() === legName.toLowerCase()))
      .map((legName) => ({
        id: `custom_${legName.toLowerCase().replace(/\s+/g, '_')}`,
        name: legName,
        enabled: true,
        isCustom: true,
      }));

    return [...defaults, ...extraCustom];
  }, [form?.paymentMethodItems, form?.paymentMethods, form?.onlinePaymentMethods, form?.enableCash, form?.enableUPI]);

  const updatePaymentMethodsList = (newList: CafePaymentMethodConfig[]) => {
    const activeNames = newList.filter((m) => m.enabled).map((m) => m.name);
    const hasCash = newList.some((m) => m.enabled && m.name.toLowerCase().includes('cash'));
    const hasUpi = newList.some((m) => m.enabled && (m.name.toUpperCase().includes('UPI') || m.name.toUpperCase().includes('QR')));
    const hasCard = newList.some((m) => m.enabled && (m.name.toUpperCase().includes('CARD') || m.name.toUpperCase().includes('POS')));
    const hasWallet = newList.some((m) => m.enabled && m.name.toUpperCase().includes('WALLET'));
    const hasDue = newList.some((m) => m.enabled && (m.name.toUpperCase().includes('DUE') || m.name.toUpperCase().includes('KHATA')));

    updateField({
      paymentMethodItems: newList,
      paymentMethods: activeNames,
      onlinePaymentMethods: activeNames,
      enableCash: hasCash,
      enableUPI: hasUpi,
      enableCard: hasCard,
      enableWallet: hasWallet,
      enableDue: hasDue,
    });

    // Also persist immediately to AsyncStorage for instant synchronization across all app screens
    AsyncStorage.setItem(
      `@cafe_payment_methods_${businessId || 1}`,
      JSON.stringify(newList)
    ).catch((err) => console.warn('Could not persist payment methods locally:', err));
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
      'Reset payment methods to standard defaults (Cash, UPI, Card, Wallet, Due)?',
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
        tableNumber: number,
        seatingCapacity: cap,
        section: newTableSection,
        status: 'AVAILABLE',
      });
      const updatedTables = [...tables, created];
      setTables(updatedTables);
      updateField({ tableCount: updatedTables.length });
      setNewTableNumber('');
      setAddTableModalVisible(false);
      toast.saved(`Table ${number} added`);
    } catch (err: any) {
      toast.error(err?.message || 'Failed to add table');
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
              const remaining = tables.filter((t) => t.id !== tbl.id);
              setTables(remaining);
              updateField({ tableCount: remaining.length });
              toast.deleted(`Table ${tbl.tableNumber}`);
            } catch (err: any) {
              toast.error(err?.message || 'Failed to delete table');
            }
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

    setSaving(true);
    try {
      const formToSave = {
        ...form,
        paymentMethodItems: paymentMethodsList,
      };

      try {
        await AsyncStorage.setItem(
          `@cafe_payment_methods_${businessId || 1}`,
          JSON.stringify(paymentMethodsList)
        );
      } catch (err) {
        console.warn('AsyncStorage payment methods error:', err);
      }

      const updated = await settingsService.updateSettings(businessId, formToSave);
      const fullUpdated = {
        ...updated,
        paymentMethodItems: paymentMethodsList,
      };
      setForm(fullUpdated);
      setSavedForm(fullUpdated);
      if (form.language) {
        await setAppLanguage(form.language);
      }
      toast.saved('Settings saved successfully');
    } catch (e: any) {
      toast.error(e.message || 'Could not save settings');
    } finally {
      setSaving(false);
    }
  };

  const handleDiscard = () => {
    setForm(savedForm);
    toast.info('Changes discarded');
  };

  const handleLogout = () => {
    Alert.alert('Sign Out', 'Are you sure you want to log out of this terminal?', [
      { text: 'Cancel', style: 'cancel' },
      { text: 'Log Out', style: 'destructive', onPress: logout },
    ]);
  };

  if (loading && !refreshing) {
    return <SettingsSkeleton />;
  }

  const allTabs = SETTINGS_CATEGORIES.flatMap((c) => c.tabs);

  return (
    <View style={styles.container}>
      <CafeHeader
        title="Settings & System Preferences"
        subtitle={form?.restaurantName ? `${form.restaurantName} • ${user?.role || 'Admin'}` : 'System Preferences'}
        rightAction={
          <View style={{ flexDirection: 'row', alignItems: 'center', gap: 8 }}>
            {isDirty ? (
              <View style={styles.unsavedPill}>
                <View style={styles.unsavedDot} />
                <Text style={styles.unsavedPillText}>{t('Unsaved Changes')}</Text>
              </View>
            ) : (
              <View style={styles.syncedPill}>
                <Feather name="check" size={11} color="#059669" />
                <Text style={styles.syncedPillText}>{t('Synced')}</Text>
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
                    {t(tab.label)}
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
          refreshControl={<RefreshControl refreshing={refreshing} onRefresh={onRefresh} tintColor={COLORS.primary} />}
        >
          {/* ========================================================================= */}
          {/* 1. BUSINESS PROFILE TAB                                                   */}
          {/* ========================================================================= */}
          {activeTab === 'business' && form && (
            <View style={styles.sectionWrap}>
              <View style={[styles.panelCard, SHADOWS.card]}>
                <Text style={styles.panelTitle}>{t("Store Profile & Identity")}</Text>

                <View style={styles.inputGroup}>
                  <Text style={styles.inputLabel}>{t("Cafe / Restaurant Name *")}</Text>
                  <TextInput
                    style={styles.textInput}
                    value={form.restaurantName}
                    onChangeText={(val) => updateField({ restaurantName: val })}
                    placeholder="e.g. Artisan Cafe & Bistro"
                    placeholderTextColor={COLORS.textPlaceholder}
                  />
                </View>

                <View style={styles.inputGroup}>
                  <Text style={styles.inputLabel}>{t("Tagline / Motto")}</Text>
                  <TextInput
                    style={styles.textInput}
                    value={form.tagline || ''}
                    onChangeText={(val) => updateField({ tagline: val })}
                    placeholder="e.g. Good Food, Better Mood"
                    placeholderTextColor={COLORS.textPlaceholder}
                  />
                </View>

                <View style={styles.row2}>
                  <View style={[styles.inputGroup, { flex: 1 }]}>
                    <Text style={styles.inputLabel}>{t("Phone (10-digit) *")}</Text>
                    <TextInput
                      style={styles.textInput}
                      value={form.phone || ''}
                      onChangeText={(val) => updateField({ phone: val })}
                      keyboardType="phone-pad"
                      placeholder="9876543210"
                      maxLength={10}
                      placeholderTextColor={COLORS.textPlaceholder}
                    />
                  </View>
                  <View style={[styles.inputGroup, { flex: 1 }]}>
                    <Text style={styles.inputLabel}>{t("Support Email")}</Text>
                    <TextInput
                      style={styles.textInput}
                      value={form.email || ''}
                      onChangeText={(val) => updateField({ email: val })}
                      keyboardType="email-address"
                      autoCapitalize="none"
                      placeholder="contact@cafe.com"
                      placeholderTextColor={COLORS.textPlaceholder}
                    />
                  </View>
                </View>

                <View style={styles.inputGroup}>
                  <Text style={styles.inputLabel}>{t("Street Address")}</Text>
                  <TextInput
                    style={[styles.textInput, { height: 60, textAlignVertical: 'top' }]}
                    multiline
                    value={form.address || ''}
                    onChangeText={(val) => updateField({ address: val })}
                    placeholder="Shop #, Street, Locality"
                    placeholderTextColor={COLORS.textPlaceholder}
                  />
                </View>

                <View style={styles.row2}>
                  <View style={[styles.inputGroup, { flex: 1 }]}>
                    <Text style={styles.inputLabel}>{t("City")}</Text>
                    <TextInput
                      style={styles.textInput}
                      value={form.city || ''}
                      onChangeText={(val) => updateField({ city: val })}
                      placeholder="e.g. Pune, Mumbai"
                      placeholderTextColor={COLORS.textPlaceholder}
                    />
                  </View>
                  <View style={[styles.inputGroup, { flex: 1 }]}>
                    <Text style={styles.inputLabel}>{t("Pincode")}</Text>
                    <TextInput
                      style={styles.textInput}
                      value={form.pincode || ''}
                      onChangeText={(val) => updateField({ pincode: val })}
                      keyboardType="numeric"
                      maxLength={6}
                      placeholder="411001"
                      placeholderTextColor={COLORS.textPlaceholder}
                    />
                  </View>
                </View>

                {/* State & GST State Code Picker */}
                <View style={styles.inputGroup}>
                  <Text style={styles.inputLabel}>{t("State & GST State Code")}</Text>
                  <TouchableOpacity
                    style={styles.pickerSelector}
                    onPress={() => setStatePickerVisible(true)}
                  >
                    <Text style={styles.pickerSelectorText}>
                      {form.state ? `${form.state}` : 'Select Indian State / UT'}
                    </Text>
                    <Feather name="chevron-down" size={16} color={COLORS.textSecondary} />
                  </TouchableOpacity>
                </View>

                {/* FSSAI License Number */}
                <View style={styles.inputGroup}>
                  <Text style={styles.inputLabel}>{t("FSSAI Food License Number")}</Text>
                  <TextInput
                    style={styles.textInput}
                    value={form.fssaiNumber || ''}
                    onChangeText={(val) => updateField({ fssaiNumber: val })}
                    keyboardType="numeric"
                    maxLength={14}
                    placeholder="14-digit FSSAI number"
                    placeholderTextColor={COLORS.textPlaceholder}
                  />
                  <Text style={styles.fieldHint}>{t("Mandatory for legal restaurant food safety compliance.")}</Text>
                </View>

                {/* Currency Symbol */}
                <View style={styles.inputGroup}>
                  <Text style={styles.inputLabel}>{t("Currency Symbol")}</Text>
                  <View style={styles.presetWrap}>
                    {['₹', '$', '€', 'AED'].map((cur) => (
                      <TouchableOpacity
                        key={cur}
                        style={[
                          styles.presetPill,
                          (form.currency || '₹') === cur && styles.presetPillActive,
                        ]}
                        onPress={() => updateField({ currency: cur })}
                      >
                        <Text
                          style={[
                            styles.presetPillText,
                            (form.currency || '₹') === cur && styles.presetPillTextActive,
                          ]}
                        >
                          {cur}
                        </Text>
                      </TouchableOpacity>
                    ))}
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
              <View style={[styles.panelCard, SHADOWS.card]}>
                <Text style={styles.panelTitle}>{t("GST & Tax Scheme Configuration")}</Text>

                {/* Master GST Switch */}
                <View style={styles.switchRow}>
                  <View style={{ flex: 1 }}>
                    <Text style={styles.switchLabel}>{t("Enable GST Billing")}</Text>
                    <Text style={styles.switchSub}>{t("Calculate and print CGST/SGST breakdown on customer invoices.")}</Text>
                  </View>
                  <Switch
                    value={form.gstRegistered ?? true}
                    onValueChange={(val) => updateField({ gstRegistered: val })}
                    trackColor={{ false: '#E2E8F0', true: COLORS.success }}
                    thumbColor={COLORS.surface}
                  />
                </View>

                {form.gstRegistered && (
                  <>
                    <View style={styles.inputGroup}>
                      <Text style={styles.inputLabel}>{t("GSTIN (15-character Alphanumeric)")}</Text>
                      <TextInput
                        style={styles.textInput}
                        value={form.gstin || ''}
                        onChangeText={(val) => updateField({ gstin: val.toUpperCase() })}
                        placeholder="e.g. 27ABCDE1234F1Z5"
                        autoCapitalize="characters"
                        maxLength={15}
                        placeholderTextColor={COLORS.textPlaceholder}
                      />
                    </View>

                    {/* GST Registration Scheme */}
                    <Text style={styles.inputLabel}>{t("GST Registration Scheme:")}</Text>
                    <View style={styles.presetWrap}>
                      {[
                        { label: 'Regular Taxpayer (CGST+SGST)', val: 'REGULAR' as const },
                        { label: 'Composition Scheme', val: 'COMPOSITION' as const },
                      ].map((scheme) => (
                        <TouchableOpacity
                          key={scheme.val}
                          style={[
                            styles.presetPill,
                            (form.registrationType || 'REGULAR') === scheme.val && styles.presetPillActive,
                            { flex: 1, alignItems: 'center' },
                          ]}
                          onPress={() => updateField({ registrationType: scheme.val })}
                        >
                          <Text
                            style={[
                              styles.presetPillText,
                              (form.registrationType || 'REGULAR') === scheme.val && styles.presetPillTextActive,
                            ]}
                          >
                            {scheme.label}
                          </Text>
                        </TouchableOpacity>
                      ))}
                    </View>

                    {form.registrationType === 'COMPOSITION' && (
                      <View style={styles.compositionNotice}>
                        <Feather name="info" size={16} color="#B45309" />
                        <Text style={styles.compositionNoticeText}>
                          Under the Composition Scheme, cafes pay flat 1% or 5% turnover tax. Invoices state:
                          "Composition taxable person, not eligible to collect tax on supplies".
                        </Text>
                      </View>
                    )}

                    {/* GST Presets */}
                    <Text style={styles.inputLabel}>{t("Standard GST Tax Rate:")}</Text>
                    <View style={styles.presetWrap}>
                      {GST_PRESETS.map((p) => {
                        const isSelected = form.taxRate === p.rate;
                        return (
                          <TouchableOpacity
                            key={p.rate}
                            style={[styles.presetPill, isSelected && styles.presetPillActive]}
                            onPress={() =>
                              updateField({
                                taxRate: p.rate,
                                cgstRate: p.cgst,
                                sgstRate: p.sgst,
                              })
                            }
                          >
                            <Text style={[styles.presetPillText, isSelected && styles.presetPillTextActive]}>
                              {p.label}
                            </Text>
                          </TouchableOpacity>
                        );
                      })}
                    </View>

                    {/* CGST / SGST Equal Split Preview */}
                    <View style={styles.taxSplitRow}>
                      <View style={styles.taxSplitBox}>
                        <Text style={styles.taxSplitVal}>{form.cgstRate ?? (form.taxRate / 2)}%</Text>
                        <Text style={styles.taxSplitLbl}>{t("CGST (Central)")}</Text>
                      </View>
                      <View style={styles.taxSplitBox}>
                        <Text style={styles.taxSplitVal}>{form.sgstRate ?? (form.taxRate / 2)}%</Text>
                        <Text style={styles.taxSplitLbl}>{t("SGST (State)")}</Text>
                      </View>
                      <View style={styles.taxSplitBox}>
                        <Text style={styles.taxSplitVal}>{form.taxRate}%</Text>
                        <Text style={styles.taxSplitLbl}>{t("Total GST")}</Text>
                      </View>
                    </View>
                  </>
                )}

                {/* Additional Tax Switches */}
                <View style={styles.switchRow}>
                  <View style={{ flex: 1 }}>
                    <Text style={styles.switchLabel}>{t("Tax-Inclusive Menu Prices")}</Text>
                    <Text style={styles.switchSub}>{t("Menu item prices already include GST taxes.")}</Text>
                  </View>
                  <Switch
                    value={form.taxInclusive ?? false}
                    onValueChange={(val) => updateField({ taxInclusive: val })}
                    trackColor={{ false: '#E2E8F0', true: COLORS.primary }}
                    thumbColor={COLORS.surface}
                  />
                </View>

                <View style={styles.switchRow}>
                  <View style={{ flex: 1 }}>
                    <Text style={styles.switchLabel}>{t("Auto Round-Off Grand Total")}</Text>
                    <Text style={styles.switchSub}>Rounds bill totals to the nearest ₹1 (e.g. ₹410.50 → ₹411).</Text>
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
                    <Text style={styles.switchLabel}>{t("Apply Service Charge")}</Text>
                    <Text style={styles.switchSub}>Optional dine-in service surcharge (e.g. 5%).</Text>
                  </View>
                  <Switch
                    value={form.serviceChargeEnabled ?? false}
                    onValueChange={(val) => updateField({ serviceChargeEnabled: val })}
                    trackColor={{ false: '#E2E8F0', true: COLORS.primary }}
                    thumbColor={COLORS.surface}
                  />
                </View>

                {form.serviceChargeEnabled && (
                  <View style={[styles.inputGroup, { marginTop: SPACING.sm }]}>
                    <Text style={styles.inputLabel}>Service Charge Rate (%)</Text>
                    <TextInput
                      style={styles.textInput}
                      keyboardType="numeric"
                      value={String(form.serviceCharge || 5)}
                      onChangeText={(val) => updateField({ serviceCharge: parseFloat(val) || 0 })}
                      placeholder="5"
                      placeholderTextColor={COLORS.textPlaceholder}
                    />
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
              {/* Dynamic UPI QR Setup Card */}
              <View style={[styles.panelCard, SHADOWS.card]}>
                <View style={{ flexDirection: 'row', alignItems: 'center', gap: 8, marginBottom: 8 }}>
                  <Feather name="smartphone" size={18} color="#2563EB" />
                  <Text style={styles.panelTitle}>{t("Dynamic UPI QR Gateway")}</Text>
                </View>

                <View style={styles.inputGroup}>
                  <Text style={styles.inputLabel}>{t("UPI VPA ID (Virtual Payment Address)")}</Text>
                  <TextInput
                    style={styles.textInput}
                    value={form.upiId || ''}
                    onChangeText={(val) => updateField({ upiId: val })}
                    placeholder="e.g. 9876543210@upi or business@okhdfcbank"
                    autoCapitalize="none"
                    placeholderTextColor={COLORS.textPlaceholder}
                  />
                  <Text style={styles.fieldHint}>{t("Customers scan this QR on phone to pay via GPay, PhonePe, Paytm, BHIM.")}</Text>
                </View>
              </View>

              {/* Payment Methods Card */}
              <View style={[styles.panelCard, SHADOWS.card]}>
                <View style={styles.tenderHeaderRow}>
                  <View style={{ flex: 1 }}>
                    <Text style={styles.panelTitle}>{t("Payment Tenders")}</Text>
                  </View>
                  <TouchableOpacity
                    style={styles.addTenderHeaderBtn}
                    onPress={() => setAddMethodModalVisible(true)}
                    activeOpacity={0.8}
                  >
                    <Feather name="plus" size={13} color={COLORS.textOnPrimary} />
                    <Text style={styles.addTenderHeaderBtnText}>{t("Add Method")}</Text>
                  </TouchableOpacity>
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
                                <Text style={styles.customMethodBadgeText}>{t("Custom")}</Text>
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
                          trackColor={{ false: '#E2E8F0', true: visual.color }}
                          thumbColor={COLORS.surface}
                        />
                        <TouchableOpacity
                          style={styles.deleteTenderBtn}
                          onPress={() => handleDeletePaymentMethod(m)}
                          hitSlop={{ top: 8, bottom: 8, left: 8, right: 8 }}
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
                    <Text style={styles.addTenderSecondaryText}>{t("Add Payment Method")}</Text>
                  </TouchableOpacity>

                  <TouchableOpacity
                    style={styles.restoreTenderBtn}
                    onPress={handleRestoreDefaultMethods}
                  >
                    <Feather name="rotate-ccw" size={12} color={COLORS.textSecondary} />
                    <Text style={styles.restoreTenderText}>{t("Restore Defaults")}</Text>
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
                <Text style={styles.panelTitle}>{t("Thermal Receipt Formatting")}</Text>

                {/* Paper Width Selector */}
                <Text style={styles.inputLabel}>{t("Thermal Paper Width:")}</Text>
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
                    <Text style={styles.inputLabel}>{t("Invoice Prefix")}</Text>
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
                    <Text style={styles.inputLabel}>{t("Next Invoice Number")}</Text>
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
                  <Text style={styles.inputLabel}>{t("Welcome Sub-Header Message")}</Text>
                  <TextInput
                    style={styles.textInput}
                    value={form.receiptHeader || ''}
                    onChangeText={(val) => updateField({ receiptHeader: val })}
                    placeholder="Welcome to our Cafe!"
                    placeholderTextColor={COLORS.textPlaceholder}
                  />
                </View>

                <View style={styles.inputGroup}>
                  <Text style={styles.inputLabel}>{t("Footer Greeting Message")}</Text>
                  <TextInput
                    style={styles.textInput}
                    value={form.receiptFooter || ''}
                    onChangeText={(val) => updateField({ receiptFooter: val })}
                    placeholder="Thank you for dining with us! Visit again."
                    placeholderTextColor={COLORS.textPlaceholder}
                  />
                </View>

                <View style={styles.inputGroup}>
                  <Text style={styles.inputLabel}>{t("Statutory GST Declaration")}</Text>
                  <TextInput
                    style={[styles.textInput, { height: 50, textAlignVertical: 'top' }]}
                    multiline
                    value={form.gstDeclaration || ''}
                    onChangeText={(val) => updateField({ gstDeclaration: val })}
                    placeholder="Certified that the particulars given above are true and correct."
                    placeholderTextColor={COLORS.textPlaceholder}
                  />
                </View>

                {/* Bill Printout Toggles */}
                <Text style={[styles.inputLabel, { marginTop: SPACING.xs }]}>{t("Printout Options:")}</Text>
                {[
                  { key: 'showGstin' as const, label: 'Print GSTIN on Bill', val: form.showGstin ?? true },
                  { key: 'showAddressContact' as const, label: 'Print Contact & Address', val: form.showAddressContact ?? true },
                  { key: 'showTaxBreakdown' as const, label: 'Print CGST/SGST Breakdown', val: form.showTaxBreakdown ?? true },
                  { key: 'hsnSummaryOnInvoice' as const, label: 'Print HSN/SAC Summary', val: form.hsnSummaryOnInvoice ?? true },
                  { key: 'showCashierName' as const, label: 'Print Cashier / Server Name', val: form.showCashierName ?? true },
                ].map((item) => (
                  <View key={item.key} style={styles.switchRow}>
                    <Text style={styles.switchLabel}>{item.label}</Text>
                    <Switch
                      value={item.val}
                      onValueChange={(val) => updateField({ [item.key]: val })}
                      trackColor={{ false: '#E2E8F0', true: COLORS.primary }}
                      thumbColor={COLORS.surface}
                    />
                  </View>
                ))}
              </View>

              {/* Live Interactive Thermal Slip Preview */}
              <View style={[styles.panelCard, SHADOWS.card]}>
                <View style={{ flexDirection: 'row', alignItems: 'center', gap: 6, marginBottom: 8 }}>
                  <Feather name="eye" size={16} color={COLORS.primary} />
                  <Text style={styles.panelTitle}>Live Thermal Slip Preview ({previewPaperWidth})</Text>
                </View>

                <View style={[styles.thermalReceiptPaper, previewPaperWidth === '58mm' && { maxWidth: 260 }]}>
                  <Text style={styles.receiptCafeTitle}>{form.restaurantName || 'CAFE NAME'}</Text>
                  {form.showAddressContact && (
                    <Text style={styles.receiptMetaSmall}>{form.address || 'Street Address, City'}</Text>
                  )}
                  {form.showGstin && form.gstin ? (
                    <Text style={styles.receiptMetaSmall}>GSTIN: {form.gstin}</Text>
                  ) : null}
                  {form.fssaiNumber ? (
                    <Text style={styles.receiptMetaSmall}>FSSAI: {form.fssaiNumber}</Text>
                  ) : null}
                  {form.receiptHeader ? (
                    <Text style={styles.receiptSubHeader}>{form.receiptHeader}</Text>
                  ) : null}

                  <View style={styles.receiptDashedLine} />

                  <View style={styles.receiptRow}>
                    <Text style={styles.receiptMetaSmall}>Inv: {form.invoicePrefix || 'INV'}-{form.nextInvoice || 1001}</Text>
                    <Text style={styles.receiptMetaSmall}>{t("Table: T-1 (Dine-In)")}</Text>
                  </View>
                  <View style={styles.receiptRow}>
                    <Text style={styles.receiptMetaSmall}>{new Date().toLocaleDateString()}</Text>
                    <Text style={styles.receiptMetaSmall}>{new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}</Text>
                  </View>

                  <View style={styles.receiptDashedLine} />

                  {/* Sample Items */}
                  <View style={styles.receiptItemRow}>
                    <Text style={[styles.receiptItemText, { flex: 1 }]}>{t("Artisan Cappuccino x2")}</Text>
                    <Text style={styles.receiptItemText}>{t("₹320.00")}</Text>
                  </View>
                  <View style={styles.receiptItemRow}>
                    <Text style={[styles.receiptItemText, { flex: 1 }]}>{t("Paneer Tikka Sandwich x1")}</Text>
                    <Text style={styles.receiptItemText}>{t("₹190.00")}</Text>
                  </View>

                  <View style={styles.receiptDashedLine} />

                  <View style={styles.receiptRow}>
                    <Text style={styles.receiptMetaSmall}>{t("Subtotal:")}</Text>
                    <Text style={styles.receiptMetaSmall}>{t("₹510.00")}</Text>
                  </View>
                  {form.showTaxBreakdown && (
                    <>
                      <View style={styles.receiptRow}>
                        <Text style={styles.receiptMetaSmall}>CGST (2.5%):</Text>
                        <Text style={styles.receiptMetaSmall}>{t("₹12.75")}</Text>
                      </View>
                      <View style={styles.receiptRow}>
                        <Text style={styles.receiptMetaSmall}>SGST (2.5%):</Text>
                        <Text style={styles.receiptMetaSmall}>{t("₹12.75")}</Text>
                      </View>
                    </>
                  )}
                  <View style={styles.receiptRowBold}>
                    <Text style={styles.receiptBoldText}>{t("GRAND TOTAL:")}</Text>
                    <Text style={styles.receiptBoldText}>{t("₹535.50")}</Text>
                  </View>

                  <View style={styles.receiptDashedLine} />

                  {form.receiptFooter ? (
                    <Text style={styles.receiptFooterText}>{form.receiptFooter}</Text>
                  ) : (
                    <Text style={styles.receiptFooterText}>Thank you! Please visit again.</Text>
                  )}
                </View>
              </View>
            </View>
          )}

          {/* ========================================================================= */}
          {/* 5. HARDWARE & THERMAL PRINTER TAB                                         */}
          {/* ========================================================================= */}
          {activeTab === 'printer' && form && (
            <View style={styles.sectionWrap}>
              {/* Mobile Bluetooth Thermal Printer Setup */}
              <View style={[styles.panelCard, SHADOWS.card, { borderColor: '#C18553', borderWidth: 1.5, backgroundColor: '#FFFDF9' }]}>
                <View style={{ flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', marginBottom: 8 }}>
                  <View style={{ flexDirection: 'row', alignItems: 'center', gap: 8 }}>
                    <View style={{ width: 34, height: 34, borderRadius: 17, backgroundColor: '#FAF0E4', alignItems: 'center', justifyContent: 'center' }}>
                      <Feather name="bluetooth" size={18} color="#C18553" />
                    </View>
                    <View>
                      <Text style={[styles.panelTitle, { color: '#332218' }]}>{t("Phone Bluetooth Thermal Printer")}</Text>
                      <Text style={{ fontSize: 11, color: '#7C6757' }}>{t("Direct wireless printing from Android")}</Text>
                    </View>
                  </View>
                  <View style={{
                    paddingHorizontal: 8,
                    paddingVertical: 3,
                    borderRadius: RADIUS.pill,
                    backgroundColor: connectedBtDevice ? '#EDF5EE' : '#FAF0E4',
                  }}>
                    <Text style={{ fontSize: 11, fontWeight: '800', color: connectedBtDevice ? '#218653' : '#C18553' }}>
                      {connectedBtDevice ? 'CONNECTED' : 'DISCONNECTED'}
                    </Text>
                  </View>
                </View>

                <View style={{ backgroundColor: '#FAF0E4', padding: 10, borderRadius: 10, marginVertical: 6 }}>
                  <Text style={{ fontSize: 12, fontWeight: '700', color: '#332218' }}>
                    Paired Device:{' '}
                    <Text style={{ fontWeight: '900', color: connectedBtDevice ? '#218653' : '#C18553' }}>
                      {connectedBtDevice?.name || 'No Bluetooth printer paired'}
                    </Text>
                  </Text>
                  {connectedBtDevice?.address && (
                    <Text style={{ fontSize: 10, color: '#7C6757', marginTop: 2 }}>
                      Address: {connectedBtDevice.address}
                    </Text>
                  )}
                </View>

                <TouchableOpacity
                  style={{
                    flexDirection: 'row',
                    alignItems: 'center',
                    justifyContent: 'center',
                    gap: 6,
                    backgroundColor: '#332218',
                    paddingVertical: 10,
                    borderRadius: RADIUS.md,
                    marginTop: 4,
                  }}
                  onPress={() => setBtModalVisible(true)}
                >
                  <Feather name="bluetooth" size={14} color="#FFFFFF" />
                  <Text style={{ color: '#FFFFFF', fontWeight: '800', fontSize: 12 }}>
                    {connectedBtDevice ? 'Manage / Switch Bluetooth Printer' : 'Pair & Connect Bluetooth Printer'}
                  </Text>
                </TouchableOpacity>
              </View>

              {/* Hardware Spooler Connection Status & Discovery */}
              <View style={[styles.panelCard, SHADOWS.card]}>
                <View style={{ flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', marginBottom: 6 }}>
                  <View style={{ flexDirection: 'row', alignItems: 'center', gap: 8 }}>
                    <Feather name="printer" size={18} color={COLORS.primary} />
                    <Text style={styles.panelTitle}>{t("Counter & Kitchen Hardware Printers")}</Text>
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
                      {loadingPrinters ? 'Scanning...' : 'Scan Hardware'}
                    </Text>
                  </TouchableOpacity>
                </View>

                <Text style={styles.panelSubtitle}>
                  Printers connected via USB or Local Network to the billing computer ({hardwarePrinters.length} detected).
                </Text>

                {/* Bill Receipt Printer Selection */}
                <View style={{ marginTop: SPACING.md }}>
                  <Text style={[styles.inputLabel, { fontWeight: '800' }]}>{t("Customer Bill Receipt Printer")}</Text>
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
                        onPress={() => updateField({ receiptPrinter: 'Default Thermal (80mm)' })}
                      >
                        <Text style={{ fontSize: 12, fontWeight: '700', color: COLORS.textPrimary }}>{t("Default System Thermal")}</Text>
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
                            onPress={() => updateField({ receiptPrinter: p.name })}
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
                  <Text style={[styles.inputLabel, { fontWeight: '800' }]}>{t("Kitchen Order Ticket (KOT) Printer")}</Text>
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
                        <Text style={{ fontSize: 12, fontWeight: '700', color: COLORS.textPrimary }}>{t("Same as Receipt Printer")}</Text>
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
                        const res = await triggerHardwareTestPrint(
                          {
                            printerName: form.receiptPrinter,
                            paperWidth: form.paperWidth || '80mm',
                          },
                          businessId
                        );
                        toast.saved(res?.message || `Test slip dispatched to ${res.printerUsed || 'receipt printer'}`);
                      } catch (e: any) {
                        toast.error(e?.message || 'Check printer connection');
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
                        <Text style={{ fontSize: 12, fontWeight: '800', color: COLORS.textOnPrimary }}>{t("Test Receipt Printer")}</Text>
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
                        <Text style={{ fontSize: 12, fontWeight: '800', color: COLORS.textPrimary }}>{t("Test Kitchen Printer")}</Text>
                      </>
                    )}
                  </TouchableOpacity>
                </View>
              </View>

              {/* Hardware Printing & Paper Preferences */}
              <View style={[styles.panelCard, SHADOWS.card]}>
                <Text style={styles.panelTitle}>{t("Printer Preferences & Automation")}</Text>

                <View style={styles.switchRow}>
                  <View style={{ flex: 1 }}>
                    <Text style={styles.switchLabel}>{t("Auto-Print Bill Upon Settle")}</Text>
                    <Text style={styles.switchSub}>{t("Automatically prints customer tax invoice when bill is paid.")}</Text>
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
                    <Text style={styles.switchLabel}>{t("Enable Kitchen KOT Printing")}</Text>
                    <Text style={styles.switchSub}>{t("Enables physical order ticket printing for chef/barista.")}</Text>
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
                    <Text style={styles.switchLabel}>{t("Auto-Print KOT on Order Place")}</Text>
                    <Text style={styles.switchSub}>{t("Automatically prints KOT ticket the moment an order is confirmed.")}</Text>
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
                    <Text style={styles.switchLabel}>{t("Auto-Cut Paper After Print")}</Text>
                    <Text style={styles.switchSub}>{t("Sends ESC/POS guillotine paper cut signal to printer.")}</Text>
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
                    <Text style={styles.switchLabel}>{t("Open Cash Drawer on Settle")}</Text>
                    <Text style={styles.switchSub}>{t("Sends solenoid electrical kick pulse to pop the cash drawer.")}</Text>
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
                    <Text style={styles.panelTitle}>{t("Floor & Table Layout")}</Text>
                    <Text style={styles.panelSubtitle}>{tables.length} tables configured on active floor.</Text>
                  </View>
                  <TouchableOpacity
                    style={styles.addTenderHeaderBtn}
                    onPress={() => setAddTableModalVisible(true)}
                  >
                    <Feather name="plus" size={13} color={COLORS.textOnPrimary} />
                    <Text style={styles.addTenderHeaderBtnText}>{t("Add Table")}</Text>
                  </TouchableOpacity>
                </View>

                <View style={styles.row2}>
                  <View style={[styles.inputGroup, { flex: 1 }]}>
                    <Text style={styles.inputLabel}>{t("Table Name Prefix")}</Text>
                    <TextInput
                      style={styles.textInput}
                      value={form.tablePrefix || 'T'}
                      onChangeText={(val) => updateField({ tablePrefix: val })}
                      placeholder="e.g. T"
                      placeholderTextColor={COLORS.textPlaceholder}
                    />
                  </View>
                  <View style={[styles.inputGroup, { flex: 1 }]}>
                    <Text style={styles.inputLabel}>{t("Default Capacity")}</Text>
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
                    <Text style={styles.tableStatLbl}>{t("Total Tables")}</Text>
                  </View>
                  <View style={styles.tableStatBox}>
                    <Text style={[styles.tableStatVal, { color: COLORS.success }]}>
                      {tables.filter((t) => t.status === 'AVAILABLE').length}
                    </Text>
                    <Text style={styles.tableStatLbl}>{t("Available")}</Text>
                  </View>
                  <View style={styles.tableStatBox}>
                    <Text style={[styles.tableStatVal, { color: '#DC2626' }]}>
                      {tables.filter((t) => t.status === 'OCCUPIED' || t.status === 'BILLING').length}
                    </Text>
                    <Text style={styles.tableStatLbl}>{t("Occupied")}</Text>
                  </View>
                </View>
              </View>

              {/* Table List Card */}
              <View style={[styles.panelCard, SHADOWS.card]}>
                <Text style={[styles.panelTitle, { marginBottom: 12 }]}>{t("Configured Tables")}</Text>
                {tables.length === 0 ? (
                  <Text style={styles.emptyText}>{t("No tables configured. Tap '+ Add Table' above.")}</Text>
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
          {/* 7. POS PREFERENCES TAB                                                    */}
          {/* ========================================================================= */}
          {activeTab === 'pos' && form && (
            <View style={styles.sectionWrap}>
              <View style={[styles.panelCard, SHADOWS.card]}>
                <Text style={styles.panelTitle}>{t("POS Terminal Behavior")}</Text>

                <Text style={styles.inputLabel}>{t("Default Order Mode on Launch:")}</Text>
                <View style={styles.presetWrap}>
                  {(['DINE_IN', 'TAKEAWAY', 'DELIVERY'] as const).map((type) => (
                    <TouchableOpacity
                      key={type}
                      style={[
                        styles.presetPill,
                        form.defaultOrderType === type && styles.presetPillActive,
                        { flex: 1, alignItems: 'center' },
                      ]}
                      onPress={() => updateField({ defaultOrderType: type })}
                    >
                      <Text
                        style={[
                          styles.presetPillText,
                          form.defaultOrderType === type && styles.presetPillTextActive,
                        ]}
                      >
                        {type.replace('_', ' ')}
                      </Text>
                    </TouchableOpacity>
                  ))}
                </View>

                <View style={styles.switchRow}>
                  <View style={{ flex: 1 }}>
                    <Text style={styles.switchLabel}>{t("Quick Payment Settle Mode")}</Text>
                    <Text style={styles.switchSub}>{t("Bypasses confirmation dialogs for rapid cashier checkout.")}</Text>
                  </View>
                  <Switch
                    value={form.enableNetBanking ?? false}
                    onValueChange={(val) => updateField({ enableNetBanking: val })}
                    trackColor={{ false: '#E2E8F0', true: COLORS.primary }}
                    thumbColor={COLORS.surface}
                  />
                </View>
              </View>
            </View>
          )}

          {/* ========================================================================= */}
          {/* 8. ORDERS & KITCHEN KOT TAB                                               */}
          {/* ========================================================================= */}
          {activeTab === 'orders' && form && (
            <View style={styles.sectionWrap}>
              <View style={[styles.panelCard, SHADOWS.card]}>
                <Text style={styles.panelTitle}>{t("Orders & Kitchen Workflow")}</Text>

                <View style={styles.inputGroup}>
                  <Text style={styles.inputLabel}>{t("Order Number Prefix")}</Text>
                  <TextInput
                    style={styles.textInput}
                    value={form.orderPrefix || 'ORD'}
                    onChangeText={(val) => updateField({ orderPrefix: val.toUpperCase() })}
                    placeholder="e.g. ORD"
                    autoCapitalize="characters"
                    placeholderTextColor={COLORS.textPlaceholder}
                  />
                </View>

                {/* Station Routing */}
                <Text style={styles.inputLabel}>{t("Kitchen Station Routing:")}</Text>
                <View style={styles.presetWrap}>
                  {(['ALL', 'KITCHEN', 'BAR'] as const).map((st) => (
                    <TouchableOpacity
                      key={st}
                      style={[
                        styles.presetPill,
                        (form.kotStation || 'ALL') === st && styles.presetPillActive,
                        { flex: 1, alignItems: 'center' },
                      ]}
                      onPress={() => updateField({ kotStation: st })}
                    >
                      <Text
                        style={[
                          styles.presetPillText,
                          (form.kotStation || 'ALL') === st && styles.presetPillTextActive,
                        ]}
                      >
                        {st}
                      </Text>
                    </TouchableOpacity>
                  ))}
                </View>

                {/* Enabled Channels */}
                <Text style={[styles.inputLabel, { marginTop: SPACING.sm }]}>{t("Active Dining Channels:")}</Text>
                {[
                  { key: 'dineInEnabled' as const, label: 'Enable Dine-In Service', val: form.dineInEnabled !== false },
                  { key: 'takeawayEnabled' as const, label: 'Enable Takeaway / Parcel Orders', val: form.takeawayEnabled !== false },
                  { key: 'deliveryEnabled' as const, label: 'Enable Delivery Orders', val: form.deliveryEnabled !== false },
                ].map((item) => (
                  <View key={item.key} style={styles.switchRow}>
                    <Text style={styles.switchLabel}>{item.label}</Text>
                    <Switch
                      value={item.val}
                      onValueChange={(val) => updateField({ [item.key]: val })}
                      trackColor={{ false: '#E2E8F0', true: COLORS.primary }}
                      thumbColor={COLORS.surface}
                    />
                  </View>
                ))}

                {/* Audio chime & delay warning */}
                <View style={styles.switchRow}>
                  <View style={{ flex: 1 }}>
                    <Text style={styles.switchLabel}>{t("Kitchen Audio Alert Chime")}</Text>
                    <Text style={styles.switchSub}>{t("Plays bell alert sound on kitchen screen when new order arrives.")}</Text>
                  </View>
                  <Switch
                    value={form.kitchenSoundEnabled ?? true}
                    onValueChange={(val) => updateField({ kitchenSoundEnabled: val })}
                    trackColor={{ false: '#E2E8F0', true: COLORS.primary }}
                    thumbColor={COLORS.surface}
                  />
                </View>

                <View style={[styles.inputGroup, { marginTop: SPACING.md }]}>
                  <Text style={styles.inputLabel}>{t("KOT Delay Warning Threshold (Minutes)")}</Text>
                  <TextInput
                    style={styles.textInput}
                    keyboardType="numeric"
                    value={String(form.orderDelayThresholdMins || 15)}
                    onChangeText={(val) => updateField({ orderDelayThresholdMins: parseInt(val, 10) || 15 })}
                    placeholder="15"
                    placeholderTextColor={COLORS.textPlaceholder}
                  />
                  <Text style={styles.fieldHint}>{t("Orders pending longer than this threshold highlight in yellow on kitchen queue.")}</Text>
                </View>
              </View>
            </View>
          )}

          {/* ========================================================================= */}
          {/* 9. LANGUAGE & REGIONAL TAB                                                */}
          {/* ========================================================================= */}
          {activeTab === 'language' && form && (
            <View style={styles.sectionWrap}>
              <View style={[styles.panelCard, SHADOWS.card]}>
                <Text style={styles.panelTitle}>{t('Regional & App Language')}</Text>

                {AVAILABLE_LANGUAGES.map((lang) => (
                  <TouchableOpacity
                    key={lang.code}
                    style={[
                      styles.langRow,
                      form.language === lang.code && styles.langRowActive,
                    ]}
                    onPress={async () => {
                      updateField({ language: lang.code });
                      await setAppLanguage(lang.code);
                      try {
                        await settingsService.updateSettings(businessId, { language: lang.code });
                      } catch (e) {
                        console.warn('Failed to update language in settings:', e);
                      }
                    }}
                  >
                    <View>
                      <Text style={[styles.langName, form.language === lang.code && { color: COLORS.primary }]}>
                        {lang.name}
                      </Text>
                      <Text style={styles.langSub}>{t(lang.sub)}</Text>
                    </View>
                    {form.language === lang.code ? (
                      <Feather name="check-circle" size={18} color={COLORS.primary} />
                    ) : null}
                  </TouchableOpacity>
                ))}
              </View>
            </View>
          )}

          {/* ========================================================================= */}
          {/* 10. SECURITY & DATA RESET TAB (Account)                                   */}
          {/* ========================================================================= */}
          {activeTab === 'account' && form && (
            <View style={styles.sectionWrap}>
              {/* Terminal PIN Card */}
              <View style={[styles.panelCard, SHADOWS.card]}>
                <View style={{ flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' }}>
                  <View style={{ flex: 1 }}>
                    <View style={{ flexDirection: 'row', alignItems: 'center', gap: 8 }}>
                      <Feather name="lock" size={16} color={COLORS.primary} />
                      <Text style={styles.panelTitle}>{t("Manager Authorization PIN")}</Text>
                    </View>
                  </View>
                  <TouchableOpacity
                    style={styles.addTenderHeaderBtn}
                    onPress={() => setPasswordModalVisible(true)}
                  >
                    <Feather name="key" size={13} color={COLORS.textOnPrimary} />
                    <Text style={styles.addTenderHeaderBtnText}>{t("Change PIN")}</Text>
                  </TouchableOpacity>
                </View>
              </View>

              {/* Backend Server Connection Card */}
              <View style={[styles.panelCard, SHADOWS.card]}>
                <View style={{ flexDirection: 'row', alignItems: 'center', gap: 8, marginBottom: 8 }}>
                  <Feather name="server" size={17} color={COLORS.primary} />
                  <Text style={styles.panelTitle}>{t("Backend Server Connection")}</Text>
                </View>

                <View style={{ backgroundColor: COLORS.subtle, padding: SPACING.sm + 2, borderRadius: RADIUS.md, marginVertical: 6 }}>
                  <Text style={{ fontSize: 11, color: COLORS.textSecondary }}>{t("Active Endpoint:")}</Text>
                  <Text style={{ fontSize: 12, fontWeight: '800', color: COLORS.textPrimary, marginTop: 2 }}>
                    {activeServerUrl || `http://${serverIpInput}:8080/api`}
                  </Text>
                </View>

                <View style={[styles.inputGroup, { marginTop: 8 }]}>
                  <Text style={styles.inputLabel}>{t("Billing Computer WiFi IP")}</Text>
                  <TextInput
                    style={styles.textInput}
                    value={serverIpInput}
                    onChangeText={setServerIpInput}
                    placeholder="192.168.1.79"
                    keyboardType="numeric"
                    placeholderTextColor={COLORS.textPlaceholder}
                    autoCapitalize="none"
                  />
                </View>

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
                      <Text style={{ fontSize: 12, fontWeight: '800', color: COLORS.textOnPrimary }}>{t("Connect & Save IP")}</Text>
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
                      <Text style={styles.panelTitle}>{t("Export Configuration Backup")}</Text>
                    </View>
                  </View>
                  <TouchableOpacity
                    style={styles.exportBtn}
                    onPress={handleExportBackup}
                  >
                    <Feather name="share-2" size={13} color={COLORS.textPrimary} />
                    <Text style={styles.exportBtnText}>{t("Export")}</Text>
                  </TouchableOpacity>
                </View>
              </View>

              {/* Danger Zone: Factory Reset */}
              <View style={[styles.panelCard, { borderColor: '#FCA5A5', backgroundColor: '#FEF2F2' }]}>
                <View style={{ flexDirection: 'row', alignItems: 'center', gap: 8, marginBottom: 4 }}>
                  <Feather name="alert-triangle" size={17} color="#DC2626" />
                  <Text style={[styles.panelTitle, { color: '#991B1B' }]}>{t("Danger Zone: Factory Reset")}</Text>
                </View>
                <Text style={[styles.panelSubtitle, { color: '#B91C1C' }]}>{t("Restores initial default settings and resets demo data. This action cannot be undone.")}</Text>

                <TouchableOpacity
                  style={styles.dangerResetBtn}
                  onPress={() => setResetModalVisible(true)}
                >
                  <Feather name="rotate-ccw" size={14} color="#FFFFFF" />
                  <Text style={styles.dangerResetBtnText}>{t("Reset Cafe System to Defaults")}</Text>
                </TouchableOpacity>
              </View>
            </View>
          )}

          {/* Sticky Floating Save / Discard Bar (when isDirty) */}
          {isDirty && (
            <View style={styles.bottomActionBar}>
              <TouchableOpacity style={styles.discardBtn} onPress={handleDiscard}>
                <Feather name="rotate-ccw" size={14} color={COLORS.textSecondary} />
                <Text style={styles.discardBtnText}>{t("Discard")}</Text>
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
                    <Text style={styles.saveBtnText}>{t("Save Settings")}</Text>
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
                <Text style={styles.modalTitle}>{t("Add Payment Method")}</Text>
              </View>
              <TouchableOpacity onPress={() => setAddMethodModalVisible(false)}>
                <Feather name="x" size={18} color={COLORS.textSecondary} />
              </TouchableOpacity>
            </View>

            <View style={styles.inputGroup}>
              <Text style={styles.inputLabel}>{t("Method Name *")}</Text>
              <TextInput
                style={styles.textInput}
                placeholder="e.g. Sodexo Meal Card, Swiggy, Zomato"
                placeholderTextColor={COLORS.textPlaceholder}
                value={newMethodName}
                onChangeText={setNewMethodName}
              />
            </View>

            <Text style={[styles.inputLabel, { marginTop: 4 }]}>{t("Quick Suggestions:")}</Text>
            <View style={styles.suggestionChipsWrap}>
              {[
                'Sodexo / Meal Card',
                'Swiggy / Zomato Pay',
                'Loyalty Reward Points',
                'Bank Transfer / NEFT',
                'Cheque Payment',
                'Gift Voucher',
              ].map((sugg) => (
                <TouchableOpacity
                  key={sugg}
                  style={styles.suggestionChip}
                  onPress={() => setNewMethodName(sugg)}
                  activeOpacity={0.7}
                >
                  <Text style={styles.suggestionChipText}>{sugg}</Text>
                </TouchableOpacity>
              ))}
            </View>

            <View style={styles.modalBtnRow}>
              <TouchableOpacity
                style={styles.modalCancelBtn}
                onPress={() => {
                  setNewMethodName('');
                  setAddMethodModalVisible(false);
                }}
              >
                <Text style={styles.modalCancelText}>{t("Cancel")}</Text>
              </TouchableOpacity>

              <TouchableOpacity
                style={styles.modalConfirmBtn}
                onPress={handleAddPaymentMethod}
              >
                <Feather name="plus" size={15} color={COLORS.textOnPrimary} />
                <Text style={styles.modalConfirmText}>{t("Add Method")}</Text>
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
                <Text style={styles.modalTitle}>{t("Add Floor Table")}</Text>
              </View>
              <TouchableOpacity onPress={() => setAddTableModalVisible(false)}>
                <Feather name="x" size={18} color={COLORS.textSecondary} />
              </TouchableOpacity>
            </View>

            <View style={styles.inputGroup}>
              <Text style={styles.inputLabel}>{t("Table Number / Code *")}</Text>
              <TextInput
                style={styles.textInput}
                placeholder={`e.g. ${form?.tablePrefix || 'T'}-${tables.length + 1}`}
                placeholderTextColor={COLORS.textPlaceholder}
                value={newTableNumber}
                onChangeText={setNewTableNumber}
              />
            </View>

            <View style={styles.row2}>
              <View style={[styles.inputGroup, { flex: 1 }]}>
                <Text style={styles.inputLabel}>{t("Seating Capacity")}</Text>
                <TextInput
                  style={styles.textInput}
                  keyboardType="numeric"
                  value={newTableCapacity}
                  onChangeText={setNewTableCapacity}
                  placeholder="4"
                  placeholderTextColor={COLORS.textPlaceholder}
                />
              </View>

              <View style={[styles.inputGroup, { flex: 1 }]}>
                <Text style={styles.inputLabel}>{t("Floor Section")}</Text>
                <TextInput
                  style={styles.textInput}
                  value={newTableSection}
                  onChangeText={setNewTableSection}
                  placeholder="Main Hall"
                  placeholderTextColor={COLORS.textPlaceholder}
                />
              </View>
            </View>

            <View style={styles.modalBtnRow}>
              <TouchableOpacity
                style={styles.modalCancelBtn}
                onPress={() => setAddTableModalVisible(false)}
              >
                <Text style={styles.modalCancelText}>{t("Cancel")}</Text>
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
                    <Text style={styles.modalConfirmText}>{t("Create Table")}</Text>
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
              <Text style={styles.modalTitle}>{t("Select State & GST Code")}</Text>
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
                    updateField({ state: `${st.name} (${st.code})` });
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
                <Text style={styles.modalTitle}>{t("Manager Authorization PIN")}</Text>
              </View>
              <TouchableOpacity onPress={() => setPasswordModalVisible(false)}>
                <Feather name="x" size={18} color={COLORS.textSecondary} />
              </TouchableOpacity>
            </View>

            <View style={styles.inputGroup}>
              <Text style={styles.inputLabel}>{t("Current PIN")}</Text>
              <TextInput
                style={styles.textInput}
                secureTextEntry
                keyboardType="numeric"
                maxLength={6}
                value={currentPin}
                onChangeText={setCurrentPin}
                placeholder="Enter current PIN"
                placeholderTextColor={COLORS.textPlaceholder}
              />
            </View>

            <View style={styles.inputGroup}>
              <Text style={styles.inputLabel}>{t("New 4-Digit PIN")}</Text>
              <TextInput
                style={styles.textInput}
                secureTextEntry
                keyboardType="numeric"
                maxLength={6}
                value={newPin}
                onChangeText={setNewPin}
                placeholder="e.g. 1234"
                placeholderTextColor={COLORS.textPlaceholder}
              />
            </View>

            <View style={styles.inputGroup}>
              <Text style={styles.inputLabel}>{t("Confirm New PIN")}</Text>
              <TextInput
                style={styles.textInput}
                secureTextEntry
                keyboardType="numeric"
                maxLength={6}
                value={confirmPin}
                onChangeText={setConfirmPin}
                placeholder="Re-enter new PIN"
                placeholderTextColor={COLORS.textPlaceholder}
              />
            </View>

            <View style={styles.modalBtnRow}>
              <TouchableOpacity
                style={styles.modalCancelBtn}
                onPress={() => setPasswordModalVisible(false)}
              >
                <Text style={styles.modalCancelText}>{t("Cancel")}</Text>
              </TouchableOpacity>

              <TouchableOpacity
                style={styles.modalConfirmBtn}
                onPress={handleSavePin}
              >
                <Feather name="check" size={15} color={COLORS.textOnPrimary} />
                <Text style={styles.modalConfirmText}>{t("Update PIN")}</Text>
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
              <Text style={[styles.modalTitle, { color: '#991B1B' }]}>{t("Confirm Factory Reset")}</Text>
            </View>

            <Text style={{ fontSize: 12, color: COLORS.textSecondary, marginBottom: 16, lineHeight: 18 }}>{t("Are you sure you want to restore the cafe terminal configuration to defaults?\n              This will restore standard payment modes, GST rates, and table numbering defaults.")}</Text>

            <View style={styles.modalBtnRow}>
              <TouchableOpacity
                style={styles.modalCancelBtn}
                onPress={() => setResetModalVisible(false)}
              >
                <Text style={styles.modalCancelText}>{t("Cancel")}</Text>
              </TouchableOpacity>

              <TouchableOpacity
                style={[styles.modalConfirmBtn, { backgroundColor: '#DC2626' }]}
                onPress={handleResetData}
              >
                <Text style={styles.modalConfirmText}>{t("Confirm Reset")}</Text>
              </TouchableOpacity>
            </View>
          </View>
        </View>
      </Modal>

      {/* Mobile Bluetooth Thermal Printer Modal */}
      <BluetoothPrinterModal
        visible={btModalVisible}
        onClose={() => {
          setBtModalVisible(false);
          setConnectedBtDevice(bluetoothThermalService.getConnectedPrinter());
        }}
        onPrinterConnected={(dev) => setConnectedBtDevice(dev)}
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
  syncedPill: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    backgroundColor: '#ECFDF5',
    borderWidth: 1,
    borderColor: '#A7F3D0',
    paddingHorizontal: 8,
    paddingVertical: 4,
    borderRadius: RADIUS.pill,
  },
  syncedPillText: {
    fontSize: 10,
    fontWeight: '800',
    color: '#047857',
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
    gap: 8,
  },
  deleteTenderBtn: {
    padding: 6,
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
});
