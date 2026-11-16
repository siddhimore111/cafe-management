package com.ajalkar.cafe.repository;

import com.ajalkar.cafe.entity.CafeExpense;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.stereotype.Repository;

import java.time.LocalDate;
import java.util.List;
import java.util.Optional;

@Repository
public interface CafeExpenseRepository extends JpaRepository<CafeExpense, Long> {
    List<CafeExpense> findByBusinessId(Long businessId);
    List<CafeExpense> findByBusinessIdAndBranchId(Long businessId, Long branchId);
    List<CafeExpense> findByBusinessIdAndExpenseDateBetween(Long businessId, LocalDate startDate, LocalDate endDate);
    List<CafeExpense> findByBusinessIdAndBranchIdAndExpenseDateBetween(Long businessId, Long branchId, LocalDate startDate, LocalDate endDate);
    Optional<CafeExpense> findByIdAndBusinessId(Long id, Long businessId);
    long countByBusinessId(Long businessId);
}
