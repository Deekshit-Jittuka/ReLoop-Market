package com.reloop.controller;

import com.reloop.dto.ExchangeDto.ConfirmRequest;
import com.reloop.dto.ExchangeDto.DisputeRequest;
import com.reloop.dto.ExchangeDto.ExchangeResponse;
import com.reloop.dto.ExchangeDto.ScheduleRequest;
import com.reloop.security.AuthUser;
import com.reloop.service.ExchangeService;
import io.swagger.v3.oas.annotations.tags.Tag;
import jakarta.validation.Valid;
import lombok.RequiredArgsConstructor;
import org.springframework.security.access.prepost.PreAuthorize;
import org.springframework.security.core.annotation.AuthenticationPrincipal;
import org.springframework.web.bind.annotation.*;

import java.util.List;

@RestController
@RequestMapping("/api/exchanges")
@RequiredArgsConstructor
@Tag(name = "Exchanges")
public class ExchangeController {

    private final ExchangeService exchangeService;

    @GetMapping("/mine")
    @PreAuthorize("hasAnyRole('BUYER','SUPPLIER','ORGANIZATION')")
    public List<ExchangeResponse> mine(@AuthenticationPrincipal AuthUser user) {
        return exchangeService.mine(user.id());
    }

    @GetMapping("/{id}")
    public ExchangeResponse get(@AuthenticationPrincipal AuthUser user, @PathVariable Long id) {
        return exchangeService.get(user.id(), user.role(), id);
    }

    @PatchMapping("/{id}/schedule")
    @PreAuthorize("hasAnyRole('SUPPLIER','ORGANIZATION')")
    public ExchangeResponse schedule(@AuthenticationPrincipal AuthUser user, @PathVariable Long id,
                                     @Valid @RequestBody ScheduleRequest body) {
        return exchangeService.schedule(user.id(), id, body.collectionLocation(), body.collectionSchedule());
    }

    @PostMapping("/{id}/confirm")
    @PreAuthorize("hasAnyRole('BUYER','SUPPLIER','ORGANIZATION')")
    public ExchangeResponse confirm(@AuthenticationPrincipal AuthUser user, @PathVariable Long id,
                                    @Valid @RequestBody ConfirmRequest body) {
        return exchangeService.confirm(user.id(), id, body.actualQuantity());
    }

    @PostMapping("/{id}/dispute")
    @PreAuthorize("hasAnyRole('BUYER','SUPPLIER','ORGANIZATION')")
    public ExchangeResponse dispute(@AuthenticationPrincipal AuthUser user, @PathVariable Long id,
                                    @Valid @RequestBody DisputeRequest body) {
        return exchangeService.reportProblem(user.id(), id, body.reason());
    }
}
