import { useAuth } from '../context/AuthContext';

/**
 * Returns the active business ID for the authenticated user.
 * Reads from AuthContext (user.businessId or business.id), with a
 * safe fallback to 1 for backwards-compatibility during development.
 */
export function useTenant(): number {
  const { user, business } = useAuth();
  return (user as any)?.businessId ?? (business as any)?.id ?? 1;
}
