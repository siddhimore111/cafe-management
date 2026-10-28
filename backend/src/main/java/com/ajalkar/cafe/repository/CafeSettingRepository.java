package com.ajalkar.cafe.repository;

import com.ajalkar.cafe.entity.CafeSetting;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.stereotype.Repository;

import java.util.Optional;

@Repository
public interface CafeSettingRepository extends JpaRepository<CafeSetting, Long> {
    Optional<CafeSetting> findByBusinessId(Long businessId);
}
