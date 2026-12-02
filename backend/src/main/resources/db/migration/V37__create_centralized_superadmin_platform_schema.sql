-- V37: Centralized Super Admin Platform Schema (SQL Server 2022)
-- Extends existing tenant tables safely and creates normalized platform tables.

-- ============================================================================
-- 1. Extend dbo.cafe_businesses with complete registration & lifecycle fields
-- ============================================================================
IF COL_LENGTH('dbo.cafe_businesses', 'owner_name') IS NULL
    ALTER TABLE dbo.cafe_businesses ADD owner_name VARCHAR(255) NULL;
IF COL_LENGTH('dbo.cafe_businesses', 'email') IS NULL
    ALTER TABLE dbo.cafe_businesses ADD email VARCHAR(255) NULL;
IF COL_LENGTH('dbo.cafe_businesses', 'mobile') IS NULL
    ALTER TABLE dbo.cafe_businesses ADD mobile VARCHAR(30) NULL;
IF COL_LENGTH('dbo.cafe_businesses', 'address') IS NULL
    ALTER TABLE dbo.cafe_businesses ADD address VARCHAR(500) NULL;
IF COL_LENGTH('dbo.cafe_businesses', 'city') IS NULL
    ALTER TABLE dbo.cafe_businesses ADD city VARCHAR(100) NULL;
IF COL_LENGTH('dbo.cafe_businesses', 'state') IS NULL
    ALTER TABLE dbo.cafe_businesses ADD state VARCHAR(100) NULL;
IF COL_LENGTH('dbo.cafe_businesses', 'country') IS NULL
    ALTER TABLE dbo.cafe_businesses ADD country VARCHAR(100) NOT NULL CONSTRAINT DF_cafe_businesses_country DEFAULT 'India';
IF COL_LENGTH('dbo.cafe_businesses', 'pin_code') IS NULL
    ALTER TABLE dbo.cafe_businesses ADD pin_code VARCHAR(20) NULL;
IF COL_LENGTH('dbo.cafe_businesses', 'gstin') IS NULL
    ALTER TABLE dbo.cafe_businesses ADD gstin VARCHAR(30) NULL;
IF COL_LENGTH('dbo.cafe_businesses', 'archived_at') IS NULL
    ALTER TABLE dbo.cafe_businesses ADD archived_at DATETIME2 NULL;
IF COL_LENGTH('dbo.cafe_businesses', 'created_by') IS NULL
    ALTER TABLE dbo.cafe_businesses ADD created_by BIGINT NULL;
IF COL_LENGTH('dbo.cafe_businesses', 'updated_by') IS NULL
    ALTER TABLE dbo.cafe_businesses ADD updated_by BIGINT NULL;

-- ============================================================================
-- 2. Extend dbo.cafe_branches and clear legacy plaintext admin_password
-- ============================================================================
IF COL_LENGTH('dbo.cafe_branches', 'pin_code') IS NULL
    ALTER TABLE dbo.cafe_branches ADD pin_code VARCHAR(20) NULL;
IF COL_LENGTH('dbo.cafe_branches', 'branch_admin_user_id') IS NULL
    ALTER TABLE dbo.cafe_branches ADD branch_admin_user_id BIGINT NULL;
IF COL_LENGTH('dbo.cafe_branches', 'suspended_at') IS NULL
    ALTER TABLE dbo.cafe_branches ADD suspended_at DATETIME2 NULL;
IF COL_LENGTH('dbo.cafe_branches', 'created_by') IS NULL
    ALTER TABLE dbo.cafe_branches ADD created_by BIGINT NULL;
IF COL_LENGTH('dbo.cafe_branches', 'updated_by') IS NULL
    ALTER TABLE dbo.cafe_branches ADD updated_by BIGINT NULL;

UPDATE dbo.cafe_branches SET admin_password = NULL WHERE admin_password IS NOT NULL;

-- ============================================================================
-- 3. Extend dbo.cafe_users for Platform + Tenant Scopes & Security Controls
-- ============================================================================
IF EXISTS (SELECT 1 FROM sys.indexes WHERE name = 'idx_cafe_users_branch' AND object_id = OBJECT_ID('dbo.cafe_users'))
    DROP INDEX idx_cafe_users_branch ON dbo.cafe_users;

ALTER TABLE dbo.cafe_users ALTER COLUMN business_id BIGINT NULL;

IF NOT EXISTS (SELECT 1 FROM sys.indexes WHERE name = 'idx_cafe_users_branch' AND object_id = OBJECT_ID('dbo.cafe_users'))
    CREATE INDEX idx_cafe_users_branch ON dbo.cafe_users (business_id, branch_id);

IF COL_LENGTH('dbo.cafe_users', 'user_scope') IS NULL
    ALTER TABLE dbo.cafe_users ADD user_scope VARCHAR(30) NOT NULL CONSTRAINT DF_cafe_users_scope DEFAULT 'BUSINESS';
