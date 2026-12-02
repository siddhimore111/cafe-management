package com.ajalkar.cafe.platform.repository;

import com.ajalkar.cafe.platform.entity.SubscriptionHistory;
import org.springframework.data.jpa.repository.JpaRepository;

import java.util.List;

public interface SubscriptionHistoryRepository extends JpaRepository<SubscriptionHistory, Long> {
    List<SubscriptionHistory> findBySubscriptionIdOrderByCreatedAtDesc(Long subscriptionId);
    List<SubscriptionHistory> findByBusinessIdOrderByCreatedAtDesc(Long businessId);
}
