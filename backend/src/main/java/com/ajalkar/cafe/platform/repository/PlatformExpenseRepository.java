package com.ajalkar.cafe.platform.repository;

import com.ajalkar.cafe.platform.entity.PlatformExpense;
import org.springframework.data.jpa.repository.JpaRepository;

import java.time.LocalDate;
import java.util.List;

public interface PlatformExpenseRepository extends JpaRepository<PlatformExpense, Long> {
    List<PlatformExpense> findByExpenseDateBetweenOrderByExpenseDateDesc(LocalDate start, LocalDate end);
    List<PlatformExpense> findAllByOrderByExpenseDateDesc();
}
