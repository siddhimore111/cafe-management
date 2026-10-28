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
public class TopSoldItemSummaryDto {
    private String name;
    private String category;
    private Integer quantity;
    private BigDecimal revenue;
    private BigDecimal avgUnitPrice;
}
