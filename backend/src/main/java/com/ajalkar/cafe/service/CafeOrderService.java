package com.ajalkar.cafe.service;

import com.ajalkar.cafe.dto.SendKotRequestDto;
import com.ajalkar.cafe.dto.SendKotResponseDto;
import com.ajalkar.cafe.entity.CafeOrder;
import com.ajalkar.cafe.entity.CafeOrderItem;
import java.util.List;

public interface CafeOrderService {
    CafeOrder placeOrder(CafeOrder order, Integer guests);
    CafeOrder updateOrderStatus(Long orderId, String status);
    List<CafeOrder> getAllOrders(Long businessId, String status, Long tableId);
    List<CafeOrder> getAllOrders(Long businessId, Long branchId, String status, Long tableId);
    CafeOrder getOrderById(Long orderId);
    CafeOrder getOrderByTableId(Long tableId, String tableNumber);
    CafeOrder getOrderByTableId(Long tableId, String tableNumber, Long branchId);
    CafeOrder addRoundToOrder(Long orderId, List<CafeOrderItem> newItems);
    CafeOrder cancelOrder(Long orderId);
    SendKotResponseDto sendKOT(SendKotRequestDto request);
}
