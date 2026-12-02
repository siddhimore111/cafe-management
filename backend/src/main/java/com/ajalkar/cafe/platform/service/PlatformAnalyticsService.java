package com.ajalkar.cafe.platform.service;

import com.ajalkar.cafe.entity.CafeBill;
import com.ajalkar.cafe.entity.CafeBranch;
import com.ajalkar.cafe.entity.CafeBusiness;
import com.ajalkar.cafe.entity.CafeOrder;
import com.ajalkar.cafe.entity.enums.BillStatus;
import com.ajalkar.cafe.platform.dto.PlatformAnalyticsDto;
import com.ajalkar.cafe.platform.entity.*;
import com.ajalkar.cafe.platform.repository.*;
import com.ajalkar.cafe.repository.CafeBillRepository;
import com.ajalkar.cafe.repository.CafeBranchRepository;
import com.ajalkar.cafe.repository.CafeBusinessRepository;
import com.ajalkar.cafe.repository.CafeOrderRepository;
import com.ajalkar.cafe.security.CafeUserPrincipal;
import com.ajalkar.cafe.security.SecurityUtils;
import com.lowagie.text.*;
import com.lowagie.text.Font;
import com.lowagie.text.pdf.PdfPCell;
import com.lowagie.text.pdf.PdfPTable;
import com.lowagie.text.pdf.PdfWriter;
import lombok.RequiredArgsConstructor;
import org.apache.poi.ss.usermodel.Row;
import org.apache.poi.ss.usermodel.Sheet;
import org.apache.poi.xssf.usermodel.XSSFWorkbook;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.awt.Color;
import java.io.ByteArrayOutputStream;
import java.math.BigDecimal;
import java.math.RoundingMode;
import java.nio.charset.StandardCharsets;
import java.time.LocalDate;
import java.time.LocalDateTime;
import java.time.LocalTime;
import java.time.YearMonth;
import java.time.ZoneOffset;
import java.time.format.DateTimeFormatter;
import java.util.*;
import java.util.List;
import java.util.stream.Collectors;

@Service
@RequiredArgsConstructor
public class PlatformAnalyticsService {

    private static final Set<String> PAID_PAYMENT_STATUSES = Set.of("SUCCESS", "PARTIALLY_REFUNDED", "REFUNDED");
    private static final DateTimeFormatter MONTH_FMT = DateTimeFormatter.ofPattern("yyyy-MM");
    private static final DateTimeFormatter DATE_FMT = DateTimeFormatter.ofPattern("yyyy-MM-dd");

    private final CafeBusinessRepository businessRepository;
    private final CafeBranchRepository branchRepository;
    private final SubscriptionRepository subscriptionRepository;
    private final PlatformPaymentRepository paymentRepository;
    private final RefundRepository refundRepository;
    private final PlatformExpenseRepository expenseRepository;
    private final SupportTicketRepository supportTicketRepository;
    private final AuditLogRepository auditLogRepository;
    private final CafeBillRepository cafeBillRepository;
    private final CafeOrderRepository cafeOrderRepository;
    private final AuditLogService auditLogService;

    private LocalDate[] resolveDateRange(String range, LocalDate startDate, LocalDate endDate) {
        LocalDate today = LocalDate.now(ZoneOffset.UTC);
        if (range == null || range.isBlank()) {
            return new LocalDate[]{today.withDayOfMonth(1), today};
        }
        return switch (range.trim().toUpperCase()) {
            case "TODAY" -> new LocalDate[]{today, today};
            case "YESTERDAY" -> new LocalDate[]{today.minusDays(1), today.minusDays(1)};
            case "LAST_7_DAYS" -> new LocalDate[]{today.minusDays(6), today};
            case "THIS_MONTH" -> new LocalDate[]{today.withDayOfMonth(1), today};
            case "LAST_MONTH" -> {
                YearMonth prev = YearMonth.from(today).minusMonths(1);
                yield new LocalDate[]{prev.atDay(1), prev.atEndOfMonth()};
            }
            case "LAST_3_MONTHS" -> new LocalDate[]{today.minusMonths(3).withDayOfMonth(1), today};
            case "THIS_YEAR" -> new LocalDate[]{today.withDayOfYear(1), today};
            case "CUSTOM" -> new LocalDate[]{
                    startDate != null ? startDate : today.minusDays(30),
                    endDate != null ? endDate : today
            };
            default -> new LocalDate[]{today.withDayOfMonth(1), today};
        };
    }