IF COL_LENGTH('dbo.cafe_users', 'failed_login_attempts') IS NULL
    ALTER TABLE dbo.cafe_users ADD failed_login_attempts INT NOT NULL CONSTRAINT DF_cafe_users_failed_attempts DEFAULT 0;
IF COL_LENGTH('dbo.cafe_users', 'locked_until') IS NULL
    ALTER TABLE dbo.cafe_users ADD locked_until DATETIME2 NULL;
IF COL_LENGTH('dbo.cafe_users', 'two_factor_enabled') IS NULL
    ALTER TABLE dbo.cafe_users ADD two_factor_enabled BIT NOT NULL CONSTRAINT DF_cafe_users_2fa_enabled DEFAULT 0;
IF COL_LENGTH('dbo.cafe_users', 'two_factor_secret_enc') IS NULL
    ALTER TABLE dbo.cafe_users ADD two_factor_secret_enc VARCHAR(500) NULL;
IF COL_LENGTH('dbo.cafe_users', 'must_change_password') IS NULL
    ALTER TABLE dbo.cafe_users ADD must_change_password BIT NOT NULL CONSTRAINT DF_cafe_users_must_change_pwd DEFAULT 0;
IF COL_LENGTH('dbo.cafe_users', 'last_login_at') IS NULL
    ALTER TABLE dbo.cafe_users ADD last_login_at DATETIME2 NULL;
IF COL_LENGTH('dbo.cafe_users', 'updated_at') IS NULL
    ALTER TABLE dbo.cafe_users ADD updated_at DATETIME2 NULL;
IF COL_LENGTH('dbo.cafe_users', 'created_by') IS NULL
    ALTER TABLE dbo.cafe_users ADD created_by BIGINT NULL;
IF COL_LENGTH('dbo.cafe_users', 'updated_by') IS NULL
    ALTER TABLE dbo.cafe_users ADD updated_by BIGINT NULL;

-- ============================================================================
-- 4. Roles, Permissions, Role-Permissions, User-Roles, Business/Branch Users
-- ============================================================================
IF OBJECT_ID('dbo.roles', 'U') IS NULL
CREATE TABLE dbo.roles (
    id BIGINT IDENTITY(1,1) NOT NULL PRIMARY KEY,
    code VARCHAR(50) NOT NULL UNIQUE,
    name VARCHAR(100) NOT NULL,
    scope VARCHAR(30) NOT NULL,
    description VARCHAR(500) NULL,
    is_system BIT NOT NULL DEFAULT 1,
    active BIT NOT NULL DEFAULT 1,
    created_at DATETIME2 NOT NULL DEFAULT SYSUTCDATETIME(),
    updated_at DATETIME2 NOT NULL DEFAULT SYSUTCDATETIME()
);

IF OBJECT_ID('dbo.permissions', 'U') IS NULL
CREATE TABLE dbo.permissions (
    id BIGINT IDENTITY(1,1) NOT NULL PRIMARY KEY,
    code VARCHAR(50) NOT NULL UNIQUE,
    description VARCHAR(255) NULL,
    created_at DATETIME2 NOT NULL DEFAULT SYSUTCDATETIME()
);

IF OBJECT_ID('dbo.role_permissions', 'U') IS NULL
CREATE TABLE dbo.role_permissions (
    id BIGINT IDENTITY(1,1) NOT NULL PRIMARY KEY,
    role_id BIGINT NOT NULL,
    permission_id BIGINT NOT NULL,
    CONSTRAINT UQ_role_permissions UNIQUE (role_id, permission_id),
    CONSTRAINT FK_role_perm_role FOREIGN KEY (role_id) REFERENCES dbo.roles(id) ON DELETE CASCADE,
    CONSTRAINT FK_role_perm_perm FOREIGN KEY (permission_id) REFERENCES dbo.permissions(id) ON DELETE CASCADE
);

IF OBJECT_ID('dbo.user_roles', 'U') IS NULL
CREATE TABLE dbo.user_roles (
    id BIGINT IDENTITY(1,1) NOT NULL PRIMARY KEY,
    user_id BIGINT NOT NULL,
    role_id BIGINT NOT NULL,
    assigned_by BIGINT NULL,
    created_at DATETIME2 NOT NULL DEFAULT SYSUTCDATETIME(),
    CONSTRAINT UQ_user_roles UNIQUE (user_id, role_id),
    CONSTRAINT FK_user_roles_user FOREIGN KEY (user_id) REFERENCES dbo.cafe_users(id) ON DELETE CASCADE,
    CONSTRAINT FK_user_roles_role FOREIGN KEY (role_id) REFERENCES dbo.roles(id) ON DELETE CASCADE
);

