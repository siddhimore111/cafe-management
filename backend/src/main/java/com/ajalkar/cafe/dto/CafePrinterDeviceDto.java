package com.ajalkar.cafe.dto;

import lombok.AllArgsConstructor;
import lombok.Builder;
import lombok.Data;
import lombok.NoArgsConstructor;

@Data
@Builder
@NoArgsConstructor
@AllArgsConstructor
public class CafePrinterDeviceDto {
    private String name;
    private Boolean isDefault;
    private String status; // ONLINE, READY, OFFLINE, NOT_FOUND
    private String portName;
    private String description;
    private Boolean isThermalCandidate; // True if name/driver has POS, 80, 58, Thermal, Receipt, etc.
}