    public PlatformAnalyticsDto.DashboardResponse getDashboard(String range, LocalDate reqStart, LocalDate reqEnd) {
        LocalDate[] bounds = resolveDateRange(range, reqStart, reqEnd);
        LocalDate start = bounds[0];
        LocalDate end = bounds[1];
        LocalDateTime startDt = start.atStartOfDay();
        LocalDateTime endDt = end.atTime(LocalTime.MAX);
        LocalDateTime nowUtc = LocalDateTime.now(ZoneOffset.UTC);
        LocalDate today = nowUtc.toLocalDate();

        List<CafeBusiness> allBusinesses = businessRepository.findAll();
        List<CafeBranch> allBranches = branchRepository.findAll();
        List<Subscription> allSubs = subscriptionRepository.findAll();
        List<PlatformPayment> allPayments = paymentRepository.findAll();
        List<Refund> allRefunds = refundRepository.findAll();
        List<SupportTicket> allTickets = supportTicketRepository.findAll();
        List<CafeBill> allBills = cafeBillRepository.findAll();
        List<CafeOrder> allOrders = cafeOrderRepository.findAll();

        Map<Long, CafeBusiness> bizMap = allBusinesses.stream()
                .collect(Collectors.toMap(CafeBusiness::getId, b -> b, (a, b) -> a));
        Map<Long, CafeBranch> branchMap = allBranches.stream()
                .collect(Collectors.toMap(CafeBranch::getId, b -> b, (a, b) -> a));

        long totalBiz = allBusinesses.size();
        long activeBiz = allBusinesses.stream().filter(b -> "ACTIVE".equalsIgnoreCase(b.getStatus())).count();
        long suspendedBiz = allBusinesses.stream().filter(b -> "SUSPENDED".equalsIgnoreCase(b.getStatus())).count();

        long totalBr = allBranches.size();
        long activeBr = allBranches.stream().filter(b -> "ACTIVE".equalsIgnoreCase(b.getStatus())).count();

        long activePaid = allSubs.stream()
                .filter(s -> "ACTIVE".equalsIgnoreCase(s.getStatus()) && !"TRIAL".equalsIgnoreCase(s.getPlanType()))
                .count();
        long activeTrials = allSubs.stream()
                .filter(s -> "TRIAL".equalsIgnoreCase(s.getStatus()))
                .count();
        long expiringSoon = allSubs.stream()
                .filter(s -> ("ACTIVE".equalsIgnoreCase(s.getStatus()) || "TRIAL".equalsIgnoreCase(s.getStatus()))
                        && s.getExpiresAtUtc() != null
                        && !s.getExpiresAtUtc().isBefore(nowUtc)
                        && !s.getExpiresAtUtc().isAfter(nowUtc.plusDays(7)))
                .count();
        long expiredSubs = allSubs.stream().filter(s -> "EXPIRED".equalsIgnoreCase(s.getStatus())).count();

        long yearlyCount = allSubs.stream()
                .filter(s -> "ACTIVE".equalsIgnoreCase(s.getStatus()) && "YEARLY".equalsIgnoreCase(s.getPlanType()))
                .count();
        long threeYearCount = allSubs.stream()
                .filter(s -> "ACTIVE".equalsIgnoreCase(s.getStatus()) && "THREE_YEAR".equalsIgnoreCase(s.getPlanType()))
                .count();
        long lifetimeCount = allSubs.stream()
                .filter(s -> "ACTIVE".equalsIgnoreCase(s.getStatus()) && "LIFETIME".equalsIgnoreCase(s.getPlanType()))
                .count();

        List<PlatformPayment> paidPayments = allPayments.stream()
                .filter(p -> PAID_PAYMENT_STATUSES.contains(upper(p.getStatus())))
                .toList();

        BigDecimal todayRev = paidPayments.stream()
                .filter(p -> p.getPaidAtUtc() != null && p.getPaidAtUtc().toLocalDate().equals(today))
                .map(p -> nz(p.getTotalAmount()))
                .reduce(BigDecimal.ZERO, BigDecimal::add);

        YearMonth thisMonth = YearMonth.from(today);
        BigDecimal monthlyRev = paidPayments.stream()
                .filter(p -> p.getPaidAtUtc() != null && YearMonth.from(p.getPaidAtUtc()).equals(thisMonth))
                .map(p -> nz(p.getTotalAmount()))
                .reduce(BigDecimal.ZERO, BigDecimal::add);

        BigDecimal totalRev = paidPayments.stream()
                .map(p -> nz(p.getTotalAmount()))
                .reduce(BigDecimal.ZERO, BigDecimal::add);

        long pendingPayments = allPayments.stream()
                .filter(p -> "PENDING".equalsIgnoreCase(p.getStatus()))
                .count();

        BigDecimal totalRefunds = allRefunds.stream()
                .filter(r -> "PROCESSED".equalsIgnoreCase(r.getStatus()) || "SUCCESS".equalsIgnoreCase(r.getStatus()))
                .map(r -> nz(r.getAmount()))
                .reduce(BigDecimal.ZERO, BigDecimal::add);

        // Chart 1: Daily revenue trend across selected range (cap max 31 buckets for readability)
        Map<LocalDate, BigDecimal> dailyMap = new TreeMap<>();
        LocalDate cursor = start.isBefore(end.minusDays(30)) ? end.minusDays(30) : start;
        while (!cursor.isAfter(end)) {
            dailyMap.put(cursor, BigDecimal.ZERO);
            cursor = cursor.plusDays(1);
        }
        for (PlatformPayment p : paidPayments) {
            if (p.getPaidAtUtc() != null) {
                LocalDate d = p.getPaidAtUtc().toLocalDate();
                if (dailyMap.containsKey(d)) {
                    dailyMap.put(d, dailyMap.get(d).add(nz(p.getTotalAmount())));
                }
            }
        }
        List<PlatformAnalyticsDto.LabelValuePoint> dailyTrend = dailyMap.entrySet().stream()
                .map(e -> PlatformAnalyticsDto.LabelValuePoint.builder()
                        .label(e.getKey().format(DATE_FMT))
                        .value(e.getValue())
                        .count(0)
                        .build())
                .toList();

        // Chart 2: Monthly revenue trend (last 6 months)
        Map<YearMonth, BigDecimal> monthlyMap = new TreeMap<>();
        Map<YearMonth, Long> monthlyCntMap = new TreeMap<>();
        YearMonth ymCur = YearMonth.from(today).minusMonths(5);
        for (int i = 0; i < 6; i++) {
            YearMonth ym = ymCur.plusMonths(i);
            monthlyMap.put(ym, BigDecimal.ZERO);
            monthlyCntMap.put(ym, 0L);
        }
        for (PlatformPayment p : paidPayments) {
            if (p.getPaidAtUtc() != null) {
                YearMonth ym = YearMonth.from(p.getPaidAtUtc());
                if (monthlyMap.containsKey(ym)) {
                    monthlyMap.put(ym, monthlyMap.get(ym).add(nz(p.getTotalAmount())));
                    monthlyCntMap.put(ym, monthlyCntMap.get(ym) + 1);
                }
            }
        }
        List<PlatformAnalyticsDto.MonthMetricPoint> monthlyTrend = monthlyMap.keySet().stream()
                .map(ym -> PlatformAnalyticsDto.MonthMetricPoint.builder()
                        .month(ym.format(MONTH_FMT))
                        .revenue(monthlyMap.get(ym))
                        .count(monthlyCntMap.get(ym))
                        .build())
                .toList();

        // Chart 3: Plan distribution
        Map<String, Long> planDist = allSubs.stream()
                .collect(Collectors.groupingBy(s -> upper(s.getPlanType()), Collectors.counting()));
        List<PlatformAnalyticsDto.LabelValuePoint> planDistribution = planDist.entrySet().stream()
                .map(e -> PlatformAnalyticsDto.LabelValuePoint.builder()
                        .label(e.getKey())
                        .count(e.getValue())
                        .value(BigDecimal.valueOf(e.getValue()))
                        .build())
                .toList();

        // Chart 4: Branch growth by month (last 6 months)
        Map<YearMonth, Long> brGrowth = new TreeMap<>();
        for (int i = 0; i < 6; i++) brGrowth.put(ymCur.plusMonths(i), 0L);
        for (CafeBranch br : allBranches) {
            if (br.getCreatedAt() != null) {
                YearMonth ym = YearMonth.from(br.getCreatedAt());
                if (brGrowth.containsKey(ym)) brGrowth.put(ym, brGrowth.get(ym) + 1);
            }
        }
        List<PlatformAnalyticsDto.LabelValuePoint> branchGrowthTrend = brGrowth.entrySet().stream()
                .map(e -> PlatformAnalyticsDto.LabelValuePoint.builder()
                        .label(e.getKey().format(MONTH_FMT))
                        .count(e.getValue())
                        .value(BigDecimal.valueOf(e.getValue()))
                        .build())
                .toList();

        // Chart 5: Business signup trend (last 6 months)
        Map<YearMonth, Long> bizGrowth = new TreeMap<>();
        for (int i = 0; i < 6; i++) bizGrowth.put(ymCur.plusMonths(i), 0L);
        for (CafeBusiness bz : allBusinesses) {
            if (bz.getCreatedAt() != null) {
                YearMonth ym = YearMonth.from(bz.getCreatedAt());
                if (bizGrowth.containsKey(ym)) bizGrowth.put(ym, bizGrowth.get(ym) + 1);
            }
        }
        List<PlatformAnalyticsDto.LabelValuePoint> businessSignupTrend = bizGrowth.entrySet().stream()
                .map(e -> PlatformAnalyticsDto.LabelValuePoint.builder()
                        .label(e.getKey().format(MONTH_FMT))
                        .count(e.getValue())
                        .value(BigDecimal.valueOf(e.getValue()))
                        .build())
                .toList();

        // Chart 6: Subscription status breakdown
        List<PlatformAnalyticsDto.LabelValuePoint> subStatusBreakdown = allSubs.stream()
                .collect(Collectors.groupingBy(s -> upper(s.getStatus()), Collectors.counting()))
                .entrySet().stream()
                .map(e -> PlatformAnalyticsDto.LabelValuePoint.builder()
                        .label(e.getKey())
                        .count(e.getValue())
                        .value(BigDecimal.valueOf(e.getValue()))
                        .build())
                .toList();

        // Chart 7: Payment status breakdown
        List<PlatformAnalyticsDto.StatusAmountPoint> paymentSuccessVsFailure = allPayments.stream()
                .filter(p -> p.getCreatedAt() != null && !p.getCreatedAt().isBefore(startDt) && !p.getCreatedAt().isAfter(endDt) || allPayments.size() <= 50)
                .collect(Collectors.groupingBy(p -> upper(p.getStatus())))
                .entrySet().stream()
                .map(e -> PlatformAnalyticsDto.StatusAmountPoint.builder()
                        .status(e.getKey())
                        .count(e.getValue().size())
                        .amount(e.getValue().stream().map(x -> nz(x.getTotalAmount())).reduce(BigDecimal.ZERO, BigDecimal::add))
                        .build())
                .toList();

        // Chart 8: Top businesses by operational Cafe sales
        Map<Long, BigDecimal> salesByBiz = new HashMap<>();
        for (CafeBill bill : allBills) {
            if (bill.getStatus() == BillStatus.PAID) {
                salesByBiz.merge(bill.getBusinessId(), nz(bill.getGrandTotal()), BigDecimal::add);
            }
        }
        Map<Long, Long> ordersByBiz = allOrders.stream()
                .collect(Collectors.groupingBy(CafeOrder::getBusinessId, Collectors.counting()));
        Map<Long, Long> branchesByBiz = allBranches.stream()
                .collect(Collectors.groupingBy(CafeBranch::getBusinessId, Collectors.counting()));

        List<PlatformAnalyticsDto.TopBusinessSalesPoint> topBizSales = allBusinesses.stream()
                .map(bz -> PlatformAnalyticsDto.TopBusinessSalesPoint.builder()
                        .businessId(bz.getId())
                        .businessName(bz.getBusinessName())
                        .salesAmount(salesByBiz.getOrDefault(bz.getId(), BigDecimal.ZERO))
                        .branchesCount(branchesByBiz.getOrDefault(bz.getId(), 0L))
                        .ordersCount(ordersByBiz.getOrDefault(bz.getId(), 0L))
                        .build())
                .sorted((a, b) -> b.getSalesAmount().compareTo(a.getSalesAmount()))
                .limit(10)
                .toList();

        // 6 Live Tables
        List<Map<String, Object>> recentBusinesses = allBusinesses.stream()
                .sorted(Comparator.comparing(CafeBusiness::getCreatedAt, Comparator.nullsLast(Comparator.reverseOrder())))
                .limit(6)
                .map(b -> {
                    Map<String, Object> m = new LinkedHashMap<>();
                    m.put("id", b.getId());
                    m.put("businessName", b.getBusinessName());
                    m.put("city", b.getCity());
                    m.put("status", b.getStatus());
                    m.put("createdAt", b.getCreatedAt());
                    return m;
                }).toList();

        List<Map<String, Object>> recentBranches = allBranches.stream()
                .sorted(Comparator.comparing(CafeBranch::getCreatedAt, Comparator.nullsLast(Comparator.reverseOrder())))
                .limit(6)
                .map(br -> {
                    Map<String, Object> m = new LinkedHashMap<>();
                    m.put("id", br.getId());
                    m.put("branchName", br.getBranchName());
                    CafeBusiness bz = bizMap.get(br.getBusinessId());
                    m.put("businessName", bz != null ? bz.getBusinessName() : "—");
                    m.put("city", br.getCity());
                    m.put("status", br.getStatus());
                    return m;
                }).toList();

        List<Map<String, Object>> recentPayments = allPayments.stream()
                .sorted(Comparator.comparing(PlatformPayment::getCreatedAt, Comparator.nullsLast(Comparator.reverseOrder())))
                .limit(6)
                .map(p -> {
                    Map<String, Object> m = new LinkedHashMap<>();
                    m.put("paymentRef", p.getPaymentRef());
                    CafeBusiness bz = bizMap.get(p.getBusinessId());
                    CafeBranch br = branchMap.get(p.getBranchId());
                    m.put("businessName", bz != null ? bz.getBusinessName() : "—");
                    m.put("branchName", br != null ? br.getBranchName() : "—");
                    m.put("totalAmount", p.getTotalAmount());
                    m.put("status", p.getStatus());
                    m.put("createdAt", p.getCreatedAt());
                    return m;
                }).toList();

        List<Map<String, Object>> expiringSubRows = allSubs.stream()
                .filter(s -> s.getExpiresAtUtc() != null
                        && ("ACTIVE".equalsIgnoreCase(s.getStatus()) || "TRIAL".equalsIgnoreCase(s.getStatus())))
                .sorted(Comparator.comparing(Subscription::getExpiresAtUtc))
                .limit(6)
                .map(s -> {
                    Map<String, Object> m = new LinkedHashMap<>();
                    m.put("id", s.getId());
                    CafeBusiness bz = bizMap.get(s.getBusinessId());
                    CafeBranch br = branchMap.get(s.getBranchId());
                    m.put("businessName", bz != null ? bz.getBusinessName() : "—");
                    m.put("branchName", br != null ? br.getBranchName() : "—");
                    m.put("planType", s.getPlanType());
                    m.put("status", s.getStatus());
                    m.put("expiresAtUtc", s.getExpiresAtUtc());
                    return m;
                }).toList();

        List<Map<String, Object>> recentTickets = allTickets.stream()
                .sorted(Comparator.comparing(SupportTicket::getUpdatedAt, Comparator.nullsLast(Comparator.reverseOrder())))
                .limit(6)
                .map(t -> {
                    Map<String, Object> m = new LinkedHashMap<>();
                    m.put("ticketNumber", t.getTicketNumber());
                    CafeBusiness bz = bizMap.get(t.getBusinessId());
                    m.put("businessName", bz != null ? bz.getBusinessName() : "—");
                    m.put("subject", t.getSubject());
                    m.put("priority", t.getPriority());
                    m.put("status", t.getStatus());
                    return m;
                }).toList();

        List<Map<String, Object>> recentAudit = auditLogRepository
                .findAllByOrderByCreatedAtUtcDesc(org.springframework.data.domain.PageRequest.of(0, 8))
                .getContent()
                .stream()
                .map(a -> {
                    Map<String, Object> m = new LinkedHashMap<>();
                    m.put("username", a.getUsername());
                    m.put("module", a.getModule());
                    m.put("action", a.getAction());
                    m.put("result", a.getResult());
                    m.put("createdAtUtc", a.getCreatedAtUtc());
                    return m;
                }).toList();

        return PlatformAnalyticsDto.DashboardResponse.builder()
                .range(range != null ? range : "THIS_MONTH")
                .startDate(start)
                .endDate(end)
                .totalBusinesses(totalBiz)
                .activeBusinesses(activeBiz)
                .suspendedBusinesses(suspendedBiz)
                .totalBranches(totalBr)
                .activeBranches(activeBr)
                .activePaidSubscriptions(activePaid)
                .activeTrials(activeTrials)
                .expiringSoon7Days(expiringSoon)
                .expiredSubscriptions(expiredSubs)
                .yearlyPlanCount(yearlyCount)
                .threeYearPlanCount(threeYearCount)
                .lifetimePlanCount(lifetimeCount)
                .todayRevenue(todayRev)
                .monthlyRevenue(monthlyRev)
                .totalRevenue(totalRev)
                .pendingPaymentsCount(pendingPayments)
                .totalRefundsAmount(totalRefunds)
                .dailyRevenueTrend(dailyTrend)
                .monthlyRevenueTrend(monthlyTrend)
                .planDistribution(planDistribution)
                .branchGrowthTrend(branchGrowthTrend)
                .businessSignupTrend(businessSignupTrend)
                .subscriptionStatusBreakdown(subStatusBreakdown)
                .paymentSuccessVsFailure(paymentSuccessVsFailure)
                .topBusinessesBySales(topBizSales)
                .recentBusinesses(recentBusinesses)
                .recentBranches(recentBranches)
                .recentPayments(recentPayments)
                .expiringSubscriptions(expiringSubRows)
                .recentOpenTickets(recentTickets)
                .recentAuditEvents(recentAudit)
                .build();
    }

