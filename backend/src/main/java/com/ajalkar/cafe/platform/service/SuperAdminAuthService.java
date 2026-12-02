package com.ajalkar.cafe.platform.service;

import com.ajalkar.cafe.entity.CafeUser;
import com.ajalkar.cafe.platform.dto.SuperAdminAuthDto;
import com.ajalkar.cafe.platform.entity.LoginSession;
import com.ajalkar.cafe.platform.entity.PlatformPermission;
import com.ajalkar.cafe.platform.entity.PlatformRole;
import com.ajalkar.cafe.platform.entity.PlatformSetting;
import com.ajalkar.cafe.platform.entity.RolePermission;
import com.ajalkar.cafe.platform.repository.*;
import com.ajalkar.cafe.platform.security.AesEncryptionService;
import com.ajalkar.cafe.platform.security.RateLimitService;
import com.ajalkar.cafe.platform.security.TotpService;
import com.ajalkar.cafe.repository.CafeUserRepository;
import com.ajalkar.cafe.security.CafeUserPrincipal;
import com.ajalkar.cafe.security.JwtTokenProvider;
import com.ajalkar.cafe.security.SecurityUtils;
import jakarta.servlet.http.HttpServletRequest;
import lombok.RequiredArgsConstructor;
import lombok.extern.slf4j.Slf4j;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.PageRequest;
import org.springframework.http.HttpStatus;
import org.springframework.security.access.AccessDeniedException;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.web.server.ResponseStatusException;

import java.security.SecureRandom;
import java.time.LocalDateTime;
import java.time.ZoneOffset;
import java.util.*;

@Service
@RequiredArgsConstructor
@Slf4j
public class SuperAdminAuthService {

    private static final Set<String> PLATFORM_ROLES = Set.of(
            "SUPER_ADMIN", "PLATFORM_ADMIN", "PLATFORM_SUPPORT", "PLATFORM_FINANCE", "PLATFORM_ANALYST"
    );

    private final CafeUserRepository userRepository;
    private final LoginSessionRepository loginSessionRepository;
    private final PlatformRoleRepository roleRepository;
    private final RolePermissionRepository rolePermissionRepository;
    private final PlatformPermissionRepository permissionRepository;
    private final PlatformSettingRepository settingRepository;
    private final PasswordEncoder passwordEncoder;
    private final JwtTokenProvider jwtTokenProvider;
    private final AesEncryptionService aesEncryptionService;
    private final TotpService totpService;
    private final RateLimitService rateLimitService;
    private final AuditLogService auditLogService;
    private final SecureRandom secureRandom = new SecureRandom();

