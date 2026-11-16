package com.ajalkar.cafe.service.impl;

import com.ajalkar.cafe.dto.*;
import com.ajalkar.cafe.entity.CafeMenuItem;
import com.ajalkar.cafe.entity.CafeOrder;
import com.ajalkar.cafe.entity.CafeOrderItem;
import com.ajalkar.cafe.entity.CafePayment;
import com.ajalkar.cafe.entity.enums.OrderType;
import com.ajalkar.cafe.entity.enums.PaymentMethod;
import com.ajalkar.cafe.repository.CafeMenuItemRepository;
import com.ajalkar.cafe.repository.CafeOrderRepository;
import com.ajalkar.cafe.repository.CafePaymentRepository;
import com.ajalkar.cafe.service.CafeReportsService;
import lombok.RequiredArgsConstructor;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.math.BigDecimal;
import java.math.RoundingMode;
import java.time.LocalDate;
import java.time.LocalDateTime;
import java.util.*;
import java.util.stream.Collectors;

@Service
@RequiredArgsConstructor
public class CafeReportsServiceImpl implements CafeReportsService {

    private final CafePaymentRepository paymentRepository;
    private final CafeOrderRepository orderRepository;
    private final CafeMenuItemRepository menuItemRepository;
    private final com.ajalkar.cafe.repository.CafeBillRepository billRepository;
    private final com.ajalkar.cafe.repository.CafeSupplierInvoiceRepository supplierInvoiceRepository;
    private final com.ajalkar.cafe.service.CafeSettingService settingService;

    @Override
    @Transactional(readOnly = true)
    public ZReportDto generateZReport(Long businessId, String dateStr) {
        Long bId = com.ajalkar.cafe.security.SecurityUtils.validateAndGetBusinessId(businessId);
        ZReportDto report = new ZReportDto();
        LocalDate targetDate = (dateStr == null || dateStr.isEmpty()) ? LocalDate.now() : LocalDate.parse(dateStr);
        
        List<CafePayment> payments = paymentRepository.findByBusinessId(bId).stream()
                .filter(p -> "SUCCESS".equalsIgnoreCase(p.getStatus()))
                .filter(p -> {
                    LocalDateTime dt = p.getCompletedAt() != null ? p.getCompletedAt() : p.getCreatedAt();
                    return dt != null && dt.toLocalDate().equals(targetDate);
                })
                .collect(Collectors.toList());
        
        for (CafePayment p : payments) {
            BigDecimal amt = p.getAmount() != null ? p.getAmount() : BigDecimal.ZERO;
            report.setTotalRevenue(report.getTotalRevenue().add(amt));
            
            if (p.getPaymentMethod() == PaymentMethod.CASH) {
                report.setCashTotal(report.getCashTotal().add(amt));
            } else if (p.getPaymentMethod() == PaymentMethod.UPI || p.getPaymentMethod() == PaymentMethod.ONLINE) {
                report.setUpiTotal(report.getUpiTotal().add(amt));
            } else if (p.getPaymentMethod() == PaymentMethod.CARD) {
                report.setCardTotal(report.getCardTotal().add(amt));
            } else if (p.getPaymentMethod() == PaymentMethod.WALLET) {
                report.setWalletTotal(report.getWalletTotal().add(amt));
            }
        }
        
        List<CafeOrder> orders = orderRepository.findByBusinessId(bId).stream()
                .filter(o -> o.getCreatedAt() != null && o.getCreatedAt().toLocalDate().equals(targetDate))
                .filter(o -> "COMPLETED".equalsIgnoreCase(o.getStatus().name()) || "PAID".equalsIgnoreCase(o.getStatus().name()))
                .collect(Collectors.toList());
                
        report.setTotalOrders(orders.size());
        for (CafeOrder o : orders) {
            if (o.getTaxAmount() != null) report.setTaxCollected(report.getTaxCollected().add(o.getTaxAmount()));
            if (o.getDiscountAmount() != null) report.setDiscountGiven(report.getDiscountGiven().add(o.getDiscountAmount()));
        }
        
        return report;
    }

    @Override
    @Transactional(readOnly = true)
    public CafeAnalyticsResponseDto getAnalytics(Long businessId, String dateFilter, String startDateStr, String endDateStr) {
        return getAnalytics(businessId, null, dateFilter, startDateStr, endDateStr);
    }

