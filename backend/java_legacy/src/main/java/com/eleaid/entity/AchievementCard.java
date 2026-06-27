package com.eleaid.entity;

import jakarta.persistence.*;
import lombok.*;
import org.hibernate.annotations.CreationTimestamp;
import java.time.OffsetDateTime;
import java.util.UUID;

@Entity @Table(name = "achievement_card")
@Getter @Setter @NoArgsConstructor @AllArgsConstructor @Builder
public class AchievementCard {

    @Id @GeneratedValue(strategy = GenerationType.UUID)
    private UUID id;

    @OneToOne(fetch = FetchType.LAZY, optional = false)
    @JoinColumn(name = "campaign_update_id", nullable = false, unique = true)
    private CampaignUpdate campaignUpdate;

    /** Null until card image is generated */
    @Column(name = "card_image_url", length = 500)
    private String cardImageUrl;

    /** Campaign-wide share token for this achievement broadcast */
    @Column(name = "share_token", nullable = false, unique = true, length = 32)
    private String shareToken;

    /** Total reshares across all donors who received this broadcast */
    @Column(name = "total_share_count", nullable = false)
    @Builder.Default
    private Integer totalShareCount = 0;

    @Enumerated(EnumType.STRING)
    @Column(name = "broadcast_status", nullable = false, length = 20)
    @Builder.Default
    private BroadcastStatus broadcastStatus = BroadcastStatus.PENDING;

    /** When the WhatsApp broadcast was fired */
    @Column(name = "broadcasted_at")
    private OffsetDateTime broadcastedAt;

    @CreationTimestamp
    @Column(name = "created_at", nullable = false, updatable = false)
    private OffsetDateTime createdAt;

    public enum BroadcastStatus { PENDING, SENT, PARTIAL, FAILED }
}
