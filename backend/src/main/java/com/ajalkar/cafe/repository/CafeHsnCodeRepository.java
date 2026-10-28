package com.ajalkar.cafe.repository;

import com.ajalkar.cafe.entity.CafeHsnCode;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.stereotype.Repository;

import java.util.List;
import java.util.Optional;

@Repository
public interface CafeHsnCodeRepository extends JpaRepository<CafeHsnCode, Long> {
    List<CafeHsnCode> findByBusinessId(Long businessId);
    List<CafeHsnCode> findByBusinessIdAndIsActiveTrue(Long businessId);
    Optional<CafeHsnCode> findByBusinessIdAndCode(Long businessId, String code);
}