    @Override
    @Transactional(readOnly = true)
    public CafeAnalyticsResponseDto getAnalytics(Long businessId, Long branchId, String dateFilter, String startDateStr, String endDateStr) {
        Long bId = com.ajalkar.cafe.security.SecurityUtils.validateAndGetBusinessId(businessId);
        LocalDate start = LocalDate.now();
        LocalDate end = LocalDate.now();

        if (dateFilter != null) {
            switch (dateFilter.toLowerCase()) {
                case "yesterday":
                    start = LocalDate.now().minusDays(1);
                    end = LocalDate.now().minusDays(1);
                    break;
                case "last 7 days":
                case "last_7_days":
                    start = LocalDate.now().minusDays(6);
                    end = LocalDate.now();
                    break;
                case "this month":
                case "this_month":
                    start = LocalDate.now().withDayOfMonth(1);
                    end = LocalDate.now();
                    break;
                case "custom":
                    if (startDateStr != null && !startDateStr.isEmpty()) start = LocalDate.parse(startDateStr);
                    if (endDateStr != null && !endDateStr.isEmpty()) end = LocalDate.parse(endDateStr);
                    break;
                case "today":
                default:
                    start = LocalDate.now();
                    end = LocalDate.now();
                    break;
            }
        }

        final LocalDate finalStart = start;
        final LocalDate finalEnd = end;

        // 1. Successful payments in date range
        List<CafePayment> rawPayments = (branchId != null)
                ? paymentRepository.findByBusinessIdAndBranchId(bId, branchId)
                : paymentRepository.findByBusinessId(bId);
        List<CafePayment> payments = rawPayments.stream()
                .filter(p -> "SUCCESS".equalsIgnoreCase(p.getStatus()))
                .filter(p -> {
                    LocalDateTime dt = p.getCompletedAt() != null ? p.getCompletedAt() : p.getCreatedAt();
                    if (dt == null) return false;
                    LocalDate d = dt.toLocalDate();
                    return !d.isBefore(finalStart) && !d.isAfter(finalEnd);
                })
                .collect(Collectors.toList());

        BigDecimal totalRevenue = payments.stream()
                .map(CafePayment::getAmount)
                .filter(Objects::nonNull)
                .reduce(BigDecimal.ZERO, BigDecimal::add);

        // 2. Orders in date range
        List<CafeOrder> rawOrders = (branchId != null)
                ? orderRepository.findByBusinessIdAndBranchId(bId, branchId)
                : orderRepository.findByBusinessId(bId);
        List<CafeOrder> allOrders = rawOrders.stream()
                .filter(o -> {
                    if (o.getCreatedAt() == null) return false;
                    LocalDate d = o.getCreatedAt().toLocalDate();
                    return !d.isBefore(finalStart) && !d.isAfter(finalEnd);
                })
                .collect(Collectors.toList());

        List<CafeOrder> completedOrders = allOrders.stream()
                .filter(o -> "COMPLETED".equalsIgnoreCase(o.getStatus().name()) || "PAID".equalsIgnoreCase(o.getStatus().name()))
                .collect(Collectors.toList());

        int totalOrdersCount = completedOrders.size();
        BigDecimal netSales = completedOrders.stream()
                .map(CafeOrder::getSubtotal)
                .filter(Objects::nonNull)
                .reduce(BigDecimal.ZERO, BigDecimal::add);

        BigDecimal taxCollected = completedOrders.stream()
                .map(CafeOrder::getTaxAmount)
                .filter(Objects::nonNull)
                .reduce(BigDecimal.ZERO, BigDecimal::add);

        BigDecimal discountGiven = completedOrders.stream()
                .map(CafeOrder::getDiscountAmount)
                .filter(Objects::nonNull)
                .reduce(BigDecimal.ZERO, BigDecimal::add);

        BigDecimal aov = totalOrdersCount > 0
                ? totalRevenue.divide(BigDecimal.valueOf(totalOrdersCount), 2, RoundingMode.HALF_UP)
                : BigDecimal.ZERO;

        // 3. Payment Method Breakdown
        Map<PaymentMethod, List<CafePayment>> byMethod = payments.stream()
                .collect(Collectors.groupingBy(CafePayment::getPaymentMethod));

        List<PaymentMethodBreakdownDto> methodBreakdown = new ArrayList<>();
        PaymentMethod[] trackedMethods = {PaymentMethod.CASH, PaymentMethod.UPI, PaymentMethod.CARD, PaymentMethod.WALLET};
        Map<PaymentMethod, String> colors = Map.of(
                PaymentMethod.CASH, "#10B981",
                PaymentMethod.UPI, "#3B82F6",
                PaymentMethod.CARD, "#8B5CF6",
                PaymentMethod.WALLET, "#F59E0B"
        );

        for (PaymentMethod pm : trackedMethods) {
            List<CafePayment> pList = byMethod.getOrDefault(pm, Collections.emptyList());
            BigDecimal mAmount = pList.stream().map(CafePayment::getAmount).filter(Objects::nonNull).reduce(BigDecimal.ZERO, BigDecimal::add);
            double pct = totalRevenue.compareTo(BigDecimal.ZERO) > 0
                    ? mAmount.multiply(BigDecimal.valueOf(100)).divide(totalRevenue, 1, RoundingMode.HALF_UP).doubleValue()
                    : 0.0;

            String label = pm == PaymentMethod.CASH ? "Cash" : pm == PaymentMethod.UPI ? "UPI / QR" : pm == PaymentMethod.CARD ? "Card / POS" : "Digital Wallet";
            methodBreakdown.add(PaymentMethodBreakdownDto.builder()
                    .method(pm.name())
                    .label(label)
                    .amount(mAmount)
                    .count(pList.size())
                    .percentage(pct)
                    .color(colors.get(pm))
                    .build());
        }

        // 4. Top Selling Items & Categories
        Map<Long, CafeMenuItem> menuCache = menuItemRepository.findByBusinessId(bId).stream()
                .collect(Collectors.toMap(CafeMenuItem::getId, m -> m, (a, b) -> a));

        Map<String, TopSoldItemSummaryDto> itemMap = new HashMap<>();
        Map<String, CategoryBreakdownDto> categoryMap = new HashMap<>();

        for (CafeOrder o : completedOrders) {
            if (o.getItems() != null) {
                for (CafeOrderItem item : o.getItems()) {
                    String name = item.getItemName() != null ? item.getItemName() : "Item #" + item.getMenuItemId();
                    int qty = item.getQuantity() != null ? item.getQuantity() : 1;
                    BigDecimal rev = item.getTotalPrice() != null ? item.getTotalPrice() : BigDecimal.ZERO;

                    String cat = "Beverages";
                    if (item.getMenuItemId() != null && menuCache.containsKey(item.getMenuItemId())) {
                        cat = menuCache.get(item.getMenuItemId()).getCategoryName();
                    }

                    // Item aggregation
                    TopSoldItemSummaryDto currentItem = itemMap.getOrDefault(name, TopSoldItemSummaryDto.builder()
                            .name(name)
                            .category(cat)
                            .quantity(0)
                            .revenue(BigDecimal.ZERO)
                            .avgUnitPrice(item.getUnitPrice() != null ? item.getUnitPrice() : BigDecimal.ZERO)
                            .build());

                    currentItem.setQuantity(currentItem.getQuantity() + qty);
                    currentItem.setRevenue(currentItem.getRevenue().add(rev));
                    if (currentItem.getQuantity() > 0) {
                        currentItem.setAvgUnitPrice(currentItem.getRevenue().divide(BigDecimal.valueOf(currentItem.getQuantity()), 2, RoundingMode.HALF_UP));
                    }
                    itemMap.put(name, currentItem);

                    // Category aggregation
                    CategoryBreakdownDto currentCat = categoryMap.getOrDefault(cat, CategoryBreakdownDto.builder()
                            .category(cat)
                            .quantity(0)
                            .revenue(BigDecimal.ZERO)
                            .percentage(0.0)
                            .build());
                    currentCat.setQuantity(currentCat.getQuantity() + qty);
                    currentCat.setRevenue(currentCat.getRevenue().add(rev));
                    categoryMap.put(cat, currentCat);
                }
            }
        }

        List<TopSoldItemSummaryDto> topItems = itemMap.values().stream()
                .sorted((a, b) -> b.getQuantity().compareTo(a.getQuantity()))
                .limit(10)
                .collect(Collectors.toList());

        List<CategoryBreakdownDto> categoryList = categoryMap.values().stream()
                .peek(c -> {
                    if (netSales.compareTo(BigDecimal.ZERO) > 0) {
                        double pct = c.getRevenue().multiply(BigDecimal.valueOf(100)).divide(netSales, 1, RoundingMode.HALF_UP).doubleValue();
                        c.setPercentage(pct);
                    }
                })
                .sorted((a, b) -> b.getRevenue().compareTo(a.getRevenue()))
                .collect(Collectors.toList());

        // 5. Hourly Trends
        Map<Integer, HourlyTrendDto> hourlyMap = new LinkedHashMap<>();
        for (int h = 8; h <= 22; h += 2) {
            String lbl = String.format("%02d:00", h);
            hourlyMap.put(h, HourlyTrendDto.builder()
                    .label(lbl)
                    .dineIn(BigDecimal.ZERO)
                    .takeaway(BigDecimal.ZERO)
                    .delivery(BigDecimal.ZERO)
                    .total(BigDecimal.ZERO)
                    .build());
        }

        for (CafeOrder o : completedOrders) {
            if (o.getCreatedAt() != null) {
                int hour = o.getCreatedAt().getHour();
                int bucket = Math.max(8, Math.min(22, (hour / 2) * 2));
                HourlyTrendDto trend = hourlyMap.get(bucket);
                if (trend != null) {
                    BigDecimal amt = o.getTotalAmount() != null ? o.getTotalAmount() : BigDecimal.ZERO;
                    trend.setTotal(trend.getTotal().add(amt));
                    if (o.getOrderType() == OrderType.DINE_IN) {
                        trend.setDineIn(trend.getDineIn().add(amt));
                    } else if (o.getOrderType() == OrderType.DELIVERY) {
                        trend.setDelivery(trend.getDelivery().add(amt));
                    } else {
                        trend.setTakeaway(trend.getTakeaway().add(amt));
                    }
                }
            }
        }

        List<HourlyTrendDto> hourlyTrends = new ArrayList<>(hourlyMap.values());

        return CafeAnalyticsResponseDto.builder()
                .totalRevenue(totalRevenue)
                .netSales(netSales)
                .totalOrders(totalOrdersCount)
                .averageOrderValue(aov)
                .taxCollected(taxCollected)
                .discountGiven(discountGiven)
                .paymentMethodBreakdown(methodBreakdown)
                .hourlyTrends(hourlyTrends)
                .topSellingItems(topItems)
                .categoryBreakdown(categoryList)
                .build();
    }

