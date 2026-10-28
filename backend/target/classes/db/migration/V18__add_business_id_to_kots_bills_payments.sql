-- V18__add_business_id_to_kots_bills_payments.sql
-- Add business_id column to cafe_kots, cafe_bills, and cafe_payments with default 1 for existing data

ALTER TABLE cafe_kots ADD business_id BIGINT NOT NULL DEFAULT 1;
ALTER TABLE cafe_bills ADD business_id BIGINT NOT NULL DEFAULT 1;
ALTER TABLE cafe_payments ADD business_id BIGINT NOT NULL DEFAULT 1;

-- Add performance and multi-tenancy indexes
CREATE INDEX idx_cafe_kots_business_id ON cafe_kots (business_id);
CREATE INDEX idx_cafe_bills_business_id ON cafe_bills (business_id);
CREATE INDEX idx_cafe_payments_business_id ON cafe_payments (business_id);
CREATE INDEX idx_cafe_orders_business_id ON cafe_orders (business_id);
CREATE INDEX idx_cafe_tables_business_id ON cafe_tables (business_id);
CREATE INDEX idx_cafe_menu_items_business_id ON cafe_menu_items (business_id);
