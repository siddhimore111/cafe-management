package com.ajalkar.cafe.platform.service;

import com.ajalkar.cafe.entity.CafeBranch;
import com.ajalkar.cafe.entity.CafeBusiness;
import com.ajalkar.cafe.exception.ResourceNotFoundException;
import com.ajalkar.cafe.platform.dto.PlatformPaymentDto;
import com.ajalkar.cafe.platform.entity.PlatformInvoice;
import com.ajalkar.cafe.platform.entity.PlatformPayment;
import com.ajalkar.cafe.platform.entity.PlatformSetting;
import com.ajalkar.cafe.platform.entity.Product;
import com.ajalkar.cafe.platform.entity.SubscriptionPlan;
import com.ajalkar.cafe.platform.repository.PlatformInvoiceRepository;
import com.ajalkar.cafe.platform.repository.PlatformSettingRepository;
import com.ajalkar.cafe.platform.repository.ProductRepository;
import com.ajalkar.cafe.platform.repository.SubscriptionPlanRepository;
import com.ajalkar.cafe.repository.CafeBranchRepository;
import com.ajalkar.cafe.repository.CafeBusinessRepository;
import com.lowagie.text.*;
import com.lowagie.text.pdf.PdfPCell;
import com.lowagie.text.pdf.PdfPTable;
import com.lowagie.text.pdf.PdfWriter;
import lombok.RequiredArgsConstructor;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.PageImpl;
import org.springframework.data.domain.PageRequest;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.awt.Color;
import java.io.ByteArrayOutputStream;
import java.time.LocalDateTime;
import java.time.ZoneOffset;
import java.time.format.DateTimeFormatter;
import java.util.Comparator;
import java.util.List;
import java.util.Optional;

@Service
@RequiredArgsConstructor
public class PlatformInvoiceService {

    private final PlatformInvoiceRepository invoiceRepository;
    private final CafeBusinessRepository businessRepository;
    private final CafeBranchRepository branchRepository;
    private final ProductRepository productRepository;
    private final SubscriptionPlanRepository planRepository;
    private final PlatformSettingRepository settingRepository;

    @Transactional
    public PlatformInvoice ensureInvoiceForPayment(PlatformPayment payment) {
        Optional<PlatformInvoice> existing = invoiceRepository.findByPaymentId(payment.getId());
        if (existing.isPresent()) {
            return existing.get();
        }

        CafeBusiness biz = businessRepository.findById(payment.getBusinessId()).orElse(null);
        CafeBranch branch = branchRepository.findById(payment.getBranchId()).orElse(null);
        Product prod = productRepository.findById(payment.getProductId()).orElse(null);
        SubscriptionPlan plan = planRepository.findById(payment.getPlanId()).orElse(null);

        String platformGstin = getSetting("gst.platform_gstin", "27ABCDE1234F1Z5");
        String platformStateCode = getSetting("gst.platform_state_code", "27");
        String bizGstin = biz != null ? biz.getGstin() : null;
        String bizStateCode = (bizGstin != null && bizGstin.length() >= 2) ? bizGstin.substring(0, 2) : platformStateCode;
        boolean interState = payment.getIgstAmount() != null && payment.getIgstAmount().signum() > 0;
        String placeOfSupply = biz != null && biz.getState() != null ? bizStateCode + " - " + biz.getState() : platformStateCode + " - Maharashtra";

        String invNo = generateUniqueInvoiceNumber();
        LocalDateTime nowUtc = LocalDateTime.now(ZoneOffset.UTC);

        PlatformInvoice invoice = PlatformInvoice.builder()
                .invoiceNumber(invNo)
                .paymentId(payment.getId())
                .businessId(payment.getBusinessId())
                .branchId(payment.getBranchId())
                .subscriptionId(payment.getSubscriptionId())
                .productName(prod != null ? prod.getName() : "Cafe Management System")
                .planName(plan != null ? plan.getName() : "Subscription Plan")
                .businessName(biz != null ? biz.getBusinessName() : "Business #" + payment.getBusinessId())
                .branchName(branch != null ? branch.getBranchName() : "Branch #" + payment.getBranchId())
                .businessGstin(bizGstin)
                .platformGstin(platformGstin)
                .placeOfSupply(placeOfSupply)
                .isInterState(interState)
                .baseAmount(payment.getBaseAmount())
                .discountAmount(payment.getDiscountAmount())
                .taxableAmount(payment.getTaxableAmount())
                .gstRate(payment.getGstRate())
                .cgstAmount(payment.getCgstAmount())
                .sgstAmount(payment.getSgstAmount())
                .igstAmount(payment.getIgstAmount())
                .finalAmount(payment.getTotalAmount())
                .paymentStatus(payment.getStatus())
                .transactionId(payment.getGatewayPaymentId() != null ? payment.getGatewayPaymentId() : payment.getPaymentRef())
                .issuedAtUtc(nowUtc)
                .dueDateUtc(nowUtc)
                .build();

        return invoiceRepository.save(invoice);
    }