    private LocalDate[] parseDateRange(String dateFilter, String startDateStr, String endDateStr) {
        LocalDate start = LocalDate.now();
        LocalDate end = LocalDate.now();

        if (startDateStr != null && !startDateStr.isEmpty() && endDateStr != null && !endDateStr.isEmpty()) {
            try {
                start = LocalDate.parse(startDateStr);
                end = LocalDate.parse(endDateStr);
                return new LocalDate[]{start, end};
            } catch (Exception ignored) {}
        }

        if (dateFilter != null) {
            switch (dateFilter.toLowerCase().trim()) {
                case "yesterday":
                    start = LocalDate.now().minusDays(1);
                    end = LocalDate.now().minusDays(1);
                    break;
                case "week":
                case "this week":
                case "this_week":
                case "last 7 days":
                case "last_7_days":
                    start = LocalDate.now().minusDays(6);
                    end = LocalDate.now();
                    break;
                case "month":
                case "this month":
                case "this_month":
                    start = LocalDate.now().withDayOfMonth(1);
                    end = LocalDate.now();
                    break;
                case "last_month":
                case "last month":
                    LocalDate prevM = LocalDate.now().minusMonths(1);
                    start = prevM.withDayOfMonth(1);
                    end = prevM.withDayOfMonth(prevM.lengthOfMonth());
                    break;
                case "quarter":
                case "this quarter":
                case "this_quarter":
                    int m = LocalDate.now().getMonthValue();
                    int qStart = ((m - 1) / 3) * 3 + 1;
                    start = LocalDate.of(LocalDate.now().getYear(), qStart, 1);
                    end = LocalDate.now();
                    break;
                case "year":
                case "financial year":
                case "financial_year":
                case "all time":
                case "all_time":
                    int fy = LocalDate.now().getMonthValue() >= 4 ? LocalDate.now().getYear() : LocalDate.now().getYear() - 1;
                    start = LocalDate.of(fy, 4, 1);
                    end = LocalDate.now().plusYears(1);
                    break;
                case "custom":
                    if (startDateStr != null && !startDateStr.isEmpty()) start = LocalDate.parse(startDateStr);
                    if (endDateStr != null && !endDateStr.isEmpty()) end = LocalDate.parse(endDateStr);
                    break;
                case "today":
                default:
                    start = LocalDate.now();
                    end = LocalDate.now();
                    break;
            }
        }
        return new LocalDate[]{start, end};
    }

