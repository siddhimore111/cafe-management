package com.ajalkar.cafe.platform.service;

import com.ajalkar.cafe.entity.CafeBranch;
import com.ajalkar.cafe.entity.CafeBusiness;
import com.ajalkar.cafe.entity.CafeUser;
import com.ajalkar.cafe.exception.ResourceNotFoundException;
import com.ajalkar.cafe.platform.dto.PlatformOperationsDto;
import com.ajalkar.cafe.platform.entity.*;
import com.ajalkar.cafe.platform.repository.*;
import com.ajalkar.cafe.repository.CafeBranchRepository;
import com.ajalkar.cafe.repository.CafeBusinessRepository;
import com.ajalkar.cafe.repository.CafeUserRepository;
import com.ajalkar.cafe.security.CafeUserPrincipal;
import com.ajalkar.cafe.security.SecurityUtils;
import jakarta.persistence.criteria.Predicate;
import lombok.RequiredArgsConstructor;
import org.springframework.data.domain.*;
import org.springframework.data.jpa.domain.Specification;
import org.springframework.http.HttpStatus;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.web.server.ResponseStatusException;

import java.time.LocalDate;
import java.time.LocalDateTime;
import java.time.LocalTime;
import java.time.ZoneOffset;
import java.util.*;
import java.util.stream.Collectors;

@Service
@RequiredArgsConstructor
public class PlatformSupportService {

    private final SupportTicketRepository ticketRepository;
    private final SupportReplyRepository replyRepository;
    private final PlatformNotificationRepository notificationRepository;
    private final NotificationTemplateRepository templateRepository;
    private final AuditLogRepository auditLogRepository;
    private final CafeBusinessRepository businessRepository;
    private final CafeBranchRepository branchRepository;
    private final CafeUserRepository userRepository;
    private final PlatformNotificationService notificationService;
    private final AuditLogService auditLogService;

    public Page<PlatformOperationsDto.TicketSummary> listTickets(
            String search, String status, String priority, Long businessId, int page, int size
    ) {
        Specification<SupportTicket> spec = (root, query, cb) -> {
            List<Predicate> preds = new ArrayList<>();
            if (search != null && !search.isBlank()) {
                String pattern = "%" + search.trim().toLowerCase() + "%";
                preds.add(cb.or(
                        cb.like(cb.lower(root.get("ticketNumber")), pattern),
                        cb.like(cb.lower(root.get("subject")), pattern)
                ));
            }
            if (status != null && !status.isBlank()) {
                preds.add(cb.equal(cb.upper(root.get("status")), status.trim().toUpperCase()));
            }
            if (priority != null && !priority.isBlank()) {
                preds.add(cb.equal(cb.upper(root.get("priority")), priority.trim().toUpperCase()));
            }
            if (businessId != null) {
                preds.add(cb.equal(root.get("businessId"), businessId));
            }
            return cb.and(preds.toArray(new Predicate[0]));
        };
        Page<SupportTicket> p = ticketRepository.findAll(spec,
                PageRequest.of(page, size, Sort.by(Sort.Direction.DESC, "updatedAt")));
        return p.map(t -> toTicketSummary(t, false, false));
    }

    public PlatformOperationsDto.TicketSummary getTicket(Long id, boolean includeInternalNotes) {
        SupportTicket t = ticketRepository.findById(id)
                .orElseThrow(() -> new ResourceNotFoundException("Support ticket not found"));
        return toTicketSummary(t, true, includeInternalNotes);
    }

    public List<PlatformOperationsDto.TicketSummary> listOwnerTickets(Long businessId) {
        return ticketRepository.findByBusinessIdOrderByUpdatedAtDesc(businessId).stream()
                .map(t -> toTicketSummary(t, true, false))
                .toList();
    }

    @Transactional
    public PlatformOperationsDto.TicketSummary createOwnerTicket(Long businessId, PlatformOperationsDto.CreateTicketRequest req) {
        return createTicketInternal(businessId, req, false);
    }

