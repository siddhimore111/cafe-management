package com.ajalkar.cafe.service.impl;

import com.ajalkar.cafe.entity.CafeBill;
import com.ajalkar.cafe.entity.CafeKOT;
import com.ajalkar.cafe.entity.CafeOrder;
import com.ajalkar.cafe.entity.CafeTable;
import com.ajalkar.cafe.entity.enums.BillStatus;
import com.ajalkar.cafe.entity.enums.KotStatus;
import com.ajalkar.cafe.entity.enums.TableStatus;
import com.ajalkar.cafe.exception.ResourceNotFoundException;
import com.ajalkar.cafe.repository.CafeBillRepository;
import com.ajalkar.cafe.repository.CafeKOTRepository;
import com.ajalkar.cafe.repository.CafeOrderRepository;
import com.ajalkar.cafe.repository.CafeTableRepository;
import com.ajalkar.cafe.service.CafeTableService;
import lombok.RequiredArgsConstructor;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.time.LocalDateTime;
import java.util.List;

@Service
@RequiredArgsConstructor
public class CafeTableServiceImpl implements CafeTableService {

    private final CafeTableRepository tableRepository;
    private final CafeOrderRepository orderRepository;
    private final CafeBillRepository billRepository;
    private final CafeKOTRepository kotRepository;
    private final com.ajalkar.cafe.service.CafeRealTimeSyncService realTimeSyncService;
    private final com.ajalkar.cafe.repository.CafeBranchRepository branchRepository;

    private void publishTableEvent(CafeTable table, String action, String message) {
        if (realTimeSyncService == null || table == null) return;
        try {
            Long bId = table.getBranchId();
            String branchName = (bId != null && branchRepository != null)
                    ? branchRepository.findByIdAndBusinessId(bId, table.getBusinessId()).map(com.ajalkar.cafe.entity.CafeBranch::getBranchName).orElse("Branch #" + bId)
                    : "Main Branch (HQ)";
            realTimeSyncService.publishEvent(com.ajalkar.cafe.dto.RealTimeEventDto.builder()
                    .eventType("TABLE_UPDATED")
                    .businessId(table.getBusinessId())
                    .branchId(bId)
                    .branchName(branchName)
                    .entityId(String.valueOf(table.getId()))
                    .action(action)
                    .timestamp(System.currentTimeMillis())
                    .message(message != null ? message : ("Table " + table.getTableNumber() + " is now " + table.getStatus()))
                    .payload(table)
                    .build());
        } catch (Exception ignored) {}
    }

    @Override
    public CafeTable getTableById(Long id) {
        CafeTable table = tableRepository.findById(id).orElseThrow(() -> new ResourceNotFoundException("Table not found"));
        com.ajalkar.cafe.security.SecurityUtils.validateBusinessAndBranchAccess(table.getBusinessId(), table.getBranchId());
        return table;
    }

    @Override
    public List<CafeTable> getAllTablesByBusinessId(Long businessId) {
        Long bId = com.ajalkar.cafe.security.SecurityUtils.validateAndGetBusinessId(businessId);
        Long effBranchId = com.ajalkar.cafe.security.SecurityUtils.resolveEffectiveBranchId(null);
        if (effBranchId != null) {
            return tableRepository.findByBusinessIdAndBranchId(bId, effBranchId);
        }
        return tableRepository.findByBusinessId(bId);
    }

    @Override
    @Transactional
    public CafeTable createTable(CafeTable table) {
        Long bId = com.ajalkar.cafe.security.SecurityUtils.validateAndGetBusinessId(table.getBusinessId());
        table.setBusinessId(bId);
        Long effBranchId = com.ajalkar.cafe.security.SecurityUtils.resolveEffectiveBranchId(table.getBranchId());
        if (effBranchId != null) {
            if (branchRepository != null && !branchRepository.findByBusinessId(bId).isEmpty()
                    && branchRepository.findByIdAndBusinessId(effBranchId, bId).isEmpty()) {
                throw new org.springframework.security.access.AccessDeniedException("Access denied: Branch does not belong to your business");
            }
            table.setBranchId(effBranchId);
        } else if (branchRepository != null) {
            branchRepository.findFirstByBusinessIdOrderByIdAsc(bId).ifPresent(b -> table.setBranchId(b.getId()));
        }
        if (table.getStatus() == null) {
            table.setStatus(TableStatus.AVAILABLE);
        }
        CafeTable saved = tableRepository.save(table);
        publishTableEvent(saved, "CREATE", "Table " + saved.getTableNumber() + " created");
        return saved;
    }

