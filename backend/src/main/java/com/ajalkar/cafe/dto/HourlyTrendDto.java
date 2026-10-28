package com.ajalkar.cafe.dto;

import lombok.AllArgsConstructor;
import lombok.Builder;
import lombok.Data;
import lombok.NoArgsConstructor;

import java.math.BigDecimal;

@Data
@Builder
@NoArgsConstructor
@AllArgsConstructor
public class HourlyTrendDto {
    private String label; // e.g. "10:00"
    private BigDecimal dineIn;
    private BigDecimal takeaway;
    private BigDecimal delivery;
    private BigDecimal total;
}