    @Transactional
    public PlatformOperationsDto.TicketSummary createAdminTicket(PlatformOperationsDto.CreateTicketRequest req) {
        if (req.getBusinessId() == null) {
            throw new IllegalArgumentException("Business is required");
        }
        return createTicketInternal(req.getBusinessId(), req, true);
    }

    private PlatformOperationsDto.TicketSummary createTicketInternal(
            Long businessId,
            PlatformOperationsDto.CreateTicketRequest req,
            boolean includeInternalNotes
    ) {
        CafeUserPrincipal actor = SecurityUtils.getCurrentUser();
        if (req.getBranchId() != null) {
            branchRepository.findByIdAndBusinessId(req.getBranchId(), businessId)
                    .orElseThrow(() -> new ResourceNotFoundException("Branch does not belong to the selected business"));
        }
        String num = "TKT-" + (100000 + new Random().nextInt(900000));
        SupportTicket saved = ticketRepository.save(SupportTicket.builder()
                .ticketNumber(num)
                .businessId(businessId)
                .branchId(req.getBranchId())
                .createdByUserId(actor != null ? actor.getId() : 0L)
                .subject(req.getSubject().trim())
                .description(req.getDescription().trim())
                .priority(req.getPriority() != null && !req.getPriority().isBlank()
                        ? req.getPriority().trim().toUpperCase() : "MEDIUM")
                .status("OPEN")
                .build());

        auditLogService.record("SUPPORT", "TICKET_CREATED", "SUPPORT_TICKET", String.valueOf(saved.getId()),
                businessId, req.getBranchId(), "CAFE", null, saved.getTicketNumber(), "SUCCESS");

        notificationService.dispatch("SUPPORT_TICKET_CREATED", "IN_APP", null, businessId, req.getBranchId(),
                null, "New Support Ticket", "Ticket " + num + ": " + saved.getSubject(),
                Map.of("ticketNumber", num, "subject", saved.getSubject()));

        return toTicketSummary(saved, true, includeInternalNotes);
    }

    @Transactional
    public PlatformOperationsDto.TicketSummary addReply(Long ticketId, PlatformOperationsDto.ReplyTicketRequest req, boolean allowInternal) {
        SupportTicket t = ticketRepository.findById(ticketId)
                .orElseThrow(() -> new ResourceNotFoundException("Support ticket not found"));
        CafeUserPrincipal actor = SecurityUtils.getCurrentUser();
        if (!allowInternal) {
            if (!Objects.equals(t.getBusinessId(), SecurityUtils.getCurrentBusinessId())) {
                throw new ResponseStatusException(HttpStatus.FORBIDDEN, "Ticket belongs to another business");
            }
        }
        boolean internal = allowInternal && Boolean.TRUE.equals(req.getIsInternalNote());
        replyRepository.save(SupportReply.builder()
                .ticketId(ticketId)
                .authorUserId(actor != null ? actor.getId() : 0L)
                .authorName(actor != null ? actor.getUsername() : "system")
                .isInternalNote(internal)
                .message(req.getMessage().trim())
                .build());

        if (!internal) {
            t.setStatus(allowInternal ? "WAITING_FOR_CUSTOMER" : "OPEN");
        }
        t.setUpdatedAt(LocalDateTime.now(ZoneOffset.UTC));
        ticketRepository.save(t);
        auditLogService.record("SUPPORT", "TICKET_REPLIED", "SUPPORT_TICKET", String.valueOf(ticketId),
                t.getBusinessId(), t.getBranchId(), "CAFE", null, internal ? "internal" : "public", "SUCCESS");
        return toTicketSummary(t, true, allowInternal);
    }

