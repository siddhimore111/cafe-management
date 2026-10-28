package com.ajalkar.cafe.dto;

import lombok.Data;
import java.math.BigDecimal;
import java.util.List;

@Data
public class CafeDashboardResponseDto {
    private BigDecimal todayRevenue;
    private int occupiedTables;
    private int totalTables;
    private int activeKOTs;
    private BigDecimal runningTabVolume;
    private TopItemDto starBeverage;
    private List<CafeKOTResponseDto> urgentDelayedKOTs;
}
