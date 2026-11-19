package com.ajalkar.cafe.dto;

import lombok.*;

import java.math.BigDecimal;

@Getter
@Setter
@NoArgsConstructor
@AllArgsConstructor
@Builder
public class CafeMenuItemResponseDto {
    private Long id;
    private Long businessId;
    private Long branchId;
    private String categoryName;
    private String itemName;
    private String description;
    private BigDecimal price;
    private Boolean vegetarian;
    private Integer preparationTimeMins;
    private Boolean available;
    private String image;
    private String hsnCode;
    private String hsnDescription;
    private BigDecimal taxRate;
    private String taxPreference;
    private Boolean taxInclusive;
    private String customizations;
}

