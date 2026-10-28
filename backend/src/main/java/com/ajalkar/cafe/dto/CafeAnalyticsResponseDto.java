package com.ajalkar.cafe.dto;

import lombok.AllArgsConstructor;
import lombok.Builder;
import lombok.Data;
import lombok.NoArgsConstructor;

import java.math.BigDecimal;
import java.util.ArrayList;
import java.util.List;

@Data
@Builder
@NoArgsConstructor
@AllArgsConstructor
public class CafeAnalyticsResponseDto {
    private BigDecimal totalRevenue;
    private BigDecimal netSales;
    private Integer totalOrders;
    private BigDecimal averageOrderValue;
    private BigDecimal taxCollected;
    private BigDecimal discountGiven;

    @Builder.Default
    private List<PaymentMethodBreakdownDto> paymentMethodBreakdown = new ArrayList<>();

    @Builder.Default
    private List<HourlyTrendDto> hourlyTrends = new ArrayList<>();

    @Builder.Default
    private List<TopSoldItemSummaryDto> topSellingItems = new ArrayList<>();

    @Builder.Default
    private List<CategoryBreakdownDto> categoryBreakdown = new ArrayList<>();
}
