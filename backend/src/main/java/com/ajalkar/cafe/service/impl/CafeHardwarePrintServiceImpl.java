package com.ajalkar.cafe.service.impl;

import com.ajalkar.cafe.dto.CafePrinterDeviceDto;
import com.ajalkar.cafe.dto.HardwarePrintRequestDto;
import com.ajalkar.cafe.dto.HardwarePrintResponseDto;
import com.ajalkar.cafe.entity.CafeBill;
import com.ajalkar.cafe.entity.CafeOrder;
import com.ajalkar.cafe.entity.CafeOrderItem;
import com.ajalkar.cafe.entity.CafeSetting;
import com.ajalkar.cafe.exception.ResourceNotFoundException;
import com.ajalkar.cafe.repository.CafeBillRepository;
import com.ajalkar.cafe.repository.CafeOrderRepository;
import com.ajalkar.cafe.service.CafeHardwarePrintService;
import com.ajalkar.cafe.service.CafeSettingService;
import lombok.extern.slf4j.Slf4j;
import org.springframework.stereotype.Service;

import javax.print.*;
import javax.print.attribute.HashPrintRequestAttributeSet;
import javax.print.attribute.PrintRequestAttributeSet;
import javax.print.attribute.standard.Copies;
import java.awt.*;
import java.awt.print.*;
import java.io.ByteArrayInputStream;
import java.math.BigDecimal;
import java.time.LocalDateTime;
import java.time.format.DateTimeFormatter;
import java.util.*;
import java.util.List;

@Slf4j
@Service
public class CafeHardwarePrintServiceImpl implements CafeHardwarePrintService {

    private final CafeSettingService settingService;
    private final CafeBillRepository billRepository;
    private final CafeOrderRepository orderRepository;

    public CafeHardwarePrintServiceImpl(CafeSettingService settingService,
                                        CafeBillRepository billRepository,
                                        CafeOrderRepository orderRepository) {
        this.settingService = settingService;
        this.billRepository = billRepository;
        this.orderRepository = orderRepository;
    }

    private static final DateTimeFormatter DATE_TIME_FMT = DateTimeFormatter.ofPattern("dd-MMM-yyyy hh:mm a");

    @Override
    public List<CafePrinterDeviceDto> getConnectedPrinters() {
        List<CafePrinterDeviceDto> result = new ArrayList<>();
        try {
            PrintService[] services = PrintServiceLookup.lookupPrintServices(null, null);
            PrintService defaultService = PrintServiceLookup.lookupDefaultPrintService();
            String defaultName = defaultService != null ? defaultService.getName() : "";

            for (PrintService service : services) {
                String name = service.getName();
                boolean isDefault = name.equalsIgnoreCase(defaultName);
                String lower = name.toLowerCase();

                boolean isThermal = lower.contains("pos")
                        || lower.contains("thermal")
                        || lower.contains("receipt")
                        || lower.contains("t82")
                        || lower.contains("rp32")
                        || lower.contains("80")
                        || lower.contains("58")
                        || lower.contains("esc")
                        || lower.contains("xprinter")
                        || lower.contains("tvs")
                        || lower.contains("epson");

                result.add(CafePrinterDeviceDto.builder()
                        .name(name)
                        .isDefault(isDefault)
                        .status("READY")
                        .description(service.toString())
                        .isThermalCandidate(isThermal)
                        .build());
            }
        } catch (Exception ex) {
            log.error("Failed to query host print services", ex);
        }
        return result;
    }

