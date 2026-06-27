package com.eleaid.dto;

import jakarta.validation.constraints.*;
import java.time.OffsetDateTime;

public record CampaignRequest(
    @NotBlank @Size(max = 100)
    @Pattern(regexp = "^[a-z0-9-]+$", message = "slug must be lowercase letters, numbers, hyphens only")
    String slug,

    @NotBlank @Size(max = 200)
    String title,

    @NotBlank @Size(max = 100)
    String patientName,

    @Min(0) @Max(120)
    Integer patientAge,

    @Size(max = 200)
    String hospitalName,

    @NotBlank
    String story,

    String imageUrl,

    @NotNull @Positive
    Long targetAmountPaise,

    OffsetDateTime deadlineAt
) {}