    @Transactional(readOnly = true)
    public Page<PlatformPaymentDto.InvoiceSummary> listInvoices(Long businessId, String search, int page, int size) {
        String q = search != null ? search.trim().toLowerCase() : "";
        List<PlatformInvoice> filtered = invoiceRepository.findAll().stream()
                .filter(i -> businessId == null || businessId.equals(i.getBusinessId()))
                .filter(i -> q.isEmpty()
                        || i.getInvoiceNumber().toLowerCase().contains(q)
                        || i.getBusinessName().toLowerCase().contains(q)
                        || i.getBranchName().toLowerCase().contains(q))
                .sorted(Comparator.comparing(PlatformInvoice::getId).reversed())
                .toList();

        int safePage = Math.max(0, page);
        int safeSize = Math.min(100, Math.max(1, size));
        int from = Math.min(safePage * safeSize, filtered.size());
        int to = Math.min(from + safeSize, filtered.size());
        return new PageImpl<>(filtered.subList(from, to).stream().map(this::toDto).toList(),
                PageRequest.of(safePage, safeSize), filtered.size());
    }

    @Transactional(readOnly = true)
    public PlatformPaymentDto.InvoiceSummary getInvoice(Long id) {
        PlatformInvoice inv = invoiceRepository.findById(id)
                .orElseThrow(() -> new ResourceNotFoundException("Invoice not found"));
        return toDto(inv);
    }

    @Transactional(readOnly = true)
    public byte[] generateInvoicePdf(Long id) {
        PlatformInvoice inv = invoiceRepository.findById(id)
                .orElseThrow(() -> new ResourceNotFoundException("Invoice not found"));

        try (ByteArrayOutputStream baos = new ByteArrayOutputStream()) {
            Document doc = new Document(PageSize.A4, 36, 36, 36, 36);
            PdfWriter.getInstance(doc, baos);
            doc.open();

            Font titleFont = FontFactory.getFont(FontFactory.HELVETICA_BOLD, 18, new Color(15, 23, 42));
            Font headFont = FontFactory.getFont(FontFactory.HELVETICA_BOLD, 11, Color.WHITE);
            Font boldFont = FontFactory.getFont(FontFactory.HELVETICA_BOLD, 10, new Color(15, 23, 42));
            Font normalFont = FontFactory.getFont(FontFactory.HELVETICA, 10, new Color(51, 65, 85));

            String companyName = getSetting("platform.company_name", "Ajalkar InfoTech SaaS Platform");
            String companyAddress = getSetting("platform.address", "Pune, Maharashtra, India");
            String companyEmail = getSetting("platform.email", "support@ajalkar.com");

            Paragraph title = new Paragraph("TAX INVOICE (SUBSCRIPTION)", titleFont);
            title.setSpacingAfter(4);
            doc.add(title);

            doc.add(new Paragraph(companyName + " | GSTIN: " + (inv.getPlatformGstin() != null ? inv.getPlatformGstin() : "-"), boldFont));
            doc.add(new Paragraph(companyAddress + " | " + companyEmail, normalFont));
            doc.add(new Paragraph(" "));

            PdfPTable metaTable = new PdfPTable(2);
            metaTable.setWidthPercentage(100);
            metaTable.addCell(cell("Invoice Number: " + inv.getInvoiceNumber(), boldFont));
            metaTable.addCell(cell("Issued (UTC): " + inv.getIssuedAtUtc().format(DateTimeFormatter.ofPattern("yyyy-MM-dd HH:mm")), normalFont));
            metaTable.addCell(cell("Billed To: " + inv.getBusinessName() + " (" + inv.getBranchName() + ")", boldFont));
            metaTable.addCell(cell("Business GSTIN: " + (inv.getBusinessGstin() != null ? inv.getBusinessGstin() : "Unregistered"), normalFont));
            metaTable.addCell(cell("Place of Supply: " + (inv.getPlaceOfSupply() != null ? inv.getPlaceOfSupply() : "-"), normalFont));
            metaTable.addCell(cell("Transaction ID: " + (inv.getTransactionId() != null ? inv.getTransactionId() : "-"), normalFont));
            metaTable.setSpacingAfter(14);
            doc.add(metaTable);

            PdfPTable itemTable = new PdfPTable(5);
            itemTable.setWidthPercentage(100);
            itemTable.setWidths(new float[]{3.2f, 2.2f, 1.4f, 1.4f, 1.8f});

            for (String h : List.of("Product & Plan", "Branch", "Base (INR)", "Discount", "Taxable (INR)")) {
                PdfPCell hc = new PdfPCell(new Phrase(h, headFont));
                hc.setBackgroundColor(new Color(79, 70, 229));
                hc.setPadding(7);
                itemTable.addCell(hc);
            }
            itemTable.addCell(cell(inv.getProductName() + " - " + inv.getPlanName(), normalFont));
            itemTable.addCell(cell(inv.getBranchName(), normalFont));
            itemTable.addCell(cell(inv.getBaseAmount().toPlainString(), normalFont));
            itemTable.addCell(cell(inv.getDiscountAmount().toPlainString(), normalFont));
            itemTable.addCell(cell(inv.getTaxableAmount().toPlainString(), normalFont));
            itemTable.setSpacingAfter(14);
            doc.add(itemTable);

            PdfPTable taxTable = new PdfPTable(2);
            taxTable.setWidthPercentage(50);
            taxTable.setHorizontalAlignment(Element.ALIGN_RIGHT);
            taxTable.addCell(cell("Taxable Amount", normalFont));
            taxTable.addCell(cell("INR " + inv.getTaxableAmount().toPlainString(), normalFont));
            if (Boolean.TRUE.equals(inv.getIsInterState())) {
                taxTable.addCell(cell("IGST (" + inv.getGstRate() + "%)", normalFont));
                taxTable.addCell(cell("INR " + inv.getIgstAmount().toPlainString(), normalFont));
            } else {
                taxTable.addCell(cell("CGST", normalFont));
                taxTable.addCell(cell("INR " + inv.getCgstAmount().toPlainString(), normalFont));
                taxTable.addCell(cell("SGST", normalFont));
                taxTable.addCell(cell("INR " + inv.getSgstAmount().toPlainString(), normalFont));
            }
            taxTable.addCell(cell("Total Invoice Amount", boldFont));
            taxTable.addCell(cell("INR " + inv.getFinalAmount().toPlainString(), boldFont));
            taxTable.addCell(cell("Payment Status", boldFont));
            taxTable.addCell(cell(inv.getPaymentStatus(), boldFont));
            doc.add(taxTable);

            doc.add(new Paragraph(" "));
            doc.add(new Paragraph("This is a computer-generated GST tax invoice for SaaS software subscription.", normalFont));
            doc.close();
            return baos.toByteArray();
        } catch (Exception ex) {
            throw new IllegalStateException("Failed to generate invoice PDF", ex);
        }
    }

