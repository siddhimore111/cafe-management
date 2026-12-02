package com.ajalkar.cafe.service.impl;

import com.ajalkar.cafe.dto.CafeDashboardResponseDto;
import com.ajalkar.cafe.dto.CafeKOTResponseDto;
import com.ajalkar.cafe.dto.TopItemDto;
import com.ajalkar.cafe.entity.*;
import com.ajalkar.cafe.entity.enums.KotStatus;
import com.ajalkar.cafe.entity.enums.OrderStatus;
import com.ajalkar.cafe.entity.enums.TableStatus;
import com.ajalkar.cafe.repository.*;
import com.ajalkar.cafe.service.CafeDashboardService;
import com.ajalkar.cafe.util.CafeMapper;
import lombok.RequiredArgsConstructor;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.math.BigDecimal;
import java.time.LocalDate;
import java.time.LocalDateTime;
import java.time.temporal.ChronoUnit;
import java.util.*;
import java.util.stream.Collectors;

@Service
@RequiredArgsConstructor
public class CafeDashboardServiceImpl implements CafeDashboardService {

    private final CafeOrderRepository orderRepository;
    private final CafeTableRepository tableRepository;
    private final CafePaymentRepository paymentRepository;
    private final CafeKOTRepository kotRepository;
    private final CafeMenuItemRepository menuRepository;

    @Override
    @Transactional(readOnly = true)
    public CafeDashboardResponseDto getDashboardMetrics(Long businessId) {
        Long bId = com.ajalkar.cafe.security.SecurityUtils.validateAndGetBusinessId(businessId);
        Long effBranchId = com.ajalkar.cafe.security.SecurityUtils.resolveEffectiveBranchId(null);
        CafeDashboardResponseDto dto = new CafeDashboardResponseDto();
        
        // Revenue today
        List<CafePayment> allPayments = effBranchId != null
                ? paymentRepository.findByBusinessIdAndBranchId(bId, effBranchId)
                : paymentRepository.findByBusinessId(bId);
        LocalDate today = LocalDate.now();
        BigDecimal todayRevenue = allPayments.stream()
                .filter(p -> "SUCCESS".equalsIgnoreCase(p.getStatus()))
                .filter(p -> {
                    LocalDateTime dt = p.getCompletedAt() != null ? p.getCompletedAt() : p.getCreatedAt();
                    return dt != null && dt.toLocalDate().equals(today);
                })
                .map(CafePayment::getAmount)
                .filter(Objects::nonNull)
                .reduce(BigDecimal.ZERO, BigDecimal::add);
        dto.setTodayRevenue(todayRevenue);

        // Tables
        List<CafeTable> tables = effBranchId != null
                ? tableRepository.findByBusinessIdAndBranchId(bId, effBranchId)
                : tableRepository.findByBusinessId(bId);
        int totalTables = tables.size();
        int occupiedTables = (int) tables.stream()
                .filter(t -> TableStatus.OCCUPIED.equals(t.getStatus()) || TableStatus.BILLED.equals(t.getStatus()) || TableStatus.BILLING.equals(t.getStatus()))
                .count();
        dto.setTotalTables(totalTables);
        dto.setOccupiedTables(occupiedTables);

        // KOTs
        List<CafeKOT> kots = effBranchId != null
                ? kotRepository.findByBusinessIdAndBranchId(bId, effBranchId)
                : kotRepository.findByBusinessId(bId);
        List<CafeKOT> activeKots = kots.stream()
                .filter(k -> KotStatus.PENDING.equals(k.getStatus()) || KotStatus.PREPARING.equals(k.getStatus()))
                .collect(Collectors.toList());
        dto.setActiveKOTs(activeKots.size());
        
        LocalDateTime now = LocalDateTime.now();
        List<CafeKOTResponseDto> urgent = activeKots.stream()
                .filter(k -> k.getCreatedAt() != null && ChronoUnit.MINUTES.between(k.getCreatedAt(), now) >= 15)
                .map(CafeMapper::mapToKOTDto)
                .collect(Collectors.toList());
        dto.setUrgentDelayedKOTs(urgent);

        // Orders
        List<CafeOrder> orders = effBranchId != null
                ? orderRepository.findByBusinessIdAndBranchId(bId, effBranchId)
                : orderRepository.findByBusinessId(bId);
        BigDecimal runningTabVolume = orders.stream()
                .filter(o -> Arrays.asList(
                        OrderStatus.OPEN,
                        OrderStatus.PENDING,
                        OrderStatus.PREPARING,
                        OrderStatus.READY,
                        OrderStatus.SERVED,
                        OrderStatus.BILL_REQUESTED
                ).contains(o.getStatus()))
                .map(CafeOrder::getTotalAmount)
                .filter(Objects::nonNull)
                .reduce(BigDecimal.ZERO, BigDecimal::add);
        dto.setRunningTabVolume(runningTabVolume);

        // Top Item
        Set<Long> paidOrderIds = allPayments.stream()
                .filter(p -> "SUCCESS".equalsIgnoreCase(p.getStatus()))
                .map(CafePayment::getOrderId)
                .filter(Objects::nonNull)
                .collect(Collectors.toSet());
        
        Map<String, TopItemDto> itemStats = new HashMap<>();
        for (CafeOrder o : orders) {
            if (paidOrderIds.contains(o.getId())) {
                for (CafeOrderItem item : o.getItems()) {
                    String name = item.getItemName();
                    TopItemDto stats = itemStats.getOrDefault(name, new TopItemDto());
                    stats.setName(name);
                    stats.setCount(stats.getCount() + (item.getQuantity() != null ? item.getQuantity() : 1));
                    BigDecimal price = item.getTotalPrice() != null ? item.getTotalPrice() : BigDecimal.ZERO;
                    stats.setRevenue(stats.getRevenue() != null ? stats.getRevenue().add(price) : price);
                    itemStats.put(name, stats);
                }
            }
        }
        
        TopItemDto star = itemStats.values().stream()
                .max(Comparator.comparingInt(TopItemDto::getCount))
                .orElse(new TopItemDto());
        if (star.getName() == null) {
            star.setName("No sales yet");
            star.setCount(0);
            star.setRevenue(BigDecimal.ZERO);
        }
        dto.setStarBeverage(star);
        
        return dto;
    }
}
