package com.reloop.service;

import com.reloop.dto.AuthDto.*;
import com.reloop.entity.Enums.Role;
import com.reloop.entity.User;
import com.reloop.entity.UserProfile;
import com.reloop.exception.BadRequestException;
import com.reloop.exception.BusinessRuleException;
import com.reloop.exception.ResourceNotFoundException;
import com.reloop.exception.UnauthorizedException;
import com.reloop.repository.UserProfileRepository;
import com.reloop.repository.UserRepository;
import com.reloop.security.JwtService;
import lombok.RequiredArgsConstructor;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

@Service
@RequiredArgsConstructor
public class AuthService {

    private final UserRepository userRepository;
    private final UserProfileRepository profileRepository;
    private final PasswordEncoder passwordEncoder;
    private final JwtService jwtService;
    private final Mapper mapper;
    private final ActivityLogService activityLog;

    /** Public registration. Organizations can both list and request materials. */
    @Transactional
    public AuthResponse register(RegisterRequest req) {
        if (!req.password().equals(req.confirmPassword())) {
            throw new BadRequestException("Passwords do not match");
        }
        Role role;
        try {
            role = Role.valueOf(req.role().trim().toUpperCase());
        } catch (IllegalArgumentException ex) {
            throw new BadRequestException("Account role must be Organization");
        }
        if (role != Role.ORGANIZATION) {
            throw new BadRequestException("Public registration is for Organization accounts only");
        }
        String email = req.email().trim().toLowerCase();
        if (userRepository.existsByEmail(email)) {
            throw new BusinessRuleException("An account with this email already exists");
        }
        User user = createUser(req.fullName().trim(), email, req.password(), req.phone().trim(), role,
                req.organizationName().trim(), req.organizationType().trim());
        activityLog.log(user, "USER_REGISTERED", "USER", user.getId(), "Role " + role);
        return new AuthResponse(jwtService.generateToken(user), mapper.toUserSummary(user));
    }

    /** Also used by the seeder to create the verifier and demo accounts. */
    @Transactional
    public User createUser(String fullName, String email, String rawPassword, String phone, Role role,
                           String organizationName, String organizationType) {
        User user = new User();
        user.setFullName(fullName);
        user.setEmail(email);
        user.setPasswordHash(passwordEncoder.encode(rawPassword));
        user.setPhone(phone);
        user.setRole(role);
        user.setEnabled(true);
        user = userRepository.save(user);

        UserProfile profile = new UserProfile();
        profile.setUser(user);
        profile.setOrganizationName(organizationName);
        profile.setOrganizationType(organizationType);
        profileRepository.save(profile);
        return user;
    }

    @Transactional(readOnly = true)
    public AuthResponse login(LoginRequest req) {
        User user = userRepository.findByEmail(req.email().trim().toLowerCase())
                .orElseThrow(() -> new UnauthorizedException("Invalid email or password"));
        if (!user.isEnabled() || !passwordEncoder.matches(req.password(), user.getPasswordHash())) {
            throw new UnauthorizedException("Invalid email or password");
        }
        return new AuthResponse(jwtService.generateToken(user), mapper.toUserSummary(user));
    }

    @Transactional(readOnly = true)
    public UserSummary me(Long userId) {
        return mapper.toUserSummary(find(userId));
    }

    @Transactional(readOnly = true)
    public ProfileResponse getProfile(Long userId) {
        return toProfile(find(userId));
    }

    @Transactional
    public ProfileResponse updateProfile(Long userId, ProfileUpdateRequest req) {
        User user = find(userId);
        user.setFullName(req.fullName().trim());
        if (req.phone() != null && !req.phone().isBlank()) {
            user.setPhone(req.phone().trim());
        }
        UserProfile profile = profileRepository.findByUserId(userId).orElseGet(() -> {
            UserProfile p = new UserProfile();
            p.setUser(user);
            return p;
        });
        profile.setOrganizationName(req.organizationName());
        profile.setOrganizationType(req.organizationType());
        profile.setAddress(req.address());
        profile.setCity(req.city());
        profile.setAbout(req.about());
        profileRepository.save(profile);
        return toProfile(user);
    }

    private ProfileResponse toProfile(User u) {
        UserProfile p = profileRepository.findByUserId(u.getId()).orElse(null);
        return new ProfileResponse(u.getId(), u.getFullName(), u.getEmail(), u.getPhone(), u.getRole(),
                p == null ? null : p.getOrganizationName(), p == null ? null : p.getOrganizationType(),
                p == null ? null : p.getAddress(), p == null ? null : p.getCity(), p == null ? null : p.getAbout());
    }

    private User find(Long userId) {
        return userRepository.findById(userId).orElseThrow(() -> new ResourceNotFoundException("User not found"));
    }
}
