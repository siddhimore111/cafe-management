package com.ajalkar.cafe.platform.entity;

import jakarta.persistence.*;
import lombok.*;

import java.time.LocalDateTime;
import java.time.ZoneOffset;

@Entity
@Table(name = "login_sessions")
@Getter
@Setter
@NoArgsConstructor
@AllArgsConstructor
@Builder
public class LoginSession {
    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;

    @Column(nullable = false, unique = true, length = 80)
    private String jti;

    @Column(name = "refresh_token_hash", length = 255)
    private String refreshTokenHash;

    @Column(name = "user_id")
    private Long userId;

    @Column(name = "username_attempted", length = 150)
    private String usernameAttempted;

    @Column(name = "user_scope", length = 30)
    private String userScope;

    @Column(name = "ip_address", length = 80)
    private String ipAddress;

    @Column(name = "user_agent", length = 500)
    private String userAgent;

    @Column(name = "login_status", nullable = false, length = 30)
    private String loginStatus; // SUCCESS, FAILED, REVOKED, EXPIRED

    @Column(name = "failure_reason", length = 255)
    private String failureReason;

    @Column(name = "issued_at_utc", nullable = false, updatable = false)
    private LocalDateTime issuedAtUtc;

    @Column(name = "expires_at_utc")
    private LocalDateTime expiresAtUtc;

    @Column(name = "revoked_at_utc")
    private LocalDateTime revokedAtUtc;

    @PrePersist
    protected void onCreate() {
        if (issuedAtUtc == null) issuedAtUtc = LocalDateTime.now(ZoneOffset.UTC);
    }
}
