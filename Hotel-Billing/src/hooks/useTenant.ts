import { useAuth } from '../context/AuthContext';
import { getActiveBusinessId } from '../services/cafeService';

/**
 * Returns the active business ID for the authenticated user.
 * Reads from AuthContext (user.businessId or business.id), with a
 * safe fallback to getActiveBusinessId() from localStorage/session.
 */
export function useTenant(): number {
  const { user, business } = useAuth();
  return (user as any)?.businessId ?? (business as any)?.id ?? getActiveBusinessId();
}
