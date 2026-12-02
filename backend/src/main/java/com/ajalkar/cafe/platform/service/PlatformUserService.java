package com.ajalkar.cafe.platform.service;

import com.ajalkar.cafe.entity.CafeBranch;
import com.ajalkar.cafe.entity.CafeBusiness;
import com.ajalkar.cafe.entity.CafeUser;
import com.ajalkar.cafe.exception.ResourceNotFoundException;
import com.ajalkar.cafe.platform.dto.PlatformBusinessDto;
import com.ajalkar.cafe.platform.dto.PlatformUserDto;
import com.ajalkar.cafe.platform.dto.SuperAdminAuthDto;
import com.ajalkar.cafe.platform.entity.*;
import com.ajalkar.cafe.platform.repository.*;
import com.ajalkar.cafe.repository.CafeBranchRepository;
import com.ajalkar.cafe.repository.CafeBusinessRepository;
import com.ajalkar.cafe.repository.CafeUserRepository;
import com.ajalkar.cafe.security.CafeUserPrincipal;
import com.ajalkar.cafe.security.SecurityUtils;
import lombok.RequiredArgsConstructor;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.PageImpl;
import org.springframework.data.domain.PageRequest;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.time.LocalDateTime;
import java.time.ZoneOffset;
import java.util.*;
import java.util.stream.Collectors;

@Service
@RequiredArgsConstructor
public class PlatformUserService {

    private static final Set<String> PLATFORM_ROLES = Set.of(
            "SUPER_ADMIN", "PLATFORM_ADMIN", "PLATFORM_SUPPORT", "PLATFORM_FINANCE", "PLATFORM_ANALYST"
    );

    private final CafeUserRepository userRepository;
    private final CafeBusinessRepository businessRepository;
    private final CafeBranchRepository branchRepository;
    private final PlatformRoleRepository roleRepository;
    private final PlatformPermissionRepository permissionRepository;
    private final RolePermissionRepository rolePermissionRepository;
    private final UserRoleRepository userRoleRepository;
    private final BusinessUserRepository businessUserRepository;
    private final BranchUserRepository branchUserRepository;
    private final LoginSessionRepository loginSessionRepository;
    private final AuditLogRepository auditLogRepository;
    private final PasswordEncoder passwordEncoder;
    private final AuditLogService auditLogService;

    @Transactional(readOnly = true)
    public Page<PlatformUserDto.UserSummary> listUsers(
            String search, String userScope, String role, Long businessId, Boolean active, int page, int size
    ) {
        Map<Long, String> bizNames = businessRepository.findAll().stream()
                .collect(Collectors.toMap(CafeBusiness::getId, CafeBusiness::getBusinessName, (a, b) -> a));
        Map<Long, String> branchNames = branchRepository.findAll().stream()
                .collect(Collectors.toMap(CafeBranch::getId, CafeBranch::getBranchName, (a, b) -> a));

        String q = search != null ? search.trim().toLowerCase() : "";
        List<CafeUser> filtered = userRepository.findAll().stream()
                .filter(u -> userScope == null || userScope.isBlank() || "ALL".equalsIgnoreCase(userScope) || userScope.equalsIgnoreCase(u.getUserScope()))
                .filter(u -> role == null || role.isBlank() || "ALL".equalsIgnoreCase(role) || role.equalsIgnoreCase(u.getRole()))
                .filter(u -> businessId == null || businessId.equals(u.getBusinessId()))
                .filter(u -> active == null || active.equals(u.getActive()))
                .filter(u -> q.isEmpty()
                        || (u.getUsername() != null && u.getUsername().toLowerCase().contains(q))
                        || (u.getFullName() != null && u.getFullName().toLowerCase().contains(q))
                        || (u.getEmail() != null && u.getEmail().toLowerCase().contains(q))
                        || (u.getPhone() != null && u.getPhone().toLowerCase().contains(q)))
                .sorted(Comparator.comparing(CafeUser::getId).reversed())
                .toList();

        int safePage = Math.max(0, page);
        int safeSize = Math.min(100, Math.max(1, size));
        int from = Math.min(safePage * safeSize, filtered.size());
        int to = Math.min(from + safeSize, filtered.size());
        return new PageImpl<>(filtered.subList(from, to).stream().map(u -> toSummary(u, bizNames, branchNames)).toList(),
                PageRequest.of(safePage, safeSize), filtered.size());
    }

