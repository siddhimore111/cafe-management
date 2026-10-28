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
}
