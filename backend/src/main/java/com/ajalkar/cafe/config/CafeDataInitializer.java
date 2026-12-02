package com.ajalkar.cafe.config;

import com.ajalkar.cafe.entity.*;
import com.ajalkar.cafe.entity.enums.*;
import com.ajalkar.cafe.repository.*;
import com.ajalkar.cafe.service.CafeSettingService;
import lombok.RequiredArgsConstructor;
import lombok.extern.slf4j.Slf4j;
import org.springframework.boot.CommandLineRunner;
import org.springframework.stereotype.Component;

import java.math.BigDecimal;
import java.math.RoundingMode;
import java.time.LocalDate;
import java.time.LocalDateTime;
import java.util.List;

@Component
@RequiredArgsConstructor
@Slf4j
public class CafeDataInitializer implements CommandLineRunner {

    private final CafeMenuItemRepository menuItemRepository;
    private final CafeTableRepository tableRepository;
    private final CafeSettingService settingService;
    private final CafeOrderRepository orderRepository;
    private final CafeBillRepository billRepository;
    private final CafePaymentRepository paymentRepository;
    private final AppProperties appProperties;
    private final org.springframework.jdbc.core.JdbcTemplate jdbcTemplate;
    private final com.ajalkar.cafe.repository.CafeBusinessRepository businessRepository;
    private final com.ajalkar.cafe.repository.CafeBranchRepository branchRepository;

    @Override
    public void run(String... args) {
        ensureDefaultBusinessAndBranch();
        normalizeBranchIds();
        normalizeMenuCategories();
        seedSettings();
        seedTables();
        seedMenuItems();
        if (appProperties.isSeedDemoData()) {
            seedOrdersAndPayments();
            seedHistoricalOrdersIfMissing();
        } else {
            log.info("Production mode: automatic dummy Cafe orders and payments seeding is disabled (app.seed-demo-data=false).");
        }
    }

    private void ensureDefaultBusinessAndBranch() {
        try {
            if (!businessRepository.existsById(1L)) {
                businessRepository.save(com.ajalkar.cafe.entity.CafeBusiness.builder()
                        .businessName("AJALKAR Cafe & Bistro")
                        .businessType("MULTIPLE")
                        .status("ACTIVE")
                        .build());
            }
            if (branchRepository.findByBusinessId(1L).isEmpty()) {
                branchRepository.save(com.ajalkar.cafe.entity.CafeBranch.builder()
                        .businessId(1L)
                        .branchName("Main Branch (HQ)")
                        .branchCode("HQ-01")
                        .address("Main High Street, Pune")
                        .city("Pune")
                        .state("Maharashtra")
                        .status("ACTIVE")
                        .build());
            }
        } catch (Exception ex) {
            log.warn("Could not ensure default business/branch: {}", ex.getMessage());
        }
    }

    private void normalizeMenuCategories() {
        try {
            jdbcTemplate.update("UPDATE cafe_menu_items SET category_name = 'Coffee' WHERE category_name IN ('Hot Coffee', 'Cold Coffee', 'hot coffee', 'cold coffee', 'coffee', 'Coffee')");
            jdbcTemplate.update("UPDATE cafe_menu_items SET category_name = 'Tea & Beverages' WHERE category_name IN ('Tea', 'tea', 'Beverages', 'beverages')");
            jdbcTemplate.update("UPDATE cafe_menu_items SET category_name = 'Sandwiches & Burgers' WHERE category_name IN ('Sandwich', 'sandwich', 'Burger', 'Burgers')");
            jdbcTemplate.update("UPDATE cafe_menu_items SET category_name = 'Sides & Snacks' WHERE category_name IN ('Sides', 'sides', 'Snacks', 'snacks')");
            jdbcTemplate.update("UPDATE cafe_menu_items SET category_name = 'Pizzas & Pastas' WHERE category_name IN ('Pizza', 'pizza', 'Main Course', 'main course', 'Pasta', 'Pastas')");
            jdbcTemplate.update("UPDATE cafe_menu_items SET category_name = 'Bakery & Pastries' WHERE category_name IN ('Bakery', 'bakery', 'Pastries')");
            jdbcTemplate.update("UPDATE cafe_menu_items SET category_name = 'Desserts' WHERE category_name IN ('Dessert', 'dessert')");
            log.info("Successfully standardized Cafe menu categories into unified clean categories.");
        } catch (Exception ex) {
            log.warn("Could not normalize menu categories: {}", ex.getMessage());
        }
    }

    private void normalizeBranchIds() {
        try {
            // Only fill NULL branch_id using that business's OWN primary branch (never cross-business hardcoded branch_id=1)
            jdbcTemplate.update("UPDATE cafe_orders SET branch_id = (SELECT MIN(b.id) FROM cafe_branches b WHERE b.business_id = cafe_orders.business_id) WHERE branch_id IS NULL AND EXISTS (SELECT 1 FROM cafe_branches b WHERE b.business_id = cafe_orders.business_id)");
            jdbcTemplate.update("UPDATE cafe_bills SET branch_id = (SELECT o.branch_id FROM cafe_orders o WHERE o.id = cafe_bills.order_id AND o.business_id = cafe_bills.business_id) WHERE branch_id IS NULL AND order_id IS NOT NULL AND EXISTS (SELECT 1 FROM cafe_orders o WHERE o.id = cafe_bills.order_id AND o.business_id = cafe_bills.business_id AND o.branch_id IS NOT NULL)");
            jdbcTemplate.update("UPDATE cafe_bills SET branch_id = (SELECT MIN(b.id) FROM cafe_branches b WHERE b.business_id = cafe_bills.business_id) WHERE branch_id IS NULL AND EXISTS (SELECT 1 FROM cafe_branches b WHERE b.business_id = cafe_bills.business_id)");
            jdbcTemplate.update("UPDATE cafe_payments SET branch_id = (SELECT o.branch_id FROM cafe_orders o WHERE o.id = cafe_payments.order_id AND o.business_id = cafe_payments.business_id) WHERE branch_id IS NULL AND order_id IS NOT NULL AND EXISTS (SELECT 1 FROM cafe_orders o WHERE o.id = cafe_payments.order_id AND o.business_id = cafe_payments.business_id AND o.branch_id IS NOT NULL)");
            jdbcTemplate.update("UPDATE cafe_payments SET branch_id = (SELECT MIN(b.id) FROM cafe_branches b WHERE b.business_id = cafe_payments.business_id) WHERE branch_id IS NULL AND EXISTS (SELECT 1 FROM cafe_branches b WHERE b.business_id = cafe_payments.business_id)");
            jdbcTemplate.update("UPDATE cafe_kots SET branch_id = (SELECT o.branch_id FROM cafe_orders o WHERE o.id = cafe_kots.order_id AND o.business_id = cafe_kots.business_id) WHERE branch_id IS NULL AND order_id IS NOT NULL AND EXISTS (SELECT 1 FROM cafe_orders o WHERE o.id = cafe_kots.order_id AND o.business_id = cafe_kots.business_id AND o.branch_id IS NOT NULL)");
            jdbcTemplate.update("UPDATE cafe_kots SET branch_id = (SELECT MIN(b.id) FROM cafe_branches b WHERE b.business_id = cafe_kots.business_id) WHERE branch_id IS NULL AND EXISTS (SELECT 1 FROM cafe_branches b WHERE b.business_id = cafe_kots.business_id)");
            jdbcTemplate.update("UPDATE cafe_tables SET branch_id = (SELECT MIN(b.id) FROM cafe_branches b WHERE b.business_id = cafe_tables.business_id) WHERE (branch_id IS NULL OR NOT EXISTS (SELECT 1 FROM cafe_branches b WHERE b.id = cafe_tables.branch_id AND b.business_id = cafe_tables.business_id)) AND EXISTS (SELECT 1 FROM cafe_branches b WHERE b.business_id = cafe_tables.business_id)");
            log.info("Successfully normalized and synchronized per-business branch_id records across orders, bills, payments, kots, and tables.");
        } catch (Exception ex) {
            log.warn("Could not normalize branch IDs: {}", ex.getMessage());
        }
    }

    private void seedSettings() {
        settingService.getSettings(1L);
    }

