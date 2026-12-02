-- V23: CREATE CAFE_EXPENSES TABLE FOR EXPENSE VOUCHER TRACKING

CREATE TABLE cafe_expenses (
    id BIGINT IDENTITY NOT NULL,
    business_id BIGINT NOT NULL,
    branch_id BIGINT NOT NULL,
    branch_name VARCHAR(150),
    voucher_code VARCHAR(50),
    expense_date DATE NOT NULL,
    category VARCHAR(100) NOT NULL,
    title VARCHAR(200) NOT NULL,
    vendor VARCHAR(150),
    payment_mode VARCHAR(50),
    amount DECIMAL(12, 2) NOT NULL,
    notes VARCHAR(500),
    created_at DATETIME2 DEFAULT CURRENT_TIMESTAMP,
    PRIMARY KEY (id)
);

CREATE INDEX idx_cafe_expenses_biz ON cafe_expenses(business_id, branch_id, expense_date);
