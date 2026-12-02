package com.ajalkar.cafe.controller;

import com.ajalkar.cafe.dto.ApiResponse;
import com.ajalkar.cafe.dto.RealTimeEventDto;
import com.ajalkar.cafe.security.JwtTokenProvider;
import com.ajalkar.cafe.service.CafeRealTimeSyncService;
import io.swagger.v3.oas.annotations.Operation;
import io.swagger.v3.oas.annotations.tags.Tag;
import lombok.RequiredArgsConstructor;
import lombok.extern.slf4j.Slf4j;
import org.springframework.http.MediaType;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.*;
import org.springframework.web.servlet.mvc.method.annotation.SseEmitter;

import java.util.Map;

@RestController
@RequestMapping("/api/realtime")
@RequiredArgsConstructor
@Slf4j
@Tag(name = "Centralized Real-Time Sync", description = "Server-Sent Events streaming and live synchronization")
public class CafeRealTimeController {

    private final CafeRealTimeSyncService realTimeSyncService;
    private final JwtTokenProvider jwtTokenProvider;

    @GetMapping(value = {"/stream", "/events"}, produces = MediaType.TEXT_EVENT_STREAM_VALUE)
    @Operation(summary = "Subscribe to live real-time events stream via SSE")
    public SseEmitter subscribe(
            @RequestParam(required = false) Long businessId,
            @RequestParam(required = false) Long branchId,
            @RequestParam(required = false) String token,
            @RequestHeader(value = "Authorization", required = false) String authHeader
    ) {
        Long effBusinessId = businessId != null ? businessId : 1L;
        Long effBranchId = branchId;
        String role = "ANONYMOUS";

        String jwt = token;
        if ((jwt == null || jwt.isBlank()) && authHeader != null && authHeader.startsWith("Bearer ")) {
            jwt = authHeader.substring(7);
        }

        if (jwt != null && !jwt.isBlank() && jwtTokenProvider.validateToken(jwt)) {
            try {
                Long tokenBizId = jwtTokenProvider.getBusinessIdFromToken(jwt);
                if (tokenBizId != null) effBusinessId = tokenBizId;

                Long tokenBranchId = jwtTokenProvider.getBranchIdFromToken(jwt);
                String tokenRole = jwtTokenProvider.getRoleFromToken(jwt);
                if (tokenRole != null) role = tokenRole;

<<<<<<< Updated upstream
                if (CafeRealTimeSyncService.isPlatformRole(role)) {
                    effBusinessId = 0L;
                    effBranchId = null;
                } else {
                    // If user is central admin/owner, leave effBranchId as null (all branches of their business)
                    boolean isOwner = "ROLE_ADMIN".equalsIgnoreCase(role)
                            || "ROLE_OWNER".equalsIgnoreCase(role)
                            || "ROLE_ADMIN_OWNER".equalsIgnoreCase(role)
                            || "ADMIN".equalsIgnoreCase(role)
                            || "OWNER".equalsIgnoreCase(role)
                            || "ADMIN_OWNER".equalsIgnoreCase(role);
                    if (!isOwner && tokenBranchId != null) {
                        effBranchId = tokenBranchId;
                    }
=======
                // If user is central admin/owner, leave effBranchId as null (all branches of their business)
                boolean isOwner = "ROLE_ADMIN".equalsIgnoreCase(role)
                        || "ROLE_OWNER".equalsIgnoreCase(role)
                        || "ROLE_ADMIN_OWNER".equalsIgnoreCase(role)
                        || "ADMIN".equalsIgnoreCase(role)
                        || "OWNER".equalsIgnoreCase(role)
                        || "ADMIN_OWNER".equalsIgnoreCase(role)
                        || "ROLE_SUPER_ADMIN".equalsIgnoreCase(role)
                        || "SUPER_ADMIN".equalsIgnoreCase(role);
                if (!isOwner && tokenBranchId != null) {
                    effBranchId = tokenBranchId;
>>>>>>> Stashed changes
                }
            } catch (Exception e) {
                log.debug("Token parsing in SSE subscription: {}", e.getMessage());
            }
        }

        return realTimeSyncService.registerClient(effBusinessId, effBranchId, role);
    }

    @PostMapping("/broadcast")
    @Operation(summary = "Publish a real-time event to connected branches and admin panels")
    public ResponseEntity<ApiResponse<Boolean>> broadcastEvent(@RequestBody RealTimeEventDto event) {
        if (event.getTimestamp() == null) {
            event.setTimestamp(System.currentTimeMillis());
        }
        realTimeSyncService.publishEvent(event);
        return ResponseEntity.ok(ApiResponse.ok("Event published successfully", true));
    }

    @GetMapping("/poll")
    @Operation(summary = "Poll for recent real-time events since a given timestamp")
    public ResponseEntity<ApiResponse<java.util.List<RealTimeEventDto>>> pollEvents(
            @RequestParam(required = false, defaultValue = "1") Long businessId,
            @RequestParam(required = false) Long branchId,
            @RequestParam(required = false, defaultValue = "0") long since
    ) {
        Long effBizId = com.ajalkar.cafe.security.SecurityUtils.validateAndGetBusinessId(businessId);
        Long effBranchId = com.ajalkar.cafe.security.SecurityUtils.resolveEffectiveBranchId(branchId);
        java.util.List<RealTimeEventDto> events = realTimeSyncService.getEventsSince(effBizId, effBranchId, since);
        return ResponseEntity.ok(ApiResponse.ok("Events fetched", events));
    }

    @GetMapping("/status")
    @Operation(summary = "Get status of real-time sync engine")
    public ResponseEntity<ApiResponse<Map<String, Object>>> getStatus() {
        Map<String, Object> status = Map.of(
                "activeSubscribers", realTimeSyncService.getActiveSubscriberCount(),
                "serverTime", System.currentTimeMillis(),
                "status", "HEALTHY"
        );
        return ResponseEntity.ok(ApiResponse.ok("Real-time engine status", status));
    }
}
