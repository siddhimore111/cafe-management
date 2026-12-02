package com.ajalkar.cafe.controller;

import com.ajalkar.cafe.dto.CafeDashboardResponseDto;
import com.ajalkar.cafe.service.CafeDashboardService;
import lombok.RequiredArgsConstructor;
import org.springframework.http.ResponseEntity;
import org.springframework.security.access.prepost.PreAuthorize;
import org.springframework.web.bind.annotation.*;

@RestController
@RequestMapping("/api/cafe/dashboard")
@RequiredArgsConstructor
@PreAuthorize("hasAnyRole('ADMIN', 'OWNER', 'MANAGER', 'CAFE_ADMIN', 'BRANCH_ADMIN', 'BRANCH_STAFF', 'CASHIER', 'USER')")
public class CafeDashboardController {

    private final CafeDashboardService dashboardService;

    @GetMapping
    public ResponseEntity<CafeDashboardResponseDto> getDashboardMetrics(@RequestParam(required = false) Long businessId) {
        return ResponseEntity.ok(dashboardService.getDashboardMetrics(businessId));
    }
}
