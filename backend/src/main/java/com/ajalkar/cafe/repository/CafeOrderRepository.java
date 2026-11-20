package com.ajalkar.cafe.repository;

import com.ajalkar.cafe.entity.CafeOrder;
import com.ajalkar.cafe.entity.enums.OrderStatus;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.stereotype.Repository;

import java.util.Collection;
import java.util.List;
import java.util.Optional;

@Repository
public interface CafeOrderRepository extends JpaRepository<CafeOrder, Long> {
    List<CafeOrder> findByBusinessId(Long businessId);
    List<CafeOrder> findByBusinessIdAndBranchId(Long businessId, Long branchId);
    Optional<CafeOrder> findByIdAndBusinessId(Long id, Long businessId);
    Optional<CafeOrder> findByOrderNumber(String orderNumber);
    boolean existsByOrderNumber(String orderNumber);
    Optional<CafeOrder> findByOrderNumberAndBusinessId(String orderNumber, Long businessId);
    List<CafeOrder> findByTableId(Long tableId);
    List<CafeOrder> findByTableIdAndBusinessId(Long tableId, Long businessId);
    Optional<CafeOrder> findFirstByTableIdAndStatusNotInAndBusinessId(Long tableId, Collection<OrderStatus> statuses, Long businessId);
}