    @Override
    public HardwarePrintResponseDto printBill(Long businessId, String billId, HardwarePrintRequestDto request) {
        if (request == null) request = new HardwarePrintRequestDto();

        Long bId = com.ajalkar.cafe.security.SecurityUtils.validateAndGetBusinessId(businessId);
        CafeSetting setting = settingService.getSettings(bId);

        CafeBill bill = billRepository.findById(billId)
                .orElseThrow(() -> new ResourceNotFoundException("Bill not found with ID: " + billId));

        List<CafeOrderItem> items = Collections.emptyList();
        if (bill.getOrderId() != null) {
            CafeOrder order = orderRepository.findById(bill.getOrderId()).orElse(null);
            if (order != null && order.getItems() != null) {
                items = new ArrayList<>(order.getItems());
            }
        }

        PrintService printService = resolvePrintService(request.getPrinterName(), setting, false);
        String paperWidth = request.getPaperWidth() != null ? request.getPaperWidth() :
                (setting.getReceiptPrinter() != null && setting.getReceiptPrinter().contains("58mm") ? "58mm" : "80mm");

        int copies = request.getCopies() != null && request.getCopies() > 0 ? request.getCopies() :
                (setting.getReceiptCopies() != null && setting.getReceiptCopies().equals("2") ? 2 : 1);

        try {
            printReceiptViaGraphics(printService, setting, bill, items, paperWidth, copies);

            // Optional raw ESC/POS cut and drawer pulse
            if (Boolean.TRUE.equals(request.getCutPaper()) || Boolean.TRUE.equals(request.getOpenCashDrawer())) {
                sendRawEscPosSignals(printService, Boolean.TRUE.equals(request.getCutPaper()), Boolean.TRUE.equals(request.getOpenCashDrawer()));
            }

            return HardwarePrintResponseDto.builder()
                    .success(true)
                    .printerUsed(printService.getName())
                    .message("Bill #" + bill.getBillNumber() + " sent successfully to " + printService.getName() + " (" + copies + " copy/copies)")
                    .jobId(UUID.randomUUID().toString())
                    .timestamp(LocalDateTime.now().format(DATE_TIME_FMT))
                    .build();
        } catch (Exception ex) {
            log.error("Failed to print bill on printer: " + printService.getName(), ex);
            return HardwarePrintResponseDto.builder()
                    .success(false)
                    .printerUsed(printService.getName())
                    .message("Print failed: " + ex.getMessage())
                    .timestamp(LocalDateTime.now().format(DATE_TIME_FMT))
                    .build();
        }
    }

    @Override
    public HardwarePrintResponseDto printKot(Long businessId, Long orderId, HardwarePrintRequestDto request) {
        if (request == null) request = new HardwarePrintRequestDto();

        Long bId = com.ajalkar.cafe.security.SecurityUtils.validateAndGetBusinessId(businessId);
        CafeSetting setting = settingService.getSettings(bId);

        CafeOrder order = orderRepository.findById(orderId)
                .orElseThrow(() -> new ResourceNotFoundException("Order not found with ID: " + orderId));

        List<CafeOrderItem> items = order.getItems() != null ? new ArrayList<>(order.getItems()) : Collections.emptyList();
        PrintService printService = resolvePrintService(request.getPrinterName(), setting, true);
        String paperWidth = request.getPaperWidth() != null ? request.getPaperWidth() : "80mm";
        int copies = request.getCopies() != null && request.getCopies() > 0 ? request.getCopies() :
                (setting.getKotCopies() != null ? Integer.parseInt(setting.getKotCopies().replaceAll("\\D", "1")) : 1);

        try {
            printKotViaGraphics(printService, setting, order, items, paperWidth, copies);

            if (Boolean.TRUE.equals(request.getCutPaper())) {
                sendRawEscPosSignals(printService, true, false);
            }

            return HardwarePrintResponseDto.builder()
                    .success(true)
                    .printerUsed(printService.getName())
                    .message("KOT #" + order.getOrderNumber() + " dispatched to " + printService.getName())
                    .jobId(UUID.randomUUID().toString())
                    .timestamp(LocalDateTime.now().format(DATE_TIME_FMT))
                    .build();
        } catch (Exception ex) {
            log.error("Failed to print KOT on printer: " + printService.getName(), ex);
            return HardwarePrintResponseDto.builder()
                    .success(false)
                    .printerUsed(printService.getName())
                    .message("KOT print failed: " + ex.getMessage())
                    .timestamp(LocalDateTime.now().format(DATE_TIME_FMT))
                    .build();
        }
    }

