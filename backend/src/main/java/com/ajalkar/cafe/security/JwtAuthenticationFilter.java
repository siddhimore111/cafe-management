package com.ajalkar.cafe.security;

import io.jsonwebtoken.Claims;
import jakarta.servlet.FilterChain;
import jakarta.servlet.ServletException;
import jakarta.servlet.http.HttpServletRequest;
import jakarta.servlet.http.HttpServletResponse;
import lombok.RequiredArgsConstructor;
import lombok.extern.slf4j.Slf4j;
import org.springframework.security.authentication.UsernamePasswordAuthenticationToken;
import org.springframework.security.core.authority.SimpleGrantedAuthority;
import org.springframework.security.core.context.SecurityContextHolder;
import org.springframework.security.web.authentication.WebAuthenticationDetailsSource;
import org.springframework.stereotype.Component;
import org.springframework.util.StringUtils;
import org.springframework.web.filter.OncePerRequestFilter;

import java.io.IOException;
import java.util.Collections;

@Component
@RequiredArgsConstructor
@Slf4j
public class JwtAuthenticationFilter extends OncePerRequestFilter {

    private final JwtTokenProvider jwtTokenProvider;
    private final com.ajalkar.cafe.repository.CafeBranchRepository branchRepository;
    private final com.ajalkar.cafe.repository.CafeBusinessRepository businessRepository;
    private final com.ajalkar.cafe.repository.CafeUserRepository userRepository;
    private final com.ajalkar.cafe.platform.repository.LoginSessionRepository loginSessionRepository;

