package com.eleaid.dto;

import com.eleaid.entity.AchievementCard.BroadcastStatus;
import java.time.OffsetDateTime;
import java.util.UUID;

public record AchievementCardResponse(
    UUID id,
    String cardImageUrl,
    String shareToken,
    String shareUrl,
    int totalShareCount,
    BroadcastStatus broadcastStatus,
    OffsetDateTime broadcastedAt
) {}