IF OBJECT_ID('dbo.business_users', 'U') IS NULL
CREATE TABLE dbo.business_users (
    id BIGINT IDENTITY(1,1) NOT NULL PRIMARY KEY,
    business_id BIGINT NOT NULL,
    user_id BIGINT NOT NULL,
    is_primary_owner BIT NOT NULL DEFAULT 0,
    active BIT NOT NULL DEFAULT 1,
    created_at DATETIME2 NOT NULL DEFAULT SYSUTCDATETIME(),
    CONSTRAINT UQ_business_users UNIQUE (business_id, user_id),
    CONSTRAINT FK_business_users_biz FOREIGN KEY (business_id) REFERENCES dbo.cafe_businesses(id),
    CONSTRAINT FK_business_users_user FOREIGN KEY (user_id) REFERENCES dbo.cafe_users(id) ON DELETE CASCADE
);

IF OBJECT_ID('dbo.branch_users', 'U') IS NULL
CREATE TABLE dbo.branch_users (
    id BIGINT IDENTITY(1,1) NOT NULL PRIMARY KEY,
    business_id BIGINT NOT NULL,
    branch_id BIGINT NOT NULL,
    user_id BIGINT NOT NULL,
    is_branch_admin BIT NOT NULL DEFAULT 0,
    active BIT NOT NULL DEFAULT 1,
    created_at DATETIME2 NOT NULL DEFAULT SYSUTCDATETIME(),
    CONSTRAINT UQ_branch_users UNIQUE (branch_id, user_id),
    CONSTRAINT FK_branch_users_biz FOREIGN KEY (business_id) REFERENCES dbo.cafe_businesses(id),
    CONSTRAINT FK_branch_users_branch FOREIGN KEY (branch_id) REFERENCES dbo.cafe_branches(id),
    CONSTRAINT FK_branch_users_user FOREIGN KEY (user_id) REFERENCES dbo.cafe_users(id) ON DELETE CASCADE
);

-- ============================================================================
-- 5. Products, Product Modules, Business/Branch Products & Module Permissions
-- ============================================================================
IF OBJECT_ID('dbo.products', 'U') IS NULL
CREATE TABLE dbo.products (
    id BIGINT IDENTITY(1,1) NOT NULL PRIMARY KEY,
    code VARCHAR(50) NOT NULL UNIQUE,
    name VARCHAR(150) NOT NULL,
    description VARCHAR(1000) NULL,
    version VARCHAR(30) NOT NULL DEFAULT '1.0.0',
    status VARCHAR(30) NOT NULL DEFAULT 'ACTIVE',
    default_user_limit INT NOT NULL DEFAULT 25,
    default_branch_limit INT NOT NULL DEFAULT 10,
    settings_json NVARCHAR(MAX) NULL,
    active BIT NOT NULL DEFAULT 1,
    created_at DATETIME2 NOT NULL DEFAULT SYSUTCDATETIME(),
    updated_at DATETIME2 NOT NULL DEFAULT SYSUTCDATETIME(),
    created_by BIGINT NULL,
    updated_by BIGINT NULL
);

IF OBJECT_ID('dbo.product_modules', 'U') IS NULL
CREATE TABLE dbo.product_modules (
    id BIGINT IDENTITY(1,1) NOT NULL PRIMARY KEY,
    product_id BIGINT NOT NULL,
    module_code VARCHAR(60) NOT NULL,
    module_name VARCHAR(150) NOT NULL,
    description VARCHAR(500) NULL,
    display_order INT NOT NULL DEFAULT 0,
    active BIT NOT NULL DEFAULT 1,
    created_at DATETIME2 NOT NULL DEFAULT SYSUTCDATETIME(),
    updated_at DATETIME2 NOT NULL DEFAULT SYSUTCDATETIME(),
    CONSTRAINT UQ_product_module_code UNIQUE (product_id, module_code),
    CONSTRAINT FK_product_modules_product FOREIGN KEY (product_id) REFERENCES dbo.products(id) ON DELETE CASCADE
);

IF OBJECT_ID('dbo.business_products', 'U') IS NULL
CREATE TABLE dbo.business_products (
    id BIGINT IDENTITY(1,1) NOT NULL PRIMARY KEY,
    business_id BIGINT NOT NULL,
    product_id BIGINT NOT NULL,
    status VARCHAR(30) NOT NULL DEFAULT 'ACTIVE',
    activated_at DATETIME2 NULL,
    disabled_at DATETIME2 NULL,
    created_at DATETIME2 NOT NULL DEFAULT SYSUTCDATETIME(),
    updated_at DATETIME2 NOT NULL DEFAULT SYSUTCDATETIME(),
    created_by BIGINT NULL,
    updated_by BIGINT NULL,
    CONSTRAINT UQ_business_products UNIQUE (business_id, product_id),
    CONSTRAINT FK_biz_products_biz FOREIGN KEY (business_id) REFERENCES dbo.cafe_businesses(id),
    CONSTRAINT FK_biz_products_prod FOREIGN KEY (product_id) REFERENCES dbo.products(id)
);

