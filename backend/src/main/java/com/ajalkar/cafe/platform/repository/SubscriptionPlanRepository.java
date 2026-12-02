package com.ajalkar.cafe.platform.repository;

import com.ajalkar.cafe.platform.entity.SubscriptionPlan;
import org.springframework.data.jpa.repository.JpaRepository;

import java.util.List;
import java.util.Optional;

public interface SubscriptionPlanRepository extends JpaRepository<SubscriptionPlan, Long> {
    Optional<SubscriptionPlan> findByCode(String code);
    List<SubscriptionPlan> findByProductIdAndActiveTrue(Long productId);
    List<SubscriptionPlan> findByPlanTypeAndActiveTrue(String planType);
}
