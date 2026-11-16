package com.ajalkar.cafe.service;

import com.ajalkar.cafe.dto.RequestBillRequestDto;
import com.ajalkar.cafe.entity.CafeBill;
import com.ajalkar.cafe.entity.enums.PaymentMethod;

import java.util.List;

public interface CafeBillService {
    CafeBill generateBillForOrder(Long orderId);
    CafeBill requestBill(RequestBillRequestDto request);
    CafeBill payBill(String billId, PaymentMethod method);
    List<CafeBill> getAllBills(String status);
    List<CafeBill> getAllBills(Long businessId, String status);
    List<CafeBill> getAllBills(Long businessId, Long branchId, String status);
    CafeBill getBillById(String billId);
    CafeBill getBillByOrderId(Long orderId);
    CafeBill applyDiscount(String billId, java.math.BigDecimal discountAmount, String discountReason);
}
