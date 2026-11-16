package com.ajalkar.cafe.dto;

import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.NotNull;
import jakarta.validation.constraints.Min;
import jakarta.validation.constraints.Pattern;
import lombok.Data;

@Data
public class CreateTableRequestDto {
    private Long businessId = 1L;
    private Long branchId;

    @NotBlank(message = "Table number is required")
    private String tableNumber;

    @NotNull(message = "Seating capacity is required")
    @Min(value = 1, message = "Capacity must be at least 1")
    private Integer seatingCapacity;

    @NotBlank(message = "Section is required")
    private String section;
}
