package com.ajalkar.cafe.service;

import com.ajalkar.cafe.dto.CafeReceiptPreviewDto;
import com.ajalkar.cafe.dto.CafeSettingRequestDto;

public interface CafeReceiptService {
    CafeReceiptPreviewDto getSampleReceiptPreview(Long businessId, String paperWidth, String orderType);
    CafeReceiptPreviewDto getDraftReceiptPreview(Long businessId, String paperWidth, String orderType, CafeSettingRequestDto draft);
    CafeReceiptPreviewDto getReceiptForBill(String billId, String paperWidth);
    CafeReceiptPreviewDto getReceiptForOrder(Long orderId, String paperWidth);
}
