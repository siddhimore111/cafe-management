package com.ajalkar.cafe.service;

import com.ajalkar.cafe.dto.DailyReportDataDto;
import com.ajalkar.cafe.entity.CafeBill;
import com.ajalkar.cafe.entity.CafeBranch;
import com.ajalkar.cafe.entity.CafeExpense;
import com.ajalkar.cafe.entity.CafeSetting;
import com.ajalkar.cafe.entity.enums.BillStatus;
import com.ajalkar.cafe.entity.enums.PaymentMethod;
import com.ajalkar.cafe.repository.CafeBillRepository;
import com.ajalkar.cafe.repository.CafeBranchRepository;
import com.ajalkar.cafe.repository.CafeExpenseRepository;
import com.ajalkar.cafe.repository.CafeSettingRepository;
import lombok.RequiredArgsConstructor;
import lombok.extern.slf4j.Slf4j;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.math.BigDecimal;
import java.math.RoundingMode;
import java.time.LocalDate;
import java.time.LocalDateTime;
import java.util.*;
import java.util.stream.Collectors;

@Slf4j
@Service
@RequiredArgsConstructor
public class CafeDailyReportDataService {

    private final CafeBillRepository billRepository;
    private final CafeExpenseRepository expenseRepository;
    private final CafeBranchRepository branchRepository;
    private final CafeSettingRepository settingRepository;

