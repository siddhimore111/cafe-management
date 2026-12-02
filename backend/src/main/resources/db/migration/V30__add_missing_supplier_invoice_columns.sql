-- V30: Add missing columns to cafe_supplier_invoices for Hibernate validation

IF NOT EXISTS (SELECT 1 FROM INFORMATION_SCHEMA.COLUMNS WHERE TABLE_NAME='cafe_supplier_invoices' AND COLUMN_NAME='itc_status')
    ALTER TABLE dbo.cafe_supplier_invoices ADD itc_status VARCHAR(50) DEFAULT 'AVAILABLE';

IF NOT EXISTS (SELECT 1 FROM INFORMATION_SCHEMA.COLUMNS WHERE TABLE_NAME='cafe_supplier_invoices' AND COLUMN_NAME='gstr2b_match_status')
    ALTER TABLE dbo.cafe_supplier_invoices ADD gstr2b_match_status VARCHAR(50) DEFAULT 'MATCHED';

IF NOT EXISTS (SELECT 1 FROM INFORMATION_SCHEMA.COLUMNS WHERE TABLE_NAME='cafe_supplier_invoices' AND COLUMN_NAME='place_of_supply')
    ALTER TABLE dbo.cafe_supplier_invoices ADD place_of_supply VARCHAR(100) DEFAULT '27 - Maharashtra';
