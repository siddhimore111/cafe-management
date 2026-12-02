package com.ajalkar.cafe.platform.repository;

import com.ajalkar.cafe.platform.entity.PlatformSetting;
import org.springframework.data.jpa.repository.JpaRepository;

import java.util.List;
import java.util.Optional;

public interface PlatformSettingRepository extends JpaRepository<PlatformSetting, Long> {
    Optional<PlatformSetting> findBySettingKey(String settingKey);
    List<PlatformSetting> findBySectionOrderBySettingKeyAsc(String section);
    List<PlatformSetting> findAllByOrderBySectionAscSettingKeyAsc();
}
