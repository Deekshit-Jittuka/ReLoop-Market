package com.reloop.entity;

import com.reloop.entity.Enums.ConditionGrade;
import com.reloop.entity.Enums.ListingStatus;
import com.reloop.entity.Enums.UnitType;
import jakarta.persistence.*;
import lombok.Getter;
import lombok.NoArgsConstructor;
import lombok.Setter;
import org.hibernate.annotations.CreationTimestamp;
import org.hibernate.annotations.UpdateTimestamp;

import java.math.BigDecimal;
import java.time.LocalDateTime;
import java.util.ArrayList;
import java.util.List;

@Entity
@Table(name = "material_listings", indexes = {
        @Index(name = "idx_listing_status_category", columnList = "status, category_id"),
        @Index(name = "idx_listing_location", columnList = "location"),
        @Index(name = "idx_listing_supplier", columnList = "supplier_id")
})
@Getter
@Setter
@NoArgsConstructor
public class MaterialListing {

    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;

    @ManyToOne(fetch = FetchType.LAZY, optional = false)
    @JoinColumn(name = "supplier_id", nullable = false)
    private User supplier;

    @ManyToOne(fetch = FetchType.LAZY, optional = false)
    @JoinColumn(name = "category_id", nullable = false)
    private MaterialCategory category;

    @Column(nullable = false, length = 150)
    private String name;

    @Column(length = 5000)
    private String description;

    @Column(length = 255)
    private String composition;

    @Column(length = 255)
    private String dimensions;

    @Column(name = "total_quantity", nullable = false, precision = 14, scale = 2)
    private BigDecimal totalQuantity;

    @Column(name = "available_quantity", nullable = false, precision = 14, scale = 2)
    private BigDecimal availableQuantity;

    @Enumerated(EnumType.STRING)
    @Column(nullable = false, length = 20)
    private UnitType unit;

    @Enumerated(EnumType.STRING)
    @Column(name = "condition_grade", nullable = false, length = 20)
    private ConditionGrade conditionGrade;

    @Column(nullable = false, length = 200)
    private String location;

    @Column(name = "pickup_availability", length = 255)
    private String pickupAvailability;

    @Enumerated(EnumType.STRING)
    @Column(nullable = false, length = 20)
    private ListingStatus status;

    /** Optimistic locking for concurrent edits. Reservations use a pessimistic lock on top of this. */
    @Version
    private Long version;

    @OneToMany(mappedBy = "listing", cascade = CascadeType.ALL, orphanRemoval = true)
    @OrderBy("sortOrder ASC, id ASC")
    private List<MaterialImage> images = new ArrayList<>();

    @CreationTimestamp
    @Column(name = "created_at", updatable = false)
    private LocalDateTime createdAt;

    @UpdateTimestamp
    @Column(name = "updated_at")
    private LocalDateTime updatedAt;

    public void addImage(MaterialImage image) {
        image.setListing(this);
        image.setSortOrder(images.size());
        image.setPrimaryImage(images.isEmpty());
        images.add(image);
    }
}