    private void seedTables() {
        if (tableRepository.count() > 0) return;

        log.info("Seeding initial Cafe Floor Tables (T1 - T12)...");
        List<CafeTable> tables = List.of(
                CafeTable.builder().businessId(1L).branchId(1L).tableNumber("T1").seatingCapacity(2).status(TableStatus.AVAILABLE).section("Main Hall").build(),
                CafeTable.builder().businessId(1L).branchId(1L).tableNumber("T2").seatingCapacity(2).status(TableStatus.AVAILABLE).section("Main Hall").build(),
                CafeTable.builder().businessId(1L).branchId(1L).tableNumber("T3").seatingCapacity(4).status(TableStatus.AVAILABLE).section("Main Hall").build(),
                CafeTable.builder().businessId(1L).branchId(1L).tableNumber("T4").seatingCapacity(4).status(TableStatus.AVAILABLE).section("Main Hall").build(),
                CafeTable.builder().businessId(1L).branchId(1L).tableNumber("T5").seatingCapacity(6).status(TableStatus.AVAILABLE).section("Main Hall").build(),
                CafeTable.builder().businessId(1L).branchId(1L).tableNumber("T6").seatingCapacity(2).status(TableStatus.AVAILABLE).section("Main Hall").build(),
                CafeTable.builder().businessId(1L).branchId(1L).tableNumber("T7").seatingCapacity(4).status(TableStatus.AVAILABLE).section("Terrace").build(),
                CafeTable.builder().businessId(1L).branchId(1L).tableNumber("T8").seatingCapacity(4).status(TableStatus.AVAILABLE).section("Terrace").build(),
                CafeTable.builder().businessId(1L).branchId(1L).tableNumber("T9").seatingCapacity(2).status(TableStatus.AVAILABLE).section("Terrace").build(),
                CafeTable.builder().businessId(1L).branchId(1L).tableNumber("T10").seatingCapacity(8).status(TableStatus.AVAILABLE).section("Private Dining").build(),
                CafeTable.builder().businessId(1L).branchId(1L).tableNumber("T11").seatingCapacity(4).status(TableStatus.AVAILABLE).section("Private Dining").build(),
                CafeTable.builder().businessId(1L).branchId(1L).tableNumber("T12").seatingCapacity(6).status(TableStatus.AVAILABLE).section("Private Dining").build()
        );

        tableRepository.saveAll(tables);
    }

    private void seedMenuItems() {
        if (menuItemRepository.count() > 0) {
            // Fix image URL if outdated
            menuItemRepository.findAll().forEach(item -> {
                boolean changed = false;
                if (item.getImage() != null && item.getImage().contains("photo-1576107232684-1279f3908594")) {
                    item.setImage("https://images.unsplash.com/photo-1573080496219-bb080dd4f877?w=700&q=85");
                    changed = true;
                }
                if (changed) {
                    menuItemRepository.save(item);
                }
            });
            return;
        }

        log.info("Seeding initial Cafe Menu Items...");
        CafeMenuItem cappuccino = CafeMenuItem.builder().businessId(1L).branchId(1L).categoryName("Coffee").itemName("Artisan Cappuccino")
                .description("Double shot espresso with silky microfoam and latte art")
                .price(new BigDecimal("160.00")).vegetarian(true).preparationTimeMins(4).available(true)
                .image("https://images.unsplash.com/photo-1577968897966-3d4325b36b61?w=700&q=85").build();

        CafeMenuItem fries = CafeMenuItem.builder().businessId(1L).branchId(1L).categoryName("Sides & Snacks").itemName("Peri Peri French Fries")
                .description("Crispy salted potato fries tossed in spicy peri-peri dust")
                .price(new BigDecimal("130.00")).vegetarian(true).preparationTimeMins(6).available(true)
                .image("https://images.unsplash.com/photo-1573080496219-bb080dd4f877?w=700&q=85").build();

        List<CafeMenuItem> items = List.of(
                cappuccino,
                CafeMenuItem.builder().businessId(1L).branchId(1L).categoryName("Coffee").itemName("Hazelnut Cold Coffee")
                        .description("Rich espresso blended with hazelnut and creamy milk")
                        .price(new BigDecimal("180.00")).vegetarian(true).preparationTimeMins(5).available(true)
                        .image("https://images.unsplash.com/photo-1461023058943-07fcbe16d735?w=700&q=85").build(),

                fries,

                CafeMenuItem.builder().businessId(1L).branchId(1L).categoryName("Sides & Snacks").itemName("French Fries")
                        .description("Golden crunchy salted French fries with tomato ketchup")
                        .price(new BigDecimal("110.00")).vegetarian(true).preparationTimeMins(5).available(true)
                        .image("https://images.unsplash.com/photo-1573080496219-bb080dd4f877?w=700&q=85").build(),

                CafeMenuItem.builder().businessId(1L).branchId(1L).categoryName("Sandwiches & Burgers").itemName("Paneer Tikka Sandwich")
                        .description("Charcoal grilled cottage cheese in artisan sourdough")
                        .price(new BigDecimal("190.00")).vegetarian(true).preparationTimeMins(8).available(true)
                        .image("https://images.unsplash.com/photo-1528735602780-2552fd46c7af?w=700&q=85").build(),

                CafeMenuItem.builder().businessId(1L).branchId(1L).categoryName("Bakery & Pastries").itemName("Butter Croissant")
                        .description("Flaky golden French butter pastry baked fresh daily")
                        .price(new BigDecimal("120.00")).vegetarian(true).preparationTimeMins(2).available(true)
                        .image("https://images.unsplash.com/photo-1555507036-ab1f4038808a?w=700&q=85").build(),

                CafeMenuItem.builder().businessId(1L).branchId(1L).categoryName("Coffee").itemName("Cold Brew")
                        .description("Slow steeped 18-hour single origin cold black coffee")
                        .price(new BigDecimal("170.00")).vegetarian(true).preparationTimeMins(2).available(true)
                        .image("https://images.unsplash.com/photo-1517701604599-bb29b565090c?w=700&q=85").build(),

                CafeMenuItem.builder().businessId(1L).branchId(1L).categoryName("Desserts").itemName("Chocolate Brownie")
                        .description("Warm fudge chocolate brownie with Belgian chocolate ganache")
                        .price(new BigDecimal("160.00")).vegetarian(true).preparationTimeMins(3).available(true)
                        .image("https://images.unsplash.com/photo-1564355808539-22fda35bed7e?w=700&q=85").build(),

                CafeMenuItem.builder().businessId(1L).branchId(1L).categoryName("Pizzas & Pastas").itemName("Farmhouse Pizza")
                        .description("Hand tossed crust with mozzarella, bell peppers, olives & corn")
                        .price(new BigDecimal("280.00")).vegetarian(true).preparationTimeMins(14).available(true)
                        .image("https://images.unsplash.com/photo-1565299624946-b28f40a0ae38?w=700&q=85").build(),

                CafeMenuItem.builder().businessId(1L).branchId(1L).categoryName("Pizzas & Pastas").itemName("Creamy Alfredo Pasta")
                        .description("Penne in rich parmesan herb cream sauce with garlic toast")
                        .price(new BigDecimal("240.00")).vegetarian(true).preparationTimeMins(12).available(true)
                        .image("https://images.unsplash.com/photo-1473093295043-cdd812d0e601?w=700&q=85").build(),

                CafeMenuItem.builder().businessId(1L).branchId(1L).categoryName("Coffee").itemName("Iced Caramel Macchiato")
                        .description("Layered espresso, vanilla syrup, cold milk and caramel drizzle")
                        .price(new BigDecimal("195.00")).vegetarian(true).preparationTimeMins(4).available(true)
                        .image("https://images.unsplash.com/photo-1572490122747-3968b75cc699?w=700&q=85").build(),

                CafeMenuItem.builder().businessId(1L).branchId(1L).categoryName("Tea & Beverages").itemName("Masala Chai")
                        .description("Authentic Indian spiced milk tea brewed with cardamom & ginger")
                        .price(new BigDecimal("60.00")).vegetarian(true).preparationTimeMins(4).available(true)
                        .image("https://images.unsplash.com/photo-1544787219-7f47ccb76574?w=700&q=85").build()
        );

        menuItemRepository.saveAll(items);
    }

