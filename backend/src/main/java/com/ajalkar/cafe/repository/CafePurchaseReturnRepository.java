package com.ajalkar.cafe.repository;

import com.ajalkar.cafe.entity.CafePurchaseReturn;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.stereotype.Repository;
import java.util.List;

@Repository
public interface CafePurchaseReturnRepository extends JpaRepository<CafePurchaseReturn, Long> {
    List<CafePurchaseReturn> findByBusinessIdOrderByIdDesc(Long businessId);
}
