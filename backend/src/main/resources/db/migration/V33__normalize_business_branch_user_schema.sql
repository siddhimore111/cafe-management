-- V33: Normalize Business -> Branch -> User hierarchy, repair orphan/wrong branch associations,
-- enforce composite (business_id, branch_id) foreign keys, replace global unique keys with per-business keys,
-- and remove unused procurement tables & redundant columns.

-- ============================================================================
-- 1. Create master dbo.cafe_businesses table
-- ============================================================================
IF OBJECT_ID('dbo.cafe_businesses', 'U') IS NULL
BEGIN
    CREATE TABLE dbo.cafe_businesses (
        id BIGINT IDENTITY(1,1) NOT NULL PRIMARY KEY,
        business_name VARCHAR(255) NOT NULL,
        business_type VARCHAR(30) NOT NULL CONSTRAINT DF_cafe_businesses_type DEFAULT 'MULTIPLE',
        owner_user_id BIGINT NULL,
        status VARCHAR(30) NOT NULL CONSTRAINT DF_cafe_businesses_status DEFAULT 'ACTIVE',
        created_at DATETIME2 NOT NULL CONSTRAINT DF_cafe_businesses_created_at DEFAULT GETDATE(),
        updated_at DATETIME2 NOT NULL CONSTRAINT DF_cafe_businesses_updated_at DEFAULT GETDATE()
    );
END;

-- ============================================================================
-- 2. Clean strictly empty/orphaned test settings rows (no users, branches, or operational records)
-- ============================================================================
IF OBJECT_ID('dbo.cafe_setting_payment_methods', 'U') IS NOT NULL AND OBJECT_ID('dbo.cafe_settings', 'U') IS NOT NULL
BEGIN
    DELETE pm
    FROM dbo.cafe_setting_payment_methods pm
    INNER JOIN dbo.cafe_settings s ON pm.cafe_setting_id = s.id
    WHERE s.business_id <> 1
      AND NOT EXISTS (SELECT 1 FROM dbo.cafe_users u WHERE u.business_id = s.business_id)
      AND NOT EXISTS (SELECT 1 FROM dbo.cafe_branches b WHERE b.business_id = s.business_id)
      AND NOT EXISTS (SELECT 1 FROM dbo.cafe_orders o WHERE o.business_id = s.business_id)
      AND NOT EXISTS (SELECT 1 FROM dbo.cafe_bills bi WHERE bi.business_id = s.business_id)
      AND NOT EXISTS (SELECT 1 FROM dbo.cafe_payments p WHERE p.business_id = s.business_id)
      AND NOT EXISTS (SELECT 1 FROM dbo.cafe_tables t WHERE t.business_id = s.business_id)
      AND NOT EXISTS (SELECT 1 FROM dbo.cafe_menu_items m WHERE m.business_id = s.business_id)
      AND NOT EXISTS (SELECT 1 FROM dbo.cafe_expenses e WHERE e.business_id = s.business_id)
      AND NOT EXISTS (SELECT 1 FROM dbo.cafe_gst_rates g WHERE g.business_id = s.business_id)
      AND NOT EXISTS (SELECT 1 FROM dbo.cafe_hsn_codes h WHERE h.business_id = s.business_id);

    DELETE s
    FROM dbo.cafe_settings s
    WHERE s.business_id <> 1
      AND NOT EXISTS (SELECT 1 FROM dbo.cafe_users u WHERE u.business_id = s.business_id)
      AND NOT EXISTS (SELECT 1 FROM dbo.cafe_branches b WHERE b.business_id = s.business_id)
      AND NOT EXISTS (SELECT 1 FROM dbo.cafe_orders o WHERE o.business_id = s.business_id)
      AND NOT EXISTS (SELECT 1 FROM dbo.cafe_bills bi WHERE bi.business_id = s.business_id)
      AND NOT EXISTS (SELECT 1 FROM dbo.cafe_payments p WHERE p.business_id = s.business_id)
      AND NOT EXISTS (SELECT 1 FROM dbo.cafe_tables t WHERE t.business_id = s.business_id)
      AND NOT EXISTS (SELECT 1 FROM dbo.cafe_menu_items m WHERE m.business_id = s.business_id)
      AND NOT EXISTS (SELECT 1 FROM dbo.cafe_expenses e WHERE e.business_id = s.business_id)
      AND NOT EXISTS (SELECT 1 FROM dbo.cafe_gst_rates g WHERE g.business_id = s.business_id)
      AND NOT EXISTS (SELECT 1 FROM dbo.cafe_hsn_codes h WHERE h.business_id = s.business_id);