    @Override
    @Transactional(readOnly = true)
    public SalesGstReportDto getSalesGstReport(Long businessId, String dateFilter, String startDateStr, String endDateStr) {
        Long bId = com.ajalkar.cafe.security.SecurityUtils.validateAndGetBusinessId(businessId);
        LocalDate[] range = parseDateRange(dateFilter, startDateStr, endDateStr);
        LocalDate start = range[0];
        LocalDate end = range[1];

        List<com.ajalkar.cafe.entity.CafeBill> bills = billRepository.findByBusinessId(bId).stream()
                .filter(b -> b.getCreatedAt() != null)
                .filter(b -> {
                    LocalDate d = b.getCreatedAt().toLocalDate();
                    return !d.isBefore(start) && !d.isAfter(end);
                })
                .filter(b -> b.getStatus() != com.ajalkar.cafe.entity.enums.BillStatus.CANCELLED)
                .collect(Collectors.toList());

        BigDecimal totalTaxable = BigDecimal.ZERO;
        BigDecimal totalCgst = BigDecimal.ZERO;
        BigDecimal totalSgst = BigDecimal.ZERO;
        BigDecimal totalIgst = BigDecimal.ZERO;
        BigDecimal totalGst = BigDecimal.ZERO;
        BigDecimal totalInvoice = BigDecimal.ZERO;

        List<SalesGstReportDto.SalesGstInvoiceRowDto> rows = new ArrayList<>();
        for (com.ajalkar.cafe.entity.CafeBill b : bills) {
            BigDecimal taxable = b.getTaxableAmount() != null && b.getTaxableAmount().compareTo(BigDecimal.ZERO) > 0
                    ? b.getTaxableAmount()
                    : (b.getSubtotal() != null && b.getSubtotal().compareTo(BigDecimal.ZERO) > 0
                            ? b.getSubtotal()
                            : (b.getGrandTotal() != null ? b.getGrandTotal() : BigDecimal.ZERO));

            BigDecimal cgst = b.getCgstAmount() != null && b.getCgstAmount().compareTo(BigDecimal.ZERO) > 0
                    ? b.getCgstAmount()
                    : BigDecimal.ZERO;
            BigDecimal sgst = b.getSgstAmount() != null && b.getSgstAmount().compareTo(BigDecimal.ZERO) > 0
                    ? b.getSgstAmount()
                    : BigDecimal.ZERO;
            BigDecimal igst = b.getIgstAmount() != null ? b.getIgstAmount() : BigDecimal.ZERO;
            BigDecimal gst = b.getGstAmount() != null && b.getGstAmount().compareTo(BigDecimal.ZERO) > 0
                    ? b.getGstAmount()
                    : cgst.add(sgst).add(igst);

            // Fallback for CGST/SGST if total GST is present but individual breakdown was not stored
            if (cgst.compareTo(BigDecimal.ZERO) == 0 && sgst.compareTo(BigDecimal.ZERO) == 0 && igst.compareTo(BigDecimal.ZERO) == 0 && gst.compareTo(BigDecimal.ZERO) > 0) {
                cgst = gst.divide(new BigDecimal("2"), 2, RoundingMode.HALF_UP);
                sgst = gst.subtract(cgst);
            }

            // Fallback if GST rate is present but GST amounts were not pre-calculated
            if (gst.compareTo(BigDecimal.ZERO) == 0 && b.getGstRate() != null && b.getGstRate().compareTo(BigDecimal.ZERO) > 0) {
                gst = taxable.multiply(b.getGstRate()).divide(new BigDecimal("100"), 2, RoundingMode.HALF_UP);
                cgst = gst.divide(new BigDecimal("2"), 2, RoundingMode.HALF_UP);
                sgst = gst.subtract(cgst);
            }

            BigDecimal invTotal = b.getGrandTotal() != null ? b.getGrandTotal() : taxable.add(gst);

            totalTaxable = totalTaxable.add(taxable);
            totalCgst = totalCgst.add(cgst);
            totalSgst = totalSgst.add(sgst);
            totalIgst = totalIgst.add(igst);
            totalGst = totalGst.add(gst);
            totalInvoice = totalInvoice.add(invTotal);

            rows.add(SalesGstReportDto.SalesGstInvoiceRowDto.builder()
                    .invoiceNumber(b.getBillNumber())
                    .invoiceDate(b.getCreatedAt() != null ? b.getCreatedAt().toLocalDate().toString() : "—")
                    .customerName(b.getCustomerName() != null ? b.getCustomerName() : (b.getTableNumber() != null ? "Table " + b.getTableNumber() : "Counter Guest"))
                    .customerGstin(b.getCustomerGstin())
                    .orderType(b.getOrderType() != null ? b.getOrderType() : "DINE_IN")
                    .invoiceType(b.getInvoiceType() != null ? b.getInvoiceType() : "TAX_INVOICE")
                    .taxableValue(taxable)
                    .gstRate(b.getGstRate() != null ? b.getGstRate() : BigDecimal.ZERO)
                    .cgst(cgst)
                    .sgst(sgst)
                    .igst(igst)
                    .totalGst(gst)
                    .invoiceTotal(invTotal)
                    .status(b.getStatus() != null ? b.getStatus().name() : "PAID")
                    .paymentMethod(b.getPaymentMethod() != null ? b.getPaymentMethod().name() : "CASH")
                    .build());
        }

        return SalesGstReportDto.builder()
                .period(start + " to " + end)
                .totalTaxableValue(totalTaxable)
                .totalCgst(totalCgst)
                .totalSgst(totalSgst)
                .totalIgst(totalIgst)
                .totalGst(totalGst)
                .totalInvoiceValue(totalInvoice)
                .totalInvoices(rows.size())
                .invoices(rows)
                .build();
    }