    @Override
    @Transactional
    public CafeTable updateTable(Long id, CafeTable tableDetails) {
        CafeTable table = getTableById(id);
        table.setTableNumber(tableDetails.getTableNumber());
        table.setSeatingCapacity(tableDetails.getSeatingCapacity());
        table.setSection(tableDetails.getSection());
        if (tableDetails.getNote() != null) table.setNote(tableDetails.getNote());
        CafeTable saved = tableRepository.save(table);
        publishTableEvent(saved, "UPDATE", "Table " + saved.getTableNumber() + " details updated");
        return saved;
    }

    @Override
    @Transactional
    public void deleteTable(Long id) {
        CafeTable table = getTableById(id);
        if (table.getStatus() == TableStatus.OCCUPIED || table.getStatus() == TableStatus.BILLED || table.getStatus() == TableStatus.BILLING) {
            throw new IllegalArgumentException("Cannot delete an occupied or billed table.");
        }
        tableRepository.delete(table);
        publishTableEvent(table, "DELETE", "Table " + table.getTableNumber() + " deleted");
    }

    @Override
    @Transactional
    public CafeTable updateTableStatus(Long tableId, String status) {
        return updateTableStatus(tableId, status, null, null, null);
    }

    @Override
    @Transactional
    public CafeTable updateTableStatus(Long tableId, String status, String note, Integer guests, String time) {
        CafeTable table = getTableById(tableId);
        TableStatus targetStatus = TableStatus.valueOf(status.toUpperCase());
        
        if (targetStatus == TableStatus.AVAILABLE) {
            return freeTable(tableId);
        }

        table.setStatus(targetStatus);
        if (note != null) table.setNote(note);
        if (guests != null) table.setGuests(guests);
        if (time != null) table.setTime(time);
        CafeTable saved = tableRepository.save(table);
        publishTableEvent(saved, "UPDATE", "Table " + saved.getTableNumber() + " is now " + saved.getStatus());
        return saved;
    }

    @Override
    @Transactional
    public CafeTable completeCleaning(Long tableId) {
        return freeTable(tableId);
    }

    @Override
    @Transactional
    public CafeTable occupyTableForOrder(Long tableId, Long orderId, String orderNumber, Integer guests) {
        CafeTable table = getTableById(tableId);
        table.setStatus(TableStatus.OCCUPIED);
        table.setCurrentOrderId(orderId);
        table.setCurrentOrderNumber(orderNumber);
        if (guests != null) {
            table.setGuests(guests);
        }
        table.setTime("Just now");
        CafeTable saved = tableRepository.save(table);
        publishTableEvent(saved, "UPDATE", "Table " + saved.getTableNumber() + " occupied with Order " + orderNumber);
        return saved;
    }

    @Override
    @Transactional
    public CafeTable freeTable(Long tableId) {
        CafeTable table = getTableById(tableId);
        
        List<CafeTable> mergedTables = tableRepository.findByBusinessId(table.getBusinessId()).stream()
                .filter(t -> t.getMergedIntoTable() != null && t.getMergedIntoTable().getId().equals(tableId))
                .toList();
                
        for (CafeTable mergedTable : mergedTables) {
            mergedTable.setStatus(TableStatus.AVAILABLE);
            mergedTable.setCurrentOrderId(null);
            mergedTable.setCurrentOrderNumber(null);
            mergedTable.setGuests(null);
            mergedTable.setNote(null);
            mergedTable.setTime(null);
            mergedTable.setMergedIntoTable(null);
            tableRepository.save(mergedTable);
        }
        
        // If table had an active order that is freeing up, ensure any lingering KOTs are marked SERVED
        if (table.getCurrentOrderId() != null) {
            List<CafeKOT> tableKots = kotRepository.findByOrderId(table.getCurrentOrderId());
            for (CafeKOT kot : tableKots) {
                if (kot.getStatus() != KotStatus.SERVED && kot.getStatus() != KotStatus.CANCELLED) {
                    kot.setStatus(KotStatus.SERVED);
                    if (kot.getServedAt() == null) {
                        kot.setServedAt(LocalDateTime.now());
                    }
                    kotRepository.save(kot);
                }
            }
        }

        table.setStatus(TableStatus.AVAILABLE);
        table.setCurrentOrderId(null);
        table.setCurrentOrderNumber(null);
        table.setGuests(null);
        table.setNote(null);
        table.setTime(null);
        CafeTable saved = tableRepository.save(table);
        publishTableEvent(saved, "UPDATE", "Table " + saved.getTableNumber() + " is now AVAILABLE");
        return saved;
    }

