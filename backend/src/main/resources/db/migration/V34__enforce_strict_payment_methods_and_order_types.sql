-- V34: Enforce strict payment methods (CASH, UPI, CARD only) and order types (DINE_IN, TAKEAWAY only)

-- 1. Standardize cafe_payments payment_method
UPDATE dbo.cafe_payments
SET payment_method = 'UPI'
WHERE payment_method NOT IN ('CASH', 'UPI', 'CARD')
  AND (UPPER(payment_method) LIKE '%UPI%' OR UPPER(payment_method) LIKE '%QR%' OR UPPER(payment_method) LIKE '%WALLET%' OR UPPER(payment_method) LIKE '%ONLINE%');

UPDATE dbo.cafe_payments
SET payment_method = 'CARD'
WHERE payment_method NOT IN ('CASH', 'UPI', 'CARD')
  AND (UPPER(payment_method) LIKE '%CARD%' OR UPPER(payment_method) LIKE '%POS%');

UPDATE dbo.cafe_payments
SET payment_method = 'CASH'
WHERE payment_method NOT IN ('CASH', 'UPI', 'CARD');

-- 2. Standardize cafe_bills payment_method and order_type
UPDATE dbo.cafe_bills
SET payment_method = 'UPI'
WHERE payment_method NOT IN ('CASH', 'UPI', 'CARD')
  AND (UPPER(payment_method) LIKE '%UPI%' OR UPPER(payment_method) LIKE '%QR%' OR UPPER(payment_method) LIKE '%WALLET%' OR UPPER(payment_method) LIKE '%ONLINE%');

UPDATE dbo.cafe_bills
SET payment_method = 'CARD'
WHERE payment_method NOT IN ('CASH', 'UPI', 'CARD')
  AND (UPPER(payment_method) LIKE '%CARD%' OR UPPER(payment_method) LIKE '%POS%');

UPDATE dbo.cafe_bills
SET payment_method = 'CASH'
WHERE payment_method NOT IN ('CASH', 'UPI', 'CARD') AND payment_method IS NOT NULL;

UPDATE dbo.cafe_bills
SET order_type = 'TAKEAWAY'
WHERE order_type NOT IN ('DINE_IN', 'TAKEAWAY') AND (table_id IS NULL OR table_id = 0);

UPDATE dbo.cafe_bills
SET order_type = 'DINE_IN'
WHERE order_type NOT IN ('DINE_IN', 'TAKEAWAY') AND table_id IS NOT NULL AND table_id > 0;

-- 3. Standardize cafe_orders
UPDATE dbo.cafe_orders
SET order_type = 'TAKEAWAY'
WHERE order_type NOT IN ('DINE_IN', 'TAKEAWAY') AND (table_id IS NULL OR table_id = 0);

UPDATE dbo.cafe_orders
SET order_type = 'DINE_IN'
WHERE order_type NOT IN ('DINE_IN', 'TAKEAWAY') AND table_id IS NOT NULL AND table_id > 0;

UPDATE dbo.cafe_orders
SET payment_method = 'CASH'
WHERE payment_method NOT IN ('CASH', 'UPI', 'CARD') AND payment_method IS NOT NULL;

-- 4. Standardize cafe_kots
UPDATE dbo.cafe_kots
SET order_type = 'TAKEAWAY'
WHERE order_type NOT IN ('DINE_IN', 'TAKEAWAY') AND (table_id IS NULL OR table_id = 0);

UPDATE dbo.cafe_kots
SET order_type = 'DINE_IN'
WHERE order_type NOT IN ('DINE_IN', 'TAKEAWAY') AND table_id IS NOT NULL AND table_id > 0;

-- 5. Clean up cafe_setting_payment_methods: remove any methods other than Cash, UPI, Card
DELETE FROM dbo.cafe_setting_payment_methods
WHERE LOWER(payment_method) NOT LIKE '%cash%'
  AND LOWER(payment_method) NOT LIKE '%upi%'
  AND LOWER(payment_method) NOT LIKE '%card%';

-- 6. Disable delivery in cafe_settings
UPDATE dbo.cafe_settings
SET delivery_enabled = 0
WHERE delivery_enabled = 1;

UPDATE dbo.cafe_settings
SET default_order_type = 'DINE_IN'
WHERE default_order_type NOT IN ('DINE_IN', 'TAKEAWAY');
