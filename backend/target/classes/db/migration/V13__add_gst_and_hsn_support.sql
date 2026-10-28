-- V13__add_gst_and_hsn_support.sql
-- Comprehensive GST, Tax Master, HSN/SAC, and ITC support for Cafe Management System

-- 1. Extend cafe_settings with GST configuration
ALTER TABLE cafe_settings ADD legal_name VARCHAR(255);
ALTER TABLE cafe_settings ADD trade_name VARCHAR(255);
ALTER TABLE cafe_settings ADD state VARCHAR(100) DEFAULT 'Maharashtra';
ALTER TABLE cafe_settings ADD state_code VARCHAR(10) DEFAULT '27';
ALTER TABLE cafe_settings ADD registration_type VARCHAR(50) DEFAULT 'REGULAR';
ALTER TABLE cafe_settings ADD composition_rate DECIMAL(5, 2) DEFAULT 0.0;
ALTER TABLE cafe_settings ADD cgst_rate DECIMAL(5, 2) DEFAULT 2.5;
ALTER TABLE cafe_settings ADD sgst_rate DECIMAL(5, 2) DEFAULT 2.5;
ALTER TABLE cafe_settings ADD igst_rate DECIMAL(5, 2) DEFAULT 0.0;
ALTER TABLE cafe_settings ADD split_gst BIT DEFAULT 1;
ALTER TABLE cafe_settings ADD gst_declaration VARCHAR(500) DEFAULT 'Certified that the particulars given above are true and correct and tax is not payable under reverse charge.';
ALTER TABLE cafe_settings ADD invoice_footer_text VARCHAR(500) DEFAULT 'Thank you for dining with us! Please visit again.';
ALTER TABLE cafe_settings ADD tax_inclusive_pricing BIT DEFAULT 0;
ALTER TABLE cafe_settings ADD hsn_summary_on_invoice BIT DEFAULT 1;

-- 2. Extend cafe_menu_items with HSN/SAC and item-level tax rules
ALTER TABLE cafe_menu_items ADD hsn_code VARCHAR(20) DEFAULT '996331';
ALTER TABLE cafe_menu_items ADD hsn_description VARCHAR(255) DEFAULT 'Restaurant service';
ALTER TABLE cafe_menu_items ADD tax_rate DECIMAL(5, 2) DEFAULT 5.0;
ALTER TABLE cafe_menu_items ADD tax_preference VARCHAR(50) DEFAULT 'TAXABLE';
ALTER TABLE cafe_menu_items ADD tax_inclusive BIT DEFAULT 0;

-- 3. Extend cafe_order_items with item-level tax breakdown
ALTER TABLE cafe_order_items ADD hsn_code VARCHAR(20) DEFAULT '996331';
ALTER TABLE cafe_order_items ADD tax_rate DECIMAL(5, 2) DEFAULT 5.0;
ALTER TABLE cafe_order_items ADD taxable_amount DECIMAL(10, 2);
ALTER TABLE cafe_order_items ADD cgst_amount DECIMAL(10, 2);
ALTER TABLE cafe_order_items ADD sgst_amount DECIMAL(10, 2);
ALTER TABLE cafe_order_items ADD igst_amount DECIMAL(10, 2);

-- 4. Extend cafe_orders with comprehensive GST audit data
ALTER TABLE cafe_orders ADD taxable_amount DECIMAL(10, 2);
ALTER TABLE cafe_orders ADD cgst_amount DECIMAL(10, 2);
ALTER TABLE cafe_orders ADD sgst_amount DECIMAL(10, 2);
ALTER TABLE cafe_orders ADD igst_amount DECIMAL(10, 2);
ALTER TABLE cafe_orders ADD registration_type VARCHAR(50) DEFAULT 'REGULAR';
ALTER TABLE cafe_orders ADD place_of_supply VARCHAR(100) DEFAULT '27 - Maharashtra';
ALTER TABLE cafe_orders ADD customer_gstin VARCHAR(50);

-- 5. Extend cafe_bills with authoritative financial tax fields
ALTER TABLE cafe_bills ADD taxable_amount DECIMAL(10, 2);
ALTER TABLE cafe_bills ADD cgst_rate DECIMAL(5, 2) DEFAULT 2.5;
ALTER TABLE cafe_bills ADD cgst_amount DECIMAL(10, 2) DEFAULT 0.0;
ALTER TABLE cafe_bills ADD sgst_rate DECIMAL(5, 2) DEFAULT 2.5;
ALTER TABLE cafe_bills ADD sgst_amount DECIMAL(10, 2) DEFAULT 0.0;
ALTER TABLE cafe_bills ADD igst_rate DECIMAL(5, 2) DEFAULT 0.0;
ALTER TABLE cafe_bills ADD igst_amount DECIMAL(10, 2) DEFAULT 0.0;
ALTER TABLE cafe_bills ADD customer_gstin VARCHAR(50);
ALTER TABLE cafe_bills ADD place_of_supply VARCHAR(100) DEFAULT '27 - Maharashtra';
ALTER TABLE cafe_bills ADD registration_type VARCHAR(50) DEFAULT 'REGULAR';
ALTER TABLE cafe_bills ADD legal_name VARCHAR(255);
ALTER TABLE cafe_bills ADD trade_name VARCHAR(255);
ALTER TABLE cafe_bills ADD state_code VARCHAR(10) DEFAULT '27';
ALTER TABLE cafe_bills ADD invoice_type VARCHAR(50) DEFAULT 'TAX_INVOICE';

