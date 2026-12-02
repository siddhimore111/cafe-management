package com.ajalkar.cafe.service.impl;

import com.ajalkar.cafe.dto.*;
import com.ajalkar.cafe.entity.*;
import com.ajalkar.cafe.entity.enums.*;
import com.ajalkar.cafe.exception.ResourceNotFoundException;
import com.ajalkar.cafe.repository.*;
import com.ajalkar.cafe.service.CafeOrderService;
import com.ajalkar.cafe.service.CafeTableService;
import com.ajalkar.cafe.service.CafeSettingService;
import com.ajalkar.cafe.security.SecurityUtils;
import com.ajalkar.cafe.util.CafeMapper;
import lombok.RequiredArgsConstructor;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.math.BigDecimal;
import java.math.RoundingMode;
import java.time.LocalDateTime;
import java.util.*;
import java.util.stream.Collectors;

@Service
@RequiredArgsConstructor
public class CafeOrderServiceImpl implements CafeOrderService {

    private final CafeOrderRepository orderRepository;
    private final CafeMenuItemRepository menuItemRepository;
    private final CafeKOTRepository kotRepository;
    private final CafeBillRepository billRepository;
    private final CafeTableRepository tableRepository;
    private final CafeTableService tableService;
    private final CafeSettingService settingService;
    private final com.ajalkar.cafe.service.CafeBillingCalculationService billingCalculationService;
    private final com.ajalkar.cafe.service.CafeRealTimeSyncService realTimeSyncService;
    private final com.ajalkar.cafe.repository.CafeBranchRepository branchRepository;

    private String resolveBranchName(Long branchId) {
        if (branchId == null || branchRepository == null) return "Main Branch (HQ)";
        return branchRepository.findById(branchId).map(com.ajalkar.cafe.entity.CafeBranch::getBranchName).orElse("Branch #" + branchId);
    }

    private Long resolveAuthorizedBranchId(Long businessId, Long preferredBranchId) {
        Long effBranch = com.ajalkar.cafe.security.SecurityUtils.resolveEffectiveBranchId(preferredBranchId);
        if (effBranch != null) {
            com.ajalkar.cafe.security.SecurityUtils.validateBranchAccess(effBranch);
            if (branchRepository != null && !branchRepository.findByBusinessId(businessId).isEmpty()
                    && branchRepository.findByIdAndBusinessId(effBranch, businessId).isEmpty()) {
                throw new org.springframework.security.access.AccessDeniedException("Access denied: Branch does not belong to your business");
            }
            return effBranch;
        }
        if (branchRepository != null) {
            List<com.ajalkar.cafe.entity.CafeBranch> bizBranches = branchRepository.findByBusinessId(businessId);
            if (!bizBranches.isEmpty()) {
                return bizBranches.get(0).getId();
            }
        }
        return 1L;
    }

    private void publishOrderEvent(CafeOrder order, String action, String message) {
        if (realTimeSyncService == null || order == null) return;
        try {
            Long bId = order.getBranchId() != null ? order.getBranchId() : 1L;
            String branchName = resolveBranchName(bId);
            realTimeSyncService.publishEvent(com.ajalkar.cafe.dto.RealTimeEventDto.builder()
                    .eventType("CREATE".equalsIgnoreCase(action) ? "ORDER_CREATED" : "ORDER_UPDATED")
                    .businessId(order.getBusinessId())
                    .branchId(bId)
                    .branchName(branchName)
                    .entityId(String.valueOf(order.getId()))
                    .action(action)
                    .timestamp(System.currentTimeMillis())
                    .message(message != null ? message : ("Order " + order.getOrderNumber() + " at " + branchName))
                    .payload(com.ajalkar.cafe.util.CafeMapper.mapToOrderDto(order))
                    .build());
        } catch (Exception ignored) {}
    }

    private void publishTableEvent(CafeTable table, String action, String message) {
        if (realTimeSyncService == null || table == null) return;
        try {
            Long bId = table.getBranchId() != null ? table.getBranchId() : 1L;
            String branchName = resolveBranchName(bId);
            realTimeSyncService.publishEvent(com.ajalkar.cafe.dto.RealTimeEventDto.builder()
                    .eventType("TABLE_UPDATED")
                    .businessId(table.getBusinessId())
                    .branchId(bId)
                    .branchName(branchName)
                    .entityId(String.valueOf(table.getId()))
                    .action(action)
                    .timestamp(System.currentTimeMillis())
                    .message(message != null ? message : ("Table " + table.getTableNumber() + " updated at " + branchName))
                    .payload(table)
                    .build());
        } catch (Exception ignored) {}
    }

