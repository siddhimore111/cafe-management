package com.ajalkar.cafe.platform.service;

import com.ajalkar.cafe.platform.entity.AuditLog;
import com.ajalkar.cafe.platform.repository.AuditLogRepository;
import com.ajalkar.cafe.security.CafeUserPrincipal;
import com.ajalkar.cafe.security.SecurityUtils;
import com.fasterxml.jackson.databind.ObjectMapper;
import jakarta.servlet.http.HttpServletRequest;
import lombok.RequiredArgsConstructor;
import lombok.extern.slf4j.Slf4j;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Propagation;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.web.context.request.RequestContextHolder;
import org.springframework.web.context.request.ServletRequestAttributes;

@Service
@RequiredArgsConstructor
@Slf4j
public class AuditLogService {

    private final AuditLogRepository auditLogRepository;
    private final ObjectMapper objectMapper;

    @Transactional(propagation = Propagation.REQUIRES_NEW)
    public void record(String module, String action, String entityType, String entityId,
                       Long businessId, Long branchId, String productCode,
                       Object oldVal, Object newVal, String result) {
        try {
            CafeUserPrincipal principal = SecurityUtils.getCurrentUser();
            recordInternal(
                    principal != null ? principal.getId() : null,
                    principal != null ? principal.getUsername() : "SYSTEM",
                    principal != null ? principal.getRole() : "SYSTEM",
                    businessId, branchId, productCode, module, action, entityType, entityId,
                    oldVal, newVal, resolveClientIp(), result
            );
        } catch (Exception ex) {
            log.warn("Audit log write failed for {}/{}: {}", module, action, ex.getMessage());
        }
    }

    @Transactional(propagation = Propagation.REQUIRES_NEW)
    public void recordForActor(Long userId, String username, String role,
                               String module, String action, String entityType, String entityId,
                               Long businessId, Long branchId, String productCode,
                               Object oldVal, Object newVal, String ipAddress, String result) {
        try {
            recordInternal(userId, username, role, businessId, branchId, productCode,
                    module, action, entityType, entityId, oldVal, newVal,
                    ipAddress != null ? ipAddress : resolveClientIp(), result);
        } catch (Exception ex) {
            log.warn("Audit log write failed for {}/{}: {}", module, action, ex.getMessage());
        }
    }

    private void recordInternal(Long userId, String username, String role,
                                Long businessId, Long branchId, String productCode,
                                String module, String action, String entityType, String entityId,
                                Object oldVal, Object newVal, String ipAddress, String result) {
        AuditLog entry = AuditLog.builder()
                .userId(userId)
                .username(username)
                .role(role)
                .businessId(businessId)
                .branchId(branchId)
                .productCode(productCode)
                .module(module)
                .action(action)
                .entityType(entityType)
                .entityId(entityId)
                .oldValueJson(toJson(oldVal))
                .newValueJson(toJson(newVal))
                .ipAddress(ipAddress)
                .result(result != null ? result : "SUCCESS")
                .build();
        auditLogRepository.save(entry);
    }

    private String toJson(Object val) {
        if (val == null) return null;
        if (val instanceof String s) return s;
        try {
            return objectMapper.writeValueAsString(val);
        } catch (Exception ex) {
            return String.valueOf(val);
        }
    }

    public static String resolveClientIp() {
        try {
            if (RequestContextHolder.getRequestAttributes() instanceof ServletRequestAttributes attrs) {
                HttpServletRequest req = attrs.getRequest();
                String forwarded = req.getHeader("X-Forwarded-For");
                if (forwarded != null && !forwarded.isBlank()) {
                    return forwarded.split(",")[0].trim();
                }
                return req.getRemoteAddr();
            }
        } catch (Exception ignored) {}
        return "127.0.0.1";
    }
}
