package com.ajalkar.cafe.security;

import com.ajalkar.cafe.entity.CafeUser;
import io.jsonwebtoken.Claims;
import io.jsonwebtoken.JwtException;
import io.jsonwebtoken.Jwts;
import io.jsonwebtoken.security.Keys;
import jakarta.annotation.PostConstruct;
import lombok.extern.slf4j.Slf4j;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.stereotype.Component;

import javax.crypto.SecretKey;
import java.nio.charset.StandardCharsets;
import java.util.Date;

@Component
@Slf4j
public class JwtTokenProvider {

    @Value("${security.jwt.secret:default_dev_secret_key_must_be_at_least_32_bytes_long_for_hmac256}")
    private String jwtSecret;

    @Value("${security.jwt.expiration-ms:86400000}")
    private long jwtExpirationMs;

    @Value("${security.jwt.refresh-expiration-ms:2592000000}")
    private long refreshExpirationMs;

    private SecretKey signingKey;

    @PostConstruct
    public void init() {
        if (jwtSecret == null || jwtSecret.trim().length() < 32) {
            log.warn("Configured JWT secret is shorter than 32 bytes. Using padded SHA-256 compliant key.");
            jwtSecret = String.format("%-32s", (jwtSecret != null ? jwtSecret : "default_dev_secret_32_bytes_min")).replace(' ', '0');
        }
        this.signingKey = Keys.hmacShaKeyFor(jwtSecret.getBytes(StandardCharsets.UTF_8));
    }

    public String generateToken(CafeUser user) {
        return generateTokenWithSession(user, null);
    }

    public String generateTokenWithSession(CafeUser user, String jti) {
        return generateTokenInternal(
                user.getUsername(),
                user.getId(),
                user.getBusinessId(),
                user.getRole(),
                user.getFullName(),
                user.getBranchId(),
                user.getUserScope() != null ? user.getUserScope() : "BUSINESS",
                jti
        );
    }

    public String generateToken(String username, Long userId, Long businessId, String role, String fullName) {
        return generateToken(username, userId, businessId, role, fullName, null);
    }

    public String generateToken(String username, Long userId, Long businessId, String role, String fullName, Long branchId) {
        return generateTokenInternal(username, userId, businessId, role, fullName, branchId, "BUSINESS", null);
    }

    private String generateTokenInternal(String username, Long userId, Long businessId, String role,
                                         String fullName, Long branchId, String userScope, String jti) {
        Date now = new Date();
        Date expiryDate = new Date(now.getTime() + jwtExpirationMs);

        String normalizedRole = role != null ? role.trim() : "ADMIN";
        if (!normalizedRole.startsWith("ROLE_")) {
            normalizedRole = "ROLE_" + normalizedRole;
        }

        var builder = Jwts.builder()
                .subject(username)
                .claim("userId", userId)
                .claim("role", normalizedRole)
                .claim("userScope", userScope != null ? userScope : "BUSINESS")
                .claim("fullName", fullName != null ? fullName : username)
                .issuedAt(now)
                .expiration(expiryDate);

        if (businessId != null) {
            builder.claim("businessId", businessId);
        } else if (!"PLATFORM".equalsIgnoreCase(userScope)) {
            builder.claim("businessId", 1L);
        }

        if (branchId != null) {
            builder.claim("branchId", branchId);
        }
        if (jti != null && !jti.isBlank()) {
            builder.id(jti);
        }

        return builder.signWith(signingKey).compact();
    }

    public boolean validateToken(String token) {
        if (token == null || token.trim().isEmpty()) {
            return false;
        }
        try {
            Jwts.parser()
                    .verifyWith(signingKey)
                    .build()
                    .parseSignedClaims(token.trim());
            return true;
        } catch (JwtException | IllegalArgumentException ex) {
            log.debug("Invalid JWT token: {}", ex.getMessage());
            return false;
        }
    }

    public Claims getClaims(String token) {
        return Jwts.parser()
                .verifyWith(signingKey)
                .build()
                .parseSignedClaims(token.trim())
                .getPayload();
    }

    public String getUsernameFromToken(String token) {
        return getClaims(token).getSubject();
    }

    public Long getUserIdFromToken(String token) {
        Object val = getClaims(token).get("userId");
        if (val instanceof Number) {
            return ((Number) val).longValue();
        }
        return null;
    }

    public Long getBusinessIdFromToken(String token) {
        Claims claims = getClaims(token);
        Object val = claims.get("businessId");
        if (val instanceof Number) {
            return ((Number) val).longValue();
        }
        String scope = claims.get("userScope", String.class);
        if ("PLATFORM".equalsIgnoreCase(scope)) {
            return null;
        }
        return 1L;
    }

    public String getUserScopeFromToken(String token) {
        Object val = getClaims(token).get("userScope");
        return val != null ? val.toString() : "BUSINESS";
    }

    public String getJtiFromToken(String token) {
        return getClaims(token).getId();
    }

    public long getJwtExpirationMs() {
        return jwtExpirationMs;
    }

    public long getRefreshExpirationMs() {
        return refreshExpirationMs;
    }

    public String getRoleFromToken(String token) {
        Object val = getClaims(token).get("role");
        return val != null ? val.toString() : "ROLE_ADMIN";
    }

    public Long getBranchIdFromToken(String token) {
        Object val = getClaims(token).get("branchId");
        if (val instanceof Number) {
            return ((Number) val).longValue();
        }
        return null;
    }
}