IF OBJECT_ID('dbo.branch_products', 'U') IS NULL
CREATE TABLE dbo.branch_products (
    id BIGINT IDENTITY(1,1) NOT NULL PRIMARY KEY,
    business_id BIGINT NOT NULL,
    branch_id BIGINT NOT NULL,
    product_id BIGINT NOT NULL,
    status VARCHAR(30) NOT NULL DEFAULT 'ACTIVE',
    module_overrides_json NVARCHAR(MAX) NULL,
    created_at DATETIME2 NOT NULL DEFAULT SYSUTCDATETIME(),
    updated_at DATETIME2 NOT NULL DEFAULT SYSUTCDATETIME(),
    created_by BIGINT NULL,
    updated_by BIGINT NULL,
    CONSTRAINT UQ_branch_products UNIQUE (branch_id, product_id),
    CONSTRAINT FK_branch_products_biz FOREIGN KEY (business_id) REFERENCES dbo.cafe_businesses(id),
    CONSTRAINT FK_branch_products_branch FOREIGN KEY (branch_id) REFERENCES dbo.cafe_branches(id),
    CONSTRAINT FK_branch_products_prod FOREIGN KEY (product_id) REFERENCES dbo.products(id)
);

IF OBJECT_ID('dbo.user_module_permissions', 'U') IS NULL
CREATE TABLE dbo.user_module_permissions (
    id BIGINT IDENTITY(1,1) NOT NULL PRIMARY KEY,
    user_id BIGINT NOT NULL,
    business_id BIGINT NOT NULL,
    branch_id BIGINT NULL,
    module_id BIGINT NOT NULL,
    permissions_csv VARCHAR(150) NOT NULL DEFAULT 'VIEW',
    active BIT NOT NULL DEFAULT 1,
    created_at DATETIME2 NOT NULL DEFAULT SYSUTCDATETIME(),
    updated_at DATETIME2 NOT NULL DEFAULT SYSUTCDATETIME(),
    CONSTRAINT FK_user_mod_perm_user FOREIGN KEY (user_id) REFERENCES dbo.cafe_users(id) ON DELETE CASCADE,
    CONSTRAINT FK_user_mod_perm_biz FOREIGN KEY (business_id) REFERENCES dbo.cafe_businesses(id),
    CONSTRAINT FK_user_mod_perm_mod FOREIGN KEY (module_id) REFERENCES dbo.product_modules(id)
);

-- ============================================================================
-- 6. Subscription Plans, Plan Features, Branch Subscriptions & History
-- ============================================================================
IF OBJECT_ID('dbo.subscription_plans', 'U') IS NULL
CREATE TABLE dbo.subscription_plans (
    id BIGINT IDENTITY(1,1) NOT NULL PRIMARY KEY,
    product_id BIGINT NOT NULL,
    code VARCHAR(60) NOT NULL UNIQUE,
    name VARCHAR(150) NOT NULL,
    plan_type VARCHAR(30) NOT NULL, -- TRIAL, YEARLY, THREE_YEAR, LIFETIME
    duration_days INT NULL,
    duration_months INT NULL,
    base_price DECIMAL(12,2) NOT NULL DEFAULT 0.00,
    gst_rate DECIMAL(5,2) NOT NULL DEFAULT 18.00,
    discount_amount DECIMAL(12,2) NOT NULL DEFAULT 0.00,
    final_price DECIMAL(12,2) NOT NULL DEFAULT 0.00,
    tax_inclusive BIT NOT NULL DEFAULT 0,
    user_limit INT NOT NULL DEFAULT 15,
    branch_eligibility VARCHAR(50) NOT NULL DEFAULT 'PER_BRANCH',
    feature_limits_json NVARCHAR(MAX) NULL,
    description VARCHAR(1000) NULL,
    status VARCHAR(30) NOT NULL DEFAULT 'ACTIVE',
    active BIT NOT NULL DEFAULT 1,
    created_at DATETIME2 NOT NULL DEFAULT SYSUTCDATETIME(),
    updated_at DATETIME2 NOT NULL DEFAULT SYSUTCDATETIME(),
    created_by BIGINT NULL,
    updated_by BIGINT NULL,
    CONSTRAINT FK_sub_plans_product FOREIGN KEY (product_id) REFERENCES dbo.products(id)
);

