package com.ajalkar.cafe.repository;

import com.ajalkar.cafe.entity.CafeSupplier;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.stereotype.Repository;
import java.util.List;

@Repository
public interface CafeSupplierRepository extends JpaRepository<CafeSupplier, Long> {
    List<CafeSupplier> findByBusinessIdOrderByIdDesc(Long businessId);
}
