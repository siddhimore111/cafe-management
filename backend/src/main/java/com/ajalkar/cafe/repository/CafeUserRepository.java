package com.ajalkar.cafe.repository;

import com.ajalkar.cafe.entity.CafeUser;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;
import org.springframework.stereotype.Repository;

import java.util.List;
import java.util.Optional;

@Repository
public interface CafeUserRepository extends JpaRepository<CafeUser, Long> {
    Optional<CafeUser> findByUsername(String username);
    Optional<CafeUser> findByUsernameIgnoreCase(String username);
    Optional<CafeUser> findByEmailIgnoreCase(String email);
    Optional<CafeUser> findByPhone(String phone);
    Optional<CafeUser> findByUsernameOrEmail(String username, String email);

    @Query("SELECT u FROM CafeUser u WHERE LOWER(u.username) = LOWER(:identifier) OR LOWER(u.email) = LOWER(:identifier) OR u.phone = :identifier")
    Optional<CafeUser> findByIdentifier(@Param("identifier") String identifier);

    List<CafeUser> findByBusinessId(Long businessId);
}
