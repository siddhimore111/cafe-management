package com.ajalkar.cafe.repository;

import com.ajalkar.cafe.entity.CafeUser;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.stereotype.Repository;

import java.util.List;
import java.util.Optional;

@Repository
public interface CafeUserRepository extends JpaRepository<CafeUser, Long> {
    Optional<CafeUser> findByUsername(String username);
    Optional<CafeUser> findByUsernameOrEmail(String username, String email);
    List<CafeUser> findByBusinessId(Long businessId);
}
