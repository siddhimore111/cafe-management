package com.ajalkar.cafe.controller;

import com.ajalkar.cafe.dto.*;
import com.ajalkar.cafe.entity.CafeOrder;
import com.ajalkar.cafe.entity.CafeOrderItem;
import com.ajalkar.cafe.security.SecurityUtils;
import com.ajalkar.cafe.service.CafeOrderService;
import com.ajalkar.cafe.util.CafeMapper;
import jakarta.validation.Valid;
import lombok.RequiredArgsConstructor;
import org.springframework.http.ResponseEntity;
import org.springframework.security.access.AccessDeniedException;
import org.springframework.web.bind.annotation.*;

import java.util.List;
import java.util.stream.Collectors;

@RestController
@RequestMapping("/api/cafe/orders")
@RequiredArgsConstructor
public class CafeOrderController {

    private final CafeOrderService orderService;

    @GetMapping
    public ResponseEntity<List<CafeOrderResponseDto>> getOrders(
            @RequestParam(required = false) Long businessId,
            @RequestParam(required = false) Long branchId,
            @RequestParam(required = false) String status,
            @RequestParam(required = false) Long tableId) {
        Long bId = SecurityUtils.validateAndGetBusinessId(businessId);
        Long effBranchId = SecurityUtils.resolveEffectiveBranchId(branchId);
        return ResponseEntity.ok(orderService.getAllOrders(bId, effBranchId, status, tableId)
                .stream().map(CafeMapper::mapToOrderDto).collect(Collectors.toList()));
    }

    @GetMapping("/{id}")
    public ResponseEntity<CafeOrderResponseDto> getOrderById(@PathVariable Long id) {
        try {
            return ResponseEntity.ok(CafeMapper.mapToOrderDto(orderService.getOrderById(id)));
        } catch (AccessDeniedException ex) {
            throw ex;
        } catch (Exception ex) {
            return ResponseEntity.noContent().build();
        }
    }

    @GetMapping("/by-table")
    public ResponseEntity<CafeOrderResponseDto> getOrderByTable(
            @RequestParam(required = false) Long tableId,
            @RequestParam(required = false) String tableNumber,
            @RequestParam(required = false) Long branchId) {
        Long effBranchId = SecurityUtils.resolveEffectiveBranchId(branchId);
        CafeOrder order = orderService.getOrderByTableId(tableId, tableNumber, effBranchId);
        return order != null ? ResponseEntity.ok(CafeMapper.mapToOrderDto(order)) : ResponseEntity.noContent().build();
    }

    @PostMapping("/send-kot")
    public ResponseEntity<SendKotResponseDto> sendKOT(@Valid @RequestBody SendKotRequestDto request) {
        if (request.getBusinessId() != null) {
            request.setBusinessId(SecurityUtils.validateAndGetBusinessId(request.getBusinessId()));
        }
        return ResponseEntity.ok(orderService.sendKOT(request));
    }

    @PostMapping
    public ResponseEntity<CafeOrderResponseDto> placeOrder(@Valid @RequestBody CafeOrderRequestDto request) {
        Long bId = SecurityUtils.validateAndGetBusinessId(request.getBusinessId());
        CafeOrder order = new CafeOrder();
        order.setBusinessId(bId);
        order.setBranchId(SecurityUtils.resolveEffectiveBranchId(request.getBranchId()));
        order.setTableId(request.getTableId());
        order.setTableNumber(request.getTableNumber());
        order.setOrderType(request.getOrderType());
        order.setCustomerName(request.getCustomerName());
        order.setCustomerPhone(request.getCustomerPhone());
        order.setNotes(request.getNotes());
        order.setPaymentMethod(request.getPaymentMethod());
        
        if (request.getItems() != null) {
            order.setItems(mapItems(request.getItems()));
        }

        return ResponseEntity.ok(CafeMapper.mapToOrderDto(orderService.placeOrder(order, request.getGuests())));
    }

    @PostMapping("/{id}/rounds")
    public ResponseEntity<CafeOrderResponseDto> addRound(@PathVariable Long id, @Valid @RequestBody AddOrderRoundRequestDto request) {
        List<CafeOrderItem> newItems = mapItems(request.getItems());
        return ResponseEntity.ok(CafeMapper.mapToOrderDto(orderService.addRoundToOrder(id, newItems)));
    }

    @PutMapping("/{id}/status")
    public ResponseEntity<CafeOrderResponseDto> updateStatus(@PathVariable Long id, @Valid @RequestBody UpdateStatusRequestDto request) {
        return ResponseEntity.ok(CafeMapper.mapToOrderDto(orderService.updateOrderStatus(id, request.getStatus())));
    }

    @PutMapping("/{id}/cancel")
    public ResponseEntity<CafeOrderResponseDto> cancelOrder(@PathVariable Long id) {
        return ResponseEntity.ok(CafeMapper.mapToOrderDto(orderService.cancelOrder(id)));
    }

    private List<CafeOrderItem> mapItems(List<CafeOrderItemRequestDto> dtos) {
        return dtos.stream().map(dto -> {
            CafeOrderItem item = new CafeOrderItem();
            item.setMenuItemId(dto.getMenuItemId());
            item.setItemName(dto.getItemName());
            item.setQuantity(dto.getQuantity());
            item.setSpecialInstructions(dto.getSpecialInstructions());
            item.setNotes(dto.getNotes());
            item.setVariant(dto.getVariant());
            return item;
        }).collect(Collectors.toList());
    }
}
