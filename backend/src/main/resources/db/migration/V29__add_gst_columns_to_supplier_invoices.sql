-- V29: Add GST columns to supplier invoices and suppliers for complete schema validation

IF COL_LENGTH('dbo.cafe_supplier_invoices', 'supplier_gstin') IS NULL
    ALTER TABLE dbo.cafe_supplier_invoices ADD supplier_gstin VARCHAR(50);

IF COL_LENGTH('dbo.cafe_supplier_invoices', 'taxable_amount') IS NULL
    ALTER TABLE dbo.cafe_supplier_invoices ADD taxable_amount DECIMAL(12,2) DEFAULT 0;

IF COL_LENGTH('dbo.cafe_supplier_invoices', 'tax_rate') IS NULL
    ALTER TABLE dbo.cafe_supplier_invoices ADD tax_rate DECIMAL(5,2) DEFAULT 5.00;

IF COL_LENGTH('dbo.cafe_supplier_invoices', 'cgst_amount') IS NULL
    ALTER TABLE dbo.cafe_supplier_invoices ADD cgst_amount DECIMAL(12,2) DEFAULT 0;

IF COL_LENGTH('dbo.cafe_supplier_invoices', 'sgst_amount') IS NULL
    ALTER TABLE dbo.cafe_supplier_invoices ADD sgst_amount DECIMAL(12,2) DEFAULT 0;

IF COL_LENGTH('dbo.cafe_supplier_invoices', 'igst_amount') IS NULL
    ALTER TABLE dbo.cafe_supplier_invoices ADD igst_amount DECIMAL(12,2) DEFAULT 0;

IF COL_LENGTH('dbo.cafe_supplier_invoices', 'itc_eligibility') IS NULL
    ALTER TABLE dbo.cafe_supplier_invoices ADD itc_eligibility VARCHAR(50) DEFAULT 'ELIGIBLE';

IF NOT EXISTS (SELECT 1 FROM INFORMATION_SCHEMA.COLUMNS WHERE TABLE_NAME='cafe_suppliers' AND COLUMN_NAME='gstin')
    ALTER TABLE dbo.cafe_suppliers ADD gstin VARCHAR(50);

IF NOT EXISTS (SELECT 1 FROM INFORMATION_SCHEMA.COLUMNS WHERE TABLE_NAME='cafe_suppliers' AND COLUMN_NAME='state')
    ALTER TABLE dbo.cafe_suppliers ADD state VARCHAR(100);

IF NOT EXISTS (SELECT 1 FROM INFORMATION_SCHEMA.COLUMNS WHERE TABLE_NAME='cafe_suppliers' AND COLUMN_NAME='state_code')
    ALTER TABLE dbo.cafe_suppliers ADD state_code VARCHAR(20);
