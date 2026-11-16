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
        return generateToken(user.getUsername(), user.getId(), user.getBusinessId(), user.getRole(), user.getFullName(), user.getBranchId());
    }

    public String generateToken(String username, Long userId, Long businessId, String role, String fullName) {
        return generateToken(username, userId, businessId, role, fullName, null);
    }

    public String generateToken(String username, Long userId, Long businessId, String role, String fullName, Long branchId) {
        Date now = new Date();
        Date expiryDate = new Date(now.getTime() + jwtExpirationMs);

        String normalizedRole = role != null ? role.trim() : "ADMIN";
        if (!normalizedRole.startsWith("ROLE_")) {
            normalizedRole = "ROLE_" + normalizedRole;
        }

        var builder = Jwts.builder()
                .subject(username)
                .claim("userId", userId)
                .claim("businessId", businessId != null ? businessId : 1L)
                .claim("role", normalizedRole)
                .claim("fullName", fullName != null ? fullName : username)
                .issuedAt(now)
                .expiration(expiryDate);

        if (branchId != null) {
            builder.claim("branchId", branchId);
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
        Object val = getClaims(token).get("businessId");
        if (val instanceof Number) {
            return ((Number) val).longValue();
        }
        return 1L;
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
