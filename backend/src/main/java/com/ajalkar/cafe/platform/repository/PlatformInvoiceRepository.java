package com.ajalkar.cafe.platform.repository;

import com.ajalkar.cafe.platform.entity.PlatformInvoice;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.JpaSpecificationExecutor;

import java.util.List;
import java.util.Optional;

public interface PlatformInvoiceRepository extends JpaRepository<PlatformInvoice, Long>, JpaSpecificationExecutor<PlatformInvoice> {
    Optional<PlatformInvoice> findByInvoiceNumber(String invoiceNumber);
    Optional<PlatformInvoice> findByPaymentId(Long paymentId);
    List<PlatformInvoice> findByBusinessIdOrderByIssuedAtUtcDesc(Long businessId);
}