IF OBJECT_ID('dbo.plan_features', 'U') IS NULL
CREATE TABLE dbo.plan_features (
    id BIGINT IDENTITY(1,1) NOT NULL PRIMARY KEY,
    plan_id BIGINT NOT NULL,
    module_id BIGINT NOT NULL,
    allowed_permissions VARCHAR(150) NOT NULL DEFAULT 'VIEW,CREATE,UPDATE,DELETE,EXPORT,MANAGE',
    feature_limit_json NVARCHAR(MAX) NULL,
    active BIT NOT NULL DEFAULT 1,
    CONSTRAINT UQ_plan_features UNIQUE (plan_id, module_id),
    CONSTRAINT FK_plan_feat_plan FOREIGN KEY (plan_id) REFERENCES dbo.subscription_plans(id) ON DELETE CASCADE,
    CONSTRAINT FK_plan_feat_mod FOREIGN KEY (module_id) REFERENCES dbo.product_modules(id)
);

IF OBJECT_ID('dbo.subscriptions', 'U') IS NULL
CREATE TABLE dbo.subscriptions (
    id BIGINT IDENTITY(1,1) NOT NULL PRIMARY KEY,
    business_id BIGINT NOT NULL,
    branch_id BIGINT NOT NULL,
    product_id BIGINT NOT NULL,
    plan_id BIGINT NOT NULL,
    plan_type VARCHAR(30) NOT NULL,
    status VARCHAR(30) NOT NULL, -- TRIAL, ACTIVE, EXPIRED, CANCELLED, SUSPENDED, PENDING
    starts_at_utc DATETIME2 NOT NULL,
    expires_at_utc DATETIME2 NULL, -- NULL for LIFETIME
    trial_used BIT NOT NULL DEFAULT 0,
    auto_renew BIT NOT NULL DEFAULT 0,
    grace_ends_at_utc DATETIME2 NULL,
    last_payment_id BIGINT NULL,
    notes VARCHAR(1000) NULL,
    active BIT NOT NULL DEFAULT 1,
    created_at DATETIME2 NOT NULL DEFAULT SYSUTCDATETIME(),
    updated_at DATETIME2 NOT NULL DEFAULT SYSUTCDATETIME(),
    created_by BIGINT NULL,
    updated_by BIGINT NULL,
    CONSTRAINT FK_sub_biz FOREIGN KEY (business_id) REFERENCES dbo.cafe_businesses(id),
    CONSTRAINT FK_sub_branch FOREIGN KEY (branch_id) REFERENCES dbo.cafe_branches(id),
    CONSTRAINT FK_sub_product FOREIGN KEY (product_id) REFERENCES dbo.products(id),
    CONSTRAINT FK_sub_plan FOREIGN KEY (plan_id) REFERENCES dbo.subscription_plans(id)
);

IF NOT EXISTS (SELECT 1 FROM sys.indexes WHERE name = 'UX_subscriptions_active_branch_prod' AND object_id = OBJECT_ID('dbo.subscriptions'))
    CREATE UNIQUE INDEX UX_subscriptions_active_branch_prod
        ON dbo.subscriptions (branch_id, product_id)
        WHERE status IN ('TRIAL', 'ACTIVE', 'PENDING');

IF NOT EXISTS (SELECT 1 FROM sys.indexes WHERE name = 'IX_subscriptions_biz_status_exp' AND object_id = OBJECT_ID('dbo.subscriptions'))
    CREATE INDEX IX_subscriptions_biz_status_exp ON dbo.subscriptions (business_id, status, expires_at_utc);

IF OBJECT_ID('dbo.subscription_history', 'U') IS NULL
CREATE TABLE dbo.subscription_history (
    id BIGINT IDENTITY(1,1) NOT NULL PRIMARY KEY,
    subscription_id BIGINT NOT NULL,
    business_id BIGINT NOT NULL,
    branch_id BIGINT NOT NULL,
    action VARCHAR(50) NOT NULL,
    old_plan_id BIGINT NULL,
    new_plan_id BIGINT NULL,
    old_status VARCHAR(30) NULL,
    new_status VARCHAR(30) NULL,
    notes VARCHAR(1000) NULL,
    performed_by BIGINT NULL,
    created_at DATETIME2 NOT NULL DEFAULT SYSUTCDATETIME(),
    CONSTRAINT FK_sub_hist_sub FOREIGN KEY (subscription_id) REFERENCES dbo.subscriptions(id) ON DELETE CASCADE
);

