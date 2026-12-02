package com.ajalkar.cafe.platform.controller;

import com.ajalkar.cafe.dto.ApiResponse;
import com.ajalkar.cafe.dto.ForgotPasswordRequestDto;
import com.ajalkar.cafe.dto.ResetPasswordWithOtpRequestDto;
import com.ajalkar.cafe.dto.VerifyOtpRequestDto;
import com.ajalkar.cafe.platform.dto.SuperAdminAuthDto;
import com.ajalkar.cafe.platform.service.SuperAdminAuthService;
import com.ajalkar.cafe.security.SecurityUtils;
import com.ajalkar.cafe.service.CafePasswordResetService;
import io.swagger.v3.oas.annotations.Operation;
import io.swagger.v3.oas.annotations.tags.Tag;
import jakarta.servlet.http.HttpServletRequest;
import jakarta.validation.Valid;
import lombok.RequiredArgsConstructor;
import org.springframework.data.domain.Page;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.*;

import java.util.Map;

@RestController
@RequiredArgsConstructor
@Tag(name = "Super Admin & Session Authentication", description = "Platform authentication, JWT refresh, session revocation, and 2FA")
public class SuperAdminAuthController {

    private final SuperAdminAuthService authService;
    private final CafePasswordResetService passwordResetService;

    @PostMapping("/api/superadmin/auth/login")
    @Operation(summary = "Super Admin / Platform staff login")
    public ResponseEntity<ApiResponse<SuperAdminAuthDto.AuthResponse>> superAdminLogin(
            @Valid @RequestBody SuperAdminAuthDto.LoginRequest request,
            HttpServletRequest httpRequest
    ) {
        return ResponseEntity.ok(ApiResponse.ok("Login evaluated", authService.login(request, httpRequest)));
    }

    @PostMapping({"/api/superadmin/auth/refresh", "/api/auth/refresh"})
    @Operation(summary = "Refresh JWT access token using active refresh token")
    public ResponseEntity<ApiResponse<SuperAdminAuthDto.AuthResponse>> refreshToken(
            @Valid @RequestBody SuperAdminAuthDto.RefreshRequest request,
            HttpServletRequest httpRequest
    ) {
        return ResponseEntity.ok(ApiResponse.ok("Token refreshed", authService.refresh(request.getRefreshToken(), httpRequest)));
    }

    @PostMapping({"/api/superadmin/auth/logout", "/api/auth/logout"})
    @Operation(summary = "Logout and revoke active JWT session")
    public ResponseEntity<ApiResponse<Void>> logout(
            @RequestHeader(value = "Authorization", required = false) String authHeader
    ) {
        authService.logout(authHeader);
        return ResponseEntity.ok(ApiResponse.ok("Logged out cleanly", null));
    }

    @PostMapping({"/api/superadmin/auth/change-password", "/api/auth/change-password"})
    @Operation(summary = "Change password for authenticated user")
    public ResponseEntity<ApiResponse<Void>> changePassword(
            @Valid @RequestBody SuperAdminAuthDto.ChangePasswordRequest request
    ) {
        authService.changePassword(request);
        return ResponseEntity.ok(ApiResponse.ok("Password changed successfully", null));
    }

    @PostMapping("/api/superadmin/auth/forgot-password/send-otp")
    @Operation(summary = "Send password reset OTP to platform user email")
    public ResponseEntity<ApiResponse<Map<String, Object>>> sendForgotOtp(@Valid @RequestBody ForgotPasswordRequestDto request) {
        return ResponseEntity.ok(passwordResetService.sendOtp(request));
    }

    @PostMapping("/api/superadmin/auth/forgot-password/verify-otp")
    public ResponseEntity<ApiResponse<String>> verifyForgotOtp(@Valid @RequestBody VerifyOtpRequestDto request) {
        return ResponseEntity.ok(passwordResetService.verifyOtp(request));
    }

    @PostMapping("/api/superadmin/auth/forgot-password/reset")
    public ResponseEntity<ApiResponse<String>> resetForgotPassword(@Valid @RequestBody ResetPasswordWithOtpRequestDto request) {
        return ResponseEntity.ok(passwordResetService.resetPassword(request));
    }

    @GetMapping("/api/superadmin/auth/me")
    @Operation(summary = "Get authenticated platform administrator profile")
    public ResponseEntity<ApiResponse<SuperAdminAuthDto.PlatformUserProfile>> getProfile() {
        return ResponseEntity.ok(ApiResponse.ok("Profile fetched", authService.getCurrentProfile()));
    }

    @PostMapping("/api/superadmin/auth/2fa/setup")
    @Operation(summary = "Generate encrypted TOTP 2FA secret and provisioning URI")
    public ResponseEntity<ApiResponse<SuperAdminAuthDto.TwoFactorSetupResponse>> setup2fa() {
        return ResponseEntity.ok(ApiResponse.ok("2FA setup generated", authService.setupTwoFactor()));
    }

    @PostMapping("/api/superadmin/auth/2fa/enable")
    @Operation(summary = "Verify TOTP code and enable 2FA")
    public ResponseEntity<ApiResponse<Void>> enable2fa(@Valid @RequestBody SuperAdminAuthDto.TwoFactorVerifyRequest request) {
        authService.enableTwoFactor(request.getCode());
        return ResponseEntity.ok(ApiResponse.ok("2FA enabled", null));
    }

    @PostMapping("/api/superadmin/auth/2fa/disable")
    @Operation(summary = "Disable 2FA for current platform account")
    public ResponseEntity<ApiResponse<Void>> disable2fa() {
        authService.disableTwoFactor();
        return ResponseEntity.ok(ApiResponse.ok("2FA disabled", null));
    }

    @GetMapping("/api/superadmin/auth/sessions")
    @Operation(summary = "List platform and user login session history")
    public ResponseEntity<ApiResponse<Page<SuperAdminAuthDto.SessionItem>>> listSessions(
            @RequestParam(required = false) Long userId,
            @RequestParam(defaultValue = "0") int page,
            @RequestParam(defaultValue = "20") int size
    ) {
        SecurityUtils.requirePlatformRoles("SUPER_ADMIN", "PLATFORM_ADMIN", "PLATFORM_SUPPORT");
        return ResponseEntity.ok(ApiResponse.ok("Sessions fetched", authService.listSessions(userId, page, size)));
    }

    @DeleteMapping("/api/superadmin/auth/sessions/{jti}")
    @Operation(summary = "Revoke an active session by JTI")
    public ResponseEntity<ApiResponse<Void>> revokeSession(@PathVariable String jti) {
        SecurityUtils.requirePlatformRoles("SUPER_ADMIN", "PLATFORM_ADMIN");
        authService.revokeSession(jti);
        return ResponseEntity.ok(ApiResponse.ok("Session revoked", null));
    }
}
