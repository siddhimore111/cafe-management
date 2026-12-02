package com.ajalkar.cafe.platform.repository;

import com.ajalkar.cafe.platform.entity.PlatformPayment;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.JpaSpecificationExecutor;

import java.util.List;
import java.util.Optional;

public interface PlatformPaymentRepository extends JpaRepository<PlatformPayment, Long>, JpaSpecificationExecutor<PlatformPayment> {
    Optional<PlatformPayment> findByPaymentRef(String paymentRef);
    Optional<PlatformPayment> findByGatewayOrderId(String gatewayOrderId);
    Optional<PlatformPayment> findByGatewayPaymentId(String gatewayPaymentId);
    List<PlatformPayment> findByBusinessIdOrderByCreatedAtDesc(Long businessId);
    List<PlatformPayment> findByBranchIdOrderByCreatedAtDesc(Long branchId);
    long countByStatus(String status);
}
