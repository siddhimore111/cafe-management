-- Add version for optimistic locking
ALTER TABLE cafe_tables ADD version BIGINT DEFAULT 0;
ALTER TABLE cafe_orders ADD version BIGINT DEFAULT 0;

-- Add payment_method to orders and bills
ALTER TABLE cafe_orders ADD payment_method VARCHAR(50);
ALTER TABLE cafe_bills ADD payment_method VARCHAR(50);
