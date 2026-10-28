package com.ajalkar.cafe.service;

import com.ajalkar.cafe.dto.CafePurchaseSummaryDto;
import com.ajalkar.cafe.entity.*;
import com.ajalkar.cafe.exception.ResourceNotFoundException;
import com.ajalkar.cafe.repository.*;
import com.ajalkar.cafe.security.SecurityUtils;
import lombok.RequiredArgsConstructor;
import org.springframework.security.access.AccessDeniedException;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.math.BigDecimal;
import java.util.List;

@Service
@RequiredArgsConstructor
public class CafePurchaseService {

    private final CafeSupplierRepository supplierRepository;
    private final CafePurchaseOrderRepository purchaseOrderRepository;
    private final CafeGoodsReceiptRepository goodsReceiptRepository;
    private final CafeSupplierInvoiceRepository supplierInvoiceRepository;
    private final CafePurchaseReturnRepository purchaseReturnRepository;

    public List<CafeSupplier> getSuppliers(Long businessId) {
        Long bid = SecurityUtils.validateAndGetBusinessId(businessId);
        return supplierRepository.findByBusinessIdOrderByIdDesc(bid);
    }

    @Transactional
    public CafeSupplier saveSupplier(CafeSupplier supplier) {
        Long bid = SecurityUtils.validateAndGetBusinessId(supplier.getBusinessId());
        supplier.setBusinessId(bid);
        return supplierRepository.save(supplier);
    }

    @Transactional
    public void deleteSupplier(Long id) {
        CafeSupplier supplier = supplierRepository.findById(id)
                .orElseThrow(() -> new ResourceNotFoundException("Supplier not found with id: " + id));
        Long authBizId = SecurityUtils.getCurrentBusinessId();
        if (authBizId != null && !authBizId.equals(supplier.getBusinessId())) {
            throw new AccessDeniedException("Access denied: You do not have permission to delete this supplier");
        }
        supplierRepository.delete(supplier);
    }

    public List<CafePurchaseOrder> getPurchaseOrders(Long businessId) {
        Long bid = SecurityUtils.validateAndGetBusinessId(businessId);
        return purchaseOrderRepository.findByBusinessIdOrderByIdDesc(bid);
    }

    @Transactional
    public CafePurchaseOrder savePurchaseOrder(CafePurchaseOrder po) {
        Long bid = SecurityUtils.validateAndGetBusinessId(po.getBusinessId());
        po.setBusinessId(bid);
        return purchaseOrderRepository.save(po);
    }

    @Transactional
    public void deletePurchaseOrder(Long id) {
        CafePurchaseOrder po = purchaseOrderRepository.findById(id)
                .orElseThrow(() -> new ResourceNotFoundException("Purchase order not found with id: " + id));
        Long authBizId = SecurityUtils.getCurrentBusinessId();
        if (authBizId != null && !authBizId.equals(po.getBusinessId())) {
            throw new AccessDeniedException("Access denied: You do not have permission to delete this purchase order");
        }
        purchaseOrderRepository.delete(po);
    }

    @Transactional
    public CafePurchaseOrder updatePurchaseOrderStatus(Long id, String status) {
        CafePurchaseOrder po = purchaseOrderRepository.findById(id)
                .orElseThrow(() -> new ResourceNotFoundException("Purchase order not found: " + id));
        Long authBizId = SecurityUtils.getCurrentBusinessId();
        if (authBizId != null && !authBizId.equals(po.getBusinessId())) {
            throw new AccessDeniedException("Access denied: You do not have permission to update this purchase order");
        }
        po.setStatus(status);
        return purchaseOrderRepository.save(po);
    }

    public List<CafeGoodsReceipt> getGoodsReceipts(Long businessId) {
        Long bid = SecurityUtils.validateAndGetBusinessId(businessId);
        return goodsReceiptRepository.findByBusinessIdOrderByIdDesc(bid);
    }

    @Transactional
    public CafeGoodsReceipt saveGoodsReceipt(CafeGoodsReceipt grn) {
        Long bid = SecurityUtils.validateAndGetBusinessId(grn.getBusinessId());
        grn.setBusinessId(bid);
        CafeGoodsReceipt savedGrn = goodsReceiptRepository.save(grn);

        // Optionally update linked PO status to Received if matching PO exists
        if (grn.getPoNumber() != null) {
            List<CafePurchaseOrder> pos = purchaseOrderRepository.findByBusinessIdOrderByIdDesc(bid);
            for (CafePurchaseOrder po : pos) {
                if (grn.getPoNumber().equalsIgnoreCase(po.getPoNumber())) {
                    po.setStatus("Received");
                    purchaseOrderRepository.save(po);
                    break;
                }
            }
        }

        return savedGrn;
    }

