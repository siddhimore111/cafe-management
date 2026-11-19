package com.ajalkar.cafe.service;

import com.ajalkar.cafe.dto.RealTimeEventDto;
import lombok.extern.slf4j.Slf4j;
import org.springframework.scheduling.annotation.Scheduled;
import org.springframework.stereotype.Service;
import org.springframework.web.servlet.mvc.method.annotation.SseEmitter;

import java.io.IOException;
import java.util.List;
import java.util.UUID;
import java.util.concurrent.CopyOnWriteArrayList;

@Service
@Slf4j
public class CafeRealTimeSyncService {

    private static final Long SSE_TIMEOUT = 30 * 60 * 1000L; // 30 minutes

    public record ClientSubscriber(
            String id,
            Long businessId,
            Long branchId,
            String role,
            SseEmitter emitter
    ) {}

    private final List<ClientSubscriber> subscribers = new CopyOnWriteArrayList<>();
    private final java.util.concurrent.ConcurrentLinkedDeque<RealTimeEventDto> eventHistory = new java.util.concurrent.ConcurrentLinkedDeque<>();

    public SseEmitter registerClient(Long businessId, Long branchId, String role) {
        Long bizId = businessId != null ? businessId : 1L;
        String subId = UUID.randomUUID().toString();
        SseEmitter emitter = new SseEmitter(SSE_TIMEOUT);

        ClientSubscriber subscriber = new ClientSubscriber(subId, bizId, branchId, role, emitter);
        subscribers.add(subscriber);

        emitter.onCompletion(() -> {
            subscribers.remove(subscriber);
            log.debug("[SSE] Subscriber {} disconnected (completed). Remaining: {}", subId, subscribers.size());
        });

        emitter.onTimeout(() -> {
            subscribers.remove(subscriber);
            emitter.complete();
            log.debug("[SSE] Subscriber {} disconnected (timeout). Remaining: {}", subId, subscribers.size());
        });

        emitter.onError((ex) -> {
            subscribers.remove(subscriber);
            log.debug("[SSE] Subscriber {} error: {}. Remaining: {}", subId, ex.getMessage(), subscribers.size());
        });

        try {
            RealTimeEventDto initEvent = RealTimeEventDto.builder()
                    .eventType("INIT")
                    .businessId(bizId)
                    .branchId(branchId)
                    .action("CONNECT")
                    .timestamp(System.currentTimeMillis())
                    .message("Real-time synchronization active. Connected to Centralized Database.")
                    .build();

            emitter.send(SseEmitter.event()
                    .name("INIT")
                    .data(initEvent));
            log.info("[SSE] Registered client {} (biz: {}, branch: {}, role: {}). Total subscribers: {}",
                    subId, bizId, branchId, role, subscribers.size());
        } catch (IOException e) {
            subscribers.remove(subscriber);
            log.warn("[SSE] Failed to send handshake to client {}: {}", subId, e.getMessage());
        }

        return emitter;
    }

    public void publishEvent(RealTimeEventDto event) {
        if (event == null) return;
        if (event.getTimestamp() == null) {
            event.setTimestamp(System.currentTimeMillis());
        }

        eventHistory.addLast(event);
        while (eventHistory.size() > 200) {
            eventHistory.pollFirst();
        }

        Long eventBizId = event.getBusinessId() != null ? event.getBusinessId() : 1L;
        Long eventBranchId = event.getBranchId();

        log.info("[REAL-TIME EVENT] Type: {} | Branch: {} | Action: {} | Msg: {}",
                event.getEventType(), eventBranchId != null ? eventBranchId : "GLOBAL",
                event.getAction(), event.getMessage());

        List<ClientSubscriber> deadEmitters = new java.util.ArrayList<>();

        for (ClientSubscriber sub : subscribers) {
            // Match business
            if (!eventBizId.equals(sub.businessId())) {
                continue;
            }

            // Match branch scope:
            // 1. sub.branchId == null means subscriber is Admin/Owner with full visibility across ALL branches
            // 2. Any subscriber with ADMIN/OWNER/CAFE_ADMIN role has centralized multi-branch oversight
            // 3. eventBranchId == null means event is global to all branches
            // 4. sub.branchId.equals(eventBranchId) means event is for this specific branch
            boolean isOwnerOrAdmin = "ADMIN".equalsIgnoreCase(sub.role()) 
                    || "OWNER".equalsIgnoreCase(sub.role()) 
                    || "ROLE_ADMIN".equalsIgnoreCase(sub.role()) 
                    || "ROLE_OWNER".equalsIgnoreCase(sub.role())
                    || "CAFE_ADMIN".equalsIgnoreCase(sub.role());

            boolean shouldReceive = isOwnerOrAdmin
                    || (sub.branchId() == null)
                    || (eventBranchId == null)
                    || (sub.branchId().equals(eventBranchId));

            if (!shouldReceive) {
                continue;
            }

            try {
                sub.emitter().send(SseEmitter.event()
                        .name(event.getEventType())
                        .data(event));
            } catch (Exception ex) {
                log.debug("[SSE] Failed delivering event to subscriber {}: {}", sub.id(), ex.getMessage());
                deadEmitters.add(sub);
            }
        }

        if (!deadEmitters.isEmpty()) {
            subscribers.removeAll(deadEmitters);
        }
    }

    @Scheduled(fixedRate = 20000)
    public void sendHeartbeat() {
        if (subscribers.isEmpty()) return;

        List<ClientSubscriber> deadEmitters = new java.util.ArrayList<>();
        for (ClientSubscriber sub : subscribers) {
            try {
                sub.emitter().send(SseEmitter.event()
                        .name("PING")
                        .data("{\"type\":\"PING\",\"timestamp\":" + System.currentTimeMillis() + "}"));
            } catch (Exception ex) {
                deadEmitters.add(sub);
            }
        }

        if (!deadEmitters.isEmpty()) {
            subscribers.removeAll(deadEmitters);
            log.debug("[SSE Heartbeat] Cleaned up {} disconnected clients. Active: {}",
                    deadEmitters.size(), subscribers.size());
        }
    }

    public List<RealTimeEventDto> getEventsSince(Long businessId, Long branchId, long sinceTimestamp) {
        Long bizId = businessId != null ? businessId : 1L;
        return eventHistory.stream()
                .filter(e -> {
                    if (e.getTimestamp() == null || e.getTimestamp() <= sinceTimestamp) return false;
                    Long eBiz = e.getBusinessId() != null ? e.getBusinessId() : 1L;
                    if (!bizId.equals(eBiz)) return false;
                    if (branchId == null) return true;
                    Long eBranch = e.getBranchId() != null ? e.getBranchId() : 1L;
                    return eBranch.equals(branchId);
                })
                .toList();
    }

    public int getActiveSubscriberCount() {
        return subscribers.size();
    }
}
