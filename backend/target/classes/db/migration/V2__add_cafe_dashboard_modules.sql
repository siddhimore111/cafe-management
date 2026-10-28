-- V2__add_cafe_dashboard_modules.sql

CREATE TABLE cafe_tables (
    id BIGINT IDENTITY(1,1) PRIMARY KEY,
    business_id BIGINT NOT NULL,
    table_number VARCHAR(255) NOT NULL,
    seating_capacity INT NOT NULL,
    status VARCHAR(255) NOT NULL DEFAULT 'AVAILABLE',
    section VARCHAR(255) NOT NULL,
    current_order_id BIGINT,
    current_order_number VARCHAR(255),
    guests INT,
    note VARCHAR(500)
);

CREATE TABLE cafe_orders (
    id BIGINT IDENTITY(1,1) PRIMARY KEY,
    business_id BIGINT NOT NULL,
    table_id BIGINT,
    table_number VARCHAR(255),
    order_number VARCHAR(255) NOT NULL UNIQUE,
    order_type VARCHAR(255) NOT NULL,
    status VARCHAR(255) NOT NULL,
    subtotal DECIMAL(10, 2) NOT NULL,
    tax_amount DECIMAL(10, 2) DEFAULT 0.00,
    discount_amount DECIMAL(10, 2) DEFAULT 0.00,
    service_charge_amount DECIMAL(10, 2) DEFAULT 0.00,
    round_off_amount DECIMAL(10, 2) DEFAULT 0.00,
    total_amount DECIMAL(10, 2) NOT NULL,
    notes VARCHAR(500),
    customer_name VARCHAR(255),
    customer_phone VARCHAR(255),
    created_at DATETIME2 DEFAULT CURRENT_TIMESTAMP
);

CREATE TABLE cafe_order_items (
    id BIGINT IDENTITY(1,1) PRIMARY KEY,
    order_id BIGINT NOT NULL,
    menu_item_id BIGINT,
    item_name VARCHAR(255) NOT NULL,
    quantity INT NOT NULL,
    unit_price DECIMAL(10, 2) NOT NULL,
    total_price DECIMAL(10, 2) NOT NULL,
    special_instructions VARCHAR(255),
    notes VARCHAR(255),
    variant VARCHAR(255),
    kot_id VARCHAR(50),
    status VARCHAR(255) NOT NULL DEFAULT 'PENDING',
    CONSTRAINT fk_cafe_order_items_order FOREIGN KEY (order_id) REFERENCES cafe_orders (id) ON DELETE CASCADE
);

CREATE TABLE cafe_kots (
    id VARCHAR(50) PRIMARY KEY,
    kot_number VARCHAR(255) NOT NULL UNIQUE,
    order_id BIGINT NOT NULL,
    order_number VARCHAR(255) NOT NULL,
    table_id BIGINT,
    table_number VARCHAR(255),
    order_type VARCHAR(255) NOT NULL,
    status VARCHAR(255) NOT NULL,
    priority VARCHAR(255),
    notes VARCHAR(500),
    station VARCHAR(255),
    created_at DATETIME2 DEFAULT CURRENT_TIMESTAMP,
    served_at DATETIME2
);

CREATE TABLE cafe_kot_items (
    id BIGINT IDENTITY(1,1) PRIMARY KEY,
    kot_id VARCHAR(50) NOT NULL,
    menu_item_id BIGINT,
    item_name VARCHAR(255) NOT NULL,
    quantity INT NOT NULL,
    notes VARCHAR(255),
    variant VARCHAR(255),
    image VARCHAR(255),
    CONSTRAINT fk_cafe_kot_items_kot FOREIGN KEY (kot_id) REFERENCES cafe_kots (id) ON DELETE CASCADE
);

CREATE TABLE cafe_bills (
    id VARCHAR(50) PRIMARY KEY,
    bill_number VARCHAR(255) NOT NULL UNIQUE,
    order_id BIGINT NOT NULL,
    order_number VARCHAR(255) NOT NULL,
    table_id BIGINT,
    table_number VARCHAR(255),
    customer_name VARCHAR(255),
    customer_phone VARCHAR(255),
    subtotal DECIMAL(10, 2) NOT NULL,
    gst_rate DECIMAL(5, 2) NOT NULL DEFAULT 0.00,
    gst_amount DECIMAL(10, 2) NOT NULL DEFAULT 0.00,
    service_charge_rate DECIMAL(5, 2) NOT NULL DEFAULT 0.00,
    service_charge_amount DECIMAL(10, 2) NOT NULL DEFAULT 0.00,
    discount_amount DECIMAL(10, 2) NOT NULL DEFAULT 0.00,
    round_off DECIMAL(10, 2) NOT NULL DEFAULT 0.00,
    grand_total DECIMAL(10, 2) NOT NULL,
    status VARCHAR(255) NOT NULL,
    created_at DATETIME2 DEFAULT CURRENT_TIMESTAMP,
    paid_at DATETIME2
);
