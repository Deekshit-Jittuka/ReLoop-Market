package com.reloop.dto;

import com.reloop.entity.Enums.ConditionGrade;
import com.reloop.entity.Enums.ListingStatus;
import com.reloop.entity.Enums.UnitType;
import jakarta.validation.constraints.DecimalMin;
import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.NotNull;
import jakarta.validation.constraints.Size;

import java.math.BigDecimal;
import java.time.LocalDateTime;
import java.util.List;

public final class ListingDto {

    private ListingDto() {
    }

    public record ListingRequest(
            @NotBlank(message = "Material name is required") @Size(max = 150) String name,
            @NotNull(message = "Category is required") Long categoryId,
            @Size(max = 5000) String description,
            @Size(max = 255) String composition,
            @Size(max = 255) String dimensions,
            @NotNull(message = "Quantity is required")
            @DecimalMin(value = "0.01", message = "Quantity must be greater than zero") BigDecimal quantity,
            @NotNull(message = "Unit is required") UnitType unit,
            @NotNull(message = "Condition is required") ConditionGrade conditionGrade,
            @NotBlank(message = "Location is required") @Size(max = 200) String location,
            @Size(max = 255) String pickupAvailability,
            boolean saveAsDraft,
            List<Long> removeImageIds) {
    }

    public record SupplierInfo(Long id, String fullName, String organizationName, String organizationType, String city) {
    }

    public record ImageInfo(Long id, String url) {
    }

    public record ListingResponse(
            Long id, String name, Long categoryId, String categoryName, String description, String composition,
            String dimensions, BigDecimal totalQuantity, BigDecimal availableQuantity, BigDecimal reservedQuantity,
            UnitType unit, ConditionGrade conditionGrade, String location, String pickupAvailability,
            ListingStatus status, List<ImageInfo> images, SupplierInfo supplier,
            LocalDateTime createdAt, LocalDateTime updatedAt) {
    }

    public record PublicStats(long activeListings, BigDecimal totalQuantityListed, long suppliers, long buyers,
                              long completedExchanges, long verifiedExchanges) {
    }
}
