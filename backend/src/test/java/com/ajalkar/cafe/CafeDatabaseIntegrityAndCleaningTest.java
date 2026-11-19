package com.ajalkar.cafe;

import com.ajalkar.cafe.service.CafeDatabaseMaintenanceService;
import org.junit.jupiter.api.DisplayName;
import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.test.context.SpringBootTest;

import static org.junit.jupiter.api.Assertions.*;

@SpringBootTest
class CafeDatabaseIntegrityAndCleaningTest {

    @Autowired
    private CafeDatabaseMaintenanceService maintenanceService;

    @Test
    @DisplayName("DB Automation: Diagnostics should connect and report valid schema metrics")
    void testDatabaseDiagnostics() {
        CafeDatabaseMaintenanceService.DatabaseHealthReport report = maintenanceService.performDatabaseDiagnostics();
        assertNotNull(report, "Diagnostics report should not be null");
        assertTrue(report.isDatabaseConnected(), "Database should be connected and responsive");
        assertTrue(report.getTotalTables() >= 0, "Tables count should be non-negative");
        assertTrue(report.getTotalMenuItems() >= 0, "Menu items count should be non-negative");
    }

    @Test
    @DisplayName("DB Automation: Data cleaning should execute without constraint errors")
    void testAutomatedDataCleaning() {
        CafeDatabaseMaintenanceService.DataCleaningResult result = maintenanceService.performAutomatedDataCleaning();
        assertNotNull(result, "Cleaning result should not be null");
        assertNotNull(result.getMessage(), "Cleaning result should have a completion message");
        assertTrue(result.getCleanedOrphanOrderItems() >= 0);
        assertTrue(result.getCleanedOrphanKotItems() >= 0);
        assertTrue(result.getFixedOccupiedTables() >= 0);
    }
}
