package com.ajalkar.cafe.service;

import com.ajalkar.cafe.entity.CafeTable;
import java.util.List;

public interface CafeTableService {
    List<CafeTable> getAllTablesByBusinessId(Long businessId);
    CafeTable getTableById(Long id);
    CafeTable createTable(CafeTable table);
    CafeTable updateTable(Long id, CafeTable table);
    void deleteTable(Long id);
    CafeTable updateTableStatus(Long tableId, String status);
    CafeTable updateTableStatus(Long tableId, String status, String note, Integer guests, String time);
    CafeTable completeCleaning(Long tableId);
    CafeTable occupyTableForOrder(Long tableId, Long orderId, String orderNumber, Integer guests);
    CafeTable freeTable(Long tableId);
    CafeTable transferTable(Long fromTableId, Long toTableId);
    CafeTable mergeTables(Long primaryTableId, Long secondaryTableId);
    List<CafeTable> syncTablesCount(Long businessId, int targetCount, String prefix);
    List<CafeTable> syncTablesCount(Long businessId, Long branchId, int targetCount, String prefix);
}
