package com.reloop.controller;

import com.reloop.dto.RequestDto.CounterRequest;
import com.reloop.dto.RequestDto.CreateRequest;
import com.reloop.dto.RequestDto.RequestResponse;
import com.reloop.security.AuthUser;
import com.reloop.service.RequestService;
import io.swagger.v3.oas.annotations.tags.Tag;
import jakarta.validation.Valid;
import lombok.RequiredArgsConstructor;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.security.access.prepost.PreAuthorize;
import org.springframework.security.core.annotation.AuthenticationPrincipal;
import org.springframework.web.bind.annotation.*;

import java.util.List;

@RestController
@RequestMapping("/api/requests")
@RequiredArgsConstructor
@Tag(name = "Material requests")
public class RequestController {

    private final RequestService requestService;

    @PostMapping
    @PreAuthorize("hasAnyRole('BUYER','SUPPLIER','ORGANIZATION')")
    public ResponseEntity<RequestResponse> create(@AuthenticationPrincipal AuthUser user,
                                                  @Valid @RequestBody CreateRequest body) {
        return ResponseEntity.status(HttpStatus.CREATED).body(requestService.create(user.id(), body));
    }

    @GetMapping("/mine")
    @PreAuthorize("hasAnyRole('BUYER','SUPPLIER','ORGANIZATION')")
    public List<RequestResponse> mine(@AuthenticationPrincipal AuthUser user) {
        return requestService.mine(user.id());
    }

    @GetMapping("/incoming")
    @PreAuthorize("hasAnyRole('SUPPLIER','BUYER','ORGANIZATION')")
    public List<RequestResponse> incoming(@AuthenticationPrincipal AuthUser user) {
        return requestService.incoming(user.id());
    }

    @GetMapping("/{id}")
    @PreAuthorize("hasAnyRole('BUYER','SUPPLIER','ORGANIZATION')")
    public RequestResponse get(@AuthenticationPrincipal AuthUser user, @PathVariable Long id) {
        return requestService.get(user.id(), id);
    }

    @PatchMapping("/{id}/accept")
    @PreAuthorize("hasAnyRole('SUPPLIER','BUYER','ORGANIZATION')")
    public RequestResponse accept(@AuthenticationPrincipal AuthUser user, @PathVariable Long id) {
        return requestService.accept(user.id(), id);
    }

    @PatchMapping("/{id}/reject")
    @PreAuthorize("hasAnyRole('SUPPLIER','BUYER','ORGANIZATION')")
    public RequestResponse reject(@AuthenticationPrincipal AuthUser user, @PathVariable Long id) {
        return requestService.reject(user.id(), id);
    }

    @PatchMapping("/{id}/counter")
    @PreAuthorize("hasAnyRole('SUPPLIER','BUYER','ORGANIZATION')")
    public RequestResponse counter(@AuthenticationPrincipal AuthUser user, @PathVariable Long id,
                                   @Valid @RequestBody CounterRequest body) {
        return requestService.counter(user.id(), id, body);
    }

    @PatchMapping("/{id}/cancel")
    @PreAuthorize("hasAnyRole('BUYER','SUPPLIER','ORGANIZATION')")
    public RequestResponse cancel(@AuthenticationPrincipal AuthUser user, @PathVariable Long id) {
        return requestService.cancel(user.id(), id);
    }

    @PatchMapping("/{id}/counter/accept")
    @PreAuthorize("hasAnyRole('BUYER','SUPPLIER','ORGANIZATION')")
    public RequestResponse acceptCounter(@AuthenticationPrincipal AuthUser user, @PathVariable Long id) {
        return requestService.respondToCounter(user.id(), id, true);
    }

    @PatchMapping("/{id}/counter/reject")
    @PreAuthorize("hasAnyRole('BUYER','SUPPLIER','ORGANIZATION')")
    public RequestResponse rejectCounter(@AuthenticationPrincipal AuthUser user, @PathVariable Long id) {
        return requestService.respondToCounter(user.id(), id, false);
    }
}
