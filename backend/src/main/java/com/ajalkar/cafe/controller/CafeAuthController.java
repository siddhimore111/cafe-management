package com.ajalkar.cafe.controller;

import com.ajalkar.cafe.dto.*;
import com.ajalkar.cafe.service.CafeAuthService;
import com.ajalkar.cafe.service.CafePasswordResetService;
import jakarta.validation.Valid;
import lombok.RequiredArgsConstructor;
import org.springframework.http.ResponseEntity;
import org.springframework.security.access.prepost.PreAuthorize;
import org.springframework.web.bind.annotation.*;

import java.util.List;
import java.util.Map;

@RestController
@RequestMapping({"/api/auth", "/auth"})
@RequiredArgsConstructor
public class CafeAuthController {

    private final CafeAuthService authService;
    private final CafePasswordResetService passwordResetService;

    @PostMapping("/login")
    public ResponseEntity<LoginResponseDto> login(@Valid @RequestBody LoginRequestDto request) {
        return ResponseEntity.ok(authService.login(request));
    }

    @PostMapping("/register")
    public ResponseEntity<LoginResponseDto> register(@Valid @RequestBody RegisterUserRequestDto request) {
        return ResponseEntity.ok(authService.register(request));
    }

    @PostMapping("/forgot-password/send-otp")
    public ResponseEntity<ApiResponse<Map<String, Object>>> sendForgotPasswordOtp(@Valid @RequestBody ForgotPasswordRequestDto request) {
        return ResponseEntity.ok(passwordResetService.sendOtp(request));
    }

    @PostMapping("/forgot-password/verify-otp")
    public ResponseEntity<ApiResponse<String>> verifyForgotPasswordOtp(@Valid @RequestBody VerifyOtpRequestDto request) {
        return ResponseEntity.ok(passwordResetService.verifyOtp(request));
    }

    @PostMapping("/forgot-password/reset")
    public ResponseEntity<ApiResponse<String>> resetPasswordWithOtp(@Valid @RequestBody ResetPasswordWithOtpRequestDto request) {
        return ResponseEntity.ok(passwordResetService.resetPassword(request));
    }

    @PreAuthorize("hasAnyRole('ADMIN', 'OWNER', 'MANAGER', 'CAFE_ADMIN', 'BRANCH_ADMIN', 'BRANCH_STAFF', 'CASHIER', 'USER')")
    @GetMapping("/users")
    public ResponseEntity<List<UserDto>> getUsers(@RequestParam(required = false) Long businessId) {
        Long bId = com.ajalkar.cafe.security.SecurityUtils.validateAndGetBusinessId(businessId);
        return ResponseEntity.ok(authService.getUsers(bId));
    }
}