    @Transactional
    public PlatformUserDto.UserSummary createUser(PlatformUserDto.CreateUserRequest req) {
        String uname = req.getUsername().trim();
        if (userRepository.findByUsernameIgnoreCase(uname).isPresent()) {
            throw new IllegalArgumentException("Username already exists: " + uname);
        }
        String email = req.getEmail() != null && !req.getEmail().isBlank() ? req.getEmail().trim().toLowerCase() : null;
        if (email != null && userRepository.findByEmailIgnoreCase(email).isPresent()) {
            throw new IllegalArgumentException("Email already registered: " + email);
        }

        String roleCode = req.getRole().trim().toUpperCase();
        if ("SUPER_ADMIN".equals(roleCode)) {
            SecurityUtils.requirePlatformRoles("SUPER_ADMIN");
        }
        String scope = resolveScope(roleCode, req.getUserScope());

        Long bizId = "PLATFORM".equals(scope) ? null : req.getBusinessId();
        Long branchId = "PLATFORM".equals(scope) ? null : req.getBranchId();
        if (!"PLATFORM".equals(scope) && bizId == null) {
            throw new IllegalArgumentException("Business ID is required for business/branch users");
        }
        if (branchId != null) {
            branchRepository.findByIdAndBusinessId(branchId, bizId)
                    .orElseThrow(() -> new IllegalArgumentException("Branch does not belong to specified business"));
        }

        CafeUserPrincipal actor = SecurityUtils.getCurrentUser();
        Long actorId = actor != null ? actor.getId() : null;
        LocalDateTime nowUtc = LocalDateTime.now(ZoneOffset.UTC);

        CafeUser user = userRepository.save(CafeUser.builder()
                .username(uname)
                .fullName(req.getFullName() != null ? req.getFullName().trim() : uname)
                .email(email)
                .phone(req.getPhone() != null ? req.getPhone().trim() : null)
                .password(passwordEncoder.encode(req.getPassword().trim()))
                .role(roleCode)
                .userScope(scope)
                .businessId(bizId)
                .branchId(branchId)
                .active(req.getActive() == null || req.getActive())
                .mustChangePassword(true)
                .createdBy(actorId)
                .updatedBy(actorId)
                .updatedAt(nowUtc)
                .build());

        syncRoleAndScopeLinks(user, actorId);

        auditLogService.record("USER", "USER_CREATED", "USER", String.valueOf(user.getId()),
                bizId, branchId, null, null, uname + ":" + roleCode, "SUCCESS");
        return getUserSummary(user.getId());
    }

    @Transactional
    public PlatformUserDto.UserSummary updateUser(Long id, PlatformUserDto.UpdateUserRequest req) {
        CafeUser user = userRepository.findById(id)
                .orElseThrow(() -> new ResourceNotFoundException("User not found"));

        if (req.getFullName() != null) user.setFullName(req.getFullName().trim());
        if (req.getEmail() != null) user.setEmail(req.getEmail().trim().toLowerCase());
        if (req.getPhone() != null) user.setPhone(req.getPhone().trim());
        if (req.getRole() != null && !req.getRole().isBlank()) {
            String nextRole = req.getRole().trim().toUpperCase();
            if ("SUPER_ADMIN".equals(nextRole) || "SUPER_ADMIN".equalsIgnoreCase(user.getRole())) {
                SecurityUtils.requirePlatformRoles("SUPER_ADMIN");
            }
            user.setRole(nextRole);
            user.setUserScope(resolveScope(nextRole, req.getUserScope()));
        }
        if ("PLATFORM".equalsIgnoreCase(user.getUserScope())) {
            user.setBusinessId(null);
            user.setBranchId(null);
        } else {
            if (req.getBusinessId() != null) user.setBusinessId(req.getBusinessId());
            if (req.getBranchId() != null) user.setBranchId(req.getBranchId());
        }
        if (req.getActive() != null) {
            user.setActive(req.getActive());
            if (Boolean.FALSE.equals(req.getActive())) {
                revokeAllUserSessions(id);
            }
        }
        CafeUserPrincipal actor = SecurityUtils.getCurrentUser();
        Long actorId = actor != null ? actor.getId() : null;
        user.setUpdatedBy(actorId);
        user.setUpdatedAt(LocalDateTime.now(ZoneOffset.UTC));
        user = userRepository.save(user);

        syncRoleAndScopeLinks(user, actorId);
        auditLogService.record("USER", "USER_UPDATED", "USER", String.valueOf(id),
                user.getBusinessId(), user.getBranchId(), null, null, user.getRole(), "SUCCESS");
        return getUserSummary(id);
    }