    @Override
    public HardwarePrintResponseDto printTestSlip(Long businessId, HardwarePrintRequestDto request) {
        if (request == null) request = new HardwarePrintRequestDto();

        Long bId = com.ajalkar.cafe.security.SecurityUtils.validateAndGetBusinessId(businessId);
        CafeSetting setting = settingService.getSettings(bId);

        PrintService printService = resolvePrintService(request.getPrinterName(), setting, false);
        String paperWidth = request.getPaperWidth() != null ? request.getPaperWidth() : "80mm";

        try {
            printTestSlipViaGraphics(printService, setting, paperWidth);

            if (Boolean.TRUE.equals(request.getCutPaper())) {
                sendRawEscPosSignals(printService, true, false);
            }

            return HardwarePrintResponseDto.builder()
                    .success(true)
                    .printerUsed(printService.getName())
                    .message("Hardware diagnostic test slip sent to " + printService.getName())
                    .jobId(UUID.randomUUID().toString())
                    .timestamp(LocalDateTime.now().format(DATE_TIME_FMT))
                    .build();
        } catch (Exception ex) {
            log.error("Failed to print test slip on printer: " + printService.getName(), ex);
            return HardwarePrintResponseDto.builder()
                    .success(false)
                    .printerUsed(printService.getName())
                    .message("Test print failed: " + ex.getMessage())
                    .timestamp(LocalDateTime.now().format(DATE_TIME_FMT))
                    .build();
        }
    }

    private PrintService resolvePrintService(String requestedName, CafeSetting setting, boolean isKot) {
        PrintService[] services = PrintServiceLookup.lookupPrintServices(null, null);
        if (services == null || services.length == 0) {
            throw new IllegalStateException("No printer detected in Windows Print Spooler. Please check USB cable or install printer drivers.");
        }

        // 1. Check explicitly requested name
        if (requestedName != null && !requestedName.trim().isEmpty()) {
            for (PrintService service : services) {
                if (service.getName().equalsIgnoreCase(requestedName.trim())) {
                    return service;
                }
            }
        }

        // 2. Check configured setting name
        String configuredName = isKot ? null : setting.getReceiptPrinter();
        if (configuredName != null && !configuredName.trim().isEmpty()) {
            for (PrintService service : services) {
                if (service.getName().equalsIgnoreCase(configuredName.trim())) {
                    return service;
                }
            }
        }

        // 3. Prefer a candidate with "POS" or "Thermal" in the name
        for (PrintService service : services) {
            String lower = service.getName().toLowerCase();
            if (lower.contains("pos") || lower.contains("thermal") || lower.contains("receipt") || lower.contains("t82") || lower.contains("rp32")) {
                return service;
            }
        }

        // 4. Default print service
        PrintService defaultService = PrintServiceLookup.lookupDefaultPrintService();
        if (defaultService != null) {
            return defaultService;
        }

        // 5. Fallback first service
        return services[0];
    }

