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

    @Override
    protected void doFilterInternal(HttpServletRequest request,
                                    HttpServletResponse response,
                                    FilterChain filterChain) throws ServletException, IOException {
        try {
            String jwt = resolveToken(request);

            if (StringUtils.hasText(jwt) && jwtTokenProvider.validateToken(jwt)) {
                Claims claims = jwtTokenProvider.getClaims(jwt);
                String username = claims.getSubject();
                Long userId = jwtTokenProvider.getUserIdFromToken(jwt);
                Long businessId = jwtTokenProvider.getBusinessIdFromToken(jwt);
                Long branchId = jwtTokenProvider.getBranchIdFromToken(jwt);
                String role = jwtTokenProvider.getRoleFromToken(jwt);
                String fullName = claims.get("fullName", String.class);

                if (role == null || role.isBlank()) {
                    role = "ROLE_USER";
                } else if (!role.startsWith("ROLE_")) {
                    role = "ROLE_" + role;
                }

                // If user is tied to a specific branch and not super admin/owner, check if branch is still ACTIVE
                if (branchId != null && !"admin".equalsIgnoreCase(username) && !"owner".equalsIgnoreCase(username) && !"ROLE_ADMIN".equalsIgnoreCase(role) && !"ROLE_OWNER".equalsIgnoreCase(role)) {
                    java.util.Optional<com.ajalkar.cafe.entity.CafeBranch> ob = branchRepository.findById(branchId);
                    if (ob.isPresent() && "INACTIVE".equalsIgnoreCase(ob.get().getStatus())) {
                        log.warn("Blocked request for deactivated branch ID {} (user: {})", branchId, username);
                        response.setStatus(HttpServletResponse.SC_FORBIDDEN);
                        response.setContentType("application/json;charset=UTF-8");
                        response.getWriter().write("{\"status\":403,\"error\":\"BRANCH_DEACTIVATED\",\"message\":\"Branch outlet '" + ob.get().getBranchName() + "' has been deactivated by administration. Session terminated.\"}");
                        return;
                    }
                }

                CafeUserPrincipal principal = CafeUserPrincipal.builder()
                        .id(userId)
                        .businessId(businessId)
                        .branchId(branchId)
                        .username(username)
                        .password("") // do not store in security context
                        .role(role)
                        .fullName(fullName)
                        .active(true)
                        .build();

                java.util.List<SimpleGrantedAuthority> authorities = new java.util.ArrayList<>();
                authorities.add(new SimpleGrantedAuthority(role));
                String rawRole = role.startsWith("ROLE_") ? role.substring(5) : role;
                if (!role.equals(rawRole)) {
                    authorities.add(new SimpleGrantedAuthority(rawRole));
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
