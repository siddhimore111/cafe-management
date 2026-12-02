package com.ajalkar.cafe.platform.service;

import com.ajalkar.cafe.exception.ResourceNotFoundException;
import com.ajalkar.cafe.platform.dto.PlatformOperationsDto;
import com.ajalkar.cafe.platform.entity.PlatformSetting;
import com.ajalkar.cafe.platform.repository.PlatformSettingRepository;
import com.ajalkar.cafe.platform.security.AesEncryptionService;
import com.ajalkar.cafe.security.CafeUserPrincipal;
import com.ajalkar.cafe.security.SecurityUtils;
import lombok.RequiredArgsConstructor;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.util.List;
import java.util.Map;

@Service
@RequiredArgsConstructor
public class PlatformSettingsService {

    private static final String MASK = "********";

    private final PlatformSettingRepository settingRepository;
    private final AesEncryptionService aesEncryptionService;
    private final AuditLogService auditLogService;

    public List<PlatformOperationsDto.SettingItem> listAllSettings() {
        return settingRepository.findAllByOrderBySectionAscSettingKeyAsc().stream()
                .map(this::toItem)
                .toList();
    }

    @Transactional
    public List<PlatformOperationsDto.SettingItem> updateSettings(PlatformOperationsDto.BulkSettingsUpdateRequest req) {
        CafeUserPrincipal actor = SecurityUtils.getCurrentUser();
        Long actorId = actor != null ? actor.getId() : null;
        if (req.getSettings() == null) {
            return listAllSettings();
        }
        int updatedCount = 0;
        for (PlatformOperationsDto.SettingUpdateEntry entry : req.getSettings()) {
            PlatformSetting setting = settingRepository.findBySettingKey(entry.getSettingKey())
                    .orElseThrow(() -> new ResourceNotFoundException("Setting not found: " + entry.getSettingKey()));

            if (Boolean.TRUE.equals(setting.getIsSecret())) {
                if (Boolean.TRUE.equals(entry.getClearSecret())) {
                    setting.setSettingValue("");
                } else if (entry.getSettingValue() != null
                        && !entry.getSettingValue().isBlank()
                        && !MASK.equals(entry.getSettingValue().trim())) {
                    String toStore = Boolean.TRUE.equals(setting.getIsEncrypted())
                            ? aesEncryptionService.encrypt(entry.getSettingValue().trim())
                            : entry.getSettingValue().trim();
                    setting.setSettingValue(toStore);
                } else {
                    continue;
                }
            } else {
                String rawVal = entry.getSettingValue() != null ? entry.getSettingValue().trim() : "";
                String toStore = Boolean.TRUE.equals(setting.getIsEncrypted()) && !rawVal.isEmpty()
                        ? aesEncryptionService.encrypt(rawVal)
                        : rawVal;
                setting.setSettingValue(toStore);
            }
            setting.setUpdatedBy(actorId);
            settingRepository.save(setting);
            updatedCount++;
        }

        auditLogService.record("SETTINGS", "SETTINGS_UPDATED", "PLATFORM_SETTINGS", "BULK",
                null, null, null, null, "updatedKeys=" + updatedCount, "SUCCESS");
        return listAllSettings();
    }

    public Map<String, Object> getMaintenanceStatus() {
        boolean enabled = "true".equalsIgnoreCase(getPlainSetting("maintenance.enabled", "false"));
        String message = getPlainSetting("maintenance.message", "Scheduled platform maintenance in progress.");
        return Map.of("maintenanceEnabled", enabled, "maintenanceMessage", message);
    }

    private String getPlainSetting(String key, String fallback) {
        return settingRepository.findBySettingKey(key)
                .map(PlatformSetting::getSettingValue)
                .filter(v -> v != null && !v.isBlank())
                .orElse(fallback);
    }

    private PlatformOperationsDto.SettingItem toItem(PlatformSetting s) {
        boolean isSecret = Boolean.TRUE.equals(s.getIsSecret());
        boolean hasVal = s.getSettingValue() != null && !s.getSettingValue().isBlank();
        String exposedValue;
        if (isSecret) {
            exposedValue = hasVal ? MASK : "";
        } else if (Boolean.TRUE.equals(s.getIsEncrypted()) && hasVal) {
            exposedValue = aesEncryptionService.decrypt(s.getSettingValue());
        } else {
            exposedValue = s.getSettingValue() != null ? s.getSettingValue() : "";
        }
        return PlatformOperationsDto.SettingItem.builder()
                .id(s.getId())
                .section(s.getSection())
                .settingKey(s.getSettingKey())
                .settingValue(exposedValue)
                .isEncrypted(s.getIsEncrypted())
                .isSecret(isSecret)
                .hasSecretValue(hasVal)
                .description(s.getDescription())
                .updatedAtUtc(s.getUpdatedAtUtc())
                .build();
    }
}