    public PlatformAnalyticsDto.BranchSalesResponse getBranchSales(
            Long businessId, Long branchId, String city, String status, LocalDate startDate, LocalDate endDate
    ) {
        List<CafeBusiness> allBiz = businessRepository.findAll();
        Map<Long, CafeBusiness> bizMap = allBiz.stream().collect(Collectors.toMap(CafeBusiness::getId, b -> b, (a, b) -> a));

        List<CafeBranch> branches = branchRepository.findAll().stream()
                .filter(br -> businessId == null || Objects.equals(br.getBusinessId(), businessId))
                .filter(br -> branchId == null || Objects.equals(br.getId(), branchId))
                .filter(br -> city == null || city.isBlank() || (br.getCity() != null && br.getCity().equalsIgnoreCase(city.trim())))
                .filter(br -> status == null || status.isBlank() || br.getStatus().equalsIgnoreCase(status.trim()))
                .toList();

        List<Subscription> subs = subscriptionRepository.findAll();
        Map<Long, Subscription> latestSubByBranch = new HashMap<>();
        subs.stream()
                .sorted(Comparator.comparing(Subscription::getCreatedAt, Comparator.nullsLast(Comparator.naturalOrder())))
                .forEach(s -> latestSubByBranch.put(s.getBranchId(), s));

        LocalDateTime startDt = startDate != null ? startDate.atStartOfDay() : null;
        LocalDateTime endDt = endDate != null ? endDate.atTime(LocalTime.MAX) : null;

        List<CafeBill> allBills = cafeBillRepository.findAll().stream()
                .filter(b -> startDt == null || (b.getCreatedAt() != null && !b.getCreatedAt().isBefore(startDt)))
                .filter(b -> endDt == null || (b.getCreatedAt() != null && !b.getCreatedAt().isAfter(endDt)))
                .toList();
        List<CafeOrder> allOrders = cafeOrderRepository.findAll().stream()
                .filter(o -> startDt == null || (o.getCreatedAt() != null && !o.getCreatedAt().isBefore(startDt)))
                .filter(o -> endDt == null || (o.getCreatedAt() != null && !o.getCreatedAt().isAfter(endDt)))
                .toList();

        List<PlatformAnalyticsDto.BranchSalesRow> rows = new ArrayList<>();
        BigDecimal totalGross = BigDecimal.ZERO;
        BigDecimal totalNet = BigDecimal.ZERO;
        BigDecimal totalGst = BigDecimal.ZERO;
        long totalOrders = 0;
        long totalPaidBills = 0;

        for (CafeBranch br : branches) {
            List<CafeBill> brPaidBills = allBills.stream()
                    .filter(b -> b.getStatus() == BillStatus.PAID && Objects.equals(b.getBranchId(), br.getId()))
                    .toList();
            long brOrders = allOrders.stream()
                    .filter(o -> Objects.equals(o.getBranchId(), br.getId()))
                    .count();

            BigDecimal gross = brPaidBills.stream().map(b -> nz(b.getGrandTotal())).reduce(BigDecimal.ZERO, BigDecimal::add);
            BigDecimal gst = brPaidBills.stream().map(b -> nz(b.getGstAmount())).reduce(BigDecimal.ZERO, BigDecimal::add);
            BigDecimal disc = brPaidBills.stream().map(b -> nz(b.getDiscountAmount())).reduce(BigDecimal.ZERO, BigDecimal::add);
            BigDecimal net = gross.subtract(gst);

            CafeBusiness bz = bizMap.get(br.getBusinessId());
            Subscription sub = latestSubByBranch.get(br.getId());

            rows.add(PlatformAnalyticsDto.BranchSalesRow.builder()
                    .branchId(br.getId())
                    .branchName(br.getBranchName())
                    .branchCode(br.getBranchCode())
                    .city(br.getCity())
                    .businessId(br.getBusinessId())
                    .businessName(bz != null ? bz.getBusinessName() : "—")
                    .branchStatus(br.getStatus())
                    .subscriptionStatus(sub != null ? sub.getStatus() : "NONE")
                    .planType(sub != null ? sub.getPlanType() : "NONE")
                    .ordersCount(brOrders)
                    .paidBillsCount(brPaidBills.size())
                    .grossSales(gross)
                    .gstCollected(gst)
                    .discountsGiven(disc)
                    .netSales(net)
                    .build());

            totalGross = totalGross.add(gross);
            totalNet = totalNet.add(net);
            totalGst = totalGst.add(gst);
            totalOrders += brOrders;
            totalPaidBills += brPaidBills.size();
        }

        rows.sort((a, b) -> b.getGrossSales().compareTo(a.getGrossSales()));

        Map<Long, List<PlatformAnalyticsDto.BranchSalesRow>> groupedBiz = rows.stream()
                .collect(Collectors.groupingBy(PlatformAnalyticsDto.BranchSalesRow::getBusinessId));
        List<PlatformAnalyticsDto.TopBusinessSalesPoint> bizRollup = groupedBiz.entrySet().stream()
                .map(e -> {
                    CafeBusiness bz = bizMap.get(e.getKey());
                    return PlatformAnalyticsDto.TopBusinessSalesPoint.builder()
                            .businessId(e.getKey())
                            .businessName(bz != null ? bz.getBusinessName() : "—")
                            .salesAmount(e.getValue().stream().map(PlatformAnalyticsDto.BranchSalesRow::getGrossSales).reduce(BigDecimal.ZERO, BigDecimal::add))
                            .branchesCount(e.getValue().size())
                            .ordersCount(e.getValue().stream().mapToLong(PlatformAnalyticsDto.BranchSalesRow::getOrdersCount).sum())
                            .build();
                })
                .sorted((a, b) -> b.getSalesAmount().compareTo(a.getSalesAmount()))
                .toList();

        List<PlatformAnalyticsDto.LabelValuePoint> cityBreakdown = rows.stream()
                .collect(Collectors.groupingBy(r -> r.getCity() != null && !r.getCity().isBlank() ? r.getCity() : "Unspecified"))
                .entrySet().stream()
                .map(e -> PlatformAnalyticsDto.LabelValuePoint.builder()
                        .label(e.getKey())
                        .count(e.getValue().size())
                        .value(e.getValue().stream().map(PlatformAnalyticsDto.BranchSalesRow::getGrossSales).reduce(BigDecimal.ZERO, BigDecimal::add))
                        .build())
                .sorted((a, b) -> b.getValue().compareTo(a.getValue()))
                .toList();

        return PlatformAnalyticsDto.BranchSalesResponse.builder()
                .totalGrossSales(totalGross)
                .totalNetSales(totalNet)
                .totalGstCollected(totalGst)
                .totalOrders(totalOrders)
                .totalPaidBills(totalPaidBills)
                .branches(rows)
                .businessRollup(bizRollup)
                .cityBreakdown(cityBreakdown)
                .build();
    }

