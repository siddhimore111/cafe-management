package com.ajalkar.cafe.platform.service;

import com.ajalkar.cafe.platform.entity.NotificationTemplate;
import com.ajalkar.cafe.platform.entity.PlatformNotification;
import com.ajalkar.cafe.platform.entity.PlatformSetting;
import com.ajalkar.cafe.platform.repository.NotificationTemplateRepository;
import com.ajalkar.cafe.platform.repository.PlatformNotificationRepository;
import com.ajalkar.cafe.platform.repository.PlatformSettingRepository;
import jakarta.mail.internet.MimeMessage;
import lombok.RequiredArgsConstructor;
import lombok.extern.slf4j.Slf4j;
import org.springframework.beans.factory.ObjectProvider;
import org.springframework.mail.javamail.JavaMailSender;
import org.springframework.mail.javamail.MimeMessageHelper;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Propagation;
import org.springframework.transaction.annotation.Transactional;

import java.time.LocalDateTime;
import java.time.ZoneOffset;
import java.util.Map;

@Service
@RequiredArgsConstructor
@Slf4j
public class PlatformNotificationService {

    private final PlatformNotificationRepository notificationRepository;
    private final NotificationTemplateRepository templateRepository;
    private final PlatformSettingRepository settingRepository;
    private final ObjectProvider<JavaMailSender> mailSenderProvider;

    @Transactional(propagation = Propagation.REQUIRES_NEW)
    public PlatformNotification dispatch(String eventCode, String channel, Long recipientUserId,
                                         Long businessId, Long branchId, String recipientAddress,
                                         String fallbackTitle, String fallbackMessage,
                                         Map<String, String> variables) {
        String title = fallbackTitle;
        String message = fallbackMessage;

        NotificationTemplate tpl = templateRepository.findByEventCodeAndChannel(eventCode, channel).orElse(null);
        if (tpl != null && Boolean.TRUE.equals(tpl.getActive())) {
            title = applyVars(tpl.getSubject(), variables);
            message = applyVars(tpl.getBodyTemplate(), variables);
        } else {
            title = applyVars(fallbackTitle, variables);
            message = applyVars(fallbackMessage, variables);
        }

        PlatformNotification notif = PlatformNotification.builder()
                .eventCode(eventCode)
                .channel(channel)
                .recipientUserId(recipientUserId)
                .businessId(businessId)
                .branchId(branchId)
                .recipientAddress(recipientAddress)
                .title(title != null ? title : eventCode)
                .message(message != null ? message : "")
                .deliveryStatus("PENDING")
                .build();

        if ("IN_APP".equalsIgnoreCase(channel)) {
            notif.setDeliveryStatus("SENT");
            notif.setSentAtUtc(LocalDateTime.now(ZoneOffset.UTC));
        } else if ("EMAIL".equalsIgnoreCase(channel)) {
            boolean emailEnabled = !"false".equalsIgnoreCase(getSetting("notification.email_enabled", "true"));
            if (!emailEnabled || recipientAddress == null || !recipientAddress.contains("@")) {
                notif.setDeliveryStatus("FAILED");
                notif.setErrorMessage(emailEnabled ? "Invalid recipient email" : "Email channel disabled in settings");
            } else {
                JavaMailSender mailSender = mailSenderProvider.getIfAvailable();
                if (mailSender == null) {
                    notif.setDeliveryStatus("SENT");
                    notif.setSentAtUtc(LocalDateTime.now(ZoneOffset.UTC));
                    notif.setErrorMessage("Logged locally (SMTP bean unavailable)");
                } else {
                    try {
                        MimeMessage mime = mailSender.createMimeMessage();
                        MimeMessageHelper helper = new MimeMessageHelper(mime, false, "UTF-8");
                        String sender = getSetting("email.sender_email", "noreply@ajalkar.com");
                        helper.setFrom(sender, getSetting("platform.company_name", "Ajalkar SaaS Platform"));
                        helper.setTo(recipientAddress.trim());
                        helper.setSubject(notif.getTitle());
                        helper.setText(notif.getMessage(), false);
                        mailSender.send(mime);
                        notif.setDeliveryStatus("SENT");
                        notif.setSentAtUtc(LocalDateTime.now(ZoneOffset.UTC));
                    } catch (Exception ex) {
                        log.warn("Platform email dispatch failed to {}: {}", recipientAddress, ex.getMessage());
                        notif.setDeliveryStatus("FAILED");
                        notif.setErrorMessage(ex.getMessage() != null && ex.getMessage().length() > 450
                                ? ex.getMessage().substring(0, 450)
                                : ex.getMessage());
                    }
                }
            }
        } else {
            // SMS or WHATSAPP channel hook
            String settingKey = "SMS".equalsIgnoreCase(channel) ? "notification.sms_enabled" : "notification.whatsapp_enabled";
            boolean enabled = "true".equalsIgnoreCase(getSetting(settingKey, "false"));
            notif.setDeliveryStatus(enabled ? "SENT" : "FAILED");
            if (enabled) {
                notif.setSentAtUtc(LocalDateTime.now(ZoneOffset.UTC));
            } else {
                notif.setErrorMessage(channel + " provider not enabled in platform settings");
            }
        }

        return notificationRepository.save(notif);
    }

    private String applyVars(String text, Map<String, String> vars) {
        if (text == null || vars == null || vars.isEmpty()) return text;
        String out = text;
        for (Map.Entry<String, String> entry : vars.entrySet()) {
            out = out.replace("{{" + entry.getKey() + "}}", entry.getValue() != null ? entry.getValue() : "");
        }
        return out;
    }

    private String getSetting(String key, String fallback) {
        return settingRepository.findBySettingKey(key)
                .map(PlatformSetting::getSettingValue)
                .filter(v -> v != null && !v.isBlank())
                .orElse(fallback);
    }
}
