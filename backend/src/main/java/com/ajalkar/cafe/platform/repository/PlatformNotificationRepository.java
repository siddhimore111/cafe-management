package com.ajalkar.cafe.platform.repository;

import com.ajalkar.cafe.platform.entity.PlatformNotification;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.Pageable;
import org.springframework.data.jpa.repository.JpaRepository;

public interface PlatformNotificationRepository extends JpaRepository<PlatformNotification, Long> {
    Page<PlatformNotification> findAllByOrderByCreatedAtDesc(Pageable pageable);
    Page<PlatformNotification> findByBusinessIdOrderByCreatedAtDesc(Long businessId, Pageable pageable);
    Page<PlatformNotification> findByRecipientUserIdOrderByCreatedAtDesc(Long userId, Pageable pageable);
}
