-- V37: Widen image column on cafe_menu_items so Gallery / Web base64 photos store cleanly without truncation

IF COL_LENGTH('dbo.cafe_menu_items', 'image') IS NOT NULL
BEGIN
    ALTER TABLE dbo.cafe_menu_items ALTER COLUMN image NVARCHAR(MAX) NULL;
END;