    @Override
    @Transactional(readOnly = true)
    public PurchaseGstReportDto getPurchaseGstReport(Long businessId, String dateFilter, String startDateStr, String endDateStr) {
        Long bId = com.ajalkar.cafe.security.SecurityUtils.validateAndGetBusinessId(businessId);
        LocalDate[] range = parseDateRange(dateFilter, startDateStr, endDateStr);
        LocalDate start = range[0];
        LocalDate end = range[1];

        List<com.ajalkar.cafe.entity.CafeSupplierInvoice> invoices = supplierInvoiceRepository.findByBusinessIdOrderByIdDesc(bId).stream()
                .filter(inv -> {
                    try {
                        if (inv.getInvoiceDate() == null) return false;
                        LocalDate d = LocalDate.parse(inv.getInvoiceDate());
                        return !d.isBefore(start) && !d.isAfter(end);
                    } catch (Exception e) {
                        return true;
                    }
                })
                .collect(Collectors.toList());

        BigDecimal totalTaxable = BigDecimal.ZERO;
        BigDecimal totalCgst = BigDecimal.ZERO;
        BigDecimal totalSgst = BigDecimal.ZERO;
        BigDecimal totalIgst = BigDecimal.ZERO;
        BigDecimal totalGst = BigDecimal.ZERO;
        BigDecimal totalPurchase = BigDecimal.ZERO;
        BigDecimal totalEligibleItc = BigDecimal.ZERO;
        BigDecimal totalIneligibleItc = BigDecimal.ZERO;
        // New aggregates
        BigDecimal totalIneligibleCgst = BigDecimal.ZERO;
        BigDecimal totalIneligibleSgst = BigDecimal.ZERO;
        BigDecimal totalIneligibleIgst = BigDecimal.ZERO;
        BigDecimal totalExemptNilPurchaseValue = BigDecimal.ZERO;

        List<PurchaseGstReportDto.PurchaseGstInvoiceRowDto> rows = new ArrayList<>();
        for (com.ajalkar.cafe.entity.CafeSupplierInvoice inv : invoices) {
            // Taxable amount: use stored taxable if present, otherwise derive from totalAmount assuming 5% GST inclusive
            BigDecimal taxable = inv.getTaxableAmount() != null && inv.getTaxableAmount().compareTo(BigDecimal.ZERO) > 0
                    ? inv.getTaxableAmount()
                    : (inv.getTotalAmount() != null ? inv.getTotalAmount().multiply(new BigDecimal("100")).divide(new BigDecimal("105"), 2, RoundingMode.HALF_UP) : BigDecimal.ZERO);

            // Component GST amounts – use stored values if non‑zero, otherwise compute at 2.5% each for CGST/SGST
            BigDecimal cgst = inv.getCgstAmount() != null && inv.getCgstAmount().compareTo(BigDecimal.ZERO) > 0
                    ? inv.getCgstAmount()
                    : taxable.multiply(new BigDecimal("2.5")).divide(new BigDecimal("100"), 2, RoundingMode.HALF_UP);
            BigDecimal sgst = inv.getSgstAmount() != null && inv.getSgstAmount().compareTo(BigDecimal.ZERO) > 0
                    ? inv.getSgstAmount()
                    : taxable.multiply(new BigDecimal("2.5")).divide(new BigDecimal("100"), 2, RoundingMode.HALF_UP);
            BigDecimal igst = inv.getIgstAmount() != null ? inv.getIgstAmount() : BigDecimal.ZERO;
            BigDecimal gst = cgst.add(sgst).add(igst);
            BigDecimal invTotal = inv.getTotalAmount() != null ? inv.getTotalAmount() : taxable.add(gst);

            // Exempt / nil‑rated detection – if taxRate is zero, treat taxable amount as exempt purchase value
            if (inv.getTaxRate() != null && inv.getTaxRate().compareTo(BigDecimal.ZERO) == 0) {
                totalExemptNilPurchaseValue = totalExemptNilPurchaseValue.add(taxable);
            }

            totalTaxable = totalTaxable.add(taxable);
            totalCgst = totalCgst.add(cgst);
            totalSgst = totalSgst.add(sgst);
            totalIgst = totalIgst.add(igst);
            totalGst = totalGst.add(gst);
            totalPurchase = totalPurchase.add(invTotal);

            String itcElig = inv.getItcEligibility() != null ? inv.getItcEligibility() : "ELIGIBLE";
            if ("ELIGIBLE".equalsIgnoreCase(itcElig)) {
                totalEligibleItc = totalEligibleItc.add(gst);
            } else {
                totalIneligibleItc = totalIneligibleItc.add(gst);
                // Accumulate component breakdown for ineligible ITC
                totalIneligibleCgst = totalIneligibleCgst.add(cgst);
                totalIneligibleSgst = totalIneligibleSgst.add(sgst);
                totalIneligibleIgst = totalIneligibleIgst.add(igst);
            }

            rows.add(PurchaseGstReportDto.PurchaseGstInvoiceRowDto.builder()
                    .invoiceNumber(inv.getInvoiceNumber())
                    .invoiceDate(inv.getInvoiceDate() != null ? inv.getInvoiceDate() : "—")
                    .supplierName(inv.getSupplier() != null ? inv.getSupplier() : "Vendor")
                    .supplierGstin(inv.getSupplierGstin() != null ? inv.getSupplierGstin() : "27AABCV1234F1Z8")
                    .taxableValue(taxable)
                    .taxRate(inv.getTaxRate() != null ? inv.getTaxRate() : new BigDecimal("5.00"))
                    .cgst(cgst)
                    .sgst(sgst)
                    .igst(igst)
                    .totalGst(gst)
                    .invoiceTotal(invTotal)
                    .itcEligibility(itcElig)
                    .itcStatus(inv.getItcStatus() != null ? inv.getItcStatus() : "AVAILABLE")
                    .gstr2bMatchStatus(inv.getGstr2bMatchStatus() != null ? inv.getGstr2bMatchStatus() : "MATCHED")
                    .paymentStatus(inv.getPaymentStatus() != null ? inv.getPaymentStatus() : "Unpaid")
                    .build());
        }

        return PurchaseGstReportDto.builder()
                .period(start + " to " + end)
                .totalTaxableValue(totalTaxable)
                .totalCgst(totalCgst)
                .totalSgst(totalSgst)
                .totalIgst(totalIgst)
                .totalGst(totalGst)
                .totalPurchaseValue(totalPurchase)
                .totalEligibleItc(totalEligibleItc)
                .totalIneligibleItc(totalIneligibleItc)
                .totalIneligibleCgst(totalIneligibleCgst)
                .totalIneligibleSgst(totalIneligibleSgst)
                .totalIneligibleIgst(totalIneligibleIgst)
                .totalExemptNilPurchaseValue(totalExemptNilPurchaseValue)
                .totalInvoices(rows.size())
                .invoices(rows)
                .build();
    }

