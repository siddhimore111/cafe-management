package com.ajalkar.cafe.dto;

import lombok.AllArgsConstructor;
import lombok.Builder;
import lombok.Data;
import lombok.NoArgsConstructor;

@Data
@Builder
@NoArgsConstructor
@AllArgsConstructor
public class HardwarePrintResponseDto {
    private boolean success;
    private String printerUsed;
    private String message;
    private String jobId;
    private String timestamp;
}
