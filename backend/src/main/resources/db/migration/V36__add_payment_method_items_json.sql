-- V36: Persist structured paymentMethodItems JSON for exact Web <-> Mobile synchronization

IF COL_LENGTH('dbo.cafe_settings', 'payment_method_items_json') IS NULL
BEGIN
    ALTER TABLE dbo.cafe_settings ADD payment_method_items_json VARCHAR(MAX) NULL;
END;
