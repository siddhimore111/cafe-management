package com.ajalkar.cafe.platform.controller;

import com.ajalkar.cafe.dto.ApiResponse;
import com.ajalkar.cafe.platform.dto.PlatformUserDto;
import com.ajalkar.cafe.platform.service.PlatformUserService;
import com.ajalkar.cafe.security.SecurityUtils;
import io.swagger.v3.oas.annotations.tags.Tag;
import jakarta.validation.Valid;
import lombok.RequiredArgsConstructor;
import org.springframework.data.domain.Page;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.*;

import java.util.List;

@RestController
@RequiredArgsConstructor
@Tag(name = "Super Admin - User, Role & Session Management", description = "Platform and tenant user provisioning, roles, permissions, password resets, and session revocation")
public class PlatformUserController {

    private final PlatformUserService userService;

    @GetMapping("/api/superadmin/users")
    public ResponseEntity<ApiResponse<Page<PlatformUserDto.UserSummary>>> listUsers(
            @RequestParam(required = false) String search,
            @RequestParam(required = false) String userScope,
            @RequestParam(required = false) String role,
            @RequestParam(required = false) Long businessId,
            @RequestParam(required = false) Boolean active,
            @RequestParam(defaultValue = "0") int page,
            @RequestParam(defaultValue = "15") int size
    ) {
        return ResponseEntity.ok(ApiResponse.ok("Users fetched",
                userService.listUsers(search, userScope, role, businessId, active, page, size)));
    }

    @PostMapping("/api/superadmin/users")
    public ResponseEntity<ApiResponse<PlatformUserDto.UserSummary>> createUser(
            @Valid @RequestBody PlatformUserDto.CreateUserRequest req
    ) {
        SecurityUtils.requirePlatformRoles("SUPER_ADMIN", "PLATFORM_ADMIN");
        return ResponseEntity.ok(ApiResponse.ok("User created", userService.createUser(req)));
    }

    @PutMapping("/api/superadmin/users/{id}")
    public ResponseEntity<ApiResponse<PlatformUserDto.UserSummary>> updateUser(
            @PathVariable Long id,
            @RequestBody PlatformUserDto.UpdateUserRequest req
    ) {
        SecurityUtils.requirePlatformRoles("SUPER_ADMIN", "PLATFORM_ADMIN");
        return ResponseEntity.ok(ApiResponse.ok("User updated", userService.updateUser(id, req)));
    }

    @PatchMapping("/api/superadmin/users/{id}/status")
    public ResponseEntity<ApiResponse<PlatformUserDto.UserSummary>> toggleStatus(
            @PathVariable Long id,
            @RequestParam boolean active
    ) {
        SecurityUtils.requirePlatformRoles("SUPER_ADMIN", "PLATFORM_ADMIN");
        return ResponseEntity.ok(ApiResponse.ok("User status updated", userService.toggleStatus(id, active)));
    }

    @PostMapping("/api/superadmin/users/{id}/reset-password")
    public ResponseEntity<ApiResponse<Void>> resetPassword(
            @PathVariable Long id,
            @Valid @RequestBody PlatformUserDto.ResetPasswordRequest req
    ) {
        SecurityUtils.requirePlatformRoles("SUPER_ADMIN", "PLATFORM_ADMIN");
        userService.resetPassword(id, req.getNewPassword());
        return ResponseEntity.ok(ApiResponse.ok("Password reset cleanly", null));
    }

    @GetMapping("/api/superadmin/users/{id}/activity")
    public ResponseEntity<ApiResponse<PlatformUserDto.UserActivityResponse>> getUserActivity(@PathVariable Long id) {
        return ResponseEntity.ok(ApiResponse.ok("User activity fetched", userService.getUserActivity(id)));
    }

    @DeleteMapping("/api/superadmin/users/{id}/sessions")
    public ResponseEntity<ApiResponse<Void>> revokeSessions(@PathVariable Long id) {
        SecurityUtils.requirePlatformRoles("SUPER_ADMIN", "PLATFORM_ADMIN");
        userService.revokeAllUserSessions(id);
        return ResponseEntity.ok(ApiResponse.ok("All active sessions revoked", null));
    }

    @GetMapping("/api/superadmin/roles")
    public ResponseEntity<ApiResponse<List<PlatformUserDto.RoleDto>>> listRoles() {
        return ResponseEntity.ok(ApiResponse.ok("Roles fetched", userService.listRoles()));
    }

    @PutMapping("/api/superadmin/roles/{roleId}/permissions")
    public ResponseEntity<ApiResponse<PlatformUserDto.RoleDto>> updateRolePermissions(
            @PathVariable Long roleId,
            @RequestBody PlatformUserDto.UpdateRolePermissionsRequest req
    ) {
        SecurityUtils.requirePlatformRoles("SUPER_ADMIN");
        return ResponseEntity.ok(ApiResponse.ok("Role permissions updated",
                userService.updateRolePermissions(roleId, req.getPermissions())));
    }
}