    @Transactional(noRollbackFor = {IllegalArgumentException.class, AccessDeniedException.class, ResponseStatusException.class})
    public SuperAdminAuthDto.AuthResponse login(SuperAdminAuthDto.LoginRequest request, HttpServletRequest httpRequest) {
        String ip = AuditLogService.resolveClientIp();
        String userAgent = httpRequest != null ? truncate(httpRequest.getHeader("User-Agent"), 480) : "unknown";
        String identifier = request.getEmail().trim();

        if (!rateLimitService.allow("sa_login:" + ip, 15, 60_000L)) {
            throw new ResponseStatusException(HttpStatus.TOO_MANY_REQUESTS, "Too many login attempts. Please wait a minute and try again.");
        }

        CafeUser user = userRepository.findByEmailIgnoreCase(identifier)
                .or(() -> userRepository.findByUsernameIgnoreCase(identifier))
                .orElse(null);

        if (user == null) {
            recordFailedSession(null, identifier, "PLATFORM", ip, userAgent, "Account not found");
            auditLogService.recordForActor(null, identifier, "ANONYMOUS", "AUTH", "SUPERADMIN_LOGIN",
                    "USER", null, null, null, null, null, "Account not found", ip, "FAILURE");
            throw new IllegalArgumentException("Invalid Super Admin credentials");
        }

        String rawRole = normalizeRawRole(user.getRole());
        if (!"PLATFORM".equalsIgnoreCase(user.getUserScope()) || !PLATFORM_ROLES.contains(rawRole)) {
            recordFailedSession(user.getId(), identifier, user.getUserScope(), ip, userAgent, "Non-platform role attempted Super Admin login");
            auditLogService.recordForActor(user.getId(), user.getUsername(), user.getRole(), "AUTH", "SUPERADMIN_LOGIN",
                    "USER", String.valueOf(user.getId()), user.getBusinessId(), user.getBranchId(), null, null, "Forbidden scope", ip, "FAILURE");
            throw new AccessDeniedException("This portal is restricted to authorized Platform Administrators.");
        }

        if (Boolean.FALSE.equals(user.getActive())) {
            recordFailedSession(user.getId(), identifier, "PLATFORM", ip, userAgent, "Account deactivated");
            throw new IllegalArgumentException("Platform account is deactivated. Contact Root Super Admin.");
        }

        LocalDateTime nowUtc = LocalDateTime.now(ZoneOffset.UTC);
        if (user.getLockedUntil() != null && user.getLockedUntil().isAfter(nowUtc)) {
            recordFailedSession(user.getId(), identifier, "PLATFORM", ip, userAgent, "Account locked");
            throw new ResponseStatusException(HttpStatus.LOCKED, "Account temporarily locked due to repeated failed attempts. Try again after " + user.getLockedUntil() + " UTC.");
        }

        if (!passwordEncoder.matches(request.getPassword(), user.getPassword())) {
            int maxAttempts = getIntSetting("security.max_failed_logins", 5);
            int lockMinutes = getIntSetting("security.lockout_minutes", 15);
            int nextAttempts = (user.getFailedLoginAttempts() != null ? user.getFailedLoginAttempts() : 0) + 1;
            user.setFailedLoginAttempts(nextAttempts);
            if (nextAttempts >= maxAttempts) {
                user.setLockedUntil(nowUtc.plusMinutes(lockMinutes));
                user.setFailedLoginAttempts(0);
            }
            user.setUpdatedAt(nowUtc);
            userRepository.save(user);
            recordFailedSession(user.getId(), identifier, "PLATFORM", ip, userAgent, "Invalid password");
            auditLogService.recordForActor(user.getId(), user.getUsername(), user.getRole(), "AUTH", "SUPERADMIN_LOGIN",
                    "USER", String.valueOf(user.getId()), null, null, null, null, "Invalid password", ip, "FAILURE");
            throw new IllegalArgumentException("Invalid Super Admin credentials");
        }

        boolean requireGlobal2fa = "true".equalsIgnoreCase(getSetting("security.require_2fa_superadmin", "false"))
                && "SUPER_ADMIN".equals(rawRole) && user.getTwoFactorSecretEnc() != null;
        if (Boolean.TRUE.equals(user.getTwoFactorEnabled()) || requireGlobal2fa) {
            if (request.getTotpCode() == null || request.getTotpCode().isBlank()) {
                return SuperAdminAuthDto.AuthResponse.builder()
                        .requiresTwoFactor(true)
                        .build();
            }
            String secret = aesEncryptionService.decrypt(user.getTwoFactorSecretEnc());
            if (!totpService.verifyCode(secret, request.getTotpCode())) {
                recordFailedSession(user.getId(), identifier, "PLATFORM", ip, userAgent, "Invalid 2FA code");
                throw new IllegalArgumentException("Invalid 2FA verification code");
            }
        }

        user.setFailedLoginAttempts(0);
        user.setLockedUntil(null);
        user.setLastLoginAt(nowUtc);
        user.setUpdatedAt(nowUtc);
        userRepository.save(user);

        SuperAdminAuthDto.AuthResponse response = issueSessionTokens(user, ip, userAgent);
        auditLogService.recordForActor(user.getId(), user.getUsername(), user.getRole(), "AUTH", "SUPERADMIN_LOGIN",
                "USER", String.valueOf(user.getId()), null, null, null, null, "Authenticated", ip, "SUCCESS");
        return response;
    }

