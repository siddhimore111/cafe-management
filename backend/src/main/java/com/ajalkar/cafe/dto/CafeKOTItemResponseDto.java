package com.ajalkar.cafe.dto;

import lombok.Builder;
import lombok.Data;

@Data
@Builder
public class CafeKOTItemResponseDto {
    private Long id;
    private Long menuItemId;
    private String itemName;
    private Integer quantity;
    private String notes;
    private String variant;
}
