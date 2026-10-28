CREATE TABLE cafe_payments (
    id VARCHAR(50) PRIMARY KEY,
    payment_id VARCHAR(255) NOT NULL UNIQUE,
    bill_id VARCHAR(50) NOT NULL,
    bill_number VARCHAR(255),
    order_id BIGINT,
    order_number VARCHAR(255),
    table_id BIGINT,
    table_number VARCHAR(255),
    customer_name VARCHAR(255),
    amount DECIMAL(10, 2) NOT NULL,
    payment_method VARCHAR(50) NOT NULL,
    transaction_ref VARCHAR(255),
    status VARCHAR(50) NOT NULL,
    created_at DATETIME2,
    completed_at DATETIME2,
    notes VARCHAR(500)
);
