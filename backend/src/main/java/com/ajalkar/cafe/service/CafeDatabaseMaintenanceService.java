package com.ajalkar.cafe.service;

import lombok.Builder;
import lombok.Data;
import lombok.RequiredArgsConstructor;
import lombok.extern.slf4j.Slf4j;
import org.springframework.jdbc.core.JdbcTemplate;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.util.HashMap;
import java.util.Map;

@Slf4j
@Service
@RequiredArgsConstructor
public class CafeDatabaseMaintenanceService {

    private final JdbcTemplate jdbcTemplate;

    @Data
    @Builder
    public static class DatabaseHealthReport {
        private boolean databaseConnected;
        private int totalTables;
        private int totalOrders;
        private int totalMenuItems;
        private int totalBills;
        private int totalPayments;
        private int totalKots;
        private int orphanedOrderItems;
        private int orphanedKotItems;
        private int orphanedPayments;
        private int stuckOccupiedTables;
    }

    @Data
    @Builder
    public static class DataCleaningResult {
        private int cleanedOrphanOrderItems;
        private int cleanedOrphanKotItems;
        private int cleanedOrphanPayments;
        private int fixedOccupiedTables;
        private String message;
    }

    /**
     * Automated Database Diagnostics & Integrity Check
     */
    public DatabaseHealthReport performDatabaseDiagnostics() {
        log.info("[DB-DIAGNOSTICS] Starting automated database health analysis...");

        boolean connected = false;
        try {
            Integer ping = jdbcTemplate.queryForObject("SELECT 1", Integer.class);
            connected = (ping != null && ping == 1);
        } catch (Exception e) {
            log.error("[DB-DIAGNOSTICS] Connection check failed: {}", e.getMessage());
        }

        int totalTables = queryCountSafe("SELECT COUNT(*) FROM cafe_tables");
        int totalOrders = queryCountSafe("SELECT COUNT(*) FROM cafe_orders");
        int totalMenuItems = queryCountSafe("SELECT COUNT(*) FROM cafe_menu_items");
        int totalBills = queryCountSafe("SELECT COUNT(*) FROM cafe_bills");
        int totalPayments = queryCountSafe("SELECT COUNT(*) FROM cafe_payments");
        int totalKots = queryCountSafe("SELECT COUNT(*) FROM cafe_kots");

        // Integrity checks for orphans
        int orphanOrderItems = queryCountSafe("SELECT COUNT(*) FROM cafe_order_items oi WHERE NOT EXISTS (SELECT 1 FROM cafe_orders o WHERE o.id = oi.order_id)");
        int orphanKotItems = queryCountSafe("SELECT COUNT(*) FROM cafe_kot_items ki WHERE NOT EXISTS (SELECT 1 FROM cafe_kots k WHERE k.id = ki.kot_id)");
        int orphanPayments = queryCountSafe("SELECT COUNT(*) FROM cafe_payments p WHERE p.bill_id IS NOT NULL AND NOT EXISTS (SELECT 1 FROM cafe_bills b WHERE b.id = p.bill_id)");

        // Check tables that are marked OCCUPIED but have no ACTIVE/OPEN orders
        int stuckOccupiedTables = queryCountSafe(
                "SELECT COUNT(*) FROM cafe_tables t WHERE t.status = 'OCCUPIED' AND NOT EXISTS (" +
                "  SELECT 1 FROM cafe_orders o WHERE o.table_id = t.id AND o.status IN ('PENDING', 'PREPARING', 'READY', 'SERVED', 'BILL_REQUESTED', 'OPEN')" +
                ")"
        );

        DatabaseHealthReport report = DatabaseHealthReport.builder()
                .databaseConnected(connected)
                .totalTables(totalTables)
                .totalOrders(totalOrders)
                .totalMenuItems(totalMenuItems)
                .totalBills(totalBills)
                .totalPayments(totalPayments)
                .totalKots(totalKots)
                .orphanedOrderItems(orphanOrderItems)
                .orphanedKotItems(orphanKotItems)
                .orphanedPayments(orphanPayments)
                .stuckOccupiedTables(stuckOccupiedTables)
                .build();

        log.info("[DB-DIAGNOSTICS] Finished analysis: {}", report);
        return report;
    }

    /**
     * Automated Database Data Cleaning Routine
     */
    @Transactional
    public DataCleaningResult performAutomatedDataCleaning() {
        log.info("[DB-CLEANING] Starting automated database data cleaning...");

        // 1. Delete orphan order items
        int cleanedOrphanOrderItems = 0;
        try {
            cleanedOrphanOrderItems = jdbcTemplate.update(
                    "DELETE FROM cafe_order_items WHERE order_id NOT IN (SELECT id FROM cafe_orders)"
            );
        } catch (Exception e) {
            log.warn("[DB-CLEANING] Note on orphan order items: {}", e.getMessage());
        }

        // 2. Delete orphan KOT items
        int cleanedOrphanKotItems = 0;
        try {
            cleanedOrphanKotItems = jdbcTemplate.update(
                    "DELETE FROM cafe_kot_items WHERE kot_id NOT IN (SELECT id FROM cafe_kots)"
            );
        } catch (Exception e) {
            log.warn("[DB-CLEANING] Note on orphan kot items: {}", e.getMessage());
        }

        // 3. Fix tables marked OCCUPIED with no active orders
        int fixedOccupiedTables = 0;
        try {
            fixedOccupiedTables = jdbcTemplate.update(
                    "UPDATE cafe_tables SET status = 'AVAILABLE' WHERE status = 'OCCUPIED' AND id NOT IN (" +
                    "  SELECT DISTINCT table_id FROM cafe_orders WHERE table_id IS NOT NULL AND status IN ('PENDING', 'PREPARING', 'READY', 'SERVED', 'BILL_REQUESTED', 'OPEN')" +
                    ")"
            );
        } catch (Exception e) {
            log.warn("[DB-CLEANING] Note on table status reset: {}", e.getMessage());
        }

        DataCleaningResult result = DataCleaningResult.builder()
                .cleanedOrphanOrderItems(cleanedOrphanOrderItems)
                .cleanedOrphanKotItems(cleanedOrphanKotItems)
                .cleanedOrphanPayments(0)
                .fixedOccupiedTables(fixedOccupiedTables)
                .message("Automated database cleaning completed successfully")
                .build();

        log.info("[DB-CLEANING] Completed: {}", result);
        return result;
    }

    private int queryCountSafe(String sql) {
        try {
            Integer count = jdbcTemplate.queryForObject(sql, Integer.class);
            return count != null ? count : 0;
        } catch (Exception e) {
            log.debug("Safe count query failed (table may not exist or empty): {}", e.getMessage());
            return 0;
        }
    }
}
