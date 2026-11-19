import React, { useState, useEffect, useCallback, useMemo } from 'react';
 import {
   View,
   Text,
   StyleSheet,
  ScrollView,
   TouchableOpacity,
   Modal,
   TextInput,
   ActivityIndicator,
   Alert,
   KeyboardAvoidingView,
   Platform,
  useWindowDimensions,
 } from 'react-native';
import * as Clipboard from 'expo-clipboard';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { useNavigation } from '@react-navigation/native';
import { LinearGradient } from 'expo-linear-gradient';
 import { Feather } from '@expo/vector-icons';
import AsyncStorage from '@react-native-async-storage/async-storage';
 import { useAuth } from '../context/AuthContext';
import { useCafeLanguage } from '../utils/useCafeLanguage';
 import { branchService } from '../services/cafeApi';
import { CafeBranch, CreateBranchRequest } from '../types';
 
const ACCENT_COLOR = '#D97706';

export interface PasswordRules {
  minLength: boolean;  // >= 8 chars
  hasUpper: boolean;   // [A-Z]
  hasLower: boolean;   // [a-z]
  hasNumber: boolean;  // [0-9]
  hasSpecial: boolean; // [@$!%*?&#^._\-]
  isValid: boolean;
  score: number;       // 0 to 5
}