    @Override
    protected void doFilterInternal(HttpServletRequest request,
                                    HttpServletResponse response,
                                    FilterChain filterChain) throws ServletException, IOException {
        try {
            String jwt = resolveToken(request);

            if (StringUtils.hasText(jwt) && jwtTokenProvider.validateToken(jwt)) {
                Claims claims = jwtTokenProvider.getClaims(jwt);
                String jti = claims.getId();
                if (jti != null && !jti.isBlank()) {
                    var sessionOpt = loginSessionRepository.findByJti(jti);
                    if (sessionOpt.isPresent()) {
                        var session = sessionOpt.get();
                        if (!"SUCCESS".equalsIgnoreCase(session.getLoginStatus()) || session.getRevokedAtUtc() != null) {
                            response.setStatus(HttpServletResponse.SC_UNAUTHORIZED);
                            response.setContentType("application/json;charset=UTF-8");
                            response.getWriter().write("{\"status\":401,\"error\":\"SESSION_REVOKED\",\"message\":\"Session has been logged out or revoked.\"}");
                            return;
                        }
                    }
                }

                String username = claims.getSubject();
                Long userId = jwtTokenProvider.getUserIdFromToken(jwt);
                Long businessId = jwtTokenProvider.getBusinessIdFromToken(jwt);
                Long branchId = jwtTokenProvider.getBranchIdFromToken(jwt);
                String role = jwtTokenProvider.getRoleFromToken(jwt);
                String userScope = claims.get("userScope", String.class);
                if (userScope == null || userScope.isBlank()) {
                    userScope = "BUSINESS";
                }
                String fullName = claims.get("fullName", String.class);

                if (role == null || role.isBlank()) {
                    role = "ROLE_USER";
                } else if (!role.startsWith("ROLE_")) {
                    role = "ROLE_" + role;
                }

                // Enforce active status for tenant user, business, and branch on every request
                if (!"PLATFORM".equalsIgnoreCase(userScope) && !"ROLE_SUPER_ADMIN".equalsIgnoreCase(role)) {
                    if (userId != null) {
                        var ou = userRepository.findById(userId);
                        if (ou.isPresent() && Boolean.FALSE.equals(ou.get().getActive())) {
                            response.setStatus(HttpServletResponse.SC_FORBIDDEN);
                            response.setContentType("application/json;charset=UTF-8");
                            response.getWriter().write("{\"status\":403,\"error\":\"ACCOUNT_DEACTIVATED\",\"message\":\"User account has been deactivated by administration. Session terminated.\"}");
                            return;
                        }
                    }
                    if (businessId != null) {
                        var obiz = businessRepository.findById(businessId);
                        if (obiz.isPresent() && ("INACTIVE".equalsIgnoreCase(obiz.get().getStatus())
                                || "SUSPENDED".equalsIgnoreCase(obiz.get().getStatus())
                                || "ARCHIVED".equalsIgnoreCase(obiz.get().getStatus()))) {
                            response.setStatus(HttpServletResponse.SC_FORBIDDEN);
                            response.setContentType("application/json;charset=UTF-8");
                            response.getWriter().write("{\"status\":403,\"error\":\"BUSINESS_DEACTIVATED\",\"message\":\"Business account '" + obiz.get().getBusinessName() + "' has been deactivated by administration. Session terminated.\"}");
                            return;
                        }
                    }
                    if (branchId != null
                            && !"ROLE_ADMIN".equalsIgnoreCase(role)
                            && !"ROLE_OWNER".equalsIgnoreCase(role)
                            && !"ROLE_ADMIN_OWNER".equalsIgnoreCase(role)) {
                        java.util.Optional<com.ajalkar.cafe.entity.CafeBranch> ob = branchRepository.findById(branchId);
                        if (ob.isPresent() && ("INACTIVE".equalsIgnoreCase(ob.get().getStatus())
                                || "SUSPENDED".equalsIgnoreCase(ob.get().getStatus()))) {
                            log.warn("Blocked request for deactivated branch ID {} (user: {})", branchId, username);
                            response.setStatus(HttpServletResponse.SC_FORBIDDEN);
                            response.setContentType("application/json;charset=UTF-8");
                            response.getWriter().write("{\"status\":403,\"error\":\"BRANCH_DEACTIVATED\",\"message\":\"Branch outlet '" + ob.get().getBranchName() + "' has been deactivated by administration. Session terminated.\"}");
                            return;
                        }
                    }
                }

                CafeUserPrincipal principal = CafeUserPrincipal.builder()
                        .id(userId)
                        .businessId(businessId)
                        .branchId(branchId)
                        .username(username)
                        .password("") // do not store in security context
                        .role(role)
                        .userScope(userScope)
                        .fullName(fullName)
                        .active(true)
                        .build();

                java.util.List<SimpleGrantedAuthority> authorities = new java.util.ArrayList<>();
                authorities.add(new SimpleGrantedAuthority(role));
                String rawRole = role.startsWith("ROLE_") ? role.substring(5) : role;
                if (!role.equals(rawRole)) {
                    authorities.add(new SimpleGrantedAuthority(rawRole));
                }
                if (!role.startsWith("ROLE_")) {
                    authorities.add(new SimpleGrantedAuthority("ROLE_" + role));
                }
                if ("ADMIN_OWNER".equalsIgnoreCase(rawRole) || "ROLE_ADMIN_OWNER".equalsIgnoreCase(role) || "OWNER".equalsIgnoreCase(rawRole) || "ADMIN".equalsIgnoreCase(rawRole)) {
                    authorities.add(new SimpleGrantedAuthority("ROLE_ADMIN"));
                    authorities.add(new SimpleGrantedAuthority("ADMIN"));
                    authorities.add(new SimpleGrantedAuthority("ROLE_OWNER"));
                    authorities.add(new SimpleGrantedAuthority("OWNER"));
                } else if ("SINGLE_USER".equalsIgnoreCase(rawRole) || "ROLE_SINGLE_USER".equalsIgnoreCase(role) || "USER".equalsIgnoreCase(rawRole)) {
                    authorities.add(new SimpleGrantedAuthority("ROLE_USER"));
                    authorities.add(new SimpleGrantedAuthority("USER"));
                    authorities.add(new SimpleGrantedAuthority("SINGLE_USER"));
                }

                UsernamePasswordAuthenticationToken authentication = new UsernamePasswordAuthenticationToken(
                        principal,
                        null,
                        authorities
                );

                authentication.setDetails(new WebAuthenticationDetailsSource().buildDetails(request));
                SecurityContextHolder.getContext().setAuthentication(authentication);
            }
        } catch (Exception ex) {
            log.error("Could not set user authentication in security context", ex);
        }

        filterChain.doFilter(request, response);
    }

    private String resolveToken(HttpServletRequest request) {
        String bearerToken = request.getHeader("Authorization");
        if (StringUtils.hasText(bearerToken) && bearerToken.startsWith("Bearer ")) {
            return bearerToken.substring(7);
        }
        return null;
    }
}
