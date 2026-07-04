package com.eleaid.entity;

import jakarta.persistence.*;
import lombok.*;
import org.hibernate.annotations.CreationTimestamp;
import java.time.OffsetDateTime;
import java.util.UUID;

@Entity @Table(name = "payment")
@Getter @Setter @NoArgsConstructor @AllArgsConstructor @Builder
public class Payment {

    @Id @GeneratedValue(strategy = GenerationType.UUID)
    private UUID id;

    @ManyToOne(fetch = FetchType.LAZY, optional = false)
    @JoinColumn(name = "campaign_id", nullable = false)
    private Campaign campaign;

    /** Nullable — only set when donor opts in to WhatsApp notifications */
    @ManyToOne(fetch = FetchType.LAZY)
    @JoinColumn(name = "donor_id")
    private Donor donor;

    /** Which payment's share card referred this donor — viral tree root */
    @ManyToOne(fetch = FetchType.LAZY)
    @JoinColumn(name = "referred_by_payment_id")
    private Payment referredBy;

    /** Always stored for display even if donor did not opt in */
    @Column(name = "donor_name", nullable = false, length = 100)
    private String donorName;

    /** DB CHECK enforces only 100 (Rs.1) or 200 (Rs.2) */
    @Column(name = "amount_paise", nullable = false)
    private Long amountPaise;

    /** Gateway transaction ID — set on webhook confirmation */
    @Column(name = "payment_ref", length = 200)
    private String paymentRef;

    @Enumerated(EnumType.STRING)
    @Column(nullable = false, length = 20)
    @Builder.Default
    private PaymentStatus status = PaymentStatus.PENDING;

    /** "You were donor #342" — auto-assigned by DB trigger on SUCCESS */
    @Column(name = "donor_sequence")
    private Integer donorSequence;

    @CreationTimestamp
    @Column(name = "donated_at", nullable = false, updatable = false)
    private OffsetDateTime donatedAt;

    @OneToOne(mappedBy = "payment", cascade = CascadeType.ALL, fetch = FetchType.LAZY)
    private DonationCard donationCard;

    public enum PaymentStatus { PENDING, SUCCESS, FAILED, REFUNDED }
}
