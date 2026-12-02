package com.ajalkar.cafe.platform.repository;

import com.ajalkar.cafe.platform.entity.NotificationTemplate;
import org.springframework.data.jpa.repository.JpaRepository;

import java.util.Optional;

public interface NotificationTemplateRepository extends JpaRepository<NotificationTemplate, Long> {
    Optional<NotificationTemplate> findByEventCodeAndChannel(String eventCode, String channel);
}
