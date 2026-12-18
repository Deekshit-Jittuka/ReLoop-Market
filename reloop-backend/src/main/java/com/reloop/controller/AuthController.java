package com.reloop.controller;

import com.reloop.dto.AuthDto.*;
import com.reloop.security.AuthUser;
import com.reloop.service.AuthService;
import io.swagger.v3.oas.annotations.tags.Tag;
import jakarta.validation.Valid;
import lombok.RequiredArgsConstructor;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.security.core.annotation.AuthenticationPrincipal;
import org.springframework.web.bind.annotation.*;

@RestController
@RequestMapping("/api")
@RequiredArgsConstructor
@Tag(name = "Authentication and profile")
public class AuthController {

    private final AuthService authService;

    @PostMapping("/auth/register")
    public ResponseEntity<AuthResponse> register(@Valid @RequestBody RegisterRequest request) {
        return ResponseEntity.status(HttpStatus.CREATED).body(authService.register(request));
    }

    @PostMapping("/auth/login")
    public AuthResponse login(@Valid @RequestBody LoginRequest request) {
        return authService.login(request);
    }

    @GetMapping("/auth/me")
    public UserSummary me(@AuthenticationPrincipal AuthUser user) {
        return authService.me(user.id());
    }

    @GetMapping("/profile")
    public ProfileResponse profile(@AuthenticationPrincipal AuthUser user) {
        return authService.getProfile(user.id());
    }

    @PutMapping("/profile")
    public ProfileResponse updateProfile(@AuthenticationPrincipal AuthUser user,
                                         @Valid @RequestBody ProfileUpdateRequest request) {
        return authService.updateProfile(user.id(), request);
    }
}
