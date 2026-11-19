package com.ajalkar.cafe.service.impl;

import com.ajalkar.cafe.dto.*;
import com.ajalkar.cafe.entity.CafeSetting;
import com.ajalkar.cafe.entity.CafeUser;
import com.ajalkar.cafe.repository.CafeUserRepository;
import com.ajalkar.cafe.security.JwtTokenProvider;
import com.ajalkar.cafe.service.CafeAuthService;
import com.ajalkar.cafe.service.CafeSettingService;
import lombok.RequiredArgsConstructor;
import lombok.extern.slf4j.Slf4j;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.util.Collections;
import java.util.List;
import java.util.regex.Pattern;

@Service
@RequiredArgsConstructor
@Slf4j
public class CafeAuthServiceImpl implements CafeAuthService {

    private final CafeUserRepository userRepository;
    private final CafeSettingService settingService;
    private final com.ajalkar.cafe.repository.CafeSettingRepository settingRepository;
    private final com.ajalkar.cafe.repository.CafeBranchRepository branchRepository;
    private final PasswordEncoder passwordEncoder;
    private final JwtTokenProvider jwtTokenProvider;

    private static final Pattern BCRYPT_PATTERN = Pattern.compile("^\\$2[aby]?\\$\\d{2}\\$[./0-9A-Za-z]{53}$");

    @Override
    @Transactional
    public LoginResponseDto login(LoginRequestDto request) {
        String identifier = request.getUsername().trim();
        CafeUser user = userRepository.findByUsernameOrEmail(identifier, identifier)
                .or(() -> userRepository.findByUsername(identifier))
                .orElse(null);

        if (user == null) {
            throw new IllegalArgumentException("Invalid username or password");
        }

        if (user.getBranchId() != null && !"admin".equalsIgnoreCase(user.getUsername()) && !"owner".equalsIgnoreCase(user.getUsername())) {
            branchRepository.findById(user.getBranchId()).ifPresent(branch -> {
                if ("INACTIVE".equalsIgnoreCase(branch.getStatus())) {
                    throw new IllegalArgumentException("Branch outlet '" + branch.getBranchName() + "' has been deactivated by administration. Login is not permitted.");
                }
            });
        }

        if (Boolean.FALSE.equals(user.getActive())) {
            throw new IllegalArgumentException("User account is inactive. Please contact administrator.");
        }

        String rawPassword = request.getPassword();
        String storedPassword = user.getPassword();

        boolean matches = false;
        boolean needsMigration = false;

        if (isBcryptHash(storedPassword)) {
            matches = passwordEncoder.matches(rawPassword, storedPassword);
        } else {
            // Legacy plaintext password check with immediate safe migration
            matches = rawPassword.equals(storedPassword);
            needsMigration = matches;
        }

        if (!matches) {
            throw new IllegalArgumentException("Invalid username or password");
        }

        if (needsMigration) {
            log.info("Migrating legacy password for user '{}' to BCrypt hash", user.getUsername());
            user.setPassword(passwordEncoder.encode(rawPassword));
            user = userRepository.save(user);
        }

        return buildAuthResponse(user);
    }

