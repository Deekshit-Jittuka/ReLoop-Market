package com.reloop.security;

import com.reloop.entity.Enums.Role;

/** The signed-in user as seen by controllers (injected with @AuthenticationPrincipal). */
public record AuthUser(Long id, String email, Role role) {
}
