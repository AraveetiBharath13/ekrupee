package com.eleaid.repository;

import com.eleaid.entity.Donor;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;
import java.util.List;
import java.util.Optional;
import java.util.UUID;

public interface DonorRepository extends JpaRepository<Donor, UUID> {

    Optional<Donor> findByPhoneHash(String phoneHash);
    boolean existsByPhoneHash(String phoneHash);

    /** All opted-in donors for a campaign — used for WhatsApp broadcast */
    @Query("""
        SELECT DISTINCT d FROM Donor d
        JOIN d.payments p
        WHERE p.campaign.id = :campaignId
          AND p.status = 'SUCCESS'
          AND d.whatsappOptedIn = TRUE
    """)
    List<Donor> findOptedInDonorsByCampaign(@Param("campaignId") UUID campaignId);
}
