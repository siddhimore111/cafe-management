package com.ajalkar.cafe.dto;

import jakarta.validation.constraints.NotNull;
import lombok.Data;

@Data
public class MergeTableRequestDto {
    @NotNull(message = "Target table ID to merge into is required")
    private Long targetTableId;
}
