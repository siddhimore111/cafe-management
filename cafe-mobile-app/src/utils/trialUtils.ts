/**
 * Mobile Trial & Entitlement Utility
 * Syncs with /api/owner/entitlements when authenticated so mobile displays true server-side subscription state.
 */

export interface TrialInfo {
  totalTrialDays: number;
  daysRemaining: number;
  isExpiringSoon: boolean;
  isExpired: boolean;
  subscriptionStatus?: string;
  planName?: string;
  formattedStatus: string;
}

const TOTAL_TRIAL_DAYS = 28;
const EXPIRING_SOON_THRESHOLD = 10;

let cachedServerEntitlement: {
  subscriptionStatus?: string;
  planName?: string;
  planType?: string;
  daysRemaining?: number;
  operationalAccessAllowed?: boolean;
} | null = null;

export const syncMobileEntitlement = (entitlement: typeof cachedServerEntitlement): void => {
  cachedServerEntitlement = entitlement;
};

export const getTrialDaysRemaining = (_businessId?: number | null, _userCreatedAt?: string): number => {
  if (cachedServerEntitlement && typeof cachedServerEntitlement.daysRemaining === 'number') {
    return Math.max(0, cachedServerEntitlement.daysRemaining);
  }
  return TOTAL_TRIAL_DAYS;
};

export const getTrialInfo = (businessId?: number | null, userCreatedAt?: string): TrialInfo => {
  const daysRemaining = getTrialDaysRemaining(businessId, userCreatedAt);
  const status = (cachedServerEntitlement?.subscriptionStatus || 'TRIAL').toUpperCase();
  const planType = (cachedServerEntitlement?.planType || 'TRIAL').toUpperCase();
  const isLifetime = planType === 'LIFETIME' && status === 'ACTIVE';

  const isExpired = cachedServerEntitlement
    ? !cachedServerEntitlement.operationalAccessAllowed && ['EXPIRED', 'PENDING', 'NONE', 'CANCELLED', 'SUSPENDED'].includes(status)
    : false;
  const isExpiringSoon = !isLifetime && (isExpired || daysRemaining <= EXPIRING_SOON_THRESHOLD);

  const formattedStatus = isLifetime
    ? `${cachedServerEntitlement?.planName || 'Lifetime Plan'} • Active`
    : status === 'ACTIVE'
      ? `${cachedServerEntitlement?.planName || 'Active Plan'} • ${daysRemaining} Days Left`
      : `${TOTAL_TRIAL_DAYS} Days Free Trial • ${daysRemaining} Days Left`;

  return {
    totalTrialDays: TOTAL_TRIAL_DAYS,
    daysRemaining,
    isExpiringSoon,
    isExpired,
    subscriptionStatus: status,
    planName: cachedServerEntitlement?.planName,
    formattedStatus,
  };
};

export const setTrialOverrideDays = (_days: number): void => {
  // Deprecated: server entitlement is authoritative.
};

export const clearTrialOverrideDays = (): void => {
  cachedServerEntitlement = null;
};
