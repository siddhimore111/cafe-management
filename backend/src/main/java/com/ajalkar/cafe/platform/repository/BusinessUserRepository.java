package com.ajalkar.cafe.platform.repository;

import com.ajalkar.cafe.platform.entity.BusinessUser;
import org.springframework.data.jpa.repository.JpaRepository;

import java.util.List;
import java.util.Optional;

public interface BusinessUserRepository extends JpaRepository<BusinessUser, Long> {
    List<BusinessUser> findByBusinessId(Long businessId);
    List<BusinessUser> findByUserId(Long userId);
    Optional<BusinessUser> findByBusinessIdAndUserId(Long businessId, Long userId);
}
