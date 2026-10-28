package com.ajalkar.cafe.repository;

import com.ajalkar.cafe.entity.CafeMenuItem;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.stereotype.Repository;

import java.util.List;
import java.util.Optional;

@Repository
public interface CafeMenuItemRepository extends JpaRepository<CafeMenuItem, Long> {
    List<CafeMenuItem> findByBusinessId(Long businessId);
    List<CafeMenuItem> findByBusinessIdAndCategoryNameIgnoreCase(Long businessId, String categoryName);
    Optional<CafeMenuItem> findByIdAndBusinessId(Long id, Long businessId);
}