    @Transactional
    public PlatformUserDto.UserSummary toggleStatus(Long id, boolean active) {
        CafeUser user = userRepository.findById(id)
                .orElseThrow(() -> new ResourceNotFoundException("User not found"));
        if ("SUPER_ADMIN".equalsIgnoreCase(user.getRole()) && !active) {
            SecurityUtils.requirePlatformRoles("SUPER_ADMIN");
        }
        user.setActive(active);
        user.setUpdatedAt(LocalDateTime.now(ZoneOffset.UTC));
        userRepository.save(user);
        if (!active) {
            revokeAllUserSessions(id);
        }
        auditLogService.record("USER", active ? "USER_ACTIVATED" : "USER_DEACTIVATED", "USER", String.valueOf(id),
                user.getBusinessId(), user.getBranchId(), null, null, String.valueOf(active), "SUCCESS");
        return getUserSummary(id);
    }

    @Transactional
    public void resetPassword(Long id, String newPassword) {
        CafeUser user = userRepository.findById(id)
                .orElseThrow(() -> new ResourceNotFoundException("User not found"));
        user.setPassword(passwordEncoder.encode(newPassword.trim()));
        user.setMustChangePassword(true);
        user.setFailedLoginAttempts(0);
        user.setLockedUntil(null);
        user.setUpdatedAt(LocalDateTime.now(ZoneOffset.UTC));
        userRepository.save(user);
        revokeAllUserSessions(id);
        auditLogService.record("USER", "USER_PASSWORD_RESET", "USER", String.valueOf(id),
                user.getBusinessId(), user.getBranchId(), null, null, "Password reset", "SUCCESS");
    }

    @Transactional
    public void revokeAllUserSessions(Long userId) {
        LocalDateTime nowUtc = LocalDateTime.now(ZoneOffset.UTC);
        List<LoginSession> activeSessions = loginSessionRepository.findByUserIdAndLoginStatus(userId, "SUCCESS");
        for (LoginSession s : activeSessions) {
            s.setLoginStatus("REVOKED");
            s.setRevokedAtUtc(nowUtc);
            loginSessionRepository.save(s);
        }
        auditLogService.record("USER", "USER_SESSIONS_REVOKED", "USER", String.valueOf(userId),
                null, null, null, null, activeSessions.size() + " sessions revoked", "SUCCESS");
    }

    @Transactional(readOnly = true)
    public PlatformUserDto.UserActivityResponse getUserActivity(Long userId) {
        PlatformUserDto.UserSummary summary = getUserSummary(userId);
        List<SuperAdminAuthDto.SessionItem> sessions = loginSessionRepository
                .findByUserIdOrderByIssuedAtUtcDesc(userId, PageRequest.of(0, 25))
                .getContent().stream()
                .map(s -> SuperAdminAuthDto.SessionItem.builder()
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
                        .build())
                .toList();

        List<PlatformBusinessDto.ActivityItem> audits = auditLogRepository
                .findAllByOrderByCreatedAtUtcDesc(PageRequest.of(0, 50))
                .getContent().stream()
                .filter(a -> userId.equals(a.getUserId()))
                .map(a -> PlatformBusinessDto.ActivityItem.builder()
                        .id(a.getId())
                        .username(a.getUsername())
                        .module(a.getModule())
                        .action(a.getAction())
                        .result(a.getResult())
                        .createdAtUtc(a.getCreatedAtUtc())
                        .build())
                .toList();

        return PlatformUserDto.UserActivityResponse.builder()
                .user(summary)
                .sessions(sessions)
                .auditActivities(audits)
                .build();
    }

    @Transactional(readOnly = true)
    public List<PlatformUserDto.RoleDto> listRoles() {
        Map<Long, String> permById = permissionRepository.findAll().stream()
                .collect(Collectors.toMap(PlatformPermission::getId, PlatformPermission::getCode, (a, b) -> a));
        return roleRepository.findAll().stream().map(r -> {
            List<String> perms = rolePermissionRepository.findByRoleId(r.getId()).stream()
                    .map(rp -> permById.get(rp.getPermissionId()))
                    .filter(Objects::nonNull)
                    .toList();
            return PlatformUserDto.RoleDto.builder()
                    .id(r.getId())
                    .code(r.getCode())
                    .name(r.getName())
                    .scope(r.getScope())
                    .description(r.getDescription())
                    .isSystem(r.getIsSystem())
                    .permissions(perms)
                    .build();
        }).toList();
    }

