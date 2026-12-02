-- V38: Seed Platform Roles, Permissions, Cafe Product Catalog, Modules, Subscription Plans, Notification Templates & Settings

-- 1. Roles
INSERT INTO dbo.roles (code, name, scope, description, is_system)
SELECT v.code, v.name, v.scope, v.description, 1
FROM (VALUES
    ('SUPER_ADMIN', 'Super Admin', 'PLATFORM', 'Complete platform administration privileges across all tenants, billing, settings, and security', 1),
    ('PLATFORM_ADMIN', 'Platform Admin', 'PLATFORM', 'Manage businesses, branches, products, subscriptions, and users', 1),
    ('PLATFORM_SUPPORT', 'Platform Support', 'PLATFORM', 'Manage support tickets, view tenant diagnostics, and trigger customer replies', 1),
    ('PLATFORM_FINANCE', 'Platform Finance', 'PLATFORM', 'Manage payments, refunds, GST invoices, and platform profit reports', 1),
    ('PLATFORM_ANALYST', 'Platform Analyst', 'PLATFORM', 'Read-only access to platform dashboard, analytics, and reports', 1),
    ('BUSINESS_OWNER', 'Business Owner', 'BUSINESS', 'Full oversight of own business, branches, subscriptions, and analytics', 1),
    ('BUSINESS_ADMIN', 'Business Admin', 'BUSINESS', 'Operational administration across own business branches', 1),
    ('BRANCH_ADMIN', 'Branch Admin', 'BRANCH', 'Manage assigned branch operations, staff, and reports', 1),
    ('MANAGER', 'Branch Manager', 'BRANCH', 'Manage menu, billing, and daily outlet operations', 1),
    ('STAFF', 'Outlet Staff', 'BRANCH', 'POS ordering, KOT, and operational tasks per assigned module permissions', 1)
) v(code, name, scope, description, is_sys)
WHERE NOT EXISTS (SELECT 1 FROM dbo.roles r WHERE r.code = v.code);

-- 2. Permissions
INSERT INTO dbo.permissions (code, description)
SELECT v.code, v.description
FROM (VALUES
    ('VIEW', 'View records and screens'),
    ('CREATE', 'Create new records'),
    ('UPDATE', 'Modify existing records'),
    ('DELETE', 'Delete or archive records'),
    ('EXPORT', 'Export CSV, Excel, or PDF reports'),
    ('MANAGE', 'Full administrative control including status changes and settings')
) v(code, description)
WHERE NOT EXISTS (SELECT 1 FROM dbo.permissions p WHERE p.code = v.code);

-- Grant all permissions to SUPER_ADMIN & PLATFORM_ADMIN
INSERT INTO dbo.role_permissions (role_id, permission_id)
SELECT r.id, p.id
FROM dbo.roles r CROSS JOIN dbo.permissions p
WHERE r.code IN ('SUPER_ADMIN', 'PLATFORM_ADMIN')
  AND NOT EXISTS (SELECT 1 FROM dbo.role_permissions rp WHERE rp.role_id = r.id AND rp.permission_id = p.id);

-- 3. Product Catalog: CAFE
IF NOT EXISTS (SELECT 1 FROM dbo.products WHERE code = 'CAFE')
INSERT INTO dbo.products (code, name, description, version, status, default_user_limit, default_branch_limit, active)
VALUES ('CAFE', 'Cafe Management System', 'Enterprise multi-tenant Cafe POS, KOT, Table Management, Billing, GST & Multi-Branch Reporting platform', '1.0.0', 'ACTIVE', 50, 25, 1);

-- 4. Cafe Product Modules (mapped to real existing Cafe operational modules)
DECLARE @cafeProductId BIGINT = (SELECT id FROM dbo.products WHERE code = 'CAFE');

