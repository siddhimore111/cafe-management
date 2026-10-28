package com.ajalkar.cafe.dto;

import jakarta.validation.constraints.NotNull;
import lombok.*;

@Getter
@Setter
@NoArgsConstructor
@AllArgsConstructor
@Builder
public class CafeMenuAvailabilityRequestDto {

    @NotNull(message = "Available flag is required")
    private Boolean available;
}
