package com.ajalkar.cafe.platform.repository;

import com.ajalkar.cafe.platform.entity.ProductModule;
import org.springframework.data.jpa.repository.JpaRepository;

import java.util.List;
import java.util.Optional;

public interface ProductModuleRepository extends JpaRepository<ProductModule, Long> {
    List<ProductModule> findByProductIdOrderByDisplayOrderAsc(Long productId);
    Optional<ProductModule> findByProductIdAndModuleCode(Long productId, String moduleCode);
}
