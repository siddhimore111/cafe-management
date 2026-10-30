package com.ajalkar.cafe.dto;

import lombok.AllArgsConstructor;
import lombok.Builder;
import lombok.Data;
import lombok.NoArgsConstructor;

@Data
@Builder
@NoArgsConstructor
@AllArgsConstructor
public class HardwarePrintRequestDto {
    private String printerName; // Target printer name (null or empty = default or configured printer)
    private Integer copies; // Number of copies (default 1)
    private String paperWidth; // "80mm" or "58mm"
    private Boolean cutPaper; // Auto-cut paper after printing (default true)
    private Boolean openCashDrawer; // Kick cash drawer (default false)
    private Boolean rawEscPos; // Send raw ESC/POS bytes if printer supports it
    private String kotId; // Optional specific KOT ID
    private String kotNumber; // Optional specific KOT ticket number
}
