package com.eleaid.dto;

import java.util.UUID;

public record DonationCardResponse(
    UUID id,
    String cardImageUrl,
    String shareToken,
    String shareUrl,
    int shareCount
) {}
