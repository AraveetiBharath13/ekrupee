package com.eleaid.repository;

import com.eleaid.entity.AchievementCard;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Modifying;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;
import java.util.Optional;
import java.util.UUID;

public interface AchievementCardRepository extends JpaRepository<AchievementCard, UUID> {

    Optional<AchievementCard> findByShareToken(String shareToken);
    Optional<AchievementCard> findByCampaignUpdateId(UUID campaignUpdateId);

    @Modifying
    @Query("UPDATE AchievementCard a SET a.totalShareCount = a.totalShareCount + 1 WHERE a.shareToken = :token")
    int incrementShareCount(@Param("token") String token);
}
