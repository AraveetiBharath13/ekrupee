package com.eleaid.dto;

import com.eleaid.entity.Campaign.CampaignStatus;
import java.time.OffsetDateTime;
import java.util.UUID;

public record CampaignResponse(
    UUID id,
    String slug,
    String title,
    String patientName,
    Integer patientAge,
    String hospitalName,
    String story,
    String imageUrl,
    long targetAmountPaise,
    long collectedPaise,
    long donorCount,
    double percentComplete,
    long daysRemaining,
    CampaignStatus status,
    OffsetDateTime deadlineAt,
    OffsetDateTime createdAt
) {}
