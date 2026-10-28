package com.ajalkar.cafe.dto;

import jakarta.validation.Valid;
import jakarta.validation.constraints.NotEmpty;
import lombok.Data;

import java.util.List;

@Data
public class AddOrderRoundRequestDto {
    @NotEmpty(message = "Items list cannot be empty")
    @Valid
    private List<CafeOrderItemRequestDto> items;
}
