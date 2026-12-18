package com.reloop.dto;

import com.reloop.entity.Enums.Role;
import jakarta.validation.constraints.Email;
import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.Pattern;
import jakarta.validation.constraints.Size;

public final class AuthDto {

    private AuthDto() {
    }

    public record RegisterRequest(
            @NotBlank(message = "Full name is required") @Size(max = 120) String fullName,
            @NotBlank(message = "Email is required") @Email(message = "Enter a valid email") @Size(max = 150) String email,
            @NotBlank(message = "Password is required")
            @Size(min = 8, max = 72, message = "Password must be 8 to 72 characters") String password,
            @NotBlank(message = "Please confirm your password") String confirmPassword,
            @NotBlank(message = "Phone number is required")
            @Pattern(regexp = "^[0-9+()\\-\\s]{7,20}$", message = "Enter a valid phone number") String phone,
            @NotBlank(message = "Organization name is required") @Size(max = 150) String organizationName,
            @NotBlank(message = "Organization type is required") @Size(max = 60) String organizationType,
            @NotBlank(message = "Account role is required") String role) {
    }

    public record LoginRequest(
            @NotBlank(message = "Email is required") String email,
            @NotBlank(message = "Password is required") String password) {
    }

    public record UserSummary(Long id, String fullName, String email, Role role, String organizationName) {
    }

    public record AuthResponse(String token, UserSummary user) {
    }

    public record ProfileResponse(Long id, String fullName, String email, String phone, Role role,
                                  String organizationName, String organizationType, String address,
                                  String city, String about) {
    }

    public record ProfileUpdateRequest(
            @NotBlank(message = "Full name is required") @Size(max = 120) String fullName,
            @Pattern(regexp = "^$|^[0-9+()\\-\\s]{7,20}$", message = "Enter a valid phone number") String phone,
            @Size(max = 150) String organizationName,
            @Size(max = 60) String organizationType,
            @Size(max = 255) String address,
            @Size(max = 100) String city,
            @Size(max = 1000) String about) {
    }
}