    private void publishBillEvent(CafeBill bill, String action) {
        if (realTimeSyncService == null || bill == null) return;
        try {
            Long bId = bill.getBranchId() != null ? bill.getBranchId() : 1L;
            String branchName = resolveBranchName(bId);
            realTimeSyncService.publishEvent(com.ajalkar.cafe.dto.RealTimeEventDto.builder()
                    .eventType("CREATE".equalsIgnoreCase(action) ? "BILL_CREATED" : "BILL_UPDATED")
                    .businessId(bill.getBusinessId())
                    .branchId(bId)
                    .branchName(branchName)
                    .entityId(bill.getBillNumber() != null ? bill.getBillNumber() : bill.getId())
                    .action(action)
                    .timestamp(System.currentTimeMillis())
                    .message("Bill " + bill.getBillNumber() + " (₹" + bill.getGrandTotal() + ") at " + branchName)
                    .payload(bill)
                    .build());
        } catch (Exception ignored) {}
    }

    private void publishKotEvent(CafeKOT kot, String action, String message) {
        if (realTimeSyncService == null || kot == null) return;
        try {
            Long bId = kot.getBranchId() != null ? kot.getBranchId() : 1L;
            String branchName = resolveBranchName(bId);
            realTimeSyncService.publishEvent(com.ajalkar.cafe.dto.RealTimeEventDto.builder()
                    .eventType("CREATE".equalsIgnoreCase(action) ? "KOT_CREATED" : "KOT_UPDATED")
                    .businessId(kot.getBusinessId())
                    .branchId(bId)
                    .branchName(branchName)
                    .entityId(kot.getKotNumber() != null ? kot.getKotNumber() : String.valueOf(kot.getId()))
                    .action(action)
                    .timestamp(System.currentTimeMillis())
                    .message(message != null ? message : ("KOT " + kot.getKotNumber() + " at " + branchName))
                    .payload(com.ajalkar.cafe.util.CafeMapper.mapToKOTDto(kot))
                    .build());
        } catch (Exception ignored) {}
    }

    @Override
    @Transactional(readOnly = true)
    public List<CafeOrder> getAllOrders(Long businessId, String status, Long tableId) {
        return getAllOrders(businessId, null, status, tableId);
    }

    @Override
    @Transactional(readOnly = true)
    public List<CafeOrder> getAllOrders(Long businessId, Long branchId, String status, Long tableId) {
        Long bId = com.ajalkar.cafe.security.SecurityUtils.validateAndGetBusinessId(businessId);
        Long effBranchId = com.ajalkar.cafe.security.SecurityUtils.resolveEffectiveBranchId(branchId);
        List<CafeOrder> orders = orderRepository.findByBusinessId(bId);
        if (effBranchId != null) {
            orders = orders.stream()
                    .filter(o -> effBranchId.equals(o.getBranchId()))
                    .collect(Collectors.toList());
        }
        if (status != null && !status.equalsIgnoreCase("ALL")) {
            orders = orders.stream().filter(o -> status.equalsIgnoreCase(o.getStatus().name())).collect(Collectors.toList());
        }
        if (tableId != null) {
            orders = orders.stream().filter(o -> tableId.equals(o.getTableId())).collect(Collectors.toList());
        }
        orders.forEach(o -> {
            if (o.getItems() != null) {
                o.getItems().size();
            }
        });
        return orders;
    }

    @Override
    @Transactional(readOnly = true)
    public CafeOrder getOrderById(Long orderId) {
        CafeOrder order = orderRepository.findById(orderId)
                .orElseThrow(() -> new ResourceNotFoundException("Order not found with ID: " + orderId));
        com.ajalkar.cafe.security.SecurityUtils.validateBusinessAndBranchAccess(order.getBusinessId(), order.getBranchId());
        if (order.getItems() != null) order.getItems().size();
        return order;
    }

    @Override
    @Transactional(readOnly = true)
    public CafeOrder getOrderByTableId(Long tableId, String tableNumber) {
        return getOrderByTableId(tableId, tableNumber, null);
    }

    @Override
    @Transactional(readOnly = true)
    public CafeOrder getOrderByTableId(Long tableId, String tableNumber, Long branchId) {
        Long authBizId = com.ajalkar.cafe.security.SecurityUtils.validateAndGetBusinessId(null);
        Long effBranchId = com.ajalkar.cafe.security.SecurityUtils.resolveEffectiveBranchId(branchId);
        List<CafeOrder> orders = orderRepository.findByBusinessId(authBizId);
        return orders.stream()
                .filter(o -> {
                    boolean matchTable = (tableId != null && tableId.equals(o.getTableId()))
                            || (tableNumber != null && tableNumber.equalsIgnoreCase(o.getTableNumber()));
                    boolean matchBranch = (effBranchId == null) || effBranchId.equals(o.getBranchId());
                    boolean isActive = o.getStatus() != OrderStatus.COMPLETED
                            && o.getStatus() != OrderStatus.CANCELLED
                            && o.getStatus() != OrderStatus.PAID;
                    return matchTable && matchBranch && isActive;
                })
                .findFirst()
                .orElse(null);
    }

