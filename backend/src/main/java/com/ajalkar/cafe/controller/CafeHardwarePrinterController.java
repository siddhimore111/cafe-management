package com.ajalkar.cafe.controller;

import com.ajalkar.cafe.dto.CafePrinterDeviceDto;
import com.ajalkar.cafe.dto.HardwarePrintRequestDto;
import com.ajalkar.cafe.dto.HardwarePrintResponseDto;
import com.ajalkar.cafe.service.CafeHardwarePrintService;
import org.springframework.http.ResponseEntity;
import org.springframework.security.access.prepost.PreAuthorize;
import org.springframework.web.bind.annotation.*;

import java.util.List;

@RestController
@RequestMapping("/api/cafe/hardware")
@PreAuthorize("hasAnyRole('ADMIN', 'OWNER', 'MANAGER', 'CAFE_ADMIN', 'BRANCH_ADMIN', 'BRANCH_STAFF', 'CASHIER', 'USER')")
public class CafeHardwarePrinterController {

    private final CafeHardwarePrintService printService;

    public CafeHardwarePrinterController(CafeHardwarePrintService printService) {
        this.printService = printService;
    }

    /**
     * Get list of real physical and OS installed printer devices.
     */
    @GetMapping("/printers")
    public ResponseEntity<List<CafePrinterDeviceDto>> getPrinters() {
        return ResponseEntity.ok(printService.getConnectedPrinters());
    }

    /**
     * Trigger a physical hardware test print.
     */
    @PostMapping("/test-print")
    public ResponseEntity<HardwarePrintResponseDto> testPrint(
            @RequestParam(required = false) Long businessId,
            @RequestBody(required = false) HardwarePrintRequestDto request) {
        return ResponseEntity.ok(printService.printTestSlip(businessId, request));
    }

    /**
     * Print official tax invoice / bill directly to thermal receipt printer.
     */
    @PostMapping("/print/bill/{billId}")
    public ResponseEntity<HardwarePrintResponseDto> printBill(
            @PathVariable String billId,
            @RequestParam(required = false) Long businessId,
            @RequestBody(required = false) HardwarePrintRequestDto request) {
        return ResponseEntity.ok(printService.printBill(businessId, billId, request));
    }

    /**
     * Print Kitchen Order Ticket (KOT) directly to thermal kitchen printer.
     */
    @PostMapping("/print/kot/{orderId}")
    public ResponseEntity<HardwarePrintResponseDto> printKot(
            @PathVariable Long orderId,
            @RequestParam(required = false) Long businessId,
            @RequestBody(required = false) HardwarePrintRequestDto request) {
        return ResponseEntity.ok(printService.printKot(businessId, orderId, request));
    }
}
