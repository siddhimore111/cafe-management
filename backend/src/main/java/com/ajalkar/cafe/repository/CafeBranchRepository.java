package com.ajalkar.cafe.repository;

import com.ajalkar.cafe.entity.CafeBranch;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.stereotype.Repository;

import java.util.List;
import java.util.Optional;

@Repository
public interface CafeBranchRepository extends JpaRepository<CafeBranch, Long> {
    List<CafeBranch> findByBusinessId(Long businessId);
    List<CafeBranch> findByBusinessIdAndStatus(Long businessId, String status);
    Optional<CafeBranch> findByIdAndBusinessId(Long id, Long businessId);
    Optional<CafeBranch> findFirstByBusinessIdOrderByIdAsc(Long businessId);
    Optional<CafeBranch> findFirstByBusinessIdAndStatusOrderByIdAsc(Long businessId, String status);
    long countByBusinessId(Long businessId);
}
