import api from '../services/api';

/**
 * Server-backed Trial & Subscription Entitlement Utility.
 * Client-side overrides cannot unlock paid access; backend SubscriptionEntitlementInterceptor is authoritative.
 */

export interface TrialInfo {
  totalTrialDays: number;
  daysRemaining: number;
  isExpiringSoon: boolean;
  isExpired: boolean;
  subscriptionStatus?: string;
  planType?: string;
  planName?: string;
  operationalAccessAllowed?: boolean;
  blockReason?: string | null;
  formattedStatus: string;
}

export interface ServerEntitlement {
  businessId: number;
  branchId?: number | null;
  businessStatus: string;
  branchStatus: string;
  productStatus: string;
  subscriptionStatus: string;
  planCode?: string | null;
  planName?: string | null;
  planType?: string | null;
  startsAtUtc?: string | null;
  expiresAtUtc?: string | null;
  daysRemaining: number;
  operationalAccessAllowed: boolean;
  blockReason?: string | null;
  modulePermissions?: Record<string, string[]>;
}

const CACHE_KEY = 'ajalkar_server_entitlement';
const TOTAL_TRIAL_DAYS = 28;
const EXPIRING_SOON_THRESHOLD = 10;

let inMemoryEntitlement: ServerEntitlement | null = null;

export const getCachedServerEntitlement = (): ServerEntitlement | null => {
  if (inMemoryEntitlement) return inMemoryEntitlement;
  try {
    if (typeof sessionStorage !== 'undefined') {
      const raw = sessionStorage.getItem(CACHE_KEY);
      if (raw) {
        inMemoryEntitlement = JSON.parse(raw);
        return inMemoryEntitlement;
      }
    }
  } catch {}
  return null;
};

export const clearCachedServerEntitlement = (): void => {
  inMemoryEntitlement = null;
  try {
    if (typeof sessionStorage !== 'undefined') {
      sessionStorage.removeItem(CACHE_KEY);
    }
    if (typeof localStorage !== 'undefined') {
      localStorage.removeItem('ajalkar_trial_override_days');
    }
  } catch {}
};

export const fetchServerEntitlements = async (
  businessId?: number | null,
  branchId?: number | null
): Promise<ServerEntitlement | null> => {
  try {
    const params: Record<string, any> = {};
    if (businessId) params.businessId = businessId;
    if (branchId) params.branchId = branchId;
    const res = await api.get('/owner/entitlements', { params });
    const ent: ServerEntitlement | undefined = res.data?.data;
    if (ent) {
      inMemoryEntitlement = ent;
      if (typeof sessionStorage !== 'undefined') {
        sessionStorage.setItem(CACHE_KEY, JSON.stringify(ent));
      }
      if (typeof window !== 'undefined') {
        window.dispatchEvent(new CustomEvent('ajalkar_trial_updated', { detail: ent }));
      }
      return ent;
    }
  } catch (err) {
    console.warn('[entitlements] Could not refresh server entitlements:', err);
  }
  return getCachedServerEntitlement();
};

export const hasModulePermission = (moduleCode: string, action = 'VIEW'): boolean => {
  const ent = getCachedServerEntitlement();
  if (!ent || !ent.modulePermissions || Object.keys(ent.modulePermissions).length === 0) {
    return true;
  }
  const perms = ent.modulePermissions[moduleCode];
  if (!perms || perms.length === 0) return false;
  return perms.includes('MANAGE') || perms.includes(action);
};

export const getTrialDaysRemaining = (_businessId?: number | null, _userCreatedAt?: string): number => {
  const ent = getCachedServerEntitlement();
  if (ent && typeof ent.daysRemaining === 'number') {
    return Math.max(0, ent.daysRemaining);
  }
  return TOTAL_TRIAL_DAYS;
};

export const getTrialInfo = (businessId?: number | null, userCreatedAt?: string): TrialInfo => {
  const ent = getCachedServerEntitlement();
  const daysRemaining = getTrialDaysRemaining(businessId, userCreatedAt);
  const subStatus = (ent?.subscriptionStatus || 'TRIAL').toUpperCase();
  const planType = (ent?.planType || 'TRIAL').toUpperCase();
  const isLifetime = planType === 'LIFETIME' && subStatus === 'ACTIVE';

  const isExpired = ent
    ? !ent.operationalAccessAllowed && ['EXPIRED', 'PENDING', 'NONE', 'CANCELLED', 'SUSPENDED'].includes(subStatus)
    : false;
  const isExpiringSoon = !isLifetime && (isExpired || daysRemaining <= EXPIRING_SOON_THRESHOLD);

  const formattedStatus = isLifetime
    ? `${ent?.planName || 'Lifetime Plan'} • Active`
    : subStatus === 'ACTIVE'
      ? `${ent?.planName || 'Active Plan'} • ${daysRemaining} Days Left`
      : subStatus === 'TRIAL'
        ? `${TOTAL_TRIAL_DAYS} Days Free Trial • ${daysRemaining} Days Left`
        : `${subStatus} • Renewal Required`;

  return {
    totalTrialDays: TOTAL_TRIAL_DAYS,
    daysRemaining,
    isExpiringSoon,
    isExpired,
    subscriptionStatus: subStatus,
    planType,
    planName: ent?.planName || undefined,
    operationalAccessAllowed: ent ? ent.operationalAccessAllowed : true,
    blockReason: ent?.blockReason,
    formattedStatus,
  };
};

// Retained cleanly as no-ops so any legacy callers remain type-compatible without bypassing server checks.
export const setTrialOverrideDays = (_days: number): void => {
  if (typeof window !== 'undefined') {
    window.dispatchEvent(new Event('ajalkar_trial_updated'));
  }
};

export const clearTrialOverrideDays = (): void => {
  clearCachedServerEntitlement();
  if (typeof window !== 'undefined') {
    window.dispatchEvent(new Event('ajalkar_trial_updated'));
  }
};
