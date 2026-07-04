package com.eleaid.controller;

import com.eleaid.config.ShareUrlBuilder;
import com.eleaid.dto.DonationCardResponse;
import com.eleaid.dto.AchievementCardResponse;
import com.eleaid.entity.DonationCard;
import com.eleaid.entity.AchievementCard;
import com.eleaid.exception.ResourceNotFoundException;
import com.eleaid.repository.DonationCardRepository;
import com.eleaid.repository.AchievementCardRepository;
import lombok.RequiredArgsConstructor;
import org.springframework.web.bind.annotation.*;

@RestController
@RequestMapping("/api/v1/share")
@RequiredArgsConstructor
public class ShareController {

    private final DonationCardRepository donationCardRepo;
    private final AchievementCardRepository achievementCardRepo;
    private final ShareUrlBuilder shareUrls;

    /** Resolve a donation card share link */
    @GetMapping("/d/{token}")
    public DonationCardResponse getDonationCard(@PathVariable String token) {
        DonationCard card = donationCardRepo.findByShareToken(token)
                .orElseThrow(() -> new ResourceNotFoundException("Share link not found: " + token));
        return toDto(card);
    }

    /** Donor taps "share" — increments counter */
    @PostMapping("/d/{token}/tap")
    public DonationCardResponse tapDonationCard(@PathVariable String token) {
        donationCardRepo.incrementShareCount(token);
        return getDonationCard(token);
    }

    /** Resolve an achievement card share link */
    @GetMapping("/a/{token}")
    public AchievementCardResponse getAchievementCard(@PathVariable String token) {
        AchievementCard card = achievementCardRepo.findByShareToken(token)
                .orElseThrow(() -> new ResourceNotFoundException("Share link not found: " + token));
        return toDto(card);
    }

    /** Donor reshares achievement card */
    @PostMapping("/a/{token}/tap")
    public AchievementCardResponse tapAchievementCard(@PathVariable String token) {
        achievementCardRepo.incrementShareCount(token);
        return getAchievementCard(token);
    }

    private DonationCardResponse toDto(DonationCard c) {
        return new DonationCardResponse(c.getId(), c.getCardImageUrl(),
                c.getShareToken(), shareUrls.donationCardUrl(c.getShareToken()), c.getShareCount());
    }

    private AchievementCardResponse toDto(AchievementCard c) {
        return new AchievementCardResponse(c.getId(), c.getCardImageUrl(),
                c.getShareToken(), shareUrls.achievementCardUrl(c.getShareToken()),
                c.getTotalShareCount(), c.getBroadcastStatus(), c.getBroadcastedAt());
    }
}
