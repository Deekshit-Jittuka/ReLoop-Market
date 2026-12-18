package com.reloop.controller;

import com.reloop.dto.CommonDto.MessageResponse;
import com.reloop.dto.CommonDto.PageResponse;
import com.reloop.dto.ListingDto.ListingRequest;
import com.reloop.dto.ListingDto.ListingResponse;
import com.reloop.security.AuthUser;
import com.reloop.service.ListingService;
import io.swagger.v3.oas.annotations.tags.Tag;
import jakarta.validation.Valid;
import lombok.RequiredArgsConstructor;
import org.springframework.http.HttpStatus;
import org.springframework.http.MediaType;
import org.springframework.http.ResponseEntity;
import org.springframework.security.access.prepost.PreAuthorize;
import org.springframework.security.core.annotation.AuthenticationPrincipal;
import org.springframework.web.bind.annotation.*;
import org.springframework.web.multipart.MultipartFile;

import java.util.List;

@RestController
@RequestMapping("/api/listings")
@RequiredArgsConstructor
@Tag(name = "Supplier listings")
public class ListingController {

    private final ListingService listingService;

    @PostMapping(consumes = MediaType.MULTIPART_FORM_DATA_VALUE)
    @PreAuthorize("hasAnyRole('SUPPLIER','BUYER','ORGANIZATION')")
    public ResponseEntity<ListingResponse> create(@AuthenticationPrincipal AuthUser user,
                                                  @RequestPart("data") @Valid ListingRequest data,
                                                  @RequestPart(value = "images", required = false) List<MultipartFile> images) {
        return ResponseEntity.status(HttpStatus.CREATED).body(listingService.create(user.id(), data, images));
    }

    @GetMapping("/mine")
    @PreAuthorize("hasAnyRole('SUPPLIER','BUYER','ORGANIZATION')")
    public PageResponse<ListingResponse> mine(@AuthenticationPrincipal AuthUser user,
                                              @RequestParam(defaultValue = "0") int page,
                                              @RequestParam(defaultValue = "10") int size) {
        return listingService.mine(user.id(), page, size);
    }

    @GetMapping("/{id}")
    @PreAuthorize("hasAnyRole('SUPPLIER','BUYER','ORGANIZATION','VERIFIER')")
    public ListingResponse get(@AuthenticationPrincipal AuthUser user, @PathVariable Long id) {
        return listingService.getForManagement(user.id(), user.role(), id);
    }

    @PutMapping(value = "/{id}", consumes = MediaType.MULTIPART_FORM_DATA_VALUE)
    @PreAuthorize("hasAnyRole('SUPPLIER','BUYER','ORGANIZATION')")
    public ListingResponse update(@AuthenticationPrincipal AuthUser user, @PathVariable Long id,
                                  @RequestPart("data") @Valid ListingRequest data,
                                  @RequestPart(value = "images", required = false) List<MultipartFile> images) {
        return listingService.update(user.id(), id, data, images);
    }

    @DeleteMapping("/{id}")
    @PreAuthorize("hasAnyRole('SUPPLIER','BUYER','ORGANIZATION')")
    public MessageResponse delete(@AuthenticationPrincipal AuthUser user, @PathVariable Long id) {
        listingService.delete(user.id(), id);
        return new MessageResponse("Listing deleted");
    }

    @PatchMapping("/{id}/availability")
    @PreAuthorize("hasAnyRole('SUPPLIER','BUYER','ORGANIZATION')")
    public ListingResponse availability(@AuthenticationPrincipal AuthUser user, @PathVariable Long id,
                                        @RequestParam boolean available) {
        return listingService.setAvailability(user.id(), id, available);
    }
}