    public PlatformAnalyticsDto.ProfitAnalysisResponse getProfitAnalysis(LocalDate startDate, LocalDate endDate) {
        LocalDateTime startDt = startDate != null ? startDate.atStartOfDay() : null;
        LocalDateTime endDt = endDate != null ? endDate.atTime(LocalTime.MAX) : null;

        List<PlatformPayment> paidPayments = paymentRepository.findAll().stream()
                .filter(p -> PAID_PAYMENT_STATUSES.contains(upper(p.getStatus())))
                .filter(p -> startDt == null || (p.getPaidAtUtc() != null && !p.getPaidAtUtc().isBefore(startDt)))
                .filter(p -> endDt == null || (p.getPaidAtUtc() != null && !p.getPaidAtUtc().isAfter(endDt)))
                .toList();

        List<Refund> processedRefunds = refundRepository.findAll().stream()
                .filter(r -> "PROCESSED".equalsIgnoreCase(r.getStatus()) || "SUCCESS".equalsIgnoreCase(r.getStatus()))
                .filter(r -> startDt == null || (r.getCreatedAt() != null && !r.getCreatedAt().isBefore(startDt)))
                .filter(r -> endDt == null || (r.getCreatedAt() != null && !r.getCreatedAt().isAfter(endDt)))
                .toList();

        List<PlatformExpense> expenses = (startDate != null && endDate != null)
                ? expenseRepository.findByExpenseDateBetweenOrderByExpenseDateDesc(startDate, endDate)
                : expenseRepository.findAllByOrderByExpenseDateDesc();

        BigDecimal grossRev = paidPayments.stream().map(p -> nz(p.getTotalAmount())).reduce(BigDecimal.ZERO, BigDecimal::add);
        BigDecimal discounts = paidPayments.stream().map(p -> nz(p.getDiscountAmount())).reduce(BigDecimal.ZERO, BigDecimal::add);
        BigDecimal gst = paidPayments.stream()
                .map(p -> nz(p.getCgstAmount()).add(nz(p.getSgstAmount())).add(nz(p.getIgstAmount())))
                .reduce(BigDecimal.ZERO, BigDecimal::add);
        BigDecimal refundsTotal = processedRefunds.stream().map(r -> nz(r.getAmount())).reduce(BigDecimal.ZERO, BigDecimal::add);
        BigDecimal netRev = grossRev.subtract(refundsTotal);
        BigDecimal totalExpenses = expenses.stream().map(e -> nz(e.getAmount())).reduce(BigDecimal.ZERO, BigDecimal::add);
        BigDecimal operatingProfit = netRev.subtract(totalExpenses);

        BigDecimal marginPct = BigDecimal.ZERO;
        if (netRev.compareTo(BigDecimal.ZERO) > 0) {
            marginPct = operatingProfit.multiply(BigDecimal.valueOf(100))
                    .divide(netRev, 2, RoundingMode.HALF_UP);
        }

        // Last 6 months profit trend
        YearMonth ymCur = YearMonth.now(ZoneOffset.UTC).minusMonths(5);
        List<PlatformAnalyticsDto.MonthlyProfitPoint> trend = new ArrayList<>();
        for (int i = 0; i < 6; i++) {
            YearMonth ym = ymCur.plusMonths(i);
            BigDecimal mRev = paidPayments.stream()
                    .filter(p -> p.getPaidAtUtc() != null && YearMonth.from(p.getPaidAtUtc()).equals(ym))
                    .map(p -> nz(p.getTotalAmount()))
                    .reduce(BigDecimal.ZERO, BigDecimal::add);
            BigDecimal mRef = processedRefunds.stream()
                    .filter(r -> r.getCreatedAt() != null && YearMonth.from(r.getCreatedAt()).equals(ym))
                    .map(r -> nz(r.getAmount()))
                    .reduce(BigDecimal.ZERO, BigDecimal::add);
            BigDecimal mExp = expenses.stream()
                    .filter(e -> e.getExpenseDate() != null && YearMonth.from(e.getExpenseDate()).equals(ym))
                    .map(e -> nz(e.getAmount()))
                    .reduce(BigDecimal.ZERO, BigDecimal::add);
            trend.add(PlatformAnalyticsDto.MonthlyProfitPoint.builder()
                    .month(ym.format(MONTH_FMT))
                    .revenue(mRev)
                    .refunds(mRef)
                    .expenses(mExp)
                    .profit(mRev.subtract(mRef).subtract(mExp))
                    .build());
        }

        List<PlatformAnalyticsDto.LabelValuePoint> byCat = expenses.stream()
                .collect(Collectors.groupingBy(PlatformExpense::getCategory))
                .entrySet().stream()
                .map(e -> PlatformAnalyticsDto.LabelValuePoint.builder()
                        .label(e.getKey())
                        .count(e.getValue().size())
                        .value(e.getValue().stream().map(PlatformExpense::getAmount).reduce(BigDecimal.ZERO, BigDecimal::add))
                        .build())
                .sorted((a, b) -> b.getValue().compareTo(a.getValue()))
                .toList();

        return PlatformAnalyticsDto.ProfitAnalysisResponse.builder()
                .grossSubscriptionRevenue(grossRev)
                .discountsGiven(discounts)
                .gstCollected(gst)
                .refundsDeducted(refundsTotal)
                .netRevenueAfterRefunds(netRev)
                .totalExpenses(totalExpenses)
                .netOperatingProfit(operatingProfit)
                .profitMarginPercent(marginPct)
                .monthlyTrend(trend)
                .expensesByCategory(byCat)
                .build();
    }

