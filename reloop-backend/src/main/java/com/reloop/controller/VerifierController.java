package com.reloop.controller;

import com.reloop.dto.CommonDto.PageResponse;
import com.reloop.dto.ExchangeDto.DisputeResponse;
import com.reloop.dto.ExchangeDto.ExchangeResponse;
import com.reloop.dto.ListingDto.ListingResponse;
import com.reloop.dto.VerifierDto.*;
import com.reloop.entity.Enums.ExchangeStatus;
import com.reloop.entity.Enums.ListingStatus;
import com.reloop.security.AuthUser;
import com.reloop.service.ExchangeService;
import com.reloop.service.VerifierService;
import io.swagger.v3.oas.annotations.tags.Tag;
import jakarta.validation.Valid;
import lombok.RequiredArgsConstructor;
import org.springframework.security.core.annotation.AuthenticationPrincipal;
import org.springframework.web.bind.annotation.*;

import java.util.List;
import java.util.Map;

/** Every endpoint here requires the VERIFIER role (enforced in SecurityConfig). */
@RestController
@RequestMapping("/api/verifier")
@RequiredArgsConstructor
@Tag(name = "Network Verifier")
public class VerifierController {

    private final VerifierService verifierService;
    private final ExchangeService exchangeService;

    @GetMapping("/overview")
    public Map<String, Object> overview() {
        return verifierService.overview();
    }

    @GetMapping("/listings")
    public PageResponse<ListingResponse> listings(@RequestParam(defaultValue = "FLAGGED") ListingStatus status,
                                                  @RequestParam(defaultValue = "0") int page,
                                                  @RequestParam(defaultValue = "10") int size) {
        return verifierService.listings(status, page, size);
    }

    @PatchMapping("/listings/{id}/review")
    public ListingResponse review(@AuthenticationPrincipal AuthUser user, @PathVariable Long id,
                                  @Valid @RequestBody ListingReviewRequest body) {
        return verifierService.reviewListing(user.id(), id, body.action(), body.notes());
    }

    @GetMapping("/disputes")
    public List<DisputeResponse> disputes() {
        return exchangeService.disputes();
    }

    @PatchMapping("/disputes/{id}/start-review")
    public DisputeResponse startReview(@AuthenticationPrincipal AuthUser user, @PathVariable Long id) {
        return exchangeService.startReview(user.id(), id);
    }

    @PatchMapping("/disputes/{id}/resolve")
    public DisputeResponse resolve(@AuthenticationPrincipal AuthUser user, @PathVariable Long id,
                                   @Valid @RequestBody ResolveRequest body) {
        return exchangeService.resolve(user.id(), id, body.finalQuantity(), body.resolutionNotes());
    }

    @GetMapping("/exchanges")
    public List<ExchangeResponse> exchanges(@RequestParam(required = false) ExchangeStatus status) {
        return exchangeService.listForVerifier(status);
    }

    @PatchMapping("/exchanges/{id}/verify")
    public ExchangeResponse verify(@AuthenticationPrincipal AuthUser user, @PathVariable Long id,
                                   @Valid @RequestBody VerifyRequest body) {
        return exchangeService.verify(user.id(), id, body.approve(), body.notes());
    }

    @GetMapping("/verifications")
    public List<VerificationResponse> history() {
        return verifierService.history();
    }
}
