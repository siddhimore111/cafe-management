package com.ajalkar.cafe.platform.repository;

import com.ajalkar.cafe.platform.entity.Refund;
import org.springframework.data.jpa.repository.JpaRepository;

import java.util.List;

public interface RefundRepository extends JpaRepository<Refund, Long> {
    List<Refund> findByPaymentIdOrderByCreatedAtDesc(Long paymentId);
    List<Refund> findByBusinessIdOrderByCreatedAtDesc(Long businessId);
}