    @Transactional(readOnly = true)
    public DailyReportDataDto compileDailyReport(Long businessId, Long branchId, LocalDate reportDate) {
        Long bId = (businessId != null) ? businessId : 1L;
        LocalDate targetDate = (reportDate != null) ? reportDate : LocalDate.now();

        LocalDateTime startDateTime = targetDate.atStartOfDay();
        LocalDateTime endDateTime = targetDate.atTime(23, 59, 59, 999999999);

        // Fetch Business Metadata
        Optional<CafeSetting> settingOpt = settingRepository.findByBusinessId(bId);
        String businessName = settingOpt.map(CafeSetting::getRestaurantName).filter(s -> !s.isBlank()).orElse("AJALKAR Cafe & Restaurant");
        String gstin = settingOpt.map(CafeSetting::getGstNumber).orElse("27ABCDE1234F1Z5");
        String address = settingOpt.map(CafeSetting::getAddress).orElse("Main Road, City");
        String phone = settingOpt.map(CafeSetting::getPhone).orElse("9876543210");

        // Map Branches
        List<CafeBranch> branches = branchRepository.findByBusinessId(bId);
        Map<Long, String> branchNames = branches.stream()
                .collect(Collectors.toMap(CafeBranch::getId, CafeBranch::getBranchName, (a, b) -> a));

        String targetBranchName = "All Branches (Combined)";
        if (branchId != null) {
            targetBranchName = branchNames.getOrDefault(branchId, "Branch #" + branchId);
        }

        // 1. Fetch Bills for Target Date
        List<CafeBill> rawBills;
        if (branchId != null) {
            rawBills = billRepository.findByBusinessIdAndBranchIdAndCreatedAtBetween(bId, branchId, startDateTime, endDateTime);
        } else {
            rawBills = billRepository.findByBusinessIdAndCreatedAtBetween(bId, startDateTime, endDateTime);
        }

        // Initialize Aggregators
        int totalBills = rawBills.size();
        int paidBills = 0;
        BigDecimal grossSales = BigDecimal.ZERO;
        BigDecimal totalDiscount = BigDecimal.ZERO;
        BigDecimal taxableAmount = BigDecimal.ZERO;
        BigDecimal cgstAmount = BigDecimal.ZERO;
        BigDecimal sgstAmount = BigDecimal.ZERO;
        BigDecimal igstAmount = BigDecimal.ZERO;
        BigDecimal totalGstAmount = BigDecimal.ZERO;
        BigDecimal roundOff = BigDecimal.ZERO;
        BigDecimal netRevenue = BigDecimal.ZERO;

        BigDecimal cashTotal = BigDecimal.ZERO;
        BigDecimal upiTotal = BigDecimal.ZERO;
        BigDecimal cardTotal = BigDecimal.ZERO;
        BigDecimal otherPaymentTotal = BigDecimal.ZERO;

        List<DailyReportDataDto.BillDetailItem> billDetailList = new ArrayList<>();

        for (CafeBill bill : rawBills) {
            BigDecimal subtotal = bill.getSubtotal() != null ? bill.getSubtotal() : BigDecimal.ZERO;
            BigDecimal discount = bill.getDiscountAmount() != null ? bill.getDiscountAmount() : BigDecimal.ZERO;
            BigDecimal taxable = bill.getTaxableAmount() != null ? bill.getTaxableAmount() : subtotal.subtract(discount);
            BigDecimal cgst = bill.getCgstAmount() != null ? bill.getCgstAmount() : BigDecimal.ZERO;
            BigDecimal sgst = bill.getSgstAmount() != null ? bill.getSgstAmount() : BigDecimal.ZERO;
            BigDecimal igst = bill.getIgstAmount() != null ? bill.getIgstAmount() : BigDecimal.ZERO;
            BigDecimal totalTax = bill.getGstAmount() != null ? bill.getGstAmount() : cgst.add(sgst).add(igst);
            BigDecimal ro = bill.getRoundOff() != null ? bill.getRoundOff() : BigDecimal.ZERO;
            BigDecimal grandTotal = bill.getGrandTotal() != null ? bill.getGrandTotal() : subtotal.subtract(discount).add(totalTax).add(ro);

            boolean isPaid = bill.getStatus() == BillStatus.PAID || "PAID".equalsIgnoreCase(String.valueOf(bill.getStatus()));

            grossSales = grossSales.add(subtotal);
            totalDiscount = totalDiscount.add(discount);
            taxableAmount = taxableAmount.add(taxable);
            cgstAmount = cgstAmount.add(cgst);
            sgstAmount = sgstAmount.add(sgst);
            igstAmount = igstAmount.add(igst);
            totalGstAmount = totalGstAmount.add(totalTax);
            roundOff = roundOff.add(ro);

            if (isPaid) {
                paidBills++;
                netRevenue = netRevenue.add(grandTotal);

                PaymentMethod pm = bill.getPaymentMethod();
                if (pm == PaymentMethod.CASH) {
                    cashTotal = cashTotal.add(grandTotal);
                } else if (pm == PaymentMethod.UPI) {
                    upiTotal = upiTotal.add(grandTotal);
                } else if (pm == PaymentMethod.CARD) {
                    cardTotal = cardTotal.add(grandTotal);
                } else {
                    cashTotal = cashTotal.add(grandTotal);
                }
            }

            String bName = branchNames.getOrDefault(bill.getBranchId(), "Main Branch");

            billDetailList.add(DailyReportDataDto.BillDetailItem.builder()
                    .billNumber(bill.getBillNumber() != null ? bill.getBillNumber() : bill.getId())
                    .orderNumber(bill.getOrderNumber() != null ? bill.getOrderNumber() : "-")
                    .branchName(bName)
                    .time(bill.getCreatedAt())
                    .customerName(bill.getCustomerName() != null ? bill.getCustomerName() : "Walk-in Guest")
                    .customerGstin(bill.getCustomerGstin() != null ? bill.getCustomerGstin() : "-")
                    .orderType(bill.getOrderType() != null ? bill.getOrderType() : "DINE_IN")
                    .paymentMethod(bill.getPaymentMethod() != null ? bill.getPaymentMethod().name() : "UNPAID")
                    .subtotal(subtotal)
                    .discount(discount)
                    .taxableValue(taxable)
                    .cgstRate(bill.getCgstRate() != null ? bill.getCgstRate() : BigDecimal.ZERO)
                    .cgstAmount(cgst)
                    .sgstRate(bill.getSgstRate() != null ? bill.getSgstRate() : BigDecimal.ZERO)
                    .sgstAmount(sgst)
                    .igstRate(bill.getIgstRate() != null ? bill.getIgstRate() : BigDecimal.ZERO)
                    .igstAmount(igst)
                    .totalGst(totalTax)
                    .grandTotal(grandTotal)
                    .status(String.valueOf(bill.getStatus()))
                    .build());
        }

        // 2. Fetch Expenses for Target Date
        List<CafeExpense> rawExpenses;
        if (branchId != null) {
            rawExpenses = expenseRepository.findByBusinessIdAndBranchIdAndExpenseDateBetween(bId, branchId, targetDate, targetDate);
        } else {
            rawExpenses = expenseRepository.findByBusinessIdAndExpenseDateBetween(bId, targetDate, targetDate);
        }

        BigDecimal totalExpenses = BigDecimal.ZERO;
        Map<String, BigDecimal> expenseCategories = new LinkedHashMap<>();
        List<DailyReportDataDto.ExpenseDetailItem> expenseDetailList = new ArrayList<>();

        for (CafeExpense exp : rawExpenses) {
            BigDecimal amt = exp.getAmount() != null ? exp.getAmount() : BigDecimal.ZERO;
            totalExpenses = totalExpenses.add(amt);

            String cat = (exp.getCategory() != null && !exp.getCategory().isBlank()) ? exp.getCategory() : "General";
            expenseCategories.put(cat, expenseCategories.getOrDefault(cat, BigDecimal.ZERO).add(amt));

            String bName = branchNames.getOrDefault(exp.getBranchId(), !branches.isEmpty() ? branches.get(0).getBranchName() : "Main Branch");

            expenseDetailList.add(DailyReportDataDto.ExpenseDetailItem.builder()
                    .voucherCode(exp.getVoucherCode() != null ? exp.getVoucherCode() : "EXP-" + exp.getId())
                    .branchName(bName)
                    .category(cat)
                    .title(exp.getTitle() != null ? exp.getTitle() : "Expense Item")
                    .vendor(exp.getVendor() != null ? exp.getVendor() : "-")
                    .paymentMode(exp.getPaymentMode() != null ? exp.getPaymentMode() : "CASH")
                    .amount(amt)
                    .notes(exp.getNotes() != null ? exp.getNotes() : "")
                    .build());
        }

        // 3. Profit & Loss Computation
        BigDecimal netProfitLoss = netRevenue.subtract(totalExpenses);
        boolean isProfitable = netProfitLoss.compareTo(BigDecimal.ZERO) >= 0;
        BigDecimal profitMarginPercent = BigDecimal.ZERO;
        if (netRevenue.compareTo(BigDecimal.ZERO) > 0) {
            profitMarginPercent = netProfitLoss.multiply(BigDecimal.valueOf(100))
                    .divide(netRevenue, 2, RoundingMode.HALF_UP);
        }

        // 4. Multi-Branch Summary Breakdown (if generating for All Branches)
        List<DailyReportDataDto.BranchSummaryItem> branchSummaryList = new ArrayList<>();
        if (branchId == null && !branches.isEmpty()) {
            for (CafeBranch b : branches) {
                Long brId = b.getId();
                List<CafeBill> brBills = rawBills.stream()
                        .filter(bill -> Objects.equals(bill.getBranchId(), brId))
                        .collect(Collectors.toList());

                BigDecimal brSales = brBills.stream()
                        .filter(bill -> bill.getStatus() == BillStatus.PAID || "PAID".equalsIgnoreCase(String.valueOf(bill.getStatus())))
                        .map(bill -> bill.getGrandTotal() != null ? bill.getGrandTotal() : BigDecimal.ZERO)
                        .reduce(BigDecimal.ZERO, BigDecimal::add);

                BigDecimal brGst = brBills.stream()
                        .map(bill -> bill.getGstAmount() != null ? bill.getGstAmount() : BigDecimal.ZERO)
                        .reduce(BigDecimal.ZERO, BigDecimal::add);

                BigDecimal brExp = rawExpenses.stream()
                        .filter(exp -> Objects.equals(exp.getBranchId(), brId))
                        .map(exp -> exp.getAmount() != null ? exp.getAmount() : BigDecimal.ZERO)
                        .reduce(BigDecimal.ZERO, BigDecimal::add);

                branchSummaryList.add(DailyReportDataDto.BranchSummaryItem.builder()
                        .branchId(brId)
                        .branchName(b.getBranchName())
                        .billCount(brBills.size())
                        .sales(brSales)
                        .gst(brGst)
                        .expenses(brExp)
                        .netProfit(brSales.subtract(brExp))
                        .build());
            }
        }

        return DailyReportDataDto.builder()
                .businessId(bId)
                .branchId(branchId)
                .businessName(businessName)
                .branchName(targetBranchName)
                .gstin(gstin)
                .address(address)
                .phone(phone)
                .reportDate(targetDate)
                .generatedAt(LocalDateTime.now())
                .totalBillsCount(totalBills)
                .paidBillsCount(paidBills)
                .grossSales(grossSales)
                .totalDiscount(totalDiscount)
                .taxableAmount(taxableAmount)
                .cgstAmount(cgstAmount)
                .sgstAmount(sgstAmount)
                .igstAmount(igstAmount)
                .totalGstAmount(totalGstAmount)
                .roundOff(roundOff)
                .netRevenue(netRevenue)
                .cashTotal(cashTotal)
                .upiTotal(upiTotal)
                .cardTotal(cardTotal)
                .otherPaymentTotal(otherPaymentTotal)
                .totalExpenses(totalExpenses)
                .expenseCategoryBreakdown(expenseCategories)
                .netProfitLoss(netProfitLoss)
                .profitMarginPercent(profitMarginPercent)
                .isProfitable(isProfitable)
                .bills(billDetailList)
                .expenses(expenseDetailList)
                .branchSummaries(branchSummaryList)
                .build();
    }
}
