package com.eleaid.scheduler;

import com.eleaid.entity.Campaign;
import com.eleaid.entity.CampaignUpdate;
import com.eleaid.repository.*;
import lombok.RequiredArgsConstructor;
import lombok.extern.slf4j.Slf4j;
import org.springframework.scheduling.annotation.Scheduled;
import org.springframework.stereotype.Component;
import org.springframework.transaction.annotation.Transactional;
import java.time.OffsetDateTime;
import java.util.List;

@Component
@RequiredArgsConstructor
@Slf4j
public class EleAidScheduler {

    private final PaymentRepository paymentRepo;
    private final CampaignRepository campaignRepo;
    private final CampaignUpdateRepository campaignUpdateRepo;

    /**
     * Every 30 minutes — mark stale PENDING payments as FAILED.
     * Covers cases where gateway never called the webhook.
     */
    @Scheduled(cron = "${scheduling.stale-payment-cron}")
    @Transactional
    public void cleanupStalePendingPayments() {
        OffsetDateTime cutoff = OffsetDateTime.now().minusMinutes(30);
        int count = paymentRepo.markStalePendingAsFailed(cutoff);
        if (count > 0) {
            log.info("[Scheduler] Marked {} stale PENDING payments as FAILED", count);
        }
    }

    /**
     * Every day at 8 PM — send daily digest to opted-in donors.
     * "Rs.4,200 raised today for Ravi Kumar. Share more!"
     */
    @Scheduled(cron = "${scheduling.daily-digest-cron}")
    @Transactional
    public void sendDailyDigest() {
        List<Campaign> active = campaignRepo.findByStatus(Campaign.CampaignStatus.ACTIVE);
        OffsetDateTime since = OffsetDateTime.now().withHour(0).withMinute(0).withSecond(0);

        for (Campaign c : active) {
            Long todayPaise = paymentRepo.sumCollectedSince(c.getId(), since);
            if (todayPaise == null || todayPaise == 0) continue;

            String message = String.format(
                    "Today's update for %s: Rs.%d raised! Total so far: Rs.%d. Keep sharing!",
                    c.getPatientName(), todayPaise / 100, c.getCollectedPaise() / 100);

            CampaignUpdate update = CampaignUpdate.builder()
                    .campaign(c)
                    .type(CampaignUpdate.UpdateType.AUTO)
                    .message(message)
                    .build();
            campaignUpdateRepo.save(update);
            // TODO: trigger WhatsApp/SMS broadcast to opted-in donors for this campaign
            log.info("[Scheduler] Daily digest saved for campaign: {}", c.getSlug());
        }
    }

    /**
     * Every day at 9 AM — send deadline reminder for campaigns ending in 3 days.
     */
    @Scheduled(cron = "${scheduling.deadline-reminder-cron}")
    @Transactional
    public void sendDeadlineReminders() {
        OffsetDateTime now = OffsetDateTime.now();
        OffsetDateTime threeDaysLater = now.plusDays(3);
        List<Campaign> upcoming = campaignRepo.findUpcomingDeadlines(now, threeDaysLater);

        for (Campaign c : upcoming) {
            String message = String.format(
                    "Only 3 days left to help %s reach the goal! Rs.%d still needed. Share now!",
                    c.getPatientName(), (c.getTargetAmountPaise() - c.getCollectedPaise()) / 100);

            CampaignUpdate update = CampaignUpdate.builder()
                    .campaign(c)
                    .type(CampaignUpdate.UpdateType.DEADLINE_REMINDER)
                    .message(message)
                    .build();
            campaignUpdateRepo.save(update);
            // TODO: trigger WhatsApp/SMS broadcast
            log.info("[Scheduler] Deadline reminder saved for campaign: {}", c.getSlug());
        }
    }
}