    private void printReceiptViaGraphics(PrintService printService, CafeSetting setting, CafeBill bill,
                                         List<CafeOrderItem> items, String paperWidth, int copies) throws PrinterException {
        PrinterJob job = PrinterJob.getPrinterJob();
        job.setPrintService(printService);

        double widthPts = "58mm".equalsIgnoreCase(paperWidth) ? 164.0 : 226.0;
        double heightPts = 500.0 + (items.size() * 22.0);

        PageFormat pf = job.defaultPage();
        Paper paper = new Paper();
        paper.setSize(widthPts, heightPts);
        paper.setImageableArea(4, 4, widthPts - 8, heightPts - 8);
        pf.setPaper(paper);
        pf.setOrientation(PageFormat.PORTRAIT);

        job.setPrintable((graphics, pageFormat, pageIndex) -> {
            if (pageIndex > 0) return Printable.NO_SUCH_PAGE;

            Graphics2D g2 = (Graphics2D) graphics;
            g2.translate(pageFormat.getImageableX(), pageFormat.getImageableY());
            g2.setRenderingHint(RenderingHints.KEY_TEXT_ANTIALIASING, RenderingHints.VALUE_TEXT_ANTIALIAS_ON);
            g2.setColor(Color.BLACK);

            int printableWidth = (int) pageFormat.getImageableWidth();
            int y = 14;

            // Header - Restaurant Name
            g2.setFont(new Font("SansSerif", Font.BOLD, 12));
            String restName = setting.getRestaurantName() != null ? setting.getRestaurantName() : "Cafe & Bistro";
            drawCenteredString(g2, restName, printableWidth, y);
            y += 14;

            // Address & Phone
            g2.setFont(new Font("Monospaced", Font.PLAIN, 8));
            if (setting.getAddress() != null && !setting.getAddress().trim().isEmpty()) {
                drawCenteredString(g2, setting.getAddress(), printableWidth, y);
                y += 11;
            }
            if (setting.getPhone() != null && !setting.getPhone().trim().isEmpty()) {
                drawCenteredString(g2, "Tel: " + setting.getPhone(), printableWidth, y);
                y += 11;
            }
            if (setting.getGstNumber() != null && !setting.getGstNumber().trim().isEmpty()) {
                drawCenteredString(g2, "GSTIN: " + setting.getGstNumber(), printableWidth, y);
                y += 11;
            }

            // Divider
            drawDashedLine(g2, 0, y, printableWidth);
            y += 10;

            // Bill metadata
            g2.setFont(new Font("Monospaced", Font.BOLD, 8));
            g2.drawString("TAX INVOICE / BILL", 0, y);
            y += 11;

            g2.setFont(new Font("Monospaced", Font.PLAIN, 8));
            g2.drawString("Bill: #" + (bill.getBillNumber() != null ? bill.getBillNumber() : bill.getId()), 0, y);
            String dateStr = bill.getCreatedAt() != null ? bill.getCreatedAt().format(DATE_TIME_FMT) : LocalDateTime.now().format(DATE_TIME_FMT);
            drawRightAlignedString(g2, dateStr, printableWidth, y);
            y += 11;

            String tableInfo = bill.getTableNumber() != null ? "Table: " + bill.getTableNumber() : "Type: " + (bill.getOrderType() != null ? bill.getOrderType() : "Dine-In");
            g2.drawString(tableInfo, 0, y);
            if (bill.getCustomerName() != null && !bill.getCustomerName().trim().isEmpty()) {
                drawRightAlignedString(g2, "Guest: " + bill.getCustomerName(), printableWidth, y);
            }
            y += 12;

            // Table Header
            drawDashedLine(g2, 0, y, printableWidth);
            y += 10;
            g2.setFont(new Font("Monospaced", Font.BOLD, 8));
            g2.drawString("ITEM", 0, y);
            g2.drawString("QTY", (int) (printableWidth * 0.52), y);
            g2.drawString("RATE", (int) (printableWidth * 0.68), y);
            drawRightAlignedString(g2, "TOTAL", printableWidth, y);
            y += 10;
            drawDashedLine(g2, 0, y, printableWidth);
            y += 12;

            // Items List
            g2.setFont(new Font("Monospaced", Font.PLAIN, 8));
            for (CafeOrderItem item : items) {
                String name = item.getItemName();
                if (name.length() > 16 && printableWidth < 200) {
                    name = name.substring(0, 15) + "..";
                }
                g2.drawString(name, 0, y);
                g2.drawString(String.valueOf(item.getQuantity()), (int) (printableWidth * 0.54), y);
                g2.drawString(String.format("%.0f", item.getUnitPrice()), (int) (printableWidth * 0.68), y);
                drawRightAlignedString(g2, String.format("%.2f", item.getTotalPrice()), printableWidth, y);
                y += 12;
            }

            // Divider
            drawDashedLine(g2, 0, y, printableWidth);
            y += 11;

            // Subtotal
            g2.drawString("Subtotal:", (int) (printableWidth * 0.35), y);
            drawRightAlignedString(g2, "Rs. " + String.format("%.2f", bill.getSubtotal()), printableWidth, y);
            y += 11;

            // Tax
            if (bill.getGstAmount() != null && bill.getGstAmount().compareTo(BigDecimal.ZERO) > 0) {
                String gstRate = bill.getGstRate() != null ? String.format("%.1f", bill.getGstRate()) : "5";
                g2.drawString("GST (" + gstRate + "%):", (int) (printableWidth * 0.35), y);
                drawRightAlignedString(g2, "Rs. " + String.format("%.2f", bill.getGstAmount()), printableWidth, y);
                y += 11;
            }

            // Discount
            if (bill.getDiscountAmount() != null && bill.getDiscountAmount().compareTo(BigDecimal.ZERO) > 0) {
                g2.drawString("Discount:", (int) (printableWidth * 0.35), y);
                drawRightAlignedString(g2, "-Rs. " + String.format("%.2f", bill.getDiscountAmount()), printableWidth, y);
                y += 11;
            }

            // Grand Total (Bold)
            drawDashedLine(g2, 0, y, printableWidth);
            y += 12;
            g2.setFont(new Font("Monospaced", Font.BOLD, 10));
            g2.drawString("NET TOTAL:", 0, y);
            BigDecimal totalAmount = bill.getGrandTotal() != null ? bill.getGrandTotal() : bill.getSubtotal();
            drawRightAlignedString(g2, "Rs. " + String.format("%.2f", totalAmount), printableWidth, y);
            y += 14;
            drawDashedLine(g2, 0, y, printableWidth);
            y += 12;

            // Tender info
            g2.setFont(new Font("Monospaced", Font.PLAIN, 8));
            String payMethod = bill.getPaymentMethod() != null ? bill.getPaymentMethod().name() : "PAID";
            g2.drawString("Payment Tender: " + payMethod, 0, y);
            y += 13;

            // Footer
            String footer = setting.getReceiptFooter() != null && !setting.getReceiptFooter().trim().isEmpty() ?
                    setting.getReceiptFooter() : "Thank you for dining with us! Visit again.";
            drawCenteredString(g2, footer, printableWidth, y);
            y += 12;
            drawCenteredString(g2, "*** CUSTOMER RECEIPT ***", printableWidth, y);

            return Printable.PAGE_EXISTS;
        }, pf);

        PrintRequestAttributeSet attrSet = new HashPrintRequestAttributeSet();
        attrSet.add(new Copies(copies));
        job.print(attrSet);
    }

