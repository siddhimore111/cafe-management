package com.ajalkar.cafe.platform.repository;

import com.ajalkar.cafe.platform.entity.UserModulePermission;
import org.springframework.data.jpa.repository.JpaRepository;

import java.util.List;
import java.util.Optional;

public interface UserModulePermissionRepository extends JpaRepository<UserModulePermission, Long> {
    List<UserModulePermission> findByUserId(Long userId);
    List<UserModulePermission> findByBusinessId(Long businessId);
    Optional<UserModulePermission> findByUserIdAndModuleId(Long userId, Long moduleId);
    void deleteByUserId(Long userId);
}
