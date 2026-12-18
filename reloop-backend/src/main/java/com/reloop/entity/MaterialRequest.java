package com.reloop.entity;

import com.reloop.entity.Enums.RequestStatus;
import jakarta.persistence.*;
import lombok.Getter;
import lombok.NoArgsConstructor;
import lombok.Setter;
import org.hibernate.annotations.CreationTimestamp;
import org.hibernate.annotations.UpdateTimestamp;

import java.math.BigDecimal;
import java.time.LocalDateTime;

@Entity
@Table(name = "material_requests", indexes = {
        @Index(name = "idx_request_buyer_status", columnList = "buyer_id, status"),
        @Index(name = "idx_request_listing_status", columnList = "listing_id, status")
})
@Getter
@Setter
@NoArgsConstructor
public class MaterialRequest {

    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;

    @ManyToOne(fetch = FetchType.LAZY, optional = false)
    @JoinColumn(name = "listing_id", nullable = false)
    private MaterialListing listing;

    @ManyToOne(fetch = FetchType.LAZY, optional = false)
    @JoinColumn(name = "buyer_id", nullable = false)
    private User buyer;

    @Column(name = "requested_quantity", nullable = false, precision = 14, scale = 2)
    private BigDecimal requestedQuantity;

    @Column(name = "offered_quote", precision = 14, scale = 2)
    private BigDecimal offeredQuote;

    @Column(length = 1000)
    private String message;

    @Column(name = "collection_preferences", length = 500)
    private String collectionPreferences;

    @Column(name = "counter_quantity", precision = 14, scale = 2)
    private BigDecimal counterQuantity;

    @Column(name = "counter_quote", precision = 14, scale = 2)
    private BigDecimal counterQuote;

    @Column(name = "counter_message", length = 1000)
    private String counterMessage;

    @Enumerated(EnumType.STRING)
    @Column(nullable = false, length = 20)
    private RequestStatus status = RequestStatus.PENDING;

    @CreationTimestamp
    @Column(name = "created_at", updatable = false)
    private LocalDateTime createdAt;

    @UpdateTimestamp
    @Column(name = "updated_at")
    private LocalDateTime updatedAt;
}