    private void printKotViaGraphics(PrintService printService, CafeSetting setting, CafeOrder order,
                                     List<CafeOrderItem> items, String paperWidth, int copies) throws PrinterException {
        PrinterJob job = PrinterJob.getPrinterJob();
        job.setPrintService(printService);

        double widthPts = "58mm".equalsIgnoreCase(paperWidth) ? 164.0 : 226.0;
        double heightPts = 400.0 + (items.size() * 26.0);

        PageFormat pf = job.defaultPage();
        Paper paper = new Paper();
        paper.setSize(widthPts, heightPts);
        paper.setImageableArea(4, 4, widthPts - 8, heightPts - 8);
        pf.setPaper(paper);
        pf.setOrientation(PageFormat.PORTRAIT);

        job.setPrintable((graphics, pageFormat, pageIndex) -> {
            if (pageIndex > 0) return Printable.NO_SUCH_PAGE;

            Graphics2D g2 = (Graphics2D) graphics;
            g2.translate(pageFormat.getImageableX(), pageFormat.getImageableY());
            g2.setColor(Color.BLACK);

            int printableWidth = (int) pageFormat.getImageableWidth();
            int y = 14;

            // KOT Header
            g2.setFont(new Font("SansSerif", Font.BOLD, 13));
            drawCenteredString(g2, "KITCHEN ORDER TICKET", printableWidth, y);
            y += 15;

            drawDashedLine(g2, 0, y, printableWidth);
            y += 12;

            // Large Table & Order details
            g2.setFont(new Font("SansSerif", Font.BOLD, 12));
            String tableStr = order.getTableNumber() != null ? "TABLE: " + order.getTableNumber() : "TAKEAWAY";
            g2.drawString(tableStr, 0, y);
            drawRightAlignedString(g2, "Order #" + order.getOrderNumber(), printableWidth, y);
            y += 14;

            g2.setFont(new Font("Monospaced", Font.PLAIN, 8));
            String timeStr = order.getCreatedAt() != null ? order.getCreatedAt().format(DATE_TIME_FMT) : LocalDateTime.now().format(DATE_TIME_FMT);
            g2.drawString("Time: " + timeStr, 0, y);
            y += 12;

            drawDashedLine(g2, 0, y, printableWidth);
            y += 11;

            // Columns
            g2.setFont(new Font("Monospaced", Font.BOLD, 9));
            g2.drawString("ITEM NAME", 0, y);
            drawRightAlignedString(g2, "QTY", printableWidth, y);
            y += 10;
            drawDashedLine(g2, 0, y, printableWidth);
            y += 13;

            // Items
            for (CafeOrderItem item : items) {
                g2.setFont(new Font("SansSerif", Font.BOLD, 10));
                g2.drawString(item.getItemName(), 0, y);
                drawRightAlignedString(g2, "x" + item.getQuantity(), printableWidth, y);
                y += 12;

                if (item.getSpecialInstructions() != null && !item.getSpecialInstructions().trim().isEmpty()) {
                    g2.setFont(new Font("SansSerif", Font.ITALIC, 8));
                    g2.drawString("Note: " + item.getSpecialInstructions(), 10, y);
                    y += 11;
                }
            }

            drawDashedLine(g2, 0, y, printableWidth);
            y += 12;
            g2.setFont(new Font("Monospaced", Font.PLAIN, 8));
            drawCenteredString(g2, "*** END OF KOT ***", printableWidth, y);

            return Printable.PAGE_EXISTS;
        }, pf);

        PrintRequestAttributeSet attrSet = new HashPrintRequestAttributeSet();
        attrSet.add(new Copies(copies));
        job.print(attrSet);
    }

