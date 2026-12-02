package com.ajalkar.cafe.repository;

import com.ajalkar.cafe.entity.CafeKOT;
import com.ajalkar.cafe.entity.enums.KotStatus;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.stereotype.Repository;

import java.util.List;
import java.util.Optional;

@Repository
public interface CafeKOTRepository extends JpaRepository<CafeKOT, String> {
    List<CafeKOT> findByOrderId(Long orderId);
    List<CafeKOT> findByOrderIdAndBusinessId(Long orderId, Long businessId);
    Optional<CafeKOT> findByKotNumber(String kotNumber);
    Optional<CafeKOT> findByKotNumberAndBusinessId(String kotNumber, Long businessId);
    Optional<CafeKOT> findByIdAndBusinessId(String id, Long businessId);
    List<CafeKOT> findByBusinessId(Long businessId);
    List<CafeKOT> findByBusinessIdAndBranchId(Long businessId, Long branchId);
    List<CafeKOT> findByBusinessIdAndStatus(Long businessId, KotStatus status);
    List<CafeKOT> findByBusinessIdAndStation(Long businessId, String station);
    List<CafeKOT> findByBusinessIdAndStationAndStatus(Long businessId, String station, KotStatus status);
}
