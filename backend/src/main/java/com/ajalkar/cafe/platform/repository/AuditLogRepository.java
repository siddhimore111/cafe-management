package com.ajalkar.cafe.platform.repository;

import com.ajalkar.cafe.platform.entity.AuditLog;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.Pageable;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.JpaSpecificationExecutor;

public interface AuditLogRepository extends JpaRepository<AuditLog, Long>, JpaSpecificationExecutor<AuditLog> {
    Page<AuditLog> findByBusinessIdOrderByCreatedAtUtcDesc(Long businessId, Pageable pageable);
    Page<AuditLog> findAllByOrderByCreatedAtUtcDesc(Pageable pageable);
}
