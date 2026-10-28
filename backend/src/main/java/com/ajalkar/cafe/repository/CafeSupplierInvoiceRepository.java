package com.ajalkar.cafe.repository;

import com.ajalkar.cafe.entity.CafeSupplierInvoice;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.stereotype.Repository;
import java.util.List;

@Repository
public interface CafeSupplierInvoiceRepository extends JpaRepository<CafeSupplierInvoice, Long> {
    List<CafeSupplierInvoice> findByBusinessIdOrderByIdDesc(Long businessId);
}
