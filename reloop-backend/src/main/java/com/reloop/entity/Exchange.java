package com.reloop.entity;

import com.reloop.entity.Enums.ExchangeStatus;
import jakarta.persistence.*;
import lombok.Getter;
import lombok.NoArgsConstructor;
import lombok.Setter;
import org.hibernate.annotations.CreationTimestamp;
import org.hibernate.annotations.UpdateTimestamp;

import java.math.BigDecimal;
import java.time.LocalDateTime;

@Entity
@Table(name = "exchanges", indexes = {
        @Index(name = "idx_exchange_buyer", columnList = "buyer_id"),
        @Index(name = "idx_exchange_supplier", columnList = "supplier_id"),
        @Index(name = "idx_exchange_status", columnList = "status")
})
@Getter
@Setter
@NoArgsConstructor
public class Exchange {

    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;

    @OneToOne(fetch = FetchType.LAZY, optional = false)
    @JoinColumn(name = "request_id", nullable = false, unique = true)
    private MaterialRequest request;

    @OneToOne(fetch = FetchType.LAZY, optional = false)
    @JoinColumn(name = "reservation_id", nullable = false)
    private Reservation reservation;

    @ManyToOne(fetch = FetchType.LAZY, optional = false)
    @JoinColumn(name = "listing_id", nullable = false)
    private MaterialListing listing;

    @ManyToOne(fetch = FetchType.LAZY, optional = false)
    @JoinColumn(name = "buyer_id", nullable = false)
    private User buyer;

    @ManyToOne(fetch = FetchType.LAZY, optional = false)
    @JoinColumn(name = "supplier_id", nullable = false)
    private User supplier;

    @Column(name = "agreed_quantity", nullable = false, precision = 14, scale = 2)
    private BigDecimal agreedQuantity;

    /** Quantity actually handed over (set when the exchange is completed). */
    @Column(name = "final_quantity", precision = 14, scale = 2)
    private BigDecimal finalQuantity;

    @Column(name = "collection_location", length = 255)
    private String collectionLocation;

    @Column(name = "collection_schedule")
    private LocalDateTime collectionSchedule;

    @Enumerated(EnumType.STRING)
    @Column(nullable = false, length = 30)
    private ExchangeStatus status = ExchangeStatus.AWAITING_COLLECTION;

    @Column(name = "completed_at")
    private LocalDateTime completedAt;

    @ManyToOne(fetch = FetchType.LAZY)
    @JoinColumn(name = "verified_by")
    private User verifiedBy;

    @Column(name = "verified_at")
    private LocalDateTime verifiedAt;

    @CreationTimestamp
    @Column(name = "created_at", updatable = false)
    private LocalDateTime createdAt;

    @UpdateTimestamp
    @Column(name = "updated_at")
    private LocalDateTime updatedAt;
}