INSERT INTO dbo.product_modules (product_id, module_code, module_name, description, display_order, active)
SELECT @cafeProductId, v.code, v.name, v.descr, v.ord, 1
FROM (VALUES
    ('DASHBOARD', 'Cafe Dashboard', 'Live cafe KPI overview and quick actions', 1),
    ('POS', 'Live POS & Billing', 'Point of sale cart, order placement, bill generation, and settlement', 2),
    ('TABLES', 'Table Management', 'Floor layout, table status, transfer, and merge', 3),
    ('MENU', 'Menu & Category Management', 'Menu catalog, categories, HSN codes, and customizations', 4),
    ('KOT', 'Kitchen KOT', 'Kitchen order ticket queue and preparation lifecycle', 5),
    ('ORDERS', 'Order Management', 'Dine-in and takeaway order lifecycle tracking', 6),
    ('PAYMENTS', 'Payments & Settlement', 'Cash, UPI, Card payment settlement and receipts', 7),
    ('REPORTS', 'Cafe Reports & Analytics', 'Sales reports, Z-report, item breakdowns, and daily backups', 8),
    ('GST_REPORTS', 'GST Audit & Returns', 'GSTR-1, GSTR-3B, HSN summary, and sales GST reports', 9),
    ('SETTINGS', 'Cafe Settings & Printers', 'Business info, tax slabs, receipt layout, bank/UPI, and thermal printer setup', 10),
    ('BRANCH_MGMT', 'Multi-Branch Oversight', 'Branch management, consolidated sales, and expense tracking', 11),
    ('STAFF', 'Staff & User Access', 'Outlet staff directory and role assignments', 12)
) v(code, name, descr, ord)
WHERE NOT EXISTS (SELECT 1 FROM dbo.product_modules pm WHERE pm.product_id = @cafeProductId AND pm.module_code = v.code);

-- 5. Default Subscription Plans for CAFE (Per-Branch Pricing)
INSERT INTO dbo.subscription_plans (product_id, code, name, plan_type, duration_days, duration_months, base_price, gst_rate, discount_amount, final_price, tax_inclusive, user_limit, branch_eligibility, description, status, active)
SELECT @cafeProductId, v.code, v.name, v.ptype, v.ddays, v.dmonths, v.bprice, 18.00, 0.00, v.fprice, 0, v.ulimit, 'PER_BRANCH', v.descr, 'ACTIVE', 1
FROM (VALUES
    ('CAFE_TRIAL_28D', '28-Day Free Trial', 'TRIAL', 28, NULL, 0.00, 0.00, 5, 'Full Cafe POS trial for 28 days (one trial per business/branch policy)'),
    ('CAFE_YEARLY', 'Yearly Cafe Plan (Per Branch)', 'YEARLY', 365, 12, 2999.00, 3538.82, 25, '12-month per-branch license with POS, KOT, GST, Reports & Cloud Sync'),
    ('CAFE_THREE_YEAR', '3-Year Cafe Plan (Per Branch)', 'THREE_YEAR', 1095, 36, 6999.00, 8258.82, 50, '36-month per-branch license with priority support and savings'),
    ('CAFE_LIFETIME', 'Lifetime Cafe License (Per Branch)', 'LIFETIME', NULL, NULL, 24999.00, 29498.82, 100, 'Perpetual per-branch Cafe software license without recurring expiry')
) v(code, name, ptype, ddays, dmonths, bprice, fprice, ulimit, descr)
WHERE NOT EXISTS (SELECT 1 FROM dbo.subscription_plans sp WHERE sp.code = v.code);

-- Grant all Cafe modules to all default plans
INSERT INTO dbo.plan_features (plan_id, module_id, allowed_permissions, active)
SELECT sp.id, pm.id, 'VIEW,CREATE,UPDATE,DELETE,EXPORT,MANAGE', 1
FROM dbo.subscription_plans sp
CROSS JOIN dbo.product_modules pm
WHERE sp.product_id = @cafeProductId
  AND pm.product_id = @cafeProductId
  AND NOT EXISTS (SELECT 1 FROM dbo.plan_features pf WHERE pf.plan_id = sp.id AND pf.module_id = pm.id);

