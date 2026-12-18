package com.reloop.dto;

import com.reloop.dto.CommonDto.PartyInfo;
import com.reloop.entity.Enums.DisputeStatus;
import com.reloop.entity.Enums.ExchangeStatus;
import com.reloop.entity.Enums.UnitType;
import jakarta.validation.constraints.DecimalMin;
import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.NotNull;
import jakarta.validation.constraints.Size;

import java.math.BigDecimal;
import java.time.LocalDateTime;

public final class ExchangeDto {

    private ExchangeDto() {
    }

    public record ScheduleRequest(
            @NotBlank(message = "Collection location is required") @Size(max = 255) String collectionLocation,
            @NotNull(message = "Collection schedule is required") LocalDateTime collectionSchedule) {
    }

    public record ConfirmRequest(
            @NotNull(message = "Actual quantity is required")
            @DecimalMin(value = "0.01", message = "Quantity must be greater than zero") BigDecimal actualQuantity) {
    }

    public record DisputeRequest(
            @NotBlank(message = "Please describe the problem") @Size(max = 1000) String reason) {
    }

    public record DisputeResponse(
            Long id, Long exchangeId, String materialName, UnitType unit, String raisedBy, String reason,
            DisputeStatus status, BigDecimal agreedQuantity, BigDecimal supplierConfirmedQuantity,
            BigDecimal buyerConfirmedQuantity, String resolutionNotes, String resolvedBy,
            LocalDateTime createdAt, LocalDateTime resolvedAt) {
    }

    public record ExchangeResponse(
            Long id, Long requestId, Long materialId, String materialName, String imageUrl, UnitType unit,
            PartyInfo buyer, PartyInfo supplier, BigDecimal agreedQuantity, BigDecimal finalQuantity,
            String collectionLocation, LocalDateTime collectionSchedule, String collectionPreferences,
            ExchangeStatus status, BigDecimal supplierConfirmedQuantity, BigDecimal buyerConfirmedQuantity,
            DisputeResponse latestDispute, String verifiedBy, LocalDateTime verifiedAt, LocalDateTime completedAt,
            LocalDateTime createdAt, LocalDateTime updatedAt) {
    }
}
