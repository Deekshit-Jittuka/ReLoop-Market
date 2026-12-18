package com.reloop.dto;

import com.reloop.dto.CommonDto.PartyInfo;
import com.reloop.entity.Enums.RequestStatus;
import com.reloop.entity.Enums.UnitType;
import jakarta.validation.constraints.DecimalMin;
import jakarta.validation.constraints.NotNull;
import jakarta.validation.constraints.Size;

import java.math.BigDecimal;
import java.time.LocalDateTime;

public final class RequestDto {

    private RequestDto() {
    }

    public record CreateRequest(
            @NotNull(message = "Material is required") Long materialId,
            @NotNull(message = "Requested quantity is required")
            @DecimalMin(value = "0.01", message = "Requested quantity must be greater than zero") BigDecimal requestedQuantity,
            @DecimalMin(value = "0.00", message = "Quote cannot be negative") BigDecimal offeredQuote,
            @Size(max = 1000) String message,
            @Size(max = 500) String collectionPreferences) {
    }

    public record CounterRequest(
            @NotNull(message = "Revised quantity is required")
            @DecimalMin(value = "0.01", message = "Revised quantity must be greater than zero") BigDecimal counterQuantity,
            @DecimalMin(value = "0.00", message = "Quote cannot be negative") BigDecimal counterQuote,
            @Size(max = 1000) String counterMessage) {
    }

    public record RequestResponse(
            Long id, Long materialId, String materialName, String imageUrl, UnitType unit,
            BigDecimal listingAvailableQuantity, PartyInfo buyer, PartyInfo supplier,
            BigDecimal requestedQuantity, BigDecimal offeredQuote, String message, String collectionPreferences,
            BigDecimal counterQuantity, BigDecimal counterQuote, String counterMessage,
            RequestStatus status, Long exchangeId, LocalDateTime createdAt, LocalDateTime updatedAt) {
    }
}
