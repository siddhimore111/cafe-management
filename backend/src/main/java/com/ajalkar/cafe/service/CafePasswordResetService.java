package com.ajalkar.cafe.service;

import com.ajalkar.cafe.dto.ApiResponse;
import com.ajalkar.cafe.dto.ForgotPasswordRequestDto;
import com.ajalkar.cafe.dto.ResetPasswordWithOtpRequestDto;
import com.ajalkar.cafe.dto.VerifyOtpRequestDto;
import com.ajalkar.cafe.entity.CafeBranch;
import com.ajalkar.cafe.entity.CafeUser;
import com.ajalkar.cafe.repository.CafeBranchRepository;
import com.ajalkar.cafe.repository.CafeUserRepository;
import lombok.Builder;
import lombok.Data;
import lombok.RequiredArgsConstructor;
import lombok.extern.slf4j.Slf4j;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.security.SecureRandom;
import java.util.Map;
import java.util.Optional;
import java.util.concurrent.ConcurrentHashMap;

@Slf4j
@Service
@RequiredArgsConstructor
public class CafePasswordResetService {

    private final CafeUserRepository userRepository;
    private final CafeBranchRepository branchRepository;
    private final PasswordEncoder passwordEncoder;
    private final CafeEmailService emailService;

    private static final long OTP_VALIDITY_MS = 10 * 60 * 1000L; // 10 minutes
    private final SecureRandom random = new SecureRandom();

    @Data
    @Builder
    private static class ResetEntry {
        private Long userId;
        private String email;
        private String username;
        private String otp;
        private long expiresAt;
    }

    // Keyed by normalized identifier (lowercase email or username)
    private final Map<String, ResetEntry> resetStore = new ConcurrentHashMap<>();

    private String normalizeKey(String raw) {
        if (raw == null) return "";
        String trimmed = raw.trim().toLowerCase();
        String digits = trimmed.replaceAll("[^0-9]", "");
        if (digits.startsWith("91") && digits.length() == 12) {
            digits = digits.substring(2);
        }
        if (digits.length() == 10 && !trimmed.contains("@")) {
            return digits;
        }
        return trimmed;
    }

    private Optional<CafeUser> findUserByIdentifier(String rawIdentifier) {
        if (rawIdentifier == null || rawIdentifier.isBlank()) return Optional.empty();
        String trimmed = rawIdentifier.trim();
        String cleanPhone = trimmed.replaceAll("[^0-9]", "");
        if (cleanPhone.startsWith("91") && cleanPhone.length() == 12) {
            cleanPhone = cleanPhone.substring(2);
        }
        final String phoneCandidate = cleanPhone.length() == 10 ? cleanPhone : null;

        return userRepository.findByIdentifier(trimmed)
                .or(() -> phoneCandidate != null ? userRepository.findByPhone(phoneCandidate) : Optional.empty())
                .or(() -> userRepository.findByUsernameIgnoreCase(trimmed))
                .or(() -> userRepository.findByEmailIgnoreCase(trimmed))
                .or(() -> userRepository.findByUsernameOrEmail(trimmed, trimmed));
    }

    private String maskEmail(String email) {
        if (email == null || !email.contains("@")) return "registered email";
        String[] parts = email.split("@");
        String name = parts[0];
        String domain = parts[1];
        if (name.length() <= 2) {
            return name.charAt(0) + "***@" + domain;
        }
        return name.substring(0, 2) + "****" + name.charAt(name.length() - 1) + "@" + domain;
    }

    public ApiResponse<Map<String, Object>> sendOtp(ForgotPasswordRequestDto request) {
        String rawInput = request.getEmailOrUsername();
        if (rawInput == null || rawInput.trim().isBlank()) {
            throw new IllegalArgumentException("Please provide your registered email address.");
        }

        String email = rawInput.trim().toLowerCase();
        if (!email.contains("@") || !email.matches("^[A-Za-z0-9._%+-]+@[A-Za-z0-9.-]+\\.[A-Za-z]{2,}$")) {
            throw new IllegalArgumentException("Only registered email addresses are accepted for password reset. Mobile numbers and usernames cannot be used.");
        }

        CafeUser user = userRepository.findByEmailIgnoreCase(email)
                .orElseThrow(() -> new IllegalArgumentException("No registered account found with email '" + email + "'."));

        String userEmail = user.getEmail();
        if (userEmail == null || userEmail.isBlank() || !userEmail.contains("@")) {
            throw new IllegalArgumentException("User account does not have a valid registered email address. Please contact administrator.");
        }

        // Generate 6-digit numeric OTP
        int code = 100000 + random.nextInt(900000);
        String otp = String.valueOf(code);
        long expiresAt = System.currentTimeMillis() + OTP_VALIDITY_MS;

        ResetEntry entry = ResetEntry.builder()
                .userId(user.getId())
                .email(userEmail.toLowerCase().trim())
                .username(user.getUsername())
                .otp(otp)
                .expiresAt(expiresAt)
                .build();

        // Index strictly under normalized email
        resetStore.put(normalizeKey(userEmail), entry);
        resetStore.put(normalizeKey(email), entry);

        // Dispatch OTP email
        emailService.sendOtpEmail(userEmail, otp, user.getFullName() != null ? user.getFullName() : user.getUsername());

        Map<String, Object> data = Map.of(
                "maskedEmail", maskEmail(userEmail),
                "expiresInSeconds", OTP_VALIDITY_MS / 1000,
                "targetIdentifier", user.getUsername()
        );

        return ApiResponse.ok("Verification OTP has been sent to " + maskEmail(userEmail), data);
    }

