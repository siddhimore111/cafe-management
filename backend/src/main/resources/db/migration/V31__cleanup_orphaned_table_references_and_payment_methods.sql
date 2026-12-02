-- V31: Clean orphaned table references and deduplicate payment methods

-- 1. Reset any available tables with orphaned order pointers
UPDATE dbo.cafe_tables
SET current_order_id = NULL,
    current_order_number = NULL,
    guests = NULL
WHERE status = 'AVAILABLE';

-- 2. Standardize payment method casing and labels
UPDATE dbo.cafe_setting_payment_methods
SET payment_method = 'Cash'
WHERE LOWER(payment_method) = 'cash';

UPDATE dbo.cafe_setting_payment_methods
SET payment_method = 'UPI / QR'
WHERE LOWER(payment_method) IN ('upi', 'upi / qr');

UPDATE dbo.cafe_setting_payment_methods
SET payment_method = 'Card / POS'
WHERE LOWER(payment_method) IN ('card', 'card / pos');

-- 3. Remove duplicate payment methods per setting
;WITH CTE AS (
    SELECT cafe_setting_id, payment_method,
           ROW_NUMBER() OVER(PARTITION BY cafe_setting_id, payment_method ORDER BY payment_method) as rn
    FROM dbo.cafe_setting_payment_methods
)
DELETE FROM CTE WHERE rn > 1;
