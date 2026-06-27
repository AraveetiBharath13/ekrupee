package com.eleaid.repository;

import com.eleaid.entity.Payment;
import com.eleaid.entity.Payment.PaymentStatus;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Modifying;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;
import java.time.OffsetDateTime;
import java.util.List;
import java.util.UUID;

public interface PaymentRepository extends JpaRepository<Payment, UUID> {

    List<Payment> findByCampaignIdAndStatus(UUID campaignId, PaymentStatus status);
    long countByCampaignIdAndStatus(UUID campaignId, PaymentStatus status);

    /** Stale payment cleanup — PENDING beyond cutoff time */
    @Modifying
    @Query("UPDATE Payment p SET p.status = 'FAILED' WHERE p.status = 'PENDING' AND p.donatedAt < :cutoff")
    int markStalePendingAsFailed(@Param("cutoff") OffsetDateTime cutoff);

    /** Total collected today for a campaign — daily digest */
    @Query("""
        SELECT COALESCE(SUM(p.amountPaise), 0) FROM Payment p
        WHERE p.campaign.id = :campaignId
          AND p.status = 'SUCCESS'
          AND p.donatedAt >= :from
    """)
    Long sumCollectedSince(@Param("campaignId") UUID campaignId, @Param("from") OffsetDateTime from);
}
