package com.ajalkar.cafe.platform.repository;

import com.ajalkar.cafe.platform.entity.BranchUser;
import org.springframework.data.jpa.repository.JpaRepository;

import java.util.List;
import java.util.Optional;

public interface BranchUserRepository extends JpaRepository<BranchUser, Long> {
    List<BranchUser> findByBranchId(Long branchId);
    List<BranchUser> findByBusinessId(Long businessId);
    List<BranchUser> findByUserId(Long userId);
    Optional<BranchUser> findByBranchIdAndUserId(Long branchId, Long userId);
}
