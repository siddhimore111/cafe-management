package com.ajalkar.cafe.platform.repository;

import com.ajalkar.cafe.platform.entity.BranchProduct;
import org.springframework.data.jpa.repository.JpaRepository;

import java.util.List;
import java.util.Optional;

public interface BranchProductRepository extends JpaRepository<BranchProduct, Long> {
    List<BranchProduct> findByBusinessId(Long businessId);
    List<BranchProduct> findByBranchId(Long branchId);
    Optional<BranchProduct> findByBranchIdAndProductId(Long branchId, Long productId);
}
