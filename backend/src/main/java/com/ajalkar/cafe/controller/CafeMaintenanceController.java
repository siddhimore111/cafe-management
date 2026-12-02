package com.ajalkar.cafe.controller;

import com.ajalkar.cafe.service.CafeDatabaseMaintenanceService;
import lombok.RequiredArgsConstructor;
import org.springframework.http.ResponseEntity;
import org.springframework.security.access.prepost.PreAuthorize;
import org.springframework.web.bind.annotation.*;

import java.util.Map;

@RestController
@RequestMapping("/api/cafe/maintenance")
@RequiredArgsConstructor
public class CafeMaintenanceController {

    private final CafeDatabaseMaintenanceService maintenanceService;

    @GetMapping("/db-health")
    @PreAuthorize("hasAnyRole('ADMIN', 'OWNER', 'CAFE_ADMIN', 'USER')")
    public ResponseEntity<CafeDatabaseMaintenanceService.DatabaseHealthReport> getDatabaseHealth() {
        return ResponseEntity.ok(maintenanceService.performDatabaseDiagnostics());
    }

    @PostMapping("/db-clean")
    @PreAuthorize("hasAnyRole('ADMIN', 'OWNER', 'CAFE_ADMIN', 'USER')")
    public ResponseEntity<CafeDatabaseMaintenanceService.DataCleaningResult> cleanDatabase() {
        return ResponseEntity.ok(maintenanceService.performAutomatedDataCleaning());
    }
}
