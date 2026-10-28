package com.ajalkar.cafe.service;

import com.ajalkar.cafe.dto.CafeSettingRequestDto;
import com.ajalkar.cafe.entity.CafeSetting;

public interface CafeSettingService {
    CafeSetting getSettings(Long businessId);
    CafeSetting updateSettings(Long businessId, CafeSettingRequestDto request);
    Long getAndIncrementNextInvoice(Long businessId);
    void resetAllData();
}
