package com.eleaid.repository;

import com.eleaid.entity.Campaign;
import com.eleaid.entity.Campaign.CampaignStatus;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Modifying;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;
import java.time.OffsetDateTime;
import java.util.List;
import java.util.Optional;
import java.util.UUID;

public interface CampaignRepository extends JpaRepository<Campaign, UUID> {

    Optional<Campaign> findBySlug(String slug);
    boolean existsBySlug(String slug);
    List<Campaign> findByStatus(CampaignStatus status);

    /** Campaigns with deadline within N days — for deadline reminder scheduler */
    @Query("SELECT c FROM Campaign c WHERE c.status = 'ACTIVE' AND c.deadlineAt IS NOT NULL AND c.deadlineAt BETWEEN :now AND :until")
    List<Campaign> findUpcomingDeadlines(@Param("now") OffsetDateTime now, @Param("until") OffsetDateTime until);

    /** Atomic increment — safe under concurrent donations */
    @Modifying
    @Query("UPDATE Campaign c SET c.collectedPaise = c.collectedPaise + :amount WHERE c.id = :id")
    int incrementCollected(@Param("id") UUID id, @Param("amount") Long amount);
}