    @Transactional
    public PlatformOperationsDto.TicketSummary updateTicket(Long ticketId, PlatformOperationsDto.UpdateTicketRequest req) {
        SupportTicket t = ticketRepository.findById(ticketId)
                .orElseThrow(() -> new ResourceNotFoundException("Support ticket not found"));
        if (req.getStatus() != null && !req.getStatus().isBlank()) {
            t.setStatus(req.getStatus().trim().toUpperCase());
        }
        if (req.getPriority() != null && !req.getPriority().isBlank()) {
            t.setPriority(req.getPriority().trim().toUpperCase());
        }
        if (req.getAssignedToUserId() != null) {
            t.setAssignedToUserId(req.getAssignedToUserId());
        }
        t.setUpdatedAt(LocalDateTime.now(ZoneOffset.UTC));
        ticketRepository.save(t);
        auditLogService.record("SUPPORT", "TICKET_UPDATED", "SUPPORT_TICKET", String.valueOf(ticketId),
                t.getBusinessId(), t.getBranchId(), "CAFE", null, t.getStatus(), "SUCCESS");
        return toTicketSummary(t, true, true);
    }

    @Transactional
    public PlatformOperationsDto.TicketSummary grantSupportAccess(Long ticketId, int hours) {
        SupportTicket t = ticketRepository.findById(ticketId)
                .orElseThrow(() -> new ResourceNotFoundException("Support ticket not found"));
        if (!SecurityUtils.isPlatformUser() && !Objects.equals(t.getBusinessId(), SecurityUtils.getCurrentBusinessId())) {
            throw new ResponseStatusException(HttpStatus.FORBIDDEN, "Ticket belongs to another business");
        }
        int boundedHours = Math.max(1, Math.min(72, hours));
        t.setSupportAccessGrantedUntil(LocalDateTime.now(ZoneOffset.UTC).plusHours(boundedHours));
        ticketRepository.save(t);
        auditLogService.record("SUPPORT", "SUPPORT_ACCESS_GRANTED", "SUPPORT_TICKET", String.valueOf(ticketId),
                t.getBusinessId(), t.getBranchId(), "CAFE", null, boundedHours + "h", "SUCCESS");
        return toTicketSummary(t, true, false);
    }

    private PlatformOperationsDto.TicketSummary toTicketSummary(SupportTicket t, boolean includeReplies, boolean includeInternal) {
        CafeBusiness bz = businessRepository.findById(t.getBusinessId()).orElse(null);
        CafeBranch br = t.getBranchId() != null ? branchRepository.findById(t.getBranchId()).orElse(null) : null;
        CafeUser assignee = t.getAssignedToUserId() != null ? userRepository.findById(t.getAssignedToUserId()).orElse(null) : null;
        List<PlatformOperationsDto.TicketReplyItem> replies = null;
        if (includeReplies) {
            replies = replyRepository.findByTicketIdOrderByCreatedAtAsc(t.getId()).stream()
                    .filter(r -> includeInternal || !Boolean.TRUE.equals(r.getIsInternalNote()))
                    .map(r -> PlatformOperationsDto.TicketReplyItem.builder()
                            .id(r.getId())
                            .authorUserId(r.getAuthorUserId())
                            .authorName(r.getAuthorName())
                            .isInternalNote(r.getIsInternalNote())
                            .message(r.getMessage())
                            .createdAt(r.getCreatedAt())
                            .build())
                    .toList();
        }
        return PlatformOperationsDto.TicketSummary.builder()
                .id(t.getId())
                .ticketNumber(t.getTicketNumber())
                .businessId(t.getBusinessId())
                .businessName(bz != null ? bz.getBusinessName() : "—")
                .branchId(t.getBranchId())
                .branchName(br != null ? br.getBranchName() : null)
                .createdByUserId(t.getCreatedByUserId())
                .assignedToUserId(t.getAssignedToUserId())
                .assignedToName(assignee != null ? assignee.getFullName() : null)
                .subject(t.getSubject())
                .description(t.getDescription())
                .priority(t.getPriority())
                .status(t.getStatus())
                .supportAccessGrantedUntil(t.getSupportAccessGrantedUntil())
                .createdAt(t.getCreatedAt())
                .updatedAt(t.getUpdatedAt())
                .replies(replies)
                .build();
    }

