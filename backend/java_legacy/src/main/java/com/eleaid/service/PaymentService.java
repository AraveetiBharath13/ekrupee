package com.eleaid.service;

import com.eleaid.config.PhoneEncryptionConfig;
import com.eleaid.config.ShareUrlBuilder;
import com.eleaid.dto.*;
import com.eleaid.entity.*;
import com.eleaid.entity.Payment.PaymentStatus;
import com.eleaid.exception.BadRequestException;
import com.eleaid.exception.ResourceNotFoundException;
import com.eleaid.repository.*;
import lombok.RequiredArgsConstructor;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import java.util.Set;
import java.util.UUID;

@Service
@RequiredArgsConstructor
public class PaymentService {

    private static final Set<Long> ALLOWED_AMOUNTS = Set.of(100L, 200L);

    private final PaymentRepository paymentRepo;
    private final CampaignRepository campaignRepo;
    private final DonorRepository donorRepo;
    private final DonationCardRepository donationCardRepo;
    private final CampaignUpdateRepository campaignUpdateRepo;
    private final AchievementCardRepository achievementCardRepo;
    private final PhoneEncryptionConfig phoneEncryption;
    private final CampaignService campaignService;
    private final ShareUrlBuilder shareUrls;

    @Transactional
    public PaymentResponse initiate(UUID campaignId, DonateRequest req) {
        if (!ALLOWED_AMOUNTS.contains(req.amountPaise())) {
            throw new BadRequestException("Amount must be Rs.1 (100 paise) or Rs.2 (200 paise)");
        }
        if (req.whatsappOptIn() && (req.phone() == null || req.phone().isBlank())) {
            throw new BadRequestException("Phone number required when WhatsApp opt-in is selected");
        }

        Campaign campaign = campaignRepo.findById(campaignId)
                .orElseThrow(() -> new ResourceNotFoundException("Campaign not found: " + campaignId));

        if (campaign.getStatus() != Campaign.CampaignStatus.ACTIVE) {
            throw new IllegalStateException("Campaign is not currently accepting donations");
        }

        // Resolve referral via share token
        Payment referrer = null;
        if (req.referralToken() != null && !req.referralToken().isBlank()) {
            referrer = donationCardRepo.findByShareToken(req.referralToken())
                    .map(DonationCard::getPayment)
                    .orElse(null);
        }

        // Create or reuse donor record if opted in
        Donor donor = null;
        if (req.whatsappOptIn() && req.phone() != null) {
            String phoneHash = phoneEncryption.hash(req.phone());
            donor = donorRepo.findByPhoneHash(phoneHash).orElseGet(() ->
                    donorRepo.save(Donor.builder()
                            .name(req.donorName())
                            .phoneEncrypted(phoneEncryption.encrypt(req.phone()))
                            .phoneHash(phoneHash)
                            .whatsappOptedIn(true)
                            .build())
            );
        }

        Payment payment = Payment.builder()
                .campaign(campaign)
                .donor(donor)
                .referredBy(referrer)
                .donorName(req.donorName())
                .amountPaise(req.amountPaise())
                .status(PaymentStatus.PENDING)
                .build();

        return toResponse(paymentRepo.save(payment));
    }

    /**
     * Called by payment gateway webhook after successful transaction.
     * Atomically updates: payment status, campaign collected total,
     * generates donation card, checks milestones.
     */
    @Transactional
    public PaymentResponse confirm(UUID paymentId, String paymentRef) {
        Payment payment = findOrThrow(paymentId);

        if (payment.getStatus() != PaymentStatus.PENDING) {
            throw new IllegalStateException("Payment is not in PENDING state: " + paymentId);
        }

        payment.setStatus(PaymentStatus.SUCCESS);
        payment.setPaymentRef(paymentRef);
        paymentRepo.save(payment);

        // Atomically add to campaign total
        campaignRepo.incrementCollected(payment.getCampaign().getId(), payment.getAmountPaise());

        // Generate donation card with random share token
        DonationCard card = DonationCard.builder()
                .payment(payment)
                .shareToken(generateToken())
                .build();
        donationCardRepo.save(card);
        payment.setDonationCard(card);

        // Check milestones and fire achievement card if crossed
        checkAndFireMilestone(payment.getCampaign().getId());

        campaignService.completeIfTargetReached(payment.getCampaign().getId());

        return toResponse(payment);
    }

    @Transactional(readOnly = true)
    public PaymentResponse getById(UUID paymentId) {
        return toResponse(findOrThrow(paymentId));
    }

    // ── Milestone check ───────────────────────────────────────────

    private void checkAndFireMilestone(UUID campaignId) {
        Campaign campaign = campaignRepo.findById(campaignId).orElseThrow();
        double pct = (campaign.getCollectedPaise() * 100.0) / campaign.getTargetAmountPaise();

        for (int milestone : new int[]{25, 50, 75, 100}) {
            if (pct >= milestone && !campaignUpdateRepo.existsByCampaignIdAndMilestonePct(campaignId, milestone)) {
                CampaignUpdate update = CampaignUpdate.builder()
                        .campaign(campaign)
                        .type(CampaignUpdate.UpdateType.MILESTONE)
                        .milestonePct(milestone)
                        .message(buildMilestoneMessage(campaign, milestone))
                        .build();
                campaignUpdateRepo.save(update);

                AchievementCard achievementCard = AchievementCard.builder()
                        .campaignUpdate(update)
                        .shareToken(generateToken())
                        .build();
                achievementCardRepo.save(achievementCard);
                // TODO: trigger WhatsApp broadcast via notification service
            }
        }
    }

    private String buildMilestoneMessage(Campaign c, int pct) {
        return String.format("We have reached %d%% of our goal for %s! Rs.%d collected so far. Share and help us reach the next milestone!",
                pct, c.getPatientName(), c.getCollectedPaise() / 100);
    }

    // ── Helpers ──────────────────────────────────────────────────

    private PaymentResponse toResponse(Payment p) {
        DonationCardResponse cardResp = null;
        if (p.getDonationCard() != null) {
            DonationCard sc = p.getDonationCard();
            cardResp = new DonationCardResponse(
                    sc.getId(), sc.getCardImageUrl(), sc.getShareToken(),
                    shareUrls.donationCardUrl(sc.getShareToken()), sc.getShareCount());
        }
        return new PaymentResponse(p.getId(), p.getDonorName(), p.getAmountPaise(),
                p.getDonorSequence(), p.getStatus(), p.getDonatedAt(), cardResp);
    }

    private String generateToken() {
        return UUID.randomUUID().toString().replace("-", "").substring(0, 16);
    }

    public Payment findOrThrow(UUID id) {
        return paymentRepo.findById(id)
                .orElseThrow(() -> new ResourceNotFoundException("Payment not found: " + id));
    }
}
