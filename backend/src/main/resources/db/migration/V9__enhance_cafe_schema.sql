-- V8__enhance_cafe_schema.sql
-- Enhances cafe schema to support all frontend POS, Dashboard, KOT, and Settings fields

-- 1. Add image to cafe_menu_items
ALTER TABLE cafe_menu_items ADD image VARCHAR(1000);

-- 2. Add extra fields to cafe_orders
ALTER TABLE cafe_orders ADD delivery_address VARCHAR(500);
ALTER TABLE cafe_orders ADD updated_at DATETIME2;
ALTER TABLE cafe_orders ADD bill_id VARCHAR(50);

-- 3. Add extra fields to cafe_bills
ALTER TABLE cafe_bills ADD order_type VARCHAR(50);
ALTER TABLE cafe_bills ADD delivery_address VARCHAR(500);
ALTER TABLE cafe_bills ADD payment_id VARCHAR(50);

-- 4. Add tender & change amount to cafe_payments
ALTER TABLE cafe_payments ADD tendered_amount DECIMAL(10, 2);
ALTER TABLE cafe_payments ADD change_amount DECIMAL(10, 2);

-- 5. Add guest & delivery details to cafe_kots
ALTER TABLE cafe_kots ADD customer_name VARCHAR(255);
ALTER TABLE cafe_kots ADD customer_phone VARCHAR(255);
ALTER TABLE cafe_kots ADD delivery_address VARCHAR(500);

-- 6. Add time to cafe_tables
ALTER TABLE cafe_tables ADD time VARCHAR(50);

-- 7. Add comprehensive configuration to cafe_settings
ALTER TABLE cafe_settings ADD logo VARCHAR(1000);
ALTER TABLE cafe_settings ADD gst_enabled BIT DEFAULT 1;
ALTER TABLE cafe_settings ADD service_charge_enabled BIT DEFAULT 0;
ALTER TABLE cafe_settings ADD table_prefix VARCHAR(20) DEFAULT 'T';
ALTER TABLE cafe_settings ADD total_tables INT DEFAULT 12;
ALTER TABLE cafe_settings ADD default_table_capacity INT DEFAULT 4;
ALTER TABLE cafe_settings ADD default_order_type VARCHAR(50) DEFAULT 'DINE_IN';
ALTER TABLE cafe_settings ADD dine_in_enabled BIT DEFAULT 1;
ALTER TABLE cafe_settings ADD takeaway_enabled BIT DEFAULT 1;
ALTER TABLE cafe_settings ADD delivery_enabled BIT DEFAULT 1;
ALTER TABLE cafe_settings ADD order_prefix VARCHAR(20) DEFAULT 'ORD';
ALTER TABLE cafe_settings ADD hide_out_of_stock_in_pos BIT DEFAULT 0;
ALTER TABLE cafe_settings ADD show_gstin BIT DEFAULT 1;
ALTER TABLE cafe_settings ADD show_address_contact BIT DEFAULT 1;
ALTER TABLE cafe_settings ADD show_tax_breakdown BIT DEFAULT 1;
ALTER TABLE cafe_settings ADD print_receipt_after_payment BIT DEFAULT 0;
ALTER TABLE cafe_settings ADD print_receipt_on_payment BIT DEFAULT 0;
ALTER TABLE cafe_settings ADD print_kot_when_sent BIT DEFAULT 0;
