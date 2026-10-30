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
} from 'react-native';
import { useAuth } from '../context/AuthContext';
import { settingsService, tableService } from '../services/cafeApi';
import { CafeSettingsConfig, CafeTable } from '../types';
import { CafeHeader } from '../components/CafeHeader';
import { COLORS, FONT_SIZES, RADIUS, SHADOWS, SPACING } from '../theme/cafeTheme';
import { Feather } from '@expo/vector-icons';
import { GsapScreenWrapper } from '../components/GsapScreenWrapper';
import { BluetoothPrinterModal } from '../components/BluetoothPrinterModal';
import { bluetoothThermalService, BluetoothPrinterDevice } from '../services/bluetoothThermalPrinterService';

type SettingsTab =
  | 'business'
  | 'tax'
  | 'payments'
  | 'receipt'
  | 'printer'
  | 'tables'
  | 'pos'
  | 'orders'
  | 'language';

export const SettingsScreen: React.FC = () => {
  const { businessId, user, logout, token } = useAuth();

  const [activeTab, setActiveTab] = useState<SettingsTab>('business');
  const [form, setForm] = useState<CafeSettingsConfig | null>(null);
  const [savedForm, setSavedForm] = useState<CafeSettingsConfig | null>(null);
  const [tables, setTables] = useState<CafeTable[]>([]);
  const [loading, setLoading] = useState<boolean>(true);
  const [saving, setSaving] = useState<boolean>(false);
  const [refreshing, setRefreshing] = useState<boolean>(false);
  const [btModalVisible, setBtModalVisible] = useState<boolean>(false);
  const [connectedPrinter, setConnectedPrinter] = useState<BluetoothPrinterDevice | null>(
    bluetoothThermalService.getConnectedPrinter()
  );

  useEffect(() => {
    setConnectedPrinter(bluetoothThermalService.getConnectedPrinter());
  }, [activeTab]);

  const loadData = useCallback(async () => {
    try {
      const [fetchedSettings, fetchedTables] = await Promise.all([
        settingsService.getSettings(businessId),
        tableService.getTables(businessId).catch(() => []),
      ]);
      setForm(fetchedSettings);
      setSavedForm(fetchedSettings);
      setTables(fetchedTables);
    } catch (e) {
      console.warn('Settings load error', e);
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  }, [businessId]);

  useEffect(() => {
    loadData();
  }, [loadData, token]);

  const onRefresh = () => {
    setRefreshing(true);
    loadData();
  };

  const isDirty = useMemo(() => {
    return JSON.stringify(form) !== JSON.stringify(savedForm);
  }, [form, savedForm]);

  const updateField = (updates: Partial<CafeSettingsConfig>) => {
    if (form) {
      setForm({ ...form, ...updates });
    }
  };

  const handleSave = async () => {
    if (!form) return;
    if (!form.restaurantName?.trim()) {
      Alert.alert('Required', 'Cafe Name cannot be empty.');
      return;
    }

    setSaving(true);
    try {
      const updated = await settingsService.updateSettings(businessId, form);
      setForm(updated);
      setSavedForm(updated);
      Alert.alert('Success', 'Cafe settings updated and synchronized across all POS terminals!');
    } catch (e: any) {
      Alert.alert('Save Failed', e.message || 'Could not save settings');
    } finally {
      setSaving(false);
    }
  };

  const handleDiscard = () => {
    setForm(savedForm);
  };

  const handleLogout = () => {
    Alert.alert('Sign Out', 'Are you sure you want to log out of this terminal?', [
      { text: 'Cancel', style: 'cancel' },
      { text: 'Log Out', style: 'destructive', onPress: logout },
    ]);
  };

  if (loading && !refreshing) {
    return (
      <View style={styles.centerContainer}>
        <ActivityIndicator size="large" color={COLORS.primary} />
        <Text style={styles.loadingText}>Loading settings & configuration...</Text>
      </View>
    );
  }

  return (
    <View style={styles.container}>
      <CafeHeader
        title="Settings & Preferences"
        subtitle={`Role: ${user?.role || 'ADMIN'} • ${form?.restaurantName || 'Cafe Management'}`}
        rightAction={
          <View style={{ flexDirection: 'row', gap: 8 }}>
            {isDirty && (
              <TouchableOpacity
                onPress={handleSave}
                disabled={saving}
                style={[styles.saveHeaderBtn, saving && { opacity: 0.6 }]}
              >
                {saving ? (
                  <ActivityIndicator size="small" color={COLORS.textOnPrimary} />
                ) : (
                  <>
                    <Feather name="check" size={15} color={COLORS.textOnPrimary} />
                    <Text style={styles.saveHeaderBtnText}>Save</Text>
                  </>
                )}
              </TouchableOpacity>
            )}
            <TouchableOpacity onPress={handleLogout} style={styles.logoutHeaderBtn}>
              <Feather name="log-out" size={17} color={COLORS.error} />
            </TouchableOpacity>
          </View>
        }
      />

      <GsapScreenWrapper duration={0.4} slideDistance={14}>
        {/* Horizontal Tab Navigation Bar (Vite 1:1) */}
      <View style={styles.tabNavBar}>
        <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={styles.tabNavScroll}>
          {[
            { id: 'business' as const, label: 'Profile', icon: 'home' as const },
            { id: 'tax' as const, label: 'Tax & GST', icon: 'percent' as const },
            { id: 'payments' as const, label: 'Payments', icon: 'credit-card' as const },
            { id: 'receipt' as const, label: 'Receipt Slip', icon: 'file-text' as const },
            { id: 'printer' as const, label: 'Printer / KOT', icon: 'printer' as const },
            { id: 'tables' as const, label: 'Tables Floor', icon: 'grid' as const },
            { id: 'pos' as const, label: 'POS Terminal', icon: 'shopping-bag' as const },
            { id: 'language' as const, label: 'Language', icon: 'globe' as const },
          ].map((tab) => (
            <TouchableOpacity
              key={tab.id}
              style={[styles.tabItem, activeTab === tab.id && styles.tabItemActive]}
              onPress={() => setActiveTab(tab.id)}
            >
              <Feather
                name={tab.icon}
                size={14}
                color={activeTab === tab.id ? COLORS.textOnPrimary : COLORS.textSecondary}
              />
              <Text
                style={[
                  styles.tabItemText,
                  activeTab === tab.id && styles.tabItemTextActive,
                ]}
              >
                {tab.label}
              </Text>
            </TouchableOpacity>
          ))}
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
          <View>
            <View style={[styles.panelCard, SHADOWS.card]}>
              <Text style={styles.panelTitle}>Store Profile & Identity</Text>
              <Text style={styles.panelSubtitle}>Configure your cafe brand, contact details, and location.</Text>

              <View style={styles.inputGroup}>
                <Text style={styles.inputLabel}>Cafe / Restaurant Name *</Text>
                <TextInput
                  style={styles.textInput}
                  value={form.restaurantName}
                  onChangeText={(val) => updateField({ restaurantName: val })}
                  placeholder="e.g. Blue Tokai Cafe"
                  placeholderTextColor={COLORS.textPlaceholder}
                />
              </View>

              <View style={styles.inputGroup}>
                <Text style={styles.inputLabel}>Tagline / Motto</Text>
                <TextInput
                  style={styles.textInput}
                  value={form.tagline || ''}
                  onChangeText={(val) => updateField({ tagline: val })}
                  placeholder="Freshly brewed moments"
                  placeholderTextColor={COLORS.textPlaceholder}
                />
              </View>

              <View style={styles.inputGroup}>
                <Text style={styles.inputLabel}>Contact Phone Number</Text>
                <TextInput
                  style={styles.textInput}
                  value={form.phone || ''}
                  onChangeText={(val) => updateField({ phone: val })}
                  keyboardType="phone-pad"
                  placeholder="10-digit mobile number"
                  placeholderTextColor={COLORS.textPlaceholder}
                />
              </View>

              <View style={styles.inputGroup}>
                <Text style={styles.inputLabel}>Support Email Address</Text>
                <TextInput
                  style={styles.textInput}
                  value={form.email || ''}
                  onChangeText={(val) => updateField({ email: val })}
                  keyboardType="email-address"
                  autoCapitalize="none"
                  placeholder="hello@mycafe.com"
                  placeholderTextColor={COLORS.textPlaceholder}
                />
              </View>

              <View style={styles.inputGroup}>
                <Text style={styles.inputLabel}>Store Address</Text>
                <TextInput
                  style={[styles.textInput, { height: 65, textAlignVertical: 'top' }]}
                  multiline
                  value={form.address || ''}
                  onChangeText={(val) => updateField({ address: val })}
                  placeholder="Shop #, Street, Locality"
                  placeholderTextColor={COLORS.textPlaceholder}
                />
              </View>
            </View>
          </View>
        )}

        {/* ========================================================================= */}
        {/* 2. TAX & GST CONFIGURATION TAB                                            */}
        {/* ========================================================================= */}
        {activeTab === 'tax' && form && (
          <View>
            <View style={[styles.panelCard, SHADOWS.card]}>
              <Text style={styles.panelTitle}>GST & Tax Scheme</Text>
              <Text style={styles.panelSubtitle}>Configure CGST, SGST splitting, inclusive pricing, and service charge.</Text>

              {/* Master GST Switch */}
              <View style={styles.switchRow}>
                <View style={{ flex: 1 }}>
                  <Text style={styles.switchLabel}>Enable GST Billing</Text>
                  <Text style={styles.switchSub}>Apply tax breakdown to POS orders and bills.</Text>
                </View>
                <Switch
                  value={form.gstRegistered ?? true}
                  onValueChange={(val) => updateField({ gstRegistered: val })}
                  trackColor={{ false: '#E2E8F0', true: COLORS.success }}
                  thumbColor={COLORS.surface}
                />
              </View>

              <View style={styles.inputGroup}>
                <Text style={styles.inputLabel}>GSTIN (15-character ID)</Text>
                <TextInput
                  style={styles.textInput}
                  value={form.gstin || ''}
                  onChangeText={(val) => updateField({ gstin: val })}
                  placeholder="27ABCDE1234F1Z5"
                  autoCapitalize="characters"
                  placeholderTextColor={COLORS.textPlaceholder}
                />
              </View>

              {/* GST Preset Buttons (Vite 1:1) */}
              <Text style={[styles.inputLabel, { marginTop: SPACING.sm }]}>Standard GST Slabs:</Text>
              <View style={styles.presetWrap}>
                {[
                  { label: '0% Exempt', rate: 0 },
                  { label: '5% Standard Cafe', rate: 5 },
                  { label: '12% Bakery', rate: 12 },
                  { label: '18% AC Dining', rate: 18 },
                ].map((preset) => (
                  <TouchableOpacity
                    key={preset.rate}
                    style={[
                      styles.presetPill,
                      form.taxRate === preset.rate && styles.presetPillActive,
                    ]}
                    onPress={() => updateField({ taxRate: preset.rate })}
                  >
                    <Text
                      style={[
                        styles.presetPillText,
                        form.taxRate === preset.rate && styles.presetPillTextActive,
                      ]}
                    >
                      {preset.label}
                    </Text>
                  </TouchableOpacity>
                ))}
              </View>

              {/* Tax Inclusive Switch */}
              <View style={styles.switchRow}>
                <View style={{ flex: 1 }}>
                  <Text style={styles.switchLabel}>Tax-Inclusive Menu Prices</Text>
                  <Text style={styles.switchSub}>Menu item prices include GST.</Text>
                </View>
                <Switch
                  value={form.taxInclusive ?? false}
                  onValueChange={(val) => updateField({ taxInclusive: val })}
                  trackColor={{ false: '#E2E8F0', true: COLORS.primary }}
                  thumbColor={COLORS.surface}
                />
              </View>

              {/* Service Charge Switch */}
              <View style={styles.switchRow}>
                <View style={{ flex: 1 }}>
                  <Text style={styles.switchLabel}>Apply Service Charge</Text>
                  <Text style={styles.switchSub}>Optional service surcharge (e.g. 5%).</Text>
                </View>
                <Switch
                  value={form.serviceChargeEnabled ?? false}
                  onValueChange={(val) => updateField({ serviceChargeEnabled: val })}
                  trackColor={{ false: '#E2E8F0', true: COLORS.primary }}
                  thumbColor={COLORS.surface}
                />
              </View>
            </View>
          </View>
        )}

        {/* ========================================================================= */}
        {/* 3. PAYMENT MODES TAB                                                      */}
        {/* ========================================================================= */}
        {activeTab === 'payments' && form && (
          <View>
            <View style={[styles.panelCard, SHADOWS.card]}>
              <Text style={styles.panelTitle}>Payment Tenders</Text>
              <Text style={styles.panelSubtitle}>Enable payment options available during checkout.</Text>

              {[
                { key: 'enableCash' as const, label: 'Cash in Till', icon: 'dollar-sign' as const, color: '#16A34A' },
                { key: 'enableUPI' as const, label: 'UPI / QR Code', icon: 'smartphone' as const, color: '#2563EB' },
                { key: 'enableCard' as const, label: 'Card (POS Machine)', icon: 'credit-card' as const, color: '#7C3AED' },
                { key: 'enableWallet' as const, label: 'Digital Wallets', icon: 'pocket' as const, color: '#D97706' },
                { key: 'enableDue' as const, label: 'Khata / Customer Due', icon: 'book' as const, color: '#C18553' },
              ].map((m) => (
                <View key={m.key} style={styles.switchRow}>
                  <View style={{ flexDirection: 'row', alignItems: 'center', gap: 10, flex: 1 }}>
                    <View style={[styles.tenderIconBox, { backgroundColor: m.color + '15' }]}>
                      <Feather name={m.icon} size={16} color={m.color} />
                    </View>
                    <Text style={styles.switchLabel}>{m.label}</Text>
                  </View>
                  <Switch
                    value={(form as any)[m.key] ?? true}
                    onValueChange={(val) => updateField({ [m.key]: val } as any)}
                    trackColor={{ false: '#E2E8F0', true: m.color }}
                    thumbColor={COLORS.surface}
                  />
                </View>
              ))}
            </View>
          </View>
        )}

        {/* ========================================================================= */}
        {/* 4. RECEIPT & BILL DESIGN TAB                                              */}
        {/* ========================================================================= */}
        {activeTab === 'receipt' && form && (
          <View>
            <View style={[styles.panelCard, SHADOWS.card]}>
              <Text style={styles.panelTitle}>Thermal Receipt Design</Text>
              <Text style={styles.panelSubtitle}>Customize invoice header, footer, width, and customer info.</Text>

              {/* Paper Width Selector */}
              <Text style={styles.inputLabel}>Thermal Paper Width:</Text>
              <View style={styles.presetWrap}>
                {(['80mm', '58mm'] as const).map((w) => (
                  <TouchableOpacity
                    key={w}
                    style={[
                      styles.presetPill,
                      form.paperWidth === w && styles.presetPillActive,
                      { flex: 1, alignItems: 'center' },
                    ]}
                    onPress={() => updateField({ paperWidth: w })}
                  >
                    <Text
                      style={[
                        styles.presetPillText,
                        form.paperWidth === w && styles.presetPillTextActive,
                      ]}
                    >
                      {w === '80mm' ? '80mm (Standard 3-Inch)' : '58mm (Compact 2-Inch)'}
                    </Text>
                  </TouchableOpacity>
                ))}
              </View>

              <View style={styles.inputGroup}>
                <Text style={styles.inputLabel}>Receipt Header Greeting</Text>
                <TextInput
                  style={styles.textInput}
                  value={form.receiptHeader || ''}
                  onChangeText={(val) => updateField({ receiptHeader: val })}
                  placeholder="Welcome to our Cafe!"
                  placeholderTextColor={COLORS.textPlaceholder}
                />
              </View>

              <View style={styles.inputGroup}>
                <Text style={styles.inputLabel}>Receipt Footer Message</Text>
                <TextInput
                  style={styles.textInput}
                  value={form.receiptFooter || ''}
                  onChangeText={(val) => updateField({ receiptFooter: val })}
                  placeholder="Thank you, visit again!"
                  placeholderTextColor={COLORS.textPlaceholder}
                />
              </View>

              <View style={styles.switchRow}>
                <View style={{ flex: 1 }}>
                  <Text style={styles.switchLabel}>Print GSTIN on Bill</Text>
                  <Text style={styles.switchSub}>Show tax registration on paper slip.</Text>
                </View>
                <Switch
                  value={form.showGstin ?? true}
                  onValueChange={(val) => updateField({ showGstin: val })}
                  trackColor={{ false: '#E2E8F0', true: COLORS.primary }}
                  thumbColor={COLORS.surface}
                />
              </View>
            </View>
          </View>
        )}

        {/* ========================================================================= */}
        {/* 5. PRINTER & HARDWARE TAB                                                 */}
        {/* ========================================================================= */}
        {activeTab === 'printer' && form && (
          <View style={{ gap: 14 }}>
            {/* Bluetooth Thermal Printer Hardware Card */}
            <View style={[styles.panelCard, SHADOWS.card]}>
              <View style={{ flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', marginBottom: 6 }}>
                <View style={{ flexDirection: 'row', alignItems: 'center', gap: 8 }}>
                  <Feather name="bluetooth" size={18} color={COLORS.primary} />
                  <Text style={styles.panelTitle}>Bluetooth Thermal Printer</Text>
                </View>
                <View
                  style={{
                    backgroundColor: connectedPrinter ? '#EDF5EE' : '#FAF0E4',
                    paddingHorizontal: 8,
                    paddingVertical: 3,
                    borderRadius: RADIUS.pill,
                    borderWidth: 1,
                    borderColor: connectedPrinter ? '#CCE6D1' : '#E8CFB8',
                  }}
                >
                  <Text
                    style={{
                      fontSize: 10,
                      fontWeight: '800',
                      color: connectedPrinter ? '#218653' : '#8C5B3D',
                    }}
                  >
                    {connectedPrinter ? 'CONNECTED' : 'DISCONNECTED'}
                  </Text>
                </View>
              </View>

              <Text style={styles.panelSubtitle}>
                Pair portable ESC/POS thermal printers (58mm / 80mm) for wireless Kitchen KOT and Customer Bill receipts.
              </Text>

              <View
                style={{
                  backgroundColor: COLORS.subtle,
                  borderRadius: RADIUS.md,
                  padding: SPACING.md,
                  marginVertical: SPACING.xs,
                  borderWidth: 1,
                  borderColor: COLORS.border,
                }}
              >
                <Text style={{ fontSize: 13, fontWeight: '800', color: COLORS.textPrimary }}>
                  {connectedPrinter ? connectedPrinter.name : 'No Bluetooth printer paired'}
                </Text>
                <Text style={{ fontSize: 11, color: COLORS.textSecondary, marginTop: 2 }}>
                  Paper Width: {bluetoothThermalService.getConfig().paperWidth} • Copies: {bluetoothThermalService.getConfig().copies}
                </Text>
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
                    paddingVertical: 10,
                    borderRadius: RADIUS.md,
                  }}
                  onPress={() => setBtModalVisible(true)}
                >
                  <Feather name="settings" size={15} color={COLORS.textOnPrimary} />
                  <Text style={{ fontSize: 12, fontWeight: '800', color: COLORS.textOnPrimary }}>
                    Setup / Pair Printer
                  </Text>
                </TouchableOpacity>

                <TouchableOpacity
                  style={{
                    flex: 1,
                    flexDirection: 'row',
                    alignItems: 'center',
                    justifyContent: 'center',
                    gap: 6,
                    backgroundColor: COLORS.surface,
                    paddingVertical: 10,
                    borderRadius: RADIUS.md,
                    borderWidth: 1.5,
                    borderColor: COLORS.border,
                  }}
                  onPress={async () => {
                    try {
                      await bluetoothThermalService.printTestSlip(form);
                      Alert.alert('Printed ✅', 'Test slip dispatched to thermal printer.');
                    } catch (e: any) {
                      Alert.alert('Print Error', e?.message || 'Check printer connection');
                    }
                  }}
                >
                  <Feather name="printer" size={15} color={COLORS.textPrimary} />
                  <Text style={{ fontSize: 12, fontWeight: '800', color: COLORS.textPrimary }}>
                    Print Test Slip
                  </Text>
                </TouchableOpacity>
              </View>
            </View>

            <View style={[styles.panelCard, SHADOWS.card]}>
              <Text style={styles.panelTitle}>Thermal Printer Routing</Text>
              <Text style={styles.panelSubtitle}>Configure Kitchen KOT ticket routing and auto-print.</Text>

              <View style={styles.inputGroup}>
                <Text style={styles.inputLabel}>KOT Routing Station</Text>
                <View style={styles.presetWrap}>
                  {(['ALL', 'KITCHEN', 'BAR'] as const).map((st) => (
                    <TouchableOpacity
                      key={st}
                      style={[
                        styles.presetPill,
                        form.kotStation === st && styles.presetPillActive,
                        { flex: 1, alignItems: 'center' },
                      ]}
                      onPress={() => updateField({ kotStation: st })}
                    >
                      <Text
                        style={[
                          styles.presetPillText,
                          form.kotStation === st && styles.presetPillTextActive,
                        ]}
                      >
                        {st}
                      </Text>
                    </TouchableOpacity>
                  ))}
                </View>
              </View>

              <View style={styles.switchRow}>
                <View style={{ flex: 1 }}>
                  <Text style={styles.switchLabel}>Auto-Send KOT on Order</Text>
                  <Text style={styles.switchSub}>Instantly route items to kitchen queue.</Text>
                </View>
                <Switch
                  value={true}
                  disabled
                  trackColor={{ false: '#E2E8F0', true: COLORS.success }}
                  thumbColor={COLORS.surface}
                />
              </View>
            </View>
          </View>
        )}

        {/* ========================================================================= */}
        {/* 6. TABLES & FLOOR SETUP TAB                                               */}
        {/* ========================================================================= */}
        {activeTab === 'tables' && form && (
          <View>
            <View style={[styles.panelCard, SHADOWS.card]}>
              <Text style={styles.panelTitle}>Floor Layout Configuration</Text>
              <Text style={styles.panelSubtitle}>{tables.length} Active Tables in Database.</Text>

              <View style={styles.inputGroup}>
                <Text style={styles.inputLabel}>Table Name Prefix</Text>
                <TextInput
                  style={styles.textInput}
                  value={form.tablePrefix || 'T'}
                  onChangeText={(val) => updateField({ tablePrefix: val })}
                  placeholder="e.g. T"
                  placeholderTextColor={COLORS.textPlaceholder}
                />
              </View>

              <View style={styles.tableStatsSummary}>
                <View style={styles.tableStatBox}>
                  <Text style={styles.tableStatVal}>{tables.length}</Text>
                  <Text style={styles.tableStatLbl}>Total Tables</Text>
                </View>
                <View style={styles.tableStatBox}>
                  <Text style={styles.tableStatVal}>
                    {tables.filter((t) => t.status === 'AVAILABLE').length}
                  </Text>
                  <Text style={styles.tableStatLbl}>Available</Text>
                </View>
                <View style={styles.tableStatBox}>
                  <Text style={styles.tableStatVal}>
                    {tables.filter((t) => t.status === 'OCCUPIED').length}
                  </Text>
                  <Text style={styles.tableStatLbl}>Occupied</Text>
                </View>
              </View>
            </View>
          </View>
        )}

        {/* ========================================================================= */}
        {/* 7. POS PREFERENCES TAB                                                    */}
        {/* ========================================================================= */}
        {activeTab === 'pos' && form && (
          <View>
            <View style={[styles.panelCard, SHADOWS.card]}>
              <Text style={styles.panelTitle}>POS Terminal Behavior</Text>
              <Text style={styles.panelSubtitle}>Default order types and quick billing options.</Text>

              <Text style={styles.inputLabel}>Default Order Mode:</Text>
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
            </View>
          </View>
        )}

        {/* ========================================================================= */}
        {/* 8. LANGUAGE & REGIONAL TAB                                                */}
        {/* ========================================================================= */}
        {activeTab === 'language' && form && (
          <View>
            <View style={[styles.panelCard, SHADOWS.card]}>
              <Text style={styles.panelTitle}>Regional Language</Text>
              <Text style={styles.panelSubtitle}>Select your UI and receipt display language.</Text>

              {[
                { code: 'English' as const, name: 'English', sub: 'Default' },
                { code: 'Hindi' as const, name: 'हिन्दी (Hindi)', sub: 'भारतीय भाषा' },
                { code: 'Marathi' as const, name: 'मराठी (Marathi)', sub: 'प्रादेशिक भाषा' },
              ].map((lang) => (
                <TouchableOpacity
                  key={lang.code}
                  style={[
                    styles.langRow,
                    form.language === lang.code && styles.langRowActive,
                  ]}
                  onPress={() => updateField({ language: lang.code })}
                >
                  <View>
                    <Text style={[styles.langName, form.language === lang.code && { color: COLORS.primary }]}>
                      {lang.name}
                    </Text>
                    <Text style={styles.langSub}>{lang.sub}</Text>
                  </View>
                  {form.language === lang.code ? (
                    <Feather name="check-circle" size={18} color={COLORS.primary} />
                  ) : null}
                </TouchableOpacity>
              ))}
            </View>
          </View>
        )}

        {/* Bottom Save / Discard Bar (when isDirty) */}
        {isDirty && (
          <View style={styles.bottomActionBar}>
            <TouchableOpacity style={styles.discardBtn} onPress={handleDiscard}>
              <Text style={styles.discardBtnText}>Discard</Text>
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
                  <Feather name="save" size={16} color={COLORS.textOnPrimary} />
                  <Text style={styles.saveBtnText}>Save Changes</Text>
                </>
              )}
            </TouchableOpacity>
          </View>
        )}
      </ScrollView>
      </GsapScreenWrapper>

      {/* Bluetooth Printer Setup Modal */}
      <BluetoothPrinterModal
        visible={btModalVisible}
        onClose={() => {
          setBtModalVisible(false);
          setConnectedPrinter(bluetoothThermalService.getConnectedPrinter());
        }}
        onPrinterConnected={(p) => setConnectedPrinter(p)}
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
  saveHeaderBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: COLORS.primary,
    paddingHorizontal: 12,
    paddingVertical: 6,
    borderRadius: RADIUS.pill,
    gap: 4,
  },
  saveHeaderBtnText: {
    color: COLORS.textOnPrimary,
    fontWeight: '800',
    fontSize: 11,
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
    gap: 8,
  },
  tabItem: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    paddingHorizontal: 14,
    paddingVertical: 7,
    borderRadius: RADIUS.pill,
    backgroundColor: COLORS.subtle,
  },
  tabItemActive: {
    backgroundColor: COLORS.primary,
  },
  tabItemText: {
    fontSize: FONT_SIZES.xs,
    fontWeight: '700',
    color: COLORS.textSecondary,
  },
  tabItemTextActive: {
    color: COLORS.textOnPrimary,
  },
  scrollContent: {
    padding: SPACING.md,
    paddingBottom: 100,
  },
  panelCard: {
    backgroundColor: COLORS.surface,
    borderRadius: RADIUS.lg,
    padding: SPACING.lg,
    borderWidth: 1,
    borderColor: COLORS.border,
    marginBottom: SPACING.md,
  },
  panelTitle: {
    fontSize: FONT_SIZES.md,
    fontWeight: '800',
    color: COLORS.textPrimary,
  },
  panelSubtitle: {
    fontSize: FONT_SIZES.xs,
    color: COLORS.textSecondary,
    marginTop: 2,
    marginBottom: SPACING.md,
  },
  inputGroup: {
    marginBottom: SPACING.md,
  },
  inputLabel: {
    fontSize: FONT_SIZES.xs,
    fontWeight: '700',
    color: COLORS.textSecondary,
    marginBottom: 6,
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
  switchRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingVertical: SPACING.sm,
    borderBottomWidth: 1,
    borderBottomColor: COLORS.borderSubtle,
  },
  switchLabel: {
    fontSize: FONT_SIZES.sm,
    fontWeight: '700',
    color: COLORS.textPrimary,
  },
  switchSub: {
    fontSize: FONT_SIZES.xs,
    color: COLORS.textPlaceholder,
    marginTop: 2,
  },
  presetWrap: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 6,
    marginVertical: SPACING.sm,
  },
  presetPill: {
    paddingHorizontal: 12,
    paddingVertical: 7,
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
  tenderIconBox: {
    width: 28,
    height: 28,
    borderRadius: RADIUS.sm,
    alignItems: 'center',
    justifyContent: 'center',
  },
  tableStatsSummary: {
    flexDirection: 'row',
    gap: SPACING.md,
    marginTop: SPACING.md,
  },
  tableStatBox: {
    flex: 1,
    backgroundColor: COLORS.canvas,
    borderRadius: RADIUS.md,
    padding: SPACING.md,
    alignItems: 'center',
    borderWidth: 1,
    borderColor: COLORS.borderSubtle,
  },
  tableStatVal: {
    fontSize: FONT_SIZES.xl,
    fontWeight: '800',
    color: COLORS.primary,
  },
  tableStatLbl: {
    fontSize: FONT_SIZES.xs,
    color: COLORS.textSecondary,
    marginTop: 2,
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
  bottomActionBar: {
    flexDirection: 'row',
    gap: SPACING.md,
    marginTop: SPACING.md,
  },
  discardBtn: {
    flex: 1,
    paddingVertical: SPACING.md,
    borderRadius: RADIUS.lg,
    borderWidth: 1,
    borderColor: COLORS.border,
    alignItems: 'center',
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
    paddingVertical: SPACING.md,
    borderRadius: RADIUS.lg,
    backgroundColor: COLORS.primary,
    gap: 6,
  },
  saveBtnText: {
    fontSize: FONT_SIZES.sm,
    fontWeight: '800',
    color: COLORS.textOnPrimary,
  },
});