    private void printTestSlipViaGraphics(PrintService printService, CafeSetting setting, String paperWidth) throws PrinterException {
        PrinterJob job = PrinterJob.getPrinterJob();
        job.setPrintService(printService);

        double widthPts = "58mm".equalsIgnoreCase(paperWidth) ? 164.0 : 226.0;
        double heightPts = 320.0;

        PageFormat pf = job.defaultPage();
        Paper paper = new Paper();
        paper.setSize(widthPts, heightPts);
        paper.setImageableArea(4, 4, widthPts - 8, heightPts - 8);
        pf.setPaper(paper);
        pf.setOrientation(PageFormat.PORTRAIT);

        job.setPrintable((graphics, pageFormat, pageIndex) -> {
            if (pageIndex > 0) return Printable.NO_SUCH_PAGE;

            Graphics2D g2 = (Graphics2D) graphics;
            g2.translate(pageFormat.getImageableX(), pageFormat.getImageableY());
            g2.setColor(Color.BLACK);

            int printableWidth = (int) pageFormat.getImageableWidth();
            int y = 14;

            g2.setFont(new Font("SansSerif", Font.BOLD, 12));
            drawCenteredString(g2, setting.getRestaurantName() != null ? setting.getRestaurantName() : "Ajalkar Cafe", printableWidth, y);
            y += 14;

            g2.setFont(new Font("Monospaced", Font.BOLD, 9));
            drawCenteredString(g2, "HARDWARE PRINTER TEST SLIP", printableWidth, y);
            y += 12;

            drawDashedLine(g2, 0, y, printableWidth);
            y += 11;

            g2.setFont(new Font("Monospaced", Font.PLAIN, 8));
            g2.drawString("Device: " + printService.getName(), 0, y);
            y += 11;
            g2.drawString("Paper Width Profile: " + paperWidth, 0, y);
            y += 11;
            g2.drawString("Timestamp: " + LocalDateTime.now().format(DATE_TIME_FMT), 0, y);
            y += 12;

            drawDashedLine(g2, 0, y, printableWidth);
            y += 11;
            g2.drawString("[ALIGNMENT CHECK]", 0, y);
            y += 11;
            g2.drawString("LEFT", 0, y);
            drawCenteredString(g2, "CENTER", printableWidth, y);
            drawRightAlignedString(g2, "RIGHT", printableWidth, y);
            y += 12;

            drawDashedLine(g2, 0, y, printableWidth);
            y += 13;
            g2.setFont(new Font("SansSerif", Font.BOLD, 9));
            drawCenteredString(g2, "✓ HARDWARE CONNECTION OK", printableWidth, y);
            y += 11;
            g2.setFont(new Font("Monospaced", Font.PLAIN, 7));
            drawCenteredString(g2, "Ready for real-time POS receipts & KOT", printableWidth, y);

            return Printable.PAGE_EXISTS;
        }, pf);

        job.print();
    }

