package com.ajalkar.cafe.dto;

import jakarta.validation.Valid;
import jakarta.validation.constraints.DecimalMin;
import jakarta.validation.constraints.Min;
import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.NotNull;
import lombok.*;

import java.math.BigDecimal;
import java.util.ArrayList;
import java.util.List;

@Getter
@Setter
@NoArgsConstructor
@AllArgsConstructor
@Builder
public class CafeMenuItemRequestDto {

    @Builder.Default
    private Long businessId = 1L;

    private Long branchId;

    @NotBlank(message = "Category name is required")
    private String categoryName;

    @NotBlank(message = "Item name is required")
    private String itemName;

    private String description;

    @NotNull(message = "Price is required")
    @DecimalMin(value = "0.0", inclusive = true, message = "Price cannot be negative")
    private BigDecimal price;

    @NotNull(message = "Vegetarian flag is required")
    private Boolean vegetarian;

    @NotNull(message = "Preparation time is required")
    @Min(value = 0, message = "Preparation time cannot be negative")
    private Integer preparationTimeMins;

    @NotNull(message = "Available flag is required")
    private Boolean available;

    private String image;

    private String hsnCode;
    private String hsnDescription;
    private BigDecimal taxRate;
    private String taxPreference;
    private Boolean taxInclusive;
    private String customizations;
}