    public PlatformPaymentDto.InvoiceSummary toDto(PlatformInvoice inv) {
        return PlatformPaymentDto.InvoiceSummary.builder()
                .id(inv.getId())
                .invoiceNumber(inv.getInvoiceNumber())
                .paymentId(inv.getPaymentId())
                .businessId(inv.getBusinessId())
                .branchId(inv.getBranchId())
                .businessName(inv.getBusinessName())
                .branchName(inv.getBranchName())
                .productName(inv.getProductName())
                .planName(inv.getPlanName())
                .businessGstin(inv.getBusinessGstin())
                .platformGstin(inv.getPlatformGstin())
                .placeOfSupply(inv.getPlaceOfSupply())
                .isInterState(inv.getIsInterState())
                .baseAmount(inv.getBaseAmount())
                .discountAmount(inv.getDiscountAmount())
                .taxableAmount(inv.getTaxableAmount())
                .gstRate(inv.getGstRate())
                .cgstAmount(inv.getCgstAmount())
                .sgstAmount(inv.getSgstAmount())
                .igstAmount(inv.getIgstAmount())
                .finalAmount(inv.getFinalAmount())
                .paymentStatus(inv.getPaymentStatus())
                .transactionId(inv.getTransactionId())
                .issuedAtUtc(inv.getIssuedAtUtc())
                .build();
    }

    private PdfPCell cell(String text, Font f) {
        PdfPCell c = new PdfPCell(new Phrase(text != null ? text : "", f));
        c.setPadding(6);
        return c;
    }

    private String generateUniqueInvoiceNumber() {
        String datePart = LocalDateTime.now(ZoneOffset.UTC).format(DateTimeFormatter.ofPattern("yyyyMMdd"));
        long count = invoiceRepository.count() + 1;
        String candidate = "SA-INV-" + datePart + "-" + String.format("%04d", count);
        while (invoiceRepository.findByInvoiceNumber(candidate).isPresent()) {
            count++;
            candidate = "SA-INV-" + datePart + "-" + String.format("%04d", count);
        }
        return candidate;
    }

    private String getSetting(String key, String fallback) {
        return settingRepository.findBySettingKey(key)
                .map(PlatformSetting::getSettingValue)
                .filter(v -> v != null && !v.isBlank())
                .orElse(fallback);
    }
}
