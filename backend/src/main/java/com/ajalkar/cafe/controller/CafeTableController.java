package com.ajalkar.cafe.controller;

import com.ajalkar.cafe.dto.CreateTableRequestDto;
import com.ajalkar.cafe.dto.MergeTableRequestDto;
import com.ajalkar.cafe.dto.TransferTableRequestDto;
import com.ajalkar.cafe.dto.UpdateStatusRequestDto;
import com.ajalkar.cafe.entity.CafeTable;
import com.ajalkar.cafe.service.CafeTableService;
import jakarta.validation.Valid;
import lombok.RequiredArgsConstructor;
import org.springframework.http.ResponseEntity;
import org.springframework.security.access.prepost.PreAuthorize;
import org.springframework.web.bind.annotation.*;

import java.util.List;

@RestController
@RequestMapping("/api/cafe/tables")
@RequiredArgsConstructor
public class CafeTableController {

    private final CafeTableService tableService;

    @GetMapping
    public ResponseEntity<List<CafeTable>> getAllTables(
            @RequestParam(required = false) Long businessId,
            @RequestParam(required = false) Long branchId,
            @RequestParam(required = false) String status) {
        Long bId = com.ajalkar.cafe.security.SecurityUtils.validateAndGetBusinessId(businessId);
        List<CafeTable> tables = tableService.getAllTablesByBusinessId(bId);
        if (branchId != null) {
            List<CafeTable> branchTables = tables.stream()
                    .filter(t -> {
                        Long br = t.getBranchId() != null ? t.getBranchId() : 1L;
                        return branchId.equals(br);
                    })
                    .toList();
            if (!branchTables.isEmpty()) {
                tables = branchTables;
            }
        }
        if (status != null && !status.equalsIgnoreCase("ALL")) {
            tables = tables.stream()
                    .filter(t -> t.getStatus() != null && t.getStatus().name().equalsIgnoreCase(status))
                    .toList();
        }
        return ResponseEntity.ok(tables);
    }

    @GetMapping("/{id}")
    public ResponseEntity<CafeTable> getTableById(@PathVariable Long id) {
        try {
            return ResponseEntity.ok(tableService.getTableById(id));
        } catch (org.springframework.security.access.AccessDeniedException ex) {
            throw ex;
        } catch (Exception ex) {
            return ResponseEntity.noContent().build();
        }
    }

    @PreAuthorize("hasAnyRole('ADMIN', 'OWNER', 'MANAGER', 'CAFE_ADMIN', 'BRANCH_ADMIN')")
    @PostMapping
    public ResponseEntity<CafeTable> createTable(@Valid @RequestBody CreateTableRequestDto request) {
        Long bId = com.ajalkar.cafe.security.SecurityUtils.validateAndGetBusinessId(request.getBusinessId());
        CafeTable table = new CafeTable();
        table.setBusinessId(bId);
        if (request.getBranchId() != null) {
            table.setBranchId(request.getBranchId());
        }
        table.setTableNumber(request.getTableNumber());
        table.setSeatingCapacity(request.getSeatingCapacity());
        table.setSection(request.getSection());
        return ResponseEntity.ok(tableService.createTable(table));
    }

    @PreAuthorize("hasAnyRole('ADMIN', 'OWNER', 'MANAGER', 'CAFE_ADMIN', 'BRANCH_ADMIN')")
    @PutMapping("/{id}")
    public ResponseEntity<CafeTable> updateTable(@PathVariable Long id, @Valid @RequestBody CreateTableRequestDto request) {
        Long bId = com.ajalkar.cafe.security.SecurityUtils.validateAndGetBusinessId(request.getBusinessId());
        CafeTable table = new CafeTable();
        table.setBusinessId(bId);
        if (request.getBranchId() != null) {
            table.setBranchId(request.getBranchId());
        }
        table.setTableNumber(request.getTableNumber());
        table.setSeatingCapacity(request.getSeatingCapacity());
        table.setSection(request.getSection());
        return ResponseEntity.ok(tableService.updateTable(id, table));
    }

    @PreAuthorize("hasAnyRole('ADMIN', 'OWNER', 'MANAGER', 'CAFE_ADMIN', 'BRANCH_ADMIN')")
    @DeleteMapping("/{id}")
    public ResponseEntity<Void> deleteTable(@PathVariable Long id) {
        tableService.deleteTable(id);
        return ResponseEntity.noContent().build();
    }

    @PutMapping("/{id}/status")
    public ResponseEntity<CafeTable> updateTableStatus(@PathVariable Long id, @Valid @RequestBody UpdateStatusRequestDto request) {
        return ResponseEntity.ok(tableService.updateTableStatus(
                id,
                request.getStatus(),
                request.getNote(),
                request.getGuests(),
                request.getTime()
        ));
    }

    @PutMapping("/{id}/clean")
    public ResponseEntity<CafeTable> completeCleaning(@PathVariable Long id) {
        return ResponseEntity.ok(tableService.completeCleaning(id));
    }

    @PutMapping("/{id}/transfer")
    public ResponseEntity<CafeTable> transferTable(@PathVariable Long id, @Valid @RequestBody TransferTableRequestDto request) {
        return ResponseEntity.ok(tableService.transferTable(id, request.getTargetTableId()));
    }

    @PutMapping("/{id}/merge")
    public ResponseEntity<CafeTable> mergeTable(@PathVariable Long id, @Valid @RequestBody MergeTableRequestDto request) {
        return ResponseEntity.ok(tableService.mergeTables(id, request.getTargetTableId()));
    }

    @PostMapping("/sync-count")
    public ResponseEntity<List<CafeTable>> syncTablesCount(
            @RequestParam(required = false) Long businessId,
            @RequestParam int targetCount,
            @RequestParam(required = false, defaultValue = "T") String prefix) {
        Long bId = com.ajalkar.cafe.security.SecurityUtils.validateAndGetBusinessId(businessId);
        return ResponseEntity.ok(tableService.syncTablesCount(bId, targetCount, prefix));
    }
}
