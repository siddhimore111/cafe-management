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
    private final com.ajalkar.cafe.repository.CafeTableRepository tableRepository;
    private final com.ajalkar.cafe.repository.CafeOrderRepository orderRepository;
    private final com.ajalkar.cafe.repository.CafeBillRepository billRepository;

    @GetMapping
    public ResponseEntity<List<CafeTable>> getAllTables(
            @RequestParam(required = false) Long businessId,
            @RequestParam(required = false) Long branchId,
            @RequestParam(required = false) String status) {
        Long bId = com.ajalkar.cafe.security.SecurityUtils.validateAndGetBusinessId(businessId);
        Long effBranchId = branchId != null ? branchId : 1L;
        List<CafeTable> tables = tableRepository.findByBusinessIdAndBranchId(bId, effBranchId);

        // If this branch has NO tables seeded yet, auto-seed default tables T1-T12 for this branch!
        if (tables.isEmpty()) {
            List<CafeTable> newTables = new java.util.ArrayList<>();
            for (int i = 1; i <= 12; i++) {
                String section = i <= 6 ? "Main Hall" : i <= 9 ? "Terrace" : "Private Dining";
                int capacity = (i == 5 || i == 12) ? 6 : (i == 10) ? 8 : (i % 2 == 0) ? 4 : 2;
                newTables.add(CafeTable.builder()
                        .businessId(bId)
                        .branchId(effBranchId)
                        .tableNumber("T" + i)
                        .seatingCapacity(capacity)
                        .status(com.ajalkar.cafe.entity.enums.TableStatus.AVAILABLE)
                        .section(section)
                        .build());
            }
            tables = tableRepository.saveAll(newTables);
        }

        // Dynamically reconcile table statuses with active orders and unsettled bills so tables with active orders/bills are NEVER reported as AVAILABLE!
        try {
            List<com.ajalkar.cafe.entity.CafeOrder> branchOrders = orderRepository.findByBusinessIdAndBranchId(bId, effBranchId);
            List<com.ajalkar.cafe.entity.CafeBill> branchBills = billRepository.findByBusinessIdAndBranchId(bId, effBranchId);

            for (CafeTable table : tables) {
                // Find active order for this table
                com.ajalkar.cafe.entity.CafeOrder activeOrder = branchOrders.stream()
                        .filter(o -> o.getStatus() != null &&
                                o.getStatus() != com.ajalkar.cafe.entity.enums.OrderStatus.COMPLETED &&
                                o.getStatus() != com.ajalkar.cafe.entity.enums.OrderStatus.CANCELLED &&
                                o.getStatus() != com.ajalkar.cafe.entity.enums.OrderStatus.PAID &&
                                ((table.getId() != null && table.getId().equals(o.getTableId())) ||
                                 (table.getTableNumber() != null && table.getTableNumber().equalsIgnoreCase(o.getTableNumber()))))
                        .findFirst()
                        .orElse(null);

                // Find unsettled bill for this table or active order
                com.ajalkar.cafe.entity.CafeBill unsettledBill = branchBills.stream()
                        .filter(b -> b.getStatus() != null &&
                                b.getStatus() != com.ajalkar.cafe.entity.enums.BillStatus.PAID &&
                                b.getStatus() != com.ajalkar.cafe.entity.enums.BillStatus.CANCELLED &&
                                ((activeOrder != null && ((b.getOrderId() != null && b.getOrderId().equals(activeOrder.getId())) ||
                                                          (b.getOrderNumber() != null && b.getOrderNumber().equalsIgnoreCase(activeOrder.getOrderNumber())))) ||
                                 (table.getId() != null && table.getId().equals(b.getTableId())) ||
                                 (table.getTableNumber() != null && table.getTableNumber().equalsIgnoreCase(b.getTableNumber()))))
                        .findFirst()
                        .orElse(null);

                if (activeOrder != null || unsettledBill != null) {
                    com.ajalkar.cafe.entity.enums.TableStatus targetStatus =
                            (unsettledBill != null || (activeOrder != null && activeOrder.getStatus() == com.ajalkar.cafe.entity.enums.OrderStatus.BILL_REQUESTED))
                            ? com.ajalkar.cafe.entity.enums.TableStatus.BILLING
                            : com.ajalkar.cafe.entity.enums.TableStatus.OCCUPIED;

                    Long orderId = activeOrder != null ? activeOrder.getId() : (unsettledBill != null ? unsettledBill.getOrderId() : null);
                    String orderNumber = activeOrder != null ? activeOrder.getOrderNumber() : (unsettledBill != null ? unsettledBill.getOrderNumber() : null);

                    if (table.getStatus() != targetStatus ||
                        (orderId != null && !orderId.equals(table.getCurrentOrderId())) ||
                        (orderNumber != null && !orderNumber.equals(table.getCurrentOrderNumber()))) {
                        table.setStatus(targetStatus);
                        if (orderId != null) table.setCurrentOrderId(orderId);
                        if (orderNumber != null) table.setCurrentOrderNumber(orderNumber);
                        tableRepository.save(table);
                    }
                } else if (table.getStatus() == com.ajalkar.cafe.entity.enums.TableStatus.OCCUPIED || table.getStatus() == com.ajalkar.cafe.entity.enums.TableStatus.BILLING) {
                    table.setStatus(com.ajalkar.cafe.entity.enums.TableStatus.AVAILABLE);
                    table.setCurrentOrderId(null);
                    table.setCurrentOrderNumber(null);
                    tableRepository.save(table);
                }
            }
        } catch (Exception ignored) {}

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
