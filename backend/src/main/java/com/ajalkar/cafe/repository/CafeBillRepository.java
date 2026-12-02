package com.ajalkar.cafe.repository;

import com.ajalkar.cafe.entity.CafeBill;
import com.ajalkar.cafe.entity.enums.BillStatus;
import jakarta.persistence.LockModeType;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Lock;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;
import org.springframework.stereotype.Repository;

import java.util.List;
import java.util.Optional;

@Repository
public interface CafeBillRepository extends JpaRepository<CafeBill, String> {
    Optional<CafeBill> findByOrderId(Long orderId);
    Optional<CafeBill> findByOrderIdAndBusinessId(Long orderId, Long businessId);
    Optional<CafeBill> findByBillNumber(String billNumber);
    Optional<CafeBill> findByBillNumberAndBusinessId(String billNumber, Long businessId);
    Optional<CafeBill> findByIdAndBusinessId(String id, Long businessId);
    List<CafeBill> findByBusinessId(Long businessId);
    List<CafeBill> findByBusinessIdAndBranchId(Long businessId, Long branchId);
    List<CafeBill> findByBusinessIdAndStatus(Long businessId, BillStatus status);
    List<CafeBill> findByBusinessIdAndBranchIdAndStatus(Long businessId, Long branchId, BillStatus status);
    List<CafeBill> findByBusinessIdAndCreatedAtBetween(Long businessId, java.time.LocalDateTime start, java.time.LocalDateTime end);
    List<CafeBill> findByBusinessIdAndBranchIdAndCreatedAtBetween(Long businessId, Long branchId, java.time.LocalDateTime start, java.time.LocalDateTime end);

    @Lock(LockModeType.PESSIMISTIC_WRITE)
    @Query("SELECT b FROM CafeBill b WHERE b.id = :id AND b.businessId = :businessId")
    Optional<CafeBill> findByIdAndBusinessIdForUpdate(@Param("id") String id, @Param("businessId") Long businessId);

    @Lock(LockModeType.PESSIMISTIC_WRITE)
    @Query("SELECT b FROM CafeBill b WHERE b.billNumber = :billNumber AND b.businessId = :businessId")
    Optional<CafeBill> findByBillNumberAndBusinessIdForUpdate(@Param("billNumber") String billNumber, @Param("businessId") Long businessId);
}
