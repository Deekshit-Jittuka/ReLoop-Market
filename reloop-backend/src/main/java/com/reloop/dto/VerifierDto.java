package com.reloop.dto;

import com.reloop.entity.Enums.VerificationAction;
import jakarta.validation.constraints.DecimalMin;
import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.NotNull;
import jakarta.validation.constraints.Pattern;
import jakarta.validation.constraints.Size;

import java.math.BigDecimal;
import java.time.LocalDateTime;

public final class VerifierDto {

    private VerifierDto() {
    }

    public record ListingReviewRequest(
            @NotBlank(message = "Action is required")
            @Pattern(regexp = "APPROVE|REJECT|FLAG", message = "Action must be APPROVE, REJECT or FLAG") String action,
            @Size(max = 1000) String notes) {
    }

    public record VerifyRequest(
            @NotNull(message = "Decision is required") Boolean approve,
            @Size(max = 1000) String notes) {
    }

    public record ResolveRequest(
            @NotNull(message = "Final quantity is required")
            @DecimalMin(value = "0.01", message = "Quantity must be greater than zero") BigDecimal finalQuantity,
            @NotBlank(message = "Resolution notes are required") @Size(max = 1000) String resolutionNotes) {
    }

    public record VerificationResponse(Long id, Long exchangeId, Long listingId, String subject, String verifier,
                                       VerificationAction action, String notes, LocalDateTime createdAt) {
    }
}