    public Page<PlatformOperationsDto.NotificationItem> listNotifications(Long businessId, int page, int size) {
        Page<PlatformNotification> res = (businessId != null)
                ? notificationRepository.findByBusinessIdOrderByCreatedAtDesc(businessId, PageRequest.of(page, size))
                : notificationRepository.findAllByOrderByCreatedAtDesc(PageRequest.of(page, size));
        Map<Long, String> bizNames = businessRepository.findAll().stream()
                .collect(Collectors.toMap(CafeBusiness::getId, CafeBusiness::getBusinessName, (a, b) -> a));
        return res.map(n -> PlatformOperationsDto.NotificationItem.builder()
                .id(n.getId())
                .eventCode(n.getEventCode())
                .channel(n.getChannel())
                .businessId(n.getBusinessId())
                .businessName(n.getBusinessId() != null ? bizNames.getOrDefault(n.getBusinessId(), "—") : "Platform Broadcast")
                .branchId(n.getBranchId())
                .recipientAddress(n.getRecipientAddress())
                .title(n.getTitle())
                .message(n.getMessage())
                .deliveryStatus(n.getDeliveryStatus())
                .errorMessage(n.getErrorMessage())
                .sentAtUtc(n.getSentAtUtc())
                .readAtUtc(n.getReadAtUtc())
                .createdAt(n.getCreatedAt())
                .build());
    }

    @Transactional
    public void markNotificationRead(Long id, Long businessId) {
        PlatformNotification n = notificationRepository.findById(id)
                .orElseThrow(() -> new ResourceNotFoundException("Notification not found"));
        if (!SecurityUtils.isPlatformUser() && !Objects.equals(n.getBusinessId(), businessId)) {
            throw new ResponseStatusException(HttpStatus.FORBIDDEN, "Notification belongs to another business");
        }
        n.setReadAtUtc(LocalDateTime.now(ZoneOffset.UTC));
        n.setDeliveryStatus("READ");
        notificationRepository.save(n);
    }

    @Transactional
    public int broadcastNotification(PlatformOperationsDto.BroadcastNotificationRequest req) {
        String channel = req.getChannel() != null && !req.getChannel().isBlank()
                ? req.getChannel().trim().toUpperCase() : "IN_APP";
        List<CafeBusiness> targets = req.getBusinessId() != null
                ? businessRepository.findById(req.getBusinessId()).map(List::of).orElse(List.of())
                : businessRepository.findAll().stream().filter(b -> "ACTIVE".equalsIgnoreCase(b.getStatus())).toList();

        int sent = 0;
        for (CafeBusiness bz : targets) {
            notificationService.dispatch("SYSTEM_MAINTENANCE", channel, bz.getOwnerUserId(), bz.getId(), null,
                    bz.getEmail(), req.getTitle().trim(), req.getMessage().trim(),
                    Map.of("message", req.getMessage().trim(), "businessName", bz.getBusinessName()));
            sent++;
        }
        auditLogService.record("NOTIFICATION", "BROADCAST_SENT", "PLATFORM_NOTIFICATION", channel,
                req.getBusinessId(), null, null, null, "count=" + sent, "SUCCESS");
        return sent;
    }

    public List<PlatformOperationsDto.TemplateItem> listTemplates() {
        return templateRepository.findAll().stream()
                .map(t -> PlatformOperationsDto.TemplateItem.builder()
                        .id(t.getId())
                        .eventCode(t.getEventCode())
                        .channel(t.getChannel())
                        .subject(t.getSubject())
                        .bodyTemplate(t.getBodyTemplate())
                        .active(t.getActive())
                        .updatedAt(t.getUpdatedAt())
                        .build())
                .toList();
    }