    @Override
    @Transactional
    public CafeTable transferTable(Long fromTableId, Long toTableId) {
        CafeTable fromTable = getTableById(fromTableId);
        CafeTable toTable = getTableById(toTableId);

        if (fromTable.getStatus() != TableStatus.OCCUPIED && fromTable.getStatus() != TableStatus.BILLED && fromTable.getStatus() != TableStatus.BILLING) {
            throw new IllegalArgumentException("Source table is not occupied.");
        }
        if (toTable.getStatus() != TableStatus.AVAILABLE) {
            throw new IllegalArgumentException("Target table is not available.");
        }

        toTable.setStatus(fromTable.getStatus());
        toTable.setCurrentOrderId(fromTable.getCurrentOrderId());
        toTable.setCurrentOrderNumber(fromTable.getCurrentOrderNumber());
        toTable.setGuests(fromTable.getGuests());
        toTable.setTime(fromTable.getTime());
        toTable.setNote(fromTable.getNote());

        // Update active CafeOrder if exists
        if (fromTable.getCurrentOrderId() != null) {
            orderRepository.findById(fromTable.getCurrentOrderId()).ifPresent(order -> {
                order.setTableId(toTable.getId());
                order.setTableNumber(toTable.getTableNumber());
                orderRepository.save(order);

                billRepository.findByOrderId(order.getId()).ifPresent(bill -> {
                    bill.setTableId(toTable.getId());
                    bill.setTableNumber(toTable.getTableNumber());
                    billRepository.save(bill);
                });

                List<CafeKOT> kots = kotRepository.findByOrderId(order.getId());
                for (CafeKOT kot : kots) {
                    kot.setTableId(toTable.getId());
                    kot.setTableNumber(toTable.getTableNumber());
                    kotRepository.save(kot);
                }
            });
        } else if (fromTable.getCurrentOrderNumber() != null) {
            orderRepository.findByOrderNumber(fromTable.getCurrentOrderNumber()).ifPresent(order -> {
                order.setTableId(toTable.getId());
                order.setTableNumber(toTable.getTableNumber());
                orderRepository.save(order);

                billRepository.findByOrderId(order.getId()).ifPresent(bill -> {
                    bill.setTableId(toTable.getId());
                    bill.setTableNumber(toTable.getTableNumber());
                    billRepository.save(bill);
                });

                List<CafeKOT> kots = kotRepository.findByOrderId(order.getId());
                for (CafeKOT kot : kots) {
                    kot.setTableId(toTable.getId());
                    kot.setTableNumber(toTable.getTableNumber());
                    kotRepository.save(kot);
                }
            });
        }

        fromTable.setStatus(TableStatus.CLEANING);
        fromTable.setCurrentOrderId(null);
        fromTable.setCurrentOrderNumber(null);
        fromTable.setGuests(null);
        fromTable.setTime(null);
        fromTable.setNote("Cleaning in progress");

        tableRepository.save(fromTable);
        CafeTable savedTo = tableRepository.save(toTable);
        publishTableEvent(fromTable, "UPDATE", "Table " + fromTable.getTableNumber() + " transferred to Table " + toTable.getTableNumber());
        publishTableEvent(savedTo, "UPDATE", "Table " + toTable.getTableNumber() + " received transfer from Table " + fromTable.getTableNumber());
        return savedTo;
    }