-- ============================================================================
-- 7. Platform Payments, Webhooks, Invoices, Refunds & Platform Expenses
-- ============================================================================
IF OBJECT_ID('dbo.platform_payments', 'U') IS NULL
CREATE TABLE dbo.platform_payments (
    id BIGINT IDENTITY(1,1) NOT NULL PRIMARY KEY,
    payment_ref VARCHAR(80) NOT NULL UNIQUE,
    business_id BIGINT NOT NULL,
    branch_id BIGINT NOT NULL,
    product_id BIGINT NOT NULL,
    subscription_id BIGINT NULL,
    plan_id BIGINT NOT NULL,
    gateway VARCHAR(40) NOT NULL DEFAULT 'RAZORPAY',
    gateway_order_id VARCHAR(120) NULL,
    gateway_payment_id VARCHAR(120) NULL,
    gateway_signature VARCHAR(255) NULL,
    base_amount DECIMAL(12,2) NOT NULL DEFAULT 0.00,
    discount_amount DECIMAL(12,2) NOT NULL DEFAULT 0.00,
    taxable_amount DECIMAL(12,2) NOT NULL DEFAULT 0.00,
    gst_rate DECIMAL(5,2) NOT NULL DEFAULT 18.00,
    cgst_amount DECIMAL(12,2) NOT NULL DEFAULT 0.00,
    sgst_amount DECIMAL(12,2) NOT NULL DEFAULT 0.00,
    igst_amount DECIMAL(12,2) NOT NULL DEFAULT 0.00,
    total_amount DECIMAL(12,2) NOT NULL DEFAULT 0.00,
    refunded_amount DECIMAL(12,2) NOT NULL DEFAULT 0.00,
    currency VARCHAR(10) NOT NULL DEFAULT 'INR',
    status VARCHAR(30) NOT NULL DEFAULT 'PENDING', -- PENDING, SUCCESS, FAILED, REFUNDED, PARTIALLY_REFUNDED
    failure_reason VARCHAR(500) NULL,
    paid_at_utc DATETIME2 NULL,
    created_at DATETIME2 NOT NULL DEFAULT SYSUTCDATETIME(),
    updated_at DATETIME2 NOT NULL DEFAULT SYSUTCDATETIME(),
    created_by BIGINT NULL,
    CONSTRAINT FK_plat_pay_biz FOREIGN KEY (business_id) REFERENCES dbo.cafe_businesses(id),
    CONSTRAINT FK_plat_pay_branch FOREIGN KEY (branch_id) REFERENCES dbo.cafe_branches(id),
    CONSTRAINT FK_plat_pay_prod FOREIGN KEY (product_id) REFERENCES dbo.products(id),
    CONSTRAINT FK_plat_pay_plan FOREIGN KEY (plan_id) REFERENCES dbo.subscription_plans(id)
);

IF NOT EXISTS (SELECT 1 FROM sys.indexes WHERE name = 'IX_platform_payments_biz_status' AND object_id = OBJECT_ID('dbo.platform_payments'))
    CREATE INDEX IX_platform_payments_biz_status ON dbo.platform_payments (business_id, branch_id, status, created_at);

IF OBJECT_ID('dbo.payment_webhook_events', 'U') IS NULL
CREATE TABLE dbo.payment_webhook_events (
    id BIGINT IDENTITY(1,1) NOT NULL PRIMARY KEY,
    gateway VARCHAR(40) NOT NULL,
    event_id VARCHAR(150) NOT NULL UNIQUE,
    event_type VARCHAR(100) NOT NULL,
    payload_json NVARCHAR(MAX) NOT NULL,
    signature_verified BIT NOT NULL DEFAULT 0,
    processed BIT NOT NULL DEFAULT 0,
    processing_notes VARCHAR(500) NULL,
    processed_at_utc DATETIME2 NULL,
    created_at DATETIME2 NOT NULL DEFAULT SYSUTCDATETIME()
);

IF OBJECT_ID('dbo.platform_invoices', 'U') IS NULL
CREATE TABLE dbo.platform_invoices (
    id BIGINT IDENTITY(1,1) NOT NULL PRIMARY KEY,
    invoice_number VARCHAR(60) NOT NULL UNIQUE,
    payment_id BIGINT NOT NULL UNIQUE,
    business_id BIGINT NOT NULL,
    branch_id BIGINT NOT NULL,
    subscription_id BIGINT NULL,
    product_name VARCHAR(150) NOT NULL,
    plan_name VARCHAR(150) NOT NULL,
    business_name VARCHAR(255) NOT NULL,
    branch_name VARCHAR(150) NOT NULL,
    business_gstin VARCHAR(30) NULL,
    platform_gstin VARCHAR(30) NULL,
    place_of_supply VARCHAR(100) NULL,
    is_inter_state BIT NOT NULL DEFAULT 0,
    base_amount DECIMAL(12,2) NOT NULL DEFAULT 0.00,
    discount_amount DECIMAL(12,2) NOT NULL DEFAULT 0.00,
    taxable_amount DECIMAL(12,2) NOT NULL DEFAULT 0.00,
    gst_rate DECIMAL(5,2) NOT NULL DEFAULT 18.00,
    cgst_amount DECIMAL(12,2) NOT NULL DEFAULT 0.00,
    sgst_amount DECIMAL(12,2) NOT NULL DEFAULT 0.00,
    igst_amount DECIMAL(12,2) NOT NULL DEFAULT 0.00,
    final_amount DECIMAL(12,2) NOT NULL DEFAULT 0.00,
    payment_status VARCHAR(30) NOT NULL,
    transaction_id VARCHAR(120) NULL,
    issued_at_utc DATETIME2 NOT NULL DEFAULT SYSUTCDATETIME(),
    due_date_utc DATETIME2 NULL,
    created_at DATETIME2 NOT NULL DEFAULT SYSUTCDATETIME(),
    CONSTRAINT FK_plat_inv_pay FOREIGN KEY (payment_id) REFERENCES dbo.platform_payments(id),
    CONSTRAINT FK_plat_inv_biz FOREIGN KEY (business_id) REFERENCES dbo.cafe_businesses(id),
    CONSTRAINT FK_plat_inv_branch FOREIGN KEY (branch_id) REFERENCES dbo.cafe_branches(id)
);