    private void sendRawEscPosSignals(PrintService printService, boolean cut, boolean drawer) {
        try {
            DocPrintJob rawJob = printService.createPrintJob();
            byte[] init = new byte[]{0x1B, 0x40}; // ESC @
            byte[] feed = new byte[]{0x0A, 0x0A, 0x0A};

            List<Byte> commandList = new ArrayList<>();
            for (byte b : init) commandList.add(b);
            for (byte b : feed) commandList.add(b);

            if (drawer) {
                // Kick cash drawer: ESC p 0 25 250
                commandList.add((byte) 0x1B);
                commandList.add((byte) 0x70);
                commandList.add((byte) 0x00);
                commandList.add((byte) 0x19);
                commandList.add((byte) 0xFA);
            }

            if (cut) {
                // Auto cut paper: GS V 65 0
                commandList.add((byte) 0x1D);
                commandList.add((byte) 0x56);
                commandList.add((byte) 0x41);
                commandList.add((byte) 0x10);
            }

            byte[] commandBytes = new byte[commandList.size()];
            for (int i = 0; i < commandList.size(); i++) commandBytes[i] = commandList.get(i);

            Doc doc = new SimpleDoc(new ByteArrayInputStream(commandBytes), DocFlavor.BYTE_ARRAY.AUTOSENSE, null);
            rawJob.print(doc, null);
        } catch (Exception ex) {
            log.warn("ESC/POS raw signal ignored by printer driver (standard for virtual drivers): " + ex.getMessage());
        }
    }

    private void drawCenteredString(Graphics2D g2, String text, int width, int y) {
        if (text == null) return;
        FontMetrics fm = g2.getFontMetrics();
        int x = Math.max(0, (width - fm.stringWidth(text)) / 2);
        g2.drawString(text, x, y);
    }

    private void drawRightAlignedString(Graphics2D g2, String text, int width, int y) {
        if (text == null) return;
        FontMetrics fm = g2.getFontMetrics();
        int x = Math.max(0, width - fm.stringWidth(text));
        g2.drawString(text, x, y);
    }

    private void drawDashedLine(Graphics2D g2, int x1, int y, int x2) {
        Stroke old = g2.getStroke();
        g2.setStroke(new BasicStroke(1, BasicStroke.CAP_BUTT, BasicStroke.JOIN_BEVEL, 0, new float[]{3}, 0));
        g2.drawLine(x1, y, x2, y);
        g2.setStroke(old);
    }
}
