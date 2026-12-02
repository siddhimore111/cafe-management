package com.ajalkar.cafe.platform.repository;

import com.ajalkar.cafe.platform.entity.PlatformRole;
import org.springframework.data.jpa.repository.JpaRepository;

import java.util.List;
import java.util.Optional;

public interface PlatformRoleRepository extends JpaRepository<PlatformRole, Long> {
    Optional<PlatformRole> findByCode(String code);
    List<PlatformRole> findByScopeAndActiveTrue(String scope);
}
