package com.ajalkar.cafe.platform.repository;

import com.ajalkar.cafe.platform.entity.PlanFeature;
import org.springframework.data.jpa.repository.JpaRepository;

import java.util.List;

public interface PlanFeatureRepository extends JpaRepository<PlanFeature, Long> {
    List<PlanFeature> findByPlanId(Long planId);
    void deleteByPlanId(Long planId);
}
