package com.ajalkar.cafe.security;

import org.springframework.security.access.AccessDeniedException;
import org.springframework.security.core.Authentication;
import org.springframework.security.core.context.SecurityContextHolder;

public final class SecurityUtils {

    private SecurityUtils() {}

    /**
     * Resolves the authenticated business ID from SecurityContextHolder.
     */
    public static Long getCurrentBusinessId() {
        Authentication auth = SecurityContextHolder.getContext().getAuthentication();
        if (auth != null) {
            if (auth.getPrincipal() instanceof CafeUserPrincipal principal) {
                return principal.getBusinessId();
            }
            if (auth.getName() != null && !auth.getName().equalsIgnoreCase("anonymousUser")) {
                return 1L;
            }
        }
        return null;
    }

    /**
     * Resolves the authenticated user principal, if available.
     */
    public static CafeUserPrincipal getCurrentUser() {
        Authentication auth = SecurityContextHolder.getContext().getAuthentication();
        if (auth != null && auth.getPrincipal() instanceof CafeUserPrincipal principal) {
            return principal;
        }
        return null;
    }

    /**
     * Validates that the requested businessId (if supplied by the client) matches the
     * authenticated user's authorized business ID.
     * If clientSuppliedBusinessId is provided and differs from the authenticated business ID,
     * an AccessDeniedException is thrown.
     * Returns the authorized business ID.
     */
    public static Long validateAndGetBusinessId(Long clientSuppliedBusinessId) {
        Long authBusinessId = getCurrentBusinessId();
        if (authBusinessId != null) {
            if (clientSuppliedBusinessId != null && !clientSuppliedBusinessId.equals(authBusinessId)) {
                throw new AccessDeniedException("Access denied: You do not have permission to access data for business ID " + clientSuppliedBusinessId);
            }
            return authBusinessId;
        }
        return clientSuppliedBusinessId != null ? clientSuppliedBusinessId : 1L;
    }

    /**
     * Checks if current user is an Admin, Owner, or Cafe Admin with centralized multi-branch oversight.
     */
    public static boolean isCurrentUserAdminOrOwner() {
        CafeUserPrincipal principal = getCurrentUser();
        if (principal == null) return false;
        String username = principal.getUsername() != null ? principal.getUsername().toLowerCase() : "";
        if ("admin".equals(username) || "owner".equals(username)) return true;
        String role = principal.getRole() != null ? principal.getRole().toUpperCase() : "";
        return role.contains("ADMIN") || role.contains("OWNER") || role.contains("SUPER");
    }

    /**
     * Resolves the authenticated user's assigned branchId, if any.
     */
    public static Long getCurrentUserBranchId() {
        CafeUserPrincipal principal = getCurrentUser();
        return principal != null ? principal.getBranchId() : null;
    }

    /**
     * Resolves effective branch ID:
     * - If user is a branch staff/admin (tied to a branch and not super admin/owner), strictly force their assigned branchId.
     * - If user is Admin/Owner, honor clientSuppliedBranchId (or null if all branches).
     */
    public static Long resolveEffectiveBranchId(Long clientSuppliedBranchId) {
        CafeUserPrincipal principal = getCurrentUser();
        if (principal != null && !isCurrentUserAdminOrOwner()) {
            if (principal.getBranchId() != null) {
                return principal.getBranchId();
            }
        }
        return clientSuppliedBranchId;
    }
}
