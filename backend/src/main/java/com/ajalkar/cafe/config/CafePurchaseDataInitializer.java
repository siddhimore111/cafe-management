package com.ajalkar.cafe.config;

import com.ajalkar.cafe.entity.*;
import com.ajalkar.cafe.repository.*;
import lombok.RequiredArgsConstructor;
import lombok.extern.slf4j.Slf4j;
import org.springframework.boot.CommandLineRunner;
import org.springframework.core.annotation.Order;
import org.springframework.stereotype.Component;
import org.springframework.transaction.annotation.Transactional;

import java.math.BigDecimal;
import java.util.List;

@Component
@Order(10)
@RequiredArgsConstructor
@Slf4j
public class CafePurchaseDataInitializer implements CommandLineRunner {

    private final CafeSupplierRepository supplierRepository;
    private final CafePurchaseOrderRepository purchaseOrderRepository;
    private final CafeGoodsReceiptRepository goodsReceiptRepository;
    private final CafeSupplierInvoiceRepository supplierInvoiceRepository;
    private final CafePurchaseReturnRepository purchaseReturnRepository;
    private final AppProperties appProperties;

    @Override
    @Transactional
    public void run(String... args) {
        if (!appProperties.isSeedDemoData()) {
            log.info("Production mode: automatic dummy Cafe purchase seeding is disabled (app.seed-demo-data=false).");
            return;
        }
        seedPurchaseDataIfEmpty();
    }

