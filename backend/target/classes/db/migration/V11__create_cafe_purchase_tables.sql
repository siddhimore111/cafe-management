-- V11__create_cafe_purchase_tables.sql
-- Tables for Cafe Procurement and Purchase Management

CREATE TABLE cafe_suppliers (
    id BIGINT IDENTITY(1,1) PRIMARY KEY,
    business_id BIGINT NOT NULL DEFAULT 1,
    name VARCHAR(255) NOT NULL,
    contact VARCHAR(255),
    phone VARCHAR(50),
    email VARCHAR(255),
    category VARCHAR(100),
    status VARCHAR(50) DEFAULT 'Active',
    created_at DATETIME2 DEFAULT CURRENT_TIMESTAMP
);

CREATE TABLE cafe_purchase_orders (
    id BIGINT IDENTITY(1,1) PRIMARY KEY,
    business_id BIGINT NOT NULL DEFAULT 1,
    po_number VARCHAR(50) NOT NULL,
    supplier VARCHAR(255) NOT NULL,
    order_date VARCHAR(50) NOT NULL,
    expected_delivery VARCHAR(50),
    status VARCHAR(50) DEFAULT 'Pending',
    total_amount DECIMAL(12,2) DEFAULT 0,
    tax_amount DECIMAL(12,2) DEFAULT 0,
    discount_amount DECIMAL(12,2) DEFAULT 0,
    notes VARCHAR(1000),
    items_json VARCHAR(MAX),
    created_at DATETIME2 DEFAULT CURRENT_TIMESTAMP
);

CREATE TABLE cafe_goods_receipts (
    id BIGINT IDENTITY(1,1) PRIMARY KEY,
    business_id BIGINT NOT NULL DEFAULT 1,
    grn_number VARCHAR(50) NOT NULL,
    po_number VARCHAR(50) NOT NULL,
    supplier VARCHAR(255) NOT NULL,
    received_date VARCHAR(50) NOT NULL,
    challan_number VARCHAR(100),
    received_by VARCHAR(100),
    quality_status VARCHAR(50) DEFAULT 'Approved',
    total_received_amount DECIMAL(12,2) DEFAULT 0,
    notes VARCHAR(1000),
    items_json VARCHAR(MAX),
    created_at DATETIME2 DEFAULT CURRENT_TIMESTAMP
);

CREATE TABLE cafe_supplier_invoices (
    id BIGINT IDENTITY(1,1) PRIMARY KEY,
    business_id BIGINT NOT NULL DEFAULT 1,
    invoice_number VARCHAR(100) NOT NULL,
    grn_number VARCHAR(50),
    po_number VARCHAR(50),
    supplier VARCHAR(255) NOT NULL,
    invoice_date VARCHAR(50) NOT NULL,
    due_date VARCHAR(50),
    total_amount DECIMAL(12,2) DEFAULT 0,
    paid_amount DECIMAL(12,2) DEFAULT 0,
    balance_due DECIMAL(12,2) DEFAULT 0,
    payment_status VARCHAR(50) DEFAULT 'Unpaid',
    created_at DATETIME2 DEFAULT CURRENT_TIMESTAMP
);

CREATE TABLE cafe_purchase_returns (
    id BIGINT IDENTITY(1,1) PRIMARY KEY,
    business_id BIGINT NOT NULL DEFAULT 1,
    return_number VARCHAR(50) NOT NULL,
    grn_number VARCHAR(50),
    supplier VARCHAR(255) NOT NULL,
    return_date VARCHAR(50) NOT NULL,
    reason VARCHAR(500),
    credit_amount DECIMAL(12,2) DEFAULT 0,
    status VARCHAR(50) DEFAULT 'Credit Note Received',
    items_json VARCHAR(MAX),
    created_at DATETIME2 DEFAULT CURRENT_TIMESTAMP
);