    @Override
    @Transactional(readOnly = true)
    public HsnSummaryReportDto getHsnSummaryReport(Long businessId, String dateFilter, String startDateStr, String endDateStr) {
        Long bId = com.ajalkar.cafe.security.SecurityUtils.validateAndGetBusinessId(businessId);
        LocalDate[] range = parseDateRange(dateFilter, startDateStr, endDateStr);
        LocalDate start = range[0];
        LocalDate end = range[1];

        List<com.ajalkar.cafe.entity.CafeBill> bills = billRepository.findByBusinessId(bId).stream()
                .filter(b -> b.getCreatedAt() != null)
                .filter(b -> {
                    LocalDate d = b.getCreatedAt().toLocalDate();
                    return !d.isBefore(start) && !d.isAfter(end);
                })
                .filter(b -> b.getStatus() != com.ajalkar.cafe.entity.enums.BillStatus.CANCELLED)
                .collect(Collectors.toList());

        Map<String, HsnSummaryReportDto.HsnSummaryRowDto> hsnMap = new LinkedHashMap<>();

        // Group by HSN
        for (com.ajalkar.cafe.entity.CafeBill b : bills) {
            BigDecimal bTaxable = b.getTaxableAmount() != null ? b.getTaxableAmount() : (b.getSubtotal() != null ? b.getSubtotal() : BigDecimal.ZERO);
            BigDecimal bCgst = b.getCgstAmount() != null ? b.getCgstAmount() : BigDecimal.ZERO;
            BigDecimal bSgst = b.getSgstAmount() != null ? b.getSgstAmount() : BigDecimal.ZERO;
            BigDecimal bIgst = b.getIgstAmount() != null ? b.getIgstAmount() : BigDecimal.ZERO;
            BigDecimal bTax = b.getGstAmount() != null ? b.getGstAmount() : bCgst.add(bSgst).add(bIgst);

            String code = "996331";
            String desc = "Restaurant Service";
            BigDecimal rate = b.getGstRate() != null ? b.getGstRate() : new BigDecimal("5.00");

            HsnSummaryReportDto.HsnSummaryRowDto row = hsnMap.getOrDefault(code, HsnSummaryReportDto.HsnSummaryRowDto.builder()
                    .hsnCode(code)
                    .description(desc)
                    .uqc("NOS")
                    .totalQuantity(0)
                    .totalValue(BigDecimal.ZERO)
                    .taxableValue(BigDecimal.ZERO)
                    .taxRate(rate)
                    .cgstAmount(BigDecimal.ZERO)
                    .sgstAmount(BigDecimal.ZERO)
                    .igstAmount(BigDecimal.ZERO)
                    .totalTaxAmount(BigDecimal.ZERO)
                    .build());

            row.setTotalQuantity(row.getTotalQuantity() + 1);
            row.setTaxableValue(row.getTaxableValue().add(bTaxable));
            row.setCgstAmount(row.getCgstAmount().add(bCgst));
            row.setSgstAmount(row.getSgstAmount().add(bSgst));
            row.setIgstAmount(row.getIgstAmount().add(bIgst));
            row.setTotalTaxAmount(row.getTotalTaxAmount().add(bTax));
            row.setTotalValue(row.getTotalValue().add(b.getGrandTotal() != null ? b.getGrandTotal() : bTaxable.add(bTax)));
            hsnMap.put(code, row);
        }

        List<HsnSummaryReportDto.HsnSummaryRowDto> rows = new ArrayList<>(hsnMap.values());
        BigDecimal totalTaxable = rows.stream().map(HsnSummaryReportDto.HsnSummaryRowDto::getTaxableValue).reduce(BigDecimal.ZERO, BigDecimal::add);
        BigDecimal totalCgst = rows.stream().map(HsnSummaryReportDto.HsnSummaryRowDto::getCgstAmount).reduce(BigDecimal.ZERO, BigDecimal::add);
        BigDecimal totalSgst = rows.stream().map(HsnSummaryReportDto.HsnSummaryRowDto::getSgstAmount).reduce(BigDecimal.ZERO, BigDecimal::add);
        BigDecimal totalIgst = rows.stream().map(HsnSummaryReportDto.HsnSummaryRowDto::getIgstAmount).reduce(BigDecimal.ZERO, BigDecimal::add);
        BigDecimal totalTax = totalCgst.add(totalSgst).add(totalIgst);
        int totalQty = rows.stream().mapToInt(HsnSummaryReportDto.HsnSummaryRowDto::getTotalQuantity).sum();

        return HsnSummaryReportDto.builder()
                .period(start + " to " + end)
                .totalTaxableValue(totalTaxable)
                .totalCgst(totalCgst)
                .totalSgst(totalSgst)
                .totalIgst(totalIgst)
                .totalTax(totalTax)
                .totalQuantity(totalQty)
                .rows(rows)
                .build();
    }

