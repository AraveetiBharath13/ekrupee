package com.eleaid.dto;

import jakarta.validation.constraints.*;

public record DonateRequest(
    @NotBlank @Size(max = 100)
    String donorName,

    /** +91XXXXXXXXXX format. Required only when whatsappOptIn = true */
    @Pattern(regexp = "^\\+91[6-9]\\d{9}$", message = "must be a valid Indian mobile in +91XXXXXXXXXX format")
    String phone,

    /** Donor consents to WhatsApp updates — requires phone */
    boolean whatsappOptIn,

    @NotNull
    Long amountPaise,

    /** Share token of the card that referred this donor — nullable */
    String referralToken
) {}