IF OBJECT_ID('dbo.refunds', 'U') IS NULL
CREATE TABLE dbo.refunds (
    id BIGINT IDENTITY(1,1) NOT NULL PRIMARY KEY,
    refund_ref VARCHAR(80) NOT NULL UNIQUE,
    payment_id BIGINT NOT NULL,
    business_id BIGINT NOT NULL,
    branch_id BIGINT NOT NULL,
    gateway_refund_id VARCHAR(120) NULL,
    amount DECIMAL(12,2) NOT NULL,
    reason VARCHAR(500) NULL,
    status VARCHAR(30) NOT NULL DEFAULT 'PENDING', -- PENDING, SUCCESS, FAILED
    processed_by BIGINT NULL,
    processed_at_utc DATETIME2 NULL,
    created_at DATETIME2 NOT NULL DEFAULT SYSUTCDATETIME(),
    CONSTRAINT FK_refunds_pay FOREIGN KEY (payment_id) REFERENCES dbo.platform_payments(id)
);

IF OBJECT_ID('dbo.platform_expenses', 'U') IS NULL
CREATE TABLE dbo.platform_expenses (
    id BIGINT IDENTITY(1,1) NOT NULL PRIMARY KEY,
    expense_code VARCHAR(50) NOT NULL UNIQUE,
    category VARCHAR(100) NOT NULL,
    title VARCHAR(200) NOT NULL,
    vendor VARCHAR(150) NULL,
    amount DECIMAL(12,2) NOT NULL,
    expense_date DATE NOT NULL,
    notes VARCHAR(500) NULL,
    created_by BIGINT NULL,
    created_at DATETIME2 NOT NULL DEFAULT SYSUTCDATETIME()
);

-- ============================================================================
-- 8. Notifications, Support Tickets, Audit Logs, Settings, Login Sessions
-- ============================================================================
IF OBJECT_ID('dbo.notification_templates', 'U') IS NULL
CREATE TABLE dbo.notification_templates (
    id BIGINT IDENTITY(1,1) NOT NULL PRIMARY KEY,
    event_code VARCHAR(60) NOT NULL,
    channel VARCHAR(30) NOT NULL,
    subject VARCHAR(255) NOT NULL,
    body_template NVARCHAR(MAX) NOT NULL,
    active BIT NOT NULL DEFAULT 1,
    created_at DATETIME2 NOT NULL DEFAULT SYSUTCDATETIME(),
    updated_at DATETIME2 NOT NULL DEFAULT SYSUTCDATETIME(),
    CONSTRAINT UQ_notif_tpl UNIQUE (event_code, channel)
);

IF OBJECT_ID('dbo.platform_notifications', 'U') IS NULL
CREATE TABLE dbo.platform_notifications (
    id BIGINT IDENTITY(1,1) NOT NULL PRIMARY KEY,
    event_code VARCHAR(60) NOT NULL,
    channel VARCHAR(30) NOT NULL, -- IN_APP, EMAIL, SMS, WHATSAPP
    recipient_user_id BIGINT NULL,
    business_id BIGINT NULL,
    branch_id BIGINT NULL,
    recipient_address VARCHAR(255) NULL,
    title VARCHAR(255) NOT NULL,
    message NVARCHAR(MAX) NOT NULL,
    delivery_status VARCHAR(30) NOT NULL DEFAULT 'PENDING', -- PENDING, SENT, FAILED, READ
    error_message VARCHAR(500) NULL,
    sent_at_utc DATETIME2 NULL,
    read_at_utc DATETIME2 NULL,
    created_at DATETIME2 NOT NULL DEFAULT SYSUTCDATETIME()
);

