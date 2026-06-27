package com.eleaid.dto;

import com.eleaid.entity.Payment.PaymentStatus;
import java.time.OffsetDateTime;
import java.util.UUID;

public record PaymentResponse(
    UUID paymentId,
    String donorName,
    long amountPaise,
    Integer donorSequence,
    PaymentStatus status,
    OffsetDateTime donatedAt,
    DonationCardResponse donationCard
) {}
