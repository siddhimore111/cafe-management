package com.ajalkar.cafe.dto;

import lombok.Builder;
import lombok.Data;
import java.math.BigDecimal;

@Data
@Builder
public class CafePurchaseSummaryDto {
    private long totalSuppliers;
    private long totalPurchaseOrders;
    private long pendingPurchaseOrders;
    private long totalGoodsReceipts;
    private long totalInvoices;
    private BigDecimal totalSpend;
    private BigDecimal totalCleared;
    private BigDecimal outstandingLiabilities;
    private BigDecimal totalCreditsClaimed;
}
