-- V27: Drop unused legacy modifier tables and purge dummy transactional records

-- 1. Drop unused modifier tables (replaced by JSON customizations in cafe_menu_items since V14)
IF OBJECT_ID('dbo.cafe_modifier_options', 'U') IS NOT NULL
    DROP TABLE dbo.cafe_modifier_options;

IF OBJECT_ID('dbo.cafe_item_modifiers', 'U') IS NOT NULL
    DROP TABLE dbo.cafe_item_modifiers;

-- 2. Clean out dummy sample transactional data (ensuring 100% clean production state)
DELETE FROM dbo.cafe_payments;
DELETE FROM dbo.cafe_bills;
DELETE FROM dbo.cafe_kot_items;
DELETE FROM dbo.cafe_kots;
DELETE FROM dbo.cafe_order_items;
DELETE FROM dbo.cafe_orders;
DELETE FROM dbo.cafe_goods_receipts;
DELETE FROM dbo.cafe_expenses;

-- 3. Reset floor dining tables to pristine AVAILABLE status
UPDATE dbo.cafe_tables SET status = 'AVAILABLE';