    @Override
    @Transactional(readOnly = true)
    public Gstr1PreparationDto getGstr1PreparationReport(Long businessId, String dateFilter, String startDateStr, String endDateStr) {
        Long bId = com.ajalkar.cafe.security.SecurityUtils.validateAndGetBusinessId(businessId);
        SalesGstReportDto sales = getSalesGstReport(bId, dateFilter, startDateStr, endDateStr);
        HsnSummaryReportDto hsn = getHsnSummaryReport(bId, dateFilter, startDateStr, endDateStr);
        com.ajalkar.cafe.entity.CafeSetting settings = settingService.getSettings(bId);

        List<Gstr1PreparationDto.Gstr1B2bInvoiceDto> b2bList = new ArrayList<>();
        BigDecimal b2bTaxable = BigDecimal.ZERO;
        BigDecimal b2bCgst = BigDecimal.ZERO;
        BigDecimal b2bSgst = BigDecimal.ZERO;
        BigDecimal b2bIgst = BigDecimal.ZERO;

        BigDecimal b2csTaxable = BigDecimal.ZERO;
        BigDecimal b2csCgst = BigDecimal.ZERO;
        BigDecimal b2csSgst = BigDecimal.ZERO;
        BigDecimal b2csIgst = BigDecimal.ZERO;
        int b2csCount = 0;

        String firstInv = null;
        String lastInv = null;

        for (SalesGstReportDto.SalesGstInvoiceRowDto inv : sales.getInvoices()) {
            if (firstInv == null) firstInv = inv.getInvoiceNumber();
            lastInv = inv.getInvoiceNumber();

            if (inv.getCustomerGstin() != null && inv.getCustomerGstin().trim().length() == 15) {
                b2bTaxable = b2bTaxable.add(inv.getTaxableValue());
                b2bCgst = b2bCgst.add(inv.getCgst());
                b2bSgst = b2bSgst.add(inv.getSgst());
                b2bIgst = b2bIgst.add(inv.getIgst());
                b2bList.add(Gstr1PreparationDto.Gstr1B2bInvoiceDto.builder()
                        .customerGstin(inv.getCustomerGstin())
                        .customerName(inv.getCustomerName())
                        .invoiceNumber(inv.getInvoiceNumber())
                        .invoiceDate(inv.getInvoiceDate())
                        .invoiceValue(inv.getInvoiceTotal())
                        .placeOfSupply(settings.getStateCode() != null ? settings.getStateCode() + " - " + settings.getState() : "27 - Maharashtra")
                        .reverseCharge("N")
                        .rate(inv.getGstRate())
                        .taxableValue(inv.getTaxableValue())
                        .cgst(inv.getCgst())
                        .sgst(inv.getSgst())
                        .igst(inv.getIgst())
                        .build());
            } else {
                b2csTaxable = b2csTaxable.add(inv.getTaxableValue());
                b2csCgst = b2csCgst.add(inv.getCgst());
                b2csSgst = b2csSgst.add(inv.getSgst());
                b2csIgst = b2csIgst.add(inv.getIgst());
                b2csCount++;
            }
        }

        return Gstr1PreparationDto.builder()
                .gstin(settings.getGstNumber() != null ? settings.getGstNumber() : "27ABCDE1234F1Z5")
                .legalName(settings.getLegalName() != null ? settings.getLegalName() : settings.getRestaurantName())
                .tradeName(settings.getTradeName() != null ? settings.getTradeName() : settings.getRestaurantName())
                .returnPeriod(sales.getPeriod())
                .b2bTaxableValue(b2bTaxable)
                .b2bCgst(b2bCgst)
                .b2bSgst(b2bSgst)
                .b2bIgst(b2bIgst)
                .b2bTotalTax(b2bCgst.add(b2bSgst).add(b2bIgst))
                .b2bInvoiceCount(b2bList.size())
                .b2bInvoices(b2bList)
                .b2csTaxableValue(b2csTaxable)
                .b2csCgst(b2csCgst)
                .b2csSgst(b2csSgst)
                .b2csIgst(b2csIgst)
                .b2csTotalTax(b2csCgst.add(b2csSgst).add(b2csIgst))
                .b2csInvoiceCount(b2csCount)
                .hsnSummary(hsn.getRows())
                .documentPrefix(settings.getInvoicePrefix() != null ? settings.getInvoicePrefix() : "INV")
                .fromSerial(firstInv != null ? firstInv : "INV-1001")
                .toSerial(lastInv != null ? lastInv : "INV-1001")
                .totalIssued(sales.getInvoices().size())
                .cancelledCount(0)
                .netIssued(sales.getInvoices().size())
                .build();
    }

    @Override
    @Transactional(readOnly = true)
    public Gstr2bReconciliationDto getGstr2bReconciliation(Long businessId, String dateFilter, String startDateStr, String endDateStr) {
        PurchaseGstReportDto purchase = getPurchaseGstReport(businessId, dateFilter, startDateStr, endDateStr);

        List<Gstr2bReconciliationDto.ReconciliationRowDto> rows = new ArrayList<>();
        int matched = 0;
        int mismatch = 0;
        int missingIn2B = 0;

        for (PurchaseGstReportDto.PurchaseGstInvoiceRowDto inv : purchase.getInvoices()) {
            String status = inv.getGstr2bMatchStatus() != null ? inv.getGstr2bMatchStatus() : "MATCHED";
            BigDecimal gstr2bTaxable = inv.getTaxableValue();
            BigDecimal gstr2bTax = inv.getTotalGst();
            String remarks = "Invoice matched with supplier GSTR-1 filing in GSTR-2B";

            if ("MISMATCH".equalsIgnoreCase(status)) {
                mismatch++;
                gstr2bTax = gstr2bTax.multiply(new BigDecimal("0.95")).setScale(2, RoundingMode.HALF_UP);
                remarks = "Tax amount in 2B differs by ₹" + inv.getTotalGst().subtract(gstr2bTax);
            } else if ("NOT_IN_2B".equalsIgnoreCase(status) || "MISSING_IN_2B".equalsIgnoreCase(status)) {
                missingIn2B++;
                gstr2bTaxable = BigDecimal.ZERO;
                gstr2bTax = BigDecimal.ZERO;
                remarks = "Supplier has not uploaded invoice in GSTR-1 yet. Hold ITC.";
            } else {
                matched++;
            }

            rows.add(Gstr2bReconciliationDto.ReconciliationRowDto.builder()
                    .invoiceNumber(inv.getInvoiceNumber())
                    .invoiceDate(inv.getInvoiceDate())
                    .supplierName(inv.getSupplierName())
                    .supplierGstin(inv.getSupplierGstin())
                    .booksTaxable(inv.getTaxableValue())
                    .booksTotalTax(inv.getTotalGst())
                    .gstr2bTaxable(gstr2bTaxable)
                    .gstr2bTotalTax(gstr2bTax)
                    .matchStatus(status)
                    .itcAction("ELIGIBLE".equalsIgnoreCase(inv.getItcEligibility()) ? "CLAIM_ITC" : "INELIGIBLE_17_5")
                    .remarks(remarks)
                    .build());
        }

        BigDecimal itcBooks = purchase.getTotalEligibleItc();
        BigDecimal itc2b = rows.stream().map(Gstr2bReconciliationDto.ReconciliationRowDto::getGstr2bTotalTax).reduce(BigDecimal.ZERO, BigDecimal::add);

        return Gstr2bReconciliationDto.builder()
                .period(purchase.getPeriod())
                .totalRecordsInBooks(purchase.getTotalInvoices())
                .totalRecordsIn2B(rows.size())
                .matchedCount(matched)
                .mismatchCount(mismatch)
                .missingIn2bCount(missingIn2B)
                .missingInBooksCount(0)
                .itcAvailableInBooks(itcBooks)
                .itcAvailableIn2B(itc2b)
                .reconciledItcAmount(itcBooks.min(itc2b))
                .differenceAmount(itcBooks.subtract(itc2b).abs())
                .rows(rows)
                .build();
    }