    @Transactional
    public PlatformOperationsDto.TemplateItem updateTemplate(Long id, PlatformOperationsDto.UpdateTemplateRequest req) {
        NotificationTemplate t = templateRepository.findById(id)
                .orElseThrow(() -> new ResourceNotFoundException("Notification template not found"));
        if (req.getSubject() != null) t.setSubject(req.getSubject());
        if (req.getBodyTemplate() != null) t.setBodyTemplate(req.getBodyTemplate());
        if (req.getActive() != null) t.setActive(req.getActive());
        t = templateRepository.save(t);
        auditLogService.record("NOTIFICATION", "TEMPLATE_UPDATED", "NOTIFICATION_TEMPLATE", String.valueOf(id),
                null, null, null, null, t.getEventCode(), "SUCCESS");
        return PlatformOperationsDto.TemplateItem.builder()
                .id(t.getId())
                .eventCode(t.getEventCode())
                .channel(t.getChannel())
                .subject(t.getSubject())
                .bodyTemplate(t.getBodyTemplate())
                .active(t.getActive())
                .updatedAt(t.getUpdatedAt())
                .build();
    }

    public Page<PlatformOperationsDto.AuditLogItem> listAuditLogs(
            String module, String action, String username, Long businessId, String result,
            LocalDate startDate, LocalDate endDate, int page, int size
    ) {
        Specification<AuditLog> spec = (root, query, cb) -> {
            List<Predicate> preds = new ArrayList<>();
            if (module != null && !module.isBlank()) {
                preds.add(cb.equal(cb.upper(root.get("module")), module.trim().toUpperCase()));
            }
            if (action != null && !action.isBlank()) {
                preds.add(cb.like(cb.upper(root.get("action")), "%" + action.trim().toUpperCase() + "%"));
            }
            if (username != null && !username.isBlank()) {
                preds.add(cb.like(cb.lower(root.get("username")), "%" + username.trim().toLowerCase() + "%"));
            }
            if (businessId != null) {
                preds.add(cb.equal(root.get("businessId"), businessId));
            }
            if (result != null && !result.isBlank()) {
                preds.add(cb.equal(cb.upper(root.get("result")), result.trim().toUpperCase()));
            }
            if (startDate != null) {
                preds.add(cb.greaterThanOrEqualTo(root.get("createdAtUtc"), startDate.atStartOfDay()));
            }
            if (endDate != null) {
                preds.add(cb.lessThanOrEqualTo(root.get("createdAtUtc"), endDate.atTime(LocalTime.MAX)));
            }
            return cb.and(preds.toArray(new Predicate[0]));
        };
        Map<Long, String> bizNames = businessRepository.findAll().stream()
                .collect(Collectors.toMap(CafeBusiness::getId, CafeBusiness::getBusinessName, (a, b) -> a));
        return auditLogRepository.findAll(spec,
                        PageRequest.of(page, size, Sort.by(Sort.Direction.DESC, "createdAtUtc")))
                .map(a -> PlatformOperationsDto.AuditLogItem.builder()
                        .id(a.getId())
                        .userId(a.getUserId())
                        .username(a.getUsername())
                        .role(a.getRole())
                        .businessId(a.getBusinessId())
                        .businessName(a.getBusinessId() != null ? bizNames.getOrDefault(a.getBusinessId(), "—") : null)
                        .branchId(a.getBranchId())
                        .productCode(a.getProductCode())
                        .module(a.getModule())
                        .action(a.getAction())
                        .entityType(a.getEntityType())
                        .entityId(a.getEntityId())
                        .newValueJson(a.getNewValueJson())
                        .ipAddress(a.getIpAddress())
                        .result(a.getResult())
                        .createdAtUtc(a.getCreatedAtUtc())
                        .build());
    }
}
