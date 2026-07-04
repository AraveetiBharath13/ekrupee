package com.eleaid.entity;

import jakarta.persistence.*;
import lombok.*;
import org.hibernate.annotations.CreationTimestamp;
import org.hibernate.annotations.UpdateTimestamp;
import java.time.OffsetDateTime;
import java.util.ArrayList;
import java.util.List;
import java.util.UUID;

@Entity @Table(name = "campaign")
@Getter @Setter @NoArgsConstructor @AllArgsConstructor @Builder
public class Campaign {

    @Id @GeneratedValue(strategy = GenerationType.UUID)
    private UUID id;

    @Column(nullable = false, unique = true, length = 100)
    private String slug;

    @Column(nullable = false, length = 200)
    private String title;

    @Column(name = "patient_name", nullable = false, length = 100)
    private String patientName;

    @Column(name = "patient_age")
    private Integer patientAge;

    @Column(name = "hospital_name", length = 200)
    private String hospitalName;

    @Column(nullable = false, columnDefinition = "TEXT")
    private String story;

    @Column(name = "image_url", length = 500)
    private String imageUrl;

    @Column(name = "target_amount_paise", nullable = false)
    private Long targetAmountPaise;

    @Column(name = "collected_paise", nullable = false)
    @Builder.Default
    private Long collectedPaise = 0L;

    @Column(name = "deadline_at")
    private OffsetDateTime deadlineAt;

    @Enumerated(EnumType.STRING)
    @Column(nullable = false, length = 20)
    @Builder.Default
    private CampaignStatus status = CampaignStatus.DRAFT;

    @CreationTimestamp
    @Column(name = "created_at", nullable = false, updatable = false)
    private OffsetDateTime createdAt;

    @UpdateTimestamp
    @Column(name = "updated_at", nullable = false)
    private OffsetDateTime updatedAt;

    @OneToMany(mappedBy = "campaign", cascade = CascadeType.ALL, fetch = FetchType.LAZY)
    @Builder.Default
    private List<Payment> payments = new ArrayList<>();

    @OneToMany(mappedBy = "campaign", cascade = CascadeType.ALL, fetch = FetchType.LAZY)
    @Builder.Default
    private List<CampaignUpdate> updates = new ArrayList<>();

    public enum CampaignStatus { DRAFT, ACTIVE, PAUSED, COMPLETED }
}