    @Transactional
    public SuperAdminAuthDto.AuthResponse refresh(String rawRefreshToken, HttpServletRequest httpRequest) {
        if (rawRefreshToken == null || rawRefreshToken.isBlank()) {
            throw new IllegalArgumentException("Refresh token is required");
        }
        String hash = aesEncryptionService.sha256Hex(rawRefreshToken.trim());
        LoginSession oldSession = loginSessionRepository.findByRefreshTokenHash(hash)
                .orElseThrow(() -> new IllegalArgumentException("Invalid refresh token"));

        LocalDateTime nowUtc = LocalDateTime.now(ZoneOffset.UTC);
        if (!"SUCCESS".equalsIgnoreCase(oldSession.getLoginStatus()) || oldSession.getRevokedAtUtc() != null) {
            throw new IllegalArgumentException("Session has been revoked");
        }
        if (oldSession.getExpiresAtUtc() != null && oldSession.getExpiresAtUtc().isBefore(nowUtc)) {
            oldSession.setLoginStatus("EXPIRED");
            loginSessionRepository.save(oldSession);
            throw new IllegalArgumentException("Refresh token has expired. Please login again.");
        }

        CafeUser user = userRepository.findById(oldSession.getUserId())
                .orElseThrow(() -> new IllegalArgumentException("User account no longer exists"));
        if (Boolean.FALSE.equals(user.getActive())) {
            throw new IllegalArgumentException("Account is inactive");
        }

        oldSession.setLoginStatus("REVOKED");
        oldSession.setRevokedAtUtc(nowUtc);
        loginSessionRepository.save(oldSession);

        String ip = AuditLogService.resolveClientIp();
        String userAgent = httpRequest != null ? truncate(httpRequest.getHeader("User-Agent"), 480) : oldSession.getUserAgent();
        return issueSessionTokens(user, ip, userAgent);
    }

    @Transactional
    public void logout(String bearerHeader) {
        if (bearerHeader != null && bearerHeader.startsWith("Bearer ")) {
            String token = bearerHeader.substring(7).trim();
            if (jwtTokenProvider.validateToken(token)) {
                String jti = jwtTokenProvider.getJtiFromToken(token);
                if (jti != null && !jti.isBlank()) {
                    loginSessionRepository.findByJti(jti).ifPresent(session -> {
                        session.setLoginStatus("REVOKED");
                        session.setRevokedAtUtc(LocalDateTime.now(ZoneOffset.UTC));
                        loginSessionRepository.save(session);
                    });
                }
            }
        }
        CafeUserPrincipal principal = SecurityUtils.getCurrentUser();
        if (principal != null) {
            auditLogService.record("AUTH", "LOGOUT", "USER", String.valueOf(principal.getId()),
                    principal.getBusinessId(), principal.getBranchId(), null, null, null, "SUCCESS");
        }
    }

    @Transactional
    public void changePassword(SuperAdminAuthDto.ChangePasswordRequest request) {
        CafeUserPrincipal principal = SecurityUtils.getCurrentUser();
        if (principal == null) {
            throw new AccessDeniedException("Authentication required");
        }
        CafeUser user = userRepository.findById(principal.getId())
                .orElseThrow(() -> new IllegalArgumentException("User not found"));

        if (!passwordEncoder.matches(request.getCurrentPassword(), user.getPassword())) {
            throw new IllegalArgumentException("Current password is incorrect");
        }
        user.setPassword(passwordEncoder.encode(request.getNewPassword().trim()));
        user.setMustChangePassword(false);
        user.setUpdatedAt(LocalDateTime.now(ZoneOffset.UTC));
        userRepository.save(user);

        auditLogService.record("AUTH", "PASSWORD_CHANGED", "USER", String.valueOf(user.getId()),
                user.getBusinessId(), user.getBranchId(), null, null, "Password updated", "SUCCESS");
    }

    @Transactional
    public SuperAdminAuthDto.TwoFactorSetupResponse setupTwoFactor() {
        CafeUserPrincipal principal = SecurityUtils.getCurrentUser();
        if (principal == null) throw new AccessDeniedException("Authentication required");
        CafeUser user = userRepository.findById(principal.getId())
                .orElseThrow(() -> new IllegalArgumentException("User not found"));
        String secret = totpService.generateSecret();
        user.setTwoFactorSecretEnc(aesEncryptionService.encrypt(secret));
        user.setUpdatedAt(LocalDateTime.now(ZoneOffset.UTC));
        userRepository.save(user);
        String label = user.getEmail() != null ? user.getEmail() : user.getUsername();
        return SuperAdminAuthDto.TwoFactorSetupResponse.builder()
                .secret(secret)
                .otpAuthUri(totpService.buildOtpAuthUri("Ajalkar SuperAdmin", label, secret))
                .build();
    }