    @Override
    @Transactional
    public CafeOrder placeOrder(CafeOrder order, Integer guests) {
        Long bId = com.ajalkar.cafe.security.SecurityUtils.validateAndGetBusinessId(order.getBusinessId());
        order.setBusinessId(bId);
        order.setOrderNumber("ORD-" + UUID.randomUUID().toString().substring(0, 8).toUpperCase());
        order.setStatus(OrderStatus.OPEN);
        order.setCreatedAt(LocalDateTime.now());
        if (order.getTableId() != null) {
            CafeTable tbl = tableRepository.findById(order.getTableId()).orElse(null);
            if (tbl != null) {
                com.ajalkar.cafe.security.SecurityUtils.validateBusinessAndBranchAccess(tbl.getBusinessId(), tbl.getBranchId());
                if (order.getBranchId() == null && tbl.getBranchId() != null) {
                    order.setBranchId(tbl.getBranchId());
                }
            }
        }
        order.setBranchId(resolveAuthorizedBranchId(bId, order.getBranchId()));
        
        CafeSetting settings = settingService.getSettings(order.getBusinessId());
        if (order.getItems() != null && !order.getItems().isEmpty()) {
            for (CafeOrderItem item : order.getItems()) {
                item.setOrder(order);
                item.setStatus(OrderItemStatus.PENDING);
            }
            billingCalculationService.validateAndSnapshotItems(order.getBusinessId(), order.getItems(), settings, order.getCustomerGstin());
        }
        
        recalculateOrderTotals(order, settings);
        CafeOrder savedOrder = orderRepository.save(order);
        
        if (order.getOrderType() == OrderType.DINE_IN && order.getTableId() != null) {
            CafeTable table = tableService.getTableById(order.getTableId());
            if ((table.getStatus() == TableStatus.OCCUPIED && table.getCurrentOrderId() != null) || table.getStatus() == TableStatus.BILLED) {
                throw new IllegalArgumentException("Table is already occupied or billed.");
            }
            tableService.occupyTableForOrder(order.getTableId(), savedOrder.getId(), savedOrder.getOrderNumber(), guests != null ? guests : 2);
        }

        if (savedOrder.getItems() != null && !savedOrder.getItems().isEmpty()) {
            createAutoKOT(savedOrder, savedOrder.getItems());
        }

        syncRunningBill(savedOrder, recalculateOrderTotals(savedOrder, settings), settings);
        publishOrderEvent(savedOrder, "CREATE", "Order " + savedOrder.getOrderNumber() + " placed at " + resolveBranchName(savedOrder.getBranchId()));
        return savedOrder;
    }

    @Override
    @Transactional
    public CafeOrder addRoundToOrder(Long orderId, List<CafeOrderItem> newItems) {
        CafeOrder order = getOrderById(orderId);
        
        if (order.getStatus() == OrderStatus.COMPLETED || order.getStatus() == OrderStatus.CANCELLED || order.getStatus() == OrderStatus.PAID) {
            throw new IllegalStateException("Cannot add items to completed, cancelled, or paid order.");
        }

        Optional<CafeBill> billOpt = billRepository.findByOrderId(order.getId());
        if (billOpt.isPresent() && (billOpt.get().getStatus() == BillStatus.PAID || billOpt.get().getStatus() == BillStatus.CANCELLED)) {
            throw new IllegalStateException("Cannot add items to order because its bill is finalized (" + billOpt.get().getStatus() + ")");
        }

        CafeSetting settings = settingService.getSettings(order.getBusinessId());
        for (CafeOrderItem item : newItems) {
            item.setOrder(order);
            item.setStatus(OrderItemStatus.PENDING);
        }
        billingCalculationService.validateAndSnapshotItems(order.getBusinessId(), newItems, settings, order.getCustomerGstin());
        order.getItems().addAll(newItems);

        BillingCalculationResult calc = recalculateOrderTotals(order, settings);
        CafeOrder savedOrder = orderRepository.save(order);

        createAutoKOT(savedOrder, newItems);
        syncRunningBill(savedOrder, calc, settings);
        publishOrderEvent(savedOrder, "UPDATE", "New round added to Order " + savedOrder.getOrderNumber());
        return savedOrder;
    }

    @Override
    @Transactional
    public CafeOrder cancelOrder(Long orderId) {
        CafeOrder order = getOrderById(orderId);
        Optional<CafeBill> billOpt = billRepository.findByOrderId(order.getId());
        if (billOpt.isPresent() && billOpt.get().getStatus() == BillStatus.PAID) {
            throw new IllegalStateException("Cannot cancel an order whose bill has already been paid and settled. Must process a refund.");
        }
        order.setStatus(OrderStatus.CANCELLED);
        if (billOpt.isPresent()) {
            CafeBill bill = billOpt.get();
            bill.setStatus(BillStatus.CANCELLED);
            billRepository.save(bill);
        }
        if (order.getTableId() != null) {
            tableService.freeTable(order.getTableId());
        }
        CafeOrder saved = orderRepository.save(order);
        if (saved.getItems() != null) saved.getItems().size();
        publishOrderEvent(saved, "UPDATE", "Order " + saved.getOrderNumber() + " cancelled");
        return saved;
    }