    public List<PlatformAnalyticsDto.PlatformExpenseItem> listExpenses() {
        return expenseRepository.findAllByOrderByExpenseDateDesc().stream()
                .map(e -> PlatformAnalyticsDto.PlatformExpenseItem.builder()
                        .id(e.getId())
                        .expenseCode(e.getExpenseCode())
                        .category(e.getCategory())
                        .title(e.getTitle())
                        .vendor(e.getVendor())
                        .amount(e.getAmount())
                        .expenseDate(e.getExpenseDate())
                        .notes(e.getNotes())
                        .createdAt(e.getCreatedAt())
                        .build())
                .toList();
    }

    @Transactional
    public PlatformAnalyticsDto.PlatformExpenseItem createExpense(PlatformAnalyticsDto.CreateExpenseRequest req) {
        CafeUserPrincipal actor = SecurityUtils.getCurrentUser();
        String code = "EXP-" + System.currentTimeMillis();
        PlatformExpense saved = expenseRepository.save(PlatformExpense.builder()
                .expenseCode(code)
                .category(req.getCategory().trim().toUpperCase())
                .title(req.getTitle().trim())
                .vendor(req.getVendor() != null ? req.getVendor().trim() : null)
                .amount(req.getAmount())
                .expenseDate(req.getExpenseDate())
                .notes(req.getNotes())
                .createdBy(actor != null ? actor.getId() : null)
                .build());
        auditLogService.record("PROFIT", "EXPENSE_CREATED", "PLATFORM_EXPENSE", String.valueOf(saved.getId()),
                null, null, null, null, saved.getTitle() + ":" + saved.getAmount(), "SUCCESS");
        return PlatformAnalyticsDto.PlatformExpenseItem.builder()
                .id(saved.getId())
                .expenseCode(saved.getExpenseCode())
                .category(saved.getCategory())
                .title(saved.getTitle())
                .vendor(saved.getVendor())
                .amount(saved.getAmount())
                .expenseDate(saved.getExpenseDate())
                .notes(saved.getNotes())
                .createdAt(saved.getCreatedAt())
                .build();
    }

