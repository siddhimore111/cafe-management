package com.ajalkar.cafe.dto;

import jakarta.validation.constraints.NotNull;
import lombok.Data;

@Data
public class TransferTableRequestDto {
    @NotNull(message = "Target table ID is required")
    private Long targetTableId;
}