-- 6. Extend cafe_supplier_invoices for purchase GST and ITC reconciliation
ALTER TABLE cafe_supplier_invoices ADD supplier_gstin VARCHAR(50);
ALTER TABLE cafe_supplier_invoices ADD taxable_amount DECIMAL(12, 2) DEFAULT 0;
ALTER TABLE cafe_supplier_invoices ADD tax_rate DECIMAL(5, 2) DEFAULT 5;
ALTER TABLE cafe_supplier_invoices ADD cgst_amount DECIMAL(12, 2) DEFAULT 0;
ALTER TABLE cafe_supplier_invoices ADD sgst_amount DECIMAL(12, 2) DEFAULT 0;
ALTER TABLE cafe_supplier_invoices ADD igst_amount DECIMAL(12, 2) DEFAULT 0;
ALTER TABLE cafe_supplier_invoices ADD itc_eligibility VARCHAR(50) DEFAULT 'ELIGIBLE';
ALTER TABLE cafe_supplier_invoices ADD itc_status VARCHAR(50) DEFAULT 'AVAILABLE';
ALTER TABLE cafe_supplier_invoices ADD gstr2b_match_status VARCHAR(50) DEFAULT 'MATCHED';
ALTER TABLE cafe_supplier_invoices ADD place_of_supply VARCHAR(100) DEFAULT '27 - Maharashtra';

-- 7. Extend cafe_suppliers with GSTIN and state
ALTER TABLE cafe_suppliers ADD gstin VARCHAR(50);
ALTER TABLE cafe_suppliers ADD state VARCHAR(100) DEFAULT 'Maharashtra';
ALTER TABLE cafe_suppliers ADD state_code VARCHAR(10) DEFAULT '27';

-- 8. Create Tax Master table for configurable GST rates
CREATE TABLE cafe_gst_rates (
    id BIGINT IDENTITY(1,1) PRIMARY KEY,
    business_id BIGINT NOT NULL DEFAULT 1,
    rate_name VARCHAR(100) NOT NULL,
    rate_percentage DECIMAL(5, 2) NOT NULL,
    cgst_percentage DECIMAL(5, 2) NOT NULL,
    sgst_percentage DECIMAL(5, 2) NOT NULL,
    igst_percentage DECIMAL(5, 2) NOT NULL,
    description VARCHAR(255),
    is_active BIT DEFAULT 1,
    is_default BIT DEFAULT 0,
    created_at DATETIME2 DEFAULT CURRENT_TIMESTAMP
);

-- Seed standard Indian GST Tax Master rates
INSERT INTO cafe_gst_rates (business_id, rate_name, rate_percentage, cgst_percentage, sgst_percentage, igst_percentage, description, is_active, is_default)
VALUES
(1, 'GST 0% (Exempt/Nil)', 0.00, 0.00, 0.00, 0.00, 'Fresh milk, non-packaged foods, water', 1, 0),
(1, 'GST 5% (Restaurant/Food)', 5.00, 2.50, 2.50, 5.00, 'Standard cafe dining, food & takeaway service', 1, 1),
(1, 'GST 12% (Packaged/Catering)', 12.00, 6.00, 6.00, 12.00, 'Packaged beverages, juices, outdoor catering', 1, 0),
(1, 'GST 18% (Commercial/Bakery)', 18.00, 9.00, 9.00, 18.00, 'Special bakery confections, ice creams, event space', 1, 0),
(1, 'GST 28% (Luxury/Aerated)', 28.00, 14.00, 14.00, 28.00, 'Caffeinated aerated beverages with added sugar', 1, 0);

-- 9. Create HSN/SAC Master library
CREATE TABLE cafe_hsn_codes (
    id BIGINT IDENTITY(1,1) PRIMARY KEY,
    business_id BIGINT NOT NULL DEFAULT 1,
    code VARCHAR(20) NOT NULL,
    description VARCHAR(255) NOT NULL,
    category_type VARCHAR(50) NOT NULL DEFAULT 'SERVICES',
    tax_rate DECIMAL(5, 2) NOT NULL DEFAULT 5.0,
    is_active BIT DEFAULT 1,
    created_at DATETIME2 DEFAULT CURRENT_TIMESTAMP
);

-- Seed standard Cafe HSN/SAC codes
INSERT INTO cafe_hsn_codes (business_id, code, description, category_type, tax_rate, is_active)
VALUES
(1, '996331', 'Restaurant and dining room services without AC restriction', 'SERVICES', 5.00, 1),
(1, '996332', 'Takeaway and parcel counter food services', 'SERVICES', 5.00, 1),
(1, '996337', 'Outdoor catering & party services', 'SERVICES', 5.00, 1),
(1, '1905', 'Bakery products, pastries, cookies, cakes, bread', 'GOODS', 5.00, 1),
(1, '0901', 'Coffee beans, roast and ground coffee powder', 'GOODS', 5.00, 1),
(1, '0902', 'Tea leaves, herbal tea infusions', 'GOODS', 5.00, 1),
(1, '2106', 'Flavored syrups, ice-cream sauces, food preparations', 'GOODS', 12.00, 1),
(1, '2202', 'Aerated waters, soft drinks with sugar/flavoring', 'GOODS', 28.00, 1);