    private void seedOrdersAndPayments() {
        if (orderRepository.count() > 0) return;

        log.info("Seeding realistic dummy data for Cafe Reports (Orders, Items, Bills, Payments)...");
        LocalDateTime now = LocalDateTime.now();
        LocalDateTime yesterday = now.minusDays(1);
        LocalDateTime day2Ago = now.minusDays(2);
        LocalDateTime day3Ago = now.minusDays(3);
        LocalDateTime day4Ago = now.minusDays(4);
        LocalDateTime day5Ago = now.minusDays(5);

        // Order 1 (Today): Dine In - T3 (Rohan Sharma)
        CafeOrder o1 = CafeOrder.builder()
                .businessId(1L)
                .branchId(1L)
                .tableId(3L)
                .tableNumber("T3")
                .orderNumber("ORD-1001")
                .orderType(OrderType.DINE_IN)
                .status(OrderStatus.COMPLETED)
                .subtotal(new BigDecimal("600.00"))
                .taxableAmount(new BigDecimal("600.00"))
                .taxAmount(new BigDecimal("30.00"))
                .cgstAmount(new BigDecimal("15.00"))
                .sgstAmount(new BigDecimal("15.00"))
                .igstAmount(BigDecimal.ZERO)
                .discountAmount(BigDecimal.ZERO)
                .serviceChargeAmount(BigDecimal.ZERO)
                .roundOffAmount(BigDecimal.ZERO)
                .totalAmount(new BigDecimal("630.00"))
                .customerName("Rohan Sharma")
                .customerPhone("9822012345")
                .billId("BILL-1001")
                .paymentMethod(PaymentMethod.UPI)
                .createdAt(now)
                .updatedAt(now)
                .build();
        o1.addItem(CafeOrderItem.builder().menuItemId(1L).itemName("Artisan Cappuccino").quantity(2).unitPrice(new BigDecimal("160.00")).totalPrice(new BigDecimal("320.00")).variant("Regular").status(OrderItemStatus.SERVED).hsnCode("996331").taxRate(new BigDecimal("5.00")).taxableAmount(new BigDecimal("320.00")).cgstAmount(new BigDecimal("8.00")).sgstAmount(new BigDecimal("8.00")).igstAmount(BigDecimal.ZERO).build());
        o1.addItem(CafeOrderItem.builder().menuItemId(9L).itemName("Farmhouse Pizza").quantity(1).unitPrice(new BigDecimal("280.00")).totalPrice(new BigDecimal("280.00")).variant("Standard").status(OrderItemStatus.SERVED).hsnCode("996331").taxRate(new BigDecimal("5.00")).taxableAmount(new BigDecimal("280.00")).cgstAmount(new BigDecimal("7.00")).sgstAmount(new BigDecimal("7.00")).igstAmount(BigDecimal.ZERO).build());
        o1 = orderRepository.save(o1);

        CafeBill b1 = CafeBill.builder()
                .businessId(1L)
                .branchId(1L)
                .id("BILL-1001")
                .billNumber("INV-1001")
                .orderId(o1.getId())
                .orderNumber(o1.getOrderNumber())
                .tableId(3L)
                .tableNumber("T3")
                .customerName("Rohan Sharma")
                .customerPhone("9822012345")
                .subtotal(new BigDecimal("600.00"))
                .taxableAmount(new BigDecimal("600.00"))
                .gstRate(new BigDecimal("5.00"))
                .gstAmount(new BigDecimal("30.00"))
                .cgstRate(new BigDecimal("2.50"))
                .cgstAmount(new BigDecimal("15.00"))
                .sgstRate(new BigDecimal("2.50"))
                .sgstAmount(new BigDecimal("15.00"))
                .igstRate(BigDecimal.ZERO)
                .igstAmount(BigDecimal.ZERO)
                .serviceChargeRate(BigDecimal.ZERO)
                .serviceChargeAmount(BigDecimal.ZERO)
                .discountAmount(BigDecimal.ZERO)
                .roundOff(BigDecimal.ZERO)
                .grandTotal(new BigDecimal("630.00"))
                .status(BillStatus.PAID)
                .orderType("DINE_IN")
                .paymentId("PAY-1001")
                .paymentMethod(PaymentMethod.UPI)
                .createdAt(now)
                .paidAt(now)
                .build();
        billRepository.save(b1);

        paymentRepository.save(CafePayment.builder()
                .businessId(1L)
                .branchId(1L)
                .id("PAY-1001")
                .paymentId("PAY-1001")
                .billId("BILL-1001")
                .billNumber("INV-1001")
                .orderId(o1.getId())
                .orderNumber(o1.getOrderNumber())
                .tableId(3L)
                .tableNumber("T3")
                .customerName("Rohan Sharma")
                .amount(new BigDecimal("630.00"))
                .paymentMethod(PaymentMethod.UPI)
                .transactionRef("UPI/2026/894101")
                .status("SUCCESS")
                .notes("Payment verified via QR")
                .tenderedAmount(new BigDecimal("630.00"))
                .changeAmount(BigDecimal.ZERO)
                .createdAt(now)
                .completedAt(now)
                .build());

        // Order 2 (Today): Takeaway (Pooja Kulkarni)
        CafeOrder o2 = CafeOrder.builder()
                .businessId(1L)
                .branchId(1L)
                .tableId(null)
                .tableNumber("Takeaway")
                .orderNumber("ORD-1002")
                .orderType(OrderType.TAKEAWAY)
                .status(OrderStatus.COMPLETED)
                .subtotal(new BigDecimal("430.00"))
                .taxableAmount(new BigDecimal("430.00"))
                .taxAmount(new BigDecimal("21.50"))
                .cgstAmount(new BigDecimal("10.75"))
                .sgstAmount(new BigDecimal("10.75"))
                .igstAmount(BigDecimal.ZERO)
                .discountAmount(BigDecimal.ZERO)
                .serviceChargeAmount(BigDecimal.ZERO)
                .roundOffAmount(new BigDecimal("-0.50"))
                .totalAmount(new BigDecimal("451.00"))
                .customerName("Pooja Kulkarni")
                .customerPhone("9811234567")
                .billId("BILL-1002")
                .paymentMethod(PaymentMethod.CASH)
                .createdAt(now)
                .updatedAt(now)
                .build();
        o2.addItem(CafeOrderItem.builder().menuItemId(2L).itemName("Hazelnut Cold Coffee").quantity(1).unitPrice(new BigDecimal("180.00")).totalPrice(new BigDecimal("180.00")).variant("Regular").status(OrderItemStatus.SERVED).hsnCode("996331").taxRate(new BigDecimal("5.00")).taxableAmount(new BigDecimal("180.00")).cgstAmount(new BigDecimal("4.50")).sgstAmount(new BigDecimal("4.50")).igstAmount(BigDecimal.ZERO).build());
        o2.addItem(CafeOrderItem.builder().menuItemId(3L).itemName("Peri Peri French Fries").quantity(1).unitPrice(new BigDecimal("130.00")).totalPrice(new BigDecimal("130.00")).variant("Regular").status(OrderItemStatus.SERVED).hsnCode("996331").taxRate(new BigDecimal("5.00")).taxableAmount(new BigDecimal("130.00")).cgstAmount(new BigDecimal("3.25")).sgstAmount(new BigDecimal("3.25")).igstAmount(BigDecimal.ZERO).build());
        o2.addItem(CafeOrderItem.builder().menuItemId(6L).itemName("Butter Croissant").quantity(1).unitPrice(new BigDecimal("120.00")).totalPrice(new BigDecimal("120.00")).variant("Fresh Bake").status(OrderItemStatus.SERVED).hsnCode("1905").taxRate(new BigDecimal("5.00")).taxableAmount(new BigDecimal("120.00")).cgstAmount(new BigDecimal("3.00")).sgstAmount(new BigDecimal("3.00")).igstAmount(BigDecimal.ZERO).build());
        o2 = orderRepository.save(o2);

        CafeBill b2 = CafeBill.builder()
                .businessId(1L)
                .branchId(1L)
                .id("BILL-1002")
                .billNumber("INV-1002")
                .orderId(o2.getId())
                .orderNumber(o2.getOrderNumber())
                .customerName("Pooja Kulkarni")
                .customerPhone("9811234567")
                .subtotal(new BigDecimal("430.00"))
                .taxableAmount(new BigDecimal("430.00"))
                .gstRate(new BigDecimal("5.00"))
                .gstAmount(new BigDecimal("21.50"))
                .cgstRate(new BigDecimal("2.50"))
                .cgstAmount(new BigDecimal("10.75"))
                .sgstRate(new BigDecimal("2.50"))
                .sgstAmount(new BigDecimal("10.75"))
                .igstRate(BigDecimal.ZERO)
                .igstAmount(BigDecimal.ZERO)
                .roundOff(new BigDecimal("-0.50"))
                .grandTotal(new BigDecimal("451.00"))
                .status(BillStatus.PAID)
                .orderType("TAKEAWAY")
                .paymentId("PAY-1002")
                .paymentMethod(PaymentMethod.CASH)
                .createdAt(now)
                .paidAt(now)
                .build();
        billRepository.save(b2);

        paymentRepository.save(CafePayment.builder()
                .businessId(1L)
                .branchId(1L)
                .id("PAY-1002")
                .paymentId("PAY-1002")
                .billId("BILL-1002")
                .billNumber("INV-1002")
                .orderId(o2.getId())
                .orderNumber(o2.getOrderNumber())
                .customerName("Pooja Kulkarni")
                .amount(new BigDecimal("451.00"))
                .paymentMethod(PaymentMethod.CASH)
                .transactionRef("CSH-1002")
                .status("SUCCESS")
                .notes("Cash received at register")
                .tenderedAmount(new BigDecimal("500.00"))
                .changeAmount(new BigDecimal("49.00"))
                .createdAt(now)
                .completedAt(now)
                .build());

        // Order 3 (Today): Dine In - T7 (Aditya Patil)
        CafeOrder o3 = CafeOrder.builder()
                .businessId(1L)
                .branchId(1L)
                .tableId(7L)
                .tableNumber("T7")
                .orderNumber("ORD-1003")
                .orderType(OrderType.DINE_IN)
                .status(OrderStatus.COMPLETED)
                .subtotal(new BigDecimal("670.00"))
                .taxableAmount(new BigDecimal("670.00"))
                .taxAmount(new BigDecimal("33.50"))
                .cgstAmount(new BigDecimal("16.75"))
                .sgstAmount(new BigDecimal("16.75"))
                .igstAmount(BigDecimal.ZERO)
                .roundOffAmount(new BigDecimal("0.50"))
                .totalAmount(new BigDecimal("704.00"))
                .customerName("Aditya Patil")
                .customerPhone("9765432109")
                .billId("BILL-1003")
                .paymentMethod(PaymentMethod.CARD)
                .createdAt(now)
                .updatedAt(now)
                .build();
        o3.addItem(CafeOrderItem.builder().menuItemId(10L).itemName("Creamy Alfredo Pasta").quantity(1).unitPrice(new BigDecimal("240.00")).totalPrice(new BigDecimal("240.00")).variant("Regular").status(OrderItemStatus.SERVED).hsnCode("996331").taxRate(new BigDecimal("5.00")).taxableAmount(new BigDecimal("240.00")).cgstAmount(new BigDecimal("6.00")).sgstAmount(new BigDecimal("6.00")).igstAmount(BigDecimal.ZERO).build());
        o3.addItem(CafeOrderItem.builder().menuItemId(11L).itemName("Iced Caramel Macchiato").quantity(2).unitPrice(new BigDecimal("195.00")).totalPrice(new BigDecimal("390.00")).variant("Regular").status(OrderItemStatus.SERVED).hsnCode("996331").taxRate(new BigDecimal("5.00")).taxableAmount(new BigDecimal("390.00")).cgstAmount(new BigDecimal("9.75")).sgstAmount(new BigDecimal("9.75")).igstAmount(BigDecimal.ZERO).build());
        o3.addItem(CafeOrderItem.builder().menuItemId(12L).itemName("Masala Chai").quantity(1).unitPrice(new BigDecimal("60.00")).totalPrice(new BigDecimal("60.00")).variant("Regular").status(OrderItemStatus.SERVED).hsnCode("996331").taxRate(new BigDecimal("5.00")).taxableAmount(new BigDecimal("60.00")).cgstAmount(new BigDecimal("1.50")).sgstAmount(new BigDecimal("1.50")).igstAmount(BigDecimal.ZERO).build());
        o3 = orderRepository.save(o3);

        CafeBill b3 = CafeBill.builder()
                .businessId(1L)
                .branchId(1L)
                .id("BILL-1003")
                .billNumber("INV-1003")
                .orderId(o3.getId())
                .orderNumber(o3.getOrderNumber())
                .tableId(7L)
                .tableNumber("T7")
                .customerName("Aditya Patil")
                .customerPhone("9765432109")
                .subtotal(new BigDecimal("670.00"))
                .taxableAmount(new BigDecimal("670.00"))
                .gstRate(new BigDecimal("5.00"))
                .gstAmount(new BigDecimal("33.50"))
                .cgstRate(new BigDecimal("2.50"))
                .cgstAmount(new BigDecimal("16.75"))
                .sgstRate(new BigDecimal("2.50"))
                .sgstAmount(new BigDecimal("16.75"))
                .roundOff(new BigDecimal("0.50"))
                .grandTotal(new BigDecimal("704.00"))
                .status(BillStatus.PAID)
                .orderType("DINE_IN")
                .paymentId("PAY-1003")
                .paymentMethod(PaymentMethod.CARD)
                .createdAt(now)
                .paidAt(now)
                .build();
        billRepository.save(b3);

        paymentRepository.save(CafePayment.builder()
                .businessId(1L)
                .branchId(1L)
                .id("PAY-1003")
                .paymentId("PAY-1003")
                .billId("BILL-1003")
                .billNumber("INV-1003")
                .orderId(o3.getId())
                .orderNumber(o3.getOrderNumber())
                .tableId(7L)
                .tableNumber("T7")
                .customerName("Aditya Patil")
                .amount(new BigDecimal("704.00"))
                .paymentMethod(PaymentMethod.CARD)
                .transactionRef("POS-HDFC-99321")
                .status("SUCCESS")
                .notes("POS card swipe")
                .tenderedAmount(new BigDecimal("704.00"))
                .changeAmount(BigDecimal.ZERO)
                .createdAt(now)
                .completedAt(now)
                .build());

        // Order 4 (Yesterday): Dine In - T5 (Sameer Joshi)
        CafeOrder o4 = CafeOrder.builder()
                .businessId(1L)
                .branchId(1L)
                .tableId(5L)
                .tableNumber("T5")
                .orderNumber("ORD-1004")
                .orderType(OrderType.DINE_IN)
                .status(OrderStatus.COMPLETED)
                .subtotal(new BigDecimal("710.00"))
                .taxableAmount(new BigDecimal("710.00"))
                .taxAmount(new BigDecimal("35.50"))
                .cgstAmount(new BigDecimal("17.75"))
                .sgstAmount(new BigDecimal("17.75"))
                .roundOffAmount(new BigDecimal("0.50"))
                .totalAmount(new BigDecimal("746.00"))
                .customerName("Sameer Joshi")
                .customerPhone("9422033445")
                .billId("BILL-1004")
                .paymentMethod(PaymentMethod.UPI)
                .createdAt(yesterday)
                .updatedAt(yesterday)
                .build();
        o4.addItem(CafeOrderItem.builder().menuItemId(5L).itemName("Paneer Tikka Sandwich").quantity(2).unitPrice(new BigDecimal("190.00")).totalPrice(new BigDecimal("380.00")).variant("Regular").status(OrderItemStatus.SERVED).hsnCode("996331").taxRate(new BigDecimal("5.00")).taxableAmount(new BigDecimal("380.00")).cgstAmount(new BigDecimal("9.50")).sgstAmount(new BigDecimal("9.50")).igstAmount(BigDecimal.ZERO).build());
        o4.addItem(CafeOrderItem.builder().menuItemId(8L).itemName("Chocolate Brownie").quantity(1).unitPrice(new BigDecimal("160.00")).totalPrice(new BigDecimal("160.00")).variant("Standard").status(OrderItemStatus.SERVED).hsnCode("1905").taxRate(new BigDecimal("5.00")).taxableAmount(new BigDecimal("160.00")).cgstAmount(new BigDecimal("4.00")).sgstAmount(new BigDecimal("4.00")).igstAmount(BigDecimal.ZERO).build());
        o4.addItem(CafeOrderItem.builder().menuItemId(7L).itemName("Cold Brew").quantity(1).unitPrice(new BigDecimal("170.00")).totalPrice(new BigDecimal("170.00")).variant("Standard").status(OrderItemStatus.SERVED).hsnCode("996331").taxRate(new BigDecimal("5.00")).taxableAmount(new BigDecimal("170.00")).cgstAmount(new BigDecimal("4.25")).sgstAmount(new BigDecimal("4.25")).igstAmount(BigDecimal.ZERO).build());
        o4 = orderRepository.save(o4);

        CafeBill b4 = CafeBill.builder()
                .businessId(1L)
                .branchId(1L)
                .id("BILL-1004")
                .billNumber("INV-1004")
                .orderId(o4.getId())
                .orderNumber(o4.getOrderNumber())
                .tableId(5L)
                .tableNumber("T5")
                .customerName("Sameer Joshi")
                .customerPhone("9422033445")
                .subtotal(new BigDecimal("710.00"))
                .taxableAmount(new BigDecimal("710.00"))
                .gstRate(new BigDecimal("5.00"))
                .gstAmount(new BigDecimal("35.50"))
                .cgstRate(new BigDecimal("2.50"))
                .cgstAmount(new BigDecimal("17.75"))
                .sgstRate(new BigDecimal("2.50"))
                .sgstAmount(new BigDecimal("17.75"))
                .roundOff(new BigDecimal("0.50"))
                .grandTotal(new BigDecimal("746.00"))
                .status(BillStatus.PAID)
                .orderType("DINE_IN")
                .paymentId("PAY-1004")
                .paymentMethod(PaymentMethod.UPI)
                .createdAt(yesterday)
                .paidAt(yesterday)
                .build();
        billRepository.save(b4);

        paymentRepository.save(CafePayment.builder()
                .businessId(1L)
                .branchId(1L)
                .id("PAY-1004")
                .paymentId("PAY-1004")
                .billId("BILL-1004")
                .billNumber("INV-1004")
                .orderId(o4.getId())
                .orderNumber(o4.getOrderNumber())
                .tableId(5L)
                .tableNumber("T5")
                .customerName("Sameer Joshi")
                .amount(new BigDecimal("746.00"))
                .paymentMethod(PaymentMethod.UPI)
                .transactionRef("UPI/2026/778812")
                .status("SUCCESS")
                .notes("GPay QR settlement")
                .tenderedAmount(new BigDecimal("746.00"))
                .changeAmount(BigDecimal.ZERO)
                .createdAt(yesterday)
                .completedAt(yesterday)
                .build());

        // Order 5 (Yesterday): Takeaway (Ananya Sen)
        CafeOrder o5 = CafeOrder.builder()
                .businessId(1L)
                .branchId(1L)
                .tableId(null)
                .tableNumber("Takeaway")
                .orderNumber("ORD-1005")
                .orderType(OrderType.TAKEAWAY)
                .status(OrderStatus.COMPLETED)
                .subtotal(new BigDecimal("520.00"))
                .taxableAmount(new BigDecimal("520.00"))
                .taxAmount(new BigDecimal("26.00"))
                .cgstAmount(new BigDecimal("13.00"))
                .sgstAmount(new BigDecimal("13.00"))
                .totalAmount(new BigDecimal("546.00"))
                .customerName("Ananya Sen")
                .customerPhone("9833411223")
                .billId("BILL-1005")
                .paymentMethod(PaymentMethod.UPI)
                .createdAt(yesterday)
                .updatedAt(yesterday)
                .build();
        o5.addItem(CafeOrderItem.builder().menuItemId(9L).itemName("Farmhouse Pizza").quantity(1).unitPrice(new BigDecimal("280.00")).totalPrice(new BigDecimal("280.00")).variant("Regular").status(OrderItemStatus.SERVED).hsnCode("996331").taxRate(new BigDecimal("5.00")).taxableAmount(new BigDecimal("280.00")).cgstAmount(new BigDecimal("7.00")).sgstAmount(new BigDecimal("7.00")).igstAmount(BigDecimal.ZERO).build());
        o5.addItem(CafeOrderItem.builder().menuItemId(10L).itemName("Creamy Alfredo Pasta").quantity(1).unitPrice(new BigDecimal("240.00")).totalPrice(new BigDecimal("240.00")).variant("Regular").status(OrderItemStatus.SERVED).hsnCode("996331").taxRate(new BigDecimal("5.00")).taxableAmount(new BigDecimal("240.00")).cgstAmount(new BigDecimal("6.00")).sgstAmount(new BigDecimal("6.00")).igstAmount(BigDecimal.ZERO).build());
        o5 = orderRepository.save(o5);

        CafeBill b5 = CafeBill.builder()
                .businessId(1L)
                .branchId(1L)
                .id("BILL-1005")
                .billNumber("INV-1005")
                .orderId(o5.getId())
                .orderNumber(o5.getOrderNumber())
                .customerName("Ananya Sen")
                .customerPhone("9833411223")
                .subtotal(new BigDecimal("520.00"))
                .taxableAmount(new BigDecimal("520.00"))
                .gstRate(new BigDecimal("5.00"))
                .gstAmount(new BigDecimal("26.00"))
                .cgstRate(new BigDecimal("2.50"))
                .cgstAmount(new BigDecimal("13.00"))
                .sgstRate(new BigDecimal("2.50"))
                .sgstAmount(new BigDecimal("13.00"))
                .grandTotal(new BigDecimal("546.00"))
                .status(BillStatus.PAID)
                .orderType("TAKEAWAY")
                .paymentId("PAY-1005")
                .paymentMethod(PaymentMethod.UPI)
                .createdAt(yesterday)
                .paidAt(yesterday)
                .build();
        billRepository.save(b5);

        paymentRepository.save(CafePayment.builder()
                .businessId(1L)
                .branchId(1L)
                .id("PAY-1005")
                .paymentId("PAY-1005")
                .billId("BILL-1005")
                .billNumber("INV-1005")
                .orderId(o5.getId())
                .orderNumber(o5.getOrderNumber())
                .customerName("Ananya Sen")
                .amount(new BigDecimal("546.00"))
                .paymentMethod(PaymentMethod.UPI)
                .transactionRef("PAYTM-WLT-55410")
                .status("SUCCESS")
                .notes("Paytm wallet checkout")
                .tenderedAmount(new BigDecimal("546.00"))
                .changeAmount(BigDecimal.ZERO)
                .createdAt(yesterday)
                .completedAt(yesterday)
                .build());

        // Order 6 (3 Days Ago): Dine In - T1 (Kunal Roy)
        CafeOrder o6 = CafeOrder.builder()
                .businessId(1L)
                .branchId(1L)
                .tableId(1L)
                .tableNumber("T1")
                .orderNumber("ORD-1006")
                .orderType(OrderType.DINE_IN)
                .status(OrderStatus.COMPLETED)
                .subtotal(new BigDecimal("450.00"))
                .taxableAmount(new BigDecimal("450.00"))
                .taxAmount(new BigDecimal("22.50"))
                .cgstAmount(new BigDecimal("11.25"))
                .sgstAmount(new BigDecimal("11.25"))
                .roundOffAmount(new BigDecimal("-0.50"))
                .totalAmount(new BigDecimal("472.00"))
                .customerName("Kunal Roy")
                .customerPhone("9890123456")
                .billId("BILL-1006")
                .paymentMethod(PaymentMethod.CASH)
                .createdAt(day3Ago)
                .updatedAt(day3Ago)
                .build();
        o6.addItem(CafeOrderItem.builder().menuItemId(1L).itemName("Artisan Cappuccino").quantity(1).unitPrice(new BigDecimal("160.00")).totalPrice(new BigDecimal("160.00")).variant("Regular").status(OrderItemStatus.SERVED).hsnCode("996331").taxRate(new BigDecimal("5.00")).taxableAmount(new BigDecimal("160.00")).cgstAmount(new BigDecimal("4.00")).sgstAmount(new BigDecimal("4.00")).igstAmount(BigDecimal.ZERO).build());
        o6.addItem(CafeOrderItem.builder().menuItemId(5L).itemName("Paneer Tikka Sandwich").quantity(1).unitPrice(new BigDecimal("190.00")).totalPrice(new BigDecimal("190.00")).variant("Regular").status(OrderItemStatus.SERVED).hsnCode("996331").taxRate(new BigDecimal("5.00")).taxableAmount(new BigDecimal("190.00")).cgstAmount(new BigDecimal("4.75")).sgstAmount(new BigDecimal("4.75")).igstAmount(BigDecimal.ZERO).build());
        o6.addItem(CafeOrderItem.builder().menuItemId(4L).itemName("French Fries").quantity(1).unitPrice(new BigDecimal("110.00")).totalPrice(new BigDecimal("110.00")).variant("Regular").status(OrderItemStatus.SERVED).hsnCode("996331").taxRate(new BigDecimal("5.00")).taxableAmount(new BigDecimal("110.00")).cgstAmount(new BigDecimal("2.75")).sgstAmount(new BigDecimal("2.75")).igstAmount(BigDecimal.ZERO).build());
        o6 = orderRepository.save(o6);

        CafeBill b6 = CafeBill.builder()
                .businessId(1L)
                .branchId(1L)
                .id("BILL-1006")
                .billNumber("INV-1006")
                .orderId(o6.getId())
                .orderNumber(o6.getOrderNumber())
                .tableId(1L)
                .tableNumber("T1")
                .customerName("Kunal Roy")
                .customerPhone("9890123456")
                .subtotal(new BigDecimal("450.00"))
                .taxableAmount(new BigDecimal("450.00"))
                .gstRate(new BigDecimal("5.00"))
                .gstAmount(new BigDecimal("22.50"))
                .cgstRate(new BigDecimal("2.50"))
                .cgstAmount(new BigDecimal("11.25"))
                .sgstRate(new BigDecimal("2.50"))
                .sgstAmount(new BigDecimal("11.25"))
                .roundOff(new BigDecimal("-0.50"))
                .grandTotal(new BigDecimal("472.00"))
                .status(BillStatus.PAID)
                .orderType("DINE_IN")
                .paymentId("PAY-1006")
                .paymentMethod(PaymentMethod.CASH)
                .createdAt(day3Ago)
                .paidAt(day3Ago)
                .build();
        billRepository.save(b6);

        paymentRepository.save(CafePayment.builder()
                .businessId(1L)
                .branchId(1L)
                .id("PAY-1006")
                .paymentId("PAY-1006")
                .billId("BILL-1006")
                .billNumber("INV-1006")
                .orderId(o6.getId())
                .orderNumber(o6.getOrderNumber())
                .tableId(1L)
                .tableNumber("T1")
                .customerName("Kunal Roy")
                .amount(new BigDecimal("472.00"))
                .paymentMethod(PaymentMethod.CASH)
                .transactionRef("CSH-1006")
                .status("SUCCESS")
                .notes("Cash received at counter")
                .tenderedAmount(new BigDecimal("500.00"))
                .changeAmount(new BigDecimal("28.00"))
                .createdAt(day3Ago)
                .completedAt(day3Ago)
                .build());

        // Order 7 (4 Days Ago): Dine In - T10 (Vikram Mehta - Corporate Nexus IT)
        CafeOrder o7 = CafeOrder.builder()
                .businessId(1L)
                .branchId(1L)
                .tableId(10L)
                .tableNumber("T10")
                .orderNumber("ORD-1007")
                .orderType(OrderType.DINE_IN)
                .status(OrderStatus.COMPLETED)
                .subtotal(new BigDecimal("1320.00"))
                .taxableAmount(new BigDecimal("1320.00"))
                .taxAmount(new BigDecimal("66.00"))
                .cgstAmount(new BigDecimal("33.00"))
                .sgstAmount(new BigDecimal("33.00"))
                .totalAmount(new BigDecimal("1386.00"))
                .customerName("Vikram Mehta (Nexus IT)")
                .customerPhone("9820098765")
                .customerGstin("27AABCN1234F1Z8")
                .billId("BILL-1007")
                .paymentMethod(PaymentMethod.CARD)
                .createdAt(day4Ago)
                .updatedAt(day4Ago)
                .build();
        o7.addItem(CafeOrderItem.builder().menuItemId(9L).itemName("Farmhouse Pizza").quantity(2).unitPrice(new BigDecimal("280.00")).totalPrice(new BigDecimal("560.00")).variant("Regular").status(OrderItemStatus.SERVED).hsnCode("996331").taxRate(new BigDecimal("5.00")).taxableAmount(new BigDecimal("560.00")).cgstAmount(new BigDecimal("14.00")).sgstAmount(new BigDecimal("14.00")).igstAmount(BigDecimal.ZERO).build());
        o7.addItem(CafeOrderItem.builder().menuItemId(10L).itemName("Creamy Alfredo Pasta").quantity(2).unitPrice(new BigDecimal("240.00")).totalPrice(new BigDecimal("480.00")).variant("Regular").status(OrderItemStatus.SERVED).hsnCode("996331").taxRate(new BigDecimal("5.00")).taxableAmount(new BigDecimal("480.00")).cgstAmount(new BigDecimal("12.00")).sgstAmount(new BigDecimal("12.00")).igstAmount(BigDecimal.ZERO).build());
        o7.addItem(CafeOrderItem.builder().menuItemId(3L).itemName("Peri Peri French Fries").quantity(2).unitPrice(new BigDecimal("130.00")).totalPrice(new BigDecimal("260.00")).variant("Regular").status(OrderItemStatus.SERVED).hsnCode("996331").taxRate(new BigDecimal("5.00")).taxableAmount(new BigDecimal("260.00")).cgstAmount(new BigDecimal("6.50")).sgstAmount(new BigDecimal("6.50")).igstAmount(BigDecimal.ZERO).build());
        o7 = orderRepository.save(o7);

        CafeBill b7 = CafeBill.builder()
                .businessId(1L)
                .branchId(1L)
                .id("BILL-1007")
                .billNumber("INV-1007")
                .orderId(o7.getId())
                .orderNumber(o7.getOrderNumber())
                .tableId(10L)
                .tableNumber("T10")
                .customerName("Vikram Mehta (Nexus IT)")
                .customerPhone("9820098765")
                .customerGstin("27AABCN1234F1Z8")
                .subtotal(new BigDecimal("1320.00"))
                .taxableAmount(new BigDecimal("1320.00"))
                .gstRate(new BigDecimal("5.00"))
                .gstAmount(new BigDecimal("66.00"))
                .cgstRate(new BigDecimal("2.50"))
                .cgstAmount(new BigDecimal("33.00"))
                .sgstRate(new BigDecimal("2.50"))
                .sgstAmount(new BigDecimal("33.00"))
                .grandTotal(new BigDecimal("1386.00"))
                .status(BillStatus.PAID)
                .orderType("DINE_IN")
                .paymentId("PAY-1007")
                .paymentMethod(PaymentMethod.CARD)
                .createdAt(day4Ago)
                .paidAt(day4Ago)
                .build();
        billRepository.save(b7);

        paymentRepository.save(CafePayment.builder()
                .businessId(1L)
                .branchId(1L)
                .id("PAY-1007")
                .paymentId("PAY-1007")
                .billId("BILL-1007")
                .billNumber("INV-1007")
                .orderId(o7.getId())
                .orderNumber(o7.getOrderNumber())
                .tableId(10L)
                .tableNumber("T10")
                .customerName("Vikram Mehta (Nexus IT)")
                .amount(new BigDecimal("1386.00"))
                .paymentMethod(PaymentMethod.CARD)
                .transactionRef("POS-CORP-4401")
                .status("SUCCESS")
                .notes("Corporate Card Payment")
                .tenderedAmount(new BigDecimal("1386.00"))
                .changeAmount(BigDecimal.ZERO)
                .createdAt(day4Ago)
                .completedAt(day4Ago)
                .build());

        // Order 8 (5 Days Ago): Dine In - T4 (Neha Gupta)
        CafeOrder o8 = CafeOrder.builder()
                .businessId(1L)
                .branchId(1L)
                .tableId(4L)
                .tableNumber("T4")
                .orderNumber("ORD-1008")
                .orderType(OrderType.DINE_IN)
                .status(OrderStatus.COMPLETED)
                .subtotal(new BigDecimal("540.00"))
                .taxableAmount(new BigDecimal("540.00"))
                .taxAmount(new BigDecimal("27.00"))
                .cgstAmount(new BigDecimal("13.50"))
                .sgstAmount(new BigDecimal("13.50"))
                .totalAmount(new BigDecimal("567.00"))
                .customerName("Neha Gupta")
                .customerPhone("9819088776")
                .billId("BILL-1008")
                .paymentMethod(PaymentMethod.UPI)
                .createdAt(day5Ago)
                .updatedAt(day5Ago)
                .build();
        o8.addItem(CafeOrderItem.builder().menuItemId(2L).itemName("Hazelnut Cold Coffee").quantity(1).unitPrice(new BigDecimal("180.00")).totalPrice(new BigDecimal("180.00")).variant("Regular").status(OrderItemStatus.SERVED).hsnCode("996331").taxRate(new BigDecimal("5.00")).taxableAmount(new BigDecimal("180.00")).cgstAmount(new BigDecimal("4.50")).sgstAmount(new BigDecimal("4.50")).igstAmount(BigDecimal.ZERO).build());
        o8.addItem(CafeOrderItem.builder().menuItemId(1L).itemName("Artisan Cappuccino").quantity(1).unitPrice(new BigDecimal("160.00")).totalPrice(new BigDecimal("160.00")).variant("Regular").status(OrderItemStatus.SERVED).hsnCode("996331").taxRate(new BigDecimal("5.00")).taxableAmount(new BigDecimal("160.00")).cgstAmount(new BigDecimal("4.00")).sgstAmount(new BigDecimal("4.00")).igstAmount(BigDecimal.ZERO).build());
        o8.addItem(CafeOrderItem.builder().menuItemId(8L).itemName("Chocolate Brownie").quantity(1).unitPrice(new BigDecimal("160.00")).totalPrice(new BigDecimal("160.00")).variant("Regular").status(OrderItemStatus.SERVED).hsnCode("1905").taxRate(new BigDecimal("5.00")).taxableAmount(new BigDecimal("160.00")).cgstAmount(new BigDecimal("4.00")).sgstAmount(new BigDecimal("4.00")).igstAmount(BigDecimal.ZERO).build());
        o8.addItem(CafeOrderItem.builder().menuItemId(6L).itemName("Butter Croissant").quantity(1).unitPrice(new BigDecimal("120.00")).totalPrice(new BigDecimal("120.00")).variant("Regular").status(OrderItemStatus.SERVED).hsnCode("1905").taxRate(new BigDecimal("5.00")).taxableAmount(new BigDecimal("120.00")).cgstAmount(new BigDecimal("3.00")).sgstAmount(new BigDecimal("3.00")).igstAmount(BigDecimal.ZERO).build());
        o8 = orderRepository.save(o8);

        CafeBill b8 = CafeBill.builder()
                .businessId(1L)
                .branchId(1L)
                .id("BILL-1008")
                .billNumber("INV-1008")
                .orderId(o8.getId())
                .orderNumber(o8.getOrderNumber())
                .tableId(4L)
                .tableNumber("T4")
                .customerName("Neha Gupta")
                .customerPhone("9819088776")
                .subtotal(new BigDecimal("540.00"))
                .taxableAmount(new BigDecimal("540.00"))
                .gstRate(new BigDecimal("5.00"))
                .gstAmount(new BigDecimal("27.00"))
                .cgstRate(new BigDecimal("2.50"))
                .cgstAmount(new BigDecimal("13.50"))
                .sgstRate(new BigDecimal("2.50"))
                .sgstAmount(new BigDecimal("13.50"))
                .grandTotal(new BigDecimal("567.00"))
                .status(BillStatus.PAID)
                .orderType("DINE_IN")
                .paymentId("PAY-1008")
                .paymentMethod(PaymentMethod.UPI)
                .createdAt(day5Ago)
                .paidAt(day5Ago)
                .build();
        billRepository.save(b8);

        paymentRepository.save(CafePayment.builder()
                .businessId(1L)
                .branchId(1L)
                .id("PAY-1008")
                .paymentId("PAY-1008")
                .billId("BILL-1008")
                .billNumber("INV-1008")
                .orderId(o8.getId())
                .orderNumber(o8.getOrderNumber())
                .tableId(4L)
                .tableNumber("T4")
                .customerName("Neha Gupta")
                .amount(new BigDecimal("567.00"))
                .paymentMethod(PaymentMethod.UPI)
                .transactionRef("UPI/2026/119933")
                .status("SUCCESS")
                .notes("UPI PhonePe QR payment")
                .tenderedAmount(new BigDecimal("567.00"))
                .changeAmount(BigDecimal.ZERO)
                .createdAt(day5Ago)
                .completedAt(day5Ago)
                .build());

        log.info("Cafe dummy report data successfully seeded with 8 completed orders, bills, and payments!");
    }