    @Override
    @Transactional
    public CafeTable mergeTables(Long primaryTableId, Long secondaryTableId) {
        CafeTable primaryTable = getTableById(primaryTableId);
        CafeTable secondaryTable = getTableById(secondaryTableId);

        if (primaryTable.getStatus() != TableStatus.OCCUPIED) {
            throw new IllegalArgumentException("Primary table must be occupied with an active order.");
        }
        if (secondaryTable.getStatus() != TableStatus.AVAILABLE) {
            throw new IllegalArgumentException("Secondary table must be available to merge.");
        }

        secondaryTable.setStatus(TableStatus.OCCUPIED);
        secondaryTable.setCurrentOrderId(primaryTable.getCurrentOrderId());
        secondaryTable.setCurrentOrderNumber(primaryTable.getCurrentOrderNumber());
        secondaryTable.setMergedIntoTable(primaryTable);
        
        if (primaryTable.getGuests() != null && secondaryTable.getGuests() != null) {
             primaryTable.setGuests(primaryTable.getGuests() + secondaryTable.getGuests());
             tableRepository.save(primaryTable);
        }

        CafeTable savedSecondary = tableRepository.save(secondaryTable);
        publishTableEvent(primaryTable, "UPDATE", "Table " + primaryTable.getTableNumber() + " merged with Table " + secondaryTable.getTableNumber());
        publishTableEvent(savedSecondary, "UPDATE", "Table " + secondaryTable.getTableNumber() + " merged into Table " + primaryTable.getTableNumber());
        return savedSecondary;
    }

    @Override
    @Transactional
    public List<CafeTable> syncTablesCount(Long businessId, int targetCount, String prefix) {
        return syncTablesCount(businessId, null, targetCount, prefix);
    }

    @Override
    @Transactional
    public List<CafeTable> syncTablesCount(Long businessId, Long branchId, int targetCount, String prefix) {
        Long bId = com.ajalkar.cafe.security.SecurityUtils.validateAndGetBusinessId(businessId);
        Long effBranchId = com.ajalkar.cafe.security.SecurityUtils.resolveEffectiveBranchId(branchId);
        if (effBranchId == null && branchRepository != null) {
            effBranchId = branchRepository.findFirstByBusinessIdOrderByIdAsc(bId)
                    .map(com.ajalkar.cafe.entity.CafeBranch::getId)
                    .orElse(null);
        }
        if (effBranchId != null && branchRepository != null && !branchRepository.findByBusinessId(bId).isEmpty()
                && branchRepository.findByIdAndBusinessId(effBranchId, bId).isEmpty()) {
            throw new org.springframework.security.access.AccessDeniedException("Access denied: Branch does not belong to your business");
        }

        List<CafeTable> existing = effBranchId != null
                ? tableRepository.findByBusinessIdAndBranchId(bId, effBranchId)
                : tableRepository.findByBusinessId(bId);
        int currentCount = existing.size();
        if (targetCount > currentCount) {
            for (int i = currentCount + 1; i <= targetCount; i++) {
                CafeTable t = new CafeTable();
                t.setBusinessId(bId);
                t.setBranchId(effBranchId);
                t.setTableNumber((prefix != null ? prefix : "T") + i);
                t.setSeatingCapacity(4);
                t.setStatus(TableStatus.AVAILABLE);
                t.setSection(i > 8 ? "Terrace" : "Main Hall");
                tableRepository.save(t);
            }
        } else if (targetCount < currentCount) {
            int removeCount = currentCount - targetCount;
            for (int i = existing.size() - 1; i >= 0 && removeCount > 0; i--) {
                if (TableStatus.AVAILABLE.equals(existing.get(i).getStatus())) {
                    tableRepository.delete(existing.get(i));
                    removeCount--;
                }
            }
        }
        List<CafeTable> result = effBranchId != null
                ? tableRepository.findByBusinessIdAndBranchId(bId, effBranchId)
                : tableRepository.findByBusinessId(bId);
        if (realTimeSyncService != null) {
            realTimeSyncService.publishEvent(com.ajalkar.cafe.dto.RealTimeEventDto.builder()
                    .eventType("TABLE_UPDATED")
                    .businessId(bId)
                    .branchId(effBranchId)
                    .action("UPDATE")
                    .timestamp(System.currentTimeMillis())
                    .message("Tables synced to count: " + targetCount)
                    .build());
        }
        return result;
    }
}
