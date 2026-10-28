package com.ajalkar.cafe.service;

import com.ajalkar.cafe.dto.CafeDashboardResponseDto;

public interface CafeDashboardService {
    CafeDashboardResponseDto getDashboardMetrics(Long businessId);
}
