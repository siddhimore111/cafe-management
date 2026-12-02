package com.ajalkar.cafe.platform.repository;

import com.ajalkar.cafe.platform.entity.LoginSession;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.Pageable;
import org.springframework.data.jpa.repository.JpaRepository;

import java.util.List;
import java.util.Optional;

public interface LoginSessionRepository extends JpaRepository<LoginSession, Long> {
    Optional<LoginSession> findByJti(String jti);
    Optional<LoginSession> findByRefreshTokenHash(String refreshTokenHash);
    List<LoginSession> findByUserIdAndLoginStatus(Long userId, String loginStatus);
    Page<LoginSession> findByUserIdOrderByIssuedAtUtcDesc(Long userId, Pageable pageable);
    Page<LoginSession> findAllByOrderByIssuedAtUtcDesc(Pageable pageable);
}
