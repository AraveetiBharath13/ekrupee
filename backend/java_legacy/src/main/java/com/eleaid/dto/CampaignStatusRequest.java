package com.eleaid.dto;

import com.eleaid.entity.Campaign.CampaignStatus;
import jakarta.validation.constraints.NotNull;

public record CampaignStatusRequest(
    @NotNull
    CampaignStatus status
) {}