-- 6. Notification Templates
INSERT INTO dbo.notification_templates (event_code, channel, subject, body_template, active)
SELECT v.evt, v.ch, v.subj, v.body, 1
FROM (VALUES
    ('BUSINESS_REGISTERED', 'EMAIL', 'Welcome to Ajalkar Cafe Platform', 'Your business {{businessName}} has been registered.', 1),
    ('NEW_BRANCH', 'IN_APP', 'New Branch Added', 'Branch {{branchName}} was created under {{businessName}}.', 1),
    ('TRIAL_STARTED', 'EMAIL', 'Free Trial Activated', 'Your {{trialDays}}-day free trial for {{branchName}} is active until {{expiresAt}}.', 1),
    ('TRIAL_EXPIRING', 'EMAIL', 'Trial Expiring Soon', 'Your free trial for {{branchName}} expires on {{expiresAt}}. Renew to keep access.', 1),
    ('SUBSCRIPTION_EXPIRED', 'EMAIL', 'Subscription Expired', 'Subscription for {{branchName}} has expired. Please renew to restore operational access.', 1),
    ('SUBSCRIPTION_RENEWED', 'EMAIL', 'Subscription Renewed', 'Subscription for {{branchName}} ({{planName}}) is now active.', 1),
    ('PAYMENT_SUCCESS', 'EMAIL', 'Payment Received & Invoice Ready', 'Payment {{paymentRef}} of INR {{amount}} succeeded. Invoice {{invoiceNumber}} generated.', 1),
    ('PAYMENT_FAILED', 'IN_APP', 'Payment Failed', 'Payment {{paymentRef}} failed: {{reason}}.', 1),
    ('REFUND_PROCESSED', 'EMAIL', 'Refund Processed', 'Refund {{refundRef}} of INR {{amount}} has been processed.', 1),
    ('BUSINESS_SUSPENDED', 'EMAIL', 'Business Account Suspended', 'Business {{businessName}} has been suspended by platform administration.', 1),
    ('BRANCH_SUSPENDED', 'IN_APP', 'Branch Suspended', 'Branch {{branchName}} has been suspended.', 1),
    ('SUPPORT_TICKET_CREATED', 'IN_APP', 'New Support Ticket', 'Ticket {{ticketNumber}} created: {{subject}}.', 1),
    ('SYSTEM_MAINTENANCE', 'IN_APP', 'Scheduled Maintenance Notice', '{{message}}', 1)
) v(evt, ch, subj, body, act)
WHERE NOT EXISTS (SELECT 1 FROM dbo.notification_templates nt WHERE nt.event_code = v.evt AND nt.channel = v.ch);

-- 7. Default Platform Settings (9 Sections)
INSERT INTO dbo.platform_settings (section, setting_key, setting_value, is_encrypted, is_secret, description)
SELECT v.sec, v.skey, v.sval, v.enc, v.secr, v.descr
FROM (VALUES
    ('GENERAL', 'platform.company_name', 'Ajalkar InfoTech SaaS Platform', 0, 0, 'Platform operator company name'),
    ('GENERAL', 'platform.email', 'support@ajalkar.com', 0, 0, 'Platform support/contact email'),
    ('GENERAL', 'platform.phone', '+91 9625619177', 0, 0, 'Platform support phone'),
    ('GENERAL', 'platform.address', 'Pune, Maharashtra, India', 0, 0, 'Registered office address'),
    ('GENERAL', 'platform.currency', 'INR', 0, 0, 'Default platform currency'),
    ('GENERAL', 'platform.timezone', 'UTC', 0, 0, 'Default system timezone'),
    ('SUBSCRIPTION', 'subscription.default_trial_days', '28', 0, 0, 'Default free trial duration in days'),
    ('SUBSCRIPTION', 'subscription.trial_policy', 'ONE_PER_BUSINESS_PRODUCT', 0, 0, 'ONE_PER_BUSINESS_PRODUCT or ONE_PER_BRANCH_PRODUCT'),
    ('SUBSCRIPTION', 'subscription.grace_period_days', '3', 0, 0, 'Grace period days after expiry before hard block'),
    ('SUBSCRIPTION', 'subscription.reminder_days_before', '10,3,1', 0, 0, 'Comma-separated days before expiry to send reminders'),
    ('GST', 'gst.default_rate', '18.00', 0, 0, 'Default platform subscription GST rate (%)'),
    ('GST', 'gst.platform_gstin', '27ABCDE1234F1Z5', 0, 0, 'Platform GSTIN for SaaS invoices'),
    ('GST', 'gst.platform_state_code', '27', 0, 0, 'Platform state code (27 = Maharashtra) for CGST+SGST vs IGST'),
    ('GST', 'gst.tax_inclusive_default', 'false', 0, 0, 'Whether plan base prices include GST by default'),
    ('PAYMENT', 'payment.gateway', 'RAZORPAY', 0, 0, 'Active payment gateway provider'),
    ('PAYMENT', 'payment.razorpay_key_id', '', 0, 0, 'Razorpay Key ID'),
    ('PAYMENT', 'payment.razorpay_key_secret', '', 1, 1, 'Razorpay Key Secret (encrypted)'),
    ('PAYMENT', 'payment.razorpay_webhook_secret', '', 1, 1, 'Razorpay Webhook Secret (encrypted)'),
    ('EMAIL', 'email.smtp_host', 'smtp.gmail.com', 0, 0, 'SMTP Host'),
    ('EMAIL', 'email.smtp_port', '587', 0, 0, 'SMTP Port'),
    ('EMAIL', 'email.sender_email', 'omchaudhari553@gmail.com', 0, 0, 'Sender email address'),
    ('EMAIL', 'email.smtp_password', '', 1, 1, 'SMTP password (encrypted)'),
    ('NOTIFICATION', 'notification.email_enabled', 'true', 0, 0, 'Enable email notifications'),
    ('NOTIFICATION', 'notification.sms_enabled', 'false', 0, 0, 'Enable SMS notifications'),
    ('NOTIFICATION', 'notification.whatsapp_enabled', 'false', 0, 0, 'Enable WhatsApp notifications'),
    ('SECURITY', 'security.max_failed_logins', '5', 0, 0, 'Failed login attempts before temporary lockout'),
    ('SECURITY', 'security.lockout_minutes', '15', 0, 0, 'Lockout duration in minutes'),
    ('SECURITY', 'security.session_timeout_minutes', '1440', 0, 0, 'Access token / session lifetime in minutes'),
    ('SECURITY', 'security.require_2fa_superadmin', 'false', 0, 0, 'Require TOTP 2FA for Super Admin logins'),
    ('BACKUP', 'backup.schedule_cron', '0 0 2 * * *', 0, 0, 'Daily database backup cron'),
    ('BACKUP', 'backup.retention_days', '30', 0, 0, 'Backup retention days'),
    ('MAINTENANCE', 'maintenance.enabled', 'false', 0, 0, 'Platform maintenance mode switch'),
    ('MAINTENANCE', 'maintenance.message', 'Scheduled platform maintenance in progress. Please check back shortly.', 0, 0, 'Maintenance banner message')
) v(sec, skey, sval, enc, secr, descr)
WHERE NOT EXISTS (SELECT 1 FROM dbo.platform_settings ps WHERE ps.setting_key = v.skey);

