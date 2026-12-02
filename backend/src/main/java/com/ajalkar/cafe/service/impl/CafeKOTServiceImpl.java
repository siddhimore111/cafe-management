package com.ajalkar.cafe.service.impl;

import com.ajalkar.cafe.entity.CafeKOT;
import com.ajalkar.cafe.entity.CafeOrder;
import com.ajalkar.cafe.entity.CafeOrderItem;
import com.ajalkar.cafe.entity.enums.KotStatus;
import com.ajalkar.cafe.entity.enums.OrderItemStatus;
import com.ajalkar.cafe.exception.ResourceNotFoundException;
import com.ajalkar.cafe.repository.CafeKOTRepository;
import com.ajalkar.cafe.repository.CafeOrderRepository;
import com.ajalkar.cafe.security.SecurityUtils;
import com.ajalkar.cafe.service.CafeKOTService;
import lombok.RequiredArgsConstructor;
import org.springframework.security.access.AccessDeniedException;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.time.LocalDateTime;
import java.util.List;
import java.util.stream.Collectors;

@Service
@RequiredArgsConstructor
public class CafeKOTServiceImpl implements CafeKOTService {

    private final CafeKOTRepository kotRepository;
    private final CafeOrderRepository orderRepository;

    @org.springframework.beans.factory.annotation.Autowired(required = false)
    private com.ajalkar.cafe.service.CafeRealTimeSyncService realTimeSyncService;

    @org.springframework.beans.factory.annotation.Autowired(required = false)
    private com.ajalkar.cafe.repository.CafeBranchRepository branchRepository;

    @Override
    @Transactional(readOnly = true)
    public CafeKOT getKOTById(String id) {
        CafeKOT kot = kotRepository.findById(id).orElseThrow(() -> new ResourceNotFoundException("KOT not found"));
        SecurityUtils.validateBusinessAndBranchAccess(kot.getBusinessId(), kot.getBranchId());
        if (kot.getItems() != null) kot.getItems().size();
        return kot;
    }

    @Override
    @Transactional(readOnly = true)
    public List<CafeKOT> getAllKOTs(String station, String status) {
        return getAllKOTs(null, station, status);
    }

    @Override
    @Transactional(readOnly = true)
    public List<CafeKOT> getAllKOTs(Long businessId, String station, String status) {
        Long bId = SecurityUtils.validateAndGetBusinessId(businessId);
        Long effBranchId = SecurityUtils.resolveEffectiveBranchId(null);
        List<CafeKOT> kots = effBranchId != null
                ? kotRepository.findByBusinessIdAndBranchId(bId, effBranchId)
                : kotRepository.findByBusinessId(bId);
        if (station != null && !station.equalsIgnoreCase("ALL")) {
            kots = kots.stream().filter(k -> station.equalsIgnoreCase(k.getStation())).collect(Collectors.toList());
        }
        if (status != null && !status.equalsIgnoreCase("ALL")) {
            kots = kots.stream().filter(k -> status.equalsIgnoreCase(k.getStatus().name())).collect(Collectors.toList());
        } else if (status == null) {
            // Default active kitchen view: exclude already SERVED or CANCELLED tickets
            kots = kots.stream()
                    .filter(k -> k.getStatus() != KotStatus.SERVED && k.getStatus() != KotStatus.CANCELLED)
                    .collect(Collectors.toList());
        }
        kots.forEach(k -> {
            if (k.getItems() != null) k.getItems().size();
        });
        return kots;
    }

    @Override
    @Transactional
    public CafeKOT updateKOTStatus(String id, String status) {
        CafeKOT kot = getKOTById(id);
        KotStatus newStatus = KotStatus.valueOf(status.toUpperCase());
        KotStatus oldStatus = kot.getStatus();

        if (oldStatus == KotStatus.SERVED && newStatus != KotStatus.SERVED) {
            throw new IllegalArgumentException("Cannot change status from SERVED");
        }
        if (oldStatus == KotStatus.CANCELLED && newStatus != KotStatus.CANCELLED) {
            throw new IllegalArgumentException("Cannot change status from CANCELLED");
        }
        
        kot.setStatus(newStatus);
        if (newStatus == KotStatus.READY || newStatus == KotStatus.SERVED) {
            if (kot.getServedAt() == null) {
                kot.setServedAt(LocalDateTime.now());
            }
        }
        CafeKOT saved = kotRepository.save(kot);

        // Synchronize linked order items status
        CafeOrder linkedOrder = null;
        if (kot.getOrderId() != null) {
            CafeOrder order = orderRepository.findById(kot.getOrderId()).orElse(null);
            if (order != null && order.getItems() != null) {
                OrderItemStatus ois;
                try {
                    ois = OrderItemStatus.valueOf(newStatus.name());
                } catch (Exception e) {
                    ois = OrderItemStatus.PENDING;
                }
                for (CafeOrderItem oi : order.getItems()) {
                    if (kot.getId().equals(oi.getKotId())) {
                        oi.setStatus(ois);
                    }
                }
                linkedOrder = orderRepository.save(order);
            }
        }

        if (saved.getItems() != null) saved.getItems().size();
        if (realTimeSyncService != null) {
            try {
                Long bId = saved.getBranchId();
                String branchName = (bId != null && branchRepository != null)
                        ? branchRepository.findByIdAndBusinessId(bId, saved.getBusinessId()).map(com.ajalkar.cafe.entity.CafeBranch::getBranchName).orElse("Branch #" + bId)
                        : "Main Branch (HQ)";
                realTimeSyncService.publishEvent(com.ajalkar.cafe.dto.RealTimeEventDto.builder()
                        .eventType("KOT_UPDATED")
                        .businessId(saved.getBusinessId())
                        .branchId(bId)
                        .branchName(branchName)
                        .entityId(saved.getKotNumber() != null ? saved.getKotNumber() : String.valueOf(saved.getId()))
                        .action("UPDATE")
                        .timestamp(System.currentTimeMillis())
                        .message("KOT " + saved.getKotNumber() + " updated to " + saved.getStatus())
                        .payload(com.ajalkar.cafe.util.CafeMapper.mapToKOTDto(saved))
                        .build());
                if (linkedOrder != null) {
                    if (linkedOrder.getItems() != null) linkedOrder.getItems().size();
                    realTimeSyncService.publishEvent(com.ajalkar.cafe.dto.RealTimeEventDto.builder()
                            .eventType("ORDER_UPDATED")
                            .businessId(linkedOrder.getBusinessId())
                            .branchId(linkedOrder.getBranchId() != null ? linkedOrder.getBranchId() : bId)
                            .branchName(branchName)
                            .entityId(String.valueOf(linkedOrder.getId()))
                            .action("UPDATE")
                            .timestamp(System.currentTimeMillis())
                            .message("Order " + linkedOrder.getOrderNumber() + " KOT " + saved.getStatus())
                            .payload(com.ajalkar.cafe.util.CafeMapper.mapToOrderDto(linkedOrder))
                            .build());
                }
            } catch (Exception ignored) {}
        }
        return saved;
    }
}
