package com.ajalkar.cafe.service;

import com.ajalkar.cafe.dto.CafePaymentResponseDto;
import com.ajalkar.cafe.dto.ProcessPaymentRequestDto;
import com.ajalkar.cafe.dto.ProcessPaymentResponseDto;

import java.util.List;

public interface CafePaymentService {
    List<CafePaymentResponseDto> getAllPayments(Long businessId, String status);
    List<CafePaymentResponseDto> getAllPayments(Long businessId, Long branchId, String status);
    CafePaymentResponseDto getPaymentById(String id);
    ProcessPaymentResponseDto processPayment(ProcessPaymentRequestDto request);
}
