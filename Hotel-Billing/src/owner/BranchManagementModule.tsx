import React, { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { branchService } from '../services/branchService';
import { useRealTimeSync } from '../services/realTimeSyncService';
import { CafeBranch, CreateBranchRequest } from '../types';
import { useAuth } from '../context/AuthContext';
import { getActiveBusinessId } from '../services/cafeService';
import {
  GitBranch,
  Plus,
  MapPin,
  Phone,
  User as UserIcon,
  CheckCircle2,
  XCircle,
  X,
  Coffee,
  Building2,
  Search,
  AlertTriangle,
  RotateCcw,
  RefreshCw,
  KeyRound,
  Eye,
  EyeOff,
  Sparkles,
  Copy,
  Check,
  ShieldCheck,
  Edit3,
  ExternalLink,
  Trash2,
  Power,
  PowerOff,
} from 'lucide-react';
import { useCafeLanguage } from '../cafe/useCafeLanguage';
import './ownerStyles.css';

export interface PasswordRuleState {
  minLength: boolean;
  uppercase: boolean;
  lowercase: boolean;
  number: boolean;
  special: boolean;
  score: number;
  isValid: boolean;
  strengthLabel: 'Too Weak' | 'Weak' | 'Medium' | 'Strong' | 'Very Strong';
  strengthColor: string;
}

export const checkPasswordRules = (pwd: string): PasswordRuleState => {
  const minLength = (pwd || '').length >= 8;
  const uppercase = /[A-Z]/.test(pwd || '');
  const lowercase = /[a-z]/.test(pwd || '');
  const number = /[0-9]/.test(pwd || '');
  const special = /[!@#$%^&*()_+\-=[\]{};':"\\|,.<>/?]/.test(pwd || '');

  let score = 0;
  if (minLength) score++;
  if (uppercase) score++;
  if (lowercase) score++;
  if (number) score++;
  if (special) score++;

  let strengthLabel: PasswordRuleState['strengthLabel'] = 'Too Weak';
  let strengthColor = '#EF4444';

  if (score === 5) {
    strengthLabel = 'Very Strong';
    strengthColor = '#059669';
  } else if (score === 4) {
    strengthLabel = 'Strong';
    strengthColor = '#10B981';
  } else if (score === 3) {
    strengthLabel = 'Medium';
    strengthColor = '#F59E0B';
  } else if (score === 2) {
    strengthLabel = 'Weak';
    strengthColor = '#F97316';
  }

  return {
    minLength,
    uppercase,
    lowercase,
    number,
    special,
    score,
    isValid: score === 5,
    strengthLabel,
    strengthColor,
  };
};

export const generateCompliantPassword = (base = 'Cafe') => {
  const cleanBase = base.replace(/[^a-zA-Z]/g, '').slice(0, 4) || 'Cafe';
  const prefix = cleanBase.charAt(0).toUpperCase() + cleanBase.slice(1).toLowerCase();
  const specials = ['@', '#', '$', '!', '&', '*'];
  const special = specials[Math.floor(Math.random() * specials.length)];
  const num = Math.floor(100 + Math.random() * 900);
  const endings = ['X', 'Z', 'K', 'Q', 'W'];
  const ending = endings[Math.floor(Math.random() * endings.length)];
  return `${prefix}${special}${num}${ending}`;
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

  // Branch Name
  if (isSubmitted || touched.branchName) {
    if (!data.branchName || !data.branchName.trim()) {
      errors.branchName = 'Branch / Outlet Name is required';
    } else if (data.branchName.trim().length < 3) {
      errors.branchName = 'Branch / Outlet Name must be at least 3 characters long';
    } else if (!/^[a-zA-Z0-9\s&'.-]+$/.test(data.branchName.trim())) {
      errors.branchName = "Can only contain letters, numbers, spaces, and (& - . ')";
    }
  }

  // Contact Phone - live check when input has characters OR field touched/submitted
  const hasPhoneInput = Boolean(data.phone && data.phone.trim().length > 0);
  if (isSubmitted || touched.phone || hasPhoneInput) {
    if (!data.phone || !data.phone.trim()) {
      if (isSubmitted || touched.phone) {
        errors.phone = 'Contact Phone Number (10 digits) is required';
      }
    } else {
      const cleanPhone = data.phone.trim();
      if (cleanPhone.length < 10) {
        errors.phone = `Invalid phone number: 10 digits required (${cleanPhone.length}/10 entered)`;
      } else if (!/^\d{10}$/.test(cleanPhone)) {
        errors.phone = 'Contact Phone Number must contain digits only';
      } else if (!/^[6-9]\d{9}$/.test(cleanPhone)) {
        errors.phone = 'Must be a valid 10-digit mobile number starting with 6, 7, 8, or 9';
      }
    }
  }

  // Manager Name
  if (data.managerName && data.managerName.trim()) {
    if (!/^[a-zA-Z\s.]+$/.test(data.managerName.trim())) {
      errors.managerName = 'Must contain only letters (no numbers or special characters)';
    } else if (data.managerName.trim().length < 2) {
      errors.managerName = 'Must be at least 2 characters long';
    }
  }

  // City
  if (data.city && data.city.trim()) {
    if (!/^[a-zA-Z\s]+$/.test(data.city.trim())) {
      errors.city = 'Must contain only letters (no numbers or special characters)';
    }
  }

  // State
  if (data.state && data.state.trim()) {
    if (!/^[a-zA-Z\s]+$/.test(data.state.trim())) {
      errors.state = 'Must contain only letters (no numbers or special characters)';
    }
  }

  // Login ID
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

export const DUMMY_BRANCH_NAMES = [
  'FC Road Flagship Cafe',
  'Kothrud Roastery & Bistro',
  'Hinjewadi IT Express Counter',
];

export const getDefaultHQBranch = (
  biz?: { id?: number; name?: string } | null,
  usr?: { fullName?: string; phone?: string; username?: string; businessId?: number } | null
): CafeBranch => {
  const bId = biz?.id || usr?.businessId || getActiveBusinessId() || 1;
  return {
    id: bId === 1 ? 1 : bId * 100 + 1,
    businessId: bId,
    branchName: biz?.name ? `${biz.name} (HQ)` : 'Main Branch (HQ)',
    branchCode: 'HQ-01',
    address: 'Primary Location',
    city: 'Pune',
    state: 'Maharashtra',
    phone: usr?.phone || '9876543210',
    managerName: usr?.fullName || 'General Manager',
    status: 'ACTIVE',
    adminUsername: usr?.username || 'admin',
    adminPassword: '',
  };
};

const DEFAULT_CAFE_BRANCHES: CafeBranch[] = [
  getDefaultHQBranch(),
];

export const getDeletedBranchIdsKey = (bizId: number) => `ajalkar_cafe_deleted_branch_ids_biz_${bizId}`;
export const getTenantBranchesKey = (bizId: number) => `ajalkar_cafe_branches_biz_${bizId}`;

const getDeletedBranchIds = (bizId: number): number[] => {
  try {
    const raw = typeof window !== 'undefined'
      ? localStorage.getItem(getDeletedBranchIdsKey(bizId))
      : null;
    return raw ? JSON.parse(raw) : [];
  } catch {
    return [];
  }
};

const markBranchAsDeleted = (bizId: number, branchId: number) => {
  try {
    const existing = getDeletedBranchIds(bizId);
    if (!existing.includes(branchId)) {
      existing.push(branchId);
      localStorage.setItem(getDeletedBranchIdsKey(bizId), JSON.stringify(existing));
    }
  } catch {}
};

export const BranchManagementModule: React.FC = () => {
  const { business, user, setSelectedBranchId } = useAuth();
  const businessId = business?.id || getActiveBusinessId();
  const { tr, tDb } = useCafeLanguage();
  const navigate = useNavigate();

  const handleOpenBranch = (branch: CafeBranch) => {
    if (branch.status === 'INACTIVE') return;
    localStorage.setItem('ajalkar_selected_branch_id', String(branch.id));
    localStorage.setItem('ajalkar_branch_name', branch.branchName);
    setSelectedBranchId(branch.id);
    window.dispatchEvent(new CustomEvent('cafe_branch_changed', { detail: { branchId: branch.id } }));
    window.dispatchEvent(new Event('cafe_data_updated'));
    navigate('/cafe/dashboard');
  };

  const [branches, setBranches] = useState<CafeBranch[]>(() => {
    const deletedIds = getDeletedBranchIds(businessId);
    const tenantKey = getTenantBranchesKey(businessId);
    const raw = typeof window !== 'undefined' ? localStorage.getItem(tenantKey) : null;
    if (raw) {
      try {
        const parsed = JSON.parse(raw);
        if (Array.isArray(parsed) && parsed.length > 0) {
          const clean = parsed.filter(
            (b: CafeBranch) =>
              (b.businessId === businessId || (!b.businessId && businessId === 1)) &&
              !DUMMY_BRANCH_NAMES.includes(b.branchName) &&
              !deletedIds.includes(b.id)
          );
          if (clean.length > 0) return clean;
        }
      } catch {}
    }
    return [getDefaultHQBranch(business, user)];
  });
  const [loading, setLoading] = useState(false);
  const [searchQuery, setSearchQuery] = useState('');
  const [accentColor, setAccentColor] = useState<string>('#C18553');

  // Modal State for New Branch
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [saving, setSaving] = useState(false);
  const [errorMsg, setErrorMsg] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [copiedId, setCopiedId] = useState<number | null>(null);
  const [viewCredentialsBranch, setViewCredentialsBranch] = useState<CafeBranch | null>(null);

  // Edit Branch Modal State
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
  const [showEditPassword, setShowEditPassword] = useState(false);
  const [editErrorMsg, setEditErrorMsg] = useState('');

  // Safety Confirmation Modal for Deactivation
  const [branchToDeactivate, setBranchToDeactivate] = useState<CafeBranch | null>(null);

  // Safety Confirmation Modal for Deletion
  const [branchToDelete, setBranchToDelete] = useState<CafeBranch | null>(null);
  const [deleteErrorMsg, setDeleteErrorMsg] = useState('');
  const [deleting, setDeleting] = useState(false);
  const [deleteSuccessMsg, setDeleteSuccessMsg] = useState('');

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

  const handleAutoSuggestCredentials = () => {
    const raw = (form.branchCode || form.branchName || 'branch')
      .toLowerCase()
      .replace(/[^a-z0-9]/g, '')
      .substring(0, 12);
    const suggestedUsername = `${raw || 'cafe'}_admin`;
    const suggestedPassword = generateCompliantPassword(form.branchCode || form.branchName || 'Cafe');

    setForm((prev) => ({
      ...prev,
      adminUsername: suggestedUsername,
      adminPassword: suggestedPassword,
    }));
  };

  const handleOpenEdit = (branch: CafeBranch) => {
    setEditingBranch(branch);
    setEditErrorMsg('');
    setEditTouched({});
    setIsEditSubmitted(false);
    setShowEditPassword(false);
    setEditForm({
      branchName: branch.branchName,
      branchCode: branch.branchCode || '',
      address: branch.address || '',
      city: branch.city || 'Pune',
      state: branch.state || 'Maharashtra',
      phone: branch.phone || '',
      managerName: branch.managerName || '',
      adminUsername: branch.adminUsername || '',
      adminPassword: '',
    });
  };

  const handleCopyCredentials = (b: CafeBranch) => {
    const username = b.adminUsername || (b.branchCode ? `${b.branchCode.toLowerCase()}_admin` : 'admin');
    const password = b.adminPassword || 'Branch@123';
    const text = `Branch Outlet: ${b.branchName}\nBranch Login ID: ${username}\nBranch Password: ${password}\nAuthority: POS Billing & Outlet Counter Access`;
    navigator.clipboard?.writeText(text);
    setCopiedId(b.id);
    setTimeout(() => setCopiedId(null), 2500);
  };

  const loadBranches = async (silent = false) => {
    try {
      if (!silent) setLoading(true);
      const deletedIds = getDeletedBranchIds(businessId);
      const tenantKey = getTenantBranchesKey(businessId);
      const raw = localStorage.getItem(tenantKey);
      let localBranches: CafeBranch[] = [];
      if (raw) {
        try {
          const parsed = JSON.parse(raw);
          if (Array.isArray(parsed)) {
            localBranches = parsed.filter(
              (b: CafeBranch) =>
                (b.businessId === businessId || (!b.businessId && businessId === 1)) &&
                !DUMMY_BRANCH_NAMES.includes(b.branchName) &&
                !deletedIds.includes(b.id)
            );
          }
        } catch {}
      }

      let apiBranches: CafeBranch[] = [];
      try {
        const res = await branchService.getBranches(businessId);
        if (res?.data && Array.isArray(res.data)) {
          apiBranches = res.data.filter(
            (b: CafeBranch) =>
              (b.businessId === businessId || (!b.businessId && businessId === 1)) &&
              !deletedIds.includes(b.id)
          );
        }
      } catch (err: any) {
        console.warn('Backend branch list API unavailable, utilizing local storage:', err);
      }

      if (apiBranches.length > 0) {
        // Enrich API branches with credentials from local cache if available
        const merged: CafeBranch[] = apiBranches
          .filter((apiB) => !deletedIds.includes(apiB.id))
          .map((apiB) => {
            const matched = localBranches.find(
              (lb) =>
                lb.id === apiB.id ||
                (lb.branchCode && lb.branchCode === apiB.branchCode) ||
                (lb.branchName?.trim().toLowerCase() === apiB.branchName?.trim().toLowerCase())
            );
            return {
              ...apiB,
              businessId,
              adminUsername: apiB.adminUsername || matched?.adminUsername || undefined,
              adminPassword: apiB.adminPassword || matched?.adminPassword || undefined,
            };
          });

        setBranches(merged);
        localStorage.setItem(tenantKey, JSON.stringify(merged));
      } else {
        const fallback = localBranches.length > 0 ? localBranches.filter((b) => !deletedIds.includes(b.id)) : [getDefaultHQBranch(business, user)];
        setBranches(fallback);
        localStorage.setItem(tenantKey, JSON.stringify(fallback));
      }
    } catch (err: any) {
      console.warn('Error in loadBranches:', err);
      const deletedIds = getDeletedBranchIds(businessId);
      const tenantKey = getTenantBranchesKey(businessId);
      const raw = localStorage.getItem(tenantKey);
      if (raw) {
        try {
          const parsed = JSON.parse(raw);
          const clean = Array.isArray(parsed)
            ? parsed.filter(
                (b: CafeBranch) =>
                  (b.businessId === businessId || (!b.businessId && businessId === 1)) &&
                  !DUMMY_BRANCH_NAMES.includes(b.branchName) &&
                  !deletedIds.includes(b.id)
              )
            : [];
          const res = clean.length > 0 ? clean : [getDefaultHQBranch(business, user)];
          setBranches(res);
          localStorage.setItem(tenantKey, JSON.stringify(res));
        } catch {
          const res = [getDefaultHQBranch(business, user)];
          setBranches(res);
          localStorage.setItem(tenantKey, JSON.stringify(res));
        }
      } else {
        const res = [getDefaultHQBranch(business, user)];
        setBranches(res);
        localStorage.setItem(tenantKey, JSON.stringify(res));
      }
    } finally {
      if (!silent) setLoading(false);
    }
  };

  useEffect(() => {
    loadBranches(false);

    const rawTheme = localStorage.getItem('ajalkar_owner_theme');
    if (rawTheme) {
      try {
        const parsed = JSON.parse(rawTheme);
        if (parsed.accentColor) setAccentColor(parsed.accentColor);
      } catch {}
    }
  }, [businessId]);

  useRealTimeSync(
    ['BRANCH_UPDATED', 'BRANCH_STATUS_CHANGED', 'TABLE_UPDATED', 'BILL_CREATED', 'PAYMENT_RECORDED'],
    () => {
      loadBranches(true);
    }
  );

  // Handle escape key to dismiss open modals
  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        if (isModalOpen) setIsModalOpen(false);
        if (editingBranch) setEditingBranch(null);
        if (branchToDeactivate) setBranchToDeactivate(null);
        if (branchToDelete) setBranchToDelete(null);
        if (viewCredentialsBranch) setViewCredentialsBranch(null);
      }
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [isModalOpen, editingBranch, branchToDeactivate, branchToDelete, viewCredentialsBranch]);

  // Request status toggle (with safety confirmation for deactivation)
  const handleActionClick = (branch: CafeBranch) => {
    if (branch.status === 'ACTIVE') {
      // Prompt safety modal before deactivating
      setBranchToDeactivate(branch);
    } else {
      // Direct activation
      executeToggleStatus(branch.id, 'INACTIVE');
    }
  };

  const executeToggleStatus = async (branchId: number, currentStatus: string) => {
    const newStatus = currentStatus === 'ACTIVE' ? 'INACTIVE' : 'ACTIVE';
    const targetB = branches.find((b) => b.id === branchId);
    try {
      await branchService.toggleBranchStatus(branchId, newStatus, businessId);
    } catch (err: any) {
      console.warn('Backend toggle failed, saving locally', err);
    }

    setBranches((prev) => {
      const updated = prev.map((b) => (b.id === branchId ? { ...b, status: newStatus as any } : b));
      localStorage.setItem(getTenantBranchesKey(businessId), JSON.stringify(updated));
      return updated;
    });

    if (newStatus === 'INACTIVE') {
      try {
        const bc = new BroadcastChannel('ajalkar_branch_events');
        bc.postMessage({
          type: 'BRANCH_DEACTIVATED',
          branchId,
          branchName: targetB?.branchName || '',
          timestamp: Date.now(),
        });
        bc.close();
      } catch {}

      try {
        localStorage.setItem(
          'ajalkar_branch_deactivated',
          JSON.stringify({
            branchId,
            branchName: targetB?.branchName || '',
            timestamp: Date.now(),
          })
        );
      } catch {}
    }

    setBranchToDeactivate(null);
  };

  const handleDeleteClick = (branch: CafeBranch) => {
    setDeleteErrorMsg('');
    if (branch.id === 1 || branch.branchCode === 'HQ-01') {
      alert('The primary headquarters branch (HQ-01) cannot be deleted. You can edit its details or deactivate it.');
      return;
    }
    if (branches.length <= 1) {
      alert('Cannot delete the only remaining branch. At least one branch must remain configured.');
      return;
    }
    setBranchToDelete(branch);
  };

  const executeDeleteBranch = async () => {
    if (!branchToDelete) return;
    try {
      setDeleting(true);
      setDeleteErrorMsg('');

      // 1. Immediately mark in tombstones so no auto-sync or refresh can ever revive it
      markBranchAsDeleted(businessId, branchToDelete.id);

      // 2. Call backend delete API
      try {
        await branchService.deleteBranch(branchToDelete.id, businessId);
      } catch (err: any) {
        console.warn('Backend branch delete failed or unavailable, deleting locally:', err);
      }

      // 3. Immediately clean up local storage tenant key
      try {
        const tenantKey = getTenantBranchesKey(businessId);
        const rawTenant = localStorage.getItem(tenantKey);
        if (rawTenant) {
          const parsed = JSON.parse(rawTenant);
          if (Array.isArray(parsed)) {
            const cleaned = parsed.filter((b: any) => b.id !== branchToDelete.id);
            localStorage.setItem(tenantKey, JSON.stringify(cleaned));
          }
        }
      } catch {}

      setBranches((prev) => {
        const updated = prev.filter((b) => b.id !== branchToDelete.id);
        localStorage.setItem(getTenantBranchesKey(businessId), JSON.stringify(updated));
        return updated;
      });

      try {
        const bc = new BroadcastChannel('ajalkar_branch_events');
        bc.postMessage({
          type: 'BRANCH_DELETED',
          branchId: branchToDelete.id,
          branchName: branchToDelete.branchName,
          timestamp: Date.now(),
        });
        bc.close();
      } catch {}

      try {
        localStorage.setItem(
          'ajalkar_branch_deleted',
          JSON.stringify({
            branchId: branchToDelete.id,
            branchName: branchToDelete.branchName,
            timestamp: Date.now(),
          })
        );
      } catch {}

      window.dispatchEvent(new Event('cafe_data_updated'));

      setDeleteSuccessMsg(`Branch "${branchToDelete.branchName}" was deleted successfully.`);
      setTimeout(() => setDeleteSuccessMsg(''), 4000);
      setBranchToDelete(null);
    } catch (err: any) {
      const msg = err.response?.data?.message || err.message || 'Failed to delete branch.';
      setDeleteErrorMsg(msg);
    } finally {
      setDeleting(false);
    }
  };

  const handleUpdateBranch = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!editingBranch) return;
    setIsEditSubmitted(true);
    setEditTouched({
      branchName: true,
      phone: true,
      managerName: true,
      city: true,
      state: true,
      adminUsername: true,
      adminPassword: true,
    });
    setEditErrorMsg('');

    const valErr = validateBranchForm(editForm);
    if (valErr) {
      setEditErrorMsg(valErr);
      return;
    }

    if (editForm.adminPassword && editForm.adminPassword.trim()) {
      const pwdRules = checkPasswordRules(editForm.adminPassword.trim());
      if (!pwdRules.isValid) {
        setEditErrorMsg('New password must satisfy all security rules: minimum 8 characters, at least 1 uppercase letter, 1 lowercase letter, 1 number, and 1 special symbol (!@#$%^&*).');
        return;
      }
    }

    try {
      setSaving(true);
      const assignedPassword = editForm.adminPassword?.trim() || editingBranch.adminPassword || 'Password@123';
      const assignedUsername = editForm.adminUsername?.trim() || editingBranch.adminUsername || `${(editForm.branchCode || 'branch').toLowerCase().replace(/[^a-z0-9]/g, '')}_admin`;

      const payload: CreateBranchRequest = {
        ...editForm,
        adminUsername: assignedUsername,
        adminPassword: assignedPassword,
      };

      try {
        await branchService.updateBranch(editingBranch.id, payload, businessId);
      } catch (apiErr) {
        console.warn('Backend update failed, saving locally', apiErr);
      }

      setBranches((prev) => {
        const updated = prev.map((b) => {
          if (b.id === editingBranch.id) {
            return {
              ...b,
              branchName: editForm.branchName.trim(),
              branchCode: editForm.branchCode?.trim() || b.branchCode,
              address: editForm.address,
              city: editForm.city,
              state: editForm.state,
              phone: editForm.phone,
              managerName: editForm.managerName,
              adminUsername: assignedUsername,
              adminPassword: assignedPassword,
            };
          }
          return b;
        });
        localStorage.setItem(getTenantBranchesKey(businessId), JSON.stringify(updated));
        return updated;
      });

      setEditingBranch(null);
    } catch (err: any) {
      setEditErrorMsg(err?.message || 'Failed to update branch details');
    } finally {
      setSaving(false);
    }
  };

  const handleCreateBranch = async (e: React.FormEvent) => {
    e.preventDefault();
    setIsSubmitted(true);
    setTouched({
      branchName: true,
      phone: true,
      managerName: true,
      city: true,
      state: true,
      adminUsername: true,
      adminPassword: true,
    });
    setErrorMsg('');

    const valErr = validateBranchForm(form);
    if (valErr) {
      setErrorMsg(valErr);
      return;
    }
    const pwdRules = checkPasswordRules(form.adminPassword || '');
    if (!pwdRules.isValid) {
      setErrorMsg('Initial Branch Password must satisfy all security rules: minimum 8 characters, at least 1 uppercase letter, 1 lowercase letter, 1 number, and 1 special symbol (!@#$%^&*).');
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

    try {
      setSaving(true);
      let createdBranch: CafeBranch | null = null;
      try {
        const res = await branchService.createBranch(businessId, payload);
        if (res?.data) {
          createdBranch = res.data;
        }
      } catch (apiErr) {
        console.warn('Backend create failed, saving to local state', apiErr);
      }

      if (!createdBranch) {
        const nextId = branches.length > 0 ? Math.max(...branches.map((b) => b.id)) + 1 : 1;
        createdBranch = {
          id: nextId,
          businessId,
          branchName: form.branchName.trim(),
          branchCode: form.branchCode?.trim() || `CAFE-${form.city.toUpperCase().substring(0, 3)}-0${nextId}`,
          address: form.address,
          city: form.city,
          state: form.state,
          phone: form.phone,
          managerName: form.managerName || 'Assigned Manager',
          status: 'ACTIVE',
          adminUsername: assignedUsername,
          adminPassword: assignedPassword,
        };
      } else {
        if (!createdBranch.adminUsername) createdBranch.adminUsername = assignedUsername;
        if (!createdBranch.adminPassword) createdBranch.adminPassword = assignedPassword;
      }

      setBranches((prev) => {
        const filtered = prev.filter(
          (b) => b.id !== createdBranch!.id && b.branchName.trim().toLowerCase() !== createdBranch!.branchName.trim().toLowerCase()
        );
        const updated = [...filtered, createdBranch!];
        localStorage.setItem(getTenantBranchesKey(businessId), JSON.stringify(updated));
        window.dispatchEvent(new Event('cafe_data_updated'));
        window.dispatchEvent(new CustomEvent('cafe_branch_created', { detail: createdBranch }));
        return updated;
      });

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
    } catch (err: any) {
      setErrorMsg(err?.message || 'Failed to save branch');
    } finally {
      setSaving(false);
    }
  };

  const filteredBranches = branches.filter((b) => {
    const q = searchQuery.toLowerCase();
    return (
      b.branchName.toLowerCase().includes(q) ||
      (b.city && b.city.toLowerCase().includes(q)) ||
      (b.branchCode && b.branchCode.toLowerCase().includes(q)) ||
      (b.managerName && b.managerName.toLowerCase().includes(q))
    );
  });

  const createPwdRules = checkPasswordRules(form.adminPassword || '');
  const editPwdRules = checkPasswordRules(editForm.adminPassword || '');

  return (
    <div className="owner-container">
      {/* Header */}
      <div className="owner-header">
        <div className="owner-title-group">
          <div className="owner-icon-badge" style={{ backgroundColor: `${accentColor}18`, borderColor: `${accentColor}40`, color: accentColor }}>
            <GitBranch size={22} />
          </div>
          <div>
            <h1>Branch Management</h1>
            <p>Create, configure, and monitor your multiple cafe outlets and franchise locations</p>
          </div>
        </div>

        <div style={{ display: 'flex', alignItems: 'center', gap: '10px' }}>
          <button
            type="button"
            onClick={() => loadBranches(false)}
            className="btn-owner-secondary"
            title="Refresh branches list"
            aria-label="Refresh branches list"
            disabled={loading}
            style={{
              width: '38px',
              height: '38px',
              padding: 0,
              display: 'inline-flex',
              alignItems: 'center',
              justifyContent: 'center',
              borderRadius: '9px',
            }}
          >
            <RefreshCw size={16} className={loading ? 'animate-spin' : ''} />
          </button>
          <button
            onClick={() => {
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
            setTouched({});
            setIsSubmitted(false);
            setErrorMsg('');
            setShowPassword(false);
            setIsModalOpen(true);
          }}
          className="btn-owner-primary"
          style={{
            background: `linear-gradient(135deg, ${accentColor} 0%, #18181B 100%)`,
            boxShadow: `0 2px 8px ${accentColor}40`,
          }}
        >
          <Plus size={16} />
          <span>{tr('Add New Branch')}</span>
        </button>
        </div>
      </div>

      {deleteSuccessMsg && (
        <div style={{
          marginBottom: '16px',
          padding: '12px 18px',
          borderRadius: '10px',
          background: '#ECFDF5',
          border: '1px solid #A7F3D0',
          color: '#065F46',
          fontSize: '0.85rem',
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'space-between',
        }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
            <CheckCircle2 size={16} color="#059669" />
            <span>{deleteSuccessMsg}</span>
          </div>
          <button
            onClick={() => setDeleteSuccessMsg('')}
            style={{ background: 'none', border: 'none', cursor: 'pointer', color: '#059669', display: 'flex', alignItems: 'center' }}
            title="Dismiss"
          >
            <X size={14} />
          </button>
        </div>
      )}

      {/* Search & Filter Toolbar with Instant Clear Icon */}
      <div className="owner-panel" style={{ padding: '14px 18px', marginBottom: '24px' }}>
        <div style={{ display: 'flex', alignItems: 'center', gap: '10px', position: 'relative' }}>
          <Search size={18} color="#94A3B8" />
          <input
            type="text"
            placeholder={tr('Search records...')}
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            style={{
              flex: 1,
              border: 'none',
              outline: 'none',
              fontSize: '0.88rem',
              color: 'var(--owner-text-primary, #0F172A)',
              background: 'transparent',
              fontFamily: 'inherit',
              paddingRight: searchQuery ? '30px' : '0',
            }}
          />
          {searchQuery && (
            <button
              type="button"
              onClick={() => setSearchQuery('')}
              style={{
                position: 'absolute',
                right: '4px',
                background: 'none',
                border: 'none',
                color: '#94A3B8',
                cursor: 'pointer',
                padding: '4px',
                borderRadius: '50%',
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'center',
              }}
              title="Clear search"
            >
              <X size={16} />
            </button>
          )}
        </div>
      </div>

      {/* Branches Table */}
      <div className="owner-panel">
        <div className="owner-panel-header">
          <h3 className="owner-panel-title">Active Cafe Outlets ({filteredBranches.length})</h3>
          <span style={{ fontSize: '0.78rem', color: '#64748B' }}>{tr('Real-Time Synchronized')}</span>
        </div>

        <div className="owner-table-wrapper">
          <table className="owner-table" style={{ width: '100%', minWidth: '700px' }}>
            <thead>
              <tr>
                <th style={{ width: '25%' }}>{tr('Branch Outlet')}</th>
                <th style={{ width: '20%' }}>{tr('Code & Location')}</th>
                <th style={{ width: '13%' }}>{tr('Phone')}</th>
                <th style={{ width: '20%' }}>{tr('Branch Manager')}</th>
                <th style={{ width: '8%' }}>{tr('Status')}</th>
                <th style={{ minWidth: '190px', textAlign: 'right', paddingRight: '16px' }}>{tr('Actions')}</th>
              </tr>
            </thead>
            <tbody>
              {loading ? (
                <tr>
                  <td colSpan={6} style={{ textAlign: 'center', padding: '36px', color: '#64748B' }}>
                    Loading cafe branches from central database...
                  </td>
                </tr>
              ) : filteredBranches.length === 0 ? (
                <tr>
                  <td colSpan={6} style={{ textAlign: 'center', padding: '40px 20px' }}>
                    <div style={{ display: 'flex', flexDirection: 'column', alignItems: 'center', gap: '8px' }}>
                      <Coffee size={32} color="#CBD5E1" />
                      <div style={{ fontSize: '0.90rem', fontWeight: 650, color: '#334155' }}>
                        No cafe branches match "{searchQuery}"
                      </div>
                      <div style={{ fontSize: '0.78rem', color: '#94A3B8' }}>
                        Try checking the spelling or clear the filter to view all branches.
                      </div>
                      <button
                        onClick={() => setSearchQuery('')}
                        className="btn-owner-secondary"
                        style={{ marginTop: '8px', fontSize: '0.78rem', padding: '5px 12px' }}
                      >
                        <RotateCcw size={12} />
                        <span>{tr('Reset')}</span>
                      </button>
                    </div>
                  </td>
                </tr>
              ) : (
                filteredBranches.map((b) => (
                  <tr key={b.id}>
                    <td>
                      <div
                        onClick={() => b.status !== 'INACTIVE' && handleOpenBranch(b)}
                        style={{
                          display: 'flex',
                          alignItems: 'center',
                          gap: '10px',
                          cursor: b.status === 'INACTIVE' ? 'not-allowed' : 'pointer',
                        }}
                        title={b.status === 'INACTIVE' ? 'Outlet is deactivated' : `Click to open ${b.branchName} POS counter & overview`}
                      >
                        <div
                          style={{
                            width: '34px',
                            height: '34px',
                            borderRadius: '8px',
                            background: `${accentColor}18`,
                            display: 'flex',
                            alignItems: 'center',
                            justifyContent: 'center',
                            color: accentColor,
                            flexShrink: 0,
                          }}
                        >
                          <Coffee size={18} />
                        </div>
                        <div style={{ minWidth: 0 }}>
                          <div
                            style={{
                              fontWeight: 650,
                              color: 'var(--owner-text-primary, #0F172A)',
                              fontSize: '0.92rem',
                              whiteSpace: 'nowrap',
                              overflow: 'hidden',
                              textOverflow: 'ellipsis',
                              display: 'flex',
                              alignItems: 'center',
                              gap: '6px',
                            }}
                          >
                            <span>{b.branchName}</span>
                            <span style={{ fontSize: '0.72rem', color: accentColor, fontWeight: 600 }}>
                              (Open POS &rarr;)
                            </span>
                          </div>
                          <div style={{ fontSize: '0.74rem', color: '#64748B' }}>
                            Code: {b.branchCode || `CAFE-${b.id}`}
                          </div>
                        </div>
                      </div>
                    </td>
                    <td>
                      <div style={{ display: 'flex', alignItems: 'center', gap: '5px', fontSize: '0.84rem' }}>
                        <MapPin size={14} color="#64748B" style={{ flexShrink: 0 }} />
                        <span>{b.city || 'Pune'}, {b.state || 'Maharashtra'}</span>
                      </div>
                      {b.address && (
                        <div style={{ fontSize: '0.74rem', color: '#94A3B8', marginTop: '2px', maxWidth: '240px', overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }} title={b.address}>
                          {b.address}
                        </div>
                      )}
                    </td>
                    <td>
                      <div style={{ display: 'flex', alignItems: 'center', gap: '5px', fontSize: '0.84rem' }}>
                        <Phone size={14} color="#64748B" style={{ flexShrink: 0 }} />
                        <span>{b.phone || '—'}</span>
                      </div>
                    </td>
                    <td>
                      <div style={{ display: 'flex', alignItems: 'center', gap: '5px', fontSize: '0.84rem' }}>
                        <UserIcon size={14} color="#64748B" style={{ flexShrink: 0 }} />
                        <span style={{ fontWeight: 600, color: 'var(--owner-text-primary, #0F172A)' }}>
                          {b.managerName || 'Assigned Manager'}
                        </span>
                      </div>
                      <div style={{ display: 'flex', alignItems: 'center', gap: '6px', marginTop: '4px' }}>
                        <button
                          type="button"
                          onClick={() => setViewCredentialsBranch(b)}
                          style={{
                            display: 'inline-flex',
                            alignItems: 'center',
                            gap: '4px',
                            background: 'var(--owner-bg-subtle, #F1F5F9)',
                            border: '1px solid var(--owner-border-subtle, #E2E8F0)',
                            borderRadius: '5px',
                            padding: '1px 6px',
                            fontSize: '0.72rem',
                            color: 'var(--owner-text-primary, #0F172A)',
                            cursor: 'pointer',
                          }}
                          title="Click to view full login authority & credentials"
                        >
                          <KeyRound size={11} color={accentColor} />
                          <span style={{ fontFamily: 'monospace', fontWeight: 650 }}>
                            {b.adminUsername || `${(b.branchCode || 'branch').toLowerCase().replace(/[^a-z0-9]/g, '')}_admin`}
                          </span>
                        </button>
                        <button
                          type="button"
                          onClick={() => handleCopyCredentials(b)}
                          style={{
                            background: 'none',
                            border: 'none',
                            color: copiedId === b.id ? '#059669' : '#94A3B8',
                            cursor: 'pointer',
                            padding: '2px',
                            display: 'flex',
                            alignItems: 'center',
                          }}
                          title="Copy login credentials"
                        >
                          {copiedId === b.id ? <Check size={12} /> : <Copy size={12} />}
                        </button>
                      </div>
                    </td>
                    <td>
                      <span className={`status-pill ${b.status?.toLowerCase() === 'active' ? 'active' : 'inactive'}`}>
                        {b.status === 'ACTIVE' ? <CheckCircle2 size={12} /> : <XCircle size={12} />}
                        {b.status || 'ACTIVE'}
                      </span>
                    </td>
                    <td style={{ textAlign: 'right', paddingRight: '16px' }}>
                      <div style={{ display: 'inline-flex', alignItems: 'center', justifyContent: 'flex-end', gap: '6px' }}>
                        {/* 1. Open Branch POS / Overview */}
                        <button
                          type="button"
                          onClick={() => handleOpenBranch(b)}
                          style={{
                            width: '32px',
                            height: '32px',
                            borderRadius: '8px',
                            background: accentColor,
                            color: '#FFFFFF',
                            border: `1px solid ${accentColor}`,
                            display: 'inline-flex',
                            alignItems: 'center',
                            justifyContent: 'center',
                            cursor: b.status === 'INACTIVE' ? 'not-allowed' : 'pointer',
                            opacity: b.status === 'INACTIVE' ? 0.45 : 1,
                            transition: 'all 0.15s ease',
                            boxShadow: b.status === 'INACTIVE' ? 'none' : '0 1px 3px rgba(0,0,0,0.12)',
                          }}
                          disabled={b.status === 'INACTIVE'}
                          title={b.status === 'INACTIVE' ? 'Outlet is deactivated' : `Open ${b.branchName} Cafe Dashboard`}
                          aria-label="Open Outlet"
                          onMouseEnter={(e) => {
                            if (b.status !== 'INACTIVE') {
                              e.currentTarget.style.transform = 'translateY(-1px)';
                              e.currentTarget.style.boxShadow = '0 3px 6px rgba(0,0,0,0.18)';
                            }
                          }}
                          onMouseLeave={(e) => {
                            if (b.status !== 'INACTIVE') {
                              e.currentTarget.style.transform = 'none';
                              e.currentTarget.style.boxShadow = '0 1px 3px rgba(0,0,0,0.12)';
                            }
                          }}
                        >
                          <ExternalLink size={15} />
                        </button>

                        {/* 2. Inspect Credentials & Auth */}
                        <button
                          type="button"
                          onClick={() => setViewCredentialsBranch(b)}
                          style={{
                            width: '32px',
                            height: '32px',
                            borderRadius: '8px',
                            background: '#FFFBEB',
                            border: '1px solid #FDE68A',
                            color: '#D97706',
                            display: 'inline-flex',
                            alignItems: 'center',
                            justifyContent: 'center',
                            cursor: 'pointer',
                            transition: 'all 0.15s ease',
                          }}
                          title="View login credentials & authority"
                          aria-label="View Credentials"
                          onMouseEnter={(e) => {
                            e.currentTarget.style.transform = 'translateY(-1px)';
                            e.currentTarget.style.background = '#FEF3C7';
                            e.currentTarget.style.borderColor = '#FCD34D';
                          }}
                          onMouseLeave={(e) => {
                            e.currentTarget.style.transform = 'none';
                            e.currentTarget.style.background = '#FFFBEB';
                            e.currentTarget.style.borderColor = '#FDE68A';
                          }}
                        >
                          <ShieldCheck size={15} />
                        </button>

                        {/* 3. Edit Outlet Details */}
                        <button
                          type="button"
                          onClick={() => handleOpenEdit(b)}
                          style={{
                            width: '32px',
                            height: '32px',
                            borderRadius: '8px',
                            background: '#EFF6FF',
                            border: '1px solid #BFDBFE',
                            color: '#2563EB',
                            display: 'inline-flex',
                            alignItems: 'center',
                            justifyContent: 'center',
                            cursor: 'pointer',
                            transition: 'all 0.15s ease',
                          }}
                          title="Edit outlet details & credentials"
                          aria-label="Edit Outlet"
                          onMouseEnter={(e) => {
                            e.currentTarget.style.transform = 'translateY(-1px)';
                            e.currentTarget.style.background = '#DBEAFE';
                            e.currentTarget.style.borderColor = '#93C5FD';
                          }}
                          onMouseLeave={(e) => {
                            e.currentTarget.style.transform = 'none';
                            e.currentTarget.style.background = '#EFF6FF';
                            e.currentTarget.style.borderColor = '#BFDBFE';
                          }}
                        >
                          <Edit3 size={15} />
                        </button>

                        {/* 4. Deactivate / Activate */}
                        <button
                          type="button"
                          onClick={() => handleActionClick(b)}
                          style={{
                            width: '32px',
                            height: '32px',
                            borderRadius: '8px',
                            background: b.status === 'ACTIVE' ? '#FEF2F2' : '#ECFDF5',
                            border: b.status === 'ACTIVE' ? '1px solid #FECACA' : '1px solid #A7F3D0',
                            color: b.status === 'ACTIVE' ? '#DC2626' : '#059669',
                            display: 'inline-flex',
                            alignItems: 'center',
                            justifyContent: 'center',
                            cursor: 'pointer',
                            transition: 'all 0.15s ease',
                          }}
                          title={b.status === 'ACTIVE' ? 'Deactivate outlet' : 'Activate outlet'}
                          aria-label={b.status === 'ACTIVE' ? 'Deactivate outlet' : 'Activate outlet'}
                          onMouseEnter={(e) => {
                            e.currentTarget.style.transform = 'translateY(-1px)';
                            e.currentTarget.style.background = b.status === 'ACTIVE' ? '#FEE2E2' : '#D1FAE5';
                            e.currentTarget.style.borderColor = b.status === 'ACTIVE' ? '#FCA5A5' : '#6EE7B7';
                          }}
                          onMouseLeave={(e) => {
                            e.currentTarget.style.transform = 'none';
                            e.currentTarget.style.background = b.status === 'ACTIVE' ? '#FEF2F2' : '#ECFDF5';
                            e.currentTarget.style.borderColor = b.status === 'ACTIVE' ? '#FECACA' : '#A7F3D0';
                          }}
                        >
                          {b.status === 'ACTIVE' ? <PowerOff size={15} /> : <Power size={15} />}
                        </button>

                        {/* 5. Delete Outlet */}
                        <button
                          type="button"
                          onClick={() => handleDeleteClick(b)}
                          style={{
                            width: '32px',
                            height: '32px',
                            borderRadius: '8px',
                            background: (b.id === 1 || b.branchCode === 'HQ-01') ? '#F8FAFC' : '#FEF2F2',
                            border: (b.id === 1 || b.branchCode === 'HQ-01') ? '1px solid #E2E8F0' : '1px solid #FECACA',
                            color: (b.id === 1 || b.branchCode === 'HQ-01') ? '#CBD5E1' : '#DC2626',
                            display: 'inline-flex',
                            alignItems: 'center',
                            justifyContent: 'center',
                            cursor: (b.id === 1 || b.branchCode === 'HQ-01') ? 'not-allowed' : 'pointer',
                            transition: 'all 0.15s ease',
                            opacity: (b.id === 1 || b.branchCode === 'HQ-01') ? 0.6 : 1,
                          }}
                          disabled={b.id === 1 || b.branchCode === 'HQ-01'}
                          title={(b.id === 1 || b.branchCode === 'HQ-01') ? 'Primary HQ branch cannot be deleted' : 'Delete branch outlet'}
                          aria-label="Delete Outlet"
                          onMouseEnter={(e) => {
                            if (b.id !== 1 && b.branchCode !== 'HQ-01') {
                              e.currentTarget.style.transform = 'translateY(-1px)';
                              e.currentTarget.style.background = '#FEE2E2';
                              e.currentTarget.style.borderColor = '#FCA5A5';
                            }
                          }}
                          onMouseLeave={(e) => {
                            if (b.id !== 1 && b.branchCode !== 'HQ-01') {
                              e.currentTarget.style.transform = 'none';
                              e.currentTarget.style.background = '#FEF2F2';
                              e.currentTarget.style.borderColor = '#FECACA';
                            }
                          }}
                        >
                          <Trash2 size={15} />
                        </button>
                      </div>
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      </div>

      {/* SAFETY CONFIRMATION MODAL FOR DEACTIVATION */}
      {branchToDeactivate && (
        <div
          className="owner-confirm-backdrop"
          onClick={(e) => {
            if (e.target === e.currentTarget) setBranchToDeactivate(null);
          }}
        >
          <div className="owner-confirm-card" role="dialog" aria-modal="true" aria-labelledby="confirm-deactivate-title">
            <div style={{ display: 'flex', alignItems: 'flex-start', gap: '14px', marginBottom: '16px' }}>
              <div
                style={{
                  width: '40px',
                  height: '40px',
                  borderRadius: '10px',
                  background: '#FEF2F2',
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'center',
                  color: '#DC2626',
                  flexShrink: 0,
                }}
              >
                <AlertTriangle size={22} />
              </div>
              <div>
                <h3 id="confirm-deactivate-title" style={{ margin: 0, fontSize: '1.05rem', fontWeight: 750, color: 'var(--owner-text-primary, #0F172A)' }}>
                  Deactivate {branchToDeactivate.branchName}?
                </h3>
                <p style={{ margin: '6px 0 0', fontSize: '0.82rem', color: 'var(--owner-text-secondary, #64748B)', lineHeight: 1.4 }}>
                  Deactivating this outlet will temporarily suspend POS counter access, digital orders, and live seating for this branch.
                </p>
              </div>
            </div>

            <div style={{ display: 'flex', justifyContent: 'flex-end', gap: '10px', marginTop: '20px' }}>
              <button
                type="button"
                onClick={() => setBranchToDeactivate(null)}
                className="btn-owner-secondary"
                style={{ fontSize: '0.82rem', padding: '7px 14px' }}
              >
                Cancel
              </button>
              <button
                type="button"
                onClick={() => executeToggleStatus(branchToDeactivate.id, 'ACTIVE')}
                className="owner-danger-btn"
              >
                Confirm Deactivation
              </button>
            </div>
          </div>
        </div>
      )}

      {/* SAFETY CONFIRMATION MODAL FOR DELETION */}
      {branchToDelete && (
        <div
          className="owner-confirm-backdrop"
          onClick={(e) => {
            if (e.target === e.currentTarget && !deleting) setBranchToDelete(null);
          }}
        >
          <div className="owner-confirm-card" role="dialog" aria-modal="true" aria-labelledby="confirm-delete-title">
            <div style={{ display: 'flex', alignItems: 'flex-start', gap: '14px', marginBottom: '16px' }}>
              <div
                style={{
                  width: '42px',
                  height: '42px',
                  borderRadius: '10px',
                  background: '#FEF2F2',
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'center',
                  color: '#DC2626',
                  flexShrink: 0,
                  border: '1px solid #FECACA',
                }}
              >
                <Trash2 size={22} />
              </div>
              <div style={{ flex: 1 }}>
                <h3 id="confirm-delete-title" style={{ margin: 0, fontSize: '1.05rem', fontWeight: 750, color: '#0F172A' }}>
                  Delete Outlet "{branchToDelete.branchName}"?
                </h3>
                <p style={{ margin: '6px 0 0', fontSize: '0.82rem', color: '#64748B', lineHeight: 1.45 }}>
                  Are you sure you want to permanently delete branch <strong>{branchToDelete.branchCode || `#${branchToDelete.id}`}</strong> ({branchToDelete.city || 'Pune'})?
                </p>
                <div style={{ marginTop: '10px', padding: '8px 12px', background: '#FFF7ED', border: '1px solid #FED7AA', borderRadius: '6px', fontSize: '0.78rem', color: '#C2410C' }}>
                  ⚠️ This action will remove the outlet configuration and associated branch admin counter credentials. This action cannot be undone.
                </div>
                {deleteErrorMsg && (
                  <div style={{ marginTop: '10px', padding: '8px 12px', background: '#FEF2F2', border: '1px solid #FECACA', borderRadius: '6px', fontSize: '0.78rem', color: '#DC2626' }}>
                    {deleteErrorMsg}
                  </div>
                )}
              </div>
            </div>

            <div style={{ display: 'flex', justifyContent: 'flex-end', gap: '10px', marginTop: '20px' }}>
              <button
                type="button"
                onClick={() => setBranchToDelete(null)}
                className="btn-owner-secondary"
                disabled={deleting}
                style={{ fontSize: '0.82rem', padding: '7px 14px' }}
              >
                Cancel
              </button>
              <button
                type="button"
                onClick={executeDeleteBranch}
                disabled={deleting}
                className="owner-danger-btn"
                style={{
                  background: '#DC2626',
                  color: '#FFFFFF',
                  borderColor: '#DC2626',
                  display: 'inline-flex',
                  alignItems: 'center',
                  gap: '6px',
                }}
              >
                <Trash2 size={14} />
                <span>{deleting ? 'Deleting...' : 'Confirm Delete'}</span>
              </button>
            </div>
          </div>
        </div>
      )}

      {/* CREATE NEW BRANCH MODAL */}
      {isModalOpen && (
        <div
          className="owner-modal-backdrop"
          onClick={(e) => {
            if (e.target === e.currentTarget) setIsModalOpen(false);
          }}
        >
          <div className="owner-modal-card" role="dialog" aria-modal="true" aria-labelledby="provision-modal-title">
            <div className="owner-modal-header">
              <div style={{ display: 'flex', alignItems: 'center', gap: '10px' }}>
                <div style={{ width: '32px', height: '32px', borderRadius: '8px', background: `${accentColor}18`, display: 'flex', alignItems: 'center', justifyContent: 'center', color: accentColor }}>
                  <Building2 size={18} />
                </div>
                <h3 id="provision-modal-title" className="owner-modal-title">Provision New Cafe Outlet</h3>
              </div>
              <button
                type="button"
                onClick={() => setIsModalOpen(false)}
                className="owner-modal-close"
                title="Close modal"
                aria-label="Close modal"
              >
                <X size={18} />
              </button>
            </div>

            {errorMsg && (
              <div style={{ margin: '14px 24px 0', padding: '10px 14px', background: '#FEF2F2', border: '1px solid #FECACA', color: '#DC2626', borderRadius: '8px', fontSize: '0.82rem', display: 'flex', alignItems: 'center', gap: '8px' }}>
                <AlertTriangle size={16} />
                <span>{errorMsg}</span>
              </div>
            )}

            <form onSubmit={handleCreateBranch} className="owner-modal-form" autoComplete="off">
              {/* Hidden dummy fields to prevent aggressive browser password autofill */}
              <input type="text" style={{ display: 'none' }} tabIndex={-1} autoComplete="off" />
              <input type="password" style={{ display: 'none' }} tabIndex={-1} autoComplete="new-password" />
              <div className="owner-modal-body">
                <div className="owner-form-group">
                  <label htmlFor="branchOutletName">Branch / Outlet Name *</label>
                  <input
                    id="branchOutletName"
                    type="text"
                    required
                    placeholder="e.g. AJALKAR Cafe - Baner Road"
                    value={form.branchName}
                    onChange={(e) => setForm({ ...form, branchName: e.target.value })}
                    onBlur={() => setTouched((prev) => ({ ...prev, branchName: true }))}
                    className={createFieldErrors.branchName ? 'has-error' : ''}
                    autoFocus
                  />
                  {createFieldErrors.branchName && (
                    <div className="owner-field-error">
                      <AlertTriangle size={13} />
                      <span>{createFieldErrors.branchName}</span>
                    </div>
                  )}
                </div>

                <div className="owner-form-row">
                  <div className="owner-form-group">
                    <label htmlFor="branchOutletCode">Branch Code</label>
                    <input
                      id="branchOutletCode"
                      type="text"
                      placeholder="e.g. CAFE-BNR-04"
                      value={form.branchCode}
                      onChange={(e) => setForm({ ...form, branchCode: e.target.value })}
                    />
                  </div>
                  <div className="owner-form-group">
                    <label htmlFor="branchContactPhone">Contact Phone Number *</label>
                    <input
                      id="branchContactPhone"
                      type="tel"
                      maxLength={10}
                      placeholder="e.g. 9876543210"
                      value={form.phone}
                      onChange={(e) => setForm({ ...form, phone: e.target.value.replace(/\D/g, '').slice(0, 10) })}
                      onBlur={() => setTouched((prev) => ({ ...prev, phone: true }))}
                      className={createFieldErrors.phone ? 'has-error' : ''}
                    />
                    {createFieldErrors.phone && (
                      <div className="owner-field-error">
                        <AlertTriangle size={13} />
                        <span>{createFieldErrors.phone}</span>
                      </div>
                    )}
                  </div>
                </div>

                <div className="owner-form-group">
                  <label htmlFor="branchPhysicalAddress">Branch Address</label>
                  <input
                    id="branchPhysicalAddress"
                    type="text"
                    placeholder="Shop #, Street / Area, Landmark"
                    value={form.address}
                    onChange={(e) => setForm({ ...form, address: e.target.value })}
                  />
                </div>

                <div className="owner-form-row">
                  <div className="owner-form-group">
                    <label htmlFor="branchCity">City</label>
                    <input
                      id="branchCity"
                      type="text"
                      placeholder="Pune"
                      value={form.city}
                      onChange={(e) => setForm({ ...form, city: e.target.value.replace(/[^a-zA-Z\s]/g, '') })}
                      onBlur={() => setTouched((prev) => ({ ...prev, city: true }))}
                      className={createFieldErrors.city ? 'has-error' : ''}
                    />
                    {createFieldErrors.city && (
                      <div className="owner-field-error">
                        <AlertTriangle size={13} />
                        <span>{createFieldErrors.city}</span>
                      </div>
                    )}
                  </div>
                  <div className="owner-form-group">
                    <label htmlFor="branchState">State</label>
                    <input
                      id="branchState"
                      type="text"
                      placeholder="Maharashtra"
                      value={form.state}
                      onChange={(e) => setForm({ ...form, state: e.target.value.replace(/[^a-zA-Z\s]/g, '') })}
                      onBlur={() => setTouched((prev) => ({ ...prev, state: true }))}
                      className={createFieldErrors.state ? 'has-error' : ''}
                    />
                    {createFieldErrors.state && (
                      <div className="owner-field-error">
                        <AlertTriangle size={13} />
                        <span>{createFieldErrors.state}</span>
                      </div>
                    )}
                  </div>
                </div>

                <div className="owner-form-group">
                  <label htmlFor="branchManagerName">Branch Manager Name</label>
                  <input
                    id="branchManagerName"
                    type="text"
                    placeholder="e.g. Rahul Sharma"
                    value={form.managerName}
                    onChange={(e) => setForm({ ...form, managerName: e.target.value.replace(/[^a-zA-Z\s.]/g, '') })}
                    onBlur={() => setTouched((prev) => ({ ...prev, managerName: true }))}
                    className={createFieldErrors.managerName ? 'has-error' : ''}
                  />
                  {createFieldErrors.managerName && (
                    <div className="owner-field-error">
                      <AlertTriangle size={13} />
                      <span>{createFieldErrors.managerName}</span>
                    </div>
                  )}
                </div>

                {/* Branch Login Authority & Credentials Section */}
                <div style={{ marginTop: '4px', paddingTop: '14px', borderTop: '1px solid var(--owner-border-subtle, #E2E8F0)' }}>
                  <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: '10px' }}>
                    <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
                      <div
                        style={{
                          width: '28px',
                          height: '28px',
                          borderRadius: '7px',
                          background: `${accentColor}18`,
                          display: 'flex',
                          alignItems: 'center',
                          justifyContent: 'center',
                          color: accentColor,
                          flexShrink: 0,
                        }}
                      >
                        <KeyRound size={15} />
                      </div>
                      <div>
                        <div style={{ fontSize: '0.84rem', fontWeight: 700, color: 'var(--owner-text-primary, #0F172A)' }}>
                          Branch Login Authority & Credentials
                        </div>
                        <div style={{ fontSize: '0.72rem', color: '#64748B' }}>
                          Authorize initial credentials for branch manager & counter POS login
                        </div>
                      </div>
                    </div>
                  </div>

                  <div className="owner-form-row">
                    <div className="owner-form-group">
                      <label htmlFor="branchAdminUsername">Branch Login ID / Username *</label>
                      <input
                        id="branchAdminUsername"
                        name="branchAdminUsername"
                        type="text"
                        placeholder="e.g. fcroad_admin"
                        value={form.adminUsername}
                        onChange={(e) => setForm({ ...form, adminUsername: e.target.value.replace(/[^a-zA-Z0-9_]/g, '') })}
                        onBlur={() => setTouched((prev) => ({ ...prev, adminUsername: true }))}
                        className={createFieldErrors.adminUsername ? 'has-error' : ''}
                        autoCapitalize="none"
                        autoCorrect="off"
                        autoComplete="off"
                      />
                      {createFieldErrors.adminUsername && (
                        <div className="owner-field-error">
                          <AlertTriangle size={13} />
                          <span>{createFieldErrors.adminUsername}</span>
                        </div>
                      )}
                    </div>
                    <div className="owner-form-group">
                      <label htmlFor="branchAdminPassword">Initial Branch Password *</label>
                      <div style={{ position: 'relative', display: 'flex', alignItems: 'center' }}>
                        <input
                          id="branchAdminPassword"
                          name="branchAdminPassword"
                          type={showPassword ? 'text' : 'password'}
                          placeholder="e.g. Branch@123"
                          value={form.adminPassword}
                          onChange={(e) => setForm({ ...form, adminPassword: e.target.value })}
                          style={{ paddingRight: '40px' }}
                          autoComplete="new-password"
                        />
                        <button
                          type="button"
                          onClick={() => setShowPassword(!showPassword)}
                          style={{
                            position: 'absolute',
                            right: '8px',
                            background: 'none',
                            border: 'none',
                            cursor: 'pointer',
                            color: '#94A3B8',
                            padding: '4px',
                            display: 'flex',
                            alignItems: 'center',
                            justifyContent: 'center',
                          }}
                          title={showPassword ? 'Hide password' : 'Show password'}
                        >
                          {showPassword ? <EyeOff size={16} /> : <Eye size={16} />}
                        </button>
                      </div>
                    </div>

                    {/* Interactive Password Rules & Strength Meter */}
                    {form.adminPassword && (
                      <div className="password-rules-box" style={{ gridColumn: '1 / -1' }}>
                        <div className="password-meter-row">
                          <span style={{ fontSize: '0.72rem', fontWeight: 600, color: '#64748B' }}>Password Strength:</span>
                          <div className="password-meter-track">
                            <div
                              className="password-meter-fill"
                              style={{
                                width: `${(createPwdRules.score / 5) * 100}%`,
                                backgroundColor: createPwdRules.strengthColor,
                              }}
                            />
                          </div>
                          <span className="password-meter-label" style={{ color: createPwdRules.strengthColor }}>
                            {createPwdRules.strengthLabel} ({createPwdRules.score}/5 rules met)
                          </span>
                        </div>

                        <div className="password-rules-grid">
                          <div className={`password-rule-item ${createPwdRules.minLength ? 'valid' : 'invalid'}`}>
                            {createPwdRules.minLength ? <Check size={12} color="#059669" /> : <X size={12} color="#94A3B8" />}
                            <span>Min 8 characters</span>
                          </div>
                          <div className={`password-rule-item ${createPwdRules.uppercase ? 'valid' : 'invalid'}`}>
                            {createPwdRules.uppercase ? <Check size={12} color="#059669" /> : <X size={12} color="#94A3B8" />}
                            <span>1 uppercase letter (A-Z)</span>
                          </div>
                          <div className={`password-rule-item ${createPwdRules.lowercase ? 'valid' : 'invalid'}`}>
                            {createPwdRules.lowercase ? <Check size={12} color="#059669" /> : <X size={12} color="#94A3B8" />}
                            <span>1 lowercase letter (a-z)</span>
                          </div>
                          <div className={`password-rule-item ${createPwdRules.number ? 'valid' : 'invalid'}`}>
                            {createPwdRules.number ? <Check size={12} color="#059669" /> : <X size={12} color="#94A3B8" />}
                            <span>1 number (0-9)</span>
                          </div>
                          <div className={`password-rule-item ${createPwdRules.special ? 'valid' : 'invalid'}`}>
                            {createPwdRules.special ? <Check size={12} color="#059669" /> : <X size={12} color="#94A3B8" />}
                            <span>1 special symbol (!@#$%^&*)</span>
                          </div>
                        </div>
                      </div>
                    )}
                  </div>
                </div>
              </div>

              <div className="owner-modal-footer">
                <button
                  type="button"
                  onClick={() => setIsModalOpen(false)}
                  className="btn-owner-secondary"
                  disabled={saving}
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className="btn-owner-primary"
                  style={{
                    background: `linear-gradient(135deg, ${accentColor} 0%, #18181B 100%)`,
                    boxShadow: `0 2px 8px ${accentColor}40`,
                  }}
                  disabled={saving}
                >
                  {saving ? 'Provisioning...' : 'Save & Provision Branch'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* EDIT CAFE OUTLET MODAL */}
      {editingBranch && (
        <div
          className="owner-modal-backdrop"
          onClick={(e) => {
            if (e.target === e.currentTarget) setEditingBranch(null);
          }}
        >
          <div className="owner-modal-card" role="dialog" aria-modal="true" aria-labelledby="edit-modal-title">
            <div className="owner-modal-header">
              <div style={{ display: 'flex', alignItems: 'center', gap: '10px' }}>
                <div style={{ width: '32px', height: '32px', borderRadius: '8px', background: `${accentColor}18`, display: 'flex', alignItems: 'center', justifyContent: 'center', color: accentColor }}>
                  <Edit3 size={18} />
                </div>
                <h3 id="edit-modal-title" className="owner-modal-title">Edit Cafe Outlet & Authority</h3>
              </div>
              <button
                type="button"
                onClick={() => setEditingBranch(null)}
                className="owner-modal-close"
                title="Close modal"
                aria-label="Close modal"
              >
                <X size={18} />
              </button>
            </div>

            {editErrorMsg && (
              <div style={{ margin: '14px 24px 0', padding: '10px 14px', background: '#FEF2F2', border: '1px solid #FECACA', color: '#DC2626', borderRadius: '8px', fontSize: '0.82rem', display: 'flex', alignItems: 'center', gap: '8px' }}>
                <AlertTriangle size={16} />
                <span>{editErrorMsg}</span>
              </div>
            )}

            <form onSubmit={handleUpdateBranch} className="owner-modal-form" autoComplete="off">
              {/* Hidden dummy fields to prevent aggressive browser password autofill */}
              <input type="text" style={{ display: 'none' }} tabIndex={-1} autoComplete="off" />
              <input type="password" style={{ display: 'none' }} tabIndex={-1} autoComplete="new-password" />
              <div className="owner-modal-body">
                <div className="owner-form-group">
                  <label htmlFor="editBranchOutletName">Branch / Outlet Name *</label>
                  <input
                    id="editBranchOutletName"
                    type="text"
                    required
                    placeholder="e.g. AJALKAR Cafe - Baner Road"
                    value={editForm.branchName}
                    onChange={(e) => setEditForm({ ...editForm, branchName: e.target.value })}
                    onBlur={() => setEditTouched((prev) => ({ ...prev, branchName: true }))}
                    className={editFieldErrors.branchName ? 'has-error' : ''}
                  />
                  {editFieldErrors.branchName && (
                    <div className="owner-field-error">
                      <AlertTriangle size={13} />
                      <span>{editFieldErrors.branchName}</span>
                    </div>
                  )}
                </div>

                <div className="owner-form-row">
                  <div className="owner-form-group">
                    <label htmlFor="editBranchOutletCode">Branch Code</label>
                    <input
                      id="editBranchOutletCode"
                      type="text"
                      placeholder="e.g. CAFE-BNR-04"
                      value={editForm.branchCode}
                      onChange={(e) => setEditForm({ ...editForm, branchCode: e.target.value })}
                    />
                  </div>
                  <div className="owner-form-group">
                    <label htmlFor="editBranchContactPhone">Contact Phone Number *</label>
                    <input
                      id="editBranchContactPhone"
                      type="tel"
                      maxLength={10}
                      placeholder="e.g. 9876543210"
                      value={editForm.phone}
                      onChange={(e) => setEditForm({ ...editForm, phone: e.target.value.replace(/\D/g, '').slice(0, 10) })}
                      onBlur={() => setEditTouched((prev) => ({ ...prev, phone: true }))}
                      className={editFieldErrors.phone ? 'has-error' : ''}
                    />
                    {editFieldErrors.phone && (
                      <div className="owner-field-error">
                        <AlertTriangle size={13} />
                        <span>{editFieldErrors.phone}</span>
                      </div>
                    )}
                  </div>
                </div>

                <div className="owner-form-group">
                  <label htmlFor="editBranchPhysicalAddress">Branch Address</label>
                  <input
                    id="editBranchPhysicalAddress"
                    type="text"
                    placeholder="Shop #, Street / Area, Landmark"
                    value={editForm.address}
                    onChange={(e) => setEditForm({ ...editForm, address: e.target.value })}
                  />
                </div>

                <div className="owner-form-row">
                  <div className="owner-form-group">
                    <label htmlFor="editBranchCity">City</label>
                    <input
                      id="editBranchCity"
                      type="text"
                      placeholder="Pune"
                      value={editForm.city}
                      onChange={(e) => setEditForm({ ...editForm, city: e.target.value.replace(/[^a-zA-Z\s]/g, '') })}
                      onBlur={() => setEditTouched((prev) => ({ ...prev, city: true }))}
                      className={editFieldErrors.city ? 'has-error' : ''}
                    />
                    {editFieldErrors.city && (
                      <div className="owner-field-error">
                        <AlertTriangle size={13} />
                        <span>{editFieldErrors.city}</span>
                      </div>
                    )}
                  </div>
                  <div className="owner-form-group">
                    <label htmlFor="editBranchState">State</label>
                    <input
                      id="editBranchState"
                      type="text"
                      placeholder="Maharashtra"
                      value={editForm.state}
                      onChange={(e) => setEditForm({ ...editForm, state: e.target.value.replace(/[^a-zA-Z\s]/g, '') })}
                      onBlur={() => setEditTouched((prev) => ({ ...prev, state: true }))}
                      className={editFieldErrors.state ? 'has-error' : ''}
                    />
                    {editFieldErrors.state && (
                      <div className="owner-field-error">
                        <AlertTriangle size={13} />
                        <span>{editFieldErrors.state}</span>
                      </div>
                    )}
                  </div>
                </div>

                <div className="owner-form-group">
                  <label htmlFor="editBranchManagerName">Branch Manager Name</label>
                  <input
                    id="editBranchManagerName"
                    type="text"
                    placeholder="e.g. Rahul Sharma"
                    value={editForm.managerName}
                    onChange={(e) => setEditForm({ ...editForm, managerName: e.target.value.replace(/[^a-zA-Z\s.]/g, '') })}
                    onBlur={() => setEditTouched((prev) => ({ ...prev, managerName: true }))}
                    className={editFieldErrors.managerName ? 'has-error' : ''}
                  />
                  {editFieldErrors.managerName && (
                    <div className="owner-field-error">
                      <AlertTriangle size={13} />
                      <span>{editFieldErrors.managerName}</span>
                    </div>
                  )}
                </div>

                {/* Branch Login Authority & Credentials Section */}
                <div style={{ marginTop: '4px', paddingTop: '14px', borderTop: '1px solid var(--owner-border-subtle, #E2E8F0)' }}>
                  <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: '10px' }}>
                    <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
                      <div
                        style={{
                          width: '28px',
                          height: '28px',
                          borderRadius: '7px',
                          background: `${accentColor}18`,
                          display: 'flex',
                          alignItems: 'center',
                          justifyContent: 'center',
                          color: accentColor,
                          flexShrink: 0,
                        }}
                      >
                        <KeyRound size={15} />
                      </div>
                      <div>
                        <div style={{ fontSize: '0.84rem', fontWeight: 700, color: 'var(--owner-text-primary, #0F172A)' }}>
                          Branch Login Authority & Credentials
                        </div>
                        <div style={{ fontSize: '0.72rem', color: '#64748B' }}>
                          Update login ID or reset password with security rules
                        </div>
                      </div>
                    </div>
                  </div>

                  <div className="owner-form-row">
                    <div className="owner-form-group">
                      <label htmlFor="editBranchAdminUsername">Branch Login ID / Username</label>
                      <input
                        id="editBranchAdminUsername"
                        name="editBranchAdminUsername"
                        type="text"
                        placeholder="e.g. fcroad_admin"
                        value={editForm.adminUsername}
                        onChange={(e) => setEditForm({ ...editForm, adminUsername: e.target.value.replace(/[^a-zA-Z0-9_]/g, '') })}
                        onBlur={() => setEditTouched((prev) => ({ ...prev, adminUsername: true }))}
                        className={editFieldErrors.adminUsername ? 'has-error' : ''}
                        autoCapitalize="none"
                        autoCorrect="off"
                        autoComplete="off"
                      />
                      {editFieldErrors.adminUsername && (
                        <div className="owner-field-error">
                          <AlertTriangle size={13} />
                          <span>{editFieldErrors.adminUsername}</span>
                        </div>
                      )}
                    </div>
                    <div className="owner-form-group">
                      <label htmlFor="editBranchAdminPassword">New Password</label>
                      <div style={{ position: 'relative', display: 'flex', alignItems: 'center' }}>
                        <input
                          id="editBranchAdminPassword"
                          name="editBranchAdminPassword"
                          type={showEditPassword ? 'text' : 'password'}
                          placeholder="Enter new strong password"
                          value={editForm.adminPassword}
                          onChange={(e) => setEditForm({ ...editForm, adminPassword: e.target.value })}
                          style={{ paddingRight: '40px' }}
                          autoComplete="new-password"
                        />
                        <button
                          type="button"
                          onClick={() => setShowEditPassword(!showEditPassword)}
                          style={{
                            position: 'absolute',
                            right: '8px',
                            background: 'none',
                            border: 'none',
                            cursor: 'pointer',
                            color: '#94A3B8',
                            padding: '4px',
                            display: 'flex',
                            alignItems: 'center',
                            justifyContent: 'center',
                          }}
                          title={showEditPassword ? 'Hide password' : 'Show password'}
                        >
                          {showEditPassword ? <EyeOff size={16} /> : <Eye size={16} />}
                        </button>
                      </div>
                    </div>

                    {/* Interactive Password Rules & Strength Meter in Edit */}
                    {editForm.adminPassword && (
                      <div className="password-rules-box" style={{ gridColumn: '1 / -1' }}>
                        <div className="password-meter-row">
                          <span style={{ fontSize: '0.72rem', fontWeight: 600, color: '#64748B' }}>Password Strength:</span>
                          <div className="password-meter-track">
                            <div
                              className="password-meter-fill"
                              style={{
                                width: `${(editPwdRules.score / 5) * 100}%`,
                                backgroundColor: editPwdRules.strengthColor,
                              }}
                            />
                          </div>
                          <span className="password-meter-label" style={{ color: editPwdRules.strengthColor }}>
                            {editPwdRules.strengthLabel} ({editPwdRules.score}/5 rules met)
                          </span>
                        </div>

                        <div className="password-rules-grid">
                          <div className={`password-rule-item ${editPwdRules.minLength ? 'valid' : 'invalid'}`}>
                            {editPwdRules.minLength ? <Check size={12} color="#059669" /> : <X size={12} color="#94A3B8" />}
                            <span>Min 8 characters</span>
                          </div>
                          <div className={`password-rule-item ${editPwdRules.uppercase ? 'valid' : 'invalid'}`}>
                            {editPwdRules.uppercase ? <Check size={12} color="#059669" /> : <X size={12} color="#94A3B8" />}
                            <span>1 uppercase letter (A-Z)</span>
                          </div>
                          <div className={`password-rule-item ${editPwdRules.lowercase ? 'valid' : 'invalid'}`}>
                            {editPwdRules.lowercase ? <Check size={12} color="#059669" /> : <X size={12} color="#94A3B8" />}
                            <span>1 lowercase letter (a-z)</span>
                          </div>
                          <div className={`password-rule-item ${editPwdRules.number ? 'valid' : 'invalid'}`}>
                            {editPwdRules.number ? <Check size={12} color="#059669" /> : <X size={12} color="#94A3B8" />}
                            <span>1 number (0-9)</span>
                          </div>
                          <div className={`password-rule-item ${editPwdRules.special ? 'valid' : 'invalid'}`}>
                            {editPwdRules.special ? <Check size={12} color="#059669" /> : <X size={12} color="#94A3B8" />}
                            <span>1 special symbol (!@#$%^&*)</span>
                          </div>
                        </div>
                      </div>
                    )}
                  </div>
                </div>
              </div>

              <div className="owner-modal-footer">
                <button
                  type="button"
                  onClick={() => setEditingBranch(null)}
                  className="btn-owner-secondary"
                  disabled={saving}
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className="btn-owner-primary"
                  disabled={saving}
                  style={{
                    background: `linear-gradient(135deg, ${accentColor} 0%, #18181B 100%)`,
                    boxShadow: `0 2px 8px ${accentColor}40`,
                  }}
                >
                  {saving ? 'Saving Changes...' : 'Save Changes'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* VIEW BRANCH CREDENTIALS MODAL */}
      {viewCredentialsBranch && (
        <div
          className="owner-modal-backdrop"
          onClick={(e) => {
            if (e.target === e.currentTarget) setViewCredentialsBranch(null);
          }}
        >
          <div className="owner-modal-card" style={{ maxWidth: '440px' }} role="dialog" aria-modal="true">
            <div className="owner-modal-header">
              <div style={{ display: 'flex', alignItems: 'center', gap: '10px' }}>
                <div style={{ width: '32px', height: '32px', borderRadius: '8px', background: `${accentColor}18`, display: 'flex', alignItems: 'center', justifyContent: 'center', color: accentColor }}>
                  <KeyRound size={18} />
                </div>
                <h3 className="owner-modal-title">Branch Access Credentials</h3>
              </div>
              <button
                type="button"
                onClick={() => setViewCredentialsBranch(null)}
                className="owner-modal-close"
              >
                <X size={18} />
              </button>
            </div>

            <div className="owner-modal-body" style={{ padding: '20px' }}>
              <div style={{ fontSize: '0.84rem', color: '#64748B', marginBottom: '14px', lineHeight: 1.4 }}>
                These credentials grant authorized login access to <strong>{viewCredentialsBranch.branchName}</strong>'s POS counter terminal and management portal.
              </div>

              <div style={{ background: 'var(--owner-bg-subtle, #F8FAFC)', border: '1px solid var(--owner-border-subtle, #E2E8F0)', borderRadius: '10px', padding: '14px', display: 'flex', flexDirection: 'column', gap: '12px' }}>
                <div>
                  <div style={{ fontSize: '0.72rem', color: '#64748B', fontWeight: 600, textTransform: 'uppercase', letterSpacing: '0.03em' }}>
                    Branch Login ID / Username
                  </div>
                  <div style={{ fontSize: '0.98rem', fontWeight: 700, fontFamily: 'monospace', color: 'var(--owner-text-primary, #0F172A)', marginTop: '3px' }}>
                    {viewCredentialsBranch.adminUsername || `${(viewCredentialsBranch.branchCode || 'cafe').toLowerCase().replace(/[^a-z0-9]/g, '')}_admin`}
                  </div>
                </div>

                <div>
                  <div style={{ fontSize: '0.72rem', color: '#64748B', fontWeight: 600, textTransform: 'uppercase', letterSpacing: '0.03em' }}>
                    Initial Password
                  </div>
                  <div style={{ fontSize: '0.98rem', fontWeight: 700, fontFamily: 'monospace', color: 'var(--owner-text-primary, #0F172A)', marginTop: '3px' }}>
                    {viewCredentialsBranch.adminPassword || 'Password@123'}
                  </div>
                </div>
              </div>

              <div style={{ display: 'flex', justifyContent: 'flex-end', gap: '10px', marginTop: '18px' }}>
                <button
                  type="button"
                  onClick={() => setViewCredentialsBranch(null)}
                  className="btn-owner-secondary"
                  style={{ fontSize: '0.82rem' }}
                >
                  Close
                </button>
                <button
                  type="button"
                  onClick={() => handleCopyCredentials(viewCredentialsBranch)}
                  className="btn-owner-primary"
                  style={{
                    background: `linear-gradient(135deg, ${accentColor} 0%, #18181B 100%)`,
                    fontSize: '0.82rem',
                  }}
                >
                  {copiedId === viewCredentialsBranch.id ? (
                    <>
                      <Check size={14} />
                      <span>Copied!</span>
                    </>
                  ) : (
                    <>
                      <Copy size={14} />
                      <span>Copy Credentials</span>
                    </>
                  )}
                </button>
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
