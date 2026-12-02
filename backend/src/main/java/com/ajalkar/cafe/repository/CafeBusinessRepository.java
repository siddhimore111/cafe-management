package com.ajalkar.cafe.repository;

import com.ajalkar.cafe.entity.CafeBusiness;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.stereotype.Repository;

@Repository
public interface CafeBusinessRepository extends JpaRepository<CafeBusiness, Long> {
}