    @Transactional
    public void deleteExpense(Long id) {
        expenseRepository.deleteById(id);
        auditLogService.record("PROFIT", "EXPENSE_DELETED", "PLATFORM_EXPENSE", String.valueOf(id),
                null, null, null, null, "deleted", "SUCCESS");
    }

    public PlatformAnalyticsDto.ReportTableResponse buildReport(
            String type, Long businessId, String planType, String status, LocalDate startDate, LocalDate endDate
    ) {
        String rType = type != null ? type.trim().toUpperCase() : "REVENUE";
        List<CafeBusiness> allBiz = businessRepository.findAll();
        List<CafeBranch> allBr = branchRepository.findAll();
        Map<Long, CafeBusiness> bizMap = allBiz.stream().collect(Collectors.toMap(CafeBusiness::getId, b -> b, (a, b) -> a));
        Map<Long, CafeBranch> brMap = allBr.stream().collect(Collectors.toMap(CafeBranch::getId, b -> b, (a, b) -> a));

        LocalDateTime startDt = startDate != null ? startDate.atStartOfDay() : null;
        LocalDateTime endDt = endDate != null ? endDate.atTime(LocalTime.MAX) : null;

        List<String> cols;
        List<List<String>> rows = new ArrayList<>();
        Map<String, Object> summary = new LinkedHashMap<>();

        switch (rType) {
            case "SUBSCRIPTIONS" -> {
                cols = List.of("ID", "Business", "Branch", "Plan Type", "Status", "Starts (UTC)", "Expires (UTC)");
                List<Subscription> subs = subscriptionRepository.findAll().stream()
                        .filter(s -> businessId == null || Objects.equals(s.getBusinessId(), businessId))
                        .filter(s -> planType == null || planType.isBlank() || s.getPlanType().equalsIgnoreCase(planType))
                        .filter(s -> status == null || status.isBlank() || s.getStatus().equalsIgnoreCase(status))
                        .filter(s -> startDt == null || !s.getStartsAtUtc().isBefore(startDt))
                        .filter(s -> endDt == null || !s.getStartsAtUtc().isAfter(endDt))
                        .toList();
                for (Subscription s : subs) {
                    CafeBusiness bz = bizMap.get(s.getBusinessId());
                    CafeBranch br = brMap.get(s.getBranchId());
                    rows.add(List.of(
                            String.valueOf(s.getId()),
                            bz != null ? bz.getBusinessName() : "—",
                            br != null ? br.getBranchName() : "—",
                            s.getPlanType(),
                            s.getStatus(),
                            s.getStartsAtUtc() != null ? s.getStartsAtUtc().toLocalDate().toString() : "—",
                            s.getExpiresAtUtc() != null ? s.getExpiresAtUtc().toLocalDate().toString() : "LIFETIME"
                    ));
                }
                summary.put("totalCount", subs.size());
            }
            case "BRANCH_SALES" -> {
                cols = List.of("Business", "Branch", "City", "Orders", "Paid Bills", "Gross Sales", "GST", "Net Sales");
                PlatformAnalyticsDto.BranchSalesResponse bs = getBranchSales(businessId, null, null, status, startDate, endDate);
                for (PlatformAnalyticsDto.BranchSalesRow r : bs.getBranches()) {
                    rows.add(List.of(
                            r.getBusinessName(),
                            r.getBranchName(),
                            r.getCity() != null ? r.getCity() : "—",
                            String.valueOf(r.getOrdersCount()),
                            String.valueOf(r.getPaidBillsCount()),
                            r.getGrossSales().toPlainString(),
                            r.getGstCollected().toPlainString(),
                            r.getNetSales().toPlainString()
                    ));
                }
                summary.put("totalGrossSales", bs.getTotalGrossSales());
                summary.put("totalNetSales", bs.getTotalNetSales());
            }
            case "GST_TAX" -> {
                cols = List.of("Payment Ref", "Business", "Branch", "Taxable", "CGST", "SGST", "IGST", "Total", "Status");
                List<PlatformPayment> payments = paymentRepository.findAll().stream()
                        .filter(p -> PAID_PAYMENT_STATUSES.contains(upper(p.getStatus())))
                        .filter(p -> businessId == null || Objects.equals(p.getBusinessId(), businessId))
                        .filter(p -> startDt == null || (p.getPaidAtUtc() != null && !p.getPaidAtUtc().isBefore(startDt)))
                        .filter(p -> endDt == null || (p.getPaidAtUtc() != null && !p.getPaidAtUtc().isAfter(endDt)))
                        .toList();
                BigDecimal sumGst = BigDecimal.ZERO;
                for (PlatformPayment p : payments) {
                    CafeBusiness bz = bizMap.get(p.getBusinessId());
                    CafeBranch br = brMap.get(p.getBranchId());
                    rows.add(List.of(
                            p.getPaymentRef(),
                            bz != null ? bz.getBusinessName() : "—",
                            br != null ? br.getBranchName() : "—",
                            nz(p.getTaxableAmount()).toPlainString(),
                            nz(p.getCgstAmount()).toPlainString(),
                            nz(p.getSgstAmount()).toPlainString(),
                            nz(p.getIgstAmount()).toPlainString(),
                            nz(p.getTotalAmount()).toPlainString(),
                            p.getStatus()
                    ));
                    sumGst = sumGst.add(nz(p.getCgstAmount()).add(nz(p.getSgstAmount())).add(nz(p.getIgstAmount())));
                }
                summary.put("totalTaxRecords", payments.size());
                summary.put("totalGstCollected", sumGst);
            }
            case "PROFIT_LOSS" -> {
                cols = List.of("Month", "Subscription Revenue", "Refunds", "Platform Expenses", "Net Operating Profit");
                PlatformAnalyticsDto.ProfitAnalysisResponse pa = getProfitAnalysis(startDate, endDate);
                for (PlatformAnalyticsDto.MonthlyProfitPoint m : pa.getMonthlyTrend()) {
                    rows.add(List.of(
                            m.getMonth(),
                            m.getRevenue().toPlainString(),
                            m.getRefunds().toPlainString(),
                            m.getExpenses().toPlainString(),
                            m.getProfit().toPlainString()
                    ));
                }
                summary.put("netRevenueAfterRefunds", pa.getNetRevenueAfterRefunds());
                summary.put("totalExpenses", pa.getTotalExpenses());
                summary.put("netOperatingProfit", pa.getNetOperatingProfit());
            }
            default -> { // REVENUE
                cols = List.of("Payment Ref", "Business", "Branch", "Base Amount", "Discount", "Total Paid", "Status", "Paid Date");
                List<PlatformPayment> payments = paymentRepository.findAll().stream()
                        .filter(p -> businessId == null || Objects.equals(p.getBusinessId(), businessId))
                        .filter(p -> status == null || status.isBlank() || p.getStatus().equalsIgnoreCase(status))
                        .filter(p -> startDt == null || !p.getCreatedAt().isBefore(startDt))
                        .filter(p -> endDt == null || !p.getCreatedAt().isAfter(endDt))
                        .toList();
                BigDecimal sumPaid = BigDecimal.ZERO;
                for (PlatformPayment p : payments) {
                    CafeBusiness bz = bizMap.get(p.getBusinessId());
                    CafeBranch br = brMap.get(p.getBranchId());
                    rows.add(List.of(
                            p.getPaymentRef(),
                            bz != null ? bz.getBusinessName() : "—",
                            br != null ? br.getBranchName() : "—",
                            nz(p.getBaseAmount()).toPlainString(),
                            nz(p.getDiscountAmount()).toPlainString(),
                            nz(p.getTotalAmount()).toPlainString(),
                            p.getStatus(),
                            p.getPaidAtUtc() != null ? p.getPaidAtUtc().toLocalDate().toString() : "—"
                    ));
                    if (PAID_PAYMENT_STATUSES.contains(upper(p.getStatus()))) {
                        sumPaid = sumPaid.add(nz(p.getTotalAmount()));
                    }
                }
                summary.put("totalRows", payments.size());
                summary.put("totalPaidRevenue", sumPaid);
            }
        }

        return PlatformAnalyticsDto.ReportTableResponse.builder()
                .reportType(rType)
                .columns(cols)
                .rows(rows)
                .summary(summary)
                .build();
    }

