package com.eleaid.entity;

import jakarta.persistence.*;
import lombok.*;
import org.hibernate.annotations.CreationTimestamp;
import java.time.OffsetDateTime;
import java.util.UUID;

@Entity @Table(name = "donation_card")
@Getter @Setter @NoArgsConstructor @AllArgsConstructor @Builder
public class DonationCard {

    @Id @GeneratedValue(strategy = GenerationType.UUID)
    private UUID id;

    @OneToOne(fetch = FetchType.LAZY, optional = false)
    @JoinColumn(name = "payment_id", nullable = false, unique = true)
    private Payment payment;

    /** Null until card image generation completes async */
    @Column(name = "card_image_url", length = 500)
    private String cardImageUrl;

    /** Random hex in {share-base-url}/d/{token} — carries referral identity */
    @Column(name = "share_token", nullable = false, unique = true, length = 32)
    private String shareToken;

    @Column(name = "share_count", nullable = false)
    @Builder.Default
    private Integer shareCount = 0;

    @CreationTimestamp
    @Column(name = "created_at", nullable = false, updatable = false)
    private OffsetDateTime createdAt;
}