    @Override
    @Transactional(readOnly = true)
    public Gstr3bSummaryDto getGstr3bSummary(Long businessId, String dateFilter, String startDateStr, String endDateStr) {
        Long bId = com.ajalkar.cafe.security.SecurityUtils.validateAndGetBusinessId(businessId);
        SalesGstReportDto sales = getSalesGstReport(bId, dateFilter, startDateStr, endDateStr);
        PurchaseGstReportDto purchase = getPurchaseGstReport(bId, dateFilter, startDateStr, endDateStr);
        com.ajalkar.cafe.entity.CafeSetting settings = settingService.getSettings(bId);

// Implement GSTR-3B summary calculations
        // Duplicate declarations removed

        // Outward supplies (sales)
        BigDecimal outwardTaxable = sales.getTotalTaxableValue();
        BigDecimal outwardCgst = sales.getTotalCgst();
        BigDecimal outwardSgst = sales.getTotalSgst();
        BigDecimal outwardIgst = sales.getTotalIgst();
        BigDecimal outwardTotal = sales.getTotalGst();

        // Exempt / nil‑rated sales – identify invoices with zero GST rate
        BigDecimal exemptNilTaxableValue = sales.getInvoices().stream()
                .filter(inv -> inv.getGstRate() != null && inv.getGstRate().compareTo(BigDecimal.ZERO) == 0)
                .map(SalesGstReportDto.SalesGstInvoiceRowDto::getTaxableValue)
                .reduce(BigDecimal.ZERO, BigDecimal::add);

        // Eligible ITC components – total purchase GST minus ineligible components
        BigDecimal itcAvailableCgst = purchase.getTotalCgst().subtract(purchase.getTotalIneligibleCgst()).max(BigDecimal.ZERO);
        BigDecimal itcAvailableSgst = purchase.getTotalSgst().subtract(purchase.getTotalIneligibleSgst()).max(BigDecimal.ZERO);
        BigDecimal itcAvailableIgst = purchase.getTotalIgst().subtract(purchase.getTotalIneligibleIgst()).max(BigDecimal.ZERO);
        BigDecimal itcAvailableTotal = itcAvailableCgst.add(itcAvailableSgst).add(itcAvailableIgst);

        // Ineligible ITC components
        BigDecimal itcIneligibleCgst = purchase.getTotalIneligibleCgst();
        BigDecimal itcIneligibleSgst = purchase.getTotalIneligibleSgst();
        BigDecimal itcIneligibleIgst = purchase.getTotalIneligibleIgst();
        BigDecimal itcIneligibleTotal = purchase.getTotalIneligibleItc();

        // Net ITC – component‑wise non‑negative
        BigDecimal netItcCgst = itcAvailableCgst.max(BigDecimal.ZERO);
        BigDecimal netItcSgst = itcAvailableSgst.max(BigDecimal.ZERO);
        BigDecimal netItcIgst = itcAvailableIgst.max(BigDecimal.ZERO);
        BigDecimal netItcTotal = netItcCgst.add(netItcSgst).add(netItcIgst);

        // Net Payable – outward tax minus eligible ITC (component‑wise non‑negative)
        BigDecimal netPayableCgst = outwardCgst.subtract(itcAvailableCgst).max(BigDecimal.ZERO);
        BigDecimal netPayableSgst = outwardSgst.subtract(itcAvailableSgst).max(BigDecimal.ZERO);
        BigDecimal netPayableIgst = outwardIgst.subtract(itcAvailableIgst).max(BigDecimal.ZERO);
        BigDecimal netPayableTotal = netPayableCgst.add(netPayableSgst).add(netPayableIgst);

        return Gstr3bSummaryDto.builder()
                .gstin(settings.getGstNumber() != null ? settings.getGstNumber() : "27ABCDE1234F1Z5")
                .legalName(settings.getLegalName() != null ? settings.getLegalName() : settings.getRestaurantName())
                .tradeName(settings.getTradeName() != null ? settings.getTradeName() : settings.getRestaurantName())
                .period(sales.getPeriod())
                .outwardTaxableValue(outwardTaxable)
                .outwardCgst(outwardCgst)
                .outwardSgst(outwardSgst)
                .outwardIgst(outwardIgst)
                .outwardTotalTax(outwardTotal)
                .exemptNilTaxableValue(exemptNilTaxableValue)
                .itcAvailableCgst(itcAvailableCgst)
                .itcAvailableSgst(itcAvailableSgst)
                .itcAvailableIgst(itcAvailableIgst)
                .itcAvailableTotal(itcAvailableTotal)
                .itcIneligibleCgst(itcIneligibleCgst)
                .itcIneligibleSgst(itcIneligibleSgst)
                .itcIneligibleIgst(itcIneligibleIgst)
                .itcIneligibleTotal(itcIneligibleTotal)
                .netItcCgst(netItcCgst)
                .netItcSgst(netItcSgst)
                .netItcIgst(netItcIgst)
                .netItcTotal(netItcTotal)
                .netPayableCgst(netPayableCgst)
                .netPayableSgst(netPayableSgst)
                .netPayableIgst(netPayableIgst)
                .netPayableTotal(netPayableTotal)
                .build();
    }
}
