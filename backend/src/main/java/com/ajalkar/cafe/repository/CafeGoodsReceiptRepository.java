package com.ajalkar.cafe.repository;

import com.ajalkar.cafe.entity.CafeGoodsReceipt;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.stereotype.Repository;
import java.util.List;

@Repository
public interface CafeGoodsReceiptRepository extends JpaRepository<CafeGoodsReceipt, Long> {
    List<CafeGoodsReceipt> findByBusinessIdOrderByIdDesc(Long businessId);
}
