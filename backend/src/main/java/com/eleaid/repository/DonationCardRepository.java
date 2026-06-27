package com.eleaid.repository;

import com.eleaid.entity.DonationCard;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Modifying;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;
import java.util.Optional;
import java.util.UUID;

public interface DonationCardRepository extends JpaRepository<DonationCard, UUID> {

    Optional<DonationCard> findByShareToken(String shareToken);
    Optional<DonationCard> findByPaymentId(UUID paymentId);

    @Modifying
    @Query("UPDATE DonationCard d SET d.shareCount = d.shareCount + 1 WHERE d.shareToken = :token")
    int incrementShareCount(@Param("token") String token);
}
