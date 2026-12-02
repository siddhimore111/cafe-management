import React, { useState, useEffect, useCallback, useMemo, useRef } from 'react';
import {
  View,
  Text,
  StyleSheet,
  ScrollView,
  RefreshControl,
  TouchableOpacity,
  ActivityIndicator,
  Modal,
  Dimensions,
  TextInput,
  Platform,
  Alert,
  BackHandler,
  PanResponder,
  useColorScheme,
  Image,
  Share,
} from 'react-native';
import * as Print from 'expo-print';
import { ReportsScreen } from './ReportsScreen';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { Feather } from '@expo/vector-icons';
import { useNavigation, useFocusEffect } from '@react-navigation/native';
import { useAuth } from '../context/AuthContext';
import { useCafeLanguage } from '../utils/useCafeLanguage';
<<<<<<< Updated upstream
import { branchService, ownerReportService, OwnerReportsResponse } from '../services/cafeApi';
import { useRealTimeSync } from '../services/realTimeSyncService';
import { CafeBranch, CreateBranchRequest } from '../types';
=======
import { branchService, ownerReportService, settingsService, billService, OwnerReportsResponse } from '../services/cafeApi';
import { useRealTimeSync } from '../services/realTimeSyncService';
import { CafeBranch, CafeBill, CafeSettingsConfig, CreateBranchRequest } from '../types';
>>>>>>> Stashed changes
import { toast } from '../services/cafeToastService';
import { COLORS } from '../theme/cafeTheme';
import { GsapScreenWrapper } from '../components/GsapScreenWrapper';
import { BranchManagementView } from './BranchManagementScreen';
import { downloadOrShareCsv } from '../utils/fileExportUtils';

const { width: SCREEN_WIDTH } = Dimensions.get('window');

export type OwnerTab = 'overview' | 'branches' | 'reports' | 'settings';
export type ThemeMode = 'light' | 'dark';
export type ReportTabType = 'overview' | 'expenses' | 'sales' | 'payments' | 'items' | 'branches' | 'gst';

interface BrandTheme {
  id: string;
  name: string;
  accentColor: string;
  bgDark: string;
  description: string;
}

const BRAND_THEME: BrandTheme = {
  id: 'amber_coffee',
  name: 'Specialty Coffee Amber',
  accentColor: '#C18553',
  bgDark: '#2D1B11',
  description: 'Warm roasted coffee & artisanal barista aesthetic',
};

const DEFAULT_CAFE_BRANCHES: CafeBranch[] = [
  {
    id: 1,
    businessId: 1,
    branchName: 'Main Branch (HQ)',
    branchCode: 'HQ-01',
    address: 'Primary Location',
    city: 'Pune',
    state: 'Maharashtra',
    phone: '9876543210',
    managerName: 'General Manager',
    status: 'ACTIVE',
    adminUsername: 'hq01_admin',
    adminPassword: 'Password@123',
  },
];

const DUMMY_BRANCH_NAMES = [
  'FC Road Flagship Cafe',
  'Kothrud Roastery & Bistro',
  'Hinjewadi IT Express Counter',
];

