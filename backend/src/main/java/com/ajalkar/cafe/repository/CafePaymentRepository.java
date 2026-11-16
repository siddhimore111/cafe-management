package com.ajalkar.cafe.repository;

import com.ajalkar.cafe.entity.CafePayment;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.stereotype.Repository;

import java.util.List;
import java.util.Optional;

@Repository
public interface CafePaymentRepository extends JpaRepository<CafePayment, String> {
    List<CafePayment> findByStatus(String status);
    List<CafePayment> findByBillId(String billId);
    List<CafePayment> findByBusinessId(Long businessId);
    List<CafePayment> findByBusinessIdAndBranchId(Long businessId, Long branchId);
    List<CafePayment> findByBusinessIdAndStatus(Long businessId, String status);
    List<CafePayment> findByBusinessIdAndBranchIdAndStatus(Long businessId, Long branchId, String status);
    Optional<CafePayment> findByIdAndBusinessId(String id, Long businessId);
    Optional<CafePayment> findByBillIdAndBusinessId(String billId, Long businessId);
    Optional<CafePayment> findByBusinessIdAndIdempotencyKey(Long businessId, String idempotencyKey);
    Optional<CafePayment> findByBillIdAndStatus(String billId, String status);
}