    @Transactional
    public PlatformUserDto.RoleDto updateRolePermissions(Long roleId, List<String> permCodes) {
        PlatformRole role = roleRepository.findById(roleId)
                .orElseThrow(() -> new ResourceNotFoundException("Role not found"));
        rolePermissionRepository.deleteByRoleId(roleId);
        if (permCodes != null) {
            for (String code : permCodes) {
                permissionRepository.findByCode(code.trim().toUpperCase()).ifPresent(p ->
                        rolePermissionRepository.save(RolePermission.builder().roleId(roleId).permissionId(p.getId()).build()));
            }
        }
        auditLogService.record("ROLE", "ROLE_PERMISSIONS_UPDATED", "ROLE", String.valueOf(roleId),
                null, null, null, null, permCodes, "SUCCESS");
        return listRoles().stream().filter(r -> r.getId().equals(roleId)).findFirst().orElseThrow();
    }

    private PlatformUserDto.UserSummary getUserSummary(Long id) {
        CafeUser u = userRepository.findById(id)
                .orElseThrow(() -> new ResourceNotFoundException("User not found"));
        Map<Long, String> bizNames = businessRepository.findAll().stream()
                .collect(Collectors.toMap(CafeBusiness::getId, CafeBusiness::getBusinessName, (a, b) -> a));
        Map<Long, String> branchNames = branchRepository.findAll().stream()
                .collect(Collectors.toMap(CafeBranch::getId, CafeBranch::getBranchName, (a, b) -> a));
        return toSummary(u, bizNames, branchNames);
    }

    private PlatformUserDto.UserSummary toSummary(CafeUser u, Map<Long, String> bizNames, Map<Long, String> branchNames) {
        return PlatformUserDto.UserSummary.builder()
                .id(u.getId())
                .username(u.getUsername())
                .fullName(u.getFullName())
                .email(u.getEmail())
                .phone(u.getPhone())
                .role(u.getRole())
                .userScope(u.getUserScope())
                .businessId(u.getBusinessId())
                .businessName(u.getBusinessId() != null ? bizNames.getOrDefault(u.getBusinessId(), "Business #" + u.getBusinessId()) : "Platform")
                .branchId(u.getBranchId())
                .branchName(u.getBranchId() != null ? branchNames.getOrDefault(u.getBranchId(), "Branch #" + u.getBranchId()) : (u.getBusinessId() != null ? "All Branches" : "-"))
                .active(u.getActive())
                .twoFactorEnabled(Boolean.TRUE.equals(u.getTwoFactorEnabled()))
                .lastLoginAt(u.getLastLoginAt())
                .createdAt(u.getCreatedAt())
                .build();
    }

    private String resolveScope(String roleCode, String requestedScope) {
        if (PLATFORM_ROLES.contains(roleCode)) return "PLATFORM";
        if (requestedScope != null && !requestedScope.isBlank()) return requestedScope.trim().toUpperCase();
        if ("BRANCH_ADMIN".equals(roleCode) || "MANAGER".equals(roleCode) || "STAFF".equals(roleCode)) return "BRANCH";
        return "BUSINESS";
    }

    private void syncRoleAndScopeLinks(CafeUser user, Long actorId) {
        roleRepository.findByCode(user.getRole()).ifPresent(role -> {
            boolean mapped = userRoleRepository.findByUserId(user.getId()).stream()
                    .anyMatch(ur -> ur.getRoleId().equals(role.getId()));
            if (!mapped) {
                userRoleRepository.save(UserRole.builder().userId(user.getId()).roleId(role.getId()).assignedBy(actorId).build());
            }
        });
        if (user.getBusinessId() != null) {
            BusinessUser bu = businessUserRepository.findByBusinessIdAndUserId(user.getBusinessId(), user.getId())
                    .orElse(BusinessUser.builder().businessId(user.getBusinessId()).userId(user.getId()).build());
            bu.setIsPrimaryOwner("BUSINESS_OWNER".equalsIgnoreCase(user.getRole()));
            bu.setActive(Boolean.TRUE.equals(user.getActive()));
            businessUserRepository.save(bu);
        }
        if (user.getBusinessId() != null && user.getBranchId() != null) {
            BranchUser bru = branchUserRepository.findByBranchIdAndUserId(user.getBranchId(), user.getId())
                    .orElse(BranchUser.builder().businessId(user.getBusinessId()).branchId(user.getBranchId()).userId(user.getId()).build());
            bru.setIsBranchAdmin("BRANCH_ADMIN".equalsIgnoreCase(user.getRole()));
            bru.setActive(Boolean.TRUE.equals(user.getActive()));
            branchUserRepository.save(bru);
        }
    }
}