    @Override
    @Transactional
    public CafeOrder updateOrderStatus(Long orderId, String status) {
        CafeOrder order = getOrderById(orderId);
        OrderStatus newStatus = OrderStatus.valueOf(status.toUpperCase());
        order.setStatus(newStatus);
        if (newStatus == OrderStatus.COMPLETED && order.getTableId() != null) {
            tableService.freeTable(order.getTableId());
        }
        CafeOrder saved = orderRepository.save(order);
        if (saved.getItems() != null) saved.getItems().size();
        publishOrderEvent(saved, "UPDATE", "Order " + saved.getOrderNumber() + " status is " + status);
        return saved;
    }

    @Override
    @Transactional
    public SendKotResponseDto sendKOT(SendKotRequestDto request) {
        if (request.getItems() == null || request.getItems().isEmpty()) {
            throw new IllegalArgumentException("Cannot send KOT with 0 items");
        }

        // Determine and validate target business ID
        Long targetBizId;
        if (request.getBusinessId() != null) {
            targetBizId = com.ajalkar.cafe.security.SecurityUtils.validateAndGetBusinessId(request.getBusinessId());
        } else {
            targetBizId = com.ajalkar.cafe.security.SecurityUtils.validateAndGetBusinessId(null);
        }

        // 1. Resolve table if applicable (NEVER override targetBizId from unverified table!)
        CafeTable targetTable = null;
        if (request.getTableId() != null) {
            targetTable = tableRepository.findById(request.getTableId()).orElse(null);
        } else if (request.getTableNumber() != null && !request.getTableNumber().equalsIgnoreCase("TAKEAWAY")) {
            final Long searchBranch = resolveAuthorizedBranchId(targetBizId, request.getBranchId());
            targetTable = tableRepository.findByBusinessId(targetBizId).stream()
                    .filter(t -> t.getTableNumber() != null && t.getTableNumber().equalsIgnoreCase(request.getTableNumber())
                            && java.util.Objects.equals(t.getBranchId(), searchBranch))
                    .findFirst()
                    .orElse(null);
        }

        if (targetTable != null && !targetBizId.equals(targetTable.getBusinessId())) {
            throw new org.springframework.security.access.AccessDeniedException("Access denied: Table does not belong to authorized business");
        }
        final Long effBranchId = resolveAuthorizedBranchId(
                targetBizId,
                request.getBranchId() != null ? request.getBranchId() : (targetTable != null ? targetTable.getBranchId() : null)
        );
        if (targetTable != null && targetTable.getBranchId() != null) {
            com.ajalkar.cafe.security.SecurityUtils.validateBranchAccess(targetTable.getBranchId());
        }

        OrderType orderType = request.getOrderType();
        if (orderType == null) {
            orderType = targetTable != null ? OrderType.DINE_IN : OrderType.TAKEAWAY;
        }

        Long effectiveTableId = (orderType == OrderType.DINE_IN && targetTable != null) ? targetTable.getId() : null;
        String effectiveTableNumber = (orderType == OrderType.DINE_IN && targetTable != null)
                ? targetTable.getTableNumber()
                : "Takeaway";

        for (SendKotItemDto itemDto : request.getItems()) {
            if (itemDto.getMenuItemId() != null) {
                CafeMenuItem mi = menuItemRepository.findById(itemDto.getMenuItemId()).orElse(null);
                if (mi != null && mi.getBusinessId() != null && !targetBizId.equals(mi.getBusinessId())) {
                    throw new org.springframework.security.access.AccessDeniedException("Access denied: Menu item does not belong to authorized business");
                }
            }
        }

        // 2. Resolve existing running order
        CafeOrder currentOrder = null;
        Long targetOrderId = request.getOrderId() != null ? request.getOrderId() : request.getExistingOrderId();

        if (orderType == OrderType.DINE_IN && targetTable != null) {
            currentOrder = getOrderByTableId(targetTable.getId(), targetTable.getTableNumber(), effBranchId);
        } else if (targetOrderId != null) {
            CafeOrder found = orderRepository.findById(targetOrderId).orElse(null);
            if (found != null && found.getStatus() != OrderStatus.COMPLETED && found.getStatus() != OrderStatus.CANCELLED && found.getStatus() != OrderStatus.PAID) {
                currentOrder = found;
            }
        }

        // 3. Settings for financial computation
        CafeSetting settings = settingService.getSettings(targetBizId);

        // 4. Generate KOT IDs
        String kotSeq = (System.currentTimeMillis() % 1000000L) + "-" + UUID.randomUUID().toString().substring(0, 4).toUpperCase();
        String kotId = "KOT-" + kotSeq;
        String kotNumber = "#K" + kotSeq;

        BillingCalculationResult calc;
        List<CafeOrderItem> newOrderItems = new ArrayList<>();

        // 5. Create or append Order
        if (currentOrder != null) {
            CafeBill existingBill = billRepository.findByOrderId(currentOrder.getId()).orElse(null);
            if (existingBill != null && (existingBill.getStatus() == BillStatus.PAID || existingBill.getStatus() == BillStatus.CANCELLED)) {
                throw new IllegalStateException("Cannot add items to order " + currentOrder.getOrderNumber() + " because its bill is finalized: " + existingBill.getBillNumber());
            }

            // Append items to running order
            for (SendKotItemDto itemDto : request.getItems()) {
                int qty = itemDto.getQuantity() != null && itemDto.getQuantity() > 0 ? itemDto.getQuantity() : 1;
                BigDecimal unitPrice = itemDto.getUnitPrice() != null ? itemDto.getUnitPrice() : itemDto.getPrice();
                String initialName = (itemDto.getItemName() != null && !itemDto.getItemName().isBlank()) ? itemDto.getItemName() : "Item";
                CafeOrderItem oi = CafeOrderItem.builder()
                        .order(currentOrder)
                        .menuItemId(itemDto.getMenuItemId())
                        .itemName(initialName)
                        .quantity(qty)
                        .unitPrice(unitPrice)
                        .totalPrice(unitPrice != null ? unitPrice.multiply(BigDecimal.valueOf(qty)) : BigDecimal.ZERO)
                        .specialInstructions(itemDto.getNotes())
                        .notes(itemDto.getNotes())
                        .variant(itemDto.getVariant())
                        .kotId(kotId)
                        .status(OrderItemStatus.PENDING)
                        .build();

                newOrderItems.add(oi);
            }

            // Validate and snapshot authoritative pricing
            billingCalculationService.validateAndSnapshotItems(targetBizId, newOrderItems, settings, request.getCustomerGstin());
            for (CafeOrderItem oi : newOrderItems) {
                currentOrder.addItem(oi);
            }

            if (request.getNotes() != null) {
                currentOrder.setNotes(currentOrder.getNotes() != null ? currentOrder.getNotes() + "; " + request.getNotes() : request.getNotes());
            }
            if (request.getCustomerName() != null) currentOrder.setCustomerName(request.getCustomerName());
            if (request.getCustomerPhone() != null) currentOrder.setCustomerPhone(request.getCustomerPhone());
            if (request.getCustomerGstin() != null) currentOrder.setCustomerGstin(request.getCustomerGstin());
            if (request.getBranchId() != null) {
                currentOrder.setBranchId(resolveAuthorizedBranchId(targetBizId, request.getBranchId()));
            } else if (currentOrder.getBranchId() == null) {
                currentOrder.setBranchId(effBranchId);
            }

            calc = recalculateOrderTotals(currentOrder, settings);
            currentOrder.setStatus(OrderStatus.OPEN);
            currentOrder.setUpdatedAt(LocalDateTime.now());
            currentOrder = orderRepository.save(currentOrder);
        } else {
            // Create Brand New Order
            String prefix = settings.getOrderPrefix() != null ? settings.getOrderPrefix() : "ORD";
            String orderNumber = prefix + "-" + (System.currentTimeMillis() % 1000000L) + "-" + UUID.randomUUID().toString().substring(0, 4).toUpperCase();

            Long effectiveBranchId = resolveAuthorizedBranchId(
                    targetBizId,
                    request.getBranchId() != null ? request.getBranchId() : (targetTable != null ? targetTable.getBranchId() : effBranchId)
            );

            currentOrder = CafeOrder.builder()
                    .businessId(targetBizId)
                    .branchId(effectiveBranchId)
                    .tableId(effectiveTableId)
                    .tableNumber(effectiveTableNumber)
                    .orderNumber(orderNumber)
                    .orderType(orderType)
                    .status(OrderStatus.OPEN)
                    .subtotal(BigDecimal.ZERO)
                    .totalAmount(BigDecimal.ZERO)
                    .notes(request.getNotes())
                    .customerName(request.getCustomerName() != null ? request.getCustomerName() : (orderType == OrderType.DINE_IN ? "Table " + effectiveTableNumber + " Guest" : "Customer"))
                    .customerPhone(request.getCustomerPhone())
                    .customerGstin(request.getCustomerGstin())
                    .createdAt(LocalDateTime.now())
                    .updatedAt(LocalDateTime.now())
                    .build();

            for (SendKotItemDto itemDto : request.getItems()) {
                int qty = itemDto.getQuantity() != null && itemDto.getQuantity() > 0 ? itemDto.getQuantity() : 1;
                BigDecimal unitPrice = itemDto.getUnitPrice() != null ? itemDto.getUnitPrice() : itemDto.getPrice();
                String initialName = (itemDto.getItemName() != null && !itemDto.getItemName().isBlank()) ? itemDto.getItemName() : "Item";
                CafeOrderItem oi = CafeOrderItem.builder()
                        .order(currentOrder)
                        .menuItemId(itemDto.getMenuItemId())
                        .itemName(initialName)
                        .quantity(qty)
                        .unitPrice(unitPrice)
                        .totalPrice(unitPrice != null ? unitPrice.multiply(BigDecimal.valueOf(qty)) : BigDecimal.ZERO)
                        .specialInstructions(itemDto.getNotes())
                        .notes(itemDto.getNotes())
                        .variant(itemDto.getVariant())
                        .kotId(kotId)
                        .status(OrderItemStatus.PENDING)
                        .build();

                newOrderItems.add(oi);
            }

            billingCalculationService.validateAndSnapshotItems(targetBizId, newOrderItems, settings, request.getCustomerGstin());
            for (CafeOrderItem oi : newOrderItems) {
                currentOrder.addItem(oi);
            }

            calc = recalculateOrderTotals(currentOrder, settings);
            currentOrder = orderRepository.save(currentOrder);
        }

        // 6. Create KOT record
        CafeKOT kot = CafeKOT.builder()
                .id(kotId)
                .businessId(targetBizId)
                .branchId(currentOrder.getBranchId() != null ? currentOrder.getBranchId() : effBranchId)
                .kotNumber(kotNumber)
                .orderId(currentOrder.getId())
                .orderNumber(currentOrder.getOrderNumber())
                .tableId(effectiveTableId)
                .tableNumber(effectiveTableNumber)
                .orderType(orderType)
                .status(KotStatus.PENDING)
                .priority(parseKotPriority(request.getPriority()))
                .notes(request.getNotes())
                .station("Main Kitchen")
                .customerName(currentOrder.getCustomerName())
                .customerPhone(currentOrder.getCustomerPhone())
                .createdAt(LocalDateTime.now())
                .build();

        List<CafeKOTItem> kotItems = new ArrayList<>();
        for (CafeOrderItem oi : newOrderItems) {
            kotItems.add(CafeKOTItem.builder()
                    .kot(kot)
                    .menuItemId(oi.getMenuItemId())
                    .itemName(oi.getItemName())
                    .quantity(oi.getQuantity() != null ? oi.getQuantity() : 1)
                    .notes(oi.getNotes())
                    .variant(oi.getVariant())
                    .build());
        }
        kot.setItems(kotItems);
        CafeKOT savedKOT = kotRepository.save(kot);

        // 7. Synchronize single running Bill for this order
        CafeBill currentBill = billRepository.findByOrderId(currentOrder.getId()).orElse(null);
        if (currentBill == null) {
            String invPrefix = settings.getInvoicePrefix() != null ? settings.getInvoicePrefix() : "INV";
            Long nextInv = settingService.getAndIncrementNextInvoice(targetBizId);
            String billNum = invPrefix + "-" + nextInv;
            String billPk = billRepository.existsById(billNum) ? (billNum + "-B" + targetBizId) : billNum;

            currentBill = CafeBill.builder()
                    .id(billPk)
                    .businessId(targetBizId)
                    .branchId(currentOrder.getBranchId() != null ? currentOrder.getBranchId() : effBranchId)
                    .billNumber(billNum)
                    .orderId(currentOrder.getId())
                    .orderNumber(currentOrder.getOrderNumber())
                    .tableId(effectiveTableId)
                    .tableNumber(effectiveTableNumber)
                    .orderType(orderType.name())
                    .customerName(currentOrder.getCustomerName())
                    .customerPhone(currentOrder.getCustomerPhone())
                    .subtotal(calc.getSubtotal())
                    .taxableAmount(calc.getTaxableAmount())
                    .gstRate(calc.getGstRate())
                    .gstAmount(calc.getGstAmount())
                    .cgstRate(calc.getCgstRate())
                    .cgstAmount(calc.getCgstAmount())
                    .sgstRate(calc.getSgstRate())
                    .sgstAmount(calc.getSgstAmount())
                    .igstRate(calc.getIgstRate())
                    .igstAmount(calc.getIgstAmount())
                    .invoiceType(calc.getInvoiceType())
                    .placeOfSupply(calc.getPlaceOfSupply())
                    .registrationType(calc.getInvoiceType())
                    .legalName(settings.getLegalName() != null ? settings.getLegalName() : settings.getRestaurantName())
                    .tradeName(settings.getTradeName() != null ? settings.getTradeName() : settings.getRestaurantName())
                    .stateCode(settings.getStateCode() != null ? settings.getStateCode() : "27")
                    .serviceChargeRate(calc.getServiceChargeRate())
                    .serviceChargeAmount(calc.getServiceChargeAmount())
                    .discountAmount(calc.getDiscountAmount())
                    .roundOff(calc.getRoundOff())
                    .grandTotal(calc.getGrandTotal())
                    .status(BillStatus.PENDING)
                    .createdAt(LocalDateTime.now())
                    .build();
        } else {
            if (currentOrder.getBranchId() != null) currentBill.setBranchId(currentOrder.getBranchId());
            currentBill.setSubtotal(calc.getSubtotal());
            currentBill.setTaxableAmount(calc.getTaxableAmount());
            currentBill.setGstRate(calc.getGstRate());
            currentBill.setGstAmount(calc.getGstAmount());
            currentBill.setCgstRate(calc.getCgstRate());
            currentBill.setCgstAmount(calc.getCgstAmount());
            currentBill.setSgstRate(calc.getSgstRate());
            currentBill.setSgstAmount(calc.getSgstAmount());
            currentBill.setIgstRate(calc.getIgstRate());
            currentBill.setIgstAmount(calc.getIgstAmount());
            currentBill.setInvoiceType(calc.getInvoiceType());
            currentBill.setPlaceOfSupply(calc.getPlaceOfSupply());
            currentBill.setServiceChargeRate(calc.getServiceChargeRate());
            currentBill.setServiceChargeAmount(calc.getServiceChargeAmount());
            currentBill.setDiscountAmount(calc.getDiscountAmount());
            currentBill.setRoundOff(calc.getRoundOff());
            currentBill.setGrandTotal(calc.getGrandTotal());
            currentBill.setCustomerName(currentOrder.getCustomerName());
            currentBill.setCustomerPhone(currentOrder.getCustomerPhone());
        }
        CafeBill savedBill = billRepository.save(currentBill);

        currentOrder.setBillId(savedBill.getId());
        currentOrder = orderRepository.save(currentOrder);

        // 8. Update Table to OCCUPIED if Dine-in
        if (orderType == OrderType.DINE_IN && targetTable != null) {
            targetTable.setStatus(TableStatus.OCCUPIED);
            targetTable.setCurrentOrderId(currentOrder.getId());
            targetTable.setCurrentOrderNumber(currentOrder.getOrderNumber());
            if (targetTable.getGuests() == null) targetTable.setGuests(2);
            targetTable.setTime("Just now");
            tableRepository.save(targetTable);
            publishTableEvent(targetTable, "UPDATE", "Table " + targetTable.getTableNumber() + " is OCCUPIED");
        }

        publishOrderEvent(currentOrder, "UPDATE", "Order " + currentOrder.getOrderNumber() + " updated with KOT " + savedKOT.getKotNumber());
        publishBillEvent(savedBill, "UPDATE");
        publishKotEvent(savedKOT, "CREATE", "New KOT " + savedKOT.getKotNumber() + " created for " + (savedKOT.getTableNumber() != null ? "Table " + savedKOT.getTableNumber() : savedKOT.getOrderType()));

        // 9. Build response
        CafeOrderResponseDto orderDto = CafeMapper.mapToOrderDto(currentOrder);
        CafeKOTResponseDto kotDto = CafeMapper.mapToKOTDto(savedKOT);
        CafeBillResponseDto billDto = CafeMapper.mapToBillDto(savedBill, currentOrder.getItems());

        return SendKotResponseDto.builder()
                .order(orderDto)
                .kot(kotDto)
                .bill(billDto)
                .orderId(currentOrder.getId())
                .kotId(savedKOT.getId())
                .billId(savedBill.getId())
                .build();
    }