IF OBJECT_ID('dbo.support_tickets', 'U') IS NULL
CREATE TABLE dbo.support_tickets (
    id BIGINT IDENTITY(1,1) NOT NULL PRIMARY KEY,
    ticket_number VARCHAR(40) NOT NULL UNIQUE,
    business_id BIGINT NOT NULL,
    branch_id BIGINT NULL,
    created_by_user_id BIGINT NOT NULL,
    assigned_to_user_id BIGINT NULL,
    subject VARCHAR(255) NOT NULL,
    description NVARCHAR(MAX) NOT NULL,
    priority VARCHAR(30) NOT NULL DEFAULT 'MEDIUM', -- LOW, MEDIUM, HIGH, CRITICAL
    status VARCHAR(30) NOT NULL DEFAULT 'OPEN', -- OPEN, IN_PROGRESS, WAITING_FOR_CUSTOMER, RESOLVED, CLOSED
    support_access_granted_until DATETIME2 NULL,
    created_at DATETIME2 NOT NULL DEFAULT SYSUTCDATETIME(),
    updated_at DATETIME2 NOT NULL DEFAULT SYSUTCDATETIME(),
    CONSTRAINT FK_ticket_biz FOREIGN KEY (business_id) REFERENCES dbo.cafe_businesses(id)
);

IF OBJECT_ID('dbo.support_replies', 'U') IS NULL
CREATE TABLE dbo.support_replies (
    id BIGINT IDENTITY(1,1) NOT NULL PRIMARY KEY,
    ticket_id BIGINT NOT NULL,
    author_user_id BIGINT NOT NULL,
    author_name VARCHAR(150) NULL,
    is_internal_note BIT NOT NULL DEFAULT 0,
    message NVARCHAR(MAX) NOT NULL,
    created_at DATETIME2 NOT NULL DEFAULT SYSUTCDATETIME(),
    CONSTRAINT FK_reply_ticket FOREIGN KEY (ticket_id) REFERENCES dbo.support_tickets(id) ON DELETE CASCADE
);

IF OBJECT_ID('dbo.audit_logs', 'U') IS NULL
CREATE TABLE dbo.audit_logs (
    id BIGINT IDENTITY(1,1) NOT NULL PRIMARY KEY,
    user_id BIGINT NULL,
    username VARCHAR(150) NULL,
    role VARCHAR(60) NULL,
    business_id BIGINT NULL,
    branch_id BIGINT NULL,
    product_code VARCHAR(50) NULL,
    module VARCHAR(100) NOT NULL,
    action VARCHAR(100) NOT NULL,
    entity_type VARCHAR(100) NULL,
    entity_id VARCHAR(100) NULL,
    old_value_json NVARCHAR(MAX) NULL,
    new_value_json NVARCHAR(MAX) NULL,
    ip_address VARCHAR(80) NULL,
    result VARCHAR(30) NOT NULL DEFAULT 'SUCCESS',
    created_at_utc DATETIME2 NOT NULL DEFAULT SYSUTCDATETIME()
);

IF NOT EXISTS (SELECT 1 FROM sys.indexes WHERE name = 'IX_audit_logs_created_module' AND object_id = OBJECT_ID('dbo.audit_logs'))
    CREATE INDEX IX_audit_logs_created_module ON dbo.audit_logs (created_at_utc DESC, module, action);

IF OBJECT_ID('dbo.platform_settings', 'U') IS NULL
CREATE TABLE dbo.platform_settings (
    id BIGINT IDENTITY(1,1) NOT NULL PRIMARY KEY,
    section VARCHAR(50) NOT NULL,
    setting_key VARCHAR(120) NOT NULL UNIQUE,
    setting_value NVARCHAR(MAX) NULL,
    is_encrypted BIT NOT NULL DEFAULT 0,
    is_secret BIT NOT NULL DEFAULT 0,
    description VARCHAR(500) NULL,
    updated_by BIGINT NULL,
    updated_at_utc DATETIME2 NOT NULL DEFAULT SYSUTCDATETIME()
);

IF OBJECT_ID('dbo.login_sessions', 'U') IS NULL
CREATE TABLE dbo.login_sessions (
    id BIGINT IDENTITY(1,1) NOT NULL PRIMARY KEY,
    jti VARCHAR(80) NOT NULL UNIQUE,
    refresh_token_hash VARCHAR(255) NULL,
    user_id BIGINT NULL,
    username_attempted VARCHAR(150) NULL,
    user_scope VARCHAR(30) NULL,
    ip_address VARCHAR(80) NULL,
    user_agent VARCHAR(500) NULL,
    login_status VARCHAR(30) NOT NULL, -- SUCCESS, FAILED, REVOKED, EXPIRED
    failure_reason VARCHAR(255) NULL,
    issued_at_utc DATETIME2 NOT NULL DEFAULT SYSUTCDATETIME(),
    expires_at_utc DATETIME2 NULL,
    revoked_at_utc DATETIME2 NULL
);

IF NOT EXISTS (SELECT 1 FROM sys.indexes WHERE name = 'IX_login_sessions_user_status' AND object_id = OBJECT_ID('dbo.login_sessions'))
    CREATE INDEX IX_login_sessions_user_status ON dbo.login_sessions (user_id, login_status, issued_at_utc DESC);
