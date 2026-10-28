package com.ajalkar.cafe.repository;

import com.ajalkar.cafe.entity.CafeGstRate;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.stereotype.Repository;

import java.util.List;
import java.util.Optional;

@Repository
public interface CafeGstRateRepository extends JpaRepository<CafeGstRate, Long> {
    List<CafeGstRate> findByBusinessId(Long businessId);
    List<CafeGstRate> findByBusinessIdAndIsActiveTrue(Long businessId);
    Optional<CafeGstRate> findByBusinessIdAndIsDefaultTrue(Long businessId);
}
