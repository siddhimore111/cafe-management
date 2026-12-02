-- V32: Add Bank Details columns to cafe_settings

IF COL_LENGTH('dbo.cafe_settings', 'bank_name') IS NULL
BEGIN
    ALTER TABLE dbo.cafe_settings ADD bank_name VARCHAR(150) NULL;
END;

IF COL_LENGTH('dbo.cafe_settings', 'account_holder_name') IS NULL
BEGIN
    ALTER TABLE dbo.cafe_settings ADD account_holder_name VARCHAR(150) NULL;
END;

IF COL_LENGTH('dbo.cafe_settings', 'account_number') IS NULL
BEGIN
    ALTER TABLE dbo.cafe_settings ADD account_number VARCHAR(50) NULL;
END;

IF COL_LENGTH('dbo.cafe_settings', 'ifsc_code') IS NULL
BEGIN
    ALTER TABLE dbo.cafe_settings ADD ifsc_code VARCHAR(20) NULL;
END;

IF COL_LENGTH('dbo.cafe_settings', 'upi_id') IS NULL
BEGIN
    ALTER TABLE dbo.cafe_settings ADD upi_id VARCHAR(100) NULL;
END;

IF COL_LENGTH('dbo.cafe_settings', 'bank_phone_number') IS NULL
BEGIN
    ALTER TABLE dbo.cafe_settings ADD bank_phone_number VARCHAR(20) NULL;
END;