    public synchronized int seedHistoricalOrdersIfMissing() {
        LocalDate today = LocalDate.now();
        boolean hasPastData = orderRepository.findAll().stream()
                .anyMatch(o -> o.getCreatedAt() != null && o.getCreatedAt().toLocalDate().isBefore(today));
        if (hasPastData) {
            log.info("Historical cafe orders already exist. Skipping historical seeding.");
            return 0;
        }

        log.info("Seeding realistic historical dummy data for Cafe Reports & Trends (Yesterday & Past 6 Days)...");
        LocalDateTime now = LocalDateTime.now();
        int seededCount = 0;

        // Day -1 (Yesterday): 3 orders
        // 1. Yesterday Lunch: Dine In T5 (Sameer Joshi)
        LocalDateTime yestLunch = now.minusDays(1).withHour(12).withMinute(45).withSecond(0);
        seededCount += seedOrderWithBillAndPayment(
                "HIST-ORD-101", OrderType.DINE_IN, 5L, "T5", "Sameer Joshi", "9422033445",
                List.of(
                        createItem(5L, "Paneer Tikka Sandwich", 2, new BigDecimal("190.00"), "Regular"),
                        createItem(8L, "Chocolate Brownie", 1, new BigDecimal("160.00"), "Standard"),
                        createItem(7L, "Cold Brew", 1, new BigDecimal("170.00"), "Standard")
                ),
                new BigDecimal("710.00"), new BigDecimal("35.50"), new BigDecimal("0.50"), new BigDecimal("746.00"),
                PaymentMethod.UPI, "HIST-BILL-101", "HIST-INV-101", "HIST-PAY-101", "UPI/HIST/778812", yestLunch
        );

        // 2. Yesterday Evening: Takeaway (Ananya Sen)
        LocalDateTime yestEve = now.minusDays(1).withHour(18).withMinute(30).withSecond(0);
        seededCount += seedOrderWithBillAndPayment(
                "HIST-ORD-102", OrderType.TAKEAWAY, null, "Takeaway", "Ananya Sen", "9833411223",
                List.of(
                        createItem(9L, "Farmhouse Pizza", 1, new BigDecimal("280.00"), "Regular"),
                        createItem(10L, "Creamy Alfredo Pasta", 1, new BigDecimal("240.00"), "Regular")
                ),
                new BigDecimal("520.00"), new BigDecimal("26.00"), BigDecimal.ZERO, new BigDecimal("546.00"),
                PaymentMethod.UPI, "HIST-BILL-102", "HIST-INV-102", "HIST-PAY-102", "UPI/HIST/554101", yestEve
        );

        // 3. Yesterday Night: Dine In T2 (Kavita Nair)
        LocalDateTime yestNight = now.minusDays(1).withHour(20).withMinute(15).withSecond(0);
        seededCount += seedOrderWithBillAndPayment(
                "HIST-ORD-103", OrderType.DINE_IN, 2L, "T2", "Kavita Nair", "9876501234",
                List.of(
                        createItem(1L, "Artisan Cappuccino", 2, new BigDecimal("160.00"), "Regular"),
                        createItem(6L, "Butter Croissant", 2, new BigDecimal("120.00"), "Fresh Bake"),
                        createItem(12L, "Masala Chai", 1, new BigDecimal("60.00"), "Regular")
                ),
                new BigDecimal("620.00"), new BigDecimal("31.00"), new BigDecimal("-1.00"), new BigDecimal("650.00"),
                PaymentMethod.CASH, "HIST-BILL-103", "HIST-INV-103", "HIST-PAY-103", "CSH-HIST-103", yestNight
        );

        // Day -2 (2 Days Ago): 2 orders
        LocalDateTime d2Lunch = now.minusDays(2).withHour(14).withMinute(15).withSecond(0);
        seededCount += seedOrderWithBillAndPayment(
                "HIST-ORD-201", OrderType.DINE_IN, 3L, "T3", "Amit Deshmukh", "9822456789",
                List.of(
                        createItem(1L, "Artisan Cappuccino", 1, new BigDecimal("160.00"), "Regular"),
                        createItem(2L, "Hazelnut Cold Coffee", 1, new BigDecimal("180.00"), "Regular"),
                        createItem(3L, "Peri Peri French Fries", 1, new BigDecimal("130.00"), "Regular")
                ),
                new BigDecimal("470.00"), new BigDecimal("23.50"), new BigDecimal("0.50"), new BigDecimal("494.00"),
                PaymentMethod.UPI, "HIST-BILL-201", "HIST-INV-201", "HIST-PAY-201", "UPI/HIST/223311", d2Lunch
        );

        LocalDateTime d2Eve = now.minusDays(2).withHour(19).withMinute(0).withSecond(0);
        seededCount += seedOrderWithBillAndPayment(
                "HIST-ORD-202", OrderType.TAKEAWAY, null, "Takeaway", "Priyanka Ranade", "9923098123",
                List.of(
                        createItem(10L, "Creamy Alfredo Pasta", 1, new BigDecimal("240.00"), "Regular"),
                        createItem(12L, "Masala Chai", 2, new BigDecimal("60.00"), "Regular")
                ),
                new BigDecimal("360.00"), new BigDecimal("18.00"), BigDecimal.ZERO, new BigDecimal("378.00"),
                PaymentMethod.CASH, "HIST-BILL-202", "HIST-INV-202", "HIST-PAY-202", "CSH-HIST-202", d2Eve
        );

        // Day -3 (3 Days Ago): 2 orders
        LocalDateTime d3Lunch = now.minusDays(3).withHour(13).withMinute(30).withSecond(0);
        seededCount += seedOrderWithBillAndPayment(
                "HIST-ORD-301", OrderType.DINE_IN, 1L, "T1", "Kunal Roy", "9890123456",
                List.of(
                        createItem(1L, "Artisan Cappuccino", 1, new BigDecimal("160.00"), "Regular"),
                        createItem(5L, "Paneer Tikka Sandwich", 1, new BigDecimal("190.00"), "Regular"),
                        createItem(4L, "French Fries", 1, new BigDecimal("110.00"), "Regular")
                ),
                new BigDecimal("450.00"), new BigDecimal("22.50"), new BigDecimal("-0.50"), new BigDecimal("472.00"),
                PaymentMethod.CASH, "HIST-BILL-301", "HIST-INV-301", "HIST-PAY-301", "CSH-HIST-301", d3Lunch
        );

        LocalDateTime d3Night = now.minusDays(3).withHour(20).withMinute(30).withSecond(0);
        seededCount += seedOrderWithBillAndPayment(
                "HIST-ORD-302", OrderType.DINE_IN, 8L, "T8", "Sneha Kadam", "9766554433",
                List.of(
                        createItem(9L, "Farmhouse Pizza", 2, new BigDecimal("280.00"), "Regular"),
                        createItem(7L, "Cold Brew", 2, new BigDecimal("170.00"), "Standard")
                ),
                new BigDecimal("900.00"), new BigDecimal("45.00"), BigDecimal.ZERO, new BigDecimal("945.00"),
                PaymentMethod.CARD, "HIST-BILL-302", "HIST-INV-302", "HIST-PAY-302", "POS-HDFC-88991", d3Night
        );

        // Day -4 (4 Days Ago): 2 orders
        LocalDateTime d4Lunch = now.minusDays(4).withHour(13).withMinute(10).withSecond(0);
        seededCount += seedOrderWithBillAndPayment(
                "HIST-ORD-401", OrderType.DINE_IN, 10L, "T10", "Vikram Mehta (Nexus IT)", "9820098765",
                List.of(
                        createItem(9L, "Farmhouse Pizza", 2, new BigDecimal("280.00"), "Regular"),
                        createItem(10L, "Creamy Alfredo Pasta", 2, new BigDecimal("240.00"), "Regular"),
                        createItem(3L, "Peri Peri French Fries", 2, new BigDecimal("130.00"), "Regular")
                ),
                new BigDecimal("1320.00"), new BigDecimal("66.00"), BigDecimal.ZERO, new BigDecimal("1386.00"),
                PaymentMethod.CARD, "HIST-BILL-401", "HIST-INV-401", "HIST-PAY-401", "POS-CORP-4401", d4Lunch
        );

        LocalDateTime d4Tea = now.minusDays(4).withHour(17).withMinute(45).withSecond(0);
        seededCount += seedOrderWithBillAndPayment(
                "HIST-ORD-402", OrderType.DINE_IN, 6L, "T6", "Tanvi Shinde", "9819123890",
                List.of(
                        createItem(2L, "Hazelnut Cold Coffee", 2, new BigDecimal("180.00"), "Regular"),
                        createItem(8L, "Chocolate Brownie", 2, new BigDecimal("160.00"), "Regular")
                ),
                new BigDecimal("680.00"), new BigDecimal("34.00"), BigDecimal.ZERO, new BigDecimal("714.00"),
                PaymentMethod.UPI, "HIST-BILL-402", "HIST-INV-402", "HIST-PAY-402", "UPI/HIST/667788", d4Tea
        );

        // Day -5 (5 Days Ago): 2 orders
        LocalDateTime d5Tea = now.minusDays(5).withHour(15).withMinute(20).withSecond(0);
        seededCount += seedOrderWithBillAndPayment(
                "HIST-ORD-501", OrderType.DINE_IN, 4L, "T4", "Neha Gupta", "9819088776",
                List.of(
                        createItem(2L, "Hazelnut Cold Coffee", 1, new BigDecimal("180.00"), "Regular"),
                        createItem(1L, "Artisan Cappuccino", 1, new BigDecimal("160.00"), "Regular"),
                        createItem(8L, "Chocolate Brownie", 1, new BigDecimal("160.00"), "Regular"),
                        createItem(6L, "Butter Croissant", 1, new BigDecimal("120.00"), "Regular")
                ),
                new BigDecimal("540.00"), new BigDecimal("27.00"), BigDecimal.ZERO, new BigDecimal("567.00"),
                PaymentMethod.UPI, "HIST-BILL-501", "HIST-INV-501", "HIST-PAY-501", "UPI/HIST/119933", d5Tea
        );

        LocalDateTime d5Eve = now.minusDays(5).withHour(19).withMinute(15).withSecond(0);
        seededCount += seedOrderWithBillAndPayment(
                "HIST-ORD-502", OrderType.TAKEAWAY, null, "Takeaway", "Rohit Bhave", "9922114455",
                List.of(
                        createItem(9L, "Farmhouse Pizza", 1, new BigDecimal("280.00"), "Regular"),
                        createItem(11L, "Iced Caramel Macchiato", 1, new BigDecimal("195.00"), "Regular")
                ),
                new BigDecimal("475.00"), new BigDecimal("23.75"), new BigDecimal("0.25"), new BigDecimal("499.00"),
                PaymentMethod.CASH, "HIST-BILL-502", "HIST-INV-502", "HIST-PAY-502", "CSH-HIST-502", d5Eve
        );

        // Day -6 (6 Days Ago): 2 orders
        LocalDateTime d6Lunch = now.minusDays(6).withHour(12).withMinute(30).withSecond(0);
        seededCount += seedOrderWithBillAndPayment(
                "HIST-ORD-601", OrderType.DINE_IN, 7L, "T7", "Manish Verma", "9823344556",
                List.of(
                        createItem(10L, "Creamy Alfredo Pasta", 1, new BigDecimal("240.00"), "Regular"),
                        createItem(4L, "French Fries", 1, new BigDecimal("110.00"), "Regular"),
                        createItem(1L, "Artisan Cappuccino", 1, new BigDecimal("160.00"), "Regular")
                ),
                new BigDecimal("510.00"), new BigDecimal("25.50"), new BigDecimal("0.50"), new BigDecimal("536.00"),
                PaymentMethod.UPI, "HIST-BILL-601", "HIST-INV-601", "HIST-PAY-601", "UPI/HIST/998877", d6Lunch
        );

        LocalDateTime d6Eve = now.minusDays(6).withHour(18).withMinute(0).withSecond(0);
        seededCount += seedOrderWithBillAndPayment(
                "HIST-ORD-602", OrderType.DINE_IN, 9L, "T9", "Deepak Thorat", "9765123987",
                List.of(
                        createItem(5L, "Paneer Tikka Sandwich", 2, new BigDecimal("190.00"), "Regular"),
                        createItem(12L, "Masala Chai", 2, new BigDecimal("60.00"), "Regular")
                ),
                new BigDecimal("500.00"), new BigDecimal("25.00"), BigDecimal.ZERO, new BigDecimal("525.00"),
                PaymentMethod.CASH, "HIST-BILL-602", "HIST-INV-602", "HIST-PAY-602", "CSH-HIST-602", d6Eve
        );

        log.info("Historical cafe dummy data successfully seeded with {} completed orders, bills, and payments across the past 6 days!", seededCount);
        return seededCount;
    }