END;

-- ============================================================================
-- 3. Backfill dbo.cafe_businesses preserving all existing business_id values
-- ============================================================================
EXEC sp_executesql N'
SET IDENTITY_INSERT dbo.cafe_businesses ON;

;WITH AllBizIds AS (
    SELECT DISTINCT business_id FROM dbo.cafe_users WHERE business_id IS NOT NULL
    UNION
    SELECT DISTINCT business_id FROM dbo.cafe_branches WHERE business_id IS NOT NULL
    UNION
    SELECT DISTINCT business_id FROM dbo.cafe_settings WHERE business_id IS NOT NULL
    UNION
    SELECT DISTINCT business_id FROM dbo.cafe_tables WHERE business_id IS NOT NULL
    UNION
    SELECT DISTINCT business_id FROM dbo.cafe_menu_items WHERE business_id IS NOT NULL
    UNION
    SELECT DISTINCT business_id FROM dbo.cafe_orders WHERE business_id IS NOT NULL
    UNION
    SELECT DISTINCT business_id FROM dbo.cafe_bills WHERE business_id IS NOT NULL
    UNION
    SELECT DISTINCT business_id FROM dbo.cafe_payments WHERE business_id IS NOT NULL
    UNION
    SELECT DISTINCT business_id FROM dbo.cafe_expenses WHERE business_id IS NOT NULL
    UNION
    SELECT DISTINCT business_id FROM dbo.cafe_gst_rates WHERE business_id IS NOT NULL
    UNION
    SELECT DISTINCT business_id FROM dbo.cafe_hsn_codes WHERE business_id IS NOT NULL
)
INSERT INTO dbo.cafe_businesses (id, business_name, business_type, owner_user_id, status, created_at, updated_at)
SELECT
    biz.business_id,
    COALESCE(
        NULLIF(LTRIM(RTRIM((SELECT TOP 1 s.restaurant_name FROM dbo.cafe_settings s WHERE s.business_id = biz.business_id ORDER BY s.id))), ''''),
        NULLIF(LTRIM(RTRIM((SELECT TOP 1 b.branch_name FROM dbo.cafe_branches b WHERE b.business_id = biz.business_id ORDER BY b.id))), ''''),
        ''Business #'' + CAST(biz.business_id AS VARCHAR(20))
    ),
    CASE
        WHEN EXISTS (
            SELECT 1 FROM dbo.cafe_users u
            WHERE u.business_id = biz.business_id
              AND UPPER(LTRIM(RTRIM(u.role))) IN (''ADMIN'', ''OWNER'', ''ADMIN_OWNER'')
        ) THEN ''MULTIPLE''
        WHEN EXISTS (
            SELECT 1 FROM dbo.cafe_users u
            WHERE u.business_id = biz.business_id
              AND UPPER(LTRIM(RTRIM(u.role))) IN (''SINGLE_USER'', ''USER'')
        ) THEN ''SINGLE''
        ELSE ''MULTIPLE''
    END,
    (
        SELECT TOP 1 u.id
        FROM dbo.cafe_users u
        WHERE u.business_id = biz.business_id
        ORDER BY
            CASE
                WHEN UPPER(LTRIM(RTRIM(u.role))) IN (''ADMIN_OWNER'', ''OWNER'', ''ADMIN'') THEN 1
                WHEN UPPER(LTRIM(RTRIM(u.role))) IN (''SINGLE_USER'', ''USER'') THEN 2
                ELSE 3
            END,
            u.id ASC
    ),
    ''ACTIVE'',
    GETDATE(),
    GETDATE()
FROM AllBizIds biz
WHERE NOT EXISTS (SELECT 1 FROM dbo.cafe_businesses cb WHERE cb.id = biz.business_id);

SET IDENTITY_INSERT dbo.cafe_businesses OFF;

DECLARE @maxBizId BIGINT = ISNULL((SELECT MAX(id) FROM dbo.cafe_businesses), 1);
DBCC CHECKIDENT (''dbo.cafe_businesses'', RESEED, @maxBizId);
';

-- Ensure every business has at least one primary HQ branch
INSERT INTO dbo.cafe_branches (business_id, branch_name, branch_code, status, created_at, updated_at)
SELECT
    cb.id,
    cb.business_name + ' (HQ)',
    'HQ-01',
    'ACTIVE',
    GETDATE(),
    GETDATE()
FROM dbo.cafe_businesses cb
WHERE NOT EXISTS (SELECT 1 FROM dbo.cafe_branches br WHERE br.business_id = cb.id);

-- ============================================================================
-- 4. Repair missing or cross-business branch_id values (including cafe_tables id 13, 14 for biz 1022)
-- ============================================================================
UPDATE o
SET o.branch_id = (SELECT MIN(b.id) FROM dbo.cafe_branches b WHERE b.business_id = o.business_id)
FROM dbo.cafe_orders o
WHERE o.branch_id IS NULL
   OR NOT EXISTS (SELECT 1 FROM dbo.cafe_branches b WHERE b.id = o.branch_id AND b.business_id = o.business_id);

UPDATE bi
SET bi.branch_id = o.branch_id
FROM dbo.cafe_bills bi
INNER JOIN dbo.cafe_orders o ON o.id = bi.order_id AND o.business_id = bi.business_id
WHERE o.branch_id IS NOT NULL
  AND (bi.branch_id IS NULL OR NOT EXISTS (SELECT 1 FROM dbo.cafe_branches b WHERE b.id = bi.branch_id AND b.business_id = bi.business_id));

UPDATE bi
SET bi.branch_id = (SELECT MIN(b.id) FROM dbo.cafe_branches b WHERE b.business_id = bi.business_id)
FROM dbo.cafe_bills bi
WHERE bi.branch_id IS NULL
   OR NOT EXISTS (SELECT 1 FROM dbo.cafe_branches b WHERE b.id = bi.branch_id AND b.business_id = bi.business_id);

UPDATE p
SET p.branch_id = o.branch_id
FROM dbo.cafe_payments p
INNER JOIN dbo.cafe_orders o ON o.id = p.order_id AND o.business_id = p.business_id
WHERE o.branch_id IS NOT NULL
  AND (p.branch_id IS NULL OR NOT EXISTS (SELECT 1 FROM dbo.cafe_branches b WHERE b.id = p.branch_id AND b.business_id = p.business_id));

UPDATE p
SET p.branch_id = (SELECT MIN(b.id) FROM dbo.cafe_branches b WHERE b.business_id = p.business_id)
FROM dbo.cafe_payments p
WHERE p.branch_id IS NULL
   OR NOT EXISTS (SELECT 1 FROM dbo.cafe_branches b WHERE b.id = p.branch_id AND b.business_id = p.business_id);

UPDATE k
SET k.branch_id = o.branch_id
FROM dbo.cafe_kots k
INNER JOIN dbo.cafe_orders o ON o.id = k.order_id AND o.business_id = k.business_id
WHERE o.branch_id IS NOT NULL
  AND (k.branch_id IS NULL OR NOT EXISTS (SELECT 1 FROM dbo.cafe_branches b WHERE b.id = k.branch_id AND b.business_id = k.business_id));

UPDATE k
SET k.branch_id = (SELECT MIN(b.id) FROM dbo.cafe_branches b WHERE b.business_id = k.business_id)
FROM dbo.cafe_kots k
WHERE k.branch_id IS NULL
   OR NOT EXISTS (SELECT 1 FROM dbo.cafe_branches b WHERE b.id = k.branch_id AND b.business_id = k.business_id);

UPDATE t
SET t.branch_id = (SELECT MIN(b.id) FROM dbo.cafe_branches b WHERE b.business_id = t.business_id)
FROM dbo.cafe_tables t
WHERE t.branch_id IS NULL
   OR NOT EXISTS (SELECT 1 FROM dbo.cafe_branches b WHERE b.id = t.branch_id AND b.business_id = t.business_id);

UPDATE e
SET e.branch_id = (SELECT MIN(b.id) FROM dbo.cafe_branches b WHERE b.business_id = e.business_id)
FROM dbo.cafe_expenses e
WHERE e.branch_id IS NULL
   OR NOT EXISTS (SELECT 1 FROM dbo.cafe_branches b WHERE b.id = e.branch_id AND b.business_id = e.business_id);

UPDATE m
SET m.branch_id = (SELECT MIN(b.id) FROM dbo.cafe_branches b WHERE b.business_id = m.business_id)
FROM dbo.cafe_menu_items m
WHERE m.branch_id IS NOT NULL
  AND NOT EXISTS (SELECT 1 FROM dbo.cafe_branches b WHERE b.id = m.branch_id AND b.business_id = m.business_id);

UPDATE u
SET u.branch_id = (SELECT MIN(b.id) FROM dbo.cafe_branches b WHERE b.business_id = u.business_id)
FROM dbo.cafe_users u
WHERE (u.branch_id IS NOT NULL AND NOT EXISTS (SELECT 1 FROM dbo.cafe_branches b WHERE b.id = u.branch_id AND b.business_id = u.business_id))
   OR (u.branch_id IS NULL AND UPPER(LTRIM(RTRIM(u.role))) NOT IN ('ADMIN', 'OWNER', 'ADMIN_OWNER', 'SUPER_ADMIN'));

DELETE FROM dbo.cafe_kot_items WHERE kot_id NOT IN (SELECT id FROM dbo.cafe_kots);
DELETE FROM dbo.cafe_order_items WHERE order_id NOT IN (SELECT id FROM dbo.cafe_orders);

-- ============================================================================
-- 5. Drop old DEFAULT(1) constraints, drop dependent branch_id indexes, and set NOT NULL
-- ============================================================================
EXEC sp_executesql N'
DECLARE @sql NVARCHAR(MAX);
SELECT @sql = STRING_AGG(
    N''ALTER TABLE dbo.'' + QUOTENAME(OBJECT_NAME(dc.parent_object_id)) + N'' DROP CONSTRAINT '' + QUOTENAME(dc.name) + N'';'',
    CHAR(10)
)
FROM sys.default_constraints dc
INNER JOIN sys.columns c ON dc.parent_object_id = c.object_id AND dc.parent_column_id = c.column_id
WHERE OBJECT_NAME(dc.parent_object_id) IN (
    ''cafe_tables'', ''cafe_orders'', ''cafe_kots'', ''cafe_bills'', ''cafe_payments'', ''cafe_users'',
    ''cafe_settings'', ''cafe_expenses'', ''cafe_kot_items''
)
  AND (
    c.name = ''branch_id''
    OR (OBJECT_NAME(dc.parent_object_id) = ''cafe_settings'' AND c.name IN (''barcode_scanner'', ''print_receipt_after_payment'', ''hsn_summary_on_invoice''))
    OR (OBJECT_NAME(dc.parent_object_id) = ''cafe_expenses'' AND c.name = ''branch_name'')
    OR (OBJECT_NAME(dc.parent_object_id) = ''cafe_kot_items'' AND c.name = ''image'')
  );
IF @sql IS NOT NULL AND LEN(@sql) > 0 EXEC sp_executesql @sql;
';

EXEC sp_executesql N'
DECLARE @idxSql NVARCHAR(MAX);
SELECT @idxSql = STRING_AGG(
    N''DROP INDEX '' + QUOTENAME(x.idx_name) + N'' ON dbo.'' + QUOTENAME(x.tbl_name) + N'';'',
    CHAR(10)
)
FROM (
    SELECT DISTINCT i.name AS idx_name, t.name AS tbl_name
    FROM sys.indexes i
    INNER JOIN sys.tables t ON i.object_id = t.object_id
    INNER JOIN sys.index_columns ic ON i.object_id = ic.object_id AND i.index_id = ic.index_id
    INNER JOIN sys.columns c ON ic.object_id = c.object_id AND ic.column_id = c.column_id
    WHERE t.name IN (''cafe_tables'', ''cafe_orders'', ''cafe_kots'', ''cafe_bills'', ''cafe_payments'', ''cafe_expenses'')
      AND c.name = ''branch_id''
      AND i.is_primary_key = 0
      AND i.is_unique_constraint = 0
) x;
IF @idxSql IS NOT NULL AND LEN(@idxSql) > 0 EXEC sp_executesql @idxSql;
';

ALTER TABLE dbo.cafe_tables ALTER COLUMN branch_id BIGINT NOT NULL;
ALTER TABLE dbo.cafe_orders ALTER COLUMN branch_id BIGINT NOT NULL;
ALTER TABLE dbo.cafe_kots ALTER COLUMN branch_id BIGINT NOT NULL;
ALTER TABLE dbo.cafe_bills ALTER COLUMN branch_id BIGINT NOT NULL;
ALTER TABLE dbo.cafe_payments ALTER COLUMN branch_id BIGINT NOT NULL;
ALTER TABLE dbo.cafe_expenses ALTER COLUMN branch_id BIGINT NOT NULL;

-- ============================================================================
-- 6. Replace global single-column UNIQUE constraints with per-business composite UNIQUE keys
-- ============================================================================
EXEC sp_executesql N'
DECLARE @uqSql NVARCHAR(MAX);
SELECT @uqSql = STRING_AGG(
    N''ALTER TABLE dbo.'' + QUOTENAME(t.name) + N'' DROP CONSTRAINT '' + QUOTENAME(kc.name) + N'';'',
    CHAR(10)
)
FROM sys.key_constraints kc
INNER JOIN sys.tables t ON kc.parent_object_id = t.object_id
INNER JOIN sys.index_columns ic ON kc.parent_object_id = ic.object_id AND kc.unique_index_id = ic.index_id
INNER JOIN sys.columns c ON ic.object_id = c.object_id AND ic.column_id = c.column_id
WHERE kc.type = ''UQ''
  AND (
    (t.name = ''cafe_bills'' AND c.name = ''bill_number'')
    OR (t.name = ''cafe_orders'' AND c.name = ''order_number'')
    OR (t.name = ''cafe_kots'' AND c.name = ''kot_number'')
    OR (t.name = ''cafe_payments'' AND c.name = ''payment_id'')
  )
  AND (SELECT COUNT(*) FROM sys.index_columns ic2 WHERE ic2.object_id = kc.parent_object_id AND ic2.index_id = kc.unique_index_id) = 1;
IF @uqSql IS NOT NULL AND LEN(@uqSql) > 0 EXEC sp_executesql @uqSql;
';

IF NOT EXISTS (SELECT 1 FROM sys.key_constraints WHERE name = 'UQ_cafe_branches_biz_id' AND parent_object_id = OBJECT_ID('dbo.cafe_branches'))
    ALTER TABLE dbo.cafe_branches ADD CONSTRAINT UQ_cafe_branches_biz_id UNIQUE (business_id, id);

IF NOT EXISTS (SELECT 1 FROM sys.indexes WHERE name = 'UX_cafe_branches_biz_code' AND object_id = OBJECT_ID('dbo.cafe_branches'))
    CREATE UNIQUE INDEX UX_cafe_branches_biz_code ON dbo.cafe_branches (business_id, branch_code) WHERE branch_code IS NOT NULL;

IF NOT EXISTS (SELECT 1 FROM sys.key_constraints WHERE name = 'UQ_cafe_bills_biz_bill_number' AND parent_object_id = OBJECT_ID('dbo.cafe_bills'))
    ALTER TABLE dbo.cafe_bills ADD CONSTRAINT UQ_cafe_bills_biz_bill_number UNIQUE (business_id, bill_number);

IF NOT EXISTS (SELECT 1 FROM sys.key_constraints WHERE name = 'UQ_cafe_orders_biz_order_number' AND parent_object_id = OBJECT_ID('dbo.cafe_orders'))
    ALTER TABLE dbo.cafe_orders ADD CONSTRAINT UQ_cafe_orders_biz_order_number UNIQUE (business_id, order_number);

IF NOT EXISTS (SELECT 1 FROM sys.key_constraints WHERE name = 'UQ_cafe_kots_biz_kot_number' AND parent_object_id = OBJECT_ID('dbo.cafe_kots'))
    ALTER TABLE dbo.cafe_kots ADD CONSTRAINT UQ_cafe_kots_biz_kot_number UNIQUE (business_id, kot_number);

IF NOT EXISTS (SELECT 1 FROM sys.key_constraints WHERE name = 'UQ_cafe_payments_biz_payment_id' AND parent_object_id = OBJECT_ID('dbo.cafe_payments'))
    ALTER TABLE dbo.cafe_payments ADD CONSTRAINT UQ_cafe_payments_biz_payment_id UNIQUE (business_id, payment_id);

-- ============================================================================
-- 7. Enforce relational Foreign Keys (Business & Branch integrity across every table)
-- ============================================================================
IF NOT EXISTS (SELECT 1 FROM sys.foreign_keys WHERE name = 'FK_cafe_branches_business')
    ALTER TABLE dbo.cafe_branches ADD CONSTRAINT FK_cafe_branches_business FOREIGN KEY (business_id) REFERENCES dbo.cafe_businesses(id);

IF NOT EXISTS (SELECT 1 FROM sys.foreign_keys WHERE name = 'FK_cafe_users_business')
    ALTER TABLE dbo.cafe_users ADD CONSTRAINT FK_cafe_users_business FOREIGN KEY (business_id) REFERENCES dbo.cafe_businesses(id);
IF NOT EXISTS (SELECT 1 FROM sys.foreign_keys WHERE name = 'FK_cafe_users_biz_branch')
    ALTER TABLE dbo.cafe_users ADD CONSTRAINT FK_cafe_users_biz_branch FOREIGN KEY (business_id, branch_id) REFERENCES dbo.cafe_branches(business_id, id);

IF NOT EXISTS (SELECT 1 FROM sys.foreign_keys WHERE name = 'FK_cafe_settings_business')
    ALTER TABLE dbo.cafe_settings ADD CONSTRAINT FK_cafe_settings_business FOREIGN KEY (business_id) REFERENCES dbo.cafe_businesses(id);

IF NOT EXISTS (SELECT 1 FROM sys.foreign_keys WHERE name = 'FK_cafe_gst_rates_business')
    ALTER TABLE dbo.cafe_gst_rates ADD CONSTRAINT FK_cafe_gst_rates_business FOREIGN KEY (business_id) REFERENCES dbo.cafe_businesses(id);

IF NOT EXISTS (SELECT 1 FROM sys.foreign_keys WHERE name = 'FK_cafe_hsn_codes_business')
    ALTER TABLE dbo.cafe_hsn_codes ADD CONSTRAINT FK_cafe_hsn_codes_business FOREIGN KEY (business_id) REFERENCES dbo.cafe_businesses(id);

IF NOT EXISTS (SELECT 1 FROM sys.foreign_keys WHERE name = 'FK_cafe_tables_business')
    ALTER TABLE dbo.cafe_tables ADD CONSTRAINT FK_cafe_tables_business FOREIGN KEY (business_id) REFERENCES dbo.cafe_businesses(id);
IF NOT EXISTS (SELECT 1 FROM sys.foreign_keys WHERE name = 'FK_cafe_tables_biz_branch')
    ALTER TABLE dbo.cafe_tables ADD CONSTRAINT FK_cafe_tables_biz_branch FOREIGN KEY (business_id, branch_id) REFERENCES dbo.cafe_branches(business_id, id);

IF NOT EXISTS (SELECT 1 FROM sys.foreign_keys WHERE name = 'FK_cafe_menu_items_business')
    ALTER TABLE dbo.cafe_menu_items ADD CONSTRAINT FK_cafe_menu_items_business FOREIGN KEY (business_id) REFERENCES dbo.cafe_businesses(id);
IF NOT EXISTS (SELECT 1 FROM sys.foreign_keys WHERE name = 'FK_cafe_menu_items_biz_branch')
    ALTER TABLE dbo.cafe_menu_items ADD CONSTRAINT FK_cafe_menu_items_biz_branch FOREIGN KEY (business_id, branch_id) REFERENCES dbo.cafe_branches(business_id, id);

IF NOT EXISTS (SELECT 1 FROM sys.foreign_keys WHERE name = 'FK_cafe_orders_business')
    ALTER TABLE dbo.cafe_orders ADD CONSTRAINT FK_cafe_orders_business FOREIGN KEY (business_id) REFERENCES dbo.cafe_businesses(id);
IF NOT EXISTS (SELECT 1 FROM sys.foreign_keys WHERE name = 'FK_cafe_orders_biz_branch')
    ALTER TABLE dbo.cafe_orders ADD CONSTRAINT FK_cafe_orders_biz_branch FOREIGN KEY (business_id, branch_id) REFERENCES dbo.cafe_branches(business_id, id);

IF NOT EXISTS (SELECT 1 FROM sys.foreign_keys WHERE name = 'FK_cafe_kots_business')
    ALTER TABLE dbo.cafe_kots ADD CONSTRAINT FK_cafe_kots_business FOREIGN KEY (business_id) REFERENCES dbo.cafe_businesses(id);
IF NOT EXISTS (SELECT 1 FROM sys.foreign_keys WHERE name = 'FK_cafe_kots_biz_branch')
    ALTER TABLE dbo.cafe_kots ADD CONSTRAINT FK_cafe_kots_biz_branch FOREIGN KEY (business_id, branch_id) REFERENCES dbo.cafe_branches(business_id, id);
IF NOT EXISTS (SELECT 1 FROM sys.foreign_keys WHERE name = 'FK_cafe_kots_order')
    ALTER TABLE dbo.cafe_kots ADD CONSTRAINT FK_cafe_kots_order FOREIGN KEY (order_id) REFERENCES dbo.cafe_orders(id) ON DELETE NO ACTION;

IF NOT EXISTS (SELECT 1 FROM sys.foreign_keys WHERE name = 'FK_cafe_bills_business')
    ALTER TABLE dbo.cafe_bills ADD CONSTRAINT FK_cafe_bills_business FOREIGN KEY (business_id) REFERENCES dbo.cafe_businesses(id);
IF NOT EXISTS (SELECT 1 FROM sys.foreign_keys WHERE name = 'FK_cafe_bills_biz_branch')
    ALTER TABLE dbo.cafe_bills ADD CONSTRAINT FK_cafe_bills_biz_branch FOREIGN KEY (business_id, branch_id) REFERENCES dbo.cafe_branches(business_id, id);
IF NOT EXISTS (SELECT 1 FROM sys.foreign_keys WHERE name = 'FK_cafe_bills_order')
    ALTER TABLE dbo.cafe_bills ADD CONSTRAINT FK_cafe_bills_order FOREIGN KEY (order_id) REFERENCES dbo.cafe_orders(id) ON DELETE NO ACTION;

IF NOT EXISTS (SELECT 1 FROM sys.foreign_keys WHERE name = 'FK_cafe_payments_business')
    ALTER TABLE dbo.cafe_payments ADD CONSTRAINT FK_cafe_payments_business FOREIGN KEY (business_id) REFERENCES dbo.cafe_businesses(id);
IF NOT EXISTS (SELECT 1 FROM sys.foreign_keys WHERE name = 'FK_cafe_payments_biz_branch')
    ALTER TABLE dbo.cafe_payments ADD CONSTRAINT FK_cafe_payments_biz_branch FOREIGN KEY (business_id, branch_id) REFERENCES dbo.cafe_branches(business_id, id);
IF NOT EXISTS (SELECT 1 FROM sys.foreign_keys WHERE name = 'FK_cafe_payments_bill')
    ALTER TABLE dbo.cafe_payments ADD CONSTRAINT FK_cafe_payments_bill FOREIGN KEY (bill_id) REFERENCES dbo.cafe_bills(id) ON DELETE NO ACTION;
IF NOT EXISTS (SELECT 1 FROM sys.foreign_keys WHERE name = 'FK_cafe_payments_order')
    ALTER TABLE dbo.cafe_payments ADD CONSTRAINT FK_cafe_payments_order FOREIGN KEY (order_id) REFERENCES dbo.cafe_orders(id) ON DELETE NO ACTION;

IF NOT EXISTS (SELECT 1 FROM sys.foreign_keys WHERE name = 'FK_cafe_expenses_business')
    ALTER TABLE dbo.cafe_expenses ADD CONSTRAINT FK_cafe_expenses_business FOREIGN KEY (business_id) REFERENCES dbo.cafe_businesses(id);
IF NOT EXISTS (SELECT 1 FROM sys.foreign_keys WHERE name = 'FK_cafe_expenses_biz_branch')
    ALTER TABLE dbo.cafe_expenses ADD CONSTRAINT FK_cafe_expenses_biz_branch FOREIGN KEY (business_id, branch_id) REFERENCES dbo.cafe_branches(business_id, id);

-- Recreate clean performance indexes on (business_id, branch_id, status/date)
IF NOT EXISTS (SELECT 1 FROM sys.indexes WHERE name = 'IX_cafe_tables_biz_branch_status' AND object_id = OBJECT_ID('dbo.cafe_tables'))
    CREATE INDEX IX_cafe_tables_biz_branch_status ON dbo.cafe_tables (business_id, branch_id, status);
IF NOT EXISTS (SELECT 1 FROM sys.indexes WHERE name = 'IX_cafe_orders_biz_branch_status' AND object_id = OBJECT_ID('dbo.cafe_orders'))
    CREATE INDEX IX_cafe_orders_biz_branch_status ON dbo.cafe_orders (business_id, branch_id, status, created_at);
IF NOT EXISTS (SELECT 1 FROM sys.indexes WHERE name = 'IX_cafe_bills_biz_branch_status' AND object_id = OBJECT_ID('dbo.cafe_bills'))
    CREATE INDEX IX_cafe_bills_biz_branch_status ON dbo.cafe_bills (business_id, branch_id, status, created_at);
IF NOT EXISTS (SELECT 1 FROM sys.indexes WHERE name = 'IX_cafe_payments_biz_branch_status' AND object_id = OBJECT_ID('dbo.cafe_payments'))
    CREATE INDEX IX_cafe_payments_biz_branch_status ON dbo.cafe_payments (business_id, branch_id, status, completed_at);
IF NOT EXISTS (SELECT 1 FROM sys.indexes WHERE name = 'IX_cafe_kots_biz_branch_status' AND object_id = OBJECT_ID('dbo.cafe_kots'))
    CREATE INDEX IX_cafe_kots_biz_branch_status ON dbo.cafe_kots (business_id, branch_id, status);
IF NOT EXISTS (SELECT 1 FROM sys.indexes WHERE name = 'IX_cafe_expenses_biz_branch_date' AND object_id = OBJECT_ID('dbo.cafe_expenses'))
    CREATE INDEX IX_cafe_expenses_biz_branch_date ON dbo.cafe_expenses (business_id, branch_id, expense_date);
IF NOT EXISTS (SELECT 1 FROM sys.indexes WHERE name = 'IX_cafe_order_items_order_id' AND object_id = OBJECT_ID('dbo.cafe_order_items'))
    CREATE INDEX IX_cafe_order_items_order_id ON dbo.cafe_order_items (order_id);
IF NOT EXISTS (SELECT 1 FROM sys.indexes WHERE name = 'IX_cafe_kot_items_kot_id' AND object_id = OBJECT_ID('dbo.cafe_kot_items'))
    CREATE INDEX IX_cafe_kot_items_kot_id ON dbo.cafe_kot_items (kot_id);

-- ============================================================================
-- 8. Drop verified unused extra procurement tables (0 rows, 0 active API calls)
-- ============================================================================
DROP TABLE IF EXISTS dbo.cafe_purchase_returns;
DROP TABLE IF EXISTS dbo.cafe_supplier_invoices;
DROP TABLE IF EXISTS dbo.cafe_goods_receipts;
DROP TABLE IF EXISTS dbo.cafe_purchase_orders;
DROP TABLE IF EXISTS dbo.cafe_suppliers;

-- ============================================================================
-- 9. Drop verified redundant / unused columns
-- ============================================================================
IF COL_LENGTH('dbo.cafe_settings', 'barcode_scanner') IS NOT NULL
    ALTER TABLE dbo.cafe_settings DROP COLUMN barcode_scanner;

IF COL_LENGTH('dbo.cafe_settings', 'print_receipt_after_payment') IS NOT NULL
    ALTER TABLE dbo.cafe_settings DROP COLUMN print_receipt_after_payment;

IF COL_LENGTH('dbo.cafe_settings', 'hsn_summary_on_invoice') IS NOT NULL
    ALTER TABLE dbo.cafe_settings DROP COLUMN hsn_summary_on_invoice;

IF COL_LENGTH('dbo.cafe_expenses', 'branch_name') IS NOT NULL
    ALTER TABLE dbo.cafe_expenses DROP COLUMN branch_name;

IF COL_LENGTH('dbo.cafe_kot_items', 'image') IS NOT NULL
    ALTER TABLE dbo.cafe_kot_items DROP COLUMN image;
