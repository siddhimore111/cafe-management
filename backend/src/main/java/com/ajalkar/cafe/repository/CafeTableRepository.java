package com.ajalkar.cafe.repository;

import com.ajalkar.cafe.entity.CafeTable;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.stereotype.Repository;

import java.util.List;
import java.util.Optional;

@Repository
public interface CafeTableRepository extends JpaRepository<CafeTable, Long> {
    List<CafeTable> findByBusinessId(Long businessId);
    List<CafeTable> findByBusinessIdAndBranchId(Long businessId, Long branchId);
    Optional<CafeTable> findByIdAndBusinessId(Long id, Long businessId);
    Optional<CafeTable> findByTableNumberAndBusinessId(String tableNumber, Long businessId);
    Optional<CafeTable> findByBusinessIdAndBranchIdAndTableNumber(Long businessId, Long branchId, String tableNumber);
    Optional<CafeTable> findByTableNumber(String tableNumber);
}
