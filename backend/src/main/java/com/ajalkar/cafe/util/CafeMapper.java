package com.ajalkar.cafe.util;

import com.ajalkar.cafe.dto.*;
import com.ajalkar.cafe.entity.*;

import java.util.stream.Collectors;
import java.util.Collections;
import java.util.List;
import java.util.Objects;

public class CafeMapper {

    public static CafeOrderResponseDto mapToOrderDto(CafeOrder order) {
        if (order == null) return null;
        List<String> kotIds = order.getItems() != null
                ? order.getItems().stream()
                    .map(CafeOrderItem::getKotId)
                    .filter(Objects::nonNull)
                    .distinct()
                    .collect(Collectors.toList())
                : Collections.emptyList();

        return CafeOrderResponseDto.builder()
                .id(order.getId())
                .businessId(order.getBusinessId())
                .branchId(order.getBranchId() != null ? order.getBranchId() : 1L)
                .tableId(order.getTableId())
                .tableNumber(order.getTableNumber())
                .orderNumber(order.getOrderNumber())
                .orderType(order.getOrderType())
                .status(order.getStatus())
                .subtotal(order.getSubtotal())
                .taxAmount(order.getTaxAmount())
                .discountAmount(order.getDiscountAmount())
                .serviceChargeAmount(order.getServiceChargeAmount())
                .roundOffAmount(order.getRoundOffAmount())
                .totalAmount(order.getTotalAmount())
                .notes(order.getNotes())
                .customerName(order.getCustomerName())
                .customerPhone(order.getCustomerPhone())
                .deliveryAddress(order.getDeliveryAddress())
                .billId(order.getBillId())
                .createdAt(order.getCreatedAt())
                .updatedAt(order.getUpdatedAt())
                .paymentMethod(order.getPaymentMethod())
                .version(order.getVersion())
                .kotIds(kotIds)
                .items(order.getItems() != null ? order.getItems().stream().map(CafeMapper::mapToOrderItemDto).collect(Collectors.toList()) : Collections.emptyList())
                .build();
    }

    public static CafeOrderItemResponseDto mapToOrderItemDto(CafeOrderItem item) {
        if (item == null) return null;
        return CafeOrderItemResponseDto.builder()
                .id(item.getId())
                .menuItemId(item.getMenuItemId())
                .itemName(item.getItemName())
                .quantity(item.getQuantity())
                .unitPrice(item.getUnitPrice())
                .totalPrice(item.getTotalPrice())
                .specialInstructions(item.getSpecialInstructions())
                .notes(item.getNotes())
                .variant(item.getVariant())
                .kotId(item.getKotId())
                .status(item.getStatus())
                .hsnCode(item.getHsnCode() != null ? item.getHsnCode() : "996331")
                .taxRate(item.getTaxRate())
                .taxableAmount(item.getTaxableAmount())
                .cgstAmount(item.getCgstAmount())
                .sgstAmount(item.getSgstAmount())
                .igstAmount(item.getIgstAmount())
                .build();
    }

    public static CafeKOTResponseDto mapToKOTDto(CafeKOT kot) {
        if (kot == null) return null;
        return CafeKOTResponseDto.builder()
                .id(kot.getId())
                .businessId(kot.getBusinessId())
                .branchId(kot.getBranchId() != null ? kot.getBranchId() : 1L)
                .kotNumber(kot.getKotNumber())
                .orderId(kot.getOrderId())
                .orderNumber(kot.getOrderNumber())
                .tableId(kot.getTableId())
                .tableNumber(kot.getTableNumber())
                .orderType(kot.getOrderType())
                .status(kot.getStatus())
                .priority(kot.getPriority())
                .notes(kot.getNotes())
                .station(kot.getStation())
                .customerName(kot.getCustomerName())
                .customerPhone(kot.getCustomerPhone())
                .deliveryAddress(kot.getDeliveryAddress())
                .createdAt(kot.getCreatedAt())
                .servedAt(kot.getServedAt())
                .items(kot.getItems() != null ? kot.getItems().stream().map(CafeMapper::mapToKOTItemDto).collect(Collectors.toList()) : Collections.emptyList())
                .build();
    }

    public static CafeKOTItemResponseDto mapToKOTItemDto(CafeKOTItem item) {
        if (item == null) return null;
        return CafeKOTItemResponseDto.builder()
                .id(item.getId())
                .menuItemId(item.getMenuItemId())
                .itemName(item.getItemName())
                .quantity(item.getQuantity())
                .notes(item.getNotes())
                .variant(item.getVariant())
                .build();
    }

    public static CafeBillResponseDto mapToBillDto(CafeBill bill) {
        return mapToBillDto(bill, Collections.emptyList());
    }

    public static CafeBillResponseDto mapToBillDto(CafeBill bill, List<CafeOrderItem> orderItems) {
        if (bill == null) return null;
        List<CafeOrderItemResponseDto> itemsDto = orderItems != null
                ? orderItems.stream().map(CafeMapper::mapToOrderItemDto).collect(Collectors.toList())
                : Collections.emptyList();

        return CafeBillResponseDto.builder()
                .id(bill.getId())
                .businessId(bill.getBusinessId())
                .branchId(bill.getBranchId() != null ? bill.getBranchId() : 1L)
                .billNumber(bill.getBillNumber())
                .orderId(bill.getOrderId())
                .orderNumber(bill.getOrderNumber())
                .tableId(bill.getTableId())
                .tableNumber(bill.getTableNumber())
                .orderType(bill.getOrderType())
                .customerName(bill.getCustomerName())
                .customerPhone(bill.getCustomerPhone())
                .deliveryAddress(bill.getDeliveryAddress())
                .subtotal(bill.getSubtotal())
                .taxableAmount(bill.getTaxableAmount() != null ? bill.getTaxableAmount() : bill.getSubtotal())
                .gstRate(bill.getGstRate())
                .gstAmount(bill.getGstAmount())
                .cgstRate(bill.getCgstRate())
                .cgstAmount(bill.getCgstAmount())
                .sgstRate(bill.getSgstRate())
                .sgstAmount(bill.getSgstAmount())
                .igstRate(bill.getIgstRate())
                .igstAmount(bill.getIgstAmount())
                .customerGstin(bill.getCustomerGstin())
                .placeOfSupply(bill.getPlaceOfSupply())
                .registrationType(bill.getRegistrationType())
                .legalName(bill.getLegalName())
                .tradeName(bill.getTradeName())
                .stateCode(bill.getStateCode())
                .invoiceType(bill.getInvoiceType())
                .serviceChargeRate(bill.getServiceChargeRate())
                .serviceChargeAmount(bill.getServiceChargeAmount())
                .discountAmount(bill.getDiscountAmount())
                .discountPercentage(bill.getDiscountPercentage())
                .discountReason(bill.getDiscountReason())
                .roundOff(bill.getRoundOff())
                .grandTotal(bill.getGrandTotal())
                .status(bill.getStatus())
                .createdAt(bill.getCreatedAt())
                .paidAt(bill.getPaidAt())
                .paymentMethod(bill.getPaymentMethod())
                .paymentId(bill.getPaymentId())
                .items(itemsDto)
                .build();
    }
}
