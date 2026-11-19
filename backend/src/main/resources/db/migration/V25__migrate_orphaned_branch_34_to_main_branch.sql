-- V25: Migrate orphaned branch 34 records to Main Branch (HQ) id 1
UPDATE cafe_orders SET branch_id = 1 WHERE branch_id = 34;
UPDATE cafe_bills SET branch_id = 1 WHERE branch_id = 34;
UPDATE cafe_payments SET branch_id = 1 WHERE branch_id = 34;
UPDATE cafe_kots SET branch_id = 1 WHERE branch_id = 34;
