package com.ajalkar.cafe.platform.repository;

import com.ajalkar.cafe.platform.entity.Subscription;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.JpaSpecificationExecutor;

import java.time.LocalDateTime;
import java.util.List;
import java.util.Optional;

public interface SubscriptionRepository extends JpaRepository<Subscription, Long>, JpaSpecificationExecutor<Subscription> {
    List<Subscription> findByBusinessIdOrderByCreatedAtDesc(Long businessId);
    List<Subscription> findByBranchIdOrderByCreatedAtDesc(Long branchId);
    Optional<Subscription> findFirstByBranchIdAndProductIdAndStatusInOrderByCreatedAtDesc(Long branchId, Long productId, List<String> statuses);
    boolean existsByBusinessIdAndProductIdAndTrialUsedTrue(Long businessId, Long productId);
    boolean existsByBranchIdAndProductIdAndTrialUsedTrue(Long branchId, Long productId);
    List<Subscription> findByStatusInAndExpiresAtUtcBefore(List<String> statuses, LocalDateTime cutoffUtc);
    List<Subscription> findByStatusInAndExpiresAtUtcBetween(List<String> statuses, LocalDateTime startUtc, LocalDateTime endUtc);
    long countByStatus(String status);
    long countByPlanTypeAndStatusIn(String planType, List<String> statuses);
}
