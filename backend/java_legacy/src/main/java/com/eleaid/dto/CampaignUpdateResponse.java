package com.eleaid.dto;

import com.eleaid.entity.CampaignUpdate.UpdateType;
import java.time.OffsetDateTime;
import java.util.UUID;

public record CampaignUpdateResponse(
    UUID id,
    String message,
    UpdateType type,
    Integer milestonePct,
    OffsetDateTime sentAt,
    AchievementCardResponse achievementCard
) {}
