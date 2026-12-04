package com.ajalkar.cafe.platform.controller;

import com.ajalkar.cafe.dto.ApiResponse;
import com.ajalkar.cafe.platform.dto.PlatformOperationsDto;
import com.ajalkar.cafe.platform.service.PlatformSettingsService;
import com.ajalkar.cafe.platform.service.PlatformSupportService;
import com.ajalkar.cafe.security.SecurityUtils;
import io.swagger.v3.oas.annotations.tags.Tag;
import jakarta.validation.Valid;
import lombok.RequiredArgsConstructor;
import org.springframework.data.domain.Page;
import org.springframework.format.annotation.DateTimeFormat;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.*;

import java.time.LocalDate;
import java.util.List;
import java.util.Map;

@RestController
@RequiredArgsConstructor
@Tag(name = "Super Admin - Support, Notifications, Audit & Settings", description = "Ticket workflows, notifications & templates, immutable audit trail, and encrypted 9-section settings")
public class PlatformOperationsController {

    private final PlatformSupportService supportService;
    private final PlatformSettingsService settingsService;

    // --- Support Tickets (Super Admin) ---
    @GetMapping("/api/superadmin/support/tickets")
    public ResponseEntity<ApiResponse<Page<PlatformOperationsDto.TicketSummary>>> listTickets(
            @RequestParam(required = false) String search,
            @RequestParam(required = false) String status,
            @RequestParam(required = false) String priority,
            @RequestParam(required = false) Long businessId,
            @RequestParam(defaultValue = "0") int page,
            @RequestParam(defaultValue = "15") int size
    ) {
        return ResponseEntity.ok(ApiResponse.ok("Support tickets fetched",
                supportService.listTickets(search, status, priority, businessId, page, size)));
    }

    @PostMapping("/api/superadmin/support/tickets")
    public ResponseEntity<ApiResponse<PlatformOperationsDto.TicketSummary>> createAdminTicket(
            @Valid @RequestBody PlatformOperationsDto.CreateTicketRequest req
    ) {
        SecurityUtils.requirePlatformRoles("SUPER_ADMIN", "PLATFORM_ADMIN", "PLATFORM_SUPPORT");
        return ResponseEntity.ok(ApiResponse.ok("Support ticket created", supportService.createAdminTicket(req)));
    }

    @GetMapping("/api/superadmin/support/tickets/{id}")
    public ResponseEntity<ApiResponse<PlatformOperationsDto.TicketSummary>> getTicket(@PathVariable Long id) {
        return ResponseEntity.ok(ApiResponse.ok("Ticket fetched", supportService.getTicket(id, true)));
    }

    @PostMapping("/api/superadmin/support/tickets/{id}/reply")
    public ResponseEntity<ApiResponse<PlatformOperationsDto.TicketSummary>> adminReplyTicket(
            @PathVariable Long id,
            @Valid @RequestBody PlatformOperationsDto.ReplyTicketRequest req
    ) {
        SecurityUtils.requirePlatformRoles("SUPER_ADMIN", "PLATFORM_ADMIN", "PLATFORM_SUPPORT");
        return ResponseEntity.ok(ApiResponse.ok("Reply recorded", supportService.addReply(id, req, true)));
    }

    @PatchMapping("/api/superadmin/support/tickets/{id}")
    public ResponseEntity<ApiResponse<PlatformOperationsDto.TicketSummary>> updateTicket(
            @PathVariable Long id,
            @RequestBody PlatformOperationsDto.UpdateTicketRequest req
    ) {
        SecurityUtils.requirePlatformRoles("SUPER_ADMIN", "PLATFORM_ADMIN", "PLATFORM_SUPPORT");
        return ResponseEntity.ok(ApiResponse.ok("Ticket updated", supportService.updateTicket(id, req)));
    }

    // --- Support Tickets (Business Owner) ---
    @GetMapping("/api/owner/support/tickets")
    public ResponseEntity<ApiResponse<List<PlatformOperationsDto.TicketSummary>>> listOwnerTickets() {
        Long bizId = SecurityUtils.getCurrentBusinessId();
        return ResponseEntity.ok(ApiResponse.ok("Owner tickets fetched", supportService.listOwnerTickets(bizId)));
    }

    @PostMapping("/api/owner/support/tickets")
    public ResponseEntity<ApiResponse<PlatformOperationsDto.TicketSummary>> createOwnerTicket(
            @Valid @RequestBody PlatformOperationsDto.CreateTicketRequest req
    ) {
        Long bizId = SecurityUtils.getCurrentBusinessId();
        return ResponseEntity.ok(ApiResponse.ok("Support ticket created", supportService.createOwnerTicket(bizId, req)));
    }

    @PostMapping("/api/owner/support/tickets/{id}/reply")
    public ResponseEntity<ApiResponse<PlatformOperationsDto.TicketSummary>> ownerReplyTicket(
            @PathVariable Long id,
            @Valid @RequestBody PlatformOperationsDto.ReplyTicketRequest req
    ) {
        return ResponseEntity.ok(ApiResponse.ok("Reply posted", supportService.addReply(id, req, false)));
    }

