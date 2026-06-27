package com.eleaid.service;

import com.eleaid.dto.*;
import com.eleaid.entity.Campaign;
import com.eleaid.entity.Campaign.CampaignStatus;
import com.eleaid.entity.Payment.PaymentStatus;
import com.eleaid.exception.BadRequestException;
import com.eleaid.exception.ResourceNotFoundException;
import com.eleaid.repository.CampaignRepository;
import com.eleaid.repository.PaymentRepository;
import lombok.RequiredArgsConstructor;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import java.time.OffsetDateTime;
import java.time.temporal.ChronoUnit;
import java.util.UUID;

@Service
@RequiredArgsConstructor
public class CampaignService {

    private final CampaignRepository campaignRepo;
    private final PaymentRepository paymentRepo;

    @Transactional
    public CampaignResponse create(CampaignRequest req) {
        if (campaignRepo.existsBySlug(req.slug())) {
            throw new BadRequestException("Slug already in use: " + req.slug());
        }
        Campaign c = Campaign.builder()
                .slug(req.slug())
                .title(req.title())
                .patientName(req.patientName())
                .patientAge(req.patientAge())
                .hospitalName(req.hospitalName())
                .story(req.story())
                .imageUrl(req.imageUrl())
                .targetAmountPaise(req.targetAmountPaise())
                .deadlineAt(req.deadlineAt())
                .build();
        return toResponse(campaignRepo.save(c));
    }

    @Transactional(readOnly = true)
    public CampaignResponse getBySlug(String slug) {
        return toResponse(campaignRepo.findBySlug(slug)
                .orElseThrow(() -> new ResourceNotFoundException("Campaign not found: " + slug)));
    }

    @Transactional(readOnly = true)
    public CampaignResponse getById(UUID id) {
        return toResponse(findOrThrow(id));
    }

    public Campaign findOrThrow(UUID id) {
        return campaignRepo.findById(id)
                .orElseThrow(() -> new ResourceNotFoundException("Campaign not found: " + id));
    }

    @Transactional
    public CampaignResponse updateStatus(UUID id, CampaignStatus newStatus) {
        Campaign campaign = findOrThrow(id);
        validateStatusTransition(campaign.getStatus(), newStatus);
        campaign.setStatus(newStatus);
        return toResponse(campaignRepo.save(campaign));
    }

    /** Called after a successful payment — auto-close when target is reached. */
    @Transactional
    public void completeIfTargetReached(UUID campaignId) {
        Campaign campaign = findOrThrow(campaignId);
        if (campaign.getStatus() == CampaignStatus.ACTIVE
                && campaign.getCollectedPaise() >= campaign.getTargetAmountPaise()) {
            campaign.setStatus(CampaignStatus.COMPLETED);
            campaignRepo.save(campaign);
        }
    }

    private void validateStatusTransition(CampaignStatus current, CampaignStatus next) {
        if (current == next) {
            return;
        }
        if (current == CampaignStatus.COMPLETED) {
            throw new BadRequestException("Completed campaigns cannot change status");
        }
        boolean valid = switch (current) {
            case DRAFT -> next == CampaignStatus.ACTIVE;
            case ACTIVE -> next == CampaignStatus.PAUSED || next == CampaignStatus.COMPLETED;
            case PAUSED -> next == CampaignStatus.ACTIVE || next == CampaignStatus.COMPLETED;
            case COMPLETED -> false;
        };
        if (!valid) {
            throw new BadRequestException(
                    "Invalid status transition: " + current + " → " + next);
        }
    }

    private CampaignResponse toResponse(Campaign c) {
        long donors = paymentRepo.countByCampaignIdAndStatus(c.getId(), PaymentStatus.SUCCESS);
        double pct = c.getTargetAmountPaise() == 0 ? 0
                : Math.min((c.getCollectedPaise() * 100.0) / c.getTargetAmountPaise(), 100.0);
        long daysRemaining = c.getDeadlineAt() == null ? -1
                : ChronoUnit.DAYS.between(OffsetDateTime.now(), c.getDeadlineAt());
        return new CampaignResponse(
                c.getId(), c.getSlug(), c.getTitle(), c.getPatientName(),
                c.getPatientAge(), c.getHospitalName(), c.getStory(), c.getImageUrl(),
                c.getTargetAmountPaise(), c.getCollectedPaise(), donors, pct,
                daysRemaining, c.getStatus(), c.getDeadlineAt(), c.getCreatedAt()
        );
    }
}
