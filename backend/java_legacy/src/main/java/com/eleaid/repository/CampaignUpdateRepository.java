package com.eleaid.repository;

import com.eleaid.entity.CampaignUpdate;
import com.eleaid.entity.CampaignUpdate.UpdateType;
import org.springframework.data.jpa.repository.JpaRepository;
import java.util.List;
import java.util.UUID;

public interface CampaignUpdateRepository extends JpaRepository<CampaignUpdate, UUID> {

    List<CampaignUpdate> findByCampaignIdOrderBySentAtDesc(UUID campaignId);
    boolean existsByCampaignIdAndType(UUID campaignId, UpdateType type);

    /** Check if a specific milestone was already sent — avoid duplicates */
    boolean existsByCampaignIdAndMilestonePct(UUID campaignId, Integer milestonePct);
}
