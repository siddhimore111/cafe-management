package com.ajalkar.cafe.controller;

import com.ajalkar.cafe.dto.LoginRequestDto;
import com.ajalkar.cafe.dto.LoginResponseDto;
import com.ajalkar.cafe.dto.RegisterUserRequestDto;
import com.ajalkar.cafe.dto.UserDto;
import com.ajalkar.cafe.service.CafeAuthService;
import jakarta.validation.Valid;
import lombok.RequiredArgsConstructor;
import org.springframework.http.ResponseEntity;
import org.springframework.security.access.prepost.PreAuthorize;
import org.springframework.web.bind.annotation.*;

import java.util.List;

@RestController
@RequestMapping("/api/auth")
@RequiredArgsConstructor
public class CafeAuthController {

    private final CafeAuthService authService;

    @PostMapping("/login")
    public ResponseEntity<LoginResponseDto> login(@Valid @RequestBody LoginRequestDto request) {
        return ResponseEntity.ok(authService.login(request));
    }

    @PostMapping("/register")
    public ResponseEntity<LoginResponseDto> register(@Valid @RequestBody RegisterUserRequestDto request) {
        return ResponseEntity.ok(authService.register(request));
    }

    @PreAuthorize("hasAnyRole('ADMIN', 'OWNER', 'MANAGER', 'CAFE_ADMIN', 'BRANCH_ADMIN', 'BRANCH_STAFF', 'CASHIER')")
    @GetMapping("/users")
    public ResponseEntity<List<UserDto>> getUsers(@RequestParam(required = false) Long businessId) {
        Long bId = com.ajalkar.cafe.security.SecurityUtils.validateAndGetBusinessId(businessId);
        return ResponseEntity.ok(authService.getUsers(bId));
    }
}
