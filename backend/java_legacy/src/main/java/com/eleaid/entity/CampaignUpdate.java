package com.eleaid.entity;

import jakarta.persistence.*;
import lombok.*;
import org.hibernate.annotations.CreationTimestamp;
import java.time.OffsetDateTime;
import java.util.UUID;

@Entity @Table(name = "campaign_update")
@Getter @Setter @NoArgsConstructor @AllArgsConstructor @Builder
public class CampaignUpdate {

    @Id @GeneratedValue(strategy = GenerationType.UUID)
    private UUID id;

    @ManyToOne(fetch = FetchType.LAZY, optional = false)
    @JoinColumn(name = "campaign_id", nullable = false)
    private Campaign campaign;

    @Column(nullable = false, columnDefinition = "TEXT")
    private String message;

    @Enumerated(EnumType.STRING)
    @Column(nullable = false, length = 20)
    @Builder.Default
    private UpdateType type = UpdateType.MANUAL;

    /** Only populated for MILESTONE type: 25, 50, 75, or 100 */
    @Column(name = "milestone_pct")
    private Integer milestonePct;

    @CreationTimestamp
    @Column(name = "sent_at", nullable = false, updatable = false)
    private OffsetDateTime sentAt;

    @OneToOne(mappedBy = "campaignUpdate", cascade = CascadeType.ALL, fetch = FetchType.LAZY)
    private AchievementCard achievementCard;

    public enum UpdateType { MILESTONE, MANUAL, AUTO, DEADLINE_REMINDER }
}