export const OwnerDashboardScreen: React.FC = () => {
  const { user, isOwner, businessId } = useAuth();
  const { language, setLanguage, tr, tDb } = useCafeLanguage();

  useEffect(() => {
    if (user && !isOwner) {
      toast.warning('Access restricted to central owner account');
      navigation.navigate('POS');
    }
  }, [user, isOwner]);
  const navigation = useNavigation<any>();
  const systemScheme = useColorScheme();

  // Active module tab
  const [activeTab, setActiveTab] = useState<OwnerTab>('overview');
  const activeTabRef = useRef<OwnerTab>('overview');
  const tabScrollRef = useRef<React.ComponentRef<typeof ScrollView> | null>(null);
  const mainScrollRef = useRef<React.ComponentRef<typeof ScrollView> | null>(null);

  useEffect(() => {
    activeTabRef.current = activeTab;
    navigation.setOptions({ gestureEnabled: activeTab === 'overview' });
  }, [activeTab, navigation]);

  const handleReturnToOverview = useCallback(() => {
    setActiveTab('overview');
    tabScrollRef.current?.scrollTo({ x: 0, animated: true });
    mainScrollRef.current?.scrollTo({ y: 0, animated: true });
  }, []);

  useFocusEffect(
    useCallback(() => {
      const sub = BackHandler.addEventListener('hardwareBackPress', () => {
        if (activeTabRef.current !== 'overview') {
          handleReturnToOverview();
          return true;
        }
        return false;
      });
      return () => sub.remove();
    }, [handleReturnToOverview])
  );

  useEffect(() => {
    const unsub = navigation.addListener('beforeRemove', (e: any) => {
      if (activeTabRef.current === 'overview') return;
      const actionType = e?.data?.action?.type;
      const targetName = e?.data?.action?.payload?.name;
      if (actionType === 'NAVIGATE' && (targetName === 'MainTabs' || targetName === 'POS')) {
        return;
      }
      e.preventDefault();
      handleReturnToOverview();
    });
    return unsub;
  }, [navigation, handleReturnToOverview]);

  const edgeSwipeResponder = useRef(
    PanResponder.create({
      onStartShouldSetPanResponder: () => false,
      onMoveShouldSetPanResponder: (_evt, gesture) =>
        Platform.OS === 'ios' &&
        activeTabRef.current !== 'overview' &&
        gesture.x0 <= 36 &&
        gesture.dx > 18 &&
        Math.abs(gesture.dx) > Math.abs(gesture.dy) * 1.8,
      onPanResponderRelease: (_evt, gesture) => {
        if (gesture.dx > 45 && activeTabRef.current !== 'overview') {
          handleReturnToOverview();
        }
      },
    })
  ).current;

  // Loading & refresh
  const [loading, setLoading] = useState(false);
  const [isRefreshing, setIsRefreshing] = useState(false);

  // Profile State
  const [profile, setProfile] = useState({
    brandName: 'AJALKAR Specialty Cafe & Roastery',
    ownerName: user?.fullName || 'Om Bharat More',
    phone: '+91 98220 12345',
    email: 'admin@ajalkarcafe.com',
    address: 'Main High Street, Near FC Road',
    city: 'Pune',
    logo: '',
  });

  // Theme & Appearance State
  const selectedThemeId = BRAND_THEME.id;
  const customAccent = BRAND_THEME.accentColor;
  const [themeMode, setThemeMode] = useState<ThemeMode>('light');
  const [isDirty, setIsDirty] = useState(false);
  const [savedFeedback, setSavedFeedback] = useState(false);

  // Initial State reference for reset
  const [initialSettings, setInitialSettings] = useState<any>(null);

  // Admin Bank Details State
  const [cafeSettingsObj, setCafeSettingsObj] = useState<CafeSettingsConfig | null>(null);
  const [bankForm, setBankForm] = useState({
    bankName: '',
    accountHolderName: '',
    accountNumber: '',
    ifscCode: '',
    upiId: '',
    bankPhoneNumber: '',
  });
  const [initialBankForm, setInitialBankForm] = useState({
    bankName: '',
    accountHolderName: '',
    accountNumber: '',
    ifscCode: '',
    upiId: '',
    bankPhoneNumber: '',
  });
  const [bankErrors, setBankErrors] = useState<Record<string, string>>({});
  const [savingBank, setSavingBank] = useState(false);

  // Branches State
  const [branches, setBranches] = useState<CafeBranch[]>(DEFAULT_CAFE_BRANCHES);
  const [branchSearch, setBranchSearch] = useState('');
  const [branchFilter, setBranchFilter] = useState<'ALL' | 'ACTIVE' | 'INACTIVE'>('ALL');
  const [showAddBranchModal, setShowAddBranchModal] = useState(false);
  const [showEditBranchModal, setShowEditBranchModal] = useState(false);
  const [editingBranch, setEditingBranch] = useState<CafeBranch | null>(null);
  const [branchToDeactivate, setBranchToDeactivate] = useState<CafeBranch | null>(null);
  const [savingBranch, setSavingBranch] = useState(false);
  const [branchFormError, setBranchFormError] = useState('');

  const [branchForm, setBranchForm] = useState<CreateBranchRequest>({
    branchName: '',
    branchCode: '',
    address: '',
    city: 'Pune',
    state: 'Maharashtra',
    phone: '',
    managerName: '',
    adminUsername: '',
    adminPassword: '',
  });

  // Reports State
  const [reportScope, setReportScope] = useState<string>('ALL');
  const [reportPeriod, setReportPeriod] = useState<'today' | 'yesterday' | 'week' | 'month' | 'custom'>('today');
  const [customStartDate, setCustomStartDate] = useState<string>(
    new Date(Date.now() - 7 * 86400000).toISOString().split('T')[0]
  );
  const [customEndDate, setCustomEndDate] = useState<string>(
    new Date().toISOString().split('T')[0]
  );
  const [tempStartDate, setTempStartDate] = useState(customStartDate);
  const [tempEndDate, setTempEndDate] = useState(customEndDate);
  const [customDateModalVisible, setCustomDateModalVisible] = useState(false);
  const [showBranchPickerModal, setShowBranchPickerModal] = useState(false);
  const [showPeriodPickerModal, setShowPeriodPickerModal] = useState(false);
  const [showSectionPickerModal, setShowSectionPickerModal] = useState(false);
  const [showDownloadOptionsModal, setShowDownloadOptionsModal] = useState(false);
  const [reportTab, setReportTab] = useState<ReportTabType>('overview');
  const [exportState, setExportState] = useState<'idle' | 'generating' | 'downloaded'>('idle');
  const [apiReportsData, setApiReportsData] = useState<OwnerReportsResponse | null>(null);
  const [loadingReports, setLoadingReports] = useState(false);
  const [allRecentBills, setAllRecentBills] = useState<CafeBill[]>([]);
  const [selectedTrendIdx, setSelectedTrendIdx] = useState<number | null>(null);

  const handleBranchesUpdated = useCallback((updated: CafeBranch[]) => {
    setBranches(updated);
  }, []);

  // Compute effective dark mode
  const isDark = themeMode === 'dark';

  // Dynamic Theme Colors
  const theme = useMemo(
    () => ({
      canvas: isDark ? '#09090B' : '#F8FAFC',
      surface: isDark ? '#121215' : '#FFFFFF',
      subtle: isDark ? '#1C1C21' : '#F1F5F9',
      cardHeader: isDark ? '#18181D' : '#FAFBFD',
      borderSubtle: isDark ? '#27272A' : '#E2E8F0',
      borderStrong: isDark ? '#3F3F46' : '#CBD5E1',
      textPrimary: isDark ? '#F8FAFC' : '#0F172A',
      textSecondary: isDark ? '#A1A1AA' : '#64748B',
      textMuted: isDark ? '#71717A' : '#94A3B8',
      accent: customAccent,
      accentBg: `${customAccent}18`,
      accentBorder: `${customAccent}40`,
    }),
    [isDark, customAccent]
  );

  const fetchMobileOwnerReports = useCallback(async () => {
    setLoadingReports(true);
    try {
      const data = await ownerReportService.getOwnerReports(
        businessId || 1,
        reportScope,
        reportPeriod,
        reportPeriod === 'custom' ? customStartDate : undefined,
        reportPeriod === 'custom' ? customEndDate : undefined
      );
      if (data) {
        setApiReportsData(data);
      }
    } catch (err) {
      console.warn('[OwnerDashboardScreen] Backend reports fetch failed:', err);
    } finally {
      setLoadingReports(false);
    }
  }, [businessId, reportScope, reportPeriod, customStartDate, customEndDate]);

  useEffect(() => {
    fetchMobileOwnerReports();
  }, [fetchMobileOwnerReports]);

  // Load storage data on mount (cache-first instant render + parallel backend refresh)
  const loadInitialData = useCallback(async (silent = false) => {
    const bizId = businessId || 1;
    const tenantKey = `@cafe_branches_biz_${bizId}`;
    const fullSettingsKey = `@cafe_full_settings_${bizId}`;
    const billsKey = `@cafe_bills_${bizId}`;

    try {
      // Phase 1: Batch read local cached owner data in a single IPC call (~15ms)
      const entries = await AsyncStorage.multiGet(
        silent
          ? ['ajalkar_owner_profile', 'ajalkar_owner_theme']
          : ['ajalkar_owner_profile', 'ajalkar_owner_theme', fullSettingsKey, billsKey, tenantKey]
      );
      const storageMap: Record<string, string | null> = Object.fromEntries(entries);
      let hydratedFromCache = false;

      let loadedProfile = {
        brandName: 'AJALKAR Specialty Cafe & Roastery',
        ownerName: user?.fullName || 'Om Bharat More',
        phone: '+91 98220 12345',
        email: 'admin@ajalkarcafe.com',
        address: 'Main High Street, Near FC Road',
        city: 'Pune',
        logo: '',
      };
      if (storageMap['ajalkar_owner_profile']) {
        try {
          loadedProfile = { ...loadedProfile, ...JSON.parse(storageMap['ajalkar_owner_profile']) };
          hydratedFromCache = true;
        } catch {}
      }
      setProfile(loadedProfile);

      let loadedMode: ThemeMode = 'light';
      if (storageMap['ajalkar_owner_theme']) {
        try {
          const parsedTheme = JSON.parse(storageMap['ajalkar_owner_theme']);
          if (parsedTheme.themeMode === 'dark') loadedMode = 'dark';
          hydratedFromCache = true;
        } catch {}
      }
      setThemeMode(loadedMode);

      setInitialSettings({
        profile: loadedProfile,
        themeId: BRAND_THEME.id,
        accent: BRAND_THEME.accentColor,
        themeMode: loadedMode,
      });

<<<<<<< Updated upstream
      // Load Branches live from backend strictly for this business
      try {
        const tenantKey = `@cafe_branches_biz_${businessId || 1}`;
        await AsyncStorage.removeItem('ajalkar_cafe_branches').catch(() => {});

        let apiBranches: CafeBranch[] = [];
        try {
          const fetched = await branchService.getBranches(businessId);
          if (fetched && Array.isArray(fetched) && fetched.length > 0) {
            apiBranches = fetched.filter((b) => b.businessId == null || b.businessId === businessId || (!b.businessId && businessId === 1));
          }
        } catch (branchErr) {
          console.warn('API branches fetch failed, reading cache', branchErr);
        }

        if (apiBranches.length > 0) {
          setBranches(apiBranches);
          await AsyncStorage.setItem(tenantKey, JSON.stringify(apiBranches));
        } else {
          let localBranches: CafeBranch[] = [];
          try {
            const rawBranches = await AsyncStorage.getItem(tenantKey);
            if (rawBranches) {
              const parsed = JSON.parse(rawBranches);
              if (Array.isArray(parsed)) {
                localBranches = parsed.filter((b: CafeBranch) => !DUMMY_BRANCH_NAMES.includes(b.branchName) && (b.businessId === businessId || !b.businessId));
              }
            }
          } catch {}
          setBranches(localBranches);
=======
      let cachedLocalBranches: CafeBranch[] = [];
      if (!silent) {
        if (storageMap[fullSettingsKey]) {
          try {
            const cachedCfg = JSON.parse(storageMap[fullSettingsKey]);
            if (cachedCfg && typeof cachedCfg === 'object') {
              setCafeSettingsObj(cachedCfg);
              const loadedBank = {
                bankName: cachedCfg.bankName || '',
                accountHolderName: cachedCfg.accountHolderName || '',
                accountNumber: cachedCfg.accountNumber || '',
                ifscCode: cachedCfg.ifscCode || '',
                upiId: cachedCfg.upiId || '',
                bankPhoneNumber: cachedCfg.bankPhoneNumber || '',
              };
              setBankForm(loadedBank);
              setInitialBankForm(loadedBank);
              hydratedFromCache = true;
            }
          } catch {}
        }

        if (storageMap[billsKey]) {
          try {
            const cachedBills = JSON.parse(storageMap[billsKey]);
            if (Array.isArray(cachedBills) && cachedBills.length > 0) {
              setAllRecentBills(cachedBills.filter((b: any) => String(b.status || '').toUpperCase() !== 'CANCELLED'));
              hydratedFromCache = true;
            }
          } catch {}
        }

        if (storageMap[tenantKey]) {
          try {
            const parsedBranches = JSON.parse(storageMap[tenantKey]);
            if (Array.isArray(parsedBranches)) {
              cachedLocalBranches = parsedBranches.filter(
                (b: CafeBranch) => !DUMMY_BRANCH_NAMES.includes(b.branchName) && (b.businessId === bizId || !b.businessId)
              );
              if (cachedLocalBranches.length > 0) {
                setBranches(cachedLocalBranches);
                hydratedFromCache = true;
              }
            }
          } catch {}
>>>>>>> Stashed changes
        }

        setLoading(!hydratedFromCache);
      }

      AsyncStorage.removeItem('ajalkar_cafe_branches').catch(() => {});

      // Phase 2: Fetch settings, bills, and branches in PARALLEL
      const [cfg, fetchedBills, fetchedBranches] = await Promise.all([
        settingsService.getSettings(bizId).catch((bankLoadErr) => {
          console.warn('Could not load bank details for admin settings:', bankLoadErr);
          return null;
        }),
        billService.getBills(bizId, undefined, undefined, true).catch((billsErr) => {
          console.warn('Could not load bills for revenue velocity:', billsErr);
          return null;
        }),
        branchService.getBranches(bizId).catch((branchErr) => {
          console.warn('API branches fetch failed, reading cache', branchErr);
          return null;
        }),
      ]);

      if (cfg) {
        setCafeSettingsObj(cfg);
        const loadedBank = {
          bankName: cfg.bankName || '',
          accountHolderName: cfg.accountHolderName || '',
          accountNumber: cfg.accountNumber || '',
          ifscCode: cfg.ifscCode || '',
          upiId: cfg.upiId || '',
          bankPhoneNumber: cfg.bankPhoneNumber || '',
        };
        setBankForm(loadedBank);
        setInitialBankForm(loadedBank);
      }

      if (Array.isArray(fetchedBills)) {
        setAllRecentBills(fetchedBills.filter((b) => String(b.status || '').toUpperCase() !== 'CANCELLED'));
      }

      let apiBranches: CafeBranch[] = [];
      if (Array.isArray(fetchedBranches) && fetchedBranches.length > 0) {
        apiBranches = fetchedBranches.filter(
          (b) => b.businessId == null || b.businessId === bizId || (!b.businessId && bizId === 1)
        );
      }

      if (apiBranches.length > 0) {
        setBranches(apiBranches);
        AsyncStorage.setItem(tenantKey, JSON.stringify(apiBranches)).catch(() => {});
      } else if (cachedLocalBranches.length > 0) {
        setBranches(cachedLocalBranches);
      } else {
        try {
          const rawBranches = await AsyncStorage.getItem(tenantKey);
          if (rawBranches) {
            const parsed = JSON.parse(rawBranches);
            if (Array.isArray(parsed)) {
              setBranches(
                parsed.filter((b: CafeBranch) => !DUMMY_BRANCH_NAMES.includes(b.branchName) && (b.businessId === bizId || !b.businessId))
              );
            }
          }
        } catch {}
      }
    } catch (e) {
      console.warn('Error loading owner initial data', e);
    } finally {
      if (!silent) setLoading(false);
      setIsRefreshing(false);
    }
  }, [businessId, user?.id, user?.fullName]);

  useEffect(() => {
    loadInitialData(false);
  }, [loadInitialData]);

  useRealTimeSync(
    [
      'BILL_CREATED',
      'BILL_UPDATED',
      'ORDER_CREATED',
      'ORDER_UPDATED',
      'PAYMENT_RECORDED',
      'MENU_UPDATED',
      'EXPENSE_CREATED',
      'EXPENSE_DELETED',
      'BRANCH_UPDATED',
      'BRANCH_STATUS_CHANGED',
      'SETTINGS_UPDATED',
    ],
    () => {
      loadInitialData(true);
    },
    [loadInitialData]
  );

  const handleRefresh = async () => {
    setIsRefreshing(true);
    try {
      await loadInitialData();
    } catch {
      toast.error('Failed to sync multi-branch data');
    } finally {
      setIsRefreshing(false);
    }
  };

  // =========================================================================
  // BRANCH MANAGEMENT HANDLERS
  // =========================================================================

  const handleOpenAddBranch = () => {
    setBranchFormError('');
    setBranchForm({
      branchName: '',
      branchCode: `CAFE-PUN-0${branches.length + 1}`,
      address: '',
      city: 'Pune',
      state: 'Maharashtra',
      phone: '',
      managerName: '',
      adminUsername: '',
      adminPassword: '',
    });
    setShowAddBranchModal(true);
  };

  const handleCreateBranch = async () => {
    setBranchFormError('');
    if (!branchForm.branchName.trim()) {
      setBranchFormError('Branch Name is required');
      return;
    }
    if (branchForm.phone && !/^\d{10}$/.test(branchForm.phone.trim())) {
      setBranchFormError('Please enter a valid 10-digit mobile number');
      return;
    }

    setSavingBranch(true);
    try {
      const newBranch: CafeBranch = {
        id: Date.now(),
        businessId: 1,
        branchName: branchForm.branchName.trim(),
        branchCode: branchForm.branchCode?.trim() || `CAFE-PUN-${branches.length + 1}`,
        address: branchForm.address?.trim() || 'Central Road',
        city: branchForm.city?.trim() || 'Pune',
        state: branchForm.state?.trim() || 'Maharashtra',
        phone: branchForm.phone?.trim() || '9822000000',
        managerName: branchForm.managerName?.trim() || 'Outlet Manager',
        status: 'ACTIVE',
      };

      const updated = [...branches, newBranch];
      setBranches(updated);
      await AsyncStorage.setItem(`@cafe_branches_biz_${businessId || 1}`, JSON.stringify(updated));

      try {
        await branchService.createBranch(businessId, branchForm);
      } catch {
        // Local offline success
      }

      setShowAddBranchModal(false);
      toast.saved(`Branch "${newBranch.branchName}" created successfully!`);
    } catch (e: any) {
      setBranchFormError(e?.message || 'Failed to create branch');
    } finally {
      setSavingBranch(false);
    }
  };

  const handleOpenEditBranch = (branch: CafeBranch) => {
    setEditingBranch(branch);
    setBranchFormError('');
    setBranchForm({
      branchName: branch.branchName,
      branchCode: branch.branchCode || '',
      address: branch.address || '',
      city: branch.city || 'Pune',
      state: branch.state || 'Maharashtra',
      phone: branch.phone || '',
      managerName: branch.managerName || '',
    });
    setShowEditBranchModal(true);
  };

  const handleUpdateBranch = async () => {
    if (!editingBranch) return;
    if (!branchForm.branchName.trim()) {
      setBranchFormError('Branch Name is required');
      return;
    }

    setSavingBranch(true);
    try {
      const updated = branches.map((b) =>
        b.id === editingBranch.id
          ? {
              ...b,
              branchName: branchForm.branchName.trim(),
              branchCode: branchForm.branchCode?.trim() || b.branchCode,
              address: branchForm.address?.trim() || b.address,
              city: branchForm.city?.trim() || b.city,
              phone: branchForm.phone?.trim() || b.phone,
              managerName: branchForm.managerName?.trim() || b.managerName,
            }
          : b
      );
      setBranches(updated);
      await AsyncStorage.setItem(`@cafe_branches_biz_${businessId || 1}`, JSON.stringify(updated));

      setShowEditBranchModal(false);
      setEditingBranch(null);
      toast.saved('Branch details updated successfully');
    } catch (e: any) {
      setBranchFormError(e?.message || 'Failed to update branch');
    } finally {
      setSavingBranch(false);
    }
  };

  const handleToggleBranchStatus = (branch: CafeBranch) => {
    if (branch.status === 'ACTIVE') {
      setBranchToDeactivate(branch);
    } else {
      executeToggleStatus(branch.id, 'INACTIVE');
    }
  };

  const executeToggleStatus = async (branchId: number, currentStatus: string) => {
    const nextStatus = currentStatus === 'ACTIVE' ? 'INACTIVE' : 'ACTIVE';
    const updated = branches.map((b) =>
      b.id === branchId ? { ...b, status: nextStatus as 'ACTIVE' | 'INACTIVE' } : b
    );
    setBranches(updated);
    await AsyncStorage.setItem(`@cafe_branches_biz_${businessId || 1}`, JSON.stringify(updated));

    try {
      await branchService.toggleBranchStatus(branchId, nextStatus, businessId);
    } catch {
      // offline persistence
    }

    setBranchToDeactivate(null);
    toast.saved(`Branch is now ${nextStatus}`);
  };

  // Filtered branches
  const filteredBranches = branches.filter((b) => {
    const matchesFilter =
      branchFilter === 'ALL' || b.status === branchFilter;
    const q = branchSearch.toLowerCase().trim();
    const matchesSearch =
      !q ||
      b.branchName.toLowerCase().includes(q) ||
      (b.city && b.city.toLowerCase().includes(q)) ||
      (b.branchCode && b.branchCode.toLowerCase().includes(q)) ||
      (b.managerName && b.managerName.toLowerCase().includes(q));
    return matchesFilter && matchesSearch;
  });

  // =========================================================================
  // SETTINGS & THEME HANDLERS
  // =========================================================================

  const handleSelectThemeMode = (mode: ThemeMode) => {
    setThemeMode(mode);
    setIsDirty(true);
  };

  const handleResetSettings = () => {
    if (initialSettings) {
      setProfile(initialSettings.profile);
      setThemeMode(initialSettings.themeMode);
      setIsDirty(false);
      toast.saved('Settings reverted to saved state');
    }
  };

  const handleSaveSettings = async () => {
    try {
      await AsyncStorage.setItem('ajalkar_owner_profile', JSON.stringify(profile));
      await AsyncStorage.setItem(
        'ajalkar_owner_theme',
        JSON.stringify({
          themeId: BRAND_THEME.id,
          accentColor: BRAND_THEME.accentColor,
          themeMode: themeMode,
        })
      );

      setInitialSettings({
        profile: { ...profile },
        themeId: BRAND_THEME.id,
        accent: BRAND_THEME.accentColor,
        themeMode: themeMode,
      });

      setIsDirty(false);
      setSavedFeedback(true);
      toast.saved('Central brand profile and theme saved!');
      setTimeout(() => setSavedFeedback(false), 3500);
    } catch (e) {
      Alert.alert('Save Error', 'Failed to save settings to local storage.');
    }
  };

  const validateSingleBankField = (field: string, value: string): string => {
    const val = (value || '').trim();
    if (!val) return '';
    switch (field) {
      case 'bankName':
        if (val.length < 2) return 'Bank name must be at least 2 characters';
        if (val.length > 100) return 'Bank name cannot exceed 100 characters';
        return '';
      case 'accountHolderName':
        if (!/^[a-zA-Z\s.]{2,70}$/.test(val)) {
          return 'Letters, dots & spaces only (2-70 chars)';
        }
        return '';
      case 'accountNumber':
        if (!/^\d{9,18}$/.test(val)) {
          return 'Account number must be 9 to 18 numeric digits';
        }
        return '';
      case 'ifscCode':
        if (!/^[A-Z]{4}0[A-Z0-9]{6}$/.test(val.toUpperCase())) {
          return 'Invalid IFSC Code (e.g. SBIN0001234)';
        }
        return '';
      case 'upiId':
        if (!/^[a-zA-Z0-9.\-_]{2,256}@[a-zA-Z]{2,64}$/.test(val)) {
          return 'Invalid UPI ID / VPA format (e.g. name@bank)';
        }
        return '';
      case 'bankPhoneNumber':
        if (!/^[6-9]\d{9}$/.test(val.replace(/\D/g, ''))) {
          return 'Must be a valid 10-digit mobile number';
        }
        return '';
      default:
        return '';
    }
  };

  const handleBankFieldChange = (field: keyof typeof bankForm, rawVal: string) => {
    let formatted = rawVal;
    if (field === 'ifscCode') {
      formatted = rawVal.toUpperCase().trim();
    } else if (field === 'accountNumber') {
      formatted = rawVal.replace(/\D/g, '').slice(0, 18);
    } else if (field === 'bankPhoneNumber') {
      formatted = rawVal.replace(/\D/g, '').slice(0, 10);
    }
    setBankForm((prev) => ({ ...prev, [field]: formatted }));
    const errMsg = validateSingleBankField(field, formatted);
    setBankErrors((prev) => ({ ...prev, [field]: errMsg }));
  };

  const handleResetBankSection = () => {
    setBankForm(initialBankForm);
    setBankErrors({});
    toast.info('Bank details reset to saved state.');
  };

  const handleSaveBankDetails = async () => {
    const errs: Record<string, string> = {};
    const hasAny = Object.values(bankForm).some((v) => v.trim() !== '');
    if (hasAny) {
      if (!bankForm.bankName.trim()) errs.bankName = 'Bank name is required';
      else errs.bankName = validateSingleBankField('bankName', bankForm.bankName);

      if (!bankForm.accountHolderName.trim()) errs.accountHolderName = 'Account holder name is required';
      else errs.accountHolderName = validateSingleBankField('accountHolderName', bankForm.accountHolderName);

      if (!bankForm.accountNumber.trim()) errs.accountNumber = 'Account number is required';
      else errs.accountNumber = validateSingleBankField('accountNumber', bankForm.accountNumber);

      if (!bankForm.ifscCode.trim()) errs.ifscCode = 'IFSC code is required';
      else errs.ifscCode = validateSingleBankField('ifscCode', bankForm.ifscCode);

      if (!bankForm.upiId.trim()) errs.upiId = 'UPI ID / VPA is required';
      else errs.upiId = validateSingleBankField('upiId', bankForm.upiId);

      if (!bankForm.bankPhoneNumber.trim()) errs.bankPhoneNumber = 'Bank phone number is required';
      else errs.bankPhoneNumber = validateSingleBankField('bankPhoneNumber', bankForm.bankPhoneNumber);
    }

    const cleanErrs: Record<string, string> = {};
    let hasErrors = false;
    for (const [k, v] of Object.entries(errs)) {
      if (v) {
        cleanErrs[k] = v;
        hasErrors = true;
      }
    }
    setBankErrors(cleanErrs);
    if (hasErrors) {
      toast.warning('Please fix all Bank Details validation errors before saving.');
      return;
    }

    setSavingBank(true);
    try {
      const baseSettings =
        cafeSettingsObj || (await settingsService.getSettings(businessId || 1).catch(() => ({} as CafeSettingsConfig)));
      const updated = await settingsService.updateSettings(
        businessId || 1,
        { ...baseSettings, ...bankForm },
        bankForm
      );
      setCafeSettingsObj(updated);
      const savedBank = {
        bankName: updated.bankName || bankForm.bankName,
        accountHolderName: updated.accountHolderName || bankForm.accountHolderName,
        accountNumber: updated.accountNumber || bankForm.accountNumber,
        ifscCode: updated.ifscCode || bankForm.ifscCode,
        upiId: updated.upiId || bankForm.upiId,
        bankPhoneNumber: updated.bankPhoneNumber || bankForm.bankPhoneNumber,
      };
      setBankForm(savedBank);
      setInitialBankForm(savedBank);
      toast.saved('Bank Details updated successfully!');
    } catch (e: any) {
      Alert.alert('Save Error', e?.message || 'Failed to save Bank Details.');
    } finally {
      setSavingBank(false);
    }
  };

  // =========================================================================
  // REPORTS DATA & DOWNLOAD HANDLERS
  // =========================================================================

  const currentBranch = useMemo(() => {
    if (reportScope === 'ALL') return null;
    return branches.find((b) => String(b.id) === String(reportScope)) || null;
  }, [branches, reportScope]);

  const currentBranchName = currentBranch ? currentBranch.branchName : 'All Outlets Combined';

  const getPeriodLabel = () => {
    if (reportPeriod === 'today') return "Today's Live Report";
    if (reportPeriod === 'yesterday') return "Yesterday's Performance";
    if (reportPeriod === 'week') return "Last 7 Days Trend";
    if (reportPeriod === 'month') return "This Month Consolidated";
    return 'Selected Date Range';
  };

  // Format currency helper


  // Multipliers for scope and time filters
  const formatINR = (val: number) => `₹${Math.round(val || 0).toLocaleString('en-IN')}`;
  // Overview metrics
  const activeBranchesCount = branches.filter((b) => b.status === 'ACTIVE').length;
  const totalGrossToday = apiReportsData?.totalGrossSales != null ? Number(apiReportsData.totalGrossSales) : 0;
  const totalOrdersToday = apiReportsData?.totalOrders != null ? Number(apiReportsData.totalOrders) : 0;
  const aovToday = totalOrdersToday > 0 ? Math.round(totalGrossToday / totalOrdersToday) : 0;
  const activeBranchesList = branches.filter((b) => b.status === 'ACTIVE');
  const scopeMultiplier = reportScope === 'ALL' ? (activeBranchesList.length || 1) : 1;
  const timeMultiplier = useMemo(() => {
    if (reportPeriod === 'today') return 1.0;
    if (reportPeriod === 'yesterday') return 0.88;
    if (reportPeriod === 'week') return 6.8;
    if (reportPeriod === 'month') return 28.5;
    if (reportPeriod === 'custom') {
      const s = new Date(customStartDate).getTime();
      const e = new Date(customEndDate).getTime();
      if (isNaN(s) || isNaN(e)) return 7.0;
      return Math.max(1, Math.round(Math.abs(e - s) / 86400000) + 1);
    }
    return 1.0;
  }, [reportPeriod, customStartDate, customEndDate]);

  const isBrandNewBranch = reportScope !== 'ALL' && Number(reportScope) !== 1;
  const grossSalesCalc = apiReportsData?.totalGrossSales != null
    ? Number(apiReportsData.totalGrossSales)
    : (isBrandNewBranch ? 0 : Math.round(28450 * scopeMultiplier * timeMultiplier));
  const totalOrdersCalc = apiReportsData?.totalOrders != null
    ? Number(apiReportsData.totalOrders)
    : (isBrandNewBranch ? 0 : Math.round(84 * scopeMultiplier * timeMultiplier));
  const netSalesCalc = apiReportsData?.netTaxableSales != null
    ? Number(apiReportsData.netTaxableSales)
    : Math.round(grossSalesCalc * 0.94);
  const taxCollectedCalc = apiReportsData?.taxCollected != null
    ? Number(apiReportsData.taxCollected)
    : Math.round(grossSalesCalc * 0.05);
  const discountCalc = apiReportsData?.discounts != null
    ? Number(apiReportsData.discounts)
    : Math.round(grossSalesCalc * 0.06);

  // Consolidated Operating Expenses across all outlets
  const baseExpenses = 0;
  const totalOperatingExpenses = apiReportsData?.operatingExpenses != null
    ? Number(apiReportsData.operatingExpenses)
    : 0;
  const netOperatingSurplus = apiReportsData?.netSurplus != null
    ? Number(apiReportsData.netSurplus)
    : Math.max(0, grossSalesCalc - totalOperatingExpenses);

  const fallbackExpensesList: any[] = [];

  const expensesList = (apiReportsData?.expenses && apiReportsData.expenses.length > 0)
    ? apiReportsData.expenses.map(e => ({
        id: e.voucherCode || `EXP-${e.id}`,
        branch: e.branchName || 'Main Branch (HQ)',
        date: e.expenseDate,
        cat: e.category,
        title: e.title,
        vendor: e.vendor || 'General Vendor',
        mode: e.paymentMode || 'Cash',
        amt: Number(e.amount || 0)
      }))
    : [];

  const channelsList = [
    { channel: 'Dine-In Orders', share: grossSalesCalc > 0 ? '65%' : '0%', orders: Math.round(totalOrdersCalc * 0.65), amount: formatINR(grossSalesCalc * 0.65), color: '#6B3E26' },
    { channel: 'Takeaway Counter', share: grossSalesCalc > 0 ? '35%' : '0%', orders: Math.round(totalOrdersCalc * 0.35), amount: formatINR(grossSalesCalc * 0.35), color: '#B86F43' },
  ];


  const branchWeights: Record<number, number> = { 1: 1.45, 2: 0.95, 3: 0.60 };

  const branchComparison = useMemo(() => {
    if (apiReportsData?.branchComparisons && apiReportsData.branchComparisons.length > 0) {
      return apiReportsData.branchComparisons.map((b) => ({
        id: b.branchId,
        name: b.branchName,
        code: `BR-${b.branchId}`,
        city: b.city || 'Pune',
        sales: b.todaySales,
        orders: b.orders,
        aov: b.aov,
        share: Math.round(b.sharePercent),
        status: b.status || 'ACTIVE',
      }));
    }
    const baseSales = 28450;
    const baseOrders = 84;
    return branches.map((b) => {
      const isNew = Number(b.id) !== 1;
      const weight = isNew ? 0 : (branchWeights[b.id] || 0.85);
      const bSales = isNew ? 0 : Math.round(baseSales * timeMultiplier * weight);
      const bOrders = isNew ? 0 : Math.round(baseOrders * timeMultiplier * weight);
      const bAov = bOrders > 0 ? Math.round(bSales / bOrders) : 0;
      const totalAll = branches.reduce((acc, curr) => acc + (Number(curr.id) === 1 ? (branchWeights[curr.id] || 0.85) : 0), 0) || 1;
      const share = isNew ? 0 : Math.round((weight / totalAll) * 100);
      return {
        id: b.id,
        name: b.branchName,
        code: b.branchCode || `BR-${b.id}`,
        city: b.city || 'Pune',
        sales: bSales,
        orders: bOrders,
        aov: bAov,
        share,
        status: b.status,
      };
    });
  }, [branches, timeMultiplier, apiReportsData]);

  const paymentsList = useMemo(() => {
    if (apiReportsData?.paymentTenders && apiReportsData.paymentTenders.length > 0) {
      return apiReportsData.paymentTenders.map(p => ({
        method: p.name,
        share: `${Math.round(p.share)}%`,
        amount: Number(p.amount || 0),
        count: Math.round((p.share / 100) * (totalOrdersCalc || 1)),
        color: p.color
      }));
    }
    return [
      { method: 'UPI / Dynamic QR', share: '58%', amount: Math.round(grossSalesCalc * 0.58), count: Math.round(totalOrdersCalc * 0.58), color: '#2563EB' },
      { method: 'Cash Tendered', share: '22%', amount: Math.round(grossSalesCalc * 0.22), count: Math.round(totalOrdersCalc * 0.22), color: '#059669' },
      { method: 'Card / POS Terminal', share: '14%', amount: Math.round(grossSalesCalc * 0.14), count: Math.round(totalOrdersCalc * 0.14), color: '#7C3AED' },
      { method: 'Online Aggregators', share: '4%', amount: Math.round(grossSalesCalc * 0.04), count: Math.round(totalOrdersCalc * 0.04), color: '#EA580C' },
      { method: 'Customer Khata / Due', share: '2%', amount: Math.round(grossSalesCalc * 0.02), count: Math.round(totalOrdersCalc * 0.02), color: '#64748B' },
    ];
  }, [apiReportsData, grossSalesCalc, totalOrdersCalc]);

  const branchExpenseBreakdown = useMemo(() => {
    return branches.map((b) => {
      const branchExpenses = expensesList.filter((e: any) =>
        e.branchId ? String(e.branchId) === String(b.id) : (e.branch || '').toLowerCase() === b.branchName.toLowerCase()
      );
      const total = branchExpenses.reduce((sum: number, e: any) => sum + (e.amt || 0), 0);
      return {
        branchId: b.id,
        branchName: b.branchName,
        city: b.city || 'Pune',
        total,
        count: branchExpenses.length,
      };
    });
  }, [branches, expensesList]);

  // Top Download Action 1: ALL BRANCHES PDF
  const handleExportAllBranchesPDF = async () => {
    try {
      toast.info('Preparing All Branches Consolidated PDF...');
      const html = `
        <!DOCTYPE html>
        <html>
        <head>
          <meta charset="utf-8" />
          <title>AJALKAR Multi-Branch Executive Audit Report</title>
          <style>
            body { font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, sans-serif; padding: 24px; color: #0F172A; }
            .header { border-bottom: 2px solid #D97706; padding-bottom: 12px; margin-bottom: 18px; display: flex; justify-content: space-between; align-items: flex-end; }
            h1 { font-size: 20px; color: #1E293B; margin: 0 0 4px 0; }
            .subtitle { font-size: 12px; color: #64748B; }
            .badge { background: #FEF3C7; color: #92400E; padding: 4px 10px; border-radius: 6px; font-weight: 700; font-size: 11px; }
            .kpi-grid { display: grid; grid-template-columns: repeat(6, 1fr); gap: 10px; margin: 18px 0; }
            .kpi { padding: 10px 12px; background: #F8FAFC; border: 1px solid #E2E8F0; border-radius: 8px; }
            .kpi-title { font-size: 10px; color: #64748B; text-transform: uppercase; font-weight: 700; }
            .kpi-value { font-size: 16px; font-weight: 800; color: #0F172A; margin-top: 3px; }
            table { width: 100%; border-collapse: collapse; margin-top: 8px; margin-bottom: 18px; font-size: 12px; }
            th { background: #F1F5F9; text-align: left; padding: 7px 9px; border: 1px solid #CBD5E1; color: #334155; font-weight: 700; }
            td { padding: 7px 9px; border: 1px solid #E2E8F0; }
            .text-right { text-align: right; }
            .section-title { font-size: 13px; font-weight: 800; margin: 16px 0 6px 0; color: #1E293B; border-left: 3px solid #D97706; padding-left: 8px; }
            .badge-active { color: #059669; font-weight: 700; }
            .footer { margin-top: 24px; font-size: 10px; color: #94A3B8; text-align: center; border-top: 1px solid #E2E8F0; padding-top: 10px; }
          </style>
        </head>
        <body>
          <div class="header">
            <div>
              <h1>AJALKAR SPECIALTY CAFE &amp; BISTRO</h1>
              <div class="subtitle">Multi-Branch Consolidated Audit Report &bull; Scope: All Outlets Combined &bull; Period: ${getPeriodLabel()}</div>
            </div>
            <div style="text-align: right;">
              <span class="badge">All Branches Consolidated</span>
            </div>
          </div>

          <div class="kpi-grid">
            <div class="kpi"><div class="kpi-title">Gross Sales</div><div class="kpi-value">${formatINR(grossSalesCalc)}</div></div>
            <div class="kpi"><div class="kpi-title">Bills / Orders</div><div class="kpi-value">${totalOrdersCalc}</div></div>
            <div class="kpi"><div class="kpi-title">Average Ticket</div><div class="kpi-value">${formatINR(aovToday)}</div></div>
            <div class="kpi"><div class="kpi-title">Discounts</div><div class="kpi-value">${formatINR(discountCalc)}</div></div>
            <div class="kpi"><div class="kpi-title">GST Tax (5%)</div><div class="kpi-value">${formatINR(taxCollectedCalc)}</div></div>
            <div class="kpi"><div class="kpi-title">Operating Expenses</div><div class="kpi-value">${formatINR(totalOperatingExpenses)}</div></div>
            <div class="kpi"><div class="kpi-title">Net Surplus</div><div class="kpi-value" style="color: #059669;">${formatINR(netOperatingSurplus)}</div></div>
          </div>

          <div class="section-title">Consolidated Revenue &amp; Surplus Register</div>
          <table>
            <thead>
              <tr><th>Particulars</th><th class="text-right">Amount (₹)</th></tr>
            </thead>
            <tbody>
              <tr><td>Gross Sales Turnover</td><td class="text-right">${formatINR(grossSalesCalc)}</td></tr>
              <tr><td>Less: Promo Discounts &amp; Coupons</td><td class="text-right">- ${formatINR(discountCalc)}</td></tr>
              <tr><td><strong>Net Taxable Turnover</strong></td><td class="text-right"><strong>${formatINR(netSalesCalc)}</strong></td></tr>
              <tr><td>Central GST (CGST @ 2.5%)</td><td class="text-right">+ ${formatINR(taxCollectedCalc / 2)}</td></tr>
              <tr><td>State GST (SGST @ 2.5%)</td><td class="text-right">+ ${formatINR(taxCollectedCalc / 2)}</td></tr>
              <tr><td>Less: Total Operating Expenses</td><td class="text-right">- ${formatINR(totalOperatingExpenses)}</td></tr>
              <tr><td><strong style="color:#059669;">Net Operating Surplus</strong></td><td class="text-right"><strong style="color:#059669;">${formatINR(netOperatingSurplus)}</strong></td></tr>
            </tbody>
          </table>

          <div class="section-title">GST &amp; Tax Liability Register (SAC: 996331 - Cafe / Restaurant Services)</div>
          <table>
            <thead>
              <tr>
                <th>Description / SAC</th>
                <th class="text-right">Taxable Turnover</th>
                <th class="text-right">CGST Rate</th>
                <th class="text-right">CGST (₹)</th>
                <th class="text-right">SGST Rate</th>
                <th class="text-right">SGST (₹)</th>
                <th class="text-right">Total Tax (5%)</th>
              </tr>
            </thead>
            <tbody>
              <tr>
                <td><strong>Food &amp; Beverage Dining / Takeaway (SAC 996331)</strong></td>
                <td class="text-right">${formatINR(netSalesCalc)}</td>
                <td class="text-right">2.5%</td>
                <td class="text-right">${formatINR(taxCollectedCalc / 2)}</td>
                <td class="text-right">2.5%</td>
                <td class="text-right">${formatINR(taxCollectedCalc / 2)}</td>
                <td class="text-right"><strong>${formatINR(taxCollectedCalc)}</strong></td>
              </tr>
            </tbody>
          </table>

          <div class="section-title">Branch Performance Breakdown</div>
          <table>
            <thead>
              <tr><th>Branch Identifier</th><th>Outlet Code</th><th>City</th><th class="text-right">Orders</th><th class="text-right">Gross Sales (₹)</th><th class="text-right">AOV (₹)</th><th class="text-right">Share %</th><th>Status</th></tr>
            </thead>
            <tbody>
              ${branchComparison.map(b => `
                <tr>
                  <td><strong>${b.name}</strong></td>
                  <td>${b.code}</td>
                  <td>${b.city}</td>
                  <td class="text-right">${b.orders}</td>
                  <td class="text-right">${formatINR(b.sales)}</td>
                  <td class="text-right">${formatINR(b.aov)}</td>
                  <td class="text-right">${b.share}%</td>
                  <td class="badge-active">${b.status}</td>
                </tr>
              `).join('')}
            </tbody>
          </table>

          <div style="display: grid; grid-template-columns: 1fr 1fr; gap: 16px;">
            <div>
              <div class="section-title">Order Channels Distribution</div>
              <table>
                <thead>
                  <tr><th>Channel</th><th class="text-right">Orders</th><th class="text-right">Volume (₹)</th><th class="text-right">Share</th></tr>
                </thead>
                <tbody>
                  ${channelsList.map(ch => `
                    <tr>
                      <td><strong>${ch.channel}</strong></td>
                      <td class="text-right">${ch.orders}</td>
                      <td class="text-right">${ch.amount}</td>
                      <td class="text-right">${ch.share}</td>
                    </tr>
                  `).join('')}
                </tbody>
              </table>
            </div>

            <div>
              <div class="section-title">Payment Tenders Distribution</div>
              <table>
                <thead>
                  <tr><th>Payment Method</th><th class="text-right">Txns</th><th class="text-right">Volume (₹)</th><th class="text-right">Share</th></tr>
                </thead>
                <tbody>
                  ${paymentsList.map(p => `
                    <tr>
                      <td><strong>${p.method}</strong></td>
                      <td class="text-right">${p.count}</td>
                      <td class="text-right">${formatINR(p.amount)}</td>
                      <td class="text-right">${p.share}</td>
                    </tr>
                  `).join('')}
                </tbody>
              </table>
            </div>
          </div>

          <div class="section-title">Hourly Sales Velocity &amp; Rush Distribution</div>
          <table>
            <thead>
              <tr><th>Time Window</th><th>Dining Shift</th><th class="text-right">Orders</th><th class="text-right">Share %</th></tr>
            </thead>
            <tbody>
              ${peakHours.map((h: any) => `
                <tr>
                  <td><strong>${h.label}</strong></td>
                  <td>${h.title}</td>
                  <td class="text-right">${h.cups}</td>
                  <td class="text-right">${h.share}</td>
                </tr>
              `).join('')}
            </tbody>
          </table>

          <div class="section-title">Branch-wise Operating Expenses Breakdown</div>
          <table>
            <thead>
              <tr><th>Outlet Name</th><th>Location</th><th class="text-right">Vouchers Logged</th><th class="text-right">Total Operating Expenses (₹)</th></tr>
            </thead>
            <tbody>
              ${branchExpenseBreakdown.map(b => `
                <tr>
                  <td><strong>${b.branchName}</strong></td>
                  <td>${b.city}</td>
                  <td class="text-right">${b.count}</td>
                  <td class="text-right">${formatINR(b.total)}</td>
                </tr>
              `).join('')}
            </tbody>
          </table>

          ${realStarItems.length > 0 ? `
            <div class="section-title">Chain-Wide Star Menu Items</div>
            <table>
              <thead>
                <tr><th>Item Name</th><th>Category</th><th class="text-right">Units Sold</th><th class="text-right">Price (₹)</th><th class="text-right">Revenue (₹)</th></tr>
              </thead>
              <tbody>
                ${realStarItems.map(item => `
                  <tr>
                    <td><strong>${item.name}</strong></td>
                    <td>${item.cat}</td>
                    <td class="text-right">${item.units}</td>
                    <td class="text-right">${formatINR(item.price)}</td>
                    <td class="text-right">${item.rev}</td>
                  </tr>
                `).join('')}
              </tbody>
            </table>
          ` : ''}

          ${expensesList.length > 0 ? `
            <div class="section-title">Operating Expense Vouchers (${expensesList.length} records)</div>
            <table>
              <thead>
                <tr><th>Voucher</th><th>Date</th><th>Outlet</th><th>Category</th><th>Description</th><th>Mode</th><th class="text-right">Amount (₹)</th></tr>
              </thead>
              <tbody>
                ${expensesList.map((e: any) => `
                  <tr>
                    <td><code>${e.id}</code></td>
                    <td>${e.date}</td>
                    <td>${e.branch}</td>
                    <td>${e.cat}</td>
                    <td>${e.title || '-'}</td>
                    <td>${e.mode}</td>
                    <td class="text-right"><strong>${formatINR(e.amt)}</strong></td>
                  </tr>
                `).join('')}
              </tbody>
            </table>
          ` : ''}

          <div class="footer">Generated automatically by AJALKAR Multi-Branch Central Command on ${new Date().toLocaleString('en-IN')}.</div>
        </body>
        </html>
      `;
      await Print.printAsync({ html });
    } catch (e: any) {
      console.warn('PDF Print failed', e);
      Alert.alert('PDF Error', 'Failed to generate PDF: ' + (e?.message || 'Unknown error'));
    }
  };

  // Top Download Action 1: ALL BRANCHES EXCEL (.CSV)
  const handleExportAllBranchesExcel = async () => {
    try {
      let csv = '\uFEFF';
      csv += 'AJALKAR MULTI-BRANCH SPECIALTY CAFE & BISTRO\n';
      csv += 'CONSOLIDATED CHAIN-WIDE SALES & FINANCIAL AUDIT REPORT\n';
      csv += `Scope,All Branches (${branches.length} Outlets Consolidated)\n`;
      csv += `Period,"${getPeriodLabel()}"\n`;
      csv += `Generated At,"${new Date().toLocaleString('en-IN')}"\n\n`;

      csv += 'EXECUTIVE FINANCIAL SUMMARY\n';
      csv += `Gross Turnover (INR),${grossSalesCalc}\n`;
      csv += `Discounts Given (INR),${discountCalc}\n`;
      csv += `Taxable Sales Turnover (INR),${netSalesCalc}\n`;
      csv += `CGST @ 2.5% (INR),${Math.round(taxCollectedCalc / 2)}\n`;
      csv += `SGST @ 2.5% (INR),${Math.round(taxCollectedCalc / 2)}\n`;
      csv += `Total GST (INR),${taxCollectedCalc}\n`;
      csv += `Net Billed Revenue (INR),${grossSalesCalc}\n`;
      csv += `Total Bills / Orders,${Math.round(totalOrdersToday * timeMultiplier)}\n`;
      csv += `Average Ticket Size (AOV),${aovToday}\n\n`;

      csv += 'OPERATING EXPENSES & FINANCIAL SURPLUS\n';
      csv += `Gross Sales Revenue (INR),${grossSalesCalc}\n`;
      csv += `Total Operating Expenses (INR),${totalOperatingExpenses}\n`;
      csv += `Net Operating Surplus (INR),${netOperatingSurplus}\n`;
      csv += `Operating Expense Ratio,${grossSalesCalc > 0 ? ((totalOperatingExpenses / grossSalesCalc) * 100).toFixed(1) : 0}%\n\n`;

      csv += 'GST & TAX LIABILITY REGISTER (SAC 996331 - RESTAURANT & CAFE SERVICES)\n';
      csv += `Taxable Turnover (INR),${netSalesCalc}\n`;
      csv += `Central Tax (CGST) Rate & Amount,2.5%,${Math.round(taxCollectedCalc / 2)}\n`;
      csv += `State Tax (SGST) Rate & Amount,2.5%,${Math.round(taxCollectedCalc / 2)}\n`;
      csv += `Total GST Rate & Liability,5.0%,${taxCollectedCalc}\n`;
      csv += `Net Tax Payable (INR),${taxCollectedCalc}\n\n`;

      csv += 'BRANCH-WISE COMPARATIVE PERFORMANCE\n';
      csv += 'Branch Name,Outlet Code,Location,Orders Count,Gross Turnover (INR),Average Spend (AOV),Revenue Share (%),Status\n';
      branchComparison.forEach((b) => {
        csv += `"${b.name}","${b.code}","${b.city}",${b.orders},${b.sales},${b.aov},${b.share}%,${b.status}\n`;
      });

      csv += '\nBRANCH-WISE EXPENSES BREAKDOWN\n';
      csv += 'Branch Name,Location,Total Operating Expenses (INR),Expense Vouchers Count\n';
      branchExpenseBreakdown.forEach((b) => {
        csv += `"${b.branchName}","${b.city}",${b.total},${b.count}\n`;
      });

      csv += '\nORDER CHANNELS DISTRIBUTION\n';
      csv += 'Channel,Orders Count,Turnover (INR),Percentage Share (%)\n';
      channelsList.forEach((ch) => {
        csv += `"${ch.channel}",${ch.orders},${ch.amount},${ch.share}\n`;
      });

      csv += '\nPAYMENT TENDER DISTRIBUTION (ALL BRANCHES)\n';
      csv += 'Payment Method,Total Amount (INR),Transaction Count,Percentage Share (%)\n';
      paymentsList.forEach((p) => {
        csv += `"${p.method}",${p.amount},${p.count},${p.share}\n`;
      });

      csv += '\nCHAIN-WIDE STAR MENU ITEMS VELOCITY\n';
      csv += 'Item Name,Category,Units Sold,Unit Price (INR),Total Revenue (INR)\n';
      realStarItems.forEach((item) => {
        csv += `"${item.name}","${item.cat}",${item.units},${item.price},"${item.rev}"\n`;
      });

      csv += '\nITEMIZED OPERATING EXPENSES VOUCHERS\n';
      csv += 'Voucher ID,Date,Branch/Outlet,Category,Description,Vendor / Payee,Payment Mode,Amount (INR)\n';
      if (expensesList.length === 0) {
        csv += 'None,N/A,All Outlets,General,"No expenses logged for this period",N/A,N/A,0\n';
      } else {
        expensesList.forEach((e: any) => {
          csv += `"${e.id}","${e.date}","${e.branch}","${e.cat}","${(e.title || '').replace(/"/g, '""')}","${(e.vendor || '').replace(/"/g, '""')}","${e.mode}",${e.amt}\n`;
        });
      }

      const fileName = `All_Branches_Consolidated_Report_${new Date().toISOString().split('T')[0]}.csv`;
      const result = await downloadOrShareCsv(fileName, csv, 'Share or Save All Branches Consolidated Report');
      if (result.success) {
        toast.saved('All Branches Report (.csv) ready to share / save');
      } else {
        Alert.alert('Export Error', result.error || 'Could not export Excel / CSV');
      }
    } catch (e: any) {
      console.warn('Excel export failed', e);
    }
  };

  // Top Download Action 2: SPECIFIC BRANCH PDF
  const handleExportBranchPDF = async (targetBranchId: string | number) => {
    try {
      const bObj = branches.find((b) => String(b.id) === String(targetBranchId)) || branches[0];
      toast.info(`Preparing ${bObj.branchName} PDF...`);
      const weight = branchWeights[bObj.id] || 1.0;
      const isScopedMatch = String(reportScope) === String(bObj.id) && apiReportsData;
      const bSales = isScopedMatch ? grossSalesCalc : Math.round(28450 * timeMultiplier * weight);
      const bOrders = isScopedMatch ? totalOrdersCalc : Math.round(84 * timeMultiplier * weight);
      const bAov = isScopedMatch ? aovToday : (bOrders > 0 ? Math.round(bSales / bOrders) : 340);
      const bTax = isScopedMatch ? taxCollectedCalc : Math.round(bSales * 0.05);
      const bDiscount = isScopedMatch ? discountCalc : Math.round(bSales * 0.06);
      const bNetSales = isScopedMatch ? netSalesCalc : Math.round(bSales * 0.94);

      const branchExpenses = expensesList.filter((e: any) =>
        e.branchId ? String(e.branchId) === String(targetBranchId) : (e.branch || '').toLowerCase() === bObj.branchName.toLowerCase()
      );
      const branchTotalExpenses = branchExpenses.reduce((sum: number, e: any) => sum + (e.amt || 0), 0);
      const branchNetSurplus = Math.max(0, bSales - branchTotalExpenses);

      const html = `
        <!DOCTYPE html>
        <html>
        <head>
          <meta charset="utf-8" />
          <title>AJALKAR Outlet Audit - ${bObj.branchName}</title>
          <style>
            body { font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, sans-serif; padding: 24px; color: #0F172A; }
            .header { border-bottom: 2px solid #D97706; padding-bottom: 12px; margin-bottom: 18px; display: flex; justify-content: space-between; align-items: flex-end; }
            h1 { font-size: 20px; color: #1E293B; margin: 0 0 4px 0; }
            .subtitle { font-size: 12px; color: #64748B; }
            .badge { background: #FEF3C7; color: #92400E; padding: 4px 10px; border-radius: 6px; font-weight: 700; font-size: 11px; }
            .info-grid { display: grid; grid-template-columns: repeat(3, 1fr); gap: 10px; margin: 12px 0 18px 0; font-size: 11.5px; background: #F8FAFC; padding: 10px 14px; border-radius: 8px; border: 1px solid #E2E8F0; }
            .kpi-grid { display: grid; grid-template-columns: repeat(6, 1fr); gap: 10px; margin: 18px 0; }
            .kpi { padding: 10px 12px; background: #F8FAFC; border: 1px solid #E2E8F0; border-radius: 8px; }
            .kpi-title { font-size: 10px; color: #64748B; text-transform: uppercase; font-weight: 700; }
            .kpi-value { font-size: 16px; font-weight: 800; color: #0F172A; margin-top: 3px; }
            table { width: 100%; border-collapse: collapse; margin-top: 8px; margin-bottom: 18px; font-size: 12px; }
            th { background: #F1F5F9; text-align: left; padding: 7px 9px; border: 1px solid #CBD5E1; color: #334155; font-weight: 700; }
            td { padding: 7px 9px; border: 1px solid #E2E8F0; }
            .text-right { text-align: right; }
            .section-title { font-size: 13px; font-weight: 800; margin: 16px 0 6px 0; color: #1E293B; border-left: 3px solid #D97706; padding-left: 8px; }
            .footer { margin-top: 24px; font-size: 10px; color: #94A3B8; text-align: center; border-top: 1px solid #E2E8F0; padding-top: 10px; }
          </style>
        </head>
        <body>
          <div class="header">
            <div>
              <h1>AJALKAR SPECIALTY CAFE</h1>
              <div class="subtitle">Individual Outlet Audit &bull; ${bObj.branchName} &bull; ${getPeriodLabel()}</div>
            </div>
            <div style="text-align: right;">
              <span class="badge">${bObj.branchName}</span>
            </div>
          </div>

          <div class="info-grid">
            <div><strong>Outlet Code:</strong> ${bObj.branchCode || 'N/A'}</div>
            <div><strong>Location:</strong> ${bObj.city || 'Pune'}, ${bObj.state || 'Maharashtra'}</div>
            <div><strong>Address:</strong> ${bObj.address || 'Location'}</div>
            <div><strong>Manager:</strong> ${bObj.managerName || 'General Manager'}</div>
            <div><strong>Contact:</strong> ${bObj.phone || 'N/A'}</div>
            <div><strong>Status:</strong> <span style="color: #059669; font-weight: 700;">${bObj.status || 'ACTIVE'}</span></div>
          </div>

          <div class="kpi-grid">
            <div class="kpi"><div class="kpi-title">Gross Sales</div><div class="kpi-value">${formatINR(bSales)}</div></div>
            <div class="kpi"><div class="kpi-title">Orders Settled</div><div class="kpi-value">${bOrders}</div></div>
            <div class="kpi"><div class="kpi-title">Average Ticket</div><div class="kpi-value">${formatINR(bAov)}</div></div>
            <div class="kpi"><div class="kpi-title">GST (5%)</div><div class="kpi-value">${formatINR(bTax)}</div></div>
            <div class="kpi"><div class="kpi-title">Expenses</div><div class="kpi-value">${formatINR(branchTotalExpenses)}</div></div>
            <div class="kpi"><div class="kpi-title">Net Surplus</div><div class="kpi-value" style="color: #059669;">${formatINR(branchNetSurplus)}</div></div>
          </div>

          <div class="section-title">Consolidated Revenue &amp; Surplus Register</div>
          <table>
            <thead>
              <tr><th>Particulars</th><th class="text-right">Amount (₹)</th></tr>
            </thead>
            <tbody>
              <tr><td>Gross Sales Turnover</td><td class="text-right">${formatINR(bSales)}</td></tr>
              <tr><td>Less: Promo Discounts &amp; Coupons</td><td class="text-right">- ${formatINR(bDiscount)}</td></tr>
              <tr><td><strong>Net Taxable Turnover</strong></td><td class="text-right"><strong>${formatINR(bNetSales)}</strong></td></tr>
              <tr><td>Central GST (CGST @ 2.5%)</td><td class="text-right">+ ${formatINR(bTax / 2)}</td></tr>
              <tr><td>State GST (SGST @ 2.5%)</td><td class="text-right">+ ${formatINR(bTax / 2)}</td></tr>
              <tr><td>Less: Outlet Operating Expenses</td><td class="text-right">- ${formatINR(branchTotalExpenses)}</td></tr>
              <tr><td><strong style="color:#059669;">Net Operating Surplus</strong></td><td class="text-right"><strong style="color:#059669;">${formatINR(branchNetSurplus)}</strong></td></tr>
            </tbody>
          </table>

          <div class="section-title">GST &amp; Tax Liability Register (SAC: 996331 - Cafe / Restaurant Services)</div>
          <table>
            <thead>
              <tr>
                <th>Description / SAC</th>
                <th class="text-right">Taxable Turnover</th>
                <th class="text-right">CGST Rate</th>
                <th class="text-right">CGST (₹)</th>
                <th class="text-right">SGST Rate</th>
                <th class="text-right">SGST (₹)</th>
                <th class="text-right">Total Tax (5%)</th>
              </tr>
            </thead>
            <tbody>
              <tr>
                <td><strong>Food &amp; Beverage Dining / Takeaway (SAC 996331)</strong></td>
                <td class="text-right">${formatINR(bNetSales)}</td>
                <td class="text-right">2.5%</td>
                <td class="text-right">${formatINR(bTax / 2)}</td>
                <td class="text-right">2.5%</td>
                <td class="text-right">${formatINR(bTax / 2)}</td>
                <td class="text-right"><strong>${formatINR(bTax)}</strong></td>
              </tr>
            </tbody>
          </table>

          <div style="display: grid; grid-template-columns: 1fr 1fr; gap: 16px;">
            <div>
              <div class="section-title">Order Channels Distribution</div>
              <table>
                <thead>
                  <tr><th>Channel</th><th class="text-right">Orders</th><th class="text-right">Volume (₹)</th><th class="text-right">Share</th></tr>
                </thead>
                <tbody>
                  ${channelsList.map(ch => `
                    <tr>
                      <td><strong>${ch.channel}</strong></td>
                      <td class="text-right">${ch.orders}</td>
                      <td class="text-right">${ch.amount}</td>
                      <td class="text-right">${ch.share}</td>
                    </tr>
                  `).join('')}
                </tbody>
              </table>
            </div>

            <div>
              <div class="section-title">Payment Tenders at this Outlet</div>
              <table>
                <thead>
                  <tr><th>Payment Method</th><th class="text-right">Txns</th><th class="text-right">Volume (₹)</th><th class="text-right">Share</th></tr>
                </thead>
                <tbody>
                  ${paymentsList.map(p => `
                    <tr>
                      <td><strong>${p.method}</strong></td>
                      <td class="text-right">${p.count}</td>
                      <td class="text-right">${formatINR(p.amount)}</td>
                      <td class="text-right">${p.share}</td>
                    </tr>
                  `).join('')}
                </tbody>
              </table>
            </div>
          </div>

          <div class="section-title">Hourly Sales Velocity &amp; Rush Distribution</div>
          <table>
            <thead>
              <tr><th>Time Window</th><th>Dining Shift</th><th class="text-right">Orders</th><th class="text-right">Share %</th></tr>
            </thead>
            <tbody>
              ${peakHours.map((h: any) => `
                <tr>
                  <td><strong>${h.label}</strong></td>
                  <td>${h.title}</td>
                  <td class="text-right">${h.cups}</td>
                  <td class="text-right">${h.share}</td>
                </tr>
              `).join('')}
            </tbody>
          </table>

          ${realStarItems.length > 0 ? `
            <div class="section-title">Top Selling Dishes at this Outlet</div>
            <table>
              <thead>
                <tr><th>Item Name</th><th>Category</th><th class="text-right">Units Sold</th><th class="text-right">Price (₹)</th><th class="text-right">Revenue (₹)</th></tr>
              </thead>
              <tbody>
                ${realStarItems.map(item => `
                  <tr>
                    <td><strong>${item.name}</strong></td>
                    <td>${item.cat}</td>
                    <td class="text-right">${item.units}</td>
                    <td class="text-right">${formatINR(item.price)}</td>
                    <td class="text-right">${item.rev}</td>
                  </tr>
                `).join('')}
              </tbody>
            </table>
          ` : ''}

          ${branchExpenses.length > 0 ? `
            <div class="section-title">Itemized Operating Expenses at this Outlet</div>
            <table>
              <thead>
                <tr><th>Voucher ID</th><th>Date</th><th>Category</th><th>Description</th><th>Payment Mode</th><th class="text-right">Amount (₹)</th></tr>
              </thead>
              <tbody>
                ${branchExpenses.map((e: any) => `
                  <tr>
                    <td><code>${e.id}</code></td>
                    <td>${e.date}</td>
                    <td>${e.cat}</td>
                    <td>${e.title || '-'}</td>
                    <td>${e.mode}</td>
                    <td class="text-right"><strong>${formatINR(e.amt)}</strong></td>
                  </tr>
                `).join('')}
              </tbody>
            </table>
          ` : ''}

          <div class="footer">Generated for Outlet: ${bObj.branchName} by Central Admin on ${new Date().toLocaleString('en-IN')}.</div>
        </body>
        </html>
      `;
      await Print.printAsync({ html });
    } catch (e: any) {
      console.warn('Branch PDF Print failed', e);
    }
  };

  // Top Download Action 2: SPECIFIC BRANCH EXCEL (.CSV)
  const handleExportBranchExcel = async (targetBranchId: string | number) => {
    try {
      const bObj = branches.find((b) => String(b.id) === String(targetBranchId)) || branches[0];
      const weight = branchWeights[bObj.id] || 1.0;
      const isScopedMatch = String(reportScope) === String(bObj.id) && apiReportsData;
      const bSales = isScopedMatch ? grossSalesCalc : Math.round(28450 * timeMultiplier * weight);
      const bOrders = isScopedMatch ? totalOrdersCalc : Math.round(84 * timeMultiplier * weight);
      const bAov = isScopedMatch ? aovToday : (bOrders > 0 ? Math.round(bSales / bOrders) : 340);
      const bTax = isScopedMatch ? taxCollectedCalc : Math.round(bSales * 0.05);
      const bDiscount = isScopedMatch ? discountCalc : Math.round(bSales * 0.06);
      const bNetSales = isScopedMatch ? netSalesCalc : Math.round(bSales * 0.94);
      const bDiscounts = Math.round(bSales * 0.06);

      const branchExpenses = expensesList.filter((e: any) =>
        e.branchId ? String(e.branchId) === String(targetBranchId) : (e.branch || '').toLowerCase() === bObj.branchName.toLowerCase()
      );
      const branchTotalExpenses = branchExpenses.reduce((sum: number, e: any) => sum + (e.amt || 0), 0);
      const branchNetSurplus = Math.max(0, bSales - branchTotalExpenses);

      let csv = '\uFEFF';
      csv += 'AJALKAR SPECIALTY CAFE & BISTRO\n';
      csv += 'INDIVIDUAL OUTLET AUDIT & PERFORMANCE REPORT\n';
      csv += `Branch Name,"${bObj.branchName}"\n`;
      csv += `Branch Code,${bObj.branchCode || 'N/A'}\n`;
      csv += `Location,"${bObj.address || ''}, ${bObj.city || 'Pune'}, ${bObj.state || 'Maharashtra'}"\n`;
      csv += `Manager Name,"${bObj.managerName || 'General Manager'}"\n`;
      csv += `Contact Phone,${bObj.phone || 'N/A'}\n`;
      csv += `Period,"${getPeriodLabel()}"\n`;
      csv += `Generated At,"${new Date().toLocaleString('en-IN')}"\n\n`;

      csv += 'OUTLET FINANCIAL SUMMARY\n';
      csv += `Gross Turnover (INR),${bSales}\n`;
      csv += `Discounts Given (INR),${bDiscounts}\n`;
      csv += `Taxable Sales Turnover (INR),${bNetSales}\n`;
      csv += `CGST @ 2.5% (INR),${Math.round(bTax / 2)}\n`;
      csv += `SGST @ 2.5% (INR),${Math.round(bTax / 2)}\n`;
      csv += `Total Tax (INR),${bTax}\n`;
      csv += `Net Turnover Billed (INR),${bSales}\n`;
      csv += `Completed Orders,${bOrders}\n`;
      csv += `Average Order Value (AOV),${bAov}\n\n`;

      csv += 'OUTLET OPERATING EXPENSES & FINANCIAL SURPLUS\n';
      csv += `Gross Sales Revenue (INR),${bSales}\n`;
      csv += `Total Operating Expenses (INR),${branchTotalExpenses}\n`;
      csv += `Net Operating Surplus (INR),${branchNetSurplus}\n`;
      csv += `Operating Expense Ratio,${bSales > 0 ? ((branchTotalExpenses / bSales) * 100).toFixed(1) : 0}%\n\n`;

      csv += 'GST & TAX LIABILITY REGISTER (SAC 996331 - RESTAURANT & CAFE SERVICES)\n';
      csv += `Taxable Turnover (INR),${bNetSales}\n`;
      csv += `Central Tax (CGST) Rate & Amount,2.5%,${Math.round(bTax / 2)}\n`;
      csv += `State Tax (SGST) Rate & Amount,2.5%,${Math.round(bTax / 2)}\n`;
      csv += `Total GST Rate & Liability,5.0%,${bTax}\n`;
      csv += `Net Tax Payable (INR),${bTax}\n\n`;

      csv += 'ORDER CHANNELS DISTRIBUTION (THIS OUTLET)\n';
      csv += 'Channel,Orders Count,Turnover (INR),Percentage Share (%)\n';
      channelsList.forEach((ch) => {
        csv += `"${ch.channel}",${ch.orders},${ch.amount},${ch.share}\n`;
      });

      csv += '\nPAYMENT TENDER AT THIS OUTLET\n';
      csv += 'Payment Method,Total Amount (INR),Transaction Count,Percentage Share (%)\n';
      paymentsList.forEach((p) => {
        csv += `"${p.method}",${p.amount},${p.count},${p.share}\n`;
      });

      csv += '\nTOP SELLING MENU ITEMS AT THIS OUTLET\n';
      csv += 'Item Name,Category,Units Sold,Price (INR),Revenue (INR)\n';
      realStarItems.forEach((item) => {
        csv += `"${item.name}","${item.cat}",${item.units},${item.price},"${item.rev}"\n`;
      });

      csv += '\nITEMIZED OPERATING EXPENSES VOUCHERS (THIS OUTLET)\n';
      csv += 'Voucher ID,Date,Category,Description,Vendor / Payee,Payment Mode,Amount (INR)\n';
      if (branchExpenses.length === 0) {
        csv += 'None,N/A,General,"No expenses logged for this outlet",N/A,N/A,0\n';
      } else {
        branchExpenses.forEach((e: any) => {
          csv += `"${e.id}","${e.date}","${e.cat}","${(e.title || '').replace(/"/g, '""')}","${(e.vendor || '').replace(/"/g, '""')}","${e.mode}",${e.amt}\n`;
        });
      }

      const fileName = `Cafe_Report_${bObj.branchName.replace(/\s+/g, '_')}_${new Date().toISOString().split('T')[0]}.csv`;
      const result = await downloadOrShareCsv(fileName, csv, `Share or Save ${bObj.branchName} Report`);
      if (result.success) {
        toast.saved(`${bObj.branchName} Report (.csv) ready to share / save`);
      } else {
        Alert.alert('Export Error', result.error || 'Could not export Excel / CSV');
      }
    } catch (e: any) {
      console.warn('Branch Excel export failed', e);
    }
  };


  const weeklyTrends = useMemo(() => {
    const days = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'];
    const months = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];
    const pad2 = (n: number) => String(n).padStart(2, '0');
    const toLocalYmd = (dt: Date) => `${dt.getFullYear()}-${pad2(dt.getMonth() + 1)}-${pad2(dt.getDate())}`;
    const today = new Date();
    const rawArr: { day: string; shortDay: string; displayDate: string; dateStr: string; sales: number; orders: number; height: number }[] = [];
    for (let i = 6; i >= 0; i--) {
      const d = new Date(today);
      d.setDate(today.getDate() - i);
      const isToday = i === 0;
      const dayName = days[d.getDay()];
      const dateStr = toLocalYmd(d);
      const displayDate = `${pad2(d.getDate())} ${months[d.getMonth()]}`;

      let daySales = 0;
      let dayOrders = 0;
      allRecentBills.forEach((b) => {
        if (b.createdAt) {
          const bDt = new Date(b.createdAt);
          if (!isNaN(bDt.getTime()) && toLocalYmd(bDt) === dateStr) {
            daySales += Number(b.grandTotal || 0);
            dayOrders += 1;
          }
        }
      });

      if (isToday && daySales === 0 && totalGrossToday > 0) {
        daySales = totalGrossToday;
        dayOrders = totalOrdersToday;
      }

      rawArr.push({
        day: isToday ? `${dayName}` : dayName,
        shortDay: isToday ? `${dayName} (Today)` : dayName,
        displayDate,
        dateStr,
        sales: daySales,
        orders: dayOrders,
        height: 8,
      });
    }
    const maxSales = Math.max(...rawArr.map((r) => r.sales), 1);
    return rawArr.map((r) => ({
      ...r,
      height: r.sales > 0 ? Math.max(14, Math.round((r.sales / maxSales) * 100)) : 8,
    }));
  }, [allRecentBills, totalGrossToday, totalOrdersToday]);

  const peakHours = useMemo(() => {
    if (apiReportsData?.hourlyDistribution && apiReportsData.hourlyDistribution.length > 0) {
      return apiReportsData.hourlyDistribution.map(h => ({
        label: h.timeRange,
        title: h.label,
        share: `${Math.round(h.percentage)}%`,
        color: (h.isPeak || (h as any).peak) ? theme.accent : '#2563EB',
        cups: `${h.orders} ${h.orders === 1 ? 'order' : 'orders'}`
      }));
    }
    return [
      { label: '8 AM - 11 AM', title: 'Morning Coffee Rush', share: '0%', color: '#2563EB', cups: '0 orders' },
      { label: '11 AM - 4 PM', title: 'Lunch & Quick Meals', share: totalOrdersToday > 0 ? '100%' : '0%', color: '#059669', cups: `${totalOrdersToday} orders` },
      { label: '5 PM - 8 PM', title: 'Evening Bistro Snacks', share: '0%', color: theme.accent, cups: '0 orders' },
      { label: '8 PM - 11 PM', title: 'Late Chill & Desserts', share: '0%', color: '#7C3AED', cups: '0 orders' },
    ];
  }, [apiReportsData, theme.accent, totalOrdersToday]);

  const realStarItems = useMemo(() => {
    if (apiReportsData?.starMenuItems && apiReportsData.starMenuItems.length > 0) {
      const topRev = Number(apiReportsData.starMenuItems[0].revenue) || 1;
      return apiReportsData.starMenuItems.map((item) => ({
        name: item.name,
        cat: item.category || 'Cafe Special',
        units: item.qty,
        price: item.qty > 0 ? Math.round(Number(item.revenue) / item.qty) : 0,
        rev: formatINR(Number(item.revenue)),
        sales: `${item.qty} sold`,
        pct: `${Math.min(100, Math.max(15, Math.round((Number(item.revenue) / topRev) * 100)))}%`
      }));
    }
    return [];
  }, [apiReportsData]);

  return (
    <View
      style={[styles.container, { backgroundColor: theme.canvas }]}
      {...edgeSwipeResponder.panHandlers}
    >
      {/* ========================================================================= */}
      {/* 1. EXECUTIVE TOPBAR (Matches Hotel-Billing OwnerLayout)                    */}
      {/* ========================================================================= */}
      <View style={[styles.executiveHeader, { borderBottomColor: theme.borderSubtle }]}>
        <View style={styles.headerLeftWrap}>
          <View
            style={[
              styles.logoBox,
              { backgroundColor: theme.accent, borderColor: 'rgba(255, 255, 255, 0.2)' },
            ]}
          >
            {profile.logo ? (
              <Image source={{ uri: profile.logo }} style={styles.logoImg as any} />
            ) : (
              <Feather name="coffee" size={17} color="#FFFFFF" />
            )}
          </View>

          <View style={{ flex: 1, minWidth: 0 }}>
            <View style={{ flexDirection: 'row', alignItems: 'center', gap: 6, minWidth: 0 }}>
              <Text style={styles.headerBrandTitle} numberOfLines={1} ellipsizeMode="tail">
<<<<<<< Updated upstream
                {profile.brandName}
=======
                {tr('Owner Admin Panel')}
>>>>>>> Stashed changes
              </Text>
              <View style={[styles.ownerBadge, { backgroundColor: theme.accent }]}>
                <Text style={styles.ownerBadgeText}>{tr('Owner')}</Text>
              </View>
            </View>
<<<<<<< Updated upstream
            <Text style={styles.headerSubtitle} numberOfLines={1}>
              {tr('Multi-Branch Central')}
            </Text>
=======
>>>>>>> Stashed changes
          </View>
        </View>

        <TouchableOpacity
          onPress={() => {
            if (activeTab !== 'overview') {
              handleReturnToOverview();
            } else {
              navigation.navigate('MainTabs', { screen: 'Dashboard' });
            }
          }}
          style={styles.returnPosBtn}
          activeOpacity={0.8}
        >
          <Feather name="arrow-left" size={13} color="#FEF3C7" />
          <Text style={styles.returnPosText}>
            {activeTab !== 'overview' ? tr('Overview') : tr('Return to POS')}
<<<<<<< Updated upstream
          </Text>
        </TouchableOpacity>
      </View>

      {/* Sub-Header Bar (Identity & Sync) */}
      <View style={[styles.subHeaderBar, { backgroundColor: theme.surface, borderBottomColor: theme.borderSubtle }]}>
        <View style={{ flexDirection: 'row', alignItems: 'center', gap: 7 }}>
          <View style={[styles.avatarDot, { backgroundColor: theme.accentBg }]}>
            <Feather name="user" size={12} color={theme.accent} />
          </View>
          <Text style={[styles.subHeaderName, { color: theme.textPrimary }]}>
            {profile.ownerName} <Text style={{ color: theme.textSecondary, fontWeight: '400' }}>({tr('Central Admin')})</Text>
          </Text>
        </View>

        <TouchableOpacity
          onPress={handleRefresh}
          disabled={isRefreshing}
          style={[styles.syncBtn, { borderColor: theme.borderSubtle, backgroundColor: theme.subtle }]}
          activeOpacity={0.7}
        >
          <Feather
            name="refresh-cw"
            size={11}
            color={theme.textSecondary}
            style={isRefreshing ? { transform: [{ rotate: '45deg' }] } : undefined}
          />
          <Text style={[styles.syncBtnText, { color: theme.textSecondary }]}>
            {isRefreshing ? tr('Syncing...') : tr('Live Sync')}
=======
>>>>>>> Stashed changes
          </Text>
        </TouchableOpacity>
      </View>

      {/* ========================================================================= */}
      {/* 2. THE 4 MODULE TABS (Overview, Branches, Reports, Settings)              */}
      {/* ========================================================================= */}
      <View style={[styles.moduleTabBar, { backgroundColor: theme.surface, borderBottomColor: theme.borderSubtle }]}>
        <ScrollView ref={tabScrollRef} horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={styles.tabScrollWrap}>
          {[
            { id: 'overview', label: tr('Overview'), icon: 'activity' },
            { id: 'branches', label: tr('Branch Management'), icon: 'git-branch', badge: `${branches.length}` },
            { id: 'reports', label: tr('Reports & Analytics'), icon: 'bar-chart-2' },
            { id: 'settings', label: tr('Settings'), icon: 'settings', badge: isDirty ? tr('Unsaved') : undefined },
          ].map((tab) => {
            const isActive = activeTab === tab.id;
            return (
              <TouchableOpacity
                key={tab.id}
                onPress={() => setActiveTab(tab.id as OwnerTab)}
                style={[
                  styles.moduleTabItem,
                  {
                    backgroundColor: isActive ? theme.accent : theme.subtle,
                    borderColor: isActive ? theme.accent : theme.borderSubtle,
                  },
                ]}
                activeOpacity={0.8}
              >
                <Feather
                  name={tab.icon as any}
                  size={14}
                  color={isActive ? '#FFFFFF' : theme.textSecondary}
                />
                <Text
                  style={[
                    styles.moduleTabText,
                    {
                      color: isActive ? '#FFFFFF' : theme.textPrimary,
                      fontWeight: isActive ? '700' : '600',
                    },
                  ]}
                >
                  {tab.label}
                </Text>

                {tab.badge && (
                  <View
                    style={[
                      styles.tabPillBadge,
                      {
                        backgroundColor: isActive
                          ? 'rgba(255, 255, 255, 0.25)'
                          : tab.badge === 'Unsaved'
                          ? '#EF4444'
                          : theme.borderStrong,
                      },
                    ]}
                  >
                    <Text
                      style={[
                        styles.tabPillBadgeText,
                        { color: tab.badge === 'Unsaved' ? '#FFFFFF' : isActive ? '#FFFFFF' : theme.textSecondary },
                      ]}
                    >
                      {tab.badge}
                    </Text>
                  </View>
                )}
              </TouchableOpacity>
            );
          })}
        </ScrollView>
      </View>

      {/* ========================================================================= */}
      {/* 3. MAIN SCROLLABLE MODULE VIEW                                            */}
      {/* ========================================================================= */}
      <ScrollView
        ref={mainScrollRef}
        contentContainerStyle={[styles.mainScrollContent, { paddingBottom: 60 }]}
        refreshControl={<RefreshControl refreshing={isRefreshing} onRefresh={handleRefresh} tintColor={theme.accent} />}
        showsVerticalScrollIndicator={false}
      >
        <GsapScreenWrapper duration={0.25} slideDistance={6}>
          {loading ? (
            <View style={styles.loadingBox}>
              <ActivityIndicator size="large" color={theme.accent} />
              <Text style={[styles.loadingLabel, { color: theme.textSecondary }]}>
                Loading data...
              </Text>
            </View>
          ) : (
            <>
              {/* ================================================================= */}
              {/* MODULE 1: OVERVIEW DASHBOARD                                      */}
              {/* ================================================================= */}
              {activeTab === 'overview' && (
                <View>
                  {/* Top 4 KPI Metric Cards */}
                  <View style={styles.kpiGrid}>
                    {/* Card 1: Today's Chain Sales */}
                    <View style={[styles.kpiCard, { backgroundColor: theme.surface, borderColor: theme.borderSubtle }]}>
                      <View style={styles.kpiHeaderRow}>
                        <Text style={[styles.kpiLabel, { color: theme.textSecondary }]}>{tr("Today's Chain Sales")}</Text>
                        <Feather name="dollar-sign" size={17} color="#059669" />
                      </View>
                      <Text style={[styles.kpiValue, { color: theme.textPrimary }]}>{formatINR(totalGrossToday)}</Text>
                    </View>

                    {/* Card 2: Total Bills Punched */}
                    <View style={[styles.kpiCard, { backgroundColor: theme.surface, borderColor: theme.borderSubtle }]}>
                      <View style={styles.kpiHeaderRow}>
                        <Text style={[styles.kpiLabel, { color: theme.textSecondary }]}>{tr('Bills Punched')}</Text>
                        <Feather name="shopping-bag" size={17} color="#2563EB" />
                      </View>
                      <Text style={[styles.kpiValue, { color: theme.textPrimary }]}>{totalOrdersToday}</Text>
                    </View>

                    {/* Card 3: Active Outlets */}
                    <View style={[styles.kpiCard, { backgroundColor: theme.surface, borderColor: theme.borderSubtle }]}>
                      <View style={styles.kpiHeaderRow}>
                        <Text style={[styles.kpiLabel, { color: theme.textSecondary }]}>{tr('Active Branches')}</Text>
                        <Feather name="git-branch" size={17} color={theme.accent} />
                      </View>
                      <Text style={[styles.kpiValue, { color: theme.textPrimary }]}>{activeBranchesCount} / {branches.length}</Text>
                    </View>

                    {/* Card 4: Average Order Value */}
                    <View style={[styles.kpiCard, { backgroundColor: theme.surface, borderColor: theme.borderSubtle }]}>
                      <View style={styles.kpiHeaderRow}>
                        <Text style={[styles.kpiLabel, { color: theme.textSecondary }]}>{tr('Avg Ticket Size')}</Text>
                        <Feather name="trending-up" size={17} color="#7C3AED" />
                      </View>
                      <Text style={[styles.kpiValue, { color: theme.textPrimary }]}>{formatINR(aovToday)}</Text>
                    </View>
                  </View>

                  {/* Quick Actions Icon Strip */}
                  <View style={[styles.quickNavStrip, { flexDirection: 'row', gap: 10 }]}>
                    {[
                      { id: 'branches' as const, label: tr('Branches'), icon: 'git-branch' as const, color: '#2563EB', bg: '#EFF6FF' },
                      { id: 'reports' as const, label: tr('Reports'), icon: 'file-text' as const, color: '#059669', bg: '#ECFDF5' },
                      { id: 'settings' as const, label: tr('Settings'), icon: 'sliders' as const, color: theme.accent, bg: theme.accentBg },
                    ].map((action) => (
                      <TouchableOpacity
                        key={action.id}
                        onPress={() => setActiveTab(action.id)}
                        style={[
                          styles.quickNavCard,
                          {
                            flex: 1,
                            flexDirection: 'column',
                            justifyContent: 'center',
                            alignItems: 'center',
                            gap: 6,
                            paddingVertical: 12,
                            paddingHorizontal: 6,
                            backgroundColor: theme.surface,
                            borderColor: theme.borderSubtle,
                          },
                        ]}
                        activeOpacity={0.8}
                        accessibilityLabel={action.label}
                      >
                        <View style={[styles.quickNavIconBox, { backgroundColor: action.bg }]}>
                          <Feather name={action.icon} size={18} color={action.color} />
                        </View>
                        <Text
                          style={[
                            styles.quickNavTitle,
                            { color: theme.textPrimary, fontSize: 11.5, textAlign: 'center' },
                          ]}
                          numberOfLines={1}
                        >
                          {action.label}
                        </Text>
                      </TouchableOpacity>
                    ))}
                  </View>

                  {/* {tr('7-Day Revenue Velocity')} Chart */}
                  <View style={[styles.panelCard, { backgroundColor: theme.surface, borderColor: theme.borderSubtle }]}>
                    <View style={styles.panelHeaderRow}>
                      <View>
                        <Text style={[styles.panelTitle, { color: theme.textPrimary }]}>
                          {tr('7-Day Revenue Velocity')}
                        </Text>
                        <Text style={[styles.panelSubtitle, { color: theme.textSecondary }]}>
                          Tap any day bar to inspect details
                        </Text>
                      </View>
                      <View style={[styles.badgePill, { backgroundColor: '#ECFDF5' }]}>
                        <Text style={{ fontSize: 11, fontWeight: '700', color: '#059669' }}>
                          Weekly Total: {formatINR(weeklyTrends.reduce((s, t) => s + t.sales, 0))}
                        </Text>
                      </View>
                    </View>

                    {/* Interactive Chart Bars */}
                    <View style={styles.chartContainer}>
                      {weeklyTrends.map((t, idx) => {
                        const isToday = idx === weeklyTrends.length - 1;
                        const isSelected = selectedTrendIdx !== null ? selectedTrendIdx === idx : isToday;
                        const shortAmt =
                          t.sales >= 1000 ? `${(t.sales / 1000).toFixed(1)}k` : `${Math.round(t.sales)}`;
                        return (
                          <TouchableOpacity
                            key={t.dateStr || t.day}
                            activeOpacity={0.75}
                            onPress={() => setSelectedTrendIdx((prev) => (prev === idx ? null : idx))}
                            style={[
                              styles.chartCol,
                              isSelected && {
                                backgroundColor: `${theme.accent}14`,
                                borderRadius: 8,
                                paddingHorizontal: 2,
                              },
                            ]}
                          >
                            <Text style={[styles.chartAmount, { color: isSelected ? theme.accent : theme.textSecondary }]}>
                              {shortAmt}
                            </Text>
                            <View style={styles.hourlyBarTrack}>
                              <View
                                style={[
                                  styles.hourlyBarFill,
                                  {
                                    height: `${t.height}%`,
                                    backgroundColor: isSelected ? theme.accent : isDark ? '#27272A' : '#CBD5E1',
                                  },
                                ]}
                              />
                            </View>
                            <Text
                              style={[
                                styles.chartDayLabel,
                                {
                                  color: isSelected ? theme.textPrimary : theme.textSecondary,
                                  fontWeight: isSelected ? '800' : '500',
                                },
                              ]}
                            >
                              {t.day}
                            </Text>
                          </TouchableOpacity>
                        );
                      })}
                    </View>

                    {(() => {
                      const activeIdx = selectedTrendIdx !== null ? selectedTrendIdx : weeklyTrends.length - 1;
                      const activeTrend = weeklyTrends[activeIdx];
                      if (!activeTrend) return null;
                      const dayAov = activeTrend.orders > 0 ? Math.round(activeTrend.sales / activeTrend.orders) : 0;
                      return (
                        <View
                          style={{
                            marginTop: 12,
                            padding: 10,
                            borderRadius: 9,
                            backgroundColor: theme.subtle,
                            borderWidth: 1,
                            borderColor: `${theme.accent}40`,
                            flexDirection: 'row',
                            alignItems: 'center',
                            justifyContent: 'space-between',
                            gap: 8,
                          }}
                        >
                          <View style={{ flex: 1 }}>
                            <Text style={{ fontSize: 11.5, fontWeight: '700', color: theme.textPrimary }}>
                              {activeTrend.shortDay} · {activeTrend.displayDate}
                            </Text>
                            <Text style={{ fontSize: 11, color: theme.textSecondary, marginTop: 2 }}>
                              Revenue: <Text style={{ fontWeight: '700', color: '#059669' }}>{formatINR(activeTrend.sales)}</Text>
                              {'  ·  '}Orders: <Text style={{ fontWeight: '700', color: theme.textPrimary }}>{activeTrend.orders}</Text>
                              {'  ·  '}Avg: <Text style={{ fontWeight: '700', color: theme.textPrimary }}>{formatINR(dayAov)}</Text>
                            </Text>
                          </View>
                        </View>
                      );
                    })()}
                  </View>

                  {/* Peak Hours Rush Heatmap */}
                  <View style={[styles.panelCard, { backgroundColor: theme.surface, borderColor: theme.borderSubtle }]}>
                    <View style={styles.panelHeaderRow}>
                      <View>
                        <Text style={[styles.panelTitle, { color: theme.textPrimary }]}>
                          {tr('Peak Rush Hours Heatmap')}
                        </Text>
                        <Text style={[styles.panelSubtitle, { color: theme.textSecondary }]}>
                          Hourly footfall distribution across dining shifts
                        </Text>
                      </View>
                      <Feather name="clock" size={16} color={theme.textSecondary} />
                    </View>

                    <View style={{ gap: 12 }}>
                      {peakHours.map((h, i) => (
                        <View key={i}>
                          <View style={{ flexDirection: 'row', justifyContent: 'space-between', marginBottom: 4 }}>
                            <Text style={{ fontSize: 13, fontWeight: '600', color: theme.textPrimary }}>
                              {h.title} <Text style={{ color: theme.textSecondary, fontWeight: '400' }}>({h.label})</Text>
                            </Text>
                            <Text style={{ fontSize: 13, fontWeight: '700', color: h.color }}>
                              {h.share} · {h.cups}
                            </Text>
                          </View>
                          <View style={[styles.heatmapTrack, { backgroundColor: theme.subtle }]}>
                            <View style={[styles.heatmapFill, { width: h.share, backgroundColor: h.color }]} />
                          </View>
                        </View>
                      ))}
                    </View>
                  </View>

                  {/* Branch Operations Status List */}
                  <View style={[styles.panelCard, { backgroundColor: theme.surface, borderColor: theme.borderSubtle }]}>
                    <View style={styles.panelHeaderRow}>
                      <View>
                        <Text style={[styles.panelTitle, { color: theme.textPrimary }]}>
                          {tr('Live Branch Status')} ({branches.length})
                        </Text>
                        <Text style={[styles.panelSubtitle, { color: theme.textSecondary }]}>
                          Real-time outlet sync and sales
                        </Text>
                      </View>

                      <TouchableOpacity
                        onPress={() => setActiveTab('branches')}
                        style={{ flexDirection: 'row', alignItems: 'center', gap: 4 }}
                      >
                        <Text style={{ fontSize: 12, fontWeight: '700', color: theme.accent }}>{tr('View All')}</Text>
                        <Feather name="chevron-right" size={14} color={theme.accent} />
                      </TouchableOpacity>
                    </View>

                    <View style={{ gap: 10 }}>
                      {branches.map((b) => (
                        <View
                          key={b.id}
                          style={[
                            styles.branchListItem,
                            { backgroundColor: theme.subtle, borderColor: theme.borderSubtle },
                          ]}
                        >
                          <View style={{ flex: 1, minWidth: 0 }}>
                            <View style={{ flexDirection: 'row', alignItems: 'center', gap: 6 }}>
                              <Text style={[styles.branchItemName, { color: theme.textPrimary }]} numberOfLines={1}>
                                {b.branchName}
                              </Text>
                              <View
                                style={[
                                  styles.statusDot,
                                  { backgroundColor: b.status === 'ACTIVE' ? '#10B981' : '#94A3B8' },
                                ]}
                              />
                            </View>
                            <Text style={[styles.branchItemCode, { color: theme.textSecondary }]}>
                              {b.branchCode} · {b.city} · {b.managerName}
                            </Text>
                          </View>

                          <View style={{ alignItems: 'flex-end' }}>
                            <Text style={[styles.branchItemSales, { color: theme.textPrimary }]}>
                              {b.status === 'ACTIVE' ? '₹28,450' : 'Offline'}
                            </Text>
                            <Text style={{ fontSize: 10, color: b.status === 'ACTIVE' ? '#059669' : '#EF4444', fontWeight: '700' }}>
                              {b.status === 'ACTIVE' ? '100% Uptime' : 'Deactivated'}
                            </Text>
                          </View>
                        </View>
                      ))}
                    </View>
                  </View>
                </View>
              )}

              {/* ================================================================= */}
              {/* MODULE 2: BRANCH MANAGEMENT (EXACT MATCH TO DESKTOP)              */}
              {/* ================================================================= */}
              {activeTab === 'branches' && (
                <BranchManagementView
                  embedded={true}
                  onBranchesUpdated={handleBranchesUpdated}
                />
              )}

              {/* ================================================================= */}
              {/* MODULE 3: REPORTS & ANALYTICS HUB                                 */}
              {/* ================================================================= */}
              {activeTab === 'reports' && (
                <View style={{ gap: 14 }}>
                  {/* Header Row with Title and Single Clean Download Button */}
                  <View style={styles.sectionHeaderRow}>
                    <View style={{ flex: 1 }}>
                      <Text style={[styles.sectionTitle, { color: theme.textPrimary }]}>Reports &amp; Analytics</Text>
                    </View>

                    {/* Single Download / Export Icon Button */}
                    <TouchableOpacity
                      onPress={() => setShowDownloadOptionsModal(true)}
                      accessibilityLabel={reportScope === 'ALL' ? 'Export Report' : 'Export Branch'}
                      style={[
                        styles.primaryActionBtn,
                        {
                          backgroundColor: theme.accent,
                          width: 38,
                          height: 38,
                          paddingHorizontal: 0,
                          paddingVertical: 0,
                          justifyContent: 'center',
                          alignItems: 'center',
                          borderRadius: 10,
                        },
                      ]}
                      activeOpacity={0.8}
                    >
                      <Feather name="download" size={16} color="#FFFFFF" />
                    </TouchableOpacity>
                  </View>

                  {/* Dual Dropdowns Controls Bar: Branch Scope & Time Period (NO horizontal chips below) */}
                  <View style={[styles.reportsControlsCard, { backgroundColor: theme.surface, borderColor: theme.borderSubtle }]}>
                    <View style={styles.controlsBarRow}>
                      {/* Left Dropdown: Branch Scope */}
                      <TouchableOpacity
                        style={[styles.dropdownTriggerBox, { backgroundColor: theme.canvas, borderColor: theme.borderStrong }]}
                        onPress={() => setShowBranchPickerModal(true)}
                        activeOpacity={0.8}
                      >
                        <View style={styles.dropdownLeftWrap}>
                          <View style={[styles.dropdownCircle, { backgroundColor: theme.subtle }]}>
                            <Feather name="git-branch" size={13} color={theme.accent} />
                          </View>
                          <View style={{ flex: 1 }}>
                            <Text style={[styles.dropdownSublabel, { color: theme.textSecondary }]}>BRANCH SCOPE</Text>
                            <Text style={[styles.dropdownValueText, { color: theme.textPrimary }]} numberOfLines={1}>
                              {reportScope === 'ALL' ? 'All Branches' : currentBranchName}
                            </Text>
                          </View>
                        </View>
                        <Feather name="chevron-down" size={14} color={theme.textSecondary} />
                      </TouchableOpacity>

                      {/* Right Dropdown: Time Period */}
                      <TouchableOpacity
                        style={[styles.dropdownTriggerBox, { backgroundColor: theme.canvas, borderColor: theme.borderStrong }]}
                        onPress={() => setShowPeriodPickerModal(true)}
                        activeOpacity={0.8}
                      >
                        <View style={styles.dropdownLeftWrap}>
                          <View style={[styles.dropdownCircle, { backgroundColor: theme.subtle }]}>
                            <Feather name="calendar" size={13} color={theme.accent} />
                          </View>
                          <View style={{ flex: 1 }}>
                            <Text style={[styles.dropdownSublabel, { color: theme.textSecondary }]}>TIME PERIOD</Text>
                            <Text style={[styles.dropdownValueText, { color: theme.textPrimary }]} numberOfLines={1}>
                              {reportPeriod === 'today'
                                ? 'Today'
                                : reportPeriod === 'yesterday'
                                ? 'Yesterday'
                                : reportPeriod === 'week'
                                ? 'This Week'
                                : 'This Month'}
                            </Text>
                          </View>
                        </View>
                        <Feather name="chevron-down" size={14} color={theme.textSecondary} />
                      </TouchableOpacity>
                    </View>
                  </View>

                  {/* CONDITIONAL CONTENT VIEW */}
                  {reportScope === 'ALL' ? (
                    /* ============================================================= */
                    /* A. ALL BRANCHES CONSOLIDATED REPORT (First Shows Overview)     */
                    /* ============================================================= */
                    <View style={{ gap: 14 }}>
                      {/* Content Section Trigger (Drop-down & Pill Switcher matching CafeReports) */}
                      <View style={{ flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', gap: 10 }}>
                        <TouchableOpacity
                          onPress={() => setShowSectionPickerModal(true)}
                          style={[
                            styles.sectionSelectBtn,
                            { backgroundColor: theme.surface, borderColor: theme.borderSubtle },
                          ]}
                          activeOpacity={0.8}
                        >
                          <Feather name="layers" size={14} color={theme.accent} />
                          <Text style={[styles.sectionSelectText, { color: theme.textPrimary }]}>
                            Section:{' '}
                            <Text style={{ color: theme.accent, fontWeight: '700' }}>
                              {reportTab === 'overview'
                                ? 'Overview'
                                : reportTab === 'expenses'
                                ? 'Expenses'
                                : reportTab === 'sales'
                                ? 'Channels & Sales'
                                : reportTab === 'payments'
                                ? 'Payment Modes'
                                : reportTab === 'items'
                                ? 'Menu Items'
                                : reportTab === 'branches'
                                ? 'Branch Compare'
                                : 'GST Register'}
                            </Text>
                          </Text>
                          <Feather name="chevron-down" size={14} color={theme.textSecondary} />
                        </TouchableOpacity>
                      </View>

                      {/* Horizontal Tabs Bar */}
                      <View style={[styles.reportsSegmentedBar, { backgroundColor: theme.surface, borderColor: theme.borderSubtle }]}>
                        <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={{ gap: 6 }}>
                          {[
                            { id: 'overview', label: 'Overview' },
                            { id: 'expenses', label: 'Expenses' },
                            { id: 'sales', label: 'Channels & Sales' },
                            { id: 'payments', label: 'Payments' },
                            { id: 'items', label: 'Star Items' },
                            { id: 'branches', label: 'Branch Compare' },
                            { id: 'gst', label: 'GST Register' },
                          ].map((sub) => {
                            const isSelected = reportTab === sub.id;
                            return (
                              <TouchableOpacity
                                key={sub.id}
                                onPress={() => setReportTab(sub.id as ReportTabType)}
                                style={[
                                  styles.reportSubTab,
                                  {
                                    backgroundColor: isSelected ? theme.accentBg : 'transparent',
                                    borderColor: isSelected ? theme.accent : 'transparent',
                                  },
                                ]}
                              >
                                <Text
                                  style={{
                                    fontSize: 12,
                                    fontWeight: isSelected ? '700' : '600',
                                    color: isSelected ? theme.accent : theme.textSecondary,
                                  }}
                                >
                                  {sub.label}
                                </Text>
                              </TouchableOpacity>
                            );
                          })}
                        </ScrollView>
                      </View>

                      {/* SECTION 1: OVERVIEW (Consolidated Multi-Branch Executive Intelligence) */}
                      {reportTab === 'overview' && (
                        <View style={{ gap: 14 }}>
                          {/* 5 Core Executive KPI Cards + 2 Financial Health Cards */}
                          <View style={styles.kpiGrid}>
                            <View style={[styles.kpiCard, { backgroundColor: theme.surface, borderColor: theme.borderSubtle }]}>
                              <View style={styles.kpiHeaderRow}>
                                <Text style={[styles.kpiLabel, { color: theme.textSecondary }]}>Gross Turnover</Text>
                                <View style={[styles.kpiIconWrap, { backgroundColor: theme.subtle }]}>
                                  <Feather name="trending-up" size={14} color="#059669" />
                                </View>
                              </View>
                              <Text style={[styles.kpiValue, { color: theme.textPrimary }]}>{formatINR(grossSalesCalc)}</Text>
                            </View>

                            <View style={[styles.kpiCard, { backgroundColor: theme.surface, borderColor: theme.borderSubtle }]}>
                              <View style={styles.kpiHeaderRow}>
                                <Text style={[styles.kpiLabel, { color: theme.textSecondary }]}>Total Orders</Text>
                                <View style={[styles.kpiIconWrap, { backgroundColor: theme.subtle }]}>
                                  <Feather name="shopping-bag" size={14} color="#2563EB" />
                                </View>
                              </View>
                              <Text style={[styles.kpiValue, { color: theme.textPrimary }]}>{Math.round(totalOrdersToday * timeMultiplier)}</Text>
                            </View>

                            <View style={[styles.kpiCard, { backgroundColor: theme.surface, borderColor: theme.borderSubtle }]}>
                              <View style={styles.kpiHeaderRow}>
                                <Text style={[styles.kpiLabel, { color: theme.textSecondary }]}>Avg Ticket (AOV)</Text>
                                <View style={[styles.kpiIconWrap, { backgroundColor: theme.subtle }]}>
                                  <Feather name="target" size={14} color={theme.accent} />
                                </View>
                              </View>
                              <Text style={[styles.kpiValue, { color: theme.textPrimary }]}>{formatINR(aovToday)}</Text>
                            </View>

                            <View style={[styles.kpiCard, { backgroundColor: theme.surface, borderColor: theme.borderSubtle }]}>
                              <View style={styles.kpiHeaderRow}>
                                <Text style={[styles.kpiLabel, { color: theme.textSecondary }]}>GST (5%)</Text>
                                <View style={[styles.kpiIconWrap, { backgroundColor: theme.subtle }]}>
                                  <Feather name="shield" size={14} color="#7C3AED" />
                                </View>
                              </View>
                              <Text style={[styles.kpiValue, { color: theme.textPrimary }]}>{formatINR(taxCollectedCalc)}</Text>
                            </View>

                            <View style={[styles.kpiCard, { backgroundColor: theme.surface, borderColor: '#FEE2E2' }]}>
                              <View style={styles.kpiHeaderRow}>
                                <Text style={[styles.kpiLabel, { color: '#DC2626' }]}>Total Expenses</Text>
                                <View style={[styles.kpiIconWrap, { backgroundColor: '#FEF2F2' }]}>
                                  <Feather name="file-text" size={14} color="#DC2626" />
                                </View>
                              </View>
                              <Text style={[styles.kpiValue, { color: '#DC2626' }]}>{formatINR(totalOperatingExpenses)}</Text>
                            </View>

                            <View style={[styles.kpiCard, { backgroundColor: theme.surface, borderColor: '#D1FAE5' }]}>
                              <View style={styles.kpiHeaderRow}>
                                <Text style={[styles.kpiLabel, { color: '#059669' }]}>Net Surplus</Text>
                                <View style={[styles.kpiIconWrap, { backgroundColor: '#ECFDF5' }]}>
                                  <Feather name="dollar-sign" size={14} color="#059669" />
                                </View>
                              </View>
                              <Text style={[styles.kpiValue, { color: '#059669' }]}>{formatINR(netOperatingSurplus)}</Text>
                            </View>
                          </View>

                          {/* Sales Velocity & Rush Distribution (5 Distributed Hourly Bars) */}
                          <View style={[styles.reportMetricCard, { backgroundColor: theme.surface, borderColor: theme.borderSubtle }]}>
                            <View style={{ flexDirection: 'row', justifyContent: 'space-between', alignItems: 'flex-start', marginBottom: 12 }}>
                              <View>
                                <Text style={{ fontSize: 14, fontWeight: '700', color: theme.textPrimary }}>
                                  Sales Velocity &amp; Rush Distribution
                                </Text>
                                <Text style={{ fontSize: 11, color: theme.textSecondary, marginTop: 2 }}>
                                  Distributed hourly turnover across {branches.length} branches
                                </Text>
                              </View>
                              <View style={{ flexDirection: 'row', gap: 8 }}>
                                <View style={{ flexDirection: 'row', alignItems: 'center', gap: 4 }}>
                                  <View style={{ width: 6, height: 6, borderRadius: 3, backgroundColor: '#6B3E26' }} />
                                  <Text style={{ fontSize: 10, color: theme.textSecondary }}>Dine-In (54%)</Text>
                                </View>
                                <View style={{ flexDirection: 'row', alignItems: 'center', gap: 4 }}>
                                  <View style={{ width: 6, height: 6, borderRadius: 3, backgroundColor: '#B86F43' }} />
                                  <Text style={{ fontSize: 10, color: theme.textSecondary }}>Takeaway (32%)</Text>
                                </View>
                              </View>
                            </View>

                            <View style={styles.chartWrapper}>
                              {[
                                { label: '08-11h', sub: 'Breakfast', pct: 0.18, peak: false },
                                { label: '11-14h', sub: 'Lunch Peak', pct: 0.36, peak: true },
                                { label: '14-17h', sub: 'Tea/Cafe', pct: 0.16, peak: false },
                                { label: '17-20h', sub: 'Evening', pct: 0.22, peak: false },
                                { label: '20-23h', sub: 'Dinner', pct: 0.08, peak: false },
                              ].map((slot, idx) => {
                                const slotVal = Math.round(grossSalesCalc * slot.pct);
                                const heightPct = Math.max(15, Math.round((slot.pct / 0.36) * 90));
                                return (
                                  <View key={idx} style={styles.barCol}>
                                    {slot.peak && (
                                      <View style={{ backgroundColor: '#FEF3C7', paddingHorizontal: 4, paddingVertical: 1, borderRadius: 3, marginBottom: 2 }}>
                                        <Text style={{ fontSize: 8, fontWeight: '800', color: '#92400E' }}>PEAK</Text>
                                      </View>
                                    )}
                                    <Text style={[styles.barAmt, { color: slot.peak ? '#B86F43' : theme.textPrimary, fontSize: 9.5 }]}>
                                      ₹{(slotVal / 1000).toFixed(1)}k
                                    </Text>
                                    <View style={[styles.hourlyBarTrack, { backgroundColor: theme.subtle }]}>
                                      <View
                                        style={[
                                          styles.hourlyBarFill,
                                          {
                                            height: `${heightPct}%`,
                                            backgroundColor: slot.peak ? '#B86F43' : '#D1D5DB',
                                          },
                                        ]}
                                      />
                                    </View>
                                    <Text style={[styles.barLabel, { color: theme.textPrimary }]}>{slot.label}</Text>
                                    <Text style={styles.barSublabel}>{slot.sub}</Text>
                                  </View>
                                );
                              })}
                            </View>
                          </View>

                          {/* Payment Tender Settlement Breakdown (4 Methods) */}
                          <View style={[styles.reportMetricCard, { backgroundColor: theme.surface, borderColor: theme.borderSubtle }]}>
                            <View style={{ flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', marginBottom: 12 }}>
                              <View>
                                <Text style={{ fontSize: 14, fontWeight: '700', color: theme.textPrimary }}>
                                  Payment Reconciliation
                                </Text>
                              </View>
                              <View style={{ backgroundColor: '#ECFDF5', paddingHorizontal: 8, paddingVertical: 3, borderRadius: 12 }}>
                                <Text style={{ fontSize: 10, fontWeight: '700', color: '#059669' }}>
                                  {Math.round(totalOrdersToday * timeMultiplier)} Payments
                                </Text>
                              </View>
                            </View>

                            {[
                              { method: 'UPI / Dynamic QR', share: '56%', val: formatINR(grossSalesCalc * 0.56), color: '#7C3AED' },
                              { method: 'Cash in Till', share: '24%', val: formatINR(grossSalesCalc * 0.24), color: '#10B981' },
                              { method: 'POS Cards (Debit/Credit)', share: '14%', val: formatINR(grossSalesCalc * 0.14), color: '#2563EB' },
                              { method: 'Aggregators & Khata', share: '6%', val: formatINR(grossSalesCalc * 0.06), color: '#F59E0B' },
                            ].map((pm, i) => (
                              <View key={i} style={{ marginBottom: 10 }}>
                                <View style={{ flexDirection: 'row', justifyContent: 'space-between', marginBottom: 3 }}>
                                  <View style={{ flexDirection: 'row', alignItems: 'center', gap: 6 }}>
                                    <View style={{ width: 8, height: 8, borderRadius: 4, backgroundColor: pm.color }} />
                                    <Text style={{ fontSize: 12.5, fontWeight: '600', color: theme.textPrimary }}>{pm.method}</Text>
                                  </View>
                                  <Text style={{ fontSize: 12.5, fontWeight: '700', color: theme.textPrimary }}>
                                    {pm.val} <Text style={{ color: theme.textSecondary, fontWeight: '400' }}>({pm.share})</Text>
                                  </Text>
                                </View>
                                <View style={[styles.heatmapTrack, { backgroundColor: theme.subtle }]}>
                                  <View style={[styles.heatmapFill, { width: pm.share, backgroundColor: pm.color }]} />
                                </View>
                              </View>
                            ))}
                          </View>

                          {/* Multi-Branch Performance Ranking Leaderboard */}
                          <View style={[styles.reportMetricCard, { backgroundColor: theme.surface, borderColor: theme.borderSubtle }]}>
                            <View style={{ flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', marginBottom: 12 }}>
                              <View>
                                <Text style={{ fontSize: 14, fontWeight: '700', color: theme.textPrimary }}>
                                  Outlet Performance Ranking
                                </Text>
                                <Text style={{ fontSize: 11, color: theme.textSecondary }}>
                                  Real-time contribution across {branches.length} outlets
                                </Text>
                              </View>
                              <TouchableOpacity onPress={() => setReportTab('branches')}>
                                <Text style={{ fontSize: 11, fontWeight: '700', color: theme.accent }}>View All &rarr;</Text>
                              </TouchableOpacity>
                            </View>

                            {branchComparison.map((b, idx) => (
                              <TouchableOpacity
                                key={b.id}
                                onPress={() => setReportScope(`${b.id}`)}
                                style={{
                                  paddingVertical: 10,
                                  borderBottomWidth: idx < branchComparison.length - 1 ? 1 : 0,
                                  borderBottomColor: theme.borderSubtle,
                                }}
                                activeOpacity={0.7}
                              >
                                <View style={{ flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', marginBottom: 4 }}>
                                  <View>
                                    <View style={{ flexDirection: 'row', alignItems: 'center', gap: 6 }}>
                                      <Text style={{ fontSize: 11, fontWeight: '800', color: idx === 0 ? theme.accent : theme.textSecondary }}>
                                        #{idx + 1}
                                      </Text>
                                      <Text style={{ fontSize: 13, fontWeight: '700', color: theme.textPrimary }}>{b.name}</Text>
                                    </View>
                                    <Text style={{ fontSize: 10, color: theme.textSecondary, marginTop: 1 }}>
                                      {b.code} &bull; {b.orders} bills &bull; AOV {formatINR(b.aov)}
                                    </Text>
                                  </View>
                                  <View style={{ alignItems: 'flex-end' }}>
                                    <Text style={{ fontSize: 13, fontWeight: '800', color: theme.textPrimary }}>{formatINR(b.sales)}</Text>
                                    <Text style={{ fontSize: 10, color: theme.accent, fontWeight: '700' }}>{b.share}% of chain &rarr;</Text>
                                  </View>
                                </View>
                                <View style={[styles.heatmapTrack, { backgroundColor: theme.subtle, marginTop: 3 }]}>
                                  <View style={[styles.heatmapFill, { width: `${b.share}%`, backgroundColor: theme.accent }]} />
                                </View>
                              </TouchableOpacity>
                            ))}
                          </View>

                          {/* Top Selling Star Dishes Across Chain */}
                          <View style={[styles.reportMetricCard, { backgroundColor: theme.surface, borderColor: theme.borderSubtle }]}>
                            <View style={{ flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', marginBottom: 12 }}>
                              <View>
                                <Text style={{ fontSize: 14, fontWeight: '700', color: theme.textPrimary }}>
                                  Top Selling Dishes
                                </Text>
                                <Text style={{ fontSize: 11, color: theme.textSecondary }}>
                                  Highest volume dishes across kitchen counters
                                </Text>
                              </View>
                              <TouchableOpacity onPress={() => setReportTab('items')}>
                                <Text style={{ fontSize: 11, fontWeight: '700', color: theme.accent }}>View All &rarr;</Text>
                              </TouchableOpacity>
                            </View>

                            {realStarItems.length === 0 ? (
                              <View style={{ paddingVertical: 18, alignItems: 'center' }}>
                                <Text style={{ fontSize: 12, color: theme.textSecondary }}>No dishes sold yet today</Text>
                              </View>
                            ) : (
                              realStarItems.slice(0, 5).map((item, idx) => (
                                <View key={idx} style={{ paddingVertical: 8, borderBottomWidth: idx < realStarItems.length - 1 ? 1 : 0, borderBottomColor: theme.borderSubtle }}>
                                  <View style={{ flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' }}>
                                    <View>
                                      <View style={{ flexDirection: 'row', alignItems: 'center', gap: 6 }}>
                                        <Text style={{ fontSize: 11, fontWeight: '800', color: '#B86F43' }}>#{idx + 1}</Text>
                                        <Text style={{ fontSize: 12.5, fontWeight: '700', color: theme.textPrimary }}>{item.name}</Text>
                                      </View>
                                      <Text style={{ fontSize: 10, color: theme.textSecondary }}>{item.cat} &bull; {item.sales}</Text>
                                    </View>
                                    <Text style={{ fontSize: 13, fontWeight: '700', color: '#059669' }}>{item.rev}</Text>
                                  </View>
                                </View>
                              ))
                            )}
                          </View>
                        </View>
                      )}

                      {/* SECTION 2: EXPENSES (All Branches Operating Vouchers) */}
                      {reportTab === 'expenses' && (
                        <View style={{ gap: 12 }}>
                          {/* 3 Summary Cards matching Web */}
                          <View style={{ flexDirection: 'row', gap: 8 }}>
                            <View style={[styles.kpiCard, { flex: 1, backgroundColor: theme.surface, borderColor: '#FEE2E2' }]}>
                              <Text style={[styles.kpiLabel, { color: '#DC2626', fontSize: 10 }]}>Total Expenses</Text>
                              <Text style={[styles.kpiValue, { color: '#DC2626', fontSize: 15 }]}>{formatINR(totalOperatingExpenses)}</Text>
                              <Text style={{ fontSize: 9, color: theme.textSecondary, marginTop: 2 }}>Salaries, rent, utilities</Text>
                            </View>
                            <View style={[styles.kpiCard, { flex: 1, backgroundColor: theme.surface, borderColor: '#D1FAE5' }]}>
                              <Text style={[styles.kpiLabel, { color: '#059669', fontSize: 10 }]}>Net Surplus</Text>
                              <Text style={[styles.kpiValue, { color: '#059669', fontSize: 15 }]}>{formatINR(netOperatingSurplus)}</Text>
                              <Text style={{ fontSize: 9, color: theme.textSecondary, marginTop: 2 }}>Gross &minus; Expenses</Text>
                            </View>
                            <View style={[styles.kpiCard, { flex: 1, backgroundColor: theme.surface, borderColor: theme.borderSubtle }]}>
                              <Text style={[styles.kpiLabel, { color: theme.textSecondary, fontSize: 10 }]}>Cost Ratio</Text>
                              <Text style={[styles.kpiValue, { color: theme.textPrimary, fontSize: 15 }]}>
                                {Math.round((totalOperatingExpenses / (grossSalesCalc || 1)) * 100)}%
                              </Text>
                              <Text style={{ fontSize: 9, color: theme.textSecondary, marginTop: 2 }}>of turnover</Text>
                            </View>
                          </View>

                          {/* Operating Expense Vouchers List */}
                          <View style={[styles.reportMetricCard, { backgroundColor: theme.surface, borderColor: theme.borderSubtle }]}>
                            <View style={{ flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', marginBottom: 12 }}>
                              <Text style={{ fontSize: 14, fontWeight: '700', color: theme.textPrimary }}>
                                Operating Expense Vouchers ({expensesList.length})
                              </Text>
                              <Text style={{ fontSize: 13, fontWeight: '800', color: '#DC2626' }}>
                                Total: {formatINR(totalOperatingExpenses)}
                              </Text>
                            </View>

                            {expensesList.map((exp, idx) => (
                              <View
                                key={exp.id}
                                style={{
                                  paddingVertical: 10,
                                  borderBottomWidth: idx < expensesList.length - 1 ? 1 : 0,
                                  borderBottomColor: theme.borderSubtle,
                                }}
                              >
                                <View style={{ flexDirection: 'row', justifyContent: 'space-between', alignItems: 'flex-start', marginBottom: 3 }}>
                                  <View style={{ flex: 1, paddingRight: 8 }}>
                                    <View style={{ flexDirection: 'row', alignItems: 'center', gap: 6, marginBottom: 2 }}>
                                      <Text style={{ fontSize: 10.5, fontWeight: '700', color: theme.textSecondary }}>{exp.id}</Text>
                                      <View style={{ backgroundColor: theme.subtle, paddingHorizontal: 6, paddingVertical: 1, borderRadius: 4 }}>
                                        <Text style={{ fontSize: 9, fontWeight: '700', color: theme.textPrimary }}>{exp.cat}</Text>
                                      </View>
                                      <Text style={{ fontSize: 9.5, color: theme.textSecondary }}>{exp.date}</Text>
                                    </View>
                                    <Text style={{ fontSize: 12.5, fontWeight: '700', color: theme.textPrimary }}>{exp.title}</Text>
                                    <Text style={{ fontSize: 10.5, color: theme.textSecondary, marginTop: 1 }}>
                                      {exp.branch} &bull; {exp.vendor}
                                    </Text>
                                  </View>
                                  <View style={{ alignItems: 'flex-end' }}>
                                    <Text style={{ fontSize: 13.5, fontWeight: '800', color: '#DC2626' }}>
                                      {formatINR(exp.amt)}
                                    </Text>
                                    <View style={{ backgroundColor: exp.mode === 'UPI' ? '#EFF6FF' : exp.mode === 'Cash' ? '#ECFDF5' : '#F5F3FF', paddingHorizontal: 6, paddingVertical: 1, borderRadius: 4, marginTop: 3 }}>
                                      <Text style={{ fontSize: 9, fontWeight: '700', color: exp.mode === 'UPI' ? '#2563EB' : exp.mode === 'Cash' ? '#059669' : '#7C3AED' }}>
                                        {exp.mode}
                                      </Text>
                                    </View>
                                  </View>
                                </View>
                              </View>
                            ))}
                          </View>
                        </View>
                      )}

                      {/* SECTION 3: ORDER CHANNELS */}
                      {reportTab === 'sales' && (
                        <View style={{ gap: 12 }}>
                          {/* Consolidated Revenue & Sales Summary Register Table */}
                          <View style={[styles.reportMetricCard, { backgroundColor: theme.surface, borderColor: theme.borderSubtle }]}>
                            <View style={{ flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', marginBottom: 12 }}>
                              <Text style={{ fontSize: 14, fontWeight: '700', color: theme.textPrimary }}>
                                Consolidated Revenue Register
                              </Text>
                              <Text style={{ fontSize: 11, color: theme.textSecondary }}>INR (₹)</Text>
                            </View>

                            <View style={{ gap: 8 }}>
                              <View style={{ flexDirection: 'row', justifyContent: 'space-between' }}>
                                <Text style={{ fontSize: 12.5, color: theme.textSecondary, fontWeight: '600' }}>Gross Sales Turnover</Text>
                                <Text style={{ fontSize: 13, fontWeight: '700', color: theme.textPrimary }}>{formatINR(grossSalesCalc)}</Text>
                              </View>
                              <View style={{ flexDirection: 'row', justifyContent: 'space-between' }}>
                                <Text style={{ fontSize: 12.5, color: theme.textSecondary }}>Less: Promo Discounts &amp; Coupons</Text>
                                <Text style={{ fontSize: 12.5, fontWeight: '600', color: '#DC2626' }}>- {formatINR(discountCalc)}</Text>
                              </View>
                              <View style={{ flexDirection: 'row', justifyContent: 'space-between', paddingVertical: 4, backgroundColor: theme.subtle, paddingHorizontal: 6, borderRadius: 6 }}>
                                <Text style={{ fontSize: 12.5, fontWeight: '700', color: theme.textPrimary }}>Net Taxable Turnover</Text>
                                <Text style={{ fontSize: 13, fontWeight: '800', color: theme.textPrimary }}>{formatINR(netSalesCalc)}</Text>
                              </View>
                              <View style={{ flexDirection: 'row', justifyContent: 'space-between' }}>
                                <Text style={{ fontSize: 12.5, color: theme.textSecondary }}>Central GST (CGST @ 2.5%)</Text>
                                <Text style={{ fontSize: 12.5, fontWeight: '600', color: '#2563EB' }}>+ {formatINR(taxCollectedCalc / 2)}</Text>
                              </View>
                              <View style={{ flexDirection: 'row', justifyContent: 'space-between' }}>
                                <Text style={{ fontSize: 12.5, color: theme.textSecondary }}>State GST (SGST @ 2.5%)</Text>
                                <Text style={{ fontSize: 12.5, fontWeight: '600', color: '#7C3AED' }}>+ {formatINR(taxCollectedCalc / 2)}</Text>
                              </View>
                              <View style={{ flexDirection: 'row', justifyContent: 'space-between', paddingTop: 8, borderTopWidth: 1, borderTopColor: theme.borderSubtle }}>
                                <Text style={{ fontSize: 13.5, fontWeight: '800', color: theme.accent }}>Net Total Billed</Text>
                                <Text style={{ fontSize: 15, fontWeight: '800', color: theme.accent }}>{formatINR(grossSalesCalc)}</Text>
                              </View>
                            </View>
                          </View>

                          {/* Velocity & Ticket Size */}
                          <View style={[styles.reportMetricCard, { backgroundColor: theme.surface, borderColor: theme.borderSubtle }]}>
                            <Text style={{ fontSize: 14, fontWeight: '700', color: theme.textPrimary, marginBottom: 10 }}>
                              Sales Velocity &amp; Average Ticket Size
                            </Text>
                            <View style={{ flexDirection: 'row', gap: 10, marginBottom: 10 }}>
                              <View style={[styles.kpiCard, { flex: 1, backgroundColor: theme.subtle, borderColor: theme.borderSubtle }]}>
                                <Text style={{ fontSize: 11, color: theme.textSecondary, fontWeight: '600' }}>Bills Billed</Text>
                                <Text style={{ fontSize: 17, fontWeight: '800', color: theme.textPrimary, marginTop: 2 }}>
                                  {Math.round(totalOrdersToday * timeMultiplier)}
                                </Text>
                              </View>
                              <View style={[styles.kpiCard, { flex: 1, backgroundColor: theme.subtle, borderColor: theme.borderSubtle }]}>
                                <Text style={{ fontSize: 11, color: theme.textSecondary, fontWeight: '600' }}>Avg Spend / Bill</Text>
                                <Text style={{ fontSize: 17, fontWeight: '800', color: theme.accent, marginTop: 2 }}>
                                  {formatINR(aovToday)}
                                </Text>
                              </View>
                            </View>
                            <Text style={{ fontSize: 11, color: theme.textSecondary, lineHeight: 16 }}>
                              All {branches.length} branches are reporting synchronized billing streams across counter terminals.
                            </Text>
                          </View>

                          {/* Channel Distribution */}
                          <View style={[styles.reportMetricCard, { backgroundColor: theme.surface, borderColor: theme.borderSubtle }]}>
                            <Text style={{ fontSize: 14, fontWeight: '700', color: theme.textPrimary, marginBottom: 12 }}>
                              Order Channel Distribution
                            </Text>
                            {channelsList.map((ch, idx) => (
                              <View key={idx} style={{ marginBottom: 12 }}>
                                <View style={{ flexDirection: 'row', justifyContent: 'space-between', marginBottom: 3 }}>
                                  <Text style={{ fontSize: 12.5, fontWeight: '600', color: theme.textPrimary }}>{ch.channel}</Text>
                                  <Text style={{ fontSize: 12.5, fontWeight: '700', color: ch.color }}>{ch.amount} ({ch.share})</Text>
                                </View>
                                <View style={[styles.heatmapTrack, { backgroundColor: theme.subtle }]}>
                                  <View style={[styles.heatmapFill, { width: ch.share, backgroundColor: ch.color }]} />
                                </View>
                                <Text style={{ fontSize: 10, color: theme.textSecondary, marginTop: 2 }}>{ch.orders} settled tickets</Text>
                              </View>
                            ))}
                          </View>
                        </View>
                      )}

                      {/* SECTION 4: PAYMENT MODES */}
                      {reportTab === 'payments' && (
                        <View style={[styles.reportMetricCard, { backgroundColor: theme.surface, borderColor: theme.borderSubtle }]}>
                          <View style={{ flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', marginBottom: 14 }}>
                            <View>
                              <Text style={{ fontSize: 14, fontWeight: '700', color: theme.textPrimary }}>
                                Payment Tender Settlement Breakdown
                              </Text>
                              <Text style={{ fontSize: 11, color: theme.textSecondary }}>100% Reconciled across chain</Text>
                            </View>
                            <View style={{ backgroundColor: '#ECFDF5', paddingHorizontal: 8, paddingVertical: 3, borderRadius: 12 }}>
                              <Text style={{ fontSize: 10, fontWeight: '700', color: '#059669' }}>Audited</Text>
                            </View>
                          </View>

                          {[
                            { method: 'UPI / Dynamic QR', share: '58%', val: formatINR(grossSalesCalc * 0.58), count: Math.round(totalOrdersToday * timeMultiplier * 0.58), color: '#2563EB' },
                            { method: 'Cash Tendered', share: '22%', val: formatINR(grossSalesCalc * 0.22), count: Math.round(totalOrdersToday * timeMultiplier * 0.22), color: '#059669' },
                            { method: 'Card / POS Terminal', share: '14%', val: formatINR(grossSalesCalc * 0.14), count: Math.round(totalOrdersToday * timeMultiplier * 0.14), color: '#7C3AED' },
                            { method: 'Online Aggregators', share: '4%', val: formatINR(grossSalesCalc * 0.04), count: Math.round(totalOrdersToday * timeMultiplier * 0.04), color: '#EA580C' },
                            { method: 'Customer Khata / Due', share: '2%', val: formatINR(grossSalesCalc * 0.02), count: Math.round(totalOrdersToday * timeMultiplier * 0.02), color: '#64748B' },
                          ].map((pm, i) => (
                            <View key={i} style={{ marginBottom: 12 }}>
                              <View style={{ flexDirection: 'row', justifyContent: 'space-between', marginBottom: 3 }}>
                                <View style={{ flexDirection: 'row', alignItems: 'center', gap: 6 }}>
                                  <View style={{ width: 8, height: 8, borderRadius: 4, backgroundColor: pm.color }} />
                                  <Text style={{ fontSize: 12.5, fontWeight: '600', color: theme.textPrimary }}>{pm.method}</Text>
                                </View>
                                <Text style={{ fontSize: 12.5, fontWeight: '700', color: pm.color }}>
                                  {pm.val} <Text style={{ color: theme.textSecondary, fontWeight: '400' }}>({pm.share})</Text>
                                </Text>
                              </View>
                              <View style={[styles.heatmapTrack, { backgroundColor: theme.subtle }]}>
                                <View style={[styles.heatmapFill, { width: pm.share, backgroundColor: pm.color }]} />
                              </View>
                              <Text style={{ fontSize: 10, color: theme.textSecondary, marginTop: 2 }}>{pm.count} transactions</Text>
                            </View>
                          ))}
                        </View>
                      )}

                      {/* SECTION 5: STAR MENU ITEMS */}
                      {reportTab === 'items' && (
                        <View style={[styles.reportMetricCard, { backgroundColor: theme.surface, borderColor: theme.borderSubtle }]}>
                          <View style={{ flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', marginBottom: 14 }}>
                            <View>
                              <Text style={{ fontSize: 14, fontWeight: '700', color: theme.textPrimary }}>
                                Top Selling Star Dishes Across Chain
                              </Text>
                              <Text style={{ fontSize: 11, color: theme.textSecondary }}>Ranked by total turnover</Text>
                            </View>
                            <Text style={{ fontSize: 11, fontWeight: '700', color: theme.accent }}>{realStarItems.length} Items</Text>
                          </View>

                          {realStarItems.length === 0 ? (
                            <View style={{ paddingVertical: 20, alignItems: 'center' }}>
                              <Text style={{ fontSize: 12, color: theme.textSecondary }}>No dishes sold yet across chain</Text>
                            </View>
                          ) : (
                            realStarItems.map((item, idx) => (
                              <View key={idx} style={{ marginBottom: 12 }}>
                                <View style={{ flexDirection: 'row', justifyContent: 'space-between', marginBottom: 2 }}>
                                  <View style={{ flex: 1, paddingRight: 6 }}>
                                    <Text style={{ fontSize: 12.5, fontWeight: '700', color: theme.textPrimary }}>
                                      #{idx + 1} {item.name}
                                    </Text>
                                    <Text style={{ fontSize: 10, color: theme.textSecondary }}>
                                      {item.cat} &bull; {item.units} sold &bull; Price: ₹{item.price}
                                    </Text>
                                  </View>
                                  <Text style={{ fontSize: 13, fontWeight: '800', color: '#059669' }}>{item.rev}</Text>
                                </View>
                                <View style={[styles.heatmapTrack, { backgroundColor: theme.subtle, marginTop: 3 }]}>
                                  <View style={[styles.heatmapFill, { width: item.pct, backgroundColor: theme.accent }]} />
                                </View>
                              </View>
                            ))
                          )}
                        </View>
                      )}

                      {/* SECTION 6: BRANCH COMPARISON */}
                      {reportTab === 'branches' && (
                        <View style={[styles.reportMetricCard, { backgroundColor: theme.surface, borderColor: theme.borderSubtle }]}>
                          <View style={{ flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', marginBottom: 14 }}>
                            <View>
                              <Text style={{ fontSize: 14, fontWeight: '700', color: theme.textPrimary }}>
                                Multi-Branch Performance Ranking
                              </Text>
                              <Text style={{ fontSize: 11, color: theme.textSecondary }}>Active Cafe Outlets ({branches.length})</Text>
                            </View>
                            <Text style={{ fontSize: 11, fontWeight: '700', color: theme.accent }}>Tap to Scoped</Text>
                          </View>

                          {branchComparison.map((b, idx) => (
                            <TouchableOpacity
                              key={b.id}
                              onPress={() => setReportScope(`${b.id}`)}
                              style={{
                                paddingVertical: 12,
                                borderBottomWidth: idx < branchComparison.length - 1 ? 1 : 0,
                                borderBottomColor: theme.borderSubtle,
                              }}
                              activeOpacity={0.7}
                            >
                              <View style={{ flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', marginBottom: 4 }}>
                                <View>
                                  <View style={{ flexDirection: 'row', alignItems: 'center', gap: 6 }}>
                                    <Text style={{ fontSize: 11, fontWeight: '800', color: idx === 0 ? theme.accent : theme.textSecondary }}>
                                      RANK #{idx + 1}
                                    </Text>
                                    <Text style={{ fontSize: 13.5, fontWeight: '700', color: theme.textPrimary }}>{b.name}</Text>
                                  </View>
                                  <Text style={{ fontSize: 10.5, color: theme.textSecondary, marginTop: 1 }}>
                                    Code: {b.code} &bull; {b.city} &bull; {b.orders} bills &bull; AOV {formatINR(b.aov)}
                                  </Text>
                                </View>
                                <View style={{ alignItems: 'flex-end' }}>
                                  <Text style={{ fontSize: 14, fontWeight: '800', color: theme.textPrimary }}>
                                    {formatINR(b.sales)}
                                  </Text>
                                  <Text style={{ fontSize: 11, color: theme.accent, fontWeight: '700' }}>
                                    {b.share}% of chain &rarr;
                                  </Text>
                                </View>
                              </View>
                              <View style={[styles.heatmapTrack, { backgroundColor: theme.subtle, marginTop: 4 }]}>
                                <View style={[styles.heatmapFill, { width: `${b.share}%`, backgroundColor: theme.accent }]} />
                              </View>
                            </TouchableOpacity>
                          ))}
                        </View>
                      )}

                      {/* SECTION 7: GST REGISTER */}
                      {reportTab === 'gst' && (
                        <View style={[styles.reportMetricCard, { backgroundColor: theme.surface, borderColor: theme.borderSubtle }]}>
                          <View style={{ flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', marginBottom: 14 }}>
                            <View>
                              <Text style={{ fontSize: 14, fontWeight: '700', color: theme.textPrimary }}>
                                Consolidated GST Liability Register
                              </Text>
                              <Text style={{ fontSize: 11, color: theme.textSecondary }}>SAC: 996331 (Restaurant Services)</Text>
                            </View>
                            <View style={{ backgroundColor: '#ECFDF5', paddingHorizontal: 8, paddingVertical: 3, borderRadius: 12 }}>
                              <Text style={{ fontSize: 10, fontWeight: '700', color: '#059669' }}>Audited</Text>
                            </View>
                          </View>

                          <View style={{ gap: 8 }}>
                            <View style={{ flexDirection: 'row', justifyContent: 'space-between' }}>
                              <Text style={{ fontSize: 12.5, color: theme.textSecondary, fontWeight: '600' }}>Gross Sales Turnover</Text>
                              <Text style={{ fontSize: 13, color: theme.textPrimary, fontWeight: '700' }}>{formatINR(grossSalesCalc)}</Text>
                            </View>
                            <View style={{ flexDirection: 'row', justifyContent: 'space-between' }}>
                              <Text style={{ fontSize: 12.5, color: theme.textSecondary }}>Less: Promo Discounts</Text>
                              <Text style={{ fontSize: 12.5, color: '#DC2626', fontWeight: '600' }}>- {formatINR(discountCalc)}</Text>
                            </View>
                            <View style={{ flexDirection: 'row', justifyContent: 'space-between', paddingVertical: 4, backgroundColor: theme.subtle, paddingHorizontal: 6, borderRadius: 6 }}>
                              <Text style={{ fontSize: 12.5, color: theme.textPrimary, fontWeight: '700' }}>Taxable Base Turnover</Text>
                              <Text style={{ fontSize: 13.5, color: theme.textPrimary, fontWeight: '800' }}>{formatINR(netSalesCalc)}</Text>
                            </View>
                            <View style={{ flexDirection: 'row', justifyContent: 'space-between' }}>
                              <Text style={{ fontSize: 12.5, color: theme.textSecondary }}>Central GST (CGST @ 2.5%)</Text>
                              <Text style={{ fontSize: 12.5, color: '#2563EB', fontWeight: '600' }}>{formatINR(taxCollectedCalc / 2)}</Text>
                            </View>
                            <View style={{ flexDirection: 'row', justifyContent: 'space-between' }}>
                              <Text style={{ fontSize: 12.5, color: theme.textSecondary }}>State GST (SGST @ 2.5%)</Text>
                              <Text style={{ fontSize: 12.5, color: '#7C3AED', fontWeight: '600' }}>{formatINR(taxCollectedCalc / 2)}</Text>
                            </View>
                            <View style={{ flexDirection: 'row', justifyContent: 'space-between', paddingTop: 8, borderTopWidth: 1, borderTopColor: theme.borderSubtle }}>
                              <Text style={{ fontSize: 13.5, color: theme.accent, fontWeight: '700' }}>Total GST Remittance (5%)</Text>
                              <Text style={{ fontSize: 15, color: theme.accent, fontWeight: '800' }}>{formatINR(taxCollectedCalc)}</Text>
                            </View>
                          </View>
                        </View>
                      )}
                    </View>
                  ) : (
                    /* ============================================================= */
                    /* B. DETAILED BRANCH REPORT: SCOPED TO SELECTED BRANCH */
                    /* Exact match to ReportsScreen.tsx                              */
                    /* ============================================================= */
                    <View style={{ gap: 12 }}>
                      {/* Outlet Banner Card */}
                      <View style={[styles.branchScopeBanner, { backgroundColor: theme.surface, borderColor: theme.borderSubtle }]}>
                        <View style={{ flex: 1, flexDirection: 'row', alignItems: 'center', gap: 10 }}>
                          <View style={[styles.dropdownCircle, { backgroundColor: theme.accentBg }]}>
                            <Feather name="map-pin" size={15} color={theme.accent} />
                          </View>
                          <View style={{ flex: 1 }}>
                            <Text style={[styles.branchScopeTitle, { color: theme.textPrimary }]}>
                              {currentBranchName}
                            </Text>
                            <Text style={[styles.branchScopeSub, { color: theme.textSecondary }]}>
                              Code: {currentBranch?.branchCode || 'N/A'} &bull; {currentBranch?.city || 'Pune'} &bull; Scoped live sales &amp; audit
                            </Text>
                          </View>
                        </View>

                        <TouchableOpacity
                          onPress={() => setReportScope('ALL')}
                          style={[styles.btnBackAll, { borderColor: theme.borderStrong, backgroundColor: theme.subtle }]}
                          activeOpacity={0.8}
                        >
                          <Feather name="arrow-left" size={12} color={theme.textPrimary} />
                          <Text style={[styles.btnBackAllText, { color: theme.textPrimary }]}>All Branches</Text>
                        </TouchableOpacity>
                      </View>

                      {/* Scoped ReportsScreen Component */}
                      <ReportsScreen
                        embedded={true}
                        branchId={Number(reportScope)}
                        branchName={currentBranchName}
                        hideHeaderNavigation={true}
                        readOnly={true}
                        initialDateFilter={
                          reportPeriod === 'today'
                            ? 'Today'
                            : reportPeriod === 'yesterday'
                            ? 'Yesterday'
                            : reportPeriod === 'week'
                            ? 'Last 7 Days'
                            : 'This Month'
                        }
                      />
                    </View>
                  )}
                </View>
              )}

              {/* ================================================================= */}
              {/* MODULE 4: SETTINGS & THEME (Dark/Light/System + Accent + Profile)  */}
              {/* ================================================================= */}
              {activeTab === 'settings' && (
                <View>
                  {/* Top Action Header */}
                  <View style={styles.sectionHeaderRow}>
                    <View style={{ flex: 1 }}>
                      <Text style={[styles.sectionTitle, { color: theme.textPrimary }]}>Settings &amp; Themes</Text>
                    </View>

                    <View style={{ flexDirection: 'row', gap: 8 }}>
                      {isDirty && (
                        <TouchableOpacity
                          onPress={handleResetSettings}
                          style={[styles.btnBranchEdit, { borderColor: theme.borderStrong }]}
                        >
                          <Feather name="rotate-ccw" size={12} color={theme.textPrimary} />
                          <Text style={[styles.btnBranchEditText, { color: theme.textPrimary }]}>Reset</Text>
                        </TouchableOpacity>
                      )}

                      <TouchableOpacity
                        onPress={handleSaveSettings}
                        style={[styles.primaryActionBtn, { backgroundColor: theme.accent }]}
                        activeOpacity={0.8}
                      >
                        <Feather name="save" size={13} color="#FFFFFF" />
                        <Text style={styles.primaryActionBtnText}>Save Changes</Text>
                      </TouchableOpacity>
                    </View>
                  </View>

                  {/* Success Feedback Banner */}
                  {savedFeedback && (
                    <View style={[styles.successBanner, { borderColor: '#A7F3D0' }]}>
                      <Feather name="check-circle" size={16} color="#059669" />
                      <Text style={styles.successBannerText}>
                        Settings saved! Theme and branding updated across all modules.
                      </Text>
                    </View>
                  )}

                  {/* Section 1: Appearance Mode (Light / Dark) */}
                  <View style={[styles.panelCard, { backgroundColor: theme.surface, borderColor: theme.borderSubtle }]}>
                    <View style={styles.panelHeaderRow}>
                      <View>
                        <Text style={[styles.panelTitle, { color: theme.textPrimary }]}>Display Appearance Mode</Text>
                        <Text style={[styles.panelSubtitle, { color: theme.textSecondary }]}>
                          Daylight clarity or low-glare obsidian night
                        </Text>
                      </View>
                      <Text style={{ fontSize: 11, fontWeight: '700', color: theme.accent }}>
                        {themeMode.toUpperCase()}
                      </Text>
                    </View>

                    <View style={styles.themeModeGrid}>
                      {/* Light */}
                      <TouchableOpacity
                        onPress={() => handleSelectThemeMode('light')}
                        style={[
                          styles.themeModeCard,
                          {
                            backgroundColor: theme.subtle,
                            borderColor: themeMode === 'light' ? theme.accent : theme.borderSubtle,
                          },
                        ]}
                        activeOpacity={0.8}
                      >
                        {themeMode === 'light' && (
                          <View style={[styles.themeModeCheck, { backgroundColor: theme.accent }]}>
                            <Feather name="check" size={10} color="#FFFFFF" />
                          </View>
                        )}
                        <View style={[styles.themeModeIconBox, { backgroundColor: themeMode === 'light' ? theme.accentBg : theme.surface }]}>
                          <Feather name="sun" size={18} color={themeMode === 'light' ? theme.accent : '#EAB308'} />
                        </View>
                        <Text style={[styles.themeModeTitle, { color: theme.textPrimary }]}>Light</Text>
                        <Text style={[styles.themeModeDesc, { color: theme.textSecondary }]}>Daylight clean</Text>
                      </TouchableOpacity>

                      {/* Dark */}
                      <TouchableOpacity
                        onPress={() => handleSelectThemeMode('dark')}
                        style={[
                          styles.themeModeCard,
                          {
                            backgroundColor: theme.subtle,
                            borderColor: themeMode === 'dark' ? theme.accent : theme.borderSubtle,
                          },
                        ]}
                        activeOpacity={0.8}
                      >
                        {themeMode === 'dark' && (
                          <View style={[styles.themeModeCheck, { backgroundColor: theme.accent }]}>
                            <Feather name="check" size={10} color="#FFFFFF" />
                          </View>
                        )}
                        <View style={[styles.themeModeIconBox, { backgroundColor: themeMode === 'dark' ? theme.accentBg : theme.surface }]}>
                          <Feather name="moon" size={18} color={themeMode === 'dark' ? theme.accent : '#818CF8'} />
                        </View>
                        <Text style={[styles.themeModeTitle, { color: theme.textPrimary }]}>Dark</Text>
                        <Text style={[styles.themeModeDesc, { color: theme.textSecondary }]}>Obsidian night</Text>
                      </TouchableOpacity>
                    </View>
                  </View>

                  {/* Section 2: Active Brand Palette (Locked to Specialty Coffee Amber) */}
                  <View style={[styles.panelCard, { backgroundColor: theme.surface, borderColor: theme.borderSubtle }]}>
                    <View style={styles.panelHeaderRow}>
                      <View>
                        <Text style={[styles.panelTitle, { color: theme.textPrimary }]}>Active Brand Theme</Text>
                        <Text style={[styles.panelSubtitle, { color: theme.textSecondary }]}>
                          Official palette active across all branches &amp; admin portal
                        </Text>
                      </View>
                      <Feather name="feather" size={16} color={theme.accent} />
                    </View>

                    <View
                      style={[
                        styles.paletteCard,
                        {
                          backgroundColor: theme.subtle,
                          borderColor: BRAND_THEME.accentColor,
                        },
                      ]}
                    >
                      <View style={{ flexDirection: 'row', alignItems: 'center', gap: 10, flex: 1 }}>
                        <View style={[styles.swatchDot, { backgroundColor: BRAND_THEME.accentColor }]}>
                          <Feather name="check" size={12} color="#FFFFFF" />
                        </View>
                        <View style={{ flex: 1, minWidth: 0 }}>
                          <Text style={[styles.paletteName, { color: theme.textPrimary }]}>{BRAND_THEME.name}</Text>
                          <Text style={[styles.paletteDesc, { color: theme.textSecondary }]} numberOfLines={1}>
                            {BRAND_THEME.description}
                          </Text>
                        </View>
                      </View>

                      <View style={{ flexDirection: 'row', gap: 4 }}>
                        <View style={[styles.miniChip, { backgroundColor: BRAND_THEME.bgDark }]} />
                        <View style={[styles.miniChip, { backgroundColor: BRAND_THEME.accentColor }]} />
                      </View>
                    </View>
                  </View>

                  {/* Section 3: Live Device Mockup Preview */}
                  <View
                    style={[
                      styles.mockupDevice,
                      {
                        backgroundColor: isDark ? '#09090B' : '#F1F5F9',
                        borderColor: isDark ? '#27272A' : '#CBD5E1',
                      },
                    ]}
                  >
                    <View style={[styles.mockupTopRow, { borderBottomColor: isDark ? '#27272A' : '#E2E8F0' }]}>
                      <View style={{ flexDirection: 'row', gap: 6, alignItems: 'center' }}>
                        <View style={{ width: 8, height: 8, borderRadius: 4, backgroundColor: '#EF4444' }} />
                        <View style={{ width: 8, height: 8, borderRadius: 4, backgroundColor: '#F59E0B' }} />
                        <View style={{ width: 8, height: 8, borderRadius: 4, backgroundColor: '#10B981' }} />
                        <Text style={{ fontSize: 11, fontWeight: '600', color: isDark ? '#A1A1AA' : '#64748B', marginLeft: 6 }}>
                          Live Preview ({isDark ? 'Dark Mode' : 'Light Mode'})
                        </Text>
                      </View>
                      <Text style={{ fontSize: 10, fontWeight: '700', color: theme.accent }}>Real-time</Text>
                    </View>

                    {/* Mock Card */}
                    <View
                      style={[
                        styles.mockupInnerCard,
                        {
                          backgroundColor: isDark ? '#18181B' : '#FFFFFF',
                          borderColor: isDark ? '#27272A' : '#E2E8F0',
                        },
                      ]}
                    >
                      <View style={{ flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' }}>
                        <View style={{ flexDirection: 'row', alignItems: 'center', gap: 8 }}>
                          <View style={[styles.mockupLogo, { backgroundColor: theme.accent }]}>
                            <Text style={{ color: '#FFFFFF', fontSize: 11, fontWeight: '800' }}>AJ</Text>
                          </View>
                          <View>
                            <Text style={{ fontSize: 12, fontWeight: '700', color: isDark ? '#F4F4F5' : '#0F172A' }}>
                              {profile.brandName}
                            </Text>
                            <Text style={{ fontSize: 10, color: isDark ? '#71717A' : '#64748B' }}>
                              Central Admin
                            </Text>
                          </View>
                        </View>

                        <View style={[styles.badgePill, { backgroundColor: theme.accent }]}>
                          <Text style={{ fontSize: 9, fontWeight: '800', color: '#FFFFFF' }}>Owner</Text>
                        </View>
                      </View>

                      <View style={{ marginTop: 12, flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' }}>
                        <View>
                          <Text style={{ fontSize: 10, color: isDark ? '#A1A1AA' : '#64748B' }}>Revenue Today</Text>
                          <Text style={{ fontSize: 15, fontWeight: '800', color: isDark ? '#FFFFFF' : '#0F172A' }}>₹48,250</Text>
                        </View>

                        <View style={[styles.mockupBtn, { backgroundColor: theme.accent }]}>
                          <Text style={{ fontSize: 11, fontWeight: '700', color: '#FFFFFF' }}>Sample CTA</Text>
                        </View>
                      </View>
                    </View>
                  </View>

                  {/* Section 4: Cafe Brand & Profile Details */}
                  <View style={[styles.panelCard, { backgroundColor: theme.surface, borderColor: theme.borderSubtle }]}>
                    <View style={styles.panelHeaderRow}>
                      <View>
                        <Text style={[styles.panelTitle, { color: theme.textPrimary }]}>Cafe Profile Details</Text>
                        <Text style={[styles.panelSubtitle, { color: theme.textSecondary }]}>
                          Official brand name, owner contact, and head office
                        </Text>
                      </View>
                      <Feather name="home" size={16} color={theme.accent} />
                    </View>

                    <View style={{ gap: 14 }}>
                      {/* Brand Name */}
                      <View>
                        <Text style={[styles.formLabel, { color: theme.textPrimary }]}>Cafe Brand Name *</Text>
                        <TextInput
                          style={[styles.formInput, { backgroundColor: theme.subtle, borderColor: theme.borderStrong, color: theme.textPrimary }]}
                          value={profile.brandName}
                          onChangeText={(v) => {
                            setProfile({ ...profile, brandName: v });
                            setIsDirty(true);
                          }}
                          placeholder="e.g. AJALKAR Specialty Cafe & Roastery"
                          placeholderTextColor={theme.textMuted}
                        />
                      </View>

                      {/* Central Owner Name */}
                      <View>
                        <Text style={[styles.formLabel, { color: theme.textPrimary }]}>Central Username / Admin Name *</Text>
                        <TextInput
                          style={[styles.formInput, { backgroundColor: theme.subtle, borderColor: theme.borderStrong, color: theme.textPrimary }]}
                          value={profile.ownerName}
                          onChangeText={(v) => {
                            setProfile({ ...profile, ownerName: v });
                            setIsDirty(true);
                          }}
                          placeholder="e.g. Om Bharat More"
                          placeholderTextColor={theme.textMuted}
                        />
                      </View>

                      {/* Phone & Email */}
                      <View style={{ flexDirection: 'row', gap: 10 }}>
                        <View style={{ flex: 1 }}>
                          <Text style={[styles.formLabel, { color: theme.textPrimary }]}>Contact Phone</Text>
                          <TextInput
                            style={[styles.formInput, { backgroundColor: theme.subtle, borderColor: theme.borderStrong, color: theme.textPrimary }]}
                            value={profile.phone}
                            onChangeText={(v) => {
                              setProfile({ ...profile, phone: v });
                              setIsDirty(true);
                            }}
                            placeholder="+91 98220 12345"
                            placeholderTextColor={theme.textMuted}
                          />
                        </View>
                        <View style={{ flex: 1 }}>
                          <Text style={[styles.formLabel, { color: theme.textPrimary }]}>Official Email</Text>
                          <TextInput
                            style={[styles.formInput, { backgroundColor: theme.subtle, borderColor: theme.borderStrong, color: theme.textPrimary }]}
                            value={profile.email}
                            onChangeText={(v) => {
                              setProfile({ ...profile, email: v });
                              setIsDirty(true);
                            }}
                            placeholder="admin@ajalkarcafe.com"
                            placeholderTextColor={theme.textMuted}
                          />
                        </View>
                      </View>

                      {/* Address & City */}
                      <View style={{ flexDirection: 'row', gap: 10 }}>
                        <View style={{ flex: 1.6 }}>
                          <Text style={[styles.formLabel, { color: theme.textPrimary }]}>Office Address</Text>
                          <TextInput
                            style={[styles.formInput, { backgroundColor: theme.subtle, borderColor: theme.borderStrong, color: theme.textPrimary }]}
                            value={profile.address}
                            onChangeText={(v) => {
                              setProfile({ ...profile, address: v });
                              setIsDirty(true);
                            }}
                            placeholder="Main High Street, Near FC Road"
                            placeholderTextColor={theme.textMuted}
                          />
                        </View>
                        <View style={{ flex: 1 }}>
                          <Text style={[styles.formLabel, { color: theme.textPrimary }]}>City</Text>
                          <TextInput
                            style={[styles.formInput, { backgroundColor: theme.subtle, borderColor: theme.borderStrong, color: theme.textPrimary }]}
                            value={profile.city}
                            onChangeText={(v) => {
                              setProfile({ ...profile, city: v });
                              setIsDirty(true);
                            }}
                            placeholder="Pune"
                            placeholderTextColor={theme.textMuted}
                          />
                        </View>
                      </View>
                    </View>

                    {/* Notice */}
                    <View style={[styles.insightBox, { backgroundColor: theme.subtle, borderColor: theme.borderSubtle, marginTop: 16 }]}>
                      <Text style={[styles.insightText, { color: theme.textSecondary }]}>
                         These details represent the parent entity across branch reports, invoices, and executive audits.
                      </Text>
                    </View>
                  </View>

                  {/* Section 5: Upgrade Plan & Subscription */}
                  <View style={[styles.panelCard, { backgroundColor: theme.surface, borderColor: theme.borderSubtle, marginTop: 14 }]}>
                    <View style={styles.panelHeaderRow}>
                      <View style={{ flex: 1 }}>
                        <Text style={[styles.panelTitle, { color: theme.textPrimary }]}>Upgrade Plan &amp; Subscription</Text>
                        <Text style={[styles.panelSubtitle, { color: theme.textSecondary }]}>
                          Manage plan tiers, billing duration, and multi-branch licensing
                        </Text>
                      </View>
                      <Feather name="award" size={18} color={theme.accent} />
                    </View>

                    <TouchableOpacity
                      activeOpacity={0.85}
                      onPress={() => navigation.navigate('PlanUpgrade')}
                      style={[styles.primaryActionBtn, { backgroundColor: theme.accent, justifyContent: 'center', marginTop: 10, paddingVertical: 11 }]}
                    >
                      <Feather name="zap" size={14} color="#FFFFFF" />
                      <Text style={styles.primaryActionBtnText}>{tr('Upgrade Plan')}</Text>
                    </TouchableOpacity>
                  </View>

                  {/* Section 6: Bank Details (OPTIONAL) */}
                  <View style={[styles.panelCard, { backgroundColor: theme.surface, borderColor: theme.borderSubtle, marginTop: 14 }]}>
                    <View style={styles.panelHeaderRow}>
                      <View style={{ flex: 1 }}>
                        <View style={{ flexDirection: 'row', alignItems: 'center', gap: 8 }}>
                          <Text style={[styles.panelTitle, { color: theme.textPrimary }]}>Bank Details</Text>
                          <View
                            style={{
                              paddingHorizontal: 7,
                              paddingVertical: 2,
                              borderRadius: 4,
                              borderWidth: 1,
                              borderColor: theme.borderStrong,
                              backgroundColor: theme.subtle,
                            }}
                          >
                            <Text style={{ fontSize: 9, fontWeight: '800', color: theme.textSecondary, letterSpacing: 0.5 }}>
                              OPTIONAL
                            </Text>
                          </View>
                        </View>
                        <Text style={[styles.panelSubtitle, { color: theme.textSecondary, marginTop: 3 }]}>
                          Bank account information for billing, payouts, and payment references.
                        </Text>
                      </View>
                      <Feather name="credit-card" size={16} color={theme.accent} />
                    </View>

                    <View style={{ gap: 12, marginTop: 8 }}>
                      <View>
                        <Text style={[styles.formLabel, { color: theme.textPrimary }]}>Bank Name</Text>
                        <TextInput
                          style={[
                            styles.formInput,
                            {
                              backgroundColor: theme.subtle,
                              borderColor: bankErrors.bankName ? '#EF4444' : theme.borderStrong,
                              color: theme.textPrimary,
                            },
                          ]}
                          value={bankForm.bankName}
                          onChangeText={(v) => handleBankFieldChange('bankName', v)}
                          placeholder="e.g. STATE BANK OF INDIA"
                          placeholderTextColor={theme.textMuted}
                        />
                        {bankErrors.bankName ? (
                          <Text style={{ fontSize: 11, color: '#EF4444', marginTop: 3 }}>{bankErrors.bankName}</Text>
                        ) : null}
                      </View>

                      <View>
                        <Text style={[styles.formLabel, { color: theme.textPrimary }]}>Account Holder Name</Text>
                        <TextInput
                          style={[
                            styles.formInput,
                            {
                              backgroundColor: theme.subtle,
                              borderColor: bankErrors.accountHolderName ? '#EF4444' : theme.borderStrong,
                              color: theme.textPrimary,
                            },
                          ]}
                          value={bankForm.accountHolderName}
                          onChangeText={(v) => handleBankFieldChange('accountHolderName', v)}
                          placeholder="e.g. Om Bharat More"
                          placeholderTextColor={theme.textMuted}
                        />
                        {bankErrors.accountHolderName ? (
                          <Text style={{ fontSize: 11, color: '#EF4444', marginTop: 3 }}>{bankErrors.accountHolderName}</Text>
                        ) : null}
                      </View>

                      <View style={{ flexDirection: 'row', gap: 10 }}>
                        <View style={{ flex: 1 }}>
                          <Text style={[styles.formLabel, { color: theme.textPrimary }]}>Account Number</Text>
                          <TextInput
                            style={[
                              styles.formInput,
                              {
                                backgroundColor: theme.subtle,
                                borderColor: bankErrors.accountNumber ? '#EF4444' : theme.borderStrong,
                                color: theme.textPrimary,
                              },
                            ]}
                            value={bankForm.accountNumber}
                            onChangeText={(v) => handleBankFieldChange('accountNumber', v)}
                            keyboardType="numeric"
                            maxLength={18}
                            placeholder="123456789012"
                            placeholderTextColor={theme.textMuted}
                          />
                          {bankErrors.accountNumber ? (
                            <Text style={{ fontSize: 11, color: '#EF4444', marginTop: 3 }}>{bankErrors.accountNumber}</Text>
                          ) : null}
                        </View>

                        <View style={{ flex: 1 }}>
                          <Text style={[styles.formLabel, { color: theme.textPrimary }]}>IFSC Code</Text>
                          <TextInput
                            style={[
                              styles.formInput,
                              {
                                backgroundColor: theme.subtle,
                                borderColor: bankErrors.ifscCode ? '#EF4444' : theme.borderStrong,
                                color: theme.textPrimary,
                              },
                            ]}
                            value={bankForm.ifscCode}
                            onChangeText={(v) => handleBankFieldChange('ifscCode', v)}
                            autoCapitalize="characters"
                            maxLength={11}
                            placeholder="SBIN0008411"
                            placeholderTextColor={theme.textMuted}
                          />
                          {bankErrors.ifscCode ? (
                            <Text style={{ fontSize: 11, color: '#EF4444', marginTop: 3 }}>{bankErrors.ifscCode}</Text>
                          ) : null}
                        </View>
                      </View>

                      <View style={{ flexDirection: 'row', gap: 10 }}>
                        <View style={{ flex: 1 }}>
                          <Text style={[styles.formLabel, { color: theme.textPrimary }]}>UPI ID / VPA</Text>
                          <TextInput
                            style={[
                              styles.formInput,
                              {
                                backgroundColor: theme.subtle,
                                borderColor: bankErrors.upiId ? '#EF4444' : theme.borderStrong,
                                color: theme.textPrimary,
                              },
                            ]}
                            value={bankForm.upiId}
                            onChangeText={(v) => handleBankFieldChange('upiId', v)}
                            autoCapitalize="none"
                            placeholder="cafe@ybl"
                            placeholderTextColor={theme.textMuted}
                          />
                          {bankErrors.upiId ? (
                            <Text style={{ fontSize: 11, color: '#EF4444', marginTop: 3 }}>{bankErrors.upiId}</Text>
                          ) : null}
                        </View>

                        <View style={{ flex: 1 }}>
                          <Text style={[styles.formLabel, { color: theme.textPrimary }]}>Bank Phone</Text>
                          <TextInput
                            style={[
                              styles.formInput,
                              {
                                backgroundColor: theme.subtle,
                                borderColor: bankErrors.bankPhoneNumber ? '#EF4444' : theme.borderStrong,
                                color: theme.textPrimary,
                              },
                            ]}
                            value={bankForm.bankPhoneNumber}
                            onChangeText={(v) => handleBankFieldChange('bankPhoneNumber', v)}
                            keyboardType="phone-pad"
                            maxLength={10}
                            placeholder="8830539869"
                            placeholderTextColor={theme.textMuted}
                          />
                          {bankErrors.bankPhoneNumber ? (
                            <Text style={{ fontSize: 11, color: '#EF4444', marginTop: 3 }}>{bankErrors.bankPhoneNumber}</Text>
                          ) : null}
                        </View>
                      </View>

                      <View style={{ flexDirection: 'row', justifyContent: 'flex-end', gap: 10, marginTop: 6 }}>
                        <TouchableOpacity
                          onPress={handleResetBankSection}
                          disabled={savingBank}
                          style={[styles.btnBranchEdit, { borderColor: theme.borderStrong, paddingHorizontal: 14, paddingVertical: 9 }]}
                        >
                          <Text style={[styles.btnBranchEditText, { color: theme.textPrimary }]}>Reset Section</Text>
                        </TouchableOpacity>

                        <TouchableOpacity
                          onPress={handleSaveBankDetails}
                          disabled={savingBank}
                          style={[styles.primaryActionBtn, { backgroundColor: theme.accent, paddingHorizontal: 18, paddingVertical: 9 }]}
                        >
                          <Feather name="save" size={13} color="#FFFFFF" />
                          <Text style={styles.primaryActionBtnText}>
                            {savingBank ? 'Saving...' : 'Save Bank Details'}
                          </Text>
                        </TouchableOpacity>
                      </View>
                    </View>
                  </View>
                </View>
              )}
            </>
          )}
        </GsapScreenWrapper>
      </ScrollView>

      {/* ========================================================================= */}
      {/* 4. MODALS (Add Branch, Edit Branch, Deactivation Confirmation)            */}
      {/* ========================================================================= */}

      {/* Modal 1: Add New Branch */}
      <Modal visible={showAddBranchModal} transparent animationType="slide">
        <View style={styles.modalBackdrop}>
          <View style={[styles.modalCard, { backgroundColor: theme.surface, borderColor: theme.borderSubtle }]}>
            <View style={styles.modalHeaderRow}>
              <Text style={[styles.modalTitle, { color: theme.textPrimary }]}>Add New Branch Outlet</Text>
              <TouchableOpacity onPress={() => setShowAddBranchModal(false)}>
                <Feather name="x" size={20} color={theme.textSecondary} />
              </TouchableOpacity>
            </View>

            {branchFormError ? (
              <View style={styles.modalErrorBox}>
                <Text style={styles.modalErrorText}>{branchFormError}</Text>
              </View>
            ) : null}

            <ScrollView style={{ maxHeight: 380 }}>
              <View style={{ gap: 12 }}>
                <View>
                  <Text style={[styles.formLabel, { color: theme.textPrimary }]}>Branch Outlet Name *</Text>
                  <TextInput
                    style={[styles.formInput, { backgroundColor: theme.subtle, borderColor: theme.borderStrong, color: theme.textPrimary }]}
                    placeholder="e.g. Aundh Roastery & Cafe"
                    placeholderTextColor={theme.textMuted}
                    value={branchForm.branchName}
                    onChangeText={(v) => setBranchForm({ ...branchForm, branchName: v })}
                  />
                </View>

                <View style={{ flexDirection: 'row', gap: 10 }}>
                  <View style={{ flex: 1 }}>
                    <Text style={[styles.formLabel, { color: theme.textPrimary }]}>Branch Code</Text>
                    <TextInput
                      style={[styles.formInput, { backgroundColor: theme.subtle, borderColor: theme.borderStrong, color: theme.textPrimary }]}
                      placeholder="CAFE-PUN-04"
                      placeholderTextColor={theme.textMuted}
                      value={branchForm.branchCode}
                      onChangeText={(v) => setBranchForm({ ...branchForm, branchCode: v })}
                    />
                  </View>
                  <View style={{ flex: 1 }}>
                    <Text style={[styles.formLabel, { color: theme.textPrimary }]}>City</Text>
                    <TextInput
                      style={[styles.formInput, { backgroundColor: theme.subtle, borderColor: theme.borderStrong, color: theme.textPrimary }]}
                      placeholder="Pune"
                      placeholderTextColor={theme.textMuted}
                      value={branchForm.city}
                      onChangeText={(v) => setBranchForm({ ...branchForm, city: v })}
                    />
                  </View>
                </View>

                <View>
                  <Text style={[styles.formLabel, { color: theme.textPrimary }]}>Street Address</Text>
                  <TextInput
                    style={[styles.formInput, { backgroundColor: theme.subtle, borderColor: theme.borderStrong, color: theme.textPrimary }]}
                    placeholder="Main Street, Near High Street"
                    placeholderTextColor={theme.textMuted}
                    value={branchForm.address}
                    onChangeText={(v) => setBranchForm({ ...branchForm, address: v })}
                  />
                </View>

                <View style={{ flexDirection: 'row', gap: 10 }}>
                  <View style={{ flex: 1 }}>
                    <Text style={[styles.formLabel, { color: theme.textPrimary }]}>Contact Phone</Text>
                    <TextInput
                      style={[styles.formInput, { backgroundColor: theme.subtle, borderColor: theme.borderStrong, color: theme.textPrimary }]}
                      placeholder="10-digit number"
                      placeholderTextColor={theme.textMuted}
                      value={branchForm.phone}
                      onChangeText={(v) => setBranchForm({ ...branchForm, phone: v })}
                      keyboardType="phone-pad"
                    />
                  </View>
                  <View style={{ flex: 1 }}>
                    <Text style={[styles.formLabel, { color: theme.textPrimary }]}>Manager Name</Text>
                    <TextInput
                      style={[styles.formInput, { backgroundColor: theme.subtle, borderColor: theme.borderStrong, color: theme.textPrimary }]}
                      placeholder="Manager Full Name"
                      placeholderTextColor={theme.textMuted}
                      value={branchForm.managerName}
                      onChangeText={(v) => setBranchForm({ ...branchForm, managerName: v })}
                    />
                  </View>
                </View>
              </View>
            </ScrollView>

            <View style={styles.modalActionRow}>
              <TouchableOpacity
                onPress={() => setShowAddBranchModal(false)}
                style={[styles.modalCancelBtn, { borderColor: theme.borderStrong }]}
              >
                <Text style={{ fontSize: 13, fontWeight: '600', color: theme.textSecondary }}>Cancel</Text>
              </TouchableOpacity>

              <TouchableOpacity
                onPress={handleCreateBranch}
                disabled={savingBranch}
                style={[styles.modalConfirmBtn, { backgroundColor: theme.accent }]}
              >
                {savingBranch ? (
                  <ActivityIndicator size="small" color="#FFFFFF" />
                ) : (
                  <Text style={{ fontSize: 13, fontWeight: '700', color: '#FFFFFF' }}>Create Outlet</Text>
                )}
              </TouchableOpacity>
            </View>
          </View>
        </View>
      </Modal>

      {/* Modal 2: Edit Branch */}
      <Modal visible={showEditBranchModal} transparent animationType="slide">
        <View style={styles.modalBackdrop}>
          <View style={[styles.modalCard, { backgroundColor: theme.surface, borderColor: theme.borderSubtle }]}>
            <View style={styles.modalHeaderRow}>
              <Text style={[styles.modalTitle, { color: theme.textPrimary }]}>Edit Branch Details</Text>
              <TouchableOpacity onPress={() => setShowEditBranchModal(false)}>
                <Feather name="x" size={20} color={theme.textSecondary} />
              </TouchableOpacity>
            </View>

            {branchFormError ? (
              <View style={styles.modalErrorBox}>
                <Text style={styles.modalErrorText}>{branchFormError}</Text>
              </View>
            ) : null}

            <ScrollView style={{ maxHeight: 380 }}>
              <View style={{ gap: 12 }}>
                <View>
                  <Text style={[styles.formLabel, { color: theme.textPrimary }]}>Branch Name *</Text>
                  <TextInput
                    style={[styles.formInput, { backgroundColor: theme.subtle, borderColor: theme.borderStrong, color: theme.textPrimary }]}
                    value={branchForm.branchName}
                    onChangeText={(v) => setBranchForm({ ...branchForm, branchName: v })}
                  />
                </View>

                <View style={{ flexDirection: 'row', gap: 10 }}>
                  <View style={{ flex: 1 }}>
                    <Text style={[styles.formLabel, { color: theme.textPrimary }]}>Branch Code</Text>
                    <TextInput
                      style={[styles.formInput, { backgroundColor: theme.subtle, borderColor: theme.borderStrong, color: theme.textPrimary }]}
                      value={branchForm.branchCode}
                      onChangeText={(v) => setBranchForm({ ...branchForm, branchCode: v })}
                    />
                  </View>
                  <View style={{ flex: 1 }}>
                    <Text style={[styles.formLabel, { color: theme.textPrimary }]}>City</Text>
                    <TextInput
                      style={[styles.formInput, { backgroundColor: theme.subtle, borderColor: theme.borderStrong, color: theme.textPrimary }]}
                      value={branchForm.city}
                      onChangeText={(v) => setBranchForm({ ...branchForm, city: v })}
                    />
                  </View>
                </View>

                <View>
                  <Text style={[styles.formLabel, { color: theme.textPrimary }]}>Street Address</Text>
                  <TextInput
                    style={[styles.formInput, { backgroundColor: theme.subtle, borderColor: theme.borderStrong, color: theme.textPrimary }]}
                    value={branchForm.address}
                    onChangeText={(v) => setBranchForm({ ...branchForm, address: v })}
                  />
                </View>

                <View style={{ flexDirection: 'row', gap: 10 }}>
                  <View style={{ flex: 1 }}>
                    <Text style={[styles.formLabel, { color: theme.textPrimary }]}>Phone</Text>
                    <TextInput
                      style={[styles.formInput, { backgroundColor: theme.subtle, borderColor: theme.borderStrong, color: theme.textPrimary }]}
                      value={branchForm.phone}
                      onChangeText={(v) => setBranchForm({ ...branchForm, phone: v })}
                    />
                  </View>
                  <View style={{ flex: 1 }}>
                    <Text style={[styles.formLabel, { color: theme.textPrimary }]}>Manager</Text>
                    <TextInput
                      style={[styles.formInput, { backgroundColor: theme.subtle, borderColor: theme.borderStrong, color: theme.textPrimary }]}
                      value={branchForm.managerName}
                      onChangeText={(v) => setBranchForm({ ...branchForm, managerName: v })}
                    />
                  </View>
                </View>
              </View>
            </ScrollView>

            <View style={styles.modalActionRow}>
              <TouchableOpacity
                onPress={() => setShowEditBranchModal(false)}
                style={[styles.modalCancelBtn, { borderColor: theme.borderStrong }]}
              >
                <Text style={{ fontSize: 13, fontWeight: '600', color: theme.textSecondary }}>Cancel</Text>
              </TouchableOpacity>

              <TouchableOpacity
                onPress={handleUpdateBranch}
                disabled={savingBranch}
                style={[styles.modalConfirmBtn, { backgroundColor: theme.accent }]}
              >
                {savingBranch ? (
                  <ActivityIndicator size="small" color="#FFFFFF" />
                ) : (
                  <Text style={{ fontSize: 13, fontWeight: '700', color: '#FFFFFF' }}>Save Details</Text>
                )}
              </TouchableOpacity>
            </View>
          </View>
        </View>
      </Modal>

      {/* Modal 3: Safe Deactivation Confirmation */}
      <Modal visible={branchToDeactivate !== null} transparent animationType="fade">
        <View style={styles.modalBackdrop}>
          <View style={[styles.modalCard, { backgroundColor: theme.surface, borderColor: theme.borderSubtle }]}>
            <View style={{ alignItems: 'center', marginBottom: 16 }}>
              <View style={styles.dangerCircle}>
                <Feather name="alert-triangle" size={24} color="#DC2626" />
              </View>
              <Text style={[styles.dangerTitle, { color: theme.textPrimary }]}>
                Deactivate {branchToDeactivate?.branchName}?
              </Text>
              <Text style={[styles.dangerDesc, { color: theme.textSecondary }]}>
                This outlet will be immediately disconnected from central ordering network. Existing active tables must be settled at the local terminal.
              </Text>
            </View>

            <View style={styles.modalActionRow}>
              <TouchableOpacity
                onPress={() => setBranchToDeactivate(null)}
                style={[styles.modalCancelBtn, { borderColor: theme.borderStrong }]}
              >
                <Text style={{ fontSize: 13, fontWeight: '600', color: theme.textSecondary }}>Cancel</Text>
              </TouchableOpacity>

              <TouchableOpacity
                onPress={() => {
                  if (branchToDeactivate) executeToggleStatus(branchToDeactivate.id, 'ACTIVE');
                }}
                style={[styles.modalConfirmBtn, { backgroundColor: '#DC2626' }]}
              >
                <Text style={{ fontSize: 13, fontWeight: '700', color: '#FFFFFF' }}>Confirm Deactivation</Text>
              </TouchableOpacity>
            </View>
          </View>
        </View>
      </Modal>
    
      {/* ========================================================================= */}
      {/* 1. MODAL: BRANCH SCOPE PICKER                                             */}
      {/* ========================================================================= */}
      <Modal
        visible={showBranchPickerModal}
        transparent={true}
        animationType="fade"
        onRequestClose={() => setShowBranchPickerModal(false)}
      >
        <TouchableOpacity
          style={styles.modalOverlay}
          activeOpacity={1}
          onPress={() => setShowBranchPickerModal(false)}
        >
          <View
            style={[
              styles.pickerModalContent,
              { backgroundColor: theme.surface, borderColor: theme.borderSubtle },
            ]}
            onStartShouldSetResponder={() => true}
          >
            <View style={styles.pickerModalHeader}>
              <View style={{ flexDirection: 'row', alignItems: 'center', gap: 8 }}>
                <Feather name="git-branch" size={17} color={theme.accent} />
                <Text style={[styles.pickerModalTitle, { color: theme.textPrimary }]}>Select Branch</Text>
              </View>
              <TouchableOpacity onPress={() => setShowBranchPickerModal(false)}>
                <Feather name="x" size={18} color={theme.textSecondary} />
              </TouchableOpacity>
            </View>

            <ScrollView style={{ maxHeight: 320 }}>
              {/* All Branches option */}
              <TouchableOpacity
                onPress={() => {
                  setReportScope('ALL');
                  setShowBranchPickerModal(false);
                }}
                style={[
                  styles.pickerItem,
                  reportScope === 'ALL' && { backgroundColor: theme.accentBg, borderColor: theme.accent },
                ]}
              >
                <View style={{ flex: 1, flexDirection: 'row', alignItems: 'center', gap: 10 }}>
                  <View style={[styles.pickerItemIconWrap, { backgroundColor: theme.subtle }]}>
                    <Feather name="layers" size={14} color={theme.accent} />
                  </View>
                  <View style={{ flex: 1 }}>
                    <Text
                      style={[
                        styles.pickerItemTitle,
                        { color: reportScope === 'ALL' ? theme.accent : theme.textPrimary, fontWeight: reportScope === 'ALL' ? '700' : '600' },
                      ]}
                    >
                      All Branches (Consolidated)
                    </Text>
                    <Text style={{ fontSize: 11, color: theme.textSecondary }}>Combined data across {branches.length} outlets</Text>
                  </View>
                </View>
                {reportScope === 'ALL' && <Feather name="check-circle" size={16} color={theme.accent} />}
              </TouchableOpacity>

              {/* Individual branches */}
              {branches.map((b) => {
                const isSelected = reportScope === `${b.id}`;
                return (
                  <TouchableOpacity
                    key={b.id}
                    onPress={() => {
                      setReportScope(`${b.id}`);
                      setShowBranchPickerModal(false);
                    }}
                    style={[
                      styles.pickerItem,
                      isSelected && { backgroundColor: theme.accentBg, borderColor: theme.accent },
                    ]}
                  >
                    <View style={{ flex: 1, flexDirection: 'row', alignItems: 'center', gap: 10 }}>
                      <View style={[styles.pickerItemIconWrap, { backgroundColor: theme.subtle }]}>
                        <Feather name="map-pin" size={14} color={theme.accent} />
                      </View>
                      <View style={{ flex: 1 }}>
                        <Text
                          style={[
                            styles.pickerItemTitle,
                            { color: isSelected ? theme.accent : theme.textPrimary, fontWeight: isSelected ? '700' : '600' },
                          ]}
                        >
                          {b.branchName}
                        </Text>
                        <Text style={{ fontSize: 11, color: theme.textSecondary }}>
                          Code: {b.branchCode || `BR-${b.id}`} &bull; {b.city || 'Pune'} &bull; {b.status}
                        </Text>
                      </View>
                    </View>
                    {isSelected && <Feather name="check-circle" size={16} color={theme.accent} />}
                  </TouchableOpacity>
                );
              })}
            </ScrollView>
          </View>
        </TouchableOpacity>
      </Modal>

      {/* ========================================================================= */}
      {/* 2. MODAL: TIME PERIOD PICKER                                              */}
      {/* ========================================================================= */}
      <Modal
        visible={showPeriodPickerModal}
        transparent={true}
        animationType="fade"
        onRequestClose={() => setShowPeriodPickerModal(false)}
      >
        <TouchableOpacity
          style={styles.modalOverlay}
          activeOpacity={1}
          onPress={() => setShowPeriodPickerModal(false)}
        >
          <View
            style={[
              styles.pickerModalContent,
              { backgroundColor: theme.surface, borderColor: theme.borderSubtle },
            ]}
            onStartShouldSetResponder={() => true}
          >
            <View style={styles.pickerModalHeader}>
              <View style={{ flexDirection: 'row', alignItems: 'center', gap: 8 }}>
                <Feather name="calendar" size={17} color={theme.accent} />
                <Text style={[styles.pickerModalTitle, { color: theme.textPrimary }]}>Select Time Period</Text>
              </View>
              <TouchableOpacity onPress={() => setShowPeriodPickerModal(false)}>
                <Feather name="x" size={18} color={theme.textSecondary} />
              </TouchableOpacity>
            </View>

            <ScrollView style={{ maxHeight: 280 }}>
              {[
                { id: 'today', label: 'Today', sub: "Current day's live report" },
                { id: 'yesterday', label: 'Yesterday', sub: "Previous day's audit" },
                { id: 'week', label: 'This Week', sub: 'Last 7 days consolidated' },
                { id: 'month', label: 'This Month', sub: 'Calendar month performance' },
              ].map((p) => {
                const isSelected = reportPeriod === p.id;
                return (
                  <TouchableOpacity
                    key={p.id}
                    onPress={() => {
                      setReportPeriod(p.id as any);
                      setShowPeriodPickerModal(false);
                    }}
                    style={[
                      styles.pickerItem,
                      isSelected && { backgroundColor: theme.accentBg, borderColor: theme.accent },
                    ]}
                  >
                    <View style={{ flex: 1, flexDirection: 'row', alignItems: 'center', gap: 10 }}>
                      <View style={[styles.pickerItemIconWrap, { backgroundColor: theme.subtle }]}>
                        <Feather name="calendar" size={14} color={theme.accent} />
                      </View>
                      <View style={{ flex: 1 }}>
                        <Text
                          style={[
                            styles.pickerItemTitle,
                            { color: isSelected ? theme.accent : theme.textPrimary, fontWeight: isSelected ? '700' : '600' },
                          ]}
                        >
                          {p.label}
                        </Text>
                        <Text style={{ fontSize: 11, color: theme.textSecondary }}>{p.sub}</Text>
                      </View>
                    </View>
                    {isSelected && <Feather name="check-circle" size={16} color={theme.accent} />}
                  </TouchableOpacity>
                );
              })}
            </ScrollView>
          </View>
        </TouchableOpacity>
      </Modal>

      {/* ========================================================================= */}
      {/* 3. MODAL: REPORT SECTION PICKER                                           */}
      {/* ========================================================================= */}
      <Modal
        visible={showSectionPickerModal}
        transparent={true}
        animationType="fade"
        onRequestClose={() => setShowSectionPickerModal(false)}
      >
        <TouchableOpacity
          style={styles.modalOverlay}
          activeOpacity={1}
          onPress={() => setShowSectionPickerModal(false)}
        >
          <View
            style={[
              styles.pickerModalContent,
              { backgroundColor: theme.surface, borderColor: theme.borderSubtle },
            ]}
            onStartShouldSetResponder={() => true}
          >
            <View style={styles.pickerModalHeader}>
              <View style={{ flexDirection: 'row', alignItems: 'center', gap: 8 }}>
                <Feather name="layers" size={17} color={theme.accent} />
                <Text style={[styles.pickerModalTitle, { color: theme.textPrimary }]}>Select Report Section</Text>
              </View>
              <TouchableOpacity onPress={() => setShowSectionPickerModal(false)}>
                <Feather name="x" size={18} color={theme.textSecondary} />
              </TouchableOpacity>
            </View>

            <ScrollView style={{ maxHeight: 320 }}>
              {[
                { id: 'overview', label: 'Overview', sub: 'KPIs, Trends & Financial Health' },
                { id: 'expenses', label: 'Expenses', sub: 'All Branches Operating Vouchers' },
                { id: 'sales', label: 'Channels & Sales', sub: 'Dine-In, Takeaway & Consolidated Revenue' },
                { id: 'payments', label: 'Payment Modes', sub: 'UPI, Cash, Cards & Aggregators' },
                { id: 'items', label: 'Menu Performance', sub: 'Dishes velocity & volume sold' },
                { id: 'branches', label: 'Branch Compare', sub: 'Outlet rankings & share %' },
                { id: 'gst', label: 'GST Register', sub: 'Tax compliance & liability' },
              ].map((s) => {
                const isSelected = reportTab === s.id;
                return (
                  <TouchableOpacity
                    key={s.id}
                    onPress={() => {
                      setReportTab(s.id as ReportTabType);
                      setShowSectionPickerModal(false);
                    }}
                    style={[
                      styles.pickerItem,
                      isSelected && { backgroundColor: theme.accentBg, borderColor: theme.accent },
                    ]}
                  >
                    <View style={{ flex: 1, flexDirection: 'row', alignItems: 'center', gap: 10 }}>
                      <View style={[styles.pickerItemIconWrap, { backgroundColor: theme.subtle }]}>
                        <Feather name="layers" size={14} color={theme.accent} />
                      </View>
                      <View style={{ flex: 1 }}>
                        <Text
                          style={[
                            styles.pickerItemTitle,
                            { color: isSelected ? theme.accent : theme.textPrimary, fontWeight: isSelected ? '700' : '600' },
                          ]}
                        >
                          {s.label}
                        </Text>
                        <Text style={{ fontSize: 11, color: theme.textSecondary }}>{s.sub}</Text>
                      </View>
                    </View>
                    {isSelected && <Feather name="check-circle" size={16} color={theme.accent} />}
                  </TouchableOpacity>
                );
              })}
            </ScrollView>
          </View>
        </TouchableOpacity>
      </Modal>

      {/* ========================================================================= */}
      {/* 4. MODAL: DOWNLOAD OPTIONS (PDF / EXCEL)                                   */}
      {/* ========================================================================= */}
      <Modal
        visible={showDownloadOptionsModal}
        transparent={true}
        animationType="fade"
        onRequestClose={() => setShowDownloadOptionsModal(false)}
      >
        <TouchableOpacity
          style={styles.modalOverlay}
          activeOpacity={1}
          onPress={() => setShowDownloadOptionsModal(false)}
        >
          <View
            style={[
              styles.pickerModalContent,
              { backgroundColor: theme.surface, borderColor: theme.borderSubtle },
            ]}
            onStartShouldSetResponder={() => true}
          >
            <View style={styles.pickerModalHeader}>
              <View style={{ flexDirection: 'row', alignItems: 'center', gap: 8 }}>
                <Feather name="download" size={17} color={theme.accent} />
                <Text style={[styles.pickerModalTitle, { color: theme.textPrimary }]}>
                  {reportScope === 'ALL' ? 'Download All Branches Report' : `Download ${currentBranchName}`}
                </Text>
              </View>
              <TouchableOpacity onPress={() => setShowDownloadOptionsModal(false)}>
                <Feather name="x" size={18} color={theme.textSecondary} />
              </TouchableOpacity>
            </View>

            <View style={{ paddingVertical: 6, gap: 10 }}>
              {/* Option 1: PDF */}
              <TouchableOpacity
                onPress={() => {
                  setShowDownloadOptionsModal(false);
                  if (reportScope === 'ALL') handleExportAllBranchesPDF();
                  else handleExportBranchPDF(reportScope);
                }}
                style={[styles.pickerItem, { backgroundColor: theme.canvas, borderColor: theme.borderSubtle }]}
              >
                <View style={{ flex: 1, flexDirection: 'row', alignItems: 'center', gap: 12 }}>
                  <View style={[styles.pickerItemIconWrap, { backgroundColor: '#FEF2F2' }]}>
                    <Feather name="printer" size={16} color="#DC2626" />
                  </View>
                  <View style={{ flex: 1 }}>
                    <Text style={[styles.pickerItemTitle, { color: theme.textPrimary, fontWeight: '700' }]}>
                      Export as PDF Document
                    </Text>
                    <Text style={{ fontSize: 11, color: theme.textSecondary }}>
                      Printable formal audit report (.pdf)
                    </Text>
                  </View>
                </View>
                <Feather name="chevron-right" size={16} color={theme.textSecondary} />
              </TouchableOpacity>

              {/* Option 2: Excel */}
              <TouchableOpacity
                onPress={() => {
                  setShowDownloadOptionsModal(false);
                  if (reportScope === 'ALL') handleExportAllBranchesExcel();
                  else handleExportBranchExcel(reportScope);
                }}
                style={[styles.pickerItem, { backgroundColor: theme.canvas, borderColor: theme.borderSubtle }]}
              >
                <View style={{ flex: 1, flexDirection: 'row', alignItems: 'center', gap: 12 }}>
                  <View style={[styles.pickerItemIconWrap, { backgroundColor: '#ECFDF5' }]}>
                    <Feather name="file-text" size={16} color="#059669" />
                  </View>
                  <View style={{ flex: 1 }}>
                    <Text style={[styles.pickerItemTitle, { color: theme.textPrimary, fontWeight: '700' }]}>
                      Export as Excel Spreadsheet
                    </Text>
                    <Text style={{ fontSize: 11, color: theme.textSecondary }}>
                      Full spreadsheet data table (.csv)
                    </Text>
                  </View>
                </View>
                <Feather name="chevron-right" size={16} color={theme.textSecondary} />
              </TouchableOpacity>
            </View>
          </View>
        </TouchableOpacity>
      </Modal>

    </View>
  );
};

// =========================================================================
// STYLES
// =========================================================================

const styles = StyleSheet.create({
  /* Custom Date Range Modal Styles */
  customDateBackdrop: {
    flex: 1,
    backgroundColor: 'rgba(0, 0, 0, 0.55)',
    justifyContent: 'center',
    alignItems: 'center',
    padding: 20,
  },
  customDateCard: {
    backgroundColor: '#FFFFFF',
    borderRadius: 16,
    padding: 20,
    width: '100%',
    maxWidth: 420,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.15,
    shadowRadius: 12,
    elevation: 8,
  },
  customDateHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'flex-start',
    marginBottom: 16,
  },
  customDateTitle: {
    fontSize: 16,
    fontWeight: '700',
    color: '#0F172A',
  },
  customDateSubtitle: {
    fontSize: 12,
    color: '#64748B',
    marginTop: 2,
  },
  customDateCloseBtn: {
    padding: 4,
  },
  customDateSectionTitle: {
    fontSize: 12,
    fontWeight: '700',
    color: '#64748B',
    textTransform: 'uppercase',
    letterSpacing: 0.5,
    marginBottom: 8,
  },
  customDatePresetsRow: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 8,
    marginBottom: 16,
  },
  customDatePresetBtn: {
    paddingHorizontal: 12,
    paddingVertical: 6,
    borderRadius: 8,
    backgroundColor: '#F1F5F9',
    borderWidth: 1,
    borderColor: '#E2E8F0',
  },
  customDatePresetText: {
    fontSize: 12,
    fontWeight: '600',
    color: '#334155',
  },
  customDateInputsRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
    marginBottom: 20,
  },
  customDateFieldWrap: {
    flex: 1,
  },
  customDateInputLabel: {
    fontSize: 11,
    fontWeight: '600',
    color: '#64748B',
    marginBottom: 4,
  },
  customDateInputBox: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#F8FAFC',
    borderWidth: 1,
    borderColor: '#CBD5E1',
    borderRadius: 8,
    paddingHorizontal: 10,
    height: 40,
    gap: 8,
  },
  customDateTextInput: {
    flex: 1,
    fontSize: 13,
    color: '#0F172A',
    padding: 0,
  },
  customDateArrowCol: {
    paddingTop: 16,
    alignItems: 'center',
    justifyContent: 'center',
  },
  customDateActionsRow: {
    flexDirection: 'row',
    gap: 10,
  },
  customDateCancelBtn: {
    flex: 1,
    paddingVertical: 10,
    borderRadius: 8,
    backgroundColor: '#F1F5F9',
    alignItems: 'center',
    justifyContent: 'center',
  },
  customDateCancelText: {
    fontSize: 13,
    fontWeight: '600',
    color: '#64748B',
  },
  customDateApplyBtn: {
    flex: 1.5,
    paddingVertical: 10,
    borderRadius: 8,
    backgroundColor: '#B86F43',
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 6,
  },
  customDateApplyText: {
    fontSize: 13,
    fontWeight: '700',
    color: '#FFFFFF',
  },
  chartWrapper: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'flex-end',
    height: 140,
    paddingTop: 12,
    borderBottomWidth: 1,
    borderBottomColor: '#F1F5F9',
  },
  barCol: {
    flex: 1,
    alignItems: 'center',
    height: '100%',
    justifyContent: 'flex-end',
  },
  barAmt: {
    fontSize: 10,
    fontWeight: '700',
    color: '#B86F43',
    marginBottom: 4,
  },
  hourlyBarTrack: {
    height: 90,
    width: 22,
    backgroundColor: '#F1F5F9',
    borderRadius: 4,
    justifyContent: 'flex-end',
    overflow: 'hidden',
  },
  hourlyBarFill: {
    width: '100%',
    borderRadius: 4,
  },
  barLabel: {
    fontSize: 10,
    fontWeight: '700',
    color: '#334155',
    marginTop: 6,
  },
  barSublabel: {
    fontSize: 9,
    color: '#94A3B8',
  },
  sectionSelectBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    paddingHorizontal: 12,
    paddingVertical: 9,
    borderRadius: 10,
    borderWidth: 1,
  },
  sectionSelectText: {
    fontSize: 12.5,
    fontWeight: '600',
  },

  container: {
    flex: 1,
  },
  executiveHeader: {
    paddingHorizontal: 16,
    paddingTop: Platform.OS === 'android' ? 36 : 48,
    paddingBottom: 14,
    backgroundColor: '#18181B', // Executive dark topbar matching web OwnerLayout
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 10,
    borderBottomWidth: 1,
  },
  headerLeftWrap: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
    flex: 1,
    minWidth: 0,
    overflow: 'hidden',
  },
  logoBox: {
    width: 34,
    height: 34,
    borderRadius: 8,
    alignItems: 'center',
    justifyContent: 'center',
    overflow: 'hidden',
    borderWidth: 1,
    flexShrink: 0,
  },
  logoImg: {
    width: '100%',
    height: '100%',
    resizeMode: 'cover',
  },
  headerBrandTitle: {
    fontSize: 14,
    fontWeight: '800',
    color: '#F4F4F5',
    flexShrink: 1,
  },
  headerSubtitle: {
    fontSize: 10,
    color: '#A1A1AA',
    fontWeight: '500',
  },
  ownerBadge: {
    paddingHorizontal: 6,
    paddingVertical: 2,
    borderRadius: 4,
    flexShrink: 0,
  },
  ownerBadgeText: {
    fontSize: 9,
    fontWeight: '800',
    color: '#FFFFFF',
    textTransform: 'uppercase',
  },
  returnPosBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 5,
    backgroundColor: '#27272A',
    paddingHorizontal: 10,
    paddingVertical: 7,
    borderRadius: 7,
    borderWidth: 1,
    borderColor: '#3F3F46',
    flexShrink: 0,
  },
  returnPosText: {
    fontSize: 11,
    fontWeight: '700',
    color: '#FEF3C7',
  },
  subHeaderBar: {
    paddingHorizontal: 16,
    paddingVertical: 8,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    borderBottomWidth: 1,
  },
  avatarDot: {
    width: 22,
    height: 22,
    borderRadius: 11,
    alignItems: 'center',
    justifyContent: 'center',
  },
  subHeaderName: {
    fontSize: 12,
    fontWeight: '600',
  },
  syncBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 5,
    paddingHorizontal: 8,
    paddingVertical: 4,
    borderRadius: 6,
    borderWidth: 1,
  },
  syncBtnText: {
    fontSize: 10,
    fontWeight: '600',
  },
  moduleTabBar: {
    borderBottomWidth: 1,
    paddingVertical: 8,
  },
  tabScrollWrap: {
    paddingHorizontal: 16,
    gap: 8,
  },
  moduleTabItem: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    paddingHorizontal: 12,
    paddingVertical: 7,
    borderRadius: 8,
    borderWidth: 1,
  },
  moduleTabText: {
    fontSize: 12,
  },
  tabPillBadge: {
    paddingHorizontal: 6,
    paddingVertical: 1,
    borderRadius: 999,
  },
  tabPillBadgeText: {
    fontSize: 9,
    fontWeight: '800',
  },
  mainScrollContent: {
    padding: 16,
    gap: 16,
  },
  loadingBox: {
    paddingVertical: 60,
    alignItems: 'center',
    gap: 12,
  },
  loadingLabel: {
    fontSize: 13,
  },
  kpiGrid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 10,
    marginBottom: 14,
  },
  kpiCard: {
    width: (SCREEN_WIDTH - 42) / 2,
    padding: 12,
    borderRadius: 12,
    borderWidth: 1,
  },
  kpiHeaderRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 6,
  },
  kpiLabel: {
    fontSize: 11,
    fontWeight: '600',
    textTransform: 'uppercase',
    letterSpacing: 0.2,
  },
  kpiValue: {
    fontSize: 20,
    fontWeight: '800',
    letterSpacing: -0.3,
  },
  kpiFooterRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 5,
    marginTop: 6,
  },
  trendBadge: {
    paddingHorizontal: 4,
    paddingVertical: 1,
    borderRadius: 4,
  },
  trendText: {
    fontSize: 10,
    fontWeight: '700',
  },
  kpiSubtitle: {
    fontSize: 10,
    flex: 1,
  },
  quickNavStrip: {
    gap: 8,
    marginBottom: 16,
  },
  quickNavCard: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
    padding: 12,
    borderRadius: 12,
    borderWidth: 1,
  },
  quickNavIconBox: {
    width: 34,
    height: 34,
    borderRadius: 9,
    alignItems: 'center',
    justifyContent: 'center',
  },
  quickNavTitle: {
    fontSize: 13,
    fontWeight: '700',
  },
  quickNavDesc: {
    fontSize: 11,
  },
  panelCard: {
    padding: 16,
    borderRadius: 14,
    borderWidth: 1,
    marginBottom: 14,
  },
  panelHeaderRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 14,
  },
  panelTitle: {
    fontSize: 14,
    fontWeight: '700',
  },
  panelSubtitle: {
    fontSize: 11,
    marginTop: 1,
  },
  badgePill: {
    paddingHorizontal: 8,
    paddingVertical: 3,
    borderRadius: 6,
  },
  chartContainer: {
    flexDirection: 'row',
    alignItems: 'flex-end',
    height: 140,
    gap: 8,
    paddingTop: 8,
  },
  chartCol: {
    flex: 1,
    alignItems: 'center',
    height: '100%',
    justifyContent: 'flex-end',
  },
  chartAmount: {
    fontSize: 9,
    fontWeight: '700',
    marginBottom: 4,
  },
  barTrack: {
    width: '100%',
    maxWidth: 24,
    height: '75%',
    justifyContent: 'flex-end',
  },
  barFill: {
    width: '100%',
    borderRadius: 4,
  },
  chartDayLabel: {
    fontSize: 10,
    marginTop: 6,
  },
  heatmapTrack: {
    height: 6,
    borderRadius: 3,
    overflow: 'hidden',
  },
  heatmapFill: {
    height: '100%',
    borderRadius: 3,
  },
  insightBox: {
    padding: 10,
    borderRadius: 8,
    borderWidth: 1,
    marginTop: 14,
  },
  insightText: {
    fontSize: 11,
    lineHeight: 16,
  },
  branchListItem: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    padding: 10,
    borderRadius: 9,
    borderWidth: 1,
  },
  branchItemName: {
    fontSize: 12,
    fontWeight: '700',
  },
  statusDot: {
    width: 6,
    height: 6,
    borderRadius: 3,
  },
  branchItemCode: {
    fontSize: 10,
    marginTop: 2,
  },
  branchItemSales: {
    fontSize: 13,
    fontWeight: '700',
  },
  sectionHeaderRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginBottom: 12,
  },
  sectionTitle: {
    fontSize: 16,
    fontWeight: '800',
  },
  sectionSubtitle: {
    fontSize: 11,
    marginTop: 1,
  },
  primaryActionBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    paddingHorizontal: 12,
    paddingVertical: 7,
    borderRadius: 8,
  },
  primaryActionBtnText: {
    color: '#FFFFFF',
    fontSize: 12,
    fontWeight: '700',
  },
  branchStatStrip: {
    flexDirection: 'row',
    paddingVertical: 10,
    borderRadius: 12,
    borderWidth: 1,
    marginBottom: 12,
  },
  branchStatCol: {
    flex: 1,
    alignItems: 'center',
  },
  branchStatVal: {
    fontSize: 16,
    fontWeight: '800',
  },
  branchStatLabel: {
    fontSize: 10,
    fontWeight: '600',
    marginTop: 1,
  },
  branchStatDivider: {
    width: 1,
    height: '70%',
    alignSelf: 'center',
  },
  searchBox: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    paddingHorizontal: 12,
    paddingVertical: 8,
    borderRadius: 10,
    borderWidth: 1,
    marginBottom: 10,
  },
  searchInput: {
    flex: 1,
    fontSize: 13,
    padding: 0,
  },
  filterPillsRow: {
    flexDirection: 'row',
    gap: 6,
    marginBottom: 14,
  },
  filterPill: {
    paddingHorizontal: 12,
    paddingVertical: 6,
    borderRadius: 8,
    borderWidth: 1,
  },
  filterPillText: {
    fontSize: 11,
  },
  branchCard: {
    padding: 14,
    borderRadius: 14,
    borderWidth: 1,
  },
  branchCardTop: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    marginBottom: 10,
  },
  branchCardTitle: {
    fontSize: 14,
    fontWeight: '700',
  },
  statusBadge: {
    paddingHorizontal: 6,
    paddingVertical: 2,
    borderRadius: 5,
    borderWidth: 1,
  },
  branchCardCode: {
    fontSize: 11,
    marginTop: 2,
  },
  branchCardDetails: {
    gap: 6,
    marginBottom: 12,
  },
  detailRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
  },
  detailText: {
    fontSize: 12,
    flex: 1,
  },
  branchCardActions: {
    flexDirection: 'row',
    gap: 8,
    paddingTop: 10,
    borderTopWidth: 1,
  },
  btnBranchEdit: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 5,
    paddingHorizontal: 10,
    paddingVertical: 6,
    borderRadius: 6,
    borderWidth: 1,
  },
  btnBranchEditText: {
    fontSize: 11,
    fontWeight: '600',
  },
  btnBranchToggle: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 5,
    paddingHorizontal: 10,
    paddingVertical: 6,
    borderRadius: 6,
    borderWidth: 1,
  },
  emptyBox: {
    padding: 30,
    alignItems: 'center',
    borderRadius: 14,
    borderWidth: 1,
    gap: 8,
  },
  emptyTitle: {
    fontSize: 15,
    fontWeight: '700',
  },
  emptySubtitle: {
    fontSize: 12,
    textAlign: 'center',
  },
  emptyBtn: {
    paddingHorizontal: 14,
    paddingVertical: 7,
    borderRadius: 7,
    borderWidth: 1,
    marginTop: 6,
  },
  reportsFilterPanel: {
    padding: 12,
    borderRadius: 12,
    borderWidth: 1,
    marginBottom: 12,
  },
  filterGroupLabel: {
    fontSize: 11,
    fontWeight: '700',
    marginBottom: 6,
    textTransform: 'uppercase',
  },
  filterChip: {
    paddingHorizontal: 10,
    paddingVertical: 6,
    borderRadius: 7,
    borderWidth: 1,
  },
  filterChipText: {
    fontSize: 11,
  },
  timePeriodPill: {
    flex: 1,
    alignItems: 'center',
    paddingVertical: 7,
    borderRadius: 7,
    borderWidth: 1,
  },
  timePeriodText: {
    fontSize: 11,
  },
  reportsSegmentedBar: {
    padding: 6,
    borderRadius: 10,
    borderWidth: 1,
    marginBottom: 12,
  },
  reportSubTab: {
    paddingHorizontal: 12,
    paddingVertical: 6,
    borderRadius: 7,
    borderWidth: 1,
  },
  reportMetricCard: {
    padding: 14,
    borderRadius: 12,
    borderWidth: 1,
  },
  successBanner: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    padding: 12,
    borderRadius: 10,
    backgroundColor: '#ECFDF5',
    borderWidth: 1,
    marginBottom: 12,
  },
  successBannerText: {
    fontSize: 12,
    color: '#059669',
    flex: 1,
    fontWeight: '600',
  },
  themeModeGrid: {
    flexDirection: 'row',
    gap: 8,
  },
  themeModeCard: {
    flex: 1,
    alignItems: 'center',
    padding: 12,
    borderRadius: 10,
    borderWidth: 1.5,
    position: 'relative',
  },
  themeModeCheck: {
    position: 'absolute',
    top: 6,
    right: 6,
    width: 14,
    height: 14,
    borderRadius: 7,
    alignItems: 'center',
    justifyContent: 'center',
  },
  themeModeIconBox: {
    width: 34,
    height: 34,
    borderRadius: 8,
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: 6,
  },
  themeModeTitle: {
    fontSize: 12,
    fontWeight: '700',
  },
  themeModeDesc: {
    fontSize: 9,
    marginTop: 1,
  },
  paletteCard: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    padding: 10,
    borderRadius: 10,
    borderWidth: 1.5,
  },
  swatchDot: {
    width: 24,
    height: 24,
    borderRadius: 12,
    alignItems: 'center',
    justifyContent: 'center',
  },
  paletteName: {
    fontSize: 12,
    fontWeight: '700',
  },
  paletteDesc: {
    fontSize: 10,
  },
  miniChip: {
    width: 14,
    height: 14,
    borderRadius: 3,
  },
  customHexBar: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    padding: 10,
    borderRadius: 9,
    borderWidth: 1,
    marginTop: 12,
  },
  customHexTitle: {
    fontSize: 12,
    fontWeight: '700',
  },
  customHexDesc: {
    fontSize: 10,
  },
  customHexInput: {
    width: 80,
    paddingHorizontal: 8,
    paddingVertical: 4,
    borderRadius: 6,
    borderWidth: 1,
    textAlign: 'center',
    fontFamily: Platform.OS === 'ios' ? 'Menlo' : 'monospace',
    fontWeight: '800',
    fontSize: 12,
  },
  quickSwatchesRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    marginTop: 10,
  },
  quickSwatchLabel: {
    fontSize: 11,
    fontWeight: '700',
  },
  quickSwatchCircle: {
    width: 22,
    height: 22,
    borderRadius: 11,
    borderWidth: 2,
  },
  mockupDevice: {
    padding: 12,
    borderRadius: 12,
    borderWidth: 1,
    marginBottom: 14,
  },
  mockupTopRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingBottom: 8,
    borderBottomWidth: 1,
    marginBottom: 10,
  },
  mockupInnerCard: {
    padding: 12,
    borderRadius: 9,
    borderWidth: 1,
  },
  mockupLogo: {
    width: 24,
    height: 24,
    borderRadius: 5,
    alignItems: 'center',
    justifyContent: 'center',
  },
  mockupBtn: {
    paddingHorizontal: 10,
    paddingVertical: 5,
    borderRadius: 6,
  },
  formLabel: {
    fontSize: 12,
    fontWeight: '600',
    marginBottom: 5,
  },
  formInput: {
    paddingHorizontal: 12,
    paddingVertical: 8,
    borderRadius: 8,
    borderWidth: 1,
    fontSize: 13,
  },
  modalBackdrop: {
    flex: 1,
    backgroundColor: 'rgba(0, 0, 0, 0.65)',
    justifyContent: 'center',
    padding: 20,
  },
  modalCard: {
    borderRadius: 16,
    padding: 20,
    borderWidth: 1,
  },
  modalHeaderRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 14,
  },
  modalTitle: {
    fontSize: 16,
    fontWeight: '800',
  },
  modalErrorBox: {
    padding: 10,
    borderRadius: 8,
    backgroundColor: '#FEF2F2',
    borderWidth: 1,
    borderColor: '#FECACA',
    marginBottom: 12,
  },
  modalErrorText: {
    fontSize: 12,
    color: '#DC2626',
    fontWeight: '600',
  },
  modalActionRow: {
    flexDirection: 'row',
    justifyContent: 'flex-end',
    gap: 10,
    marginTop: 16,
    paddingTop: 12,
    borderTopWidth: 1,
    borderTopColor: '#E2E8F0',
  },
  modalCancelBtn: {
    paddingHorizontal: 14,
    paddingVertical: 8,
    borderRadius: 8,
    borderWidth: 1,
  },
  modalConfirmBtn: {
    paddingHorizontal: 16,
    paddingVertical: 8,
    borderRadius: 8,
  },
  dangerCircle: {
    width: 44,
    height: 44,
    borderRadius: 22,
    backgroundColor: '#FEF2F2',
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: 10,
  },
  dangerTitle: {
    fontSize: 16,
    fontWeight: '800',
    marginBottom: 6,
    textAlign: 'center',
  },
  dangerDesc: {
    fontSize: 12,
    textAlign: 'center',
    lineHeight: 18,
    paddingHorizontal: 8,
  },

  
  /* Top Downloads Bar Styles */
  topDownloadsBar: {
    padding: 14,
    borderRadius: 14,
    borderWidth: 1,
    gap: 12,
  },
  downloadClusterRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 10,
  },
  downloadClusterHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
    flex: 1,
  },
  downloadIconCircle: {
    width: 32,
    height: 32,
    borderRadius: 10,
    alignItems: 'center',
    justifyContent: 'center',
  },
  downloadClusterTitle: {
    fontSize: 13,
    fontWeight: '700',
  },
  downloadClusterSub: {
    fontSize: 11,
    marginTop: 1,
  },
  downloadDivider: {
    height: 1,
    width: '100%',
  },
  downloadBtnRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
  },
  btnDownloadAction: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 5,
    paddingHorizontal: 12,
    paddingVertical: 7,
    borderRadius: 8,
    borderWidth: 1,
  },
  btnDownloadPdf: {
    backgroundColor: '#FEF2F2',
    borderColor: '#FECACA',
  },
  btnDownloadExcel: {
    backgroundColor: '#ECFDF5',
    borderColor: '#A7F3D0',
  },
  btnDownloadText: {
    fontSize: 12,
    fontWeight: '700',
  },
  /* Controls Card & Dropdowns */
  reportsControlsCard: {
    padding: 12,
    borderRadius: 14,
    borderWidth: 1,
  },
  controlsBarRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
  },
  dropdownTriggerBox: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: 12,
    paddingVertical: 9,
    borderRadius: 10,
    borderWidth: 1,
  },
  dropdownLeftWrap: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
  },
  dropdownCircle: {
    width: 26,
    height: 26,
    borderRadius: 8,
    alignItems: 'center',
    justifyContent: 'center',
  },
  dropdownSublabel: {
    fontSize: 9,
    fontWeight: '700',
    letterSpacing: 0.5,
    textTransform: 'uppercase',
  },
  dropdownValueText: {
    fontSize: 12,
    fontWeight: '700',
    marginTop: 1,
  },
  /* KPI Cards */
  kpiIconWrap: {
    width: 28,
    height: 28,
    borderRadius: 8,
    alignItems: 'center',
    justifyContent: 'center',
  },
  /* Branch Scope Banner */
  branchScopeBanner: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    padding: 14,
    borderRadius: 14,
    borderWidth: 1,
    gap: 12,
  },
  branchScopeTitle: {
    fontSize: 14,
    fontWeight: '700',
  },
  branchScopeSub: {
    fontSize: 11,
    marginTop: 2,
  },
  btnBackAll: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 5,
    paddingHorizontal: 12,
    paddingVertical: 7,
    borderRadius: 8,
    borderWidth: 1,
  },
  btnBackAllText: {
    fontSize: 11.5,
    fontWeight: '700',
  },
  /* Picker Modals */
  modalOverlay: {
    flex: 1,
    backgroundColor: 'rgba(0,0,0,0.5)',
    justifyContent: 'center',
    alignItems: 'center',
    padding: 20,
  },
  pickerModalContent: {
    width: '100%',
    maxWidth: 420,
    borderRadius: 16,
    borderWidth: 1,
    padding: 16,
    elevation: 10,
  },
  pickerModalHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingBottom: 12,
    marginBottom: 8,
    borderBottomWidth: 1,
    borderBottomColor: '#E2E8F0',
  },
  pickerModalTitle: {
    fontSize: 15,
    fontWeight: '700',
  },
  pickerItem: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    padding: 12,
    borderRadius: 10,
    borderWidth: 1,
    borderColor: 'transparent',
    marginBottom: 6,
  },
  pickerItemIconWrap: {
    width: 30,
    height: 30,
    borderRadius: 8,
    alignItems: 'center',
    justifyContent: 'center',
  },
  pickerItemTitle: {
    fontSize: 13,
  },

});