    @Transactional
    public void enableTwoFactor(String code) {
        CafeUserPrincipal principal = SecurityUtils.getCurrentUser();
        if (principal == null) throw new AccessDeniedException("Authentication required");
        CafeUser user = userRepository.findById(principal.getId())
                .orElseThrow(() -> new IllegalArgumentException("User not found"));
        if (user.getTwoFactorSecretEnc() == null) {
            throw new IllegalStateException("Please generate a 2FA setup secret first");
        }
        String secret = aesEncryptionService.decrypt(user.getTwoFactorSecretEnc());
        if (!totpService.verifyCode(secret, code)) {
            throw new IllegalArgumentException("Invalid TOTP verification code");
        }
        user.setTwoFactorEnabled(true);
        user.setUpdatedAt(LocalDateTime.now(ZoneOffset.UTC));
        userRepository.save(user);
        auditLogService.record("AUTH", "2FA_ENABLED", "USER", String.valueOf(user.getId()), null, null, null, null, null, "SUCCESS");
    }

    @Transactional
    public void disableTwoFactor() {
        CafeUserPrincipal principal = SecurityUtils.getCurrentUser();
        if (principal == null) throw new AccessDeniedException("Authentication required");
        CafeUser user = userRepository.findById(principal.getId())
                .orElseThrow(() -> new IllegalArgumentException("User not found"));
        user.setTwoFactorEnabled(false);
        user.setUpdatedAt(LocalDateTime.now(ZoneOffset.UTC));
        userRepository.save(user);
        auditLogService.record("AUTH", "2FA_DISABLED", "USER", String.valueOf(user.getId()), null, null, null, null, null, "SUCCESS");
    }

    @Transactional(readOnly = true)
    public SuperAdminAuthDto.PlatformUserProfile getCurrentProfile() {
        CafeUserPrincipal principal = SecurityUtils.getCurrentUser();
        if (principal == null) throw new AccessDeniedException("Authentication required");
        CafeUser user = userRepository.findById(principal.getId())
                .orElseThrow(() -> new IllegalArgumentException("User not found"));
        return toProfile(user);
    }

    @Transactional(readOnly = true)
    public Page<SuperAdminAuthDto.SessionItem> listSessions(Long userId, int page, int size) {
        PageRequest pageable = PageRequest.of(Math.max(0, page), Math.min(100, Math.max(1, size)));
        Page<LoginSession> sessions = userId != null
                ? loginSessionRepository.findByUserIdOrderByIssuedAtUtcDesc(userId, pageable)
                : loginSessionRepository.findAllByOrderByIssuedAtUtcDesc(pageable);
        return sessions.map(s -> SuperAdminAuthDto.SessionItem.builder()
                .id(s.getId())
                .jti(s.getJti())
                .userId(s.getUserId())
                .usernameAttempted(s.getUsernameAttempted())
                .userScope(s.getUserScope())
                .ipAddress(s.getIpAddress())
                .userAgent(s.getUserAgent())
                .loginStatus(s.getLoginStatus())
                .failureReason(s.getFailureReason())
                .issuedAtUtc(s.getIssuedAtUtc())
                .expiresAtUtc(s.getExpiresAtUtc())
                .revokedAtUtc(s.getRevokedAtUtc())
                .build());
    }

    @Transactional
    public void revokeSession(String jti) {
        LoginSession session = loginSessionRepository.findByJti(jti)
                .orElseThrow(() -> new IllegalArgumentException("Session not found"));
        session.setLoginStatus("REVOKED");
        session.setRevokedAtUtc(LocalDateTime.now(ZoneOffset.UTC));
        loginSessionRepository.save(session);
        auditLogService.record("AUTH", "SESSION_REVOKED", "LOGIN_SESSION", jti, null, null, null, null, "REVOKED", "SUCCESS");
    }

