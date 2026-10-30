package com.ajalkar.cafe.service;

import com.ajalkar.cafe.dto.CafePrinterDeviceDto;
import com.ajalkar.cafe.dto.HardwarePrintRequestDto;
import com.ajalkar.cafe.dto.HardwarePrintResponseDto;

import java.util.List;

public interface CafeHardwarePrintService {

    /**
     * Scan and list all active physical and system printers recognized by the host OS.
     */
    List<CafePrinterDeviceDto> getConnectedPrinters();

    /**
     * Print a complete tax invoice / receipt for a generated bill directly to the thermal printer.
     */
    HardwarePrintResponseDto printBill(Long businessId, String billId, HardwarePrintRequestDto request);

    /**
     * Print a Kitchen Order Ticket (KOT) directly to the kitchen or cashier thermal printer.
     */
    HardwarePrintResponseDto printKot(Long businessId, Long orderId, HardwarePrintRequestDto request);

    /**
     * Print a diagnostic test slip to verify paper width, alignment, and connectivity.
     */
    HardwarePrintResponseDto printTestSlip(Long businessId, HardwarePrintRequestDto request);
}