    @Transactional
    public void deleteGoodsReceipt(Long id) {
        CafeGoodsReceipt grn = goodsReceiptRepository.findById(id)
                .orElseThrow(() -> new ResourceNotFoundException("Goods receipt not found with id: " + id));
        Long authBizId = SecurityUtils.getCurrentBusinessId();
        if (authBizId != null && !authBizId.equals(grn.getBusinessId())) {
            throw new AccessDeniedException("Access denied: You do not have permission to delete this goods receipt");
        }
        goodsReceiptRepository.delete(grn);
    }

    public List<CafeSupplierInvoice> getSupplierInvoices(Long businessId) {
        Long bid = SecurityUtils.validateAndGetBusinessId(businessId);
        return supplierInvoiceRepository.findByBusinessIdOrderByIdDesc(bid);
    }

    @Transactional
    public CafeSupplierInvoice saveSupplierInvoice(CafeSupplierInvoice invoice) {
        Long bid = SecurityUtils.validateAndGetBusinessId(invoice.getBusinessId());
        invoice.setBusinessId(bid);
        return supplierInvoiceRepository.save(invoice);
    }

    @Transactional
    public void deleteSupplierInvoice(Long id) {
        CafeSupplierInvoice invoice = supplierInvoiceRepository.findById(id)
                .orElseThrow(() -> new ResourceNotFoundException("Supplier invoice not found with id: " + id));
        Long authBizId = SecurityUtils.getCurrentBusinessId();
        if (authBizId != null && !authBizId.equals(invoice.getBusinessId())) {
            throw new AccessDeniedException("Access denied: You do not have permission to delete this invoice");
        }
        supplierInvoiceRepository.delete(invoice);
    }

    public List<CafePurchaseReturn> getPurchaseReturns(Long businessId) {
        Long bid = SecurityUtils.validateAndGetBusinessId(businessId);
        return purchaseReturnRepository.findByBusinessIdOrderByIdDesc(bid);
    }

    @Transactional
    public CafePurchaseReturn savePurchaseReturn(CafePurchaseReturn ret) {
        Long bid = SecurityUtils.validateAndGetBusinessId(ret.getBusinessId());
        ret.setBusinessId(bid);
        return purchaseReturnRepository.save(ret);
    }

    @Transactional
    public void deletePurchaseReturn(Long id) {
        CafePurchaseReturn ret = purchaseReturnRepository.findById(id)
                .orElseThrow(() -> new ResourceNotFoundException("Purchase return not found with id: " + id));
        Long authBizId = SecurityUtils.getCurrentBusinessId();
        if (authBizId != null && !authBizId.equals(ret.getBusinessId())) {
            throw new AccessDeniedException("Access denied: You do not have permission to delete this return");
        }
        purchaseReturnRepository.delete(ret);
    }

    public CafePurchaseSummaryDto getSummary(Long businessId) {
        Long bid = SecurityUtils.validateAndGetBusinessId(businessId);
        List<CafeSupplier> suppliers = supplierRepository.findByBusinessIdOrderByIdDesc(bid);
        List<CafePurchaseOrder> pos = purchaseOrderRepository.findByBusinessIdOrderByIdDesc(bid);
        List<CafeGoodsReceipt> grns = goodsReceiptRepository.findByBusinessIdOrderByIdDesc(bid);
        List<CafeSupplierInvoice> invoices = supplierInvoiceRepository.findByBusinessIdOrderByIdDesc(bid);
        List<CafePurchaseReturn> returns = purchaseReturnRepository.findByBusinessIdOrderByIdDesc(bid);

        long pendingPos = pos.stream().filter(p -> "Pending".equalsIgnoreCase(p.getStatus())).count();

        BigDecimal totalSpend = pos.stream()
                .filter(p -> !"Cancelled".equalsIgnoreCase(p.getStatus()))
                .map(p -> p.getTotalAmount() != null ? p.getTotalAmount() : BigDecimal.ZERO)
                .reduce(BigDecimal.ZERO, BigDecimal::add);

        BigDecimal totalCleared = invoices.stream()
                .map(i -> i.getPaidAmount() != null ? i.getPaidAmount() : BigDecimal.ZERO)
                .reduce(BigDecimal.ZERO, BigDecimal::add);

        BigDecimal outstanding = invoices.stream()
                .map(i -> i.getBalanceDue() != null ? i.getBalanceDue() : BigDecimal.ZERO)
                .reduce(BigDecimal.ZERO, BigDecimal::add);

        BigDecimal returnsCredit = returns.stream()
                .map(r -> r.getCreditAmount() != null ? r.getCreditAmount() : BigDecimal.ZERO)
                .reduce(BigDecimal.ZERO, BigDecimal::add);

        return CafePurchaseSummaryDto.builder()
                .totalSuppliers(suppliers.size())
                .totalPurchaseOrders(pos.size())
                .pendingPurchaseOrders(pendingPos)
                .totalGoodsReceipts(grns.size())
                .totalInvoices(invoices.size())
                .totalSpend(totalSpend)
                .totalCleared(totalCleared)
                .outstandingLiabilities(outstanding)
                .totalCreditsClaimed(returnsCredit)
                .build();
    }
}