    private int seedOrderWithBillAndPayment(
            String orderNumber, OrderType orderType, Long tableId, String tableNumber,
            String customerName, String customerPhone,
            List<CafeOrderItem> items, BigDecimal subtotal, BigDecimal taxAmount,
            BigDecimal roundOff, BigDecimal totalAmount, PaymentMethod paymentMethod,
            String billId, String billNumber, String paymentId, String txRef,
            LocalDateTime timestamp) {

        if (orderRepository.existsByOrderNumber(orderNumber)) return 0;
        if (billRepository.existsById(billId)) return 0;

        BigDecimal halfTax = taxAmount.divide(BigDecimal.valueOf(2), 2, RoundingMode.HALF_UP);

        CafeOrder order = CafeOrder.builder()
                .businessId(1L)
                .branchId(1L)
                .tableId(tableId)
                .tableNumber(tableNumber)
                .orderNumber(orderNumber)
                .orderType(orderType)
                .status(OrderStatus.COMPLETED)
                .subtotal(subtotal)
                .taxableAmount(subtotal)
                .taxAmount(taxAmount)
                .cgstAmount(halfTax)
                .sgstAmount(halfTax)
                .igstAmount(BigDecimal.ZERO)
                .discountAmount(BigDecimal.ZERO)
                .serviceChargeAmount(BigDecimal.ZERO)
                .roundOffAmount(roundOff)
                .totalAmount(totalAmount)
                .customerName(customerName)
                .customerPhone(customerPhone)
                .billId(billId)
                .paymentMethod(paymentMethod)
                .createdAt(timestamp)
                .updatedAt(timestamp)
                .build();

        for (CafeOrderItem item : items) {
            order.addItem(item);
        }
        order = orderRepository.save(order);

        CafeBill bill = CafeBill.builder()
                .businessId(1L)
                .branchId(1L)
                .id(billId)
                .billNumber(billNumber)
                .orderId(order.getId())
                .orderNumber(order.getOrderNumber())
                .tableId(tableId)
                .tableNumber(tableNumber)
                .orderType(orderType.name())
                .customerName(customerName)
                .customerPhone(customerPhone)
                .subtotal(subtotal)
                .taxableAmount(subtotal)
                .gstRate(new BigDecimal("5.00"))
                .gstAmount(taxAmount)
                .cgstRate(new BigDecimal("2.50"))
                .cgstAmount(halfTax)
                .sgstRate(new BigDecimal("2.50"))
                .sgstAmount(halfTax)
                .igstRate(BigDecimal.ZERO)
                .igstAmount(BigDecimal.ZERO)
                .roundOff(roundOff)
                .grandTotal(totalAmount)
                .status(BillStatus.PAID)
                .paymentId(paymentId)
                .paymentMethod(paymentMethod)
                .createdAt(timestamp)
                .paidAt(timestamp)
                .build();
        billRepository.save(bill);

        CafePayment payment = CafePayment.builder()
                .businessId(1L)
                .branchId(1L)
                .id(paymentId)
                .paymentId(paymentId)
                .billId(billId)
                .billNumber(billNumber)
                .orderId(order.getId())
                .orderNumber(order.getOrderNumber())
                .tableId(tableId)
                .tableNumber(tableNumber)
                .customerName(customerName)
                .amount(totalAmount)
                .paymentMethod(paymentMethod)
                .transactionRef(txRef)
                .status("SUCCESS")
                .notes("Historical settlement (" + paymentMethod + ")")
                .tenderedAmount(totalAmount)
                .changeAmount(BigDecimal.ZERO)
                .createdAt(timestamp)
                .completedAt(timestamp)
                .build();
        paymentRepository.save(payment);

        try {
            jdbcTemplate.update("UPDATE cafe_orders SET created_at = ?, updated_at = ? WHERE id = ?", timestamp, timestamp, order.getId());
            jdbcTemplate.update("UPDATE cafe_bills SET created_at = ?, paid_at = ? WHERE id = ?", timestamp, timestamp, billId);
            jdbcTemplate.update("UPDATE cafe_payments SET created_at = ?, completed_at = ? WHERE id = ?", timestamp, timestamp, paymentId);
        } catch (Exception ex) {
            log.warn("Failed to override historical timestamps via SQL for order {}: {}", orderNumber, ex.getMessage());
        }

        return 1;
    }

    private CafeOrderItem createItem(Long menuItemId, String itemName, int qty, BigDecimal unitPrice, String variant) {
        BigDecimal total = unitPrice.multiply(BigDecimal.valueOf(qty));
        BigDecimal taxRate = new BigDecimal("5.00");
        BigDecimal tax = total.multiply(taxRate).divide(BigDecimal.valueOf(100), 2, RoundingMode.HALF_UP);
        BigDecimal halfTax = tax.divide(BigDecimal.valueOf(2), 2, RoundingMode.HALF_UP);
        return CafeOrderItem.builder()
                .menuItemId(menuItemId)
                .itemName(itemName)
                .quantity(qty)
                .unitPrice(unitPrice)
                .totalPrice(total)
                .variant(variant)
                .status(OrderItemStatus.SERVED)
                .hsnCode("996331")
                .taxRate(taxRate)
                .taxableAmount(total)
                .cgstAmount(halfTax)
                .sgstAmount(halfTax)
                .igstAmount(BigDecimal.ZERO)
                .build();
    }
}
