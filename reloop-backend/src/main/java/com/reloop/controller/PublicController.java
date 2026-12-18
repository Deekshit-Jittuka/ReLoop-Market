package com.reloop.controller;

import com.reloop.dto.CommonDto.CategoryResponse;
import com.reloop.dto.CommonDto.PageResponse;
import com.reloop.dto.ListingDto.ListingResponse;
import com.reloop.dto.ListingDto.PublicStats;
import com.reloop.entity.Enums.ConditionGrade;
import com.reloop.service.ListingService;
import com.reloop.security.AuthUser;
import org.springframework.security.core.annotation.AuthenticationPrincipal;
import io.swagger.v3.oas.annotations.tags.Tag;
import lombok.RequiredArgsConstructor;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RequestParam;
import org.springframework.web.bind.annotation.RestController;

import java.math.BigDecimal;
import java.util.List;

/** Endpoints anyone can call without signing in. */
@RestController
@RequestMapping("/api")
@RequiredArgsConstructor
@Tag(name = "Public")
public class PublicController {

    private final ListingService listingService;

    @GetMapping("/public/materials")
    public PageResponse<ListingResponse> browse(
            @RequestParam(required = false) String q,
            @RequestParam(required = false) Long categoryId,
            @RequestParam(required = false) ConditionGrade condition,
            @RequestParam(required = false) String location,
            @RequestParam(required = false) BigDecimal minQuantity,
            @RequestParam(defaultValue = "true") boolean availableOnly,
            @RequestParam(defaultValue = "newest") String sort,
            @RequestParam(defaultValue = "0") int page,
            @RequestParam(defaultValue = "12") int size,
            @AuthenticationPrincipal AuthUser user) {
        return listingService.browse(q, categoryId, condition, location, minQuantity, availableOnly, sort, page, size,
                user == null ? null : user.id());
    }

    @GetMapping("/public/materials/featured")
    public List<ListingResponse> featured() {
        return listingService.featured();
    }

    @GetMapping("/public/materials/{id}")
    public ListingResponse details(@PathVariable Long id) {
        return listingService.getPublic(id);
    }

    @GetMapping("/public/stats")
    public PublicStats stats() {
        return listingService.stats();
    }

    @GetMapping("/categories")
    public List<CategoryResponse> categories() {
        return listingService.categories();
    }
}