    private BillingCalculationResult recalculateOrderTotals(CafeOrder order, CafeSetting settings) {
        BillingCalculationResult calc = billingCalculationService.calculatePricing(
                order.getItems(),
                order.getDiscountAmount(),
                null,
                order.getCustomerGstin(),
                settings);

        order.setSubtotal(calc.getSubtotal());
        order.setTaxableAmount(calc.getTaxableAmount());
        order.setTaxAmount(calc.getGstAmount());
        order.setCgstAmount(calc.getCgstAmount());
        order.setSgstAmount(calc.getSgstAmount());
        order.setIgstAmount(calc.getIgstAmount());
        order.setRegistrationType(calc.getInvoiceType());
        order.setPlaceOfSupply(calc.getPlaceOfSupply());
        order.setServiceChargeAmount(calc.getServiceChargeAmount());
        order.setDiscountAmount(calc.getDiscountAmount());
        order.setRoundOffAmount(calc.getRoundOff());
        order.setTotalAmount(calc.getGrandTotal());
        return calc;
    }

    private KotPriority parseKotPriority(String priorityStr) {
        if (priorityStr == null) return KotPriority.MEDIUM;
        try {
            return KotPriority.valueOf(priorityStr.toUpperCase());
        } catch (Exception e) {
            return KotPriority.MEDIUM;
        }
    }

