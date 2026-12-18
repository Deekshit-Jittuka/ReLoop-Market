package com.reloop.entity;

import jakarta.persistence.*;
import lombok.Getter;
import lombok.NoArgsConstructor;
import lombok.Setter;

@Entity
@Table(name = "material_images", indexes = @Index(name = "idx_image_listing", columnList = "listing_id"))
@Getter
@Setter
@NoArgsConstructor
public class MaterialImage {

    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;

    @ManyToOne(fetch = FetchType.LAZY, optional = false)
    @JoinColumn(name = "listing_id", nullable = false)
    private MaterialListing listing;

    /** Public path such as /uploads/abc.png */
    @Column(name = "file_path", nullable = false, length = 255)
    private String filePath;

    @Column(name = "is_primary", nullable = false)
    private boolean primaryImage;

    @Column(name = "sort_order", nullable = false)
    private int sortOrder;

    public MaterialImage(String filePath) {
        this.filePath = filePath;
    }
}