    @PostMapping("/api/owner/support/tickets/{id}/grant-access")
    public ResponseEntity<ApiResponse<PlatformOperationsDto.TicketSummary>> grantSupportAccess(
            @PathVariable Long id,
            @RequestParam(defaultValue = "4") int hours
    ) {
        return ResponseEntity.ok(ApiResponse.ok("Time-limited diagnostic access granted",
                supportService.grantSupportAccess(id, hours)));
    }

    // --- Notifications & Templates ---
    @GetMapping("/api/superadmin/notifications")
    public ResponseEntity<ApiResponse<Page<PlatformOperationsDto.NotificationItem>>> listNotifications(
            @RequestParam(required = false) Long businessId,
            @RequestParam(defaultValue = "0") int page,
            @RequestParam(defaultValue = "20") int size
    ) {
        return ResponseEntity.ok(ApiResponse.ok("Notifications fetched",
                supportService.listNotifications(businessId, page, size)));
    }

    @PostMapping("/api/superadmin/notifications/broadcast")
    public ResponseEntity<ApiResponse<Map<String, Object>>> broadcast(
            @Valid @RequestBody PlatformOperationsDto.BroadcastNotificationRequest req
    ) {
        SecurityUtils.requirePlatformRoles("SUPER_ADMIN", "PLATFORM_ADMIN");
        int count = supportService.broadcastNotification(req);
        return ResponseEntity.ok(ApiResponse.ok("Broadcast dispatched", Map.of("sentCount", count)));
    }

    @GetMapping("/api/superadmin/notification-templates")
    public ResponseEntity<ApiResponse<List<PlatformOperationsDto.TemplateItem>>> listTemplates() {
        return ResponseEntity.ok(ApiResponse.ok("Templates fetched", supportService.listTemplates()));
    }

    @PutMapping("/api/superadmin/notification-templates/{id}")
    public ResponseEntity<ApiResponse<PlatformOperationsDto.TemplateItem>> updateTemplate(
            @PathVariable Long id,
            @RequestBody PlatformOperationsDto.UpdateTemplateRequest req
    ) {
        SecurityUtils.requirePlatformRoles("SUPER_ADMIN", "PLATFORM_ADMIN");
        return ResponseEntity.ok(ApiResponse.ok("Template updated", supportService.updateTemplate(id, req)));
    }

    @GetMapping("/api/owner/notifications")
    public ResponseEntity<ApiResponse<Page<PlatformOperationsDto.NotificationItem>>> listOwnerNotifications(
            @RequestParam(defaultValue = "0") int page,
            @RequestParam(defaultValue = "20") int size
    ) {
        Long bizId = SecurityUtils.getCurrentBusinessId();
        return ResponseEntity.ok(ApiResponse.ok("Owner notifications fetched",
                supportService.listNotifications(bizId, page, size)));
    }

    @PatchMapping("/api/owner/notifications/{id}/read")
    public ResponseEntity<ApiResponse<Void>> markRead(@PathVariable Long id) {
        Long bizId = SecurityUtils.getCurrentBusinessId();
        supportService.markNotificationRead(id, bizId);
        return ResponseEntity.ok(ApiResponse.ok("Notification marked read", null));
    }

    // --- Audit Logs ---
    @GetMapping("/api/superadmin/audit-logs")
    public ResponseEntity<ApiResponse<Page<PlatformOperationsDto.AuditLogItem>>> listAuditLogs(
            @RequestParam(required = false) String module,
            @RequestParam(required = false) String action,
            @RequestParam(required = false) String username,
            @RequestParam(required = false) Long businessId,
            @RequestParam(required = false) String result,
            @RequestParam(required = false) @DateTimeFormat(iso = DateTimeFormat.ISO.DATE) LocalDate startDate,
            @RequestParam(required = false) @DateTimeFormat(iso = DateTimeFormat.ISO.DATE) LocalDate endDate,
            @RequestParam(defaultValue = "0") int page,
            @RequestParam(defaultValue = "25") int size
    ) {
        return ResponseEntity.ok(ApiResponse.ok("Audit logs fetched",
                supportService.listAuditLogs(module, action, username, businessId, result, startDate, endDate, page, size)));
    }

    // --- Platform Settings (9 Sections) ---
    @GetMapping("/api/superadmin/settings")
    public ResponseEntity<ApiResponse<List<PlatformOperationsDto.SettingItem>>> getSettings() {
        return ResponseEntity.ok(ApiResponse.ok("Platform settings fetched", settingsService.listAllSettings()));
    }

    @PutMapping("/api/superadmin/settings")
    public ResponseEntity<ApiResponse<List<PlatformOperationsDto.SettingItem>>> updateSettings(
            @RequestBody PlatformOperationsDto.BulkSettingsUpdateRequest req
    ) {
        SecurityUtils.requirePlatformRoles("SUPER_ADMIN");
        return ResponseEntity.ok(ApiResponse.ok("Platform settings saved", settingsService.updateSettings(req)));
    }

    @GetMapping("/api/platform/maintenance-status")
    public ResponseEntity<ApiResponse<Map<String, Object>>> getMaintenanceStatus() {
        return ResponseEntity.ok(ApiResponse.ok("Maintenance status fetched", settingsService.getMaintenanceStatus()));
    }
}
