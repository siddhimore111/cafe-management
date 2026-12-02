package com.ajalkar.cafe.platform.service;

import com.ajalkar.cafe.platform.entity.PlatformSetting;
import com.ajalkar.cafe.platform.entity.Subscription;
import com.ajalkar.cafe.platform.entity.SubscriptionHistory;
import com.ajalkar.cafe.platform.repository.PlatformSettingRepository;
import com.ajalkar.cafe.platform.repository.SubscriptionHistoryRepository;
import com.ajalkar.cafe.platform.repository.SubscriptionRepository;
import com.ajalkar.cafe.repository.CafeBusinessRepository;
import lombok.RequiredArgsConstructor;
import lombok.extern.slf4j.Slf4j;
import org.springframework.scheduling.annotation.Scheduled;
import org.springframework.stereotype.Component;
import org.springframework.transaction.annotation.Transactional;

import java.time.LocalDateTime;
import java.time.ZoneOffset;
import java.util.List;
import java.util.Map;

@Component
@RequiredArgsConstructor
@Slf4j
public class SubscriptionScheduler {

    private final SubscriptionRepository subscriptionRepository;
    private final SubscriptionHistoryRepository historyRepository;
    private final PlatformSettingRepository settingRepository;
    private final CafeBusinessRepository businessRepository;
    private final PlatformNotificationService notificationService;

    @Scheduled(cron = "0 */15 * * * *")
    @Transactional
    public void expireElapsedSubscriptions() {
        LocalDateTime nowUtc = LocalDateTime.now(ZoneOffset.UTC);
        List<Subscription> elapsed = subscriptionRepository.findByStatusInAndExpiresAtUtcBefore(
                List.of("TRIAL", "ACTIVE"), nowUtc);
        for (Subscription sub : elapsed) {
            if ("LIFETIME".equalsIgnoreCase(sub.getPlanType())) {
                continue;
            }
            String oldStatus = sub.getStatus();
            sub.setStatus("EXPIRED");
            sub.setActive(false);
            subscriptionRepository.save(sub);

            historyRepository.save(SubscriptionHistory.builder()
                    .subscriptionId(sub.getId())
                    .businessId(sub.getBusinessId())
                    .branchId(sub.getBranchId())
                    .action("EXPIRED")
                    .oldPlanId(sub.getPlanId())
                    .newPlanId(sub.getPlanId())
                    .oldStatus(oldStatus)
                    .newStatus("EXPIRED")
                    .notes("Automatically marked EXPIRED by UTC scheduler")
                    .build());

            String email = businessRepository.findById(sub.getBusinessId()).map(b -> b.getEmail()).orElse(null);
            notificationService.dispatch("SUBSCRIPTION_EXPIRED", "EMAIL", null, sub.getBusinessId(), sub.getBranchId(),
                    email, "Subscription Expired", "Your branch subscription has expired. Please renew to restore access.",
                    Map.of("branchName", "Branch #" + sub.getBranchId()));
        }
        if (!elapsed.isEmpty()) {
            log.info("SubscriptionScheduler marked {} expired subscriptions at {} UTC", elapsed.size(), nowUtc);
        }
    }

    @Scheduled(cron = "0 0 8 * * *")
    @Transactional(readOnly = true)
    public void sendExpiryReminders() {
        LocalDateTime nowUtc = LocalDateTime.now(ZoneOffset.UTC);
        String reminderCsv = settingRepository.findBySettingKey("subscription.reminder_days_before")
                .map(PlatformSetting::getSettingValue).orElse("10,3,1");
        for (String token : reminderCsv.split(",")) {
            try {
                int days = Integer.parseInt(token.trim());
                LocalDateTime start = nowUtc.plusDays(days).withHour(0).withMinute(0).withSecond(0);
                LocalDateTime end = start.plusDays(1);
                List<Subscription> expiring = subscriptionRepository.findByStatusInAndExpiresAtUtcBetween(
                        List.of("TRIAL", "ACTIVE"), start, end);
                for (Subscription sub : expiring) {
                    String email = businessRepository.findById(sub.getBusinessId()).map(b -> b.getEmail()).orElse(null);
                    String evt = "TRIAL".equalsIgnoreCase(sub.getStatus()) ? "TRIAL_EXPIRING" : "SUBSCRIPTION_RENEWED";
                    notificationService.dispatch(evt, "EMAIL", null, sub.getBusinessId(), sub.getBranchId(),
                            email, "Subscription Expiring in " + days + " Days",
                            "Your subscription for Branch #" + sub.getBranchId() + " expires on " + sub.getExpiresAtUtc() + " UTC.",
                            Map.of("branchName", "Branch #" + sub.getBranchId(), "expiresAt", String.valueOf(sub.getExpiresAtUtc())));
                }
            } catch (Exception ignored) {}
        }
    }
}
