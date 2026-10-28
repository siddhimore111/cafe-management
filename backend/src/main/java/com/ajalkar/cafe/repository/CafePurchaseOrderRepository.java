package com.ajalkar.cafe.repository;

import com.ajalkar.cafe.entity.CafePurchaseOrder;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.stereotype.Repository;
import java.util.List;

@Repository
public interface CafePurchaseOrderRepository extends JpaRepository<CafePurchaseOrder, Long> {
    List<CafePurchaseOrder> findByBusinessIdOrderByIdDesc(Long businessId);
}
