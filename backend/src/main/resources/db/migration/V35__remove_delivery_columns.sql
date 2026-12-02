-- V35: Remove all delivery columns from cafe database schema

-- 1. Drop default constraint on cafe_settings.delivery_enabled if it exists
DECLARE @constraintName NVARCHAR(200);
SELECT @constraintName = d.name
FROM sys.default_constraints d
JOIN sys.tables t ON d.parent_object_id = t.object_id
JOIN sys.columns c ON d.parent_object_id = c.object_id AND d.parent_column_id = c.column_id
WHERE t.name = 'cafe_settings' AND c.name = 'delivery_enabled';

IF @constraintName IS NOT NULL
BEGIN
    EXEC('ALTER TABLE dbo.cafe_settings DROP CONSTRAINT ' + @constraintName);
END;

-- 2. Drop column delivery_enabled from cafe_settings
IF COL_LENGTH('dbo.cafe_settings', 'delivery_enabled') IS NOT NULL
BEGIN
    ALTER TABLE dbo.cafe_settings DROP COLUMN delivery_enabled;
END;

-- 3. Drop column delivery_address from cafe_orders
IF COL_LENGTH('dbo.cafe_orders', 'delivery_address') IS NOT NULL
BEGIN
    ALTER TABLE dbo.cafe_orders DROP COLUMN delivery_address;
END;

-- 4. Drop column delivery_address from cafe_kots
IF COL_LENGTH('dbo.cafe_kots', 'delivery_address') IS NOT NULL
BEGIN
    ALTER TABLE dbo.cafe_kots DROP COLUMN delivery_address;
END;

-- 5. Drop column delivery_address from cafe_bills
IF COL_LENGTH('dbo.cafe_bills', 'delivery_address') IS NOT NULL
BEGIN
    ALTER TABLE dbo.cafe_bills DROP COLUMN delivery_address;
END;
