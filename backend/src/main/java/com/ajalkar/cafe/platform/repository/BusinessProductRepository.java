package com.ajalkar.cafe.platform.repository;

import com.ajalkar.cafe.platform.entity.BusinessProduct;
import org.springframework.data.jpa.repository.JpaRepository;

import java.util.List;
import java.util.Optional;

public interface BusinessProductRepository extends JpaRepository<BusinessProduct, Long> {
    List<BusinessProduct> findByBusinessId(Long businessId);
    List<BusinessProduct> findByProductId(Long productId);
    Optional<BusinessProduct> findByBusinessIdAndProductId(Long businessId, Long productId);
}