-- 8. Backfill existing businesses, branches & users into centralized mappings + active Cafe subscription
INSERT INTO dbo.business_products (business_id, product_id, status, activated_at)
SELECT cb.id, @cafeProductId, 'ACTIVE', SYSUTCDATETIME()
FROM dbo.cafe_businesses cb
WHERE NOT EXISTS (SELECT 1 FROM dbo.business_products bp WHERE bp.business_id = cb.id AND bp.product_id = @cafeProductId);

INSERT INTO dbo.branch_products (business_id, branch_id, product_id, status)
SELECT br.business_id, br.id, @cafeProductId, br.status
FROM dbo.cafe_branches br
WHERE NOT EXISTS (SELECT 1 FROM dbo.branch_products brp WHERE brp.branch_id = br.id AND brp.product_id = @cafeProductId);

DECLARE @trialPlanId BIGINT = (SELECT id FROM dbo.subscription_plans WHERE code = 'CAFE_TRIAL_28D');

INSERT INTO dbo.subscriptions (business_id, branch_id, product_id, plan_id, plan_type, status, starts_at_utc, expires_at_utc, trial_used, auto_renew, active)
SELECT br.business_id, br.id, @cafeProductId, @trialPlanId, 'TRIAL', 'TRIAL', SYSUTCDATETIME(), DATEADD(DAY, 28, SYSUTCDATETIME()), 1, 0, 1
FROM dbo.cafe_branches br
WHERE NOT EXISTS (SELECT 1 FROM dbo.subscriptions s WHERE s.branch_id = br.id AND s.product_id = @cafeProductId);

INSERT INTO dbo.business_users (business_id, user_id, is_primary_owner, active)
SELECT u.business_id, u.id, CASE WHEN u.role IN ('ADMIN', 'OWNER', 'ADMIN_OWNER', 'BUSINESS_OWNER') THEN 1 ELSE 0 END, ISNULL(u.active, 1)
FROM dbo.cafe_users u
WHERE u.business_id IS NOT NULL
  AND NOT EXISTS (SELECT 1 FROM dbo.business_users bu WHERE bu.business_id = u.business_id AND bu.user_id = u.id);

INSERT INTO dbo.branch_users (business_id, branch_id, user_id, is_branch_admin, active)
SELECT u.business_id, u.branch_id, u.id, CASE WHEN u.role = 'BRANCH_ADMIN' THEN 1 ELSE 0 END, ISNULL(u.active, 1)
FROM dbo.cafe_users u
WHERE u.business_id IS NOT NULL
  AND u.branch_id IS NOT NULL
  AND NOT EXISTS (SELECT 1 FROM dbo.branch_users bru WHERE bru.branch_id = u.branch_id AND bru.user_id = u.id);