    public ApiResponse<String> verifyOtp(VerifyOtpRequestDto request) {
        String key = normalizeKey(request.getEmailOrUsername());
        ResetEntry entry = resetStore.get(key);

        if (entry == null) {
            throw new IllegalArgumentException("No pending password reset request found. Please request a new OTP.");
        }

        if (System.currentTimeMillis() > entry.getExpiresAt()) {
            resetStore.remove(key);
            throw new IllegalArgumentException("OTP has expired. Please request a new one.");
        }

        if (!entry.getOtp().equals(request.getOtp().trim())) {
            throw new IllegalArgumentException("Invalid OTP code. Please check and try again.");
        }

        return ApiResponse.ok("OTP verified successfully.", "VERIFIED");
    }

    @Transactional
    public ApiResponse<String> resetPassword(ResetPasswordWithOtpRequestDto request) {
        String key = normalizeKey(request.getEmailOrUsername());
        ResetEntry entry = resetStore.get(key);

        if (entry == null) {
            throw new IllegalArgumentException("No pending password reset request found. Please request a new OTP.");
        }

        if (System.currentTimeMillis() > entry.getExpiresAt()) {
            resetStore.remove(key);
            throw new IllegalArgumentException("OTP has expired. Please request a new one.");
        }

        if (!entry.getOtp().equals(request.getOtp().trim())) {
            throw new IllegalArgumentException("Invalid OTP code. Please check and try again.");
        }

        String newPassword = request.getNewPassword() != null ? request.getNewPassword() : "";
        if (newPassword.isBlank()) {
            throw new IllegalArgumentException("New password is required.");
        }
        if (newPassword.length() < 8) {
            throw new IllegalArgumentException("New password must be at least 8 characters long.");
        }
        if (newPassword.length() > 64) {
            throw new IllegalArgumentException("New password cannot exceed 64 characters.");
        }
        if (newPassword.contains(" ")) {
            throw new IllegalArgumentException("Password cannot contain spaces.");
        }
        if (!newPassword.matches(".*[A-Z].*")) {
            throw new IllegalArgumentException("Password must contain at least one uppercase letter (A-Z).");
        }
        if (!newPassword.matches(".*[a-z].*")) {
            throw new IllegalArgumentException("Password must contain at least one lowercase letter (a-z).");
        }
        if (!newPassword.matches(".*[0-9].*")) {
            throw new IllegalArgumentException("Password must contain at least one numeric digit (0-9).");
        }
        if (!newPassword.matches(".*[!@#$%^&*()_+\\-=\\[\\]{};':\"\\\\|,.<>/?].*")) {
            throw new IllegalArgumentException("Password must contain at least one special symbol (!@#$%^&* etc.).");
        }

        CafeUser user = userRepository.findById(entry.getUserId())
                .orElseThrow(() -> new IllegalArgumentException("User account could not be found."));

        user.setPassword(passwordEncoder.encode(newPassword));
        userRepository.save(user);

        // If user is a branch admin or manager, keep branch adminPassword in sync
        if (user.getBranchId() != null) {
            branchRepository.findById(user.getBranchId()).ifPresent(b -> {
                b.setAdminPassword(newPassword);
                branchRepository.save(b);
            });
        }

        // Clean up reset token store
        resetStore.remove(key);
        if (entry.getEmail() != null) resetStore.remove(normalizeKey(entry.getEmail()));
        if (entry.getUsername() != null) resetStore.remove(normalizeKey(entry.getUsername()));

        log.info("[PASSWORD RESET SUCCESS] Successfully reset password for user '{}' (ID: {})", user.getUsername(), user.getId());
        return ApiResponse.ok("Password reset successfully. You can now log in with your new password.", "SUCCESS");
    }
}