    @Override
    @Transactional
    public LoginResponseDto register(RegisterUserRequestDto request) {
        String rawEmail = request.getEmail() != null ? request.getEmail().trim().toLowerCase() : "";
        if (rawEmail.isBlank()) {
            throw new IllegalArgumentException("Email is required for registration");
        }

        // Check if an account with this email or username already exists
        if (userRepository.findByUsernameOrEmail(rawEmail, rawEmail).isPresent()) {
            throw new IllegalArgumentException("An account with email '" + rawEmail + "' already exists. Please sign in.");
        }

        // Clean & resolve username safely
        String baseUsername = request.getUsername() != null && !request.getUsername().isBlank()
                ? request.getUsername().trim().toLowerCase().replaceAll("[^a-z0-9_]", "")
                : rawEmail.split("@")[0].replaceAll("[^a-z0-9_]", "");
        if (baseUsername.isBlank()) {
            baseUsername = "user";
        }

        String username = baseUsername;
        if (request.getUsername() != null && !request.getUsername().isBlank()) {
            if (userRepository.findByUsername(username).isPresent()) {
                throw new IllegalArgumentException("Username '" + username + "' is already taken");
            }
        } else {
            // Auto-resolve collisions if auto-generated from email
            int suffix = 1;
            while (userRepository.findByUsername(username).isPresent()) {
                username = baseUsername + suffix;
                suffix++;
            }
        }

        String rawPassword = request.getPassword();
        if (rawPassword == null || rawPassword.trim().length() < 6) {
            throw new IllegalArgumentException("Password must be at least 6 characters long");
        }

        CafeUser newUser = CafeUser.builder()
                .businessId(1L)
                .username(username)
                .password(passwordEncoder.encode(rawPassword.trim()))
                .fullName(request.getFullName())
                .email(rawEmail)
                .phone(request.getPhone())
                .role("ADMIN")
                .active(true)
                .build();

        CafeUser saved = userRepository.save(newUser);

        // Synchronize cafe settings with registered business name & details if provided
        if (request.getBusinessName() != null && !request.getBusinessName().isBlank()) {
            try {
                settingRepository.findByBusinessId(1L).ifPresent(setting -> {
                    setting.setRestaurantName(request.getBusinessName().trim());
                    setting.setTradeName(request.getBusinessName().trim());
                    if (request.getPhone() != null && !request.getPhone().isBlank()) {
                        setting.setPhone(request.getPhone().trim());
                    }
                    if (request.getFullName() != null && !request.getFullName().isBlank()) {
                        setting.setOwnerName(request.getFullName().trim());
                    }
                    setting.setEmail(rawEmail);
                    settingRepository.save(setting);
                });
            } catch (Exception ex) {
                log.warn("Non-fatal: could not update initial cafe settings for registered business: {}", ex.getMessage());
            }
        }

        return buildAuthResponse(saved);
    }

    @Override
    @Transactional(readOnly = true)
    public List<UserDto> getUsers(Long businessId) {
        Long bId = businessId != null ? businessId : 1L;
        return userRepository.findByBusinessId(bId).stream()
                .map(this::toUserDto)
                .toList();
    }

    private boolean isBcryptHash(String password) {
        if (password == null || password.length() != 60) {
            return false;
        }
        return BCRYPT_PATTERN.matcher(password).matches();
    }

    private LoginResponseDto buildAuthResponse(CafeUser user) {
        CafeSetting settings = null;
        try {
            settings = settingService.getSettings(user.getBusinessId());
        } catch (Exception ignored) {}

        String businessName = settings != null && settings.getRestaurantName() != null
                ? settings.getRestaurantName()
                : "AJALKAR Cafe & Bistro";

        UserDto userDto = toUserDto(user);
        userDto.setBusinessName(businessName);

        BusinessDto businessDto = BusinessDto.builder()
                .id(user.getBusinessId())
                .name(businessName)
                .code("AJ-" + user.getBusinessId())
                .industryType("CAFE")
                .ownerName(settings != null ? settings.getOwnerName() : "Admin")
                .contactEmail(settings != null ? settings.getEmail() : "cafe@ajalkar.com")
                .phone(settings != null ? settings.getPhone() : "9876543210")
                .address(settings != null ? settings.getAddress() : "Pune")
                .currency(settings != null && settings.getCurrency() != null ? settings.getCurrency() : "INR (₹)")
                .taxNumber(settings != null ? settings.getGstNumber() : "27ABCDE1234F1Z5")
                .active(true)
                .build();

        String token = jwtTokenProvider.generateToken(user);

        return LoginResponseDto.builder()
                .token(token)
                .tokenType("Bearer")
                .user(userDto)
                .business(businessDto)
                .build();
    }

    private UserDto toUserDto(CafeUser user) {
        String branchName = null;
        if (user.getBranchId() != null) {
            branchName = branchRepository.findById(user.getBranchId())
                    .map(b -> b.getBranchName())
                    .orElse(null);
        }
        return UserDto.builder()
                .id(user.getId())
                .businessId(user.getBusinessId())
                .branchId(user.getBranchId())
                .branchName(branchName)
                .username(user.getUsername())
                .email(user.getEmail())
                .fullName(user.getFullName())
                .phone(user.getPhone())
                .active(user.getActive())
                .roles(Collections.singletonList(user.getRole()))
                .build();
    }
}
