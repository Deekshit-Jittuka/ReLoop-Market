package com.reloop.dto;

import org.springframework.data.domain.Page;

import java.time.LocalDateTime;
import java.util.List;

/** Small DTOs shared by several features. */
public final class CommonDto {

    private CommonDto() {
    }

    public record PageResponse<T>(List<T> content, int page, int size, long totalElements, int totalPages) {
        public static <T> PageResponse<T> of(Page<T> p) {
            return new PageResponse<>(p.getContent(), p.getNumber(), p.getSize(), p.getTotalElements(), p.getTotalPages());
        }
    }

    public record CategoryResponse(Long id, String name, String description) {
    }

    public record NotificationResponse(Long id, String type, String message, String link, boolean read,
                                       LocalDateTime createdAt) {
    }

    /** Public deal-party details. Private phone numbers are deliberately excluded from marketplace DTOs. */
    public record PartyInfo(Long id, String fullName, String organizationName, String email) {
    }

    public record MessageResponse(String message) {
    }
}