    public byte[] exportReport(String format, String type, Long businessId, String planType, String status, LocalDate startDate, LocalDate endDate) {
        PlatformAnalyticsDto.ReportTableResponse report = buildReport(type, businessId, planType, status, startDate, endDate);
        String fmt = format != null ? format.trim().toUpperCase() : "CSV";
        return switch (fmt) {
            case "XLSX", "EXCEL" -> renderExcel(report);
            case "PDF" -> renderPdf(report);
            default -> renderCsv(report);
        };
    }

    private byte[] renderCsv(PlatformAnalyticsDto.ReportTableResponse report) {
        StringBuilder sb = new StringBuilder();
        sb.append(String.join(",", report.getColumns().stream().map(this::csvEscape).toList())).append("\n");
        for (List<String> row : report.getRows()) {
            sb.append(String.join(",", row.stream().map(this::csvEscape).toList())).append("\n");
        }
        return sb.toString().getBytes(StandardCharsets.UTF_8);
    }

    private String csvEscape(String s) {
        if (s == null) return "";
        String cleaned = s.replace("\"", "\"\"");
        return "\"" + cleaned + "\"";
    }

    private byte[] renderExcel(PlatformAnalyticsDto.ReportTableResponse report) {
        try (XSSFWorkbook wb = new XSSFWorkbook(); ByteArrayOutputStream out = new ByteArrayOutputStream()) {
            Sheet sheet = wb.createSheet(report.getReportType());
            Row header = sheet.createRow(0);
            for (int i = 0; i < report.getColumns().size(); i++) {
                header.createCell(i).setCellValue(report.getColumns().get(i));
            }
            for (int r = 0; r < report.getRows().size(); r++) {
                Row row = sheet.createRow(r + 1);
                List<String> vals = report.getRows().get(r);
                for (int c = 0; c < vals.size(); c++) {
                    row.createCell(c).setCellValue(vals.get(c));
                }
            }
            for (int i = 0; i < report.getColumns().size(); i++) {
                sheet.autoSizeColumn(i);
            }
            wb.write(out);
            return out.toByteArray();
        } catch (Exception ex) {
            throw new IllegalStateException("Failed to generate Excel export: " + ex.getMessage(), ex);
        }
    }