    private SuperAdminAuthDto.AuthResponse issueSessionTokens(CafeUser user, String ip, String userAgent) {
        String jti = UUID.randomUUID().toString();
        String accessToken = jwtTokenProvider.generateTokenWithSession(user, jti);
        String rawRefreshToken = generateOpaqueRefreshToken();
        LocalDateTime nowUtc = LocalDateTime.now(ZoneOffset.UTC);

        LoginSession session = LoginSession.builder()
                .jti(jti)
                .refreshTokenHash(aesEncryptionService.sha256Hex(rawRefreshToken))
                .userId(user.getId())
                .usernameAttempted(user.getEmail() != null ? user.getEmail() : user.getUsername())
                .userScope(user.getUserScope())
                .ipAddress(ip)
                .userAgent(userAgent)
                .loginStatus("SUCCESS")
                .issuedAtUtc(nowUtc)
                .expiresAtUtc(nowUtc.plusSeconds(jwtTokenProvider.getRefreshExpirationMs() / 1000))
                .build();
        loginSessionRepository.save(session);

        return SuperAdminAuthDto.AuthResponse.builder()
                .token(accessToken)
                .refreshToken(rawRefreshToken)
                .tokenType("Bearer")
                .expiresInMs(jwtTokenProvider.getJwtExpirationMs())
                .requiresTwoFactor(false)
                .user(toProfile(user))
                .build();
    }

    private void recordFailedSession(Long userId, String identifier, String scope, String ip, String userAgent, String reason) {
        loginSessionRepository.save(LoginSession.builder()
                .jti(UUID.randomUUID().toString())
                .userId(userId)
                .usernameAttempted(truncate(identifier, 140))
                .userScope(scope)
                .ipAddress(ip)
                .userAgent(userAgent)
                .loginStatus("FAILED")
                .failureReason(truncate(reason, 240))
                .issuedAtUtc(LocalDateTime.now(ZoneOffset.UTC))
                .build());
    }

    public SuperAdminAuthDto.PlatformUserProfile toProfile(CafeUser user) {
        String rawRole = normalizeRawRole(user.getRole());
        List<String> perms = resolvePermissionsForRole(rawRole);
        return SuperAdminAuthDto.PlatformUserProfile.builder()
                .id(user.getId())
                .username(user.getUsername())
                .email(user.getEmail())
                .fullName(user.getFullName())
                .phone(user.getPhone())
                .role(rawRole)
                .userScope(user.getUserScope())
                .active(user.getActive())
                .twoFactorEnabled(Boolean.TRUE.equals(user.getTwoFactorEnabled()))
                .mustChangePassword(Boolean.TRUE.equals(user.getMustChangePassword()))
                .lastLoginAt(user.getLastLoginAt())
                .permissions(perms)
                .build();
    }

    private List<String> resolvePermissionsForRole(String rawRole) {
        if ("SUPER_ADMIN".equals(rawRole)) {
            return List.of("VIEW", "CREATE", "UPDATE", "DELETE", "EXPORT", "MANAGE");
        }
        Optional<PlatformRole> roleOpt = roleRepository.findByCode(rawRole);
        if (roleOpt.isEmpty()) {
            return List.of("VIEW");
        }
        List<RolePermission> mappings = rolePermissionRepository.findByRoleId(roleOpt.get().getId());
        if (mappings.isEmpty()) {
            return switch (rawRole) {
                case "PLATFORM_SUPPORT" -> List.of("VIEW", "UPDATE");
                case "PLATFORM_FINANCE" -> List.of("VIEW", "CREATE", "UPDATE", "EXPORT");
                case "PLATFORM_ANALYST" -> List.of("VIEW", "EXPORT");
                default -> List.of("VIEW");
            };
        }
        List<Long> permIds = mappings.stream().map(RolePermission::getPermissionId).toList();
        return permissionRepository.findAllById(permIds).stream()
                .map(PlatformPermission::getCode)
                .toList();
    }

    private String generateOpaqueRefreshToken() {
        byte[] bytes = new byte[48];
        secureRandom.nextBytes(bytes);
        return Base64.getUrlEncoder().withoutPadding().encodeToString(bytes);
    }

    private String normalizeRawRole(String role) {
        if (role == null) return "";
        String upper = role.trim().toUpperCase(Locale.ROOT);
        return upper.startsWith("ROLE_") ? upper.substring(5) : upper;
    }

    private String getSetting(String key, String fallback) {
        return settingRepository.findBySettingKey(key)
                .map(PlatformSetting::getSettingValue)
                .filter(v -> v != null && !v.isBlank())
                .orElse(fallback);
    }

    private int getIntSetting(String key, int fallback) {
        try {
            return Integer.parseInt(getSetting(key, String.valueOf(fallback)));
        } catch (Exception ex) {
            return fallback;
        }
    }

    private String truncate(String val, int max) {
        if (val == null) return null;
        return val.length() <= max ? val : val.substring(0, max);
    }
}