    private void createAutoKOT(CafeOrder order, List<CafeOrderItem> items) {
        CafeKOT kot = new CafeKOT();
        kot.setId("KOT-" + (System.currentTimeMillis() % 10000000L));
        kot.setBusinessId(order.getBusinessId());
        kot.setBranchId(order.getBranchId() != null ? order.getBranchId() : 1L);
        kot.setKotNumber("KOT-" + UUID.randomUUID().toString().substring(0, 8).toUpperCase());
        kot.setOrderId(order.getId());
        kot.setOrderNumber(order.getOrderNumber());
        kot.setOrderType(order.getOrderType());
        kot.setTableId(order.getTableId());
        kot.setTableNumber(order.getTableNumber());
        kot.setStatus(KotStatus.PENDING);
        kot.setStation("Main Kitchen");
        kot.setCustomerName(order.getCustomerName());
        kot.setCustomerPhone(order.getCustomerPhone());
        kot.setCreatedAt(LocalDateTime.now());

        List<CafeKOTItem> kotItems = items.stream().map(orderItem -> {
            CafeKOTItem ki = new CafeKOTItem();
            ki.setKot(kot);
            ki.setMenuItemId(orderItem.getMenuItemId());
            ki.setItemName(orderItem.getItemName());
            ki.setQuantity(orderItem.getQuantity());
            ki.setNotes(orderItem.getSpecialInstructions());
            ki.setVariant(orderItem.getVariant());
            return ki;
        }).collect(Collectors.toList());
        
        kot.setItems(kotItems);
        CafeKOT savedKot = kotRepository.save(kot);
        publishKotEvent(savedKot, "CREATE", "New KOT " + savedKot.getKotNumber() + " created for " + (savedKot.getTableNumber() != null ? "Table " + savedKot.getTableNumber() : savedKot.getOrderType()));
    }

