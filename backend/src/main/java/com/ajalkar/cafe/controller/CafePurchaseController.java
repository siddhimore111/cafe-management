package com.ajalkar.cafe.controller;

import com.ajalkar.cafe.dto.CafePurchaseSummaryDto;
import com.ajalkar.cafe.entity.*;
import com.ajalkar.cafe.service.CafePurchaseService;
import lombok.RequiredArgsConstructor;
import org.springframework.http.ResponseEntity;
import org.springframework.security.access.prepost.PreAuthorize;
import org.springframework.web.bind.annotation.*;

import java.util.List;
import java.util.Map;

@RestController
@RequestMapping("/api/cafe/purchase")
@RequiredArgsConstructor
@PreAuthorize("hasAnyRole('ADMIN', 'OWNER', 'MANAGER', 'CAFE_ADMIN', 'BRANCH_ADMIN')")
public class CafePurchaseController {

    private final CafePurchaseService purchaseService;

    @GetMapping("/summary")
    public ResponseEntity<CafePurchaseSummaryDto> getSummary(@RequestParam(required = false) Long businessId) {
        return ResponseEntity.ok(purchaseService.getSummary(businessId));
    }

    @GetMapping("/suppliers")
    public ResponseEntity<List<CafeSupplier>> getSuppliers(@RequestParam(required = false) Long businessId) {
        return ResponseEntity.ok(purchaseService.getSuppliers(businessId));
    }

    @PostMapping("/suppliers")
    public ResponseEntity<CafeSupplier> saveSupplier(@RequestBody CafeSupplier supplier) {
        return ResponseEntity.ok(purchaseService.saveSupplier(supplier));
    }

    @DeleteMapping("/suppliers/{id}")
    public ResponseEntity<Void> deleteSupplier(@PathVariable Long id) {
        purchaseService.deleteSupplier(id);
        return ResponseEntity.noContent().build();
    }

    @GetMapping("/orders")
    public ResponseEntity<List<CafePurchaseOrder>> getPurchaseOrders(@RequestParam(required = false) Long businessId) {
        return ResponseEntity.ok(purchaseService.getPurchaseOrders(businessId));
    }

    @PostMapping("/orders")
    public ResponseEntity<CafePurchaseOrder> savePurchaseOrder(@RequestBody CafePurchaseOrder po) {
        return ResponseEntity.ok(purchaseService.savePurchaseOrder(po));
    }

    @DeleteMapping("/orders/{id}")
    public ResponseEntity<Void> deletePurchaseOrder(@PathVariable Long id) {
        purchaseService.deletePurchaseOrder(id);
        return ResponseEntity.noContent().build();
    }

    @PutMapping("/orders/{id}/status")
    public ResponseEntity<CafePurchaseOrder> updateOrderStatus(@PathVariable Long id, @RequestBody Map<String, String> body) {
        String status = body.get("status");
        return ResponseEntity.ok(purchaseService.updatePurchaseOrderStatus(id, status));
    }

    @GetMapping("/receipts")
    public ResponseEntity<List<CafeGoodsReceipt>> getGoodsReceipts(@RequestParam(required = false) Long businessId) {
        return ResponseEntity.ok(purchaseService.getGoodsReceipts(businessId));
    }

    @PostMapping("/receipts")
    public ResponseEntity<CafeGoodsReceipt> saveGoodsReceipt(@RequestBody CafeGoodsReceipt grn) {
        return ResponseEntity.ok(purchaseService.saveGoodsReceipt(grn));
    }

    @DeleteMapping("/receipts/{id}")
    public ResponseEntity<Void> deleteGoodsReceipt(@PathVariable Long id) {
        purchaseService.deleteGoodsReceipt(id);
        return ResponseEntity.noContent().build();
    }

    @GetMapping("/invoices")
    public ResponseEntity<List<CafeSupplierInvoice>> getSupplierInvoices(@RequestParam(required = false) Long businessId) {
        return ResponseEntity.ok(purchaseService.getSupplierInvoices(businessId));
    }

    @PostMapping("/invoices")
    public ResponseEntity<CafeSupplierInvoice> saveSupplierInvoice(@RequestBody CafeSupplierInvoice invoice) {
        return ResponseEntity.ok(purchaseService.saveSupplierInvoice(invoice));
    }

    @DeleteMapping("/invoices/{id}")
    public ResponseEntity<Void> deleteSupplierInvoice(@PathVariable Long id) {
        purchaseService.deleteSupplierInvoice(id);
        return ResponseEntity.noContent().build();
    }

    @GetMapping("/returns")
    public ResponseEntity<List<CafePurchaseReturn>> getPurchaseReturns(@RequestParam(required = false) Long businessId) {
        return ResponseEntity.ok(purchaseService.getPurchaseReturns(businessId));
    }

    @PostMapping("/returns")
    public ResponseEntity<CafePurchaseReturn> savePurchaseReturn(@RequestBody CafePurchaseReturn ret) {
        return ResponseEntity.ok(purchaseService.savePurchaseReturn(ret));
    }

    @DeleteMapping("/returns/{id}")
    public ResponseEntity<Void> deletePurchaseReturn(@PathVariable Long id) {
        purchaseService.deletePurchaseReturn(id);
        return ResponseEntity.noContent().build();
    }
}
