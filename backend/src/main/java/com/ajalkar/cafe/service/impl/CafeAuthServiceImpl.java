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

import java.util.ArrayList;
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
    private final com.ajalkar.cafe.repository.CafeBusinessRepository businessRepository;
    private final com.ajalkar.cafe.repository.CafeBranchRepository branchRepository;
    private final com.ajalkar.cafe.repository.CafeTableRepository tableRepository;
    private final PasswordEncoder passwordEncoder;
    private final JwtTokenProvider jwtTokenProvider;

    @org.springframework.beans.factory.annotation.Autowired(required = false)
    private com.ajalkar.cafe.platform.service.PlatformProvisioningService platformProvisioningService;

    @org.springframework.beans.factory.annotation.Autowired(required = false)
    private com.ajalkar.cafe.platform.service.SuperAdminAuthService superAdminAuthService;

    @org.springframework.beans.factory.annotation.Autowired(required = false)
    private com.ajalkar.cafe.service.CafeRealTimeSyncService realTimeSyncService;

    @org.springframework.beans.factory.annotation.Autowired(required = false)
    private jakarta.servlet.http.HttpServletRequest httpServletRequest;

    private static final Pattern BCRYPT_PATTERN = Pattern.compile("^\\$2[aby]?\\$\\d{2}\\$[./0-9A-Za-z]{53}$");

    @Override
    @Transactional(noRollbackFor = {
            IllegalArgumentException.class,
            org.springframework.security.access.AccessDeniedException.class,
            org.springframework.web.server.ResponseStatusException.class
    })
    public LoginResponseDto login(LoginRequestDto request) {
        if (request.getUsername() == null || request.getUsername().isBlank()) {
            throw new IllegalArgumentException("Username, email, or mobile number is required");
        }
        if (request.getPassword() == null || request.getPassword().isBlank()) {
            throw new IllegalArgumentException("Password is required");
        }

        String rawIdentifier = request.getUsername().trim();
        String cleanPhone = rawIdentifier.replaceAll("[^0-9]", "");
        if (cleanPhone.startsWith("91") && cleanPhone.length() == 12) {
            cleanPhone = cleanPhone.substring(2);
        }
        final String phoneCandidate = cleanPhone.length() == 10 ? cleanPhone : null;

        CafeUser user = userRepository.findByIdentifier(rawIdentifier)
                .or(() -> phoneCandidate != null ? userRepository.findByPhone(phoneCandidate) : java.util.Optional.empty())
                .or(() -> userRepository.findByUsernameIgnoreCase(rawIdentifier))
                .or(() -> userRepository.findByEmailIgnoreCase(rawIdentifier))
                .or(() -> userRepository.findByUsernameOrEmail(rawIdentifier, rawIdentifier))
                .orElse(null);

        if (user == null) {
            throw new IllegalArgumentException("Invalid username or password");
        }

<<<<<<< Updated upstream
        if ("PLATFORM".equalsIgnoreCase(user.getUserScope()) && superAdminAuthService != null) {
            var saReq = new com.ajalkar.cafe.platform.dto.SuperAdminAuthDto.LoginRequest(
                    rawIdentifier, request.getPassword(), request.getTotpCode());
            var saRes = superAdminAuthService.login(saReq, httpServletRequest);
            if (saRes.isRequiresTwoFactor()) {
                return LoginResponseDto.builder().requiresTwoFactor(true).build();
            }
            var profile = saRes.getUser();
            return LoginResponseDto.builder()
                    .token(saRes.getToken())
                    .refreshToken(saRes.getRefreshToken())
                    .tokenType(saRes.getTokenType())
                    .requiresTwoFactor(false)
                    .user(UserDto.builder()
                            .id(profile.getId())
                            .username(profile.getUsername())
                            .email(profile.getEmail())
                            .fullName(profile.getFullName())
                            .phone(profile.getPhone())
                            .active(profile.getActive())
                            .userScope(profile.getUserScope())
                            .userRole(profile.getRole())
                            .roles(List.of(profile.getRole(), "ROLE_" + profile.getRole()))
                            .permissions(profile.getPermissions())
                            .build())
                    .build();
        }

        if (user.getBusinessId() != null) {
            businessRepository.findById(user.getBusinessId()).ifPresent(biz -> {
                if ("SUSPENDED".equalsIgnoreCase(biz.getStatus()) || "ARCHIVED".equalsIgnoreCase(biz.getStatus())) {
                    throw new IllegalArgumentException("Business account '" + biz.getBusinessName() + "' is " + biz.getStatus().toLowerCase() + ". Please contact platform support.");
                }
            });
        }

        String roleUpper = user.getRole() != null ? user.getRole().toUpperCase().trim() : "";
        boolean isCentralOwner = "ADMIN".equals(roleUpper) || "OWNER".equals(roleUpper) || "ADMIN_OWNER".equals(roleUpper)
                || "BUSINESS_OWNER".equals(roleUpper) || "SUPER_ADMIN".equals(roleUpper);
=======
        String roleUpper = user.getRole() != null ? user.getRole().toUpperCase().trim() : "";
        boolean isCentralOwner = "ADMIN".equals(roleUpper) || "OWNER".equals(roleUpper) || "ADMIN_OWNER".equals(roleUpper) || "SUPER_ADMIN".equals(roleUpper);
>>>>>>> Stashed changes
        if (user.getBranchId() != null && !isCentralOwner) {
            branchRepository.findById(user.getBranchId()).ifPresent(branch -> {
                if ("INACTIVE".equalsIgnoreCase(branch.getStatus()) || "SUSPENDED".equalsIgnoreCase(branch.getStatus())) {
                    throw new IllegalArgumentException("Branch outlet '" + branch.getBranchName() + "' is " + branch.getStatus().toLowerCase() + ". Login is not permitted.");
                }
            });
        }

        if (Boolean.FALSE.equals(user.getActive())) {
            throw new IllegalArgumentException("User account is inactive. Please contact administrator.");
        }

        String rawPassword = request.getPassword().trim();
        String storedPassword = user.getPassword();

        boolean matches = false;
        boolean needsMigration = false;

        if (isBcryptHash(storedPassword)) {
            matches = passwordEncoder.matches(rawPassword, storedPassword);
            if (!matches && !rawPassword.equals(request.getPassword())) {
                matches = passwordEncoder.matches(request.getPassword(), storedPassword);
            }
        } else {
            // Legacy plaintext password check with immediate safe migration
            matches = rawPassword.equals(storedPassword) || request.getPassword().equals(storedPassword);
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

        // Clean & resolve username safely: owner name is strictly used as username / user ID
        String rawOwnerName = request.getFullName() != null && !request.getFullName().isBlank()
                ? request.getFullName().trim().replaceAll("\\s+", " ")
                : null;
        String rawUsername = request.getUsername() != null && !request.getUsername().isBlank()
                ? request.getUsername().trim().replaceAll("\\s+", " ")
                : null;

        String baseUsername = rawUsername != null
                ? rawUsername
                : (rawOwnerName != null ? rawOwnerName : rawEmail.split("@")[0].trim());
        if (baseUsername.isBlank()) {
            baseUsername = "Owner";
        }

        String username = baseUsername;
        if (userRepository.findByUsernameIgnoreCase(username).isPresent()) {
            if (userRepository.findByEmailIgnoreCase(rawEmail).isPresent()) {
                throw new IllegalArgumentException("An account with email '" + rawEmail + "' already exists. Please sign in.");
            }
            throw new IllegalArgumentException("Username '" + username + "' is already taken. Please use a unique owner name or sign in.");
        }

        String rawPassword = request.getPassword();
        if (rawPassword == null || rawPassword.trim().length() < 6) {
            throw new IllegalArgumentException("Password must be at least 6 characters long");
        }

        String rawRole = request.getRole() != null && !request.getRole().isBlank()
                ? request.getRole().trim()
                : (request.getUserRole() != null && !request.getUserRole().isBlank() ? request.getUserRole().trim() : null);

        String assignedRole;
        if (rawRole != null) {
            String upper = rawRole.toUpperCase();
            if ("SINGLE_USER".equals(upper) || "SINGLE".equals(upper)) {
                assignedRole = "SINGLE_USER";
            } else if ("ADMIN_OWNER".equals(upper)) {
                assignedRole = "ADMIN_OWNER";
            } else if ("OWNER".equals(upper)) {
                assignedRole = "OWNER";
            } else if ("ADMIN".equals(upper)) {
                assignedRole = "ADMIN";
            } else if ("CAFE_ADMIN".equals(upper)) {
                assignedRole = "CAFE_ADMIN";
            } else if ("BRANCH_ADMIN".equals(upper)) {
                assignedRole = "BRANCH_ADMIN";
            } else {
                assignedRole = upper;
            }
        } else if ("MULTIPLE".equalsIgnoreCase(request.getBusinessType())) {
            assignedRole = "ADMIN_OWNER";
        } else {
            assignedRole = "SINGLE_USER";
        }

        // Provision authoritative Business entity first so SQL Server generates a clean sequential Business ID
        String businessName = request.getBusinessName() != null && !request.getBusinessName().isBlank()
                ? request.getBusinessName().trim()
                : "My Business";
        boolean isMultiBranch = "MULTIPLE".equalsIgnoreCase(request.getBusinessType())
                || "ADMIN_OWNER".equalsIgnoreCase(assignedRole)
                || "OWNER".equalsIgnoreCase(assignedRole)
                || "ADMIN".equalsIgnoreCase(assignedRole);

<<<<<<< Updated upstream
=======
        com.ajalkar.cafe.entity.CafeBusiness savedBusiness = businessRepository.save(
                com.ajalkar.cafe.entity.CafeBusiness.builder()
                        .businessName(businessName)
                        .businessType(isMultiBranch ? "MULTIPLE" : "SINGLE")
                        .status("ACTIVE")
                        .build()
        );
        Long newBusinessId = savedBusiness.getId();

>>>>>>> Stashed changes
        String rawAddress = request.getAddress() != null && !request.getAddress().isBlank()
                ? request.getAddress().trim()
                : "";
        String rawCity = request.getCity() != null && !request.getCity().isBlank()
                ? request.getCity().trim()
                : "Pune";
        String rawState = request.getState() != null && !request.getState().isBlank()
                ? request.getState().trim()
                : "Maharashtra";
<<<<<<< Updated upstream
        String cleanPhone = request.getPhone() != null && !request.getPhone().isBlank()
                ? request.getPhone().trim()
                : "9876543210";

        com.ajalkar.cafe.entity.CafeBusiness savedBusiness = businessRepository.save(
                com.ajalkar.cafe.entity.CafeBusiness.builder()
                        .businessName(businessName)
                        .businessType(isMultiBranch ? "MULTIPLE" : "SINGLE")
                        .ownerName(rawOwnerName != null ? rawOwnerName : username)
                        .email(rawEmail)
                        .mobile(cleanPhone)
                        .address(rawAddress)
                        .city(rawCity)
                        .state(rawState)
                        .country("India")
                        .status("ACTIVE")
                        .build()
        );
        Long newBusinessId = savedBusiness.getId();
=======
>>>>>>> Stashed changes

        // Provision initial fresh HQ branch for this new business under newBusinessId
        com.ajalkar.cafe.entity.CafeBranch initialBranch = com.ajalkar.cafe.entity.CafeBranch.builder()
                .businessId(newBusinessId)
                .branchName(isMultiBranch ? businessName + " (HQ)" : businessName)
                .branchCode("HQ-01")
                .address(rawAddress)
                .city(rawCity)
                .state(rawState)
<<<<<<< Updated upstream
                .phone(cleanPhone)
                .managerName(rawOwnerName != null ? rawOwnerName : "General Manager")
                .status("ACTIVE")
                .adminUsername(username)
                .adminPassword(null)
=======
                .phone(request.getPhone() != null && !request.getPhone().isBlank() ? request.getPhone().trim() : "9876543210")
                .managerName(rawOwnerName != null ? rawOwnerName : "General Manager")
                .status("ACTIVE")
                .adminUsername(username)
                .adminPassword(rawPassword.trim())
>>>>>>> Stashed changes
                .build();
        com.ajalkar.cafe.entity.CafeBranch savedBranch = branchRepository.save(initialBranch);

        CafeUser newUser = CafeUser.builder()
                .businessId(newBusinessId)
                .branchId(savedBranch.getId())
                .username(username)
                .password(passwordEncoder.encode(rawPassword.trim()))
                .fullName(rawOwnerName != null ? rawOwnerName : username)
                .email(rawEmail)
                .phone(request.getPhone())
                .role(assignedRole)
                .active(true)
                .build();

        CafeUser saved = userRepository.save(newUser);

        savedBusiness.setOwnerUserId(saved.getId());
        businessRepository.save(savedBusiness);

        // Initialize clean cafe settings for the new business (idempotent if existing)
        CafeSetting newSetting = settingRepository.findByBusinessId(newBusinessId)
                .orElseGet(() -> CafeSetting.builder().businessId(newBusinessId).build());
        newSetting.setRestaurantName(businessName);
        newSetting.setTradeName(businessName);
        newSetting.setOwnerName(rawOwnerName != null ? rawOwnerName : "Admin");
        newSetting.setEmail(rawEmail);
        newSetting.setPhone(request.getPhone() != null ? request.getPhone().trim() : "9876543210");
        newSetting.setAddress(rawAddress);
        newSetting.setState(rawState);
        newSetting.setCurrency("INR (₹)");
        if (newSetting.getGstNumber() == null || newSetting.getGstNumber().isBlank()) {
            newSetting.setGstNumber("27ABCDE1234F1Z5");
<<<<<<< Updated upstream
        }
        settingRepository.save(newSetting);

        if (platformProvisioningService != null) {
            platformProvisioningService.provisionOnSelfRegistration(
                    savedBusiness, savedBranch, saved, rawEmail, request.getPhone(), newSetting.getGstNumber());
        }

        if (realTimeSyncService != null) {
            realTimeSyncService.publishAfterCommit(RealTimeEventDto.builder()
                    .eventType("BUSINESS_REGISTERED")
                    .businessId(newBusinessId)
                    .branchId(savedBranch.getId())
                    .branchName(savedBranch.getBranchName())
                    .entityId(String.valueOf(newBusinessId))
                    .action("CREATE")
                    .timestamp(System.currentTimeMillis())
                    .message("New business registered: " + businessName)
                    .payload(java.util.Map.of(
                            "businessId", newBusinessId,
                            "businessName", businessName,
                            "ownerName", rawOwnerName != null ? rawOwnerName : username,
                            "email", rawEmail
                    ))
                    .build());
=======
>>>>>>> Stashed changes
        }
        settingRepository.save(newSetting);

        return buildAuthResponse(saved);
    }

    @Override
    @Transactional(readOnly = true)
    public List<UserDto> getUsers(Long businessId) {
        Long bId = com.ajalkar.cafe.security.SecurityUtils.validateAndGetBusinessId(businessId);
        Long effBranchId = com.ajalkar.cafe.security.SecurityUtils.resolveEffectiveBranchId(null);
        return userRepository.findByBusinessId(bId).stream()
                .filter(u -> effBranchId == null || effBranchId.equals(u.getBranchId()))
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

        com.ajalkar.cafe.entity.CafeBusiness bizEntity = user.getBusinessId() != null
                ? businessRepository.findById(user.getBusinessId()).orElse(null)
                : null;

        String businessName = (bizEntity != null && bizEntity.getBusinessName() != null && !bizEntity.getBusinessName().isBlank())
                ? bizEntity.getBusinessName()
                : (settings != null && settings.getRestaurantName() != null
                        ? settings.getRestaurantName()
                        : "AJALKAR Cafe & Bistro");

        UserDto userDto = toUserDto(user);
        userDto.setBusinessName(businessName);

        boolean isOwnerOrMulti = "OWNER".equalsIgnoreCase(user.getRole()) ||
                                "ADMIN".equalsIgnoreCase(user.getRole()) ||
                                "ADMIN_OWNER".equalsIgnoreCase(user.getRole()) ||
                                "ADMIN_OWNER".equalsIgnoreCase(userDto.getUserRole());
        String resolvedBizType = bizEntity != null && bizEntity.getBusinessType() != null
                ? bizEntity.getBusinessType()
                : (isOwnerOrMulti ? "MULTIPLE" : "SINGLE");

        BusinessDto businessDto = BusinessDto.builder()
                .id(user.getBusinessId())
                .name(businessName)
                .code("AJ-" + user.getBusinessId())
                .industryType("CAFE")
                .businessType(resolvedBizType)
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
        List<String> userRoles = new ArrayList<>();
        String resolvedUserRole = "SINGLE_USER";
        if (user.getRole() != null) {
            String roleUpper = user.getRole().toUpperCase().trim();
            userRoles.add(user.getRole());
            if ("OWNER".equalsIgnoreCase(roleUpper) || "ADMIN".equalsIgnoreCase(roleUpper) || "ADMIN_OWNER".equalsIgnoreCase(roleUpper)) {
                userRoles.add("ROLE_OWNER");
                userRoles.add("ROLE_ADMIN");
                userRoles.add("ROLE_ADMIN_OWNER");
                userRoles.add("ADMIN_OWNER");
                userRoles.add("ADMIN");
                resolvedUserRole = "ADMIN_OWNER";
            } else if ("SINGLE_USER".equalsIgnoreCase(roleUpper) || "USER".equalsIgnoreCase(roleUpper) || "CAFE_ADMIN".equalsIgnoreCase(roleUpper)) {
                userRoles.add("ROLE_USER");
                userRoles.add("USER");
                userRoles.add("SINGLE_USER");
                resolvedUserRole = "SINGLE_USER";
            } else {
                userRoles.add("ROLE_" + roleUpper);
                resolvedUserRole = roleUpper;
            }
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
                .roles(userRoles)
                .userRole(resolvedUserRole)
                .build();
    }
}