    private CafeBill syncRunningBill(CafeOrder order, BillingCalculationResult calc, CafeSetting settings) {
        CafeBill currentBill = billRepository.findByOrderId(order.getId()).orElse(null);
        if (currentBill == null) {
            String invPrefix = settings.getInvoicePrefix() != null ? settings.getInvoicePrefix() : "INV";
            Long nextInv = settingService.getAndIncrementNextInvoice(order.getBusinessId());
            String billNum = invPrefix + "-" + nextInv;
            String billPk = billRepository.existsById(billNum) ? (billNum + "-B" + order.getBusinessId()) : billNum;

            currentBill = CafeBill.builder()
                    .id(billPk)
                    .businessId(order.getBusinessId())
                    .branchId(order.getBranchId() != null ? order.getBranchId() : resolveAuthorizedBranchId(order.getBusinessId(), null))
                    .billNumber(billNum)
                    .orderId(order.getId())
                    .orderNumber(order.getOrderNumber())
                    .tableId(order.getTableId())
                    .tableNumber(order.getTableNumber())
                    .orderType(order.getOrderType() != null ? order.getOrderType().name() : "DINE_IN")
                    .customerName(order.getCustomerName())
                    .customerPhone(order.getCustomerPhone())
                    .subtotal(calc.getSubtotal())
                    .taxableAmount(calc.getTaxableAmount())
                    .gstRate(calc.getGstRate())
                    .gstAmount(calc.getGstAmount())
                    .cgstRate(calc.getCgstRate())
                    .cgstAmount(calc.getCgstAmount())
                    .sgstRate(calc.getSgstRate())
                    .sgstAmount(calc.getSgstAmount())
                    .igstRate(calc.getIgstRate())
                    .igstAmount(calc.getIgstAmount())
                    .invoiceType(calc.getInvoiceType())
                    .placeOfSupply(calc.getPlaceOfSupply())
                    .registrationType(calc.getInvoiceType())
                    .legalName(settings.getLegalName() != null ? settings.getLegalName() : settings.getRestaurantName())
                    .tradeName(settings.getTradeName() != null ? settings.getTradeName() : settings.getRestaurantName())
                    .stateCode(settings.getStateCode() != null ? settings.getStateCode() : "27")
                    .serviceChargeRate(calc.getServiceChargeRate())
                    .serviceChargeAmount(calc.getServiceChargeAmount())
                    .discountAmount(calc.getDiscountAmount())
                    .roundOff(calc.getRoundOff())
                    .grandTotal(calc.getGrandTotal())
                    .status(BillStatus.PENDING)
                    .createdAt(LocalDateTime.now())
                    .build();
        } else {
            if (order.getBranchId() != null) currentBill.setBranchId(order.getBranchId());
            currentBill.setSubtotal(calc.getSubtotal());
            currentBill.setTaxableAmount(calc.getTaxableAmount());
            currentBill.setGstRate(calc.getGstRate());
            currentBill.setGstAmount(calc.getGstAmount());
            currentBill.setCgstRate(calc.getCgstRate());
            currentBill.setCgstAmount(calc.getCgstAmount());
            currentBill.setSgstRate(calc.getSgstRate());
            currentBill.setSgstAmount(calc.getSgstAmount());
            currentBill.setIgstRate(calc.getIgstRate());
            currentBill.setIgstAmount(calc.getIgstAmount());
            currentBill.setInvoiceType(calc.getInvoiceType());
            currentBill.setPlaceOfSupply(calc.getPlaceOfSupply());
            currentBill.setServiceChargeRate(calc.getServiceChargeRate());
            currentBill.setServiceChargeAmount(calc.getServiceChargeAmount());
            currentBill.setDiscountAmount(calc.getDiscountAmount());
            currentBill.setRoundOff(calc.getRoundOff());
            currentBill.setGrandTotal(calc.getGrandTotal());
            if (order.getCustomerName() != null) currentBill.setCustomerName(order.getCustomerName());
            if (order.getCustomerPhone() != null) currentBill.setCustomerPhone(order.getCustomerPhone());
        }
        CafeBill savedBill = billRepository.save(currentBill);
        if (order.getBillId() == null || !order.getBillId().equals(savedBill.getId())) {
            order.setBillId(savedBill.getId());
            orderRepository.save(order);
        }
        return savedBill;
    }
}