    private byte[] renderPdf(PlatformAnalyticsDto.ReportTableResponse report) {
        try (ByteArrayOutputStream out = new ByteArrayOutputStream()) {
            Document doc = new Document(PageSize.A4.rotate(), 24, 24, 24, 24);
            PdfWriter.getInstance(doc, out);
            doc.open();

            Font titleFont = FontFactory.getFont(FontFactory.HELVETICA_BOLD, 14, new Color(15, 23, 42));
            Font headFont = FontFactory.getFont(FontFactory.HELVETICA_BOLD, 9, Color.WHITE);
            Font cellFont = FontFactory.getFont(FontFactory.HELVETICA, 8.5f, new Color(30, 41, 59));

            doc.add(new Paragraph("Ajalkar Cafe Platform — " + report.getReportType() + " Report", titleFont));
            doc.add(new Paragraph("Generated (UTC): " + LocalDateTime.now(ZoneOffset.UTC), cellFont));
            doc.add(new Paragraph(" "));

            PdfPTable table = new PdfPTable(report.getColumns().size());
            table.setWidthPercentage(100);
            for (String col : report.getColumns()) {
                PdfPCell cell = new PdfPCell(new Phrase(col, headFont));
                cell.setBackgroundColor(new Color(30, 41, 59));
                cell.setPadding(6);
                table.addCell(cell);
            }
            for (List<String> row : report.getRows()) {
                for (String val : row) {
                    PdfPCell cell = new PdfPCell(new Phrase(val != null ? val : "", cellFont));
                    cell.setPadding(5);
                    table.addCell(cell);
                }
            }
            doc.add(table);
            doc.close();
            return out.toByteArray();
        } catch (Exception ex) {
            throw new IllegalStateException("Failed to generate PDF export: " + ex.getMessage(), ex);
        }
    }

    private static BigDecimal nz(BigDecimal v) {
        return v != null ? v : BigDecimal.ZERO;
    }

    private static String upper(String s) {
        return s != null ? s.trim().toUpperCase() : "UNKNOWN";
    }
}
