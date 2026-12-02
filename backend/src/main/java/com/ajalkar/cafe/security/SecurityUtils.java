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
     * Checks if current user is the Root Super Admin with system-wide multi-tenant oversight.
     */
    public static boolean isSuperAdmin() {
        CafeUserPrincipal principal = getCurrentUser();
        if (principal == null) return false;
        String role = principal.getRole() != null ? principal.getRole().toUpperCase().trim() : "";
        return "SUPER_ADMIN".equals(role) || "ROLE_SUPER_ADMIN".equals(role);
<<<<<<< Updated upstream
    }

    public static boolean isPlatformUser() {
        CafeUserPrincipal principal = getCurrentUser();
        if (principal == null) return false;
        String role = principal.getRole() != null ? principal.getRole().toUpperCase().trim() : "";
        String raw = role.startsWith("ROLE_") ? role.substring(5) : role;
        return "SUPER_ADMIN".equals(raw)
                || "PLATFORM_ADMIN".equals(raw)
                || "PLATFORM_SUPPORT".equals(raw)
                || "PLATFORM_FINANCE".equals(raw)
                || "PLATFORM_ANALYST".equals(raw);
    }

    public static void requirePlatformRoles(String... allowedRawRoles) {
        CafeUserPrincipal principal = getCurrentUser();
        if (principal == null) {
            throw new AccessDeniedException("Authentication required.");
        }
        String role = principal.getRole() != null ? principal.getRole().toUpperCase().trim() : "";
        String raw = role.startsWith("ROLE_") ? role.substring(5) : role;
        if ("SUPER_ADMIN".equals(raw)) {
            return;
        }
        for (String allowed : allowedRawRoles) {
            if (raw.equalsIgnoreCase(allowed)) {
                return;
            }
        }
        throw new AccessDeniedException("Insufficient platform privileges for this operation.");
=======
>>>>>>> Stashed changes
    }

    /**
     * Checks if current user is an Admin or Owner with centralized multi-branch oversight WITHIN THEIR OWN BUSINESS.
     * Strictly excludes BRANCH_ADMIN / BRANCH_STAFF / SINGLE_USER / CAFE_ADMIN so branch-scoped users stay locked to their assigned branch.
     */
    public static boolean isCurrentUserAdminOrOwner() {
        CafeUserPrincipal principal = getCurrentUser();
        if (principal == null) return false;
        if (isSuperAdmin()) return true;
        String role = principal.getRole() != null ? principal.getRole().toUpperCase().trim() : "";
        if ("BRANCH_ADMIN".equals(role) || "ROLE_BRANCH_ADMIN".equals(role)
                || "BRANCH_STAFF".equals(role) || "ROLE_BRANCH_STAFF".equals(role)
                || role.contains("SINGLE_USER") || "USER".equals(role) || "ROLE_USER".equals(role)
                || "CASHIER".equals(role) || "ROLE_CASHIER".equals(role)
                || "WAITER".equals(role) || "ROLE_WAITER".equals(role)
                || "KITCHEN".equals(role) || "ROLE_KITCHEN".equals(role)
                || "MANAGER".equals(role) || "ROLE_MANAGER".equals(role)
                || "CAFE_ADMIN".equals(role) || "ROLE_CAFE_ADMIN".equals(role)) {
            return false;
        }
        return "ADMIN".equals(role) || "ROLE_ADMIN".equals(role)
                || "OWNER".equals(role) || "ROLE_OWNER".equals(role)
                || "ADMIN_OWNER".equals(role) || "ROLE_ADMIN_OWNER".equals(role);
    }

    /**
     * Checks if current user is configured as a Single User operator.
     */
    public static boolean isSingleUser() {
        CafeUserPrincipal principal = getCurrentUser();
        if (principal == null) return false;
        String role = principal.getRole() != null ? principal.getRole().toUpperCase().trim() : "";
        return role.contains("SINGLE_USER");
    }

    /**
     * Evaluates permission to configure or update Bank Details:
     * - In a Single User project, the Single User can manage Bank Details.
     * - In a Multi-User project, ONLY Admin / Owner can manage Bank Details.
     * - Regular staff (Cashier, Waiter, Kitchen Staff, Branch Users) are strictly forbidden.
     */
    public static boolean canManageBankDetails() {
        CafeUserPrincipal principal = getCurrentUser();
        if (principal == null) {
            // Internal system invocation or mock test environment without principal
            return true;
        }
        if (isCurrentUserAdminOrOwner() || isSingleUser()) {
            return true;
        }
        return false;
    }

    /**
     * Validates that the requested businessId matches the authenticated user's authorized business ID.
     * - Only Root Super Admin (admin/superadmin) is allowed to query across other businesses.
     * - All other users (business owners, single users, branch admins, staff) are STRICTLY isolated
     *   to their own authenticated businessId, completely ignoring any mismatched or default businessId.
     */
    public static Long validateAndGetBusinessId(Long clientSuppliedBusinessId) {
        Long authBusinessId = getCurrentBusinessId();

        // 1. Root Super Admin can inspect any business or defaults to requested/own
        if (isSuperAdmin()) {
            return clientSuppliedBusinessId != null ? clientSuppliedBusinessId : (authBusinessId != null ? authBusinessId : 1L);
        }

        // 2. All tenant users are strictly locked to their authenticated business.
        // We always enforce authBusinessId so any client-side default or stale param cannot leak data or cause 403.
        if (authBusinessId != null) {
            return authBusinessId;
        }

        return clientSuppliedBusinessId != null ? clientSuppliedBusinessId : 1L;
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
     * - If user is a branch staff/admin (tied to a branch and not business admin/owner), strictly force their assigned branchId.
     * - If user is Business Admin/Owner, honor clientSuppliedBranchId (or null for all branches).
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

    public static void requireAdminOrOwner(String message) {
        CafeUserPrincipal principal = getCurrentUser();
        if (principal != null && !isCurrentUserAdminOrOwner()) {
            throw new org.springframework.security.access.AccessDeniedException(
                    message != null ? message : "Permission Denied: Only Business Admin / Owner can perform this action."
            );
        }
    }

    public static void validateBranchAccess(Long entityBranchId) {
        CafeUserPrincipal principal = getCurrentUser();
        if (principal != null && !isCurrentUserAdminOrOwner() && principal.getBranchId() != null && entityBranchId != null) {
            if (!principal.getBranchId().equals(entityBranchId)) {
                throw new org.springframework.security.access.AccessDeniedException(
                        "Access denied: You can only access resources for your assigned branch."
                );
            }
        }
    }

    public static void validateBusinessAndBranchAccess(Long entityBusinessId, Long entityBranchId) {
        Long authBizId = getCurrentBusinessId();
        if (!isSuperAdmin() && authBizId != null && (entityBusinessId == null || !authBizId.equals(entityBusinessId))) {
            throw new org.springframework.security.access.AccessDeniedException(
                    "Access denied: Resource does not belong to your business."
            );
        }
        validateBranchAccess(entityBranchId);
    }
}