    @Transactional
    public void seedPurchaseDataIfEmpty() {
        if (purchaseOrderRepository.count() > 0) {
            log.info("Cafe purchase data already exists. Skipping dummy seeding.");
            return;
        }

        log.info("Seeding realistic dummy data for Cafe Purchases & Orders...");

        // 1. Suppliers
        CafeSupplier blueTokai = CafeSupplier.builder()
                .businessId(1L)
                .name("Blue Tokai Coffee Roasters")
                .contact("Vikram Sen")
                .phone("+91 98201 45892")
                .email("supply@bluetokai.in")
                .category("Coffee & Beans")
                .status("Active")
                .build();

        CafeSupplier amul = CafeSupplier.builder()
                .businessId(1L)
                .name("Amul Dairy & Creamery")
                .contact("Ramesh Patel")
                .phone("+91 94251 77890")
                .email("b2b@amul.coop")
                .category("Dairy Products")
                .status("Active")
                .build();

        CafeSupplier monin = CafeSupplier.builder()
                .businessId(1L)
                .name("Monin Syrups & Gourmet Purees")
                .contact("Sandeep Roy")
                .phone("+91 98112 33445")
                .email("orders@monin-india.com")
                .category("Syrups & Flavors")
                .status("Active")
                .build();

        CafeSupplier artisan = CafeSupplier.builder()
                .businessId(1L)
                .name("Artisan Bakery & Croissant Co.")
                .contact("Ananya Deshmukh")
                .phone("+91 98334 55667")
                .email("dispatch@artisanbakery.in")
                .category("Bakery & Pastry")
                .status("Active")
                .build();

        CafeSupplier ecopack = CafeSupplier.builder()
                .businessId(1L)
                .name("EcoPack Solutions")
                .contact("Deepak Verma")
                .phone("+91 97110 88990")
                .email("accounts@ecopack.co.in")
                .category("Packaging Supplies")
                .status("Active")
                .build();

        CafeSupplier marzocco = CafeSupplier.builder()
                .businessId(1L)
                .name("La Marzocco Spares & Barista Tools")
                .contact("Priya Nair")
                .phone("+91 99204 11223")
                .email("support@marzocco-barista.in")
                .category("Barista Equipment")
                .status("Active")
                .build();

        if (supplierRepository.count() == 0) {
            supplierRepository.saveAll(List.of(blueTokai, amul, monin, artisan, ecopack, marzocco));
        }

        // 2. Purchase Orders
        CafePurchaseOrder po1 = CafePurchaseOrder.builder()
                .businessId(1L)
                .poNumber("PO-2026-001")
                .supplier("Blue Tokai Coffee Roasters")
                .orderDate("2026-10-01")
                .expectedDelivery("2026-10-03")
                .status("Received")
                .totalAmount(new BigDecimal("34500.00"))
                .taxAmount(new BigDecimal("1642.86"))
                .discountAmount(new BigDecimal("1000.00"))
                .notes("Monthly specialty green & roasted coffee bean batch")
                .itemsJson("[{\"id\":1,\"name\":\"Estate Blend Arabica Beans\",\"unit\":\"Kg\",\"qty\":15,\"rate\":1200.00,\"tax\":5,\"discount\":5,\"amount\":17100.00},{\"id\":2,\"name\":\"Single Origin Espresso Roast\",\"unit\":\"Kg\",\"qty\":12,\"rate\":1350.00,\"tax\":5,\"discount\":0,\"amount\":17010.00},{\"id\":3,\"name\":\"Coarse Cold Brew Grind\",\"unit\":\"Kg\",\"qty\":3,\"rate\":400.00,\"tax\":5,\"discount\":0,\"amount\":1260.00}]")
                .build();

        CafePurchaseOrder po2 = CafePurchaseOrder.builder()
                .businessId(1L)
                .poNumber("PO-2026-002")
                .supplier("Amul Dairy & Creamery")
                .orderDate("2026-10-05")
                .expectedDelivery("2026-10-06")
                .status("Received")
                .totalAmount(new BigDecimal("14250.00"))
                .taxAmount(new BigDecimal("678.57"))
                .discountAmount(BigDecimal.ZERO)
                .notes("Weekly dairy batch for espresso bar and cafe pastry prep")
                .itemsJson("[{\"id\":1,\"name\":\"Full Cream Barista Milk\",\"unit\":\"L\",\"qty\":120,\"rate\":70.00,\"tax\":5,\"discount\":0,\"amount\":8820.00},{\"id\":2,\"name\":\"Fresh Whipping Cream 35%\",\"unit\":\"L\",\"qty\":20,\"rate\":190.00,\"tax\":5,\"discount\":0,\"amount\":3990.00},{\"id\":3,\"name\":\"Unsalted Butter Blocks\",\"unit\":\"Kg\",\"qty\":3,\"rate\":480.00,\"tax\":5,\"discount\":0,\"amount\":1512.00}]")
                .build();

        CafePurchaseOrder po3 = CafePurchaseOrder.builder()
                .businessId(1L)
                .poNumber("PO-2026-003")
                .supplier("Monin Syrups & Gourmet Purees")
                .orderDate("2026-10-10")
                .expectedDelivery("2026-10-16")
                .status("Approved")
                .totalAmount(new BigDecimal("18400.00"))
                .taxAmount(new BigDecimal("876.19"))
                .discountAmount(new BigDecimal("500.00"))
                .notes("Specialty syrups restock for seasonal festive drinks")
                .itemsJson("[{\"id\":1,\"name\":\"Madagascar Vanilla Syrup 1L\",\"unit\":\"Bottle\",\"qty\":6,\"rate\":850.00,\"tax\":18,\"discount\":5,\"amount\":5719.00},{\"id\":2,\"name\":\"Salted Caramel Puree 1L\",\"unit\":\"Bottle\",\"qty\":6,\"rate\":920.00,\"tax\":18,\"discount\":5,\"amount\":6190.00},{\"id\":3,\"name\":\"Roasted Hazelnut Syrup 1L\",\"unit\":\"Bottle\",\"qty\":4,\"rate\":850.00,\"tax\":18,\"discount\":0,\"amount\":4012.00},{\"id\":4,\"name\":\"Dark Chocolate Fudge Sauce\",\"unit\":\"Bottle\",\"qty\":3,\"rate\":750.00,\"tax\":18,\"discount\":0,\"amount\":2655.00}]")
                .build();

        CafePurchaseOrder po4 = CafePurchaseOrder.builder()
                .businessId(1L)
                .poNumber("PO-2026-004")
                .supplier("Artisan Bakery & Croissant Co.")
                .orderDate("2026-10-14")
                .expectedDelivery("2026-10-16")
                .status("Pending")
                .totalAmount(new BigDecimal("12850.00"))
                .taxAmount(new BigDecimal("611.90"))
                .discountAmount(new BigDecimal("200.00"))
                .notes("Fresh daily bake order: sourdough, croissants, and dessert muffins")
                .itemsJson("[{\"id\":1,\"name\":\"French Butter Croissants\",\"unit\":\"Pcs\",\"qty\":50,\"rate\":85.00,\"tax\":5,\"discount\":0,\"amount\":4462.50},{\"id\":2,\"name\":\"Artisan Sourdough Loaves\",\"unit\":\"Pcs\",\"qty\":20,\"rate\":140.00,\"tax\":5,\"discount\":0,\"amount\":2940.00},{\"id\":3,\"name\":\"Pain au Chocolat\",\"unit\":\"Pcs\",\"qty\":35,\"rate\":95.00,\"tax\":5,\"discount\":0,\"amount\":3491.25},{\"id\":4,\"name\":\"Blueberry Crumble Muffins\",\"unit\":\"Pcs\",\"qty\":25,\"rate\":80.00,\"tax\":5,\"discount\":5,\"amount\":2000.00}]")
                .build();

        CafePurchaseOrder po5 = CafePurchaseOrder.builder()
                .businessId(1L)
                .poNumber("PO-2026-005")
                .supplier("EcoPack Solutions")
                .orderDate("2026-10-12")
                .expectedDelivery("2026-10-17")
                .status("Approved")
                .totalAmount(new BigDecimal("16900.00"))
                .taxAmount(new BigDecimal("804.76"))
                .discountAmount(new BigDecimal("300.00"))
                .notes("Eco-friendly kraft takeaway cups, lids, and compostable straws")
                .itemsJson("[{\"id\":1,\"name\":\"8oz Double-Wall Kraft Hot Cups\",\"unit\":\"Box (500)\",\"qty\":2,\"rate\":3200.00,\"tax\":12,\"discount\":0,\"amount\":7168.00},{\"id\":2,\"name\":\"12oz Cold Tumbler Cups + Lids\",\"unit\":\"Box (500)\",\"qty\":2,\"rate\":3600.00,\"tax\":12,\"discount\":0,\"amount\":8064.00},{\"id\":3,\"name\":\"Biodegradable Bagasse Straws\",\"unit\":\"Pack (1000)\",\"qty\":2,\"rate\":850.00,\"tax\":12,\"discount\":5,\"amount\":1808.80}]")
                .build();

        CafePurchaseOrder po6 = CafePurchaseOrder.builder()
                .businessId(1L)
                .poNumber("PO-2026-006")
                .supplier("La Marzocco Spares & Barista Tools")
                .orderDate("2026-10-15")
                .expectedDelivery("2026-10-18")
                .status("Pending")
                .totalAmount(new BigDecimal("9800.00"))
                .taxAmount(new BigDecimal("466.67"))
                .discountAmount(BigDecimal.ZERO)
                .notes("Grouphead gaskets, Cafiza backflush detergent, and 600ml milk frothing pitchers")
                .itemsJson("[{\"id\":1,\"name\":\"Cafiza Espresso Machine Cleaner 900g\",\"unit\":\"Tub\",\"qty\":3,\"rate\":1400.00,\"tax\":18,\"discount\":0,\"amount\":4956.00},{\"id\":2,\"name\":\"Teflon Coated Milk Pitcher 600ml\",\"unit\":\"Pcs\",\"qty\":2,\"rate\":1650.00,\"tax\":18,\"discount\":0,\"amount\":3894.00},{\"id\":3,\"name\":\"Silicone 8.5mm Grouphead Gasket\",\"unit\":\"Pcs\",\"qty\":3,\"rate\":270.00,\"tax\":18,\"discount\":0,\"amount\":955.80}]")
                .build();

        purchaseOrderRepository.saveAll(List.of(po1, po2, po3, po4, po5, po6));

        // 3. Goods Receipts
        if (goodsReceiptRepository.count() == 0) {
            CafeGoodsReceipt grn1 = CafeGoodsReceipt.builder()
                    .businessId(1L)
                    .grnNumber("GRN-2026-001")
                    .poNumber("PO-2026-001")
                    .supplier("Blue Tokai Coffee Roasters")
                    .receivedDate("2026-10-03")
                    .challanNumber("DC-BT-8942")
                    .receivedBy("Rajesh (Head Barista)")
                    .qualityStatus("Approved")
                    .totalReceivedAmount(new BigDecimal("34500.00"))
                    .notes("Bean aroma, roast freshness, and degassing valves verified in perfect order.")
                    .itemsJson("[{\"id\":1,\"name\":\"Estate Blend Arabica Beans\",\"orderedQty\":15,\"receivedQty\":15,\"acceptedQty\":15,\"rejectedQty\":0,\"unit\":\"Kg\",\"condition\":\"Sealed Fresh Roast\"},{\"id\":2,\"name\":\"Single Origin Espresso Roast\",\"orderedQty\":12,\"receivedQty\":12,\"acceptedQty\":12,\"rejectedQty\":0,\"unit\":\"Kg\",\"condition\":\"Sealed Fresh Roast\"},{\"id\":3,\"name\":\"Coarse Cold Brew Grind\",\"orderedQty\":3,\"receivedQty\":3,\"acceptedQty\":3,\"rejectedQty\":0,\"unit\":\"Kg\",\"condition\":\"Hermetic Seal OK\"}]")
                    .build();

            CafeGoodsReceipt grn2 = CafeGoodsReceipt.builder()
                    .businessId(1L)
                    .grnNumber("GRN-2026-002")
                    .poNumber("PO-2026-002")
                    .supplier("Amul Dairy & Creamery")
                    .receivedDate("2026-10-06")
                    .challanNumber("DC-AM-5512")
                    .receivedBy("Karan (Store Incharge)")
                    .qualityStatus("Approved")
                    .totalReceivedAmount(new BigDecimal("14250.00"))
                    .notes("Chilled milk crates received at 4 degrees C temperature. Quality verified.")
                    .itemsJson("[{\"id\":1,\"name\":\"Full Cream Barista Milk\",\"orderedQty\":120,\"receivedQty\":120,\"acceptedQty\":100,\"rejectedQty\":20,\"unit\":\"L\",\"condition\":\"20L returned due to minor leaking crate\"},{\"id\":2,\"name\":\"Fresh Whipping Cream 35%\",\"orderedQty\":20,\"receivedQty\":20,\"acceptedQty\":20,\"rejectedQty\":0,\"unit\":\"L\",\"condition\":\"Chilled 4C Good\"},{\"id\":3,\"name\":\"Unsalted Butter Blocks\",\"orderedQty\":3,\"receivedQty\":3,\"acceptedQty\":3,\"rejectedQty\":0,\"unit\":\"Kg\",\"condition\":\"Solid Fresh\"}]")
                    .build();

            CafeGoodsReceipt grn3 = CafeGoodsReceipt.builder()
                    .businessId(1L)
                    .grnNumber("GRN-2026-003")
                    .poNumber("PO-2026-005")
                    .supplier("EcoPack Solutions")
                    .receivedDate("2026-10-14")
                    .challanNumber("DC-EP-1090")
                    .receivedBy("Sunil (Pantry Lead)")
                    .qualityStatus("Partial")
                    .totalReceivedAmount(new BigDecimal("9500.00"))
                    .notes("Cups and tumblers received. Straw packs delayed to next courier dispatch.")
                    .itemsJson("[{\"id\":1,\"name\":\"8oz Double-Wall Kraft Hot Cups\",\"orderedQty\":2,\"receivedQty\":2,\"acceptedQty\":2,\"rejectedQty\":0,\"unit\":\"Box (500)\",\"condition\":\"Undamaged Cartons\"},{\"id\":2,\"name\":\"12oz Cold Tumbler Cups + Lids\",\"orderedQty\":2,\"receivedQty\":2,\"acceptedQty\":2,\"rejectedQty\":0,\"unit\":\"Box (500)\",\"condition\":\"Undamaged Cartons\"},{\"id\":3,\"name\":\"Biodegradable Bagasse Straws\",\"orderedQty\":2,\"receivedQty\":0,\"acceptedQty\":0,\"rejectedQty\":0,\"unit\":\"Pack (1000)\",\"condition\":\"Awaiting Supplier Dispatch\"}]")
                    .build();

            goodsReceiptRepository.saveAll(List.of(grn1, grn2, grn3));
        }

        // 4. Supplier Invoices
        if (supplierInvoiceRepository.count() == 0) {
            CafeSupplierInvoice inv1 = CafeSupplierInvoice.builder()
                    .businessId(1L)
                    .invoiceNumber("INV-BT-9901")
                    .grnNumber("GRN-2026-001")
                    .poNumber("PO-2026-001")
                    .supplier("Blue Tokai Coffee Roasters")
                    .invoiceDate("2026-10-03")
                    .dueDate("2026-10-18")
                    .totalAmount(new BigDecimal("34500.00"))
                    .paidAmount(new BigDecimal("34500.00"))
                    .balanceDue(BigDecimal.ZERO)
                    .paymentStatus("Paid")
                    .build();

            CafeSupplierInvoice inv2 = CafeSupplierInvoice.builder()
                    .businessId(1L)
                    .invoiceNumber("INV-AM-4421")
                    .grnNumber("GRN-2026-002")
                    .poNumber("PO-2026-002")
                    .supplier("Amul Dairy & Creamery")
                    .invoiceDate("2026-10-06")
                    .dueDate("2026-10-20")
                    .totalAmount(new BigDecimal("14250.00"))
                    .paidAmount(new BigDecimal("10000.00"))
                    .balanceDue(new BigDecimal("4250.00"))
                    .paymentStatus("Partial")
                    .build();

            CafeSupplierInvoice inv3 = CafeSupplierInvoice.builder()
                    .businessId(1L)
                    .invoiceNumber("INV-MN-3312")
                    .poNumber("PO-2026-003")
                    .supplier("Monin Syrups & Gourmet Purees")
                    .invoiceDate("2026-10-10")
                    .dueDate("2026-10-25")
                    .totalAmount(new BigDecimal("18400.00"))
                    .paidAmount(BigDecimal.ZERO)
                    .balanceDue(new BigDecimal("18400.00"))
                    .paymentStatus("Unpaid")
                    .build();

            CafeSupplierInvoice inv4 = CafeSupplierInvoice.builder()
                    .businessId(1L)
                    .invoiceNumber("INV-EP-2104")
                    .grnNumber("GRN-2026-003")
                    .poNumber("PO-2026-005")
                    .supplier("EcoPack Solutions")
                    .invoiceDate("2026-10-14")
                    .dueDate("2026-10-29")
                    .totalAmount(new BigDecimal("9500.00"))
                    .paidAmount(BigDecimal.ZERO)
                    .balanceDue(new BigDecimal("9500.00"))
                    .paymentStatus("Unpaid")
                    .build();

            supplierInvoiceRepository.saveAll(List.of(inv1, inv2, inv3, inv4));
        }

        // 5. Purchase Returns
        if (purchaseReturnRepository.count() == 0) {
            CafePurchaseReturn ret1 = CafePurchaseReturn.builder()
                    .businessId(1L)
                    .returnNumber("RET-2026-001")
                    .grnNumber("GRN-2026-002")
                    .supplier("Amul Dairy & Creamery")
                    .returnDate("2026-10-07")
                    .reason("Transit leakage and souring in 1 crate (20L) during delivery")
                    .creditAmount(new BigDecimal("1400.00"))
                    .status("Credit Note Received")
                    .itemsJson("[{\"id\":1,\"name\":\"Full Cream Barista Milk\",\"qty\":20,\"unit\":\"L\",\"rate\":70.00,\"amount\":1400.00}]")
                    .build();

            CafePurchaseReturn ret2 = CafePurchaseReturn.builder()
                    .businessId(1L)
                    .returnNumber("RET-2026-002")
                    .grnNumber("GRN-2026-001")
                    .supplier("Blue Tokai Coffee Roasters")
                    .returnDate("2026-10-04")
                    .reason("1 bag (2kg) test roast tasted off-profile / broken vacuum seal")
                    .creditAmount(new BigDecimal("2400.00"))
                    .status("Pending")
                    .itemsJson("[{\"id\":1,\"name\":\"Single Origin Espresso Roast\",\"qty\":2,\"unit\":\"Kg\",\"rate\":1200.00,\"amount\":2400.00}]")
                    .build();

            purchaseReturnRepository.saveAll(List.of(ret1, ret2));
        }

        log.info("Cafe purchases & orders dummy data initialized successfully.");
    }
}
