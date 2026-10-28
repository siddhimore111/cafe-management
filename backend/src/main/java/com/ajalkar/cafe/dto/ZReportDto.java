package com.ajalkar.cafe.dto;
import lombok.Data;
import java.math.BigDecimal;

@Data
public class ZReportDto {
    private BigDecimal totalRevenue = BigDecimal.ZERO;
    private int totalOrders;
    private BigDecimal upiTotal = BigDecimal.ZERO;
    private BigDecimal cardTotal = BigDecimal.ZERO;
    private BigDecimal cashTotal = BigDecimal.ZERO;
    private BigDecimal walletTotal = BigDecimal.ZERO;
    private BigDecimal taxCollected = BigDecimal.ZERO;
    private BigDecimal discountGiven = BigDecimal.ZERO;
}