export const checkPasswordRules = (pwd: string): PasswordRules => {
  const minLength = (pwd || '').length >= 8;
  const hasUpper = /[A-Z]/.test(pwd || '');
  const hasLower = /[a-z]/.test(pwd || '');
  const hasNumber = /[0-9]/.test(pwd || '');
  const hasSpecial = /[@$!%*?&#^._\-]/.test(pwd || '');

  const checks = [minLength, hasUpper, hasLower, hasNumber, hasSpecial];
  const score = checks.filter(Boolean).length;
  const isValid = minLength && hasUpper && hasLower && hasNumber && hasSpecial;

  return { minLength, hasUpper, hasLower, hasNumber, hasSpecial, isValid, score };
};

export const generateCompliantPassword = (seed = 'Cafe'): string => {
  const uppers = 'ABCDEFGHJKLMNPQRSTUVWXYZ';
  const lowers = 'abcdefghjkmnpqrstuvwxyz';
  const numbers = '23456789';
  const specials = '@#$!%*&';

  const cleanSeed = (seed.charAt(0).toUpperCase() + seed.slice(1).toLowerCase()).replace(/[^a-zA-Z]/g, '').substring(0, 6) || 'Cafe';
  const rUpper = uppers[Math.floor(Math.random() * uppers.length)];
  const rLower = lowers[Math.floor(Math.random() * lowers.length)];
  const rNum = Math.floor(100 + Math.random() * 900);
  const rSpec1 = specials[Math.floor(Math.random() * specials.length)];
  const rSpec2 = specials[Math.floor(Math.random() * specials.length)];

  return `${cleanSeed}${rSpec1}${rNum}${rUpper}${rSpec2}${rLower}`;
};

export const getBranchFieldErrors = (
  data: {
    branchName: string;
    phone?: string;
    managerName?: string;
    city?: string;
    state?: string;
    adminUsername?: string;
  },
  touched: Record<string, boolean> = {},
  isSubmitted = false
): Record<string, string> => {
  const errors: Record<string, string> = {};

  if (isSubmitted || touched.branchName) {
    if (!data.branchName || !data.branchName.trim()) {
      errors.branchName = 'Branch Outlet Name is required';
    } else if (data.branchName.trim().length < 3) {
      errors.branchName = 'Branch Outlet Name must be at least 3 characters long';
    } else if (!/^[a-zA-Z0-9\s&'.-]+$/.test(data.branchName.trim())) {
      errors.branchName = "Can only contain letters, numbers, spaces, and (& - . ')";
    }
  }

  const hasPhoneInput = Boolean(data.phone && data.phone.trim().length > 0);
  if (isSubmitted || touched.phone || hasPhoneInput) {
    if (!data.phone || !data.phone.trim()) {
      if (isSubmitted || touched.phone) {
        errors.phone = 'Contact Phone (10 digits) is required';
      }
    } else {
      const cleanPhone = data.phone.trim();
      if (cleanPhone.length < 10) {
        errors.phone = `Invalid phone number: 10 digits required (${cleanPhone.length}/10 entered)`;
      } else if (!/^\d{10}$/.test(cleanPhone)) {
        errors.phone = 'Contact Phone must contain digits only';
      } else if (!/^[6-9]\d{9}$/.test(cleanPhone)) {
        errors.phone = 'Must be a valid 10-digit mobile number starting with 6, 7, 8, or 9';
      }
    }
  }

  if (data.managerName && data.managerName.trim()) {
    if (!/^[a-zA-Z\s.]+$/.test(data.managerName.trim())) {
      errors.managerName = 'Must contain only letters (no numbers or special characters)';
    } else if (data.managerName.trim().length < 2) {
      errors.managerName = 'Must be at least 2 characters long';
    }
  }

  if (data.city && data.city.trim()) {
    if (!/^[a-zA-Z\s]+$/.test(data.city.trim())) {
      errors.city = 'Must contain only letters';
    }
  }

  if (data.state && data.state.trim()) {
    if (!/^[a-zA-Z\s]+$/.test(data.state.trim())) {
      errors.state = 'Must contain only letters';
    }
  }

  if (data.adminUsername && data.adminUsername.trim()) {
    if (!/^[a-zA-Z0-9_]+$/.test(data.adminUsername.trim())) {
      errors.adminUsername = 'Can only contain letters, numbers, and underscores (_)';
    } else if (data.adminUsername.trim().length < 3) {
      if (isSubmitted || touched.adminUsername) {
        errors.adminUsername = 'Must be at least 3 characters long';
      }
    }
  }

  return errors;
};

export const validateBranchForm = (data: {
  branchName: string;
  phone?: string;
  managerName?: string;
  city?: string;
  state?: string;
  adminUsername?: string;
}): string | null => {
  const errs = getBranchFieldErrors(data, {}, true);
  const keys = Object.keys(errs);
  return keys.length > 0 ? errs[keys[0]] : null;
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

export interface BranchManagementViewProps {
  embedded?: boolean;
  onBranchesUpdated?: (branches: CafeBranch[]) => void;
}

export const BranchManagementView: React.FC<BranchManagementViewProps> = ({
  embedded = false,
  onBranchesUpdated,
}) => {
  const insets = useSafeAreaInsets();
  const navigation = useNavigation<any>();
  const { width: windowWidth } = useWindowDimensions();
  const { user, isOwner, businessId, selectedBranchId, setSelectedBranchId, switchBranch } = useAuth();
  const { language, tr } = useCafeLanguage();

  useEffect(() => {
    if (user && !isOwner) {
      navigation.navigate('POS');
    }
  }, [user, isOwner]);

  const [branches, setBranches] = useState<CafeBranch[]>(DEFAULT_CAFE_BRANCHES);
   const [loading, setLoading] = useState(true);
  const [searchQuery, setSearchQuery] = useState('');
  const [copiedId, setCopiedId] = useState<number | null>(null);
  const [viewMode, setViewMode] = useState<'table' | 'cards'>('table');
 
  // Modal State for New Branch
  const [isModalOpen, setIsModalOpen] = useState(false);
   const [saving, setSaving] = useState(false);
  const [errorMsg, setErrorMsg] = useState('');
  const [showPassword, setShowPassword] = useState(false);

  // Safety Confirmation Modal for Deactivation
  const [branchToDeactivate, setBranchToDeactivate] = useState<CafeBranch | null>(null);

  // Safety Confirmation Modal for Deletion
  const [branchToDelete, setBranchToDelete] = useState<CafeBranch | null>(null);
  const [deletingBranch, setDeletingBranch] = useState(false);

  // Edit Modal State
  const [isEditModalOpen, setIsEditModalOpen] = useState(false);
  const [editingBranch, setEditingBranch] = useState<CafeBranch | null>(null);
  const [editForm, setEditForm] = useState<CreateBranchRequest>({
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
  const [editShowPassword, setEditShowPassword] = useState(false);
  const [editErrorMsg, setEditErrorMsg] = useState('');
  const [editSaving, setEditSaving] = useState(false);

  // View Credentials / Auth Inspector Modal
  const [viewCredentialsBranch, setViewCredentialsBranch] = useState<CafeBranch | null>(null);

  const [form, setForm] = useState<CreateBranchRequest>({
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
 
  const [touched, setTouched] = useState<Record<string, boolean>>({});
  const [isSubmitted, setIsSubmitted] = useState(false);
  const [editTouched, setEditTouched] = useState<Record<string, boolean>>({});
  const [isEditSubmitted, setIsEditSubmitted] = useState(false);

  const createFieldErrors = getBranchFieldErrors(form, touched, isSubmitted);
  const editFieldErrors = getBranchFieldErrors(editForm, editTouched, isEditSubmitted);

  const loadBranches = useCallback(async (silent = false) => {
     try {
      if (!silent) setLoading(true);
      const raw = await AsyncStorage.getItem('ajalkar_cafe_branches');
      let localBranches: CafeBranch[] = [];
      if (raw) {
        try {
          const parsed = JSON.parse(raw);
          if (Array.isArray(parsed)) {
            localBranches = parsed.filter((b: CafeBranch) => !DUMMY_BRANCH_NAMES.includes(b.branchName));
          }
        } catch {}
      }

      let apiBranches: CafeBranch[] = [];
      try {
        const data = await branchService.getBranches(businessId || 1);
        if (data && Array.isArray(data) && data.length > 0) {
          apiBranches = data;
        }
      } catch (e) {
        console.warn('API unavailable, reading local branch cache', e);
      }

      if (apiBranches.length > 0) {
        const merged: CafeBranch[] = apiBranches.map((apiB) => {
          const matched = localBranches.find(
            (lb) => lb.id === apiB.id || (lb.branchCode && lb.branchCode === apiB.branchCode) || (lb.branchName?.trim().toLowerCase() === apiB.branchName?.trim().toLowerCase())
          );
          return {
            ...apiB,
            adminUsername: apiB.adminUsername || matched?.adminUsername || undefined,
            adminPassword: apiB.adminPassword || matched?.adminPassword || undefined,
          };
        });

        const missingFromApi = localBranches.filter((lb) => {
          return !merged.some(
            (m) => m.id === lb.id || (lb.branchCode && m.branchCode === lb.branchCode) || (m.branchName?.trim().toLowerCase() === lb.branchName?.trim().toLowerCase())
          );
        });

        for (const localOnly of missingFromApi) {
          try {
            const syncPayload: CreateBranchRequest = {
              branchName: localOnly.branchName,
              branchCode: localOnly.branchCode,
              address: localOnly.address || '',
              city: localOnly.city || 'Pune',
              state: localOnly.state || 'Maharashtra',
              phone: localOnly.phone || '',
              managerName: localOnly.managerName || '',
              adminUsername: localOnly.adminUsername,
              adminPassword: localOnly.adminPassword,
            };
            const created = await branchService.createBranch(businessId || 1, syncPayload);
            if (created) {
              merged.push({
                ...created,
                adminUsername: created.adminUsername || localOnly.adminUsername,
                adminPassword: created.adminPassword || localOnly.adminPassword,
              });
              continue;
            }
          } catch (syncErr) {
            console.warn('Auto-sync mobile branch to backend failed:', syncErr);
          }
          merged.push(localOnly);
        }

        setBranches(merged);
        await AsyncStorage.setItem('ajalkar_cafe_branches', JSON.stringify(merged));
      } else {
        const fallback = localBranches.length > 0 ? localBranches : DEFAULT_CAFE_BRANCHES;
        setBranches(fallback);
        await AsyncStorage.setItem('ajalkar_cafe_branches', JSON.stringify(fallback));
      }
     } catch (e) {
      console.warn('Failed in loadBranches:', e);
      const raw = await AsyncStorage.getItem('ajalkar_cafe_branches');
      if (raw) {
        try {
          const parsed = JSON.parse(raw);
          const clean = Array.isArray(parsed) ? parsed.filter((b: CafeBranch) => !DUMMY_BRANCH_NAMES.includes(b.branchName)) : [];
          setBranches(clean.length > 0 ? clean : DEFAULT_CAFE_BRANCHES);
        } catch {
          setBranches(DEFAULT_CAFE_BRANCHES);
        }
      } else {
        setBranches(DEFAULT_CAFE_BRANCHES);
      }
     } finally {
      if (!silent) setLoading(false);
     }
   }, [businessId]);
 
   useEffect(() => {
    loadBranches(false);
   }, [loadBranches]);
 
  const handleOpenEdit = (b: CafeBranch) => {
    setEditingBranch(b);
    setEditErrorMsg('');
    setEditForm({
      branchName: b.branchName,
      branchCode: b.branchCode || '',
      address: b.address || '',
      city: b.city || 'Pune',
      state: b.state || 'Maharashtra',
      phone: b.phone || '',
      managerName: b.managerName || '',
      adminUsername: b.adminUsername || '',
      adminPassword: '',
    });
    setEditShowPassword(false);
    setIsEditModalOpen(true);
  };

  const handleUpdateBranch = async () => {
    if (!editingBranch) return;
    setEditErrorMsg('');

    const valErr = validateBranchForm(editForm);
    if (valErr) {
      setEditErrorMsg(valErr);
      return;
    }

    const pwd = editForm.adminPassword?.trim() || '';
    if (pwd) {
      const pwdRules = checkPasswordRules(pwd);
      if (!pwdRules.isValid) {
        setEditErrorMsg('Password must be at least 8 characters and satisfy all rules: uppercase (A-Z), lowercase (a-z), number (0-9), and special character (@#$!%*).');
        return;
      }
    }

    try {
      setEditSaving(true);
      const assignedUsername =
        editForm.adminUsername?.trim() ||
        `${(editForm.branchCode || editForm.branchName).toLowerCase().replace(/[^a-z0-9]/g, '')}_admin`;
      const assignedPassword = editForm.adminPassword?.trim() || 'Branch@2026#K';

      const payload: CreateBranchRequest = {
        ...editForm,
        adminUsername: assignedUsername,
        adminPassword: assignedPassword,
      };

      try {
        await branchService.updateBranch(editingBranch.id, payload, businessId || 1);
      } catch (apiErr) {
        console.warn('Backend update failed, saving locally', apiErr);
      }

      const updated = branches.map((b) =>
        b.id === editingBranch.id
          ? {
              ...b,
              branchName: editForm.branchName.trim(),
              branchCode: editForm.branchCode?.trim() || b.branchCode,
              address: editForm.address,
              city: editForm.city,
              state: editForm.state,
              phone: editForm.phone,
              managerName: editForm.managerName || b.managerName,
              adminUsername: assignedUsername,
              adminPassword: assignedPassword,
            }
          : b
      );
      setBranches(updated);
      await AsyncStorage.setItem('ajalkar_cafe_branches', JSON.stringify(updated));
      setTimeout(() => onBranchesUpdated?.(updated), 0);

      setIsEditModalOpen(false);
      setEditingBranch(null);
      Alert.alert('Branch Updated', `Outlet "${editForm.branchName}" updated successfully.`);
    } catch (err: any) {
      setEditErrorMsg(err?.message || 'Failed to update branch');
    } finally {
      setEditSaving(false);
    }
  };

  const handleAutoSuggestCredentials = () => {
    const raw = (form.branchCode || form.branchName || 'branch')
      .toLowerCase()
      .replace(/[^a-z0-9]/g, '')
      .substring(0, 12);
    const suggestedUsername = `${raw || 'cafe'}_admin`;
    const randomNum = Math.floor(100 + Math.random() * 900);
    const suggestedPassword = generateCompliantPassword(form.branchName || form.branchCode || 'Cafe');

    setForm((prev) => ({
      ...prev,
      adminUsername: suggestedUsername,
      adminPassword: suggestedPassword,
    }));
  };

  const handleCopyCredentials = async (b: CafeBranch) => {
    const username = b.adminUsername || (b.branchCode ? `${b.branchCode.toLowerCase()}_admin` : 'admin');
    const password = b.adminPassword || 'Password@123';
    const text = `Branch: ${b.branchName}\nBranch Code: ${b.branchCode || 'N/A'}\nLogin ID / Username: ${username}\nPassword: ${password}\nAuthority: POS Billing & Outlet Counter Access`;

    try {
      if (Platform.OS === 'web' && typeof navigator !== 'undefined' && navigator.clipboard) {
        await navigator.clipboard.writeText(text);
      } else {
        await Clipboard.setStringAsync(text);
      }
    } catch {
      try {
        await Clipboard.setStringAsync(text);
      } catch (err) {
        console.warn('Clipboard copy failed', err);
      }
    }

    setCopiedId(b.id);
    setTimeout(() => setCopiedId(null), 2500);
  };

  const handleActionClick = (branch: CafeBranch) => {
    if (branch.status === 'ACTIVE') {
      setBranchToDeactivate(branch);
    } else {
      executeToggleStatus(branch.id, 'INACTIVE');
    }
  };

  const executeToggleStatus = async (branchId: number, currentStatus: string) => {
    const newStatus = currentStatus === 'ACTIVE' ? 'INACTIVE' : 'ACTIVE';
    try {
      await branchService.toggleBranchStatus(branchId, newStatus, businessId || 1);
    } catch (err: any) {
      console.warn('Backend toggle failed, saving locally', err);
    }

    const updated = branches.map((b) => (b.id === branchId ? { ...b, status: newStatus as any } : b));
    setBranches(updated);
    await AsyncStorage.setItem('ajalkar_cafe_branches', JSON.stringify(updated));
    setTimeout(() => onBranchesUpdated?.(updated), 0);

    setBranchToDeactivate(null);
  };

  const handleDeleteClick = (branch: CafeBranch) => {
    if (branch.id === 1 || branch.branchCode === 'HQ-01') {
      Alert.alert('Protected Branch', 'The primary headquarters branch (HQ-01) cannot be deleted. You can edit its details or deactivate it.');
      return;
    }
    if (branches.length <= 1) {
      Alert.alert('Action Restricted', 'Cannot delete the only remaining branch. At least one branch must remain configured.');
      return;
    }
    setBranchToDelete(branch);
  };

  const executeDeleteBranch = async () => {
    if (!branchToDelete) return;
    try {
      setDeletingBranch(true);
      try {
        await branchService.deleteBranch(branchToDelete.id, businessId || 1);
      } catch (err: any) {
        console.warn('Backend delete failed, removing locally:', err);
      }

      const updated = branches.filter((b) => b.id !== branchToDelete.id);
      setBranches(updated);
      await AsyncStorage.setItem('ajalkar_cafe_branches', JSON.stringify(updated));
      setTimeout(() => onBranchesUpdated?.(updated), 0);

      setBranchToDelete(null);
      Alert.alert('Branch Deleted', `Outlet "${branchToDelete.branchName}" has been deleted.`);
    } catch (err: any) {
      Alert.alert('Error', err.message || 'Failed to delete branch');
    } finally {
      setDeletingBranch(false);
    }
  };

   const handleCreateBranch = async () => {
    setErrorMsg('');

    const valErr = validateBranchForm(form);
    if (valErr) {
      setErrorMsg(valErr);
      return;
    }
    const pwd = form.adminPassword?.trim() || '';
    if (pwd) {
      const pwdRules = checkPasswordRules(pwd);
      if (!pwdRules.isValid) {
        setErrorMsg('Password must be at least 8 characters and satisfy all rules: uppercase (A-Z), lowercase (a-z), number (0-9), and special character (@#$!%*).');
        return;
      }
    } else {
      setErrorMsg('Initial Branch Password is required');
       return;
     }

    const assignedUsername =
      form.adminUsername?.trim() ||
      `${(form.branchCode || form.branchName).toLowerCase().replace(/[^a-z0-9]/g, '')}_admin`;
    const assignedPassword = form.adminPassword?.trim() || 'Branch@123';

    const payload: CreateBranchRequest = {
      ...form,
      adminUsername: assignedUsername,
      adminPassword: assignedPassword,
    };

     setSaving(true);
     try {
      let createdBranch: CafeBranch | null = null;
      try {
        const res = await branchService.createBranch(businessId || 1, payload);
        if (res) createdBranch = res;
      } catch (apiErr) {
        console.warn('Backend create failed, saving to local state', apiErr);
      }

      if (!createdBranch) {
        const nextId = branches.length > 0 ? Math.max(...branches.map((b) => b.id)) + 1 : Date.now();
        createdBranch = {
          id: nextId,
          businessId: businessId || 1,
          branchName: form.branchName.trim(),
          branchCode: form.branchCode?.trim() || `CAFE-${form.city?.toUpperCase().substring(0, 3) || 'PUN'}-0${nextId}`,
          address: form.address || '',
          city: form.city || 'Pune',
          state: form.state || 'Maharashtra',
          phone: form.phone || '',
          managerName: form.managerName || 'Assigned Manager',
          status: 'ACTIVE',
          adminUsername: assignedUsername,
          adminPassword: assignedPassword,
        };
      } else {
        if (!createdBranch.adminUsername) createdBranch.adminUsername = assignedUsername;
        if (!createdBranch.adminPassword) createdBranch.adminPassword = assignedPassword;
      }

      const updated = [...branches, createdBranch!];
      setBranches(updated);
      await AsyncStorage.setItem('ajalkar_cafe_branches', JSON.stringify(updated));
      setTimeout(() => onBranchesUpdated?.(updated), 0);

      setIsModalOpen(false);
      setShowPassword(false);
       setForm({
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

      Alert.alert(
        'Branch & Credentials Created',
        `Branch "${createdBranch.branchName}" created successfully!\n\nAuthority: POS Counter & Management\nLogin ID: ${assignedUsername}\nPassword: ${assignedPassword}\n\nBranch staff can now use these credentials to log in.`
      );
    } catch (err: any) {
      setErrorMsg(err?.message || 'Failed to save branch');
     } finally {
       setSaving(false);
     }
   };
 
  const filteredBranches = useMemo(() => {
    const q = searchQuery.toLowerCase().trim();
    if (!q) return branches;
    return branches.filter((b) => {
      return (
        b.branchName.toLowerCase().includes(q) ||
        (b.city && b.city.toLowerCase().includes(q)) ||
        (b.branchCode && b.branchCode.toLowerCase().includes(q)) ||
        (b.managerName && b.managerName.toLowerCase().includes(q))
      );
    });
  }, [branches, searchQuery]);

    const renderPasswordRulesChecklist = (pwd: string) => {
    const rules = checkPasswordRules(pwd);
    const getStrength = () => {
      if (rules.score <= 2) return { label: 'Weak', color: '#DC2626', width: '30%' };
      if (rules.score <= 4) return { label: 'Moderate', color: '#D97706', width: '70%' };
      return { label: 'Strong & Compliant', color: '#059669', width: '100%' };
    };
    const str = getStrength();
 
    return (
      <View style={styles.pwdChecklistWrap}>
        <View style={styles.pwdStrengthRow}>
          <Text style={styles.pwdStrengthLabel}>Password Strength:</Text>
          <Text style={[styles.pwdStrengthVal, { color: str.color }]}>{pwd ? str.label : 'Enter password'}</Text>
        </View>
        <View style={styles.pwdStrengthTrack}>
          <View style={[styles.pwdStrengthFill, { width: (pwd ? str.width : '0%') as any, backgroundColor: str.color }]} />
        </View>
        <View style={styles.pwdRulesGrid}>
          <View style={styles.pwdRuleRow}>
            <Feather name={rules.minLength ? 'check-circle' : 'circle'} size={11} color={rules.minLength ? '#059669' : '#94A3B8'} />
            <Text style={[styles.pwdRuleText, rules.minLength && styles.pwdRuleTextValid]}>8+ characters</Text>
          </View>
          <View style={styles.pwdRuleRow}>
            <Feather name={rules.hasUpper ? 'check-circle' : 'circle'} size={11} color={rules.hasUpper ? '#059669' : '#94A3B8'} />
            <Text style={[styles.pwdRuleText, rules.hasUpper && styles.pwdRuleTextValid]}>Uppercase (A-Z)</Text>
          </View>
          <View style={styles.pwdRuleRow}>
            <Feather name={rules.hasLower ? 'check-circle' : 'circle'} size={11} color={rules.hasLower ? '#059669' : '#94A3B8'} />
            <Text style={[styles.pwdRuleText, rules.hasLower && styles.pwdRuleTextValid]}>Lowercase (a-z)</Text>
          </View>
          <View style={styles.pwdRuleRow}>
            <Feather name={rules.hasNumber ? 'check-circle' : 'circle'} size={11} color={rules.hasNumber ? '#059669' : '#94A3B8'} />
            <Text style={[styles.pwdRuleText, rules.hasNumber && styles.pwdRuleTextValid]}>Number (0-9)</Text>
          </View>
          <View style={styles.pwdRuleRow}>
            <Feather name={rules.hasSpecial ? 'check-circle' : 'circle'} size={11} color={rules.hasSpecial ? '#059669' : '#94A3B8'} />
            <Text style={[styles.pwdRuleText, rules.hasSpecial && styles.pwdRuleTextValid]}>Special char (@#$!%*&)</Text>
          </View>
        </View>
      </View>
    );
   };
 
  const topNavbar = !embedded ? (
    <View style={styles.topNavRow}>
      {navigation.canGoBack?.() ? (
        <TouchableOpacity
          onPress={() => navigation.goBack()}
          style={styles.backNavBtn}
          hitSlop={{ top: 10, bottom: 10, left: 10, right: 10 }}
        >
          <Feather name="arrow-left" size={17} color="#0F172A" />
          <Text style={styles.backNavText}>{tr('Back')}</Text>
        </TouchableOpacity>
      ) : (
        <View />
      )}
 
      <TouchableOpacity
        style={styles.outletContextPill}
        activeOpacity={0.8}
        onPress={() => {
          Alert.alert(
            'POS Outlet Context',
            `Active billing terminal is set to: "${branches.find((b) => b.id === (selectedBranchId || 1))?.branchName || 'Main Branch (HQ)'}"`
          );
        }}
      >
        <Feather name="coffee" size={11} color={ACCENT_COLOR} />
        <Text style={styles.outletContextText}>
          Counter: {branches.find((b) => b.id === (selectedBranchId || 1))?.branchName || 'Main Branch (HQ)'}
        </Text>
      </TouchableOpacity>
    </View>
  ) : null;

  const mainContent = (
    <>
      {/* 1. Top Header with Title on Left and Add Branch Button on Top Right */}
      <View style={styles.ownerHeader}>
        <View style={styles.ownerHeaderTopRow}>
          <View style={styles.ownerTitleGroup}>
            <View style={styles.ownerIconBadge}>
              <Feather name="git-branch" size={19} color={ACCENT_COLOR} />
             </View>
            <View style={styles.ownerTitleTexts}>
              <Text style={styles.ownerHeading}>{tr('Branch Management')}</Text>
              <Text style={styles.ownerSubheading} numberOfLines={1}>
                {tr('Manage cafe outlets & branches')}
               </Text>
             </View>
          </View>

          <View style={{ flexDirection: 'row', alignItems: 'center', gap: 8 }}>
            <TouchableOpacity
              activeOpacity={0.8}
              onPress={() => loadBranches(false)}
              style={styles.refreshIconBtn}
              accessibilityLabel="Refresh Branches"
            >
              <Feather name="refresh-cw" size={15} color={ACCENT_COLOR} />
            </TouchableOpacity>

            <TouchableOpacity
              activeOpacity={0.85}
              onPress={() => {
                setErrorMsg('');
                setShowPassword(false);
                setForm({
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
                setIsModalOpen(true);
              }}
              style={styles.addBtnContainer}
            >
              <LinearGradient
                colors={['#D97706', '#92400E']}
                start={{ x: 0, y: 0 }}
                end={{ x: 1, y: 1 }}
                style={styles.addBtnGradient}
              >
                <Feather name="plus" size={14} color="#FFFFFF" />
                <Text style={styles.addBtnText}>{tr('Add Branch')}</Text>
              </LinearGradient>
            </TouchableOpacity>
          </View>
        </View>
      </View>

        {/* 2. Search & Filter Toolbar with Instant Clear Icon */}
        <View style={styles.searchPanel}>
          <Feather name="search" size={17} color="#94A3B8" />
          <TextInput
            style={styles.searchInput}
            placeholder={tr("Search branches by outlet, code, city...")}
            placeholderTextColor="#94A3B8"
            value={searchQuery}
            onChangeText={setSearchQuery}
            autoCapitalize="none"
          />
          {searchQuery.length > 0 && (
             <TouchableOpacity
              onPress={() => setSearchQuery('')}
              hitSlop={{ top: 10, bottom: 10, left: 10, right: 10 }}
              style={styles.clearSearchBtn}
             >
              <Feather name="x" size={15} color="#94A3B8" />
             </TouchableOpacity>
          )}
        </View>
 
        {/* 3. Branches Table Panel (Exact Match to Image) */}
        <View style={styles.ownerPanel}>
          {/* Panel Header */}
          <View style={styles.ownerPanelHeader}>
            <Text style={styles.ownerPanelTitle}>
              {tr('Active Branches')} ({filteredBranches.length})
            </Text>
 
            <View style={styles.headerRightGroup}>
              <Text style={styles.realtimeText}>{tr('Real-time Status')}</Text>
             </View>
           </View>
 
          {loading ? (
            <View style={styles.loadingWrap}>
              <ActivityIndicator size="small" color={ACCENT_COLOR} />
              <Text style={styles.loadingText}>Loading cafe branches from central database...</Text>
            </View>
          ) : filteredBranches.length === 0 ? (
            <View style={styles.emptyWrap}>
              <View style={styles.emptyIconBox}>
                <Feather name="coffee" size={28} color="#CBD5E1" />
               </View>
              <Text style={styles.emptyTitle}>
                No cafe branches match "{searchQuery}"
              </Text>
              <Text style={styles.emptySubtitle}>
                Try checking the spelling or clear the filter to view all branches.
              </Text>
               <TouchableOpacity
                onPress={() => setSearchQuery('')}
                style={styles.resetBtn}
                activeOpacity={0.8}
               >
                <Feather name="rotate-ccw" size={12} color="#0F172A" />
                <Text style={styles.resetBtnText}>Reset Search</Text>
               </TouchableOpacity>
            </View>
          ) : (
            /* ALWAYS COMPACT MOBILE CARD VIEW */
            <View style={styles.cardViewList}>
              {filteredBranches.map((b) => {
                const isActive = b.status === 'ACTIVE';
                const isSelected = (selectedBranchId || 1) === b.id;
                const assignedUser = b.adminUsername || `${(b.branchCode || 'branch').toLowerCase().replace(/[^a-z0-9]/g, '')}_admin`;

                return (
                  <View key={b.id} style={[styles.cardItem, isSelected && styles.cardItemSelected]}>
                    <View style={styles.cardItemHeader}>
                      <View style={styles.coffeeIconBox}>
                        <Feather name="coffee" size={16} color={ACCENT_COLOR} />
                      </View>
                      <View style={{ flex: 1, marginLeft: 10 }}>
                        <Text style={styles.branchNameText}>{b.branchName}</Text>
                        <Text style={styles.branchCodeSub}>Code: {b.branchCode || `CAFE-${b.id}`}</Text>
                      </View>
                      <View style={[styles.statusPill, isActive ? styles.statusActivePill : styles.statusInactivePill]}>
                        <Feather name={isActive ? 'check-circle' : 'x-circle'} size={11} color={isActive ? '#059669' : '#64748B'} />
                        <Text style={[styles.statusPillText, isActive ? styles.statusActiveText : styles.statusInactiveText]}>
                          {b.status || 'ACTIVE'}
                        </Text>
                      </View>
                    </View>

                    <View style={styles.cardDetailRow}>
                      <Feather name="map-pin" size={12} color="#64748B" />
                      <Text style={styles.cityText} numberOfLines={1}>{b.city || 'Pune'}, {b.state || 'Maharashtra'} • {b.address || 'Location'}</Text>
                    </View>

                    <View style={styles.cardDetailRow}>
                      <Feather name="phone" size={12} color="#64748B" />
                      <Text style={styles.phoneText}>{b.phone || '—'}</Text>
                      <Text style={{ color: '#CBD5E1', marginHorizontal: 6 }}>|</Text>
                      <Feather name="user" size={12} color="#64748B" />
                      <Text style={styles.managerText} numberOfLines={1}>{b.managerName || 'General Manager'}</Text>
                    </View>

                    {/* Dedicated Credentials Strip */}
                    <View style={styles.cardCredentialsStrip}>
                      <View style={styles.cardKeyInfo}>
                        <Feather name="key" size={11} color={ACCENT_COLOR} />
                        <Text style={styles.cardKeyLabel}>Login ID:</Text>
                        <Text style={styles.cardKeyUser} numberOfLines={1}>
                          {assignedUser}
                        </Text>
                      </View>

                      <TouchableOpacity
                        onPress={() => handleCopyCredentials(b)}
                        style={styles.cardCopyBtn}
                        hitSlop={{ top: 6, bottom: 6, left: 6, right: 6 }}
                        activeOpacity={0.7}
                      >
                        <Feather
                          name={copiedId === b.id ? 'check' : 'copy'}
                          size={11}
                          color={copiedId === b.id ? '#059669' : '#64748B'}
                        />
                        <Text
                          style={[
                            styles.cardCopyBtnText,
                            copiedId === b.id && styles.cardCopyBtnTextCopied,
                          ]}
                        >
                          {copiedId === b.id ? 'Copied' : 'Copy'}
                        </Text>
                      </TouchableOpacity>
                    </View>

                    {/* Active Outlet / Switch Outlet Button */}
                    <TouchableOpacity
                      onPress={() => {
                        if (!isActive) {
                          Alert.alert('Branch Inactive', 'This branch is currently deactivated.');
                          return;
                        }
                        switchBranch(b.id);
                        navigation.navigate('MainTabs', { screen: 'POS' });
                      }}
                      style={[
                        styles.cardSwitchBtn,
                        isSelected ? styles.cardSwitchBtnActive : styles.cardSwitchBtnInactive,
                      ]}
                      activeOpacity={0.8}
                    >
                      <Feather
                        name={isSelected ? 'check-circle' : 'external-link'}
                        size={14}
                        color={isSelected ? '#059669' : '#C18553'}
                      />
                      <Text
                        style={[
                          styles.cardSwitchBtnText,
                          isSelected ? styles.cardSwitchBtnTextActive : styles.cardSwitchBtnTextInactive,
                        ]}
                      >
                        {isSelected ? '✓ Active POS Terminal (Current)' : '⚡ Switch to this Branch & Open POS'}
                      </Text>
                    </TouchableOpacity>

                    {/* Dedicated Actions Row (Full Width, Balanced Flex, Never Overflows) */}
                    <View style={styles.cardActionsRow}>
                      <TouchableOpacity
                        onPress={() => handleOpenEdit(b)}
                        style={styles.cardBtnEdit}
                        activeOpacity={0.8}
                      >
                        <Feather name="edit-2" size={12} color="#2563EB" />
                        <Text style={styles.cardBtnEditText}>Edit</Text>
                      </TouchableOpacity>

                      <TouchableOpacity
                        onPress={() => setViewCredentialsBranch(b)}
                        style={styles.cardBtnAuth}
                        activeOpacity={0.8}
                      >
                        <Feather name="shield" size={12} color={ACCENT_COLOR} />
                        <Text style={styles.cardBtnAuthText}>Auth</Text>
                      </TouchableOpacity>

                      <TouchableOpacity
                        onPress={() => handleActionClick(b)}
                        style={[
                          styles.cardBtnToggle,
                          isActive ? styles.cardBtnDeactivate : styles.cardBtnActivate,
                        ]}
                        activeOpacity={0.8}
                      >
                        <Feather
                          name={isActive ? 'slash' : 'check-circle'}
                          size={11}
                          color={isActive ? '#DC2626' : '#059669'}
                        />
                        <Text
                          style={[
                            styles.cardBtnToggleText,
                            isActive ? styles.cardBtnDeactivateText : styles.cardBtnActivateText,
                          ]}
                        >
                          {isActive ? 'Deactivate' : 'Activate'}
                        </Text>
                      </TouchableOpacity>

                      <TouchableOpacity
                        onPress={() => handleDeleteClick(b)}
                        style={[
                          styles.cardBtnDelete,
                          (b.id === 1 || b.branchCode === 'HQ-01') && styles.cardBtnDeleteDisabled,
                        ]}
                        disabled={b.id === 1 || b.branchCode === 'HQ-01'}
                        activeOpacity={0.8}
                      >
                        <Feather
                          name="trash-2"
                          size={11}
                          color={(b.id === 1 || b.branchCode === 'HQ-01') ? '#94A3B8' : '#DC2626'}
                        />
                        <Text
                          style={[
                            styles.cardBtnDeleteText,
                            (b.id === 1 || b.branchCode === 'HQ-01') && styles.cardBtnDeleteTextDisabled,
                          ]}
                        >
                          Delete
                        </Text>
                      </TouchableOpacity>
                    </View>
                  </View>
                );
              })}
            </View>
          )}
         </View>


      </>
     );
 
  const modals = (
    <>
      {/* SAFETY CONFIRMATION MODAL FOR DEACTIVATION */}
      {branchToDeactivate && (
        <Modal
          visible={!!branchToDeactivate}
          transparent
          animationType="fade"
          onRequestClose={() => setBranchToDeactivate(null)}
        >
          <View style={styles.modalBackdrop}>
            <View style={styles.confirmCard}>
              <View style={styles.confirmHeaderRow}>
                <View style={styles.confirmAlertIconWrap}>
                  <Feather name="alert-triangle" size={20} color="#DC2626" />
                </View>
                <View style={{ flex: 1 }}>
                  <Text style={styles.confirmTitle}>
                    Deactivate {branchToDeactivate.branchName}?
                  </Text>
                  <Text style={styles.confirmSubtitle}>
                    Deactivating this outlet will temporarily suspend POS counter access, digital orders, and live seating for this branch.
                  </Text>
                </View>
              </View>
 
              <View style={styles.confirmActionsRow}>
                <TouchableOpacity
                  style={styles.modalSecondaryBtn}
                  onPress={() => setBranchToDeactivate(null)}
                  activeOpacity={0.8}
                >
                  <Text style={styles.modalSecondaryText}>Cancel</Text>
                </TouchableOpacity>
                <TouchableOpacity
                  style={styles.modalDangerBtn}
                  onPress={() => executeToggleStatus(branchToDeactivate.id, 'ACTIVE')}
                  activeOpacity={0.8}
                >
                  <Text style={styles.modalDangerText}>Confirm Deactivation</Text>
                </TouchableOpacity>
              </View>
            </View>
          </View>
        </Modal>
      )}
 
      {/* SAFETY CONFIRMATION MODAL FOR DELETION */}
      {branchToDelete && (
        <Modal
          visible={!!branchToDelete}
          transparent
          animationType="fade"
          onRequestClose={() => setBranchToDelete(null)}
        >
          <View style={styles.modalBackdrop}>
            <View style={styles.confirmCard}>
              <View style={styles.confirmHeaderRow}>
                <View style={styles.confirmAlertIconWrap}>
                  <Feather name="trash-2" size={20} color="#DC2626" />
                </View>
                <View style={{ flex: 1 }}>
                  <Text style={styles.confirmTitle}>
                    Delete Outlet "{branchToDelete.branchName}"?
                  </Text>
                  <Text style={styles.confirmSubtitle}>
                    Are you sure you want to permanently delete branch {branchToDelete.branchCode || `#${branchToDelete.id}`}? This action cannot be undone.
                  </Text>
                </View>
              </View>

              <View style={styles.confirmActionsRow}>
                <TouchableOpacity
                  style={styles.modalSecondaryBtn}
                  onPress={() => setBranchToDelete(null)}
                  disabled={deletingBranch}
                  activeOpacity={0.8}
                >
                  <Text style={styles.modalSecondaryText}>Cancel</Text>
                </TouchableOpacity>
                <TouchableOpacity
                  style={styles.modalDangerBtn}
                  onPress={executeDeleteBranch}
                  disabled={deletingBranch}
                  activeOpacity={0.8}
                >
                  <Text style={styles.modalDangerText}>{deletingBranch ? 'Deleting...' : 'Confirm Delete'}</Text>
                </TouchableOpacity>
              </View>
            </View>
          </View>
        </Modal>
      )}

      {/* VIEW BRANCH CREDENTIALS MODAL (AUTH INSPECTOR) */}
      {viewCredentialsBranch && (
        <Modal
          visible={!!viewCredentialsBranch}
          transparent
          animationType="fade"
          onRequestClose={() => setViewCredentialsBranch(null)}
        >
          <View style={styles.modalBackdrop}>
            <View style={styles.credentialsCard}>
              <View style={styles.modalCardHeader}>
                <View style={{ flexDirection: 'row', alignItems: 'center', gap: 10 }}>
                  <View style={styles.authBadgeIcon}>
                    <Feather name="key" size={15} color={ACCENT_COLOR} />
                  </View>
                  <Text style={styles.modalCardTitle}>Branch Access Credentials</Text>
                </View>
                <TouchableOpacity
                  onPress={() => setViewCredentialsBranch(null)}
                  hitSlop={{ top: 10, bottom: 10, left: 10, right: 10 }}
                >
                  <Feather name="x" size={18} color="#94A3B8" />
                </TouchableOpacity>
              </View>

              <Text style={styles.credentialsExplainer}>
                These credentials grant authorized login access to{' '}
                <Text style={{ fontWeight: '700', color: '#0F172A' }}>
                  {viewCredentialsBranch.branchName}
                </Text>
                's POS counter terminal and management portal.
              </Text>

              <View style={styles.credentialsDisplayBox}>
                <View>
                  <Text style={styles.credFieldLabel}>BRANCH LOGIN ID / USERNAME</Text>
                  <Text style={styles.credFieldValue}>
                    {viewCredentialsBranch.adminUsername ||
                      `${(viewCredentialsBranch.branchCode || 'cafe').toLowerCase().replace(/[^a-z0-9]/g, '')}_admin`}
                  </Text>
                </View>

                <View style={{ marginTop: 12 }}>
                  <Text style={styles.credFieldLabel}>INITIAL PASSWORD</Text>
                  <Text style={styles.credFieldValue}>
                    {viewCredentialsBranch.adminPassword || 'Password@123'}
                  </Text>
                </View>
              </View>

              <View style={styles.modalFooterActions}>
                <TouchableOpacity
                  style={styles.modalSecondaryBtn}
                  onPress={() => setViewCredentialsBranch(null)}
                  activeOpacity={0.8}
                >
                  <Text style={styles.modalSecondaryText}>Close</Text>
                </TouchableOpacity>
                <TouchableOpacity
                  style={styles.modalPrimaryBtn}
                  onPress={() => handleCopyCredentials(viewCredentialsBranch)}
                  activeOpacity={0.8}
                >
                  <Feather
                    name={copiedId === viewCredentialsBranch.id ? 'check' : 'copy'}
                    size={13}
                    color="#FFFFFF"
                  />
                  <Text style={styles.modalPrimaryText}>
                    {copiedId === viewCredentialsBranch.id ? 'Copied!' : 'Copy Credentials'}
                  </Text>
                </TouchableOpacity>
              </View>
            </View>
          </View>
        </Modal>
      )}

      {/* SAFETY CONFIRMATION MODAL FOR DELETION */}
      {branchToDelete && (
        <Modal
          visible={!!branchToDelete}
          transparent
          animationType="fade"
          onRequestClose={() => setBranchToDelete(null)}
        >
          <View style={styles.modalBackdrop}>
            <View style={styles.confirmCard}>
              <View style={styles.confirmHeaderRow}>
                <View style={styles.confirmAlertIconWrap}>
                  <Feather name="trash-2" size={20} color="#DC2626" />
                </View>
                <View style={{ flex: 1 }}>
                  <Text style={styles.confirmTitle}>
                    Delete Outlet "{branchToDelete.branchName}"?
                  </Text>
                  <Text style={styles.confirmSubtitle}>
                    Are you sure you want to permanently delete branch {branchToDelete.branchCode || `#${branchToDelete.id}`}? This action cannot be undone.
                  </Text>
                </View>
              </View>

              <View style={styles.confirmActionsRow}>
                <TouchableOpacity
                  style={styles.modalSecondaryBtn}
                  onPress={() => setBranchToDelete(null)}
                  disabled={deletingBranch}
                  activeOpacity={0.8}
                >
                  <Text style={styles.modalSecondaryText}>Cancel</Text>
                </TouchableOpacity>
                <TouchableOpacity
                  style={styles.modalDangerBtn}
                  onPress={executeDeleteBranch}
                  disabled={deletingBranch}
                  activeOpacity={0.8}
                >
                  <Text style={styles.modalDangerText}>{deletingBranch ? 'Deleting...' : 'Confirm Delete'}</Text>
                </TouchableOpacity>
              </View>
             </View>
          </View>
        </Modal>
      )}
 
      {/* PROVISION NEW CAFE OUTLET MODAL */}
      <Modal
        visible={isModalOpen}
        animationType="slide"
        transparent
        onRequestClose={() => setIsModalOpen(false)}
      >
        <KeyboardAvoidingView
          behavior={Platform.OS === 'ios' ? 'padding' : undefined}
          style={styles.modalBackdrop}
        >
          <View style={styles.provisionModalCard}>
            <View style={styles.modalCardHeader}>
              <View style={{ flexDirection: 'row', alignItems: 'center', gap: 10 }}>
                <View style={styles.authBadgeIcon}>
                  <Feather name="coffee" size={16} color={ACCENT_COLOR} />
                </View>
                <Text style={styles.modalCardTitle}>Provision New Cafe Outlet</Text>
              </View>
              <TouchableOpacity
                onPress={() => setIsModalOpen(false)}
                hitSlop={{ top: 10, bottom: 10, left: 10, right: 10 }}
              >
                <Feather name="x" size={18} color="#94A3B8" />
              </TouchableOpacity>
             </View>
 
            {errorMsg ? (
              <View style={styles.errorAlertBanner}>
                <Feather name="alert-triangle" size={14} color="#DC2626" />
                <Text style={styles.errorAlertText}>{errorMsg}</Text>
              </View>
            ) : null}

            <ScrollView
              showsVerticalScrollIndicator={false}
              style={{ maxHeight: 460 }}
              contentContainerStyle={{ paddingBottom: 16 }}
            >
              <View style={styles.formGroup}>
                <Text style={styles.formLabel}>Branch Outlet Name *</Text>
                <TextInput
                  style={styles.formInput}
                  placeholder="e.g. AJALKAR Cafe - Baner Road"
                  placeholderTextColor="#94A3B8"
                  value={form.branchName}
                  onChangeText={(t) => setForm({ ...form, branchName: t })}
                  autoFocus
                />
              </View>

              <View style={styles.formRow}>
                <View style={[styles.formGroup, { flex: 1, marginRight: 8 }]}>
                  <Text style={styles.formLabel}>Outlet Code</Text>
                  <TextInput
                    style={styles.formInput}
                    placeholder="e.g. CAFE-BNR-04"
                    placeholderTextColor="#94A3B8"
                    value={form.branchCode}
                    onChangeText={(t) => setForm({ ...form, branchCode: t })}
                  />
                </View>
                <View style={[styles.formGroup, { flex: 1 }]}>
                  <Text style={styles.formLabel}>Contact Phone *</Text>
                  <TextInput
                    style={[
                      styles.formInput,
                      createFieldErrors.phone ? { borderColor: '#EF4444', backgroundColor: '#FEF2F2' } : null,
                    ]}
                    placeholder="e.g. 9876543210"
                    keyboardType="phone-pad"
                    maxLength={10}
                    placeholderTextColor="#94A3B8"
                    value={form.phone}
                    onChangeText={(t) => setForm({ ...form, phone: t.replace(/\D/g, '').slice(0, 10) })}
                    onBlur={() => setTouched((prev) => ({ ...prev, phone: true }))}
                  />
                  {createFieldErrors.phone ? (
                    <View style={{ flexDirection: 'row', alignItems: 'center', gap: 4, marginTop: 4 }}>
                      <Feather name="alert-circle" size={12} color="#DC2626" />
                      <Text style={{ color: '#DC2626', fontSize: 11, fontWeight: '500' }}>
                        {createFieldErrors.phone}
                      </Text>
                    </View>
                  ) : null}
                </View>
              </View>

              <View style={styles.formGroup}>
                <Text style={styles.formLabel}>Physical Address</Text>
                 <TextInput
                  style={styles.formInput}
                  placeholder="Shop #, Street, Near landmark"
                  placeholderTextColor="#94A3B8"
                  value={form.address}
                  onChangeText={(t) => setForm({ ...form, address: t })}
                 />
               </View>

              <View style={styles.formRow}>
                <View style={[styles.formGroup, { flex: 1, marginRight: 8 }]}>
                  <Text style={styles.formLabel}>City</Text>
                  <TextInput
                    style={styles.formInput}
                    placeholder="Pune"
                    placeholderTextColor="#94A3B8"
                    value={form.city}
                    onChangeText={(t) => setForm({ ...form, city: t.replace(/[^a-zA-Z\s]/g, '') })}
                  />
                </View>
                <View style={[styles.formGroup, { flex: 1 }]}>
                  <Text style={styles.formLabel}>State</Text>
                  <TextInput
                    style={styles.formInput}
                    placeholder="Maharashtra"
                    placeholderTextColor="#94A3B8"
                    value={form.state}
                    onChangeText={(t) => setForm({ ...form, state: t.replace(/[^a-zA-Z\s]/g, '') })}
                  />
                </View>
              </View>

              <View style={styles.formGroup}>
                <Text style={styles.formLabel}>Branch Manager Name</Text>
                 <TextInput
                  style={styles.formInput}
                  placeholder="e.g. Rahul Sharma"
                  placeholderTextColor="#94A3B8"
                  value={form.managerName}
                  onChangeText={(t) => setForm({ ...form, managerName: t.replace(/[^a-zA-Z\s.]/g, '') })}
                 />
               </View>
 
              {/* Branch Login Authority & Credentials Section */}
              <View style={styles.authSectionBox}>
                <View style={styles.authSectionHeader}>
                  <View style={{ flexDirection: 'row', alignItems: 'center', gap: 8, flex: 1 }}>
                    <View style={styles.authKeyBadge}>
                      <Feather name="key" size={13} color={ACCENT_COLOR} />
                    </View>
                    <View style={{ flex: 1 }}>
                      <Text style={styles.authSectionTitle}>
                        Branch Login Authority & Credentials
                      </Text>
                      <Text style={styles.authSectionSub}>
                        Authorize initial credentials for branch manager & counter POS login
                      </Text>
                    </View>
                  </View>
                </View>
 
                <View style={styles.formGroup}>
                  <Text style={styles.formLabel}>Branch Login ID / Username *</Text>
                  <TextInput
                    style={styles.formInput}
                    placeholder="e.g. fcroad_admin"
                    autoCapitalize="none"
                    autoCorrect={false}
                    autoComplete="off"
                    textContentType="none"
                    placeholderTextColor="#94A3B8"
                    value={form.adminUsername}
                    onChangeText={(t) => setForm({ ...form, adminUsername: t.replace(/[^a-zA-Z0-9_]/g, '') })}
                  />
                </View>
 
                <View style={styles.formGroup}>
                  <Text style={styles.formLabel}>Initial Branch Password *</Text>
                  <View style={styles.passwordWrapper}>
                    <TextInput
                      style={[styles.formInput, { flex: 1, paddingRight: 40 }]}
                      placeholder="e.g. Branch@123"
                      secureTextEntry={!showPassword}
                      autoComplete="off"
                      textContentType="none"
                      placeholderTextColor="#94A3B8"
                      value={form.adminPassword}
                      onChangeText={(t) => setForm({ ...form, adminPassword: t })}
                    />
                    <TouchableOpacity
                      style={styles.eyeBtn}
                      onPress={() => setShowPassword(!showPassword)}
                      hitSlop={{ top: 10, bottom: 10, left: 10, right: 10 }}
                    >
                      <Feather
                        name={showPassword ? 'eye-off' : 'eye'}
                        size={16}
                        color="#94A3B8"
                      />
                    </TouchableOpacity>
                  </View>
                </View>
                {renderPasswordRulesChecklist(form.adminPassword || '')}
              </View>
            </ScrollView>

            <View style={styles.modalFooterActions}>
              <TouchableOpacity
                style={styles.modalSecondaryBtn}
                onPress={() => setIsModalOpen(false)}
                disabled={saving}
                activeOpacity={0.8}
              >
                <Text style={styles.modalSecondaryText}>Cancel</Text>
              </TouchableOpacity>
              <TouchableOpacity
                style={styles.modalPrimaryBtn}
                onPress={handleCreateBranch}
                disabled={saving}
                activeOpacity={0.8}
              >
                {saving ? (
                  <ActivityIndicator size="small" color="#FFFFFF" />
                ) : (
                  <>
                    <Feather name="plus" size={14} color="#FFFFFF" />
                    <Text style={styles.modalPrimaryText}>Save & Provision Branch</Text>
                  </>
                )}
              </TouchableOpacity>
            </View>
           </View>
        </KeyboardAvoidingView>
       </Modal>
 
      {/* EDIT CAFE OUTLET MODAL */}
      {isEditModalOpen && editingBranch && (
        <Modal
          visible={isEditModalOpen}
          animationType="slide"
          transparent
          onRequestClose={() => setIsEditModalOpen(false)}
        >
          <KeyboardAvoidingView
            behavior={Platform.OS === 'ios' ? 'padding' : undefined}
            style={styles.modalBackdrop}
          >
            <View style={styles.provisionModalCard}>
              <View style={styles.modalCardHeader}>
                <View style={{ flexDirection: 'row', alignItems: 'center', gap: 10 }}>
                  <View style={[styles.authBadgeIcon, { backgroundColor: 'rgba(37, 99, 235, 0.12)' }]}>
                    <Feather name="edit-2" size={15} color="#2563EB" />
                  </View>
                  <Text style={styles.modalCardTitle}>Edit Cafe Outlet & Credentials</Text>
                </View>
                <TouchableOpacity
                  onPress={() => setIsEditModalOpen(false)}
                  hitSlop={{ top: 10, bottom: 10, left: 10, right: 10 }}
                >
                  <Feather name="x" size={18} color="#94A3B8" />
                </TouchableOpacity>
              </View>

              {editErrorMsg ? (
                <View style={styles.errorAlertBanner}>
                  <Feather name="alert-triangle" size={14} color="#DC2626" />
                  <Text style={styles.errorAlertText}>{editErrorMsg}</Text>
                </View>
              ) : null}

              <ScrollView
                showsVerticalScrollIndicator={false}
                style={{ maxHeight: 440 }}
                contentContainerStyle={{ paddingBottom: 16 }}
              >
                <View style={styles.formGroup}>
                  <Text style={styles.formLabel}>Branch Outlet Name *</Text>
                  <TextInput
                    style={styles.formInput}
                    placeholder="e.g. AJALKAR Cafe - Baner Road"
                    placeholderTextColor="#94A3B8"
                    value={editForm.branchName}
                    onChangeText={(t) => setEditForm({ ...editForm, branchName: t })}
                  />
                </View>

                <View style={styles.formRow}>
                  <View style={[styles.formGroup, { flex: 1, marginRight: 8 }]}>
                    <Text style={styles.formLabel}>Outlet Code</Text>
                    <TextInput
                      style={styles.formInput}
                      placeholder="e.g. CAFE-BNR-04"
                      placeholderTextColor="#94A3B8"
                      value={editForm.branchCode}
                      onChangeText={(t) => setEditForm({ ...editForm, branchCode: t })}
                    />
                  </View>
                  <View style={[styles.formGroup, { flex: 1 }]}>
                    <Text style={styles.formLabel}>Contact Phone *</Text>
                    <TextInput
                      style={[
                        styles.formInput,
                        editFieldErrors.phone ? { borderColor: '#EF4444', backgroundColor: '#FEF2F2' } : null,
                      ]}
                      placeholder="e.g. 9876543210"
                      keyboardType="phone-pad"
                      maxLength={10}
                      placeholderTextColor="#94A3B8"
                      value={editForm.phone}
                      onChangeText={(t) => setEditForm({ ...editForm, phone: t.replace(/\D/g, '').slice(0, 10) })}
                      onBlur={() => setEditTouched((prev) => ({ ...prev, phone: true }))}
                    />
                    {editFieldErrors.phone ? (
                      <View style={{ flexDirection: 'row', alignItems: 'center', gap: 4, marginTop: 4 }}>
                        <Feather name="alert-circle" size={12} color="#DC2626" />
                        <Text style={{ color: '#DC2626', fontSize: 11, fontWeight: '500' }}>
                          {editFieldErrors.phone}
                        </Text>
                      </View>
                    ) : null}
                  </View>
                </View>

                <View style={styles.formGroup}>
                  <Text style={styles.formLabel}>Physical Address</Text>
                  <TextInput
                    style={styles.formInput}
                    placeholder="Shop #, Street, Near landmark"
                    placeholderTextColor="#94A3B8"
                    value={editForm.address}
                    onChangeText={(t) => setEditForm({ ...editForm, address: t })}
                  />
                </View>

                <View style={styles.formRow}>
                  <View style={[styles.formGroup, { flex: 1, marginRight: 8 }]}>
                    <Text style={styles.formLabel}>City</Text>
                    <TextInput
                      style={styles.formInput}
                      placeholder="Pune"
                      placeholderTextColor="#94A3B8"
                      value={editForm.city}
                      onChangeText={(t) => setEditForm({ ...editForm, city: t.replace(/[^a-zA-Z\s]/g, '') })}
                    />
                  </View>
                  <View style={[styles.formGroup, { flex: 1 }]}>
                    <Text style={styles.formLabel}>State</Text>
                    <TextInput
                      style={styles.formInput}
                      placeholder="Maharashtra"
                      placeholderTextColor="#94A3B8"
                      value={editForm.state}
                      onChangeText={(t) => setEditForm({ ...editForm, state: t.replace(/[^a-zA-Z\s]/g, '') })}
                    />
                  </View>
                </View>

                <View style={styles.formGroup}>
                  <Text style={styles.formLabel}>Branch Manager Name</Text>
                  <TextInput
                    style={styles.formInput}
                    placeholder="e.g. Rahul Sharma"
                    placeholderTextColor="#94A3B8"
                    value={editForm.managerName}
                    onChangeText={(t) => setEditForm({ ...editForm, managerName: t.replace(/[^a-zA-Z\s.]/g, '') })}
                  />
                </View>

                {/* Branch Login Authority & Credentials Section */}
                <View style={styles.authSectionBox}>
                  <View style={styles.authSectionHeader}>
                    <View style={{ flexDirection: 'row', alignItems: 'center', gap: 8, flex: 1 }}>
                      <View style={[styles.authKeyBadge, { backgroundColor: 'rgba(37, 99, 235, 0.12)' }]}>
                        <Feather name="key" size={13} color="#2563EB" />
                      </View>
                      <View style={{ flex: 1 }}>
                        <Text style={styles.authSectionTitle}>
                          Branch Login Authority & Credentials
                        </Text>
                        <Text style={styles.authSectionSub}>
                          Update credentials with strict security rules
                        </Text>
                      </View>
                    </View>
                  </View>

                  <View style={styles.formGroup}>
                    <Text style={styles.formLabel}>Branch Login ID / Username *</Text>
                    <TextInput
                      style={styles.formInput}
                      placeholder="e.g. fcroad_admin"
                      autoCapitalize="none"
                      autoCorrect={false}
                      autoComplete="off"
                      textContentType="none"
                      placeholderTextColor="#94A3B8"
                      value={editForm.adminUsername}
                      onChangeText={(t) => setEditForm({ ...editForm, adminUsername: t.replace(/[^a-zA-Z0-9_]/g, '') })}
                    />
                  </View>

                  <View style={styles.formGroup}>
                    <Text style={styles.formLabel}>Branch Password *</Text>
                    <View style={styles.passwordWrapper}>
                      <TextInput
                        style={[styles.formInput, { flex: 1, paddingRight: 40 }]}
                        placeholder="e.g. Branch@2026#K"
                        secureTextEntry={!editShowPassword}
                        autoComplete="off"
                        textContentType="none"
                        placeholderTextColor="#94A3B8"
                        value={editForm.adminPassword}
                        onChangeText={(t) => setEditForm({ ...editForm, adminPassword: t })}
                      />
                      <TouchableOpacity
                        style={styles.eyeBtn}
                        onPress={() => setEditShowPassword(!editShowPassword)}
                        hitSlop={{ top: 10, bottom: 10, left: 10, right: 10 }}
                      >
                        <Feather
                          name={editShowPassword ? 'eye-off' : 'eye'}
                          size={16}
                          color="#94A3B8"
                        />
                      </TouchableOpacity>
                    </View>
                  </View>
                  {renderPasswordRulesChecklist(editForm.adminPassword || '')}
                </View>
              </ScrollView>

              <View style={styles.modalFooterActions}>
                <TouchableOpacity
                  style={styles.modalSecondaryBtn}
                  onPress={() => setIsEditModalOpen(false)}
                  disabled={editSaving}
                  activeOpacity={0.8}
                >
                  <Text style={styles.modalSecondaryText}>Cancel</Text>
                </TouchableOpacity>
                <TouchableOpacity
                  style={[styles.modalPrimaryBtn, { backgroundColor: '#2563EB' }]}
                  onPress={handleUpdateBranch}
                  disabled={editSaving}
                  activeOpacity={0.8}
                >
                  {editSaving ? (
                    <ActivityIndicator size="small" color="#FFFFFF" />
                  ) : (
                    <>
                      <Feather name="check" size={14} color="#FFFFFF" />
                      <Text style={styles.modalPrimaryText}>Save Changes</Text>
                    </>
                  )}
                </TouchableOpacity>
              </View>
            </View>
          </KeyboardAvoidingView>
        </Modal>
      )}

      {/* SAFETY CONFIRMATION MODAL FOR DELETION */}
      {branchToDelete && (
        <Modal
          visible={!!branchToDelete}
          transparent
          animationType="fade"
          onRequestClose={() => setBranchToDelete(null)}
        >
          <View style={styles.modalBackdrop}>
            <View style={styles.confirmCard}>
              <View style={styles.confirmHeaderRow}>
                <View style={styles.confirmAlertIconWrap}>
                  <Feather name="trash-2" size={20} color="#DC2626" />
                </View>
                <View style={{ flex: 1 }}>
                  <Text style={styles.confirmTitle}>
                    Delete Outlet "{branchToDelete.branchName}"?
                  </Text>
                  <Text style={styles.confirmSubtitle}>
                    Are you sure you want to permanently delete branch {branchToDelete.branchCode || `#${branchToDelete.id}`}? This action cannot be undone.
                  </Text>
                </View>
              </View>

              <View style={styles.confirmActionsRow}>
                <TouchableOpacity
                  style={styles.modalSecondaryBtn}
                  onPress={() => setBranchToDelete(null)}
                  disabled={deletingBranch}
                  activeOpacity={0.8}
                >
                  <Text style={styles.modalSecondaryText}>Cancel</Text>
                </TouchableOpacity>
                <TouchableOpacity
                  style={styles.modalDangerBtn}
                  onPress={executeDeleteBranch}
                  disabled={deletingBranch}
                  activeOpacity={0.8}
                >
                  <Text style={styles.modalDangerText}>{deletingBranch ? 'Deleting...' : 'Confirm Delete'}</Text>
                </TouchableOpacity>
              </View>
            </View>
          </View>
        </Modal>
      )}
    </>
  );

  if (embedded) {
    return (
      <View style={styles.embeddedWrap}>
        {mainContent}
        {modals}
      </View>
    );
  }

  return (
    <View style={[styles.container, { paddingTop: Math.max(insets.top, 16) }]}>
      <ScrollView
        showsVerticalScrollIndicator={false}
        contentContainerStyle={styles.scrollContainer}
      >
        {topNavbar}
        {mainContent}
      </ScrollView>
      {modals}
    </View>
  );
};

export const BranchManagementScreen: React.FC = () => {
  return <BranchManagementView embedded={false} />;
};

const styles = StyleSheet.create({
   container: {
     flex: 1,
    backgroundColor: '#F8FAFC',
   },
  embeddedWrap: {
    paddingBottom: 24,
   },
  scrollContainer: {
    paddingHorizontal: 16,
    paddingBottom: 40,
  },
  topNavRow: {
     flexDirection: 'row',
     alignItems: 'center',
    justifyContent: 'space-between',
    marginBottom: 12,
   },
  backNavBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    paddingVertical: 4,
   },
  backNavText: {
    fontSize: 13,
    fontWeight: '600',
    color: '#0F172A',
   },
  outletContextPill: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 5,
    backgroundColor: '#FFFFFF',
     borderWidth: 1,
    borderColor: '#E2E8F0',
    paddingHorizontal: 9,
    paddingVertical: 4,
    borderRadius: 20,
  },
  outletContextText: {
    fontSize: 11,
    fontWeight: '600',
    color: '#0F172A',
   },
  ownerHeader: {
    marginBottom: 14,
   },
  ownerHeaderTopRow: {
     flexDirection: 'row',
     alignItems: 'center',
    justifyContent: 'space-between',
    gap: 8,
   },
  ownerTitleGroup: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
    flex: 1,
  },
  ownerTitleTexts: {
    flex: 1,
  },
  ownerIconBadge: {
    width: 42,
    height: 42,
    borderRadius: 12,
    backgroundColor: 'rgba(217, 119, 6, 0.12)',
    borderWidth: 1,
    borderColor: 'rgba(217, 119, 6, 0.25)',
     alignItems: 'center',
     justifyContent: 'center',
   },
  ownerHeading: {
    fontSize: 20,
    fontWeight: '700',
    color: '#0F172A',
    letterSpacing: -0.3,
   },
  ownerSubheading: {
    fontSize: 12.5,
    color: '#64748B',
    marginTop: 3,
    lineHeight: 17,
   },
  refreshIconBtn: {
    width: 38,
    height: 38,
    borderRadius: 8,
    backgroundColor: '#FAF5EE',
    borderWidth: 1,
    borderColor: '#E8CFB8',
    justifyContent: 'center',
    alignItems: 'center',
  },
  addBtnContainer: {
    alignSelf: 'flex-start',
    borderRadius: 8,
    overflow: 'hidden',
    shadowColor: ACCENT_COLOR,
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.2,
    shadowRadius: 5,
    elevation: 3,
   },
  addBtnGradient: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    paddingHorizontal: 16,
    paddingVertical: 9,
  },
  addBtnText: {
    color: '#FFFFFF',
    fontSize: 13,
    fontWeight: '600',
  },
  searchPanel: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#FFFFFF',
    paddingHorizontal: 16,
    paddingVertical: Platform.OS === 'ios' ? 12 : 8,
    borderRadius: 12,
    borderWidth: 1,
    borderColor: '#E2E8F0',
    marginBottom: 16,
    gap: 10,
    shadowColor: '#0F172A',
    shadowOffset: { width: 0, height: 1 },
    shadowOpacity: 0.03,
    shadowRadius: 3,
    elevation: 1,
  },
  searchInput: {
    flex: 1,
    fontSize: 13,
    color: '#0F172A',
    padding: 0,
  },
  clearSearchBtn: {
    padding: 4,
  },
  ownerPanel: {
    backgroundColor: '#FFFFFF',
    borderRadius: 14,
    borderWidth: 1,
    borderColor: '#E2E8F0',
    overflow: 'hidden',
    shadowColor: '#0F172A',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.04,
    shadowRadius: 6,
    elevation: 2,
    marginBottom: 10,
  },
  ownerPanelHeader: {
     flexDirection: 'row',
     alignItems: 'center',
     justifyContent: 'space-between',
    paddingHorizontal: 16,
    paddingVertical: 14,
    borderBottomWidth: 1,
    borderBottomColor: '#E2E8F0',
    flexWrap: 'wrap',
    gap: 8,
   },
  ownerPanelTitle: {
    fontSize: 14.5,
    fontWeight: '700',
    color: '#0F172A',
  },
  headerRightGroup: {
     flexDirection: 'row',
     alignItems: 'center',
    gap: 10,
  },
  viewModeToggleWrap: {
    flexDirection: 'row',
    backgroundColor: '#F1F5F9',
    borderRadius: 6,
    padding: 2,
  },
  viewModeToggleBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    paddingHorizontal: 8,
     paddingVertical: 4,
    borderRadius: 5,
  },
  viewModeActive: {
    backgroundColor: '#FFFFFF',
    shadowColor: '#0F172A',
    shadowOffset: { width: 0, height: 1 },
    shadowOpacity: 0.06,
    shadowRadius: 2,
    elevation: 1,
  },
  viewModeToggleText: {
    fontSize: 10.5,
    fontWeight: '600',
    color: '#64748B',
  },
  viewModeTextActive: {
    color: '#0F172A',
    fontWeight: '700',
  },
  realtimeText: {
    fontSize: 11.5,
    color: '#64748B',
   },
  loadingWrap: {
    padding: 30,
    alignItems: 'center',
    gap: 8,
  },
  loadingText: {
     fontSize: 12,
    color: '#64748B',
  },
  emptyWrap: {
    alignItems: 'center',
    justifyContent: 'center',
    padding: 36,
  },
  emptyIconBox: {
    width: 52,
    height: 52,
    borderRadius: 26,
    backgroundColor: '#F1F5F9',
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: 10,
  },
  emptyTitle: {
    fontSize: 14,
     fontWeight: '700',
    color: '#0F172A',
    textAlign: 'center',
   },
  emptySubtitle: {
    fontSize: 12,
    color: '#64748B',
    textAlign: 'center',
    marginTop: 4,
    marginBottom: 14,
  },
  resetBtn: {
     flexDirection: 'row',
     alignItems: 'center',
     gap: 6,
     paddingHorizontal: 12,
    paddingVertical: 6,
    borderRadius: 6,
    backgroundColor: '#FFFFFF',
    borderWidth: 1,
    borderColor: '#E2E8F0',
   },
  resetBtnText: {
     fontSize: 12,
    fontWeight: '600',
    color: '#0F172A',
   },
  tableInner: {
    width: '100%',
  },
  tableHeadRow: {
    flexDirection: 'row',
    backgroundColor: '#F8FAFC',
    borderBottomWidth: 1,
    borderBottomColor: '#E2E8F0',
    paddingVertical: 10,
    paddingHorizontal: 16,
  },
  thText: {
    fontSize: 11,
    fontWeight: '600',
    color: '#475569',
    letterSpacing: 0.4,
  },
  tableDataRow: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingVertical: 12,
    paddingHorizontal: 16,
    borderBottomWidth: 1,
    borderBottomColor: '#F1F5F9',
  },
  tdCell: {
    justifyContent: 'center',
  },
  identifierBox: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
  },
  coffeeIconBox: {
    width: 34,
    height: 34,
    borderRadius: 8,
    backgroundColor: 'rgba(217, 119, 6, 0.12)',
    alignItems: 'center',
    justifyContent: 'center',
  },
  branchNameText: {
    fontSize: 13.5,
     fontWeight: '700',
    color: '#0F172A',
  },
  currentContextBadge: {
    backgroundColor: 'rgba(217, 119, 6, 0.15)',
    paddingHorizontal: 5,
    paddingVertical: 1,
    borderRadius: 4,
  },
  currentContextText: {
    fontSize: 8.5,
    fontWeight: '800',
    color: ACCENT_COLOR,
  },
  branchCodeSub: {
    fontSize: 11.5,
    color: '#64748B',
    marginTop: 2,
  },
  locationWrap: {
    justifyContent: 'center',
  },
  iconInlineRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 5,
  },
  cityText: {
    fontSize: 12.5,
    color: '#0F172A',
    fontWeight: '500',
   },
  addressSubText: {
     fontSize: 11,
    color: '#94A3B8',
     marginTop: 2,
    paddingLeft: 18,
  },
  phoneText: {
    fontSize: 12.5,
    color: '#0F172A',
  },
  managerWrap: {
    justifyContent: 'center',
  },
  managerText: {
    fontSize: 12.5,
    fontWeight: '600',
    color: '#0F172A',
  },
  keyBadgeRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 5,
    marginTop: 3,
  },
  keyUserPill: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    backgroundColor: '#F1F5F9',
    borderWidth: 1,
    borderColor: '#E2E8F0',
    paddingHorizontal: 6,
    paddingVertical: 2,
    borderRadius: 5,
  },
  keyUserText: {
    fontSize: 10.5,
    fontFamily: Platform.OS === 'ios' ? 'Courier' : 'monospace',
    fontWeight: '700',
    color: '#0F172A',
   },
  copyIconBtn: {
    padding: 3,
  },
  statusPill: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
     paddingHorizontal: 8,
    paddingVertical: 3,
    borderRadius: 20,
    alignSelf: 'flex-start',
   },
  statusActivePill: {
    backgroundColor: '#ECFDF5',
    borderWidth: 1,
    borderColor: '#A7F3D0',
   },
  statusInactivePill: {
    backgroundColor: '#F1F5F9',
    borderWidth: 1,
    borderColor: '#CBD5E1',
   },
  statusPillText: {
    fontSize: 10.5,
    fontWeight: '700',
   },
  statusActiveText: {
    color: '#059669',
   },
  statusInactiveText: {
    color: '#64748B',
   },
  actionButtonsRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    justifyContent: 'flex-end',
   },
  btnEdit: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    paddingHorizontal: 8,
    paddingVertical: 5,
    borderRadius: 6,
    borderWidth: 1,
    borderColor: '#BFDBFE',
    backgroundColor: '#EFF6FF',
  },
  btnEditText: {
    fontSize: 11,
    fontWeight: '600',
    color: '#2563EB',
  },
  pwdChecklistWrap: {
    marginTop: 8,
    padding: 10,
    backgroundColor: '#FFFFFF',
    borderRadius: 8,
    borderWidth: 1,
    borderColor: '#E2E8F0',
  },
  pwdStrengthRow: {
     flexDirection: 'row',
     alignItems: 'center',
    justifyContent: 'space-between',
    marginBottom: 5,
   },
  pwdStrengthLabel: {
    fontSize: 10.5,
    fontWeight: '600',
    color: '#64748B',
  },
  pwdStrengthVal: {
    fontSize: 11,
    fontWeight: '700',
  },
  pwdStrengthTrack: {
    width: '100%',
    height: 4,
    backgroundColor: '#E2E8F0',
    borderRadius: 2,
    overflow: 'hidden',
    marginBottom: 8,
  },
  pwdStrengthFill: {
    height: '100%',
    borderRadius: 2,
  },
  pwdRulesGrid: {
    gap: 4,
  },
  pwdRuleRow: {
     flexDirection: 'row',
     alignItems: 'center',
     gap: 5,
   },
  pwdRuleText: {
    fontSize: 10.5,
    color: '#64748B',
  },
  pwdRuleTextValid: {
    color: '#059669',
    fontWeight: '600',
  },
  btnAuth: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    paddingHorizontal: 8,
    paddingVertical: 5,
    borderRadius: 6,
    borderWidth: 1,
    borderColor: 'rgba(217, 119, 6, 0.35)',
    backgroundColor: '#FFFFFF',
  },
  btnAuthText: {
    fontSize: 11,
    fontWeight: '600',
    color: ACCENT_COLOR,
  },
  btnToggleAction: {
    paddingHorizontal: 10,
    paddingVertical: 5,
    borderRadius: 6,
    borderWidth: 1,
  },
  btnDeactivate: {
    backgroundColor: '#FFFFFF',
    borderColor: '#FECACA',
  },
  btnActivate: {
    backgroundColor: '#FFFFFF',
    borderColor: '#A7F3D0',
  },
  btnToggleText: {
     fontSize: 11,
    fontWeight: '600',
  },
  btnDeactivateText: {
    color: '#DC2626',
  },
  btnActivateText: {
    color: '#059669',
  },
  cardViewList: {
    padding: 12,
    gap: 10,
  },
  cardItem: {
    backgroundColor: '#FFFFFF',
    borderWidth: 1,
    borderColor: '#E2E8F0',
    borderRadius: 10,
    padding: 12,
  },
  cardItemSelected: {
    borderColor: ACCENT_COLOR,
    backgroundColor: '#FFFDF9',
   },
  cardItemHeader: {
     flexDirection: 'row',
     alignItems: 'center',
    marginBottom: 8,
  },
  cardDetailRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    marginTop: 5,
  },
  cardCredentialsStrip: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    backgroundColor: '#F8FAFC',
    borderRadius: 8,
    borderWidth: 1,
    borderColor: '#E2E8F0',
    paddingHorizontal: 10,
     paddingVertical: 7,
    marginTop: 10,
  },
  cardKeyInfo: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    flex: 1,
    marginRight: 8,
  },
  cardKeyLabel: {
    fontSize: 11,
    fontWeight: '600',
    color: '#64748B',
  },
  cardKeyUser: {
    fontSize: 11.5,
    fontFamily: Platform.OS === 'ios' ? 'Courier' : 'monospace',
    fontWeight: '700',
    color: '#0F172A',
    flexShrink: 1,
  },
  cardCopyBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    backgroundColor: '#FFFFFF',
    borderWidth: 1,
    borderColor: '#E2E8F0',
    borderRadius: 6,
    paddingHorizontal: 8,
    paddingVertical: 3.5,
  },
  cardCopyBtnText: {
    fontSize: 10.5,
    fontWeight: '600',
    color: '#64748B',
  },
  cardCopyBtnTextCopied: {
    color: '#059669',
    fontWeight: '700',
  },
  cardSwitchBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 8,
    paddingVertical: 10,
    paddingHorizontal: 12,
    borderRadius: 8,
    marginTop: 8,
    marginBottom: 4,
    borderWidth: 1,
  },
  cardSwitchBtnActive: {
    backgroundColor: '#ECFDF5',
    borderColor: '#A7F3D0',
  },
  cardSwitchBtnInactive: {
    backgroundColor: '#FAF0E4',
    borderColor: '#E8CFB8',
  },
  cardSwitchBtnText: {
    fontSize: 12.5,
    fontWeight: '700',
  },
  cardSwitchBtnTextActive: {
    color: '#059669',
  },
  cardSwitchBtnTextInactive: {
    color: '#C18553',
  },
  cardActionsRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    marginTop: 10,
  },
  cardBtnEdit: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
     gap: 5,
    paddingVertical: 7.5,
    borderRadius: 8,
    borderWidth: 1,
    borderColor: '#BFDBFE',
    backgroundColor: '#EFF6FF',
   },
  cardBtnEditText: {
     fontSize: 12,
     fontWeight: '700',
    color: '#2563EB',
   },
  cardBtnAuth: {
     flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 5,
    paddingVertical: 7.5,
    borderRadius: 8,
    borderWidth: 1,
    borderColor: 'rgba(217, 119, 6, 0.35)',
    backgroundColor: '#FFFBEB',
  },
  cardBtnAuthText: {
    fontSize: 12,
    fontWeight: '700',
    color: ACCENT_COLOR,
  },
  cardBtnToggle: {
    flex: 1.3,
    flexDirection: 'row',
    alignItems: 'center',
     justifyContent: 'center',
    gap: 5,
    paddingVertical: 7.5,
    borderRadius: 8,
    borderWidth: 1,
  },
  cardBtnDeactivate: {
    backgroundColor: '#FEF2F2',
    borderColor: '#FECACA',
  },
  cardBtnActivate: {
    backgroundColor: '#ECFDF5',
    borderColor: '#A7F3D0',
  },
  cardBtnToggleText: {
    fontSize: 12,
    fontWeight: '700',
   },
  cardBtnDeactivateText: {
    color: '#DC2626',
   },
  cardBtnActivateText: {
    color: '#059669',
  },
  cardBtnDelete: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 4,
    paddingVertical: 7.5,
    borderRadius: 8,
    borderWidth: 1,
    borderColor: '#FECACA',
    backgroundColor: '#FEF2F2',
  },
  cardBtnDeleteDisabled: {
    borderColor: '#E2E8F0',
    backgroundColor: '#F8FAFC',
    opacity: 0.5,
  },
  cardBtnDeleteText: {
    fontSize: 12,
    fontWeight: '700',
    color: '#DC2626',
  },
  cardBtnDeleteTextDisabled: {
    color: '#94A3B8',
  },
  cardCredentialRow: {
     flexDirection: 'row',
    alignItems: 'center',
     justifyContent: 'space-between',
    marginTop: 10,
    paddingTop: 8,
    borderTopWidth: 1,
    borderTopColor: '#F1F5F9',
  },
  scrollHintRow: {
    flexDirection: 'row',
     alignItems: 'center',
    justifyContent: 'center',
    gap: 6,
    marginTop: 6,
    paddingVertical: 4,
   },
  scrollHintText: {
    fontSize: 11,
    color: '#94A3B8',
  },
  modalBackdrop: {
    flex: 1,
    backgroundColor: 'rgba(15, 23, 42, 0.65)',
    justifyContent: 'center',
    padding: 16,
  },
  confirmCard: {
    backgroundColor: '#FFFFFF',
    borderRadius: 14,
    padding: 20,
    maxWidth: 440,
    width: '100%',
    alignSelf: 'center',
    borderWidth: 1,
    borderColor: '#E2E8F0',
  },
  confirmHeaderRow: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    gap: 12,
    marginBottom: 16,
  },
  confirmAlertIconWrap: {
    width: 38,
    height: 38,
    borderRadius: 10,
    backgroundColor: '#FEF2F2',
    alignItems: 'center',
    justifyContent: 'center',
  },
  confirmTitle: {
    fontSize: 15,
    fontWeight: '700',
    color: '#0F172A',
  },
  confirmSubtitle: {
    fontSize: 12,
    color: '#64748B',
    lineHeight: 17,
    marginTop: 4,
  },
  confirmActionsRow: {
    flexDirection: 'row',
    justifyContent: 'flex-end',
    gap: 10,
  },
  modalSecondaryBtn: {
    paddingHorizontal: 14,
    paddingVertical: 8,
    borderRadius: 8,
    borderWidth: 1,
    borderColor: '#CBD5E1',
    backgroundColor: '#FFFFFF',
  },
  modalSecondaryText: {
    fontSize: 12,
    fontWeight: '600',
    color: '#0F172A',
  },
  modalDangerBtn: {
    paddingHorizontal: 14,
    paddingVertical: 8,
    borderRadius: 8,
    backgroundColor: '#DC2626',
  },
  modalDangerText: {
    fontSize: 12,
    fontWeight: '700',
    color: '#FFFFFF',
  },
  modalPrimaryBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    paddingHorizontal: 14,
    paddingVertical: 8,
    borderRadius: 8,
    backgroundColor: ACCENT_COLOR,
  },
  modalPrimaryText: {
    fontSize: 12,
    fontWeight: '700',
    color: '#FFFFFF',
  },
  credentialsCard: {
    backgroundColor: '#FFFFFF',
    borderRadius: 14,
    padding: 20,
    maxWidth: 440,
    width: '100%',
    alignSelf: 'center',
    borderWidth: 1,
    borderColor: '#E2E8F0',
  },
  modalCardHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 12,
  },
  authBadgeIcon: {
    width: 32,
    height: 32,
    borderRadius: 8,
    backgroundColor: 'rgba(217, 119, 6, 0.12)',
    alignItems: 'center',
    justifyContent: 'center',
  },
  modalCardTitle: {
    fontSize: 15,
    fontWeight: '700',
    color: '#0F172A',
  },
  credentialsExplainer: {
    fontSize: 12,
    color: '#64748B',
    lineHeight: 17,
    marginBottom: 14,
  },
  credentialsDisplayBox: {
    backgroundColor: '#F8FAFC',
    borderWidth: 1,
    borderColor: '#E2E8F0',
    borderRadius: 10,
    padding: 14,
  },
  credFieldLabel: {
    fontSize: 10,
    fontWeight: '700',
    color: '#64748B',
    letterSpacing: 0.5,
  },
  credFieldValue: {
    fontSize: 14,
    fontWeight: '700',
    fontFamily: Platform.OS === 'ios' ? 'Courier' : 'monospace',
    color: '#0F172A',
    marginTop: 2,
  },
  modalFooterActions: {
    flexDirection: 'row',
    justifyContent: 'flex-end',
    gap: 10,
    marginTop: 16,
  },
  provisionModalCard: {
    backgroundColor: '#FFFFFF',
    borderRadius: 16,
    padding: 20,
    maxWidth: 520,
    width: '100%',
    alignSelf: 'center',
    borderWidth: 1,
    borderColor: '#E2E8F0',
  },
  errorAlertBanner: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    backgroundColor: '#FEF2F2',
    borderWidth: 1,
    borderColor: '#FECACA',
    padding: 10,
    borderRadius: 8,
    marginBottom: 12,
  },
  errorAlertText: {
    fontSize: 12,
    color: '#DC2626',
    flex: 1,
   },
   formGroup: {
     marginBottom: 12,
   },
  formRow: {
    flexDirection: 'row',
  },
  formLabel: {
    fontSize: 11.5,
     fontWeight: '600',
    color: '#0F172A',
     marginBottom: 4,
   },
  formInput: {
    backgroundColor: '#FFFFFF',
     borderWidth: 1,
    borderColor: '#CBD5E1',
    borderRadius: 8,
     paddingHorizontal: 12,
    paddingVertical: Platform.OS === 'ios' ? 9 : 7,
     fontSize: 13,
    color: '#0F172A',
  },
  authSectionBox: {
    backgroundColor: '#F8FAFC',
    borderWidth: 1,
    borderColor: '#E2E8F0',
    borderRadius: 10,
    padding: 12,
    marginTop: 6,
    marginBottom: 6,
   },
  authSectionHeader: {
     flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginBottom: 10,
   },
  authKeyBadge: {
    width: 24,
    height: 24,
    borderRadius: 6,
    backgroundColor: 'rgba(217, 119, 6, 0.12)',
     alignItems: 'center',
    justifyContent: 'center',
   },
  authSectionTitle: {
    fontSize: 12,
    fontWeight: '700',
    color: '#0F172A',
  },
  authSectionSub: {
    fontSize: 10,
    color: '#64748B',
    marginTop: 1,
  },
  autoGenBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    backgroundColor: '#FFFFFF',
    borderWidth: 1,
    borderColor: '#CBD5E1',
    paddingHorizontal: 8,
    paddingVertical: 4,
    borderRadius: 6,
  },
  autoGenBtnText: {
    fontSize: 10.5,
    fontWeight: '700',
    color: ACCENT_COLOR,
  },
  passwordWrapper: {
    position: 'relative',
    justifyContent: 'center',
  },
  eyeBtn: {
    position: 'absolute',
    right: 10,
    padding: 4,
   },
 });
