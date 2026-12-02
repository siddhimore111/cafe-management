package com.ajalkar.cafe.platform.repository;

import com.ajalkar.cafe.platform.entity.PlatformPermission;
import org.springframework.data.jpa.repository.JpaRepository;

import java.util.Optional;

public interface PlatformPermissionRepository extends JpaRepository<PlatformPermission, Long> {
    Optional<PlatformPermission> findByCode(String code);
}
